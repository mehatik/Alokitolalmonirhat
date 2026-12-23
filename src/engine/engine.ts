import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  CameraShotId,
  ChapterNumber,
  GraphicsSettings,
  QualityTier,
  WaypointDef,
} from '../game/types';
import {
  AdaptiveQualityController,
  detectMobileDevice,
  detectSoftwareWebGL,
  getTierPixelRatio,
  getTierShadowSize,
  getTierTextureSize,
} from './quality';
import { generateTextureBankProgressive, type ProceduralTextureBank } from './textures';
import { LIGHTING_PRESETS, createSkyDome, updateSkyDome, updateSkyDomeTime, type SkyPreset } from './shaders';
import { PostPipeline } from './post';
import { buildChapter1Scene, type BuiltChapterScene, type StorySceneProgress } from './scenes/chapter1Scene';
import { buildChapter2Scene } from './scenes/chapter2Scene';
import { buildChapter3Scene } from './scenes/chapter3Scene';
import { buildChapter4Scene } from './scenes/chapter4Scene';
import { buildChapter5Scene } from './scenes/chapter5Scene';
import { loadOfficialLogoImage } from './alokitoBranding';

export interface EngineCallbacks {
  onLoadProgress?: (pct: number, label: string) => void;
  onTierChange?: (tier: QualityTier) => void;
  onContextLost?: (lost: boolean) => void;
  onWaypointsReady?: (waypoints: WaypointDef[]) => void;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _curLook = new THREE.Vector3(0, 1, 0);
const _tmpVec = new THREE.Vector3();

function getResponsiveFov(aspect: number): number {
  if (aspect < 0.75) return 58;
  if (aspect < 1.0) return 52;
  return 48;
}

function disposeObjectTree(root: THREE.Object3D): void {
  const disposedTex = new Set<THREE.Texture>();
  const disposeClonedTex = (tex: THREE.Texture | null | undefined) => {
    if (tex && tex.userData?.cloned && !disposedTex.has(tex)) {
      disposedTex.add(tex);
      tex.dispose();
    }
  };
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
    const disposeMat = (m: THREE.Material | undefined) => {
      if (!m) return;
      const std = m as THREE.MeshStandardMaterial;
      if (std.isMeshStandardMaterial) {
        disposeClonedTex(std.map);
        disposeClonedTex(std.normalMap);
        disposeClonedTex(std.roughnessMap);
        disposeClonedTex(std.aoMap);
      }
      if (typeof m.dispose === 'function') m.dispose();
    };
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => disposeMat(m));
    } else if (mat) {
      disposeMat(mat);
    }
  });
}

export class AlokitoEngine {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private skyDome: THREE.Mesh;
  private pmrem: THREE.PMREMGenerator;
  private envTex: THREE.Texture | null = null;
  private post: PostPipeline;
  private texBank: ProceduralTextureBank | null = null;
  private currentScene: BuiltChapterScene | null = null;
  private currentChapter: ChapterNumber | null = null;
  private currentShotId: CameraShotId = 'ghat_wide';
  private currentSceneId = 'ch1_ghat';
  private currentStoryState: StorySceneProgress | null = null;
  private activeSpeakerKey: string | undefined;
  private isRainActive = false;
  private targetPreset: SkyPreset = LIGHTING_PRESETS.golden_afternoon;
  private _lerpColor = new THREE.Color();
  private _lerpDir = new THREE.Vector3();
  private isTitleMode = true;
  private isExploreMode = false;
  private reducedMotion = false;
  private gyroEnabled = false;
  private contextLost = false;
  private disposed = false;
  private paused = false;
  private frameId = 0;
  private frameIdx = 0;
  private lastTime = 0;
  private elapsed = 0;
  private lastDrawAt = 0;
  private readonly isSoftwareGl: boolean;
  private readonly isMobile: boolean;
  private settings: GraphicsSettings;
  private adaptive = new AdaptiveQualityController();
  private callbacks: EngineCallbacks;

  // Camera orbit / pinch / gyro offsets
  private orbitYaw = 0;
  private orbitPitch = 0;
  private orbitDistScale = 1;
  private gyroYaw = 0;
  private gyroPitch = 0;
  private activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;
  private wasPinching = false;
  private lastTapAt = 0;
  private baseShotPos = new THREE.Vector3(4.8, 4.4, 11.2);
  private baseShotLook = new THREE.Vector3(-3.5, 1.0, -2.5);
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    private mountEl: HTMLDivElement,
    initialSettings: GraphicsSettings,
    callbacks: EngineCallbacks = {}
  ) {
    this.settings = initialSettings;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.isMobile = detectMobileDevice();

    const width = Math.max(1, mountEl.clientWidth || window.innerWidth);
    const height = Math.max(1, mountEl.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.applyToneMapping();
    this.renderer.setPixelRatio(getTierPixelRatio(this.settings.activeTier, this.isSoftwareGl));
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = this.shouldUseShadows();
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.setAttribute('aria-label', 'আলোকিত লালমনিরহাট ৩ডি দৃশ্য');
    mountEl.innerHTML = '';
    mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const initialPreset = LIGHTING_PRESETS.golden_afternoon;
    this.scene.background = new THREE.Color(initialPreset.fogColor);
    this.scene.fog = new THREE.FogExp2(initialPreset.fogColor, initialPreset.fogDensity);

    this.camera = new THREE.PerspectiveCamera(getResponsiveFov(width / height), width / height, 0.2, 260);
    this.camera.position.copy(this.baseShotPos);
    _curLook.copy(this.baseShotLook);
    this.camera.lookAt(_curLook);

    // Zero-dependency PMREM studio environment reflection map
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;

    // Warm/Cool 3-point lighting rig (max 1 shadow-casting directional light)
    this.hemiLight = new THREE.HemisphereLight(
      initialPreset.hemiSky,
      initialPreset.hemiGround,
      initialPreset.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(initialPreset.sunColor, initialPreset.sunIntensity);
    this.sunLight.position.set(...initialPreset.sunDir);
    this.sunLight.castShadow = this.shouldUseShadows();
    if (this.shouldUseShadows()) {
      const shadowSize = Math.max(512, getTierShadowSize(this.settings.activeTier));
      this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    }
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.sunLight.shadow.camera.left = -22;
    this.sunLight.shadow.camera.right = 22;
    this.sunLight.shadow.camera.top = 22;
    this.sunLight.shadow.camera.bottom = -22;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 70;
    this.scene.add(this.sunLight);

    this.skyDome = createSkyDome(initialPreset);
    this.scene.add(this.skyDome);

    this.post = new PostPipeline(this.renderer, this.scene, this.camera);
    this.rebuildPostPipeline();

    this.bindEvents();
  }

  private shouldUseShadows(): boolean {
    return (
      !this.isSoftwareGl &&
      this.settings.activeTier !== 'low' &&
      this.settings.techniques.softShadows
    );
  }

  private applyToneMapping(): void {
    // Technique 12: ACES Filmic Tone Mapping
    this.renderer.toneMapping = this.settings.techniques.acesToneMapping
      ? THREE.ACESFilmicToneMapping
      : THREE.NoToneMapping;
    this.renderer.toneMappingExposure = this.settings.exposure;
  }

  private rebuildPostPipeline(): void {
    const w = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
    const h = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    // Skip multi-pass composer on software WebGL or mobile/non-High tiers
    const allowPost = !this.isSoftwareGl && this.settings.activeTier === 'high';
    const enableBloom = allowPost && this.settings.techniques.emissiveBloom;
    const enableSSAO = allowPost && this.settings.techniques.ambientOcclusion;
    this.post.setup(w, h, enableBloom, enableSSAO);
  }

  public async init(chapter: ChapterNumber, shot: CameraShotId): Promise<void> {
    void loadOfficialLogoImage();
    const texSize = getTierTextureSize(this.settings.activeTier, this.isMobile);
    this.texBank = await generateTextureBankProgressive(
      texSize,
      this.renderer.capabilities.getMaxAnisotropy(),
      this.callbacks.onLoadProgress
    );
    if (this.disposed) return;

    await this.loadChapter(chapter, shot);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Render one synchronous initial frame before resolving ready so mobile never flashes blank
    if (!this.post.render()) {
      this.renderer.render(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  public async loadChapter(chapter: ChapterNumber, shot?: CameraShotId): Promise<void> {
    if (!this.texBank || this.disposed) return;
    if (this.currentChapter === chapter && this.currentScene) {
      if (shot) this.setShot(shot);
      return;
    }

    if (this.currentScene) {
      this.scene.remove(this.currentScene.root);
      this.currentScene.dispose();
      disposeObjectTree(this.currentScene.root);
      this.currentScene = null;
    }

    const tier = this.settings.activeTier;
    let built: BuiltChapterScene;
    switch (chapter) {
      case 1:
        built = buildChapter1Scene(this.texBank, tier, this.isSoftwareGl);
        break;
      case 2:
        built = buildChapter2Scene(this.texBank, tier, this.isSoftwareGl);
        break;
      case 3:
        built = buildChapter3Scene(this.texBank, tier, this.isSoftwareGl);
        break;
      case 4:
        built = buildChapter4Scene(this.texBank, tier, this.isSoftwareGl);
        break;
      case 5:
      default:
        built = buildChapter5Scene(this.texBank, tier, this.isSoftwareGl);
        break;
    }

    this.currentScene = built;
    this.currentChapter = chapter;
    this.scene.add(built.root);
    built.setSceneContext?.(this.currentSceneId);
    if (this.currentStoryState) {
      built.setStoryState?.(this.currentStoryState);
    }
    this.applyTechniqueUniforms();
    this.callbacks.onWaypointsReady?.(built.waypoints);

    const targetShot = shot && built.shots[shot] ? shot : (Object.keys(built.shots)[0] as CameraShotId);
    if (targetShot) {
      this.setShot(targetShot, true);
    }

    if (!this.post.render()) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public setShot(shotId: CameraShotId, snap = false): void {
    this.currentShotId = shotId;
    const def = this.currentScene?.shots[shotId];
    if (!def) return;
    const nextPreset = LIGHTING_PRESETS[def.preset] ?? LIGHTING_PRESETS.golden_afternoon;
    const dist = this.baseShotPos.distanceTo(_tmpVec.set(...def.pos));
    const lookDist = this.baseShotLook.distanceTo(_tmpVec.set(...def.look));
    const presetJump = Math.abs(this.targetPreset.sunIntensity - nextPreset.sunIntensity) > 0.7;
    const shouldSnap = snap || dist > 3.5 || lookDist > 3.5 || presetJump;

    this.baseShotPos.set(...def.pos);
    this.baseShotLook.set(...def.look);
    this.orbitYaw = 0;
    this.orbitPitch = 0;
    this.orbitDistScale = 1;
    this.applyLightingPreset(def.preset, shouldSnap);
    if (shouldSnap) {
      this.camera.position.copy(this.baseShotPos);
      _curLook.copy(this.baseShotLook);
      this.camera.lookAt(_curLook);
    }
  }

  public setSceneContext(sceneId: string): void {
    this.currentSceneId = sceneId;
    this.currentScene?.setSceneContext?.(sceneId);
  }

  public setStoryState(state: StorySceneProgress): void {
    this.currentStoryState = state;
    this.currentScene?.setStoryState?.(state);
  }

  public moveToWaypoint(wp: WaypointDef): void {
    const dist = this.baseShotPos.distanceTo(_tmpVec.set(...wp.position));
    const lookDist = this.baseShotLook.distanceTo(_tmpVec.set(...wp.lookAt));
    this.baseShotPos.set(...wp.position);
    this.baseShotLook.set(...wp.lookAt);
    this.orbitYaw = 0;
    this.orbitPitch = 0;
    this.orbitDistScale = 1;
    // Snap cleanly across zones or large camera turns so software WebGL never lingers over blank ground
    if (dist > 4.0 || lookDist > 4.0) {
      this.camera.position.copy(this.baseShotPos);
      _curLook.copy(this.baseShotLook);
      this.camera.lookAt(_curLook);
    }
  }

  public applyLightingPreset(presetKey: string, snap = false): void {
    const preset = LIGHTING_PRESETS[presetKey] ?? LIGHTING_PRESETS.golden_afternoon;
    this.targetPreset = preset;
    if (snap) {
      this.sunLight.color.setHex(preset.sunColor);
      this.sunLight.intensity = preset.sunIntensity;
      this.sunLight.position.set(...preset.sunDir);
      this.hemiLight.color.setHex(preset.hemiSky);
      this.hemiLight.groundColor.setHex(preset.hemiGround);
      this.hemiLight.intensity = preset.hemiIntensity;
      this.scene.environmentIntensity = preset.sunIntensity < 0.7 ? 0.24 : 1.0;
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.setHex(preset.fogColor);
      } else {
        this.scene.background = new THREE.Color(preset.fogColor);
      }
      if (this.scene.fog && this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(preset.fogColor);
        this.scene.fog.density = this.settings.techniques.volumetricFog ? preset.fogDensity : 0;
      }
      updateSkyDome(this.skyDome, preset, this.elapsed);
    }
  }

  public setSpeaker(speakerKey?: string): void {
    this.activeSpeakerKey = speakerKey;
  }

  public setRain(active: boolean): void {
    this.isRainActive = active;
  }

  public setTitleMode(titleMode: boolean): void {
    this.isTitleMode = titleMode;
  }

  public setExploreMode(explore: boolean): void {
    this.isExploreMode = explore;
    if (!explore) {
      this.setShot(this.currentShotId, true);
    }
  }

  public setReducedMotion(reduce: boolean): void {
    this.reducedMotion = reduce;
  }

  public setGyroEnabled(enabled: boolean): void {
    this.gyroEnabled = enabled;
    if (!enabled) {
      this.gyroYaw = 0;
      this.gyroPitch = 0;
    }
  }

  public updateSettings(next: GraphicsSettings): void {
    const prevTier = this.settings.activeTier;
    const prevBloom = this.settings.techniques.emissiveBloom;
    const prevAO = this.settings.techniques.ambientOcclusion;
    this.settings = next;

    this.applyToneMapping();
    this.renderer.setPixelRatio(getTierPixelRatio(next.activeTier, this.isSoftwareGl));
    const shadows = this.shouldUseShadows();
    this.renderer.shadowMap.enabled = shadows;
    this.sunLight.castShadow = shadows;
    if (shadows) {
      const sz = Math.max(512, getTierShadowSize(next.activeTier));
      if (this.sunLight.shadow.mapSize.x !== sz) {
        this.sunLight.shadow.mapSize.set(sz, sz);
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
      }
    }

    if (
      prevTier !== next.activeTier ||
      prevBloom !== next.techniques.emissiveBloom ||
      prevAO !== next.techniques.ambientOcclusion
    ) {
      this.rebuildPostPipeline();
    }

    this.applyTechniqueUniforms();
    const def = this.currentScene?.shots[this.currentShotId];
    if (def) this.applyLightingPreset(def.preset);
  }

  private applyTechniqueUniforms(): void {
    if (!this.currentScene) return;
    const t = this.settings.techniques;
    this.currentScene.root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.name === 'contact_shadow') {
        mesh.visible = t.ambientOcclusion;
      }
      if (mesh.name === 'glow_sprite') {
        // Hide duplicate glow sprites only when real Bloom composer is active or lamp is turned off for daytime
        const useComposerBloom =
          !this.isSoftwareGl && this.settings.activeTier === 'high' && t.emissiveBloom;
        const lampOn = mesh.userData?.lampEnabled !== false;
        mesh.visible = lampOn && t.emissiveBloom && !useComposerBloom;
      }
      const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (mat && mat.userData?.fxShader) {
        const shader = mat.userData.fxShader;
        if (shader.uniforms.uFresnelEnabled) {
          shader.uniforms.uFresnelEnabled.value = t.fresnelRim ? 1 : 0;
        }
        if (shader.uniforms.uSSSEnabled) {
          shader.uniforms.uSSSEnabled.value = t.subsurfaceScattering ? 1 : 0;
        }
      }
      if (mat && mat.isMeshStandardMaterial) {
        const baseNormal =
          typeof mat.userData?.baseNormalScale === 'number'
            ? mat.userData.baseNormalScale
            : 0.65;
        const baseRough =
          typeof mat.userData?.baseRoughness === 'number'
            ? mat.userData.baseRoughness
            : 1.0;
        if ('normalScale' in mat && mat.normalMap) {
          mat.normalScale.set(t.normalMapping ? baseNormal : 0, t.normalMapping ? baseNormal : 0);
        }
        if ('roughnessMap' in mat && mat.roughnessMap) {
          mat.roughness = t.roughnessMap ? baseRough : 0.85;
        }
        if ('aoMapIntensity' in mat && mat.aoMap) {
          mat.aoMapIntensity = t.ambientOcclusion ? 0.7 : 0;
        }
      }
    });
  }

  public resetView(): void {
    this.orbitYaw = 0;
    this.orbitPitch = 0;
    this.orbitDistScale = 1;
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      dom.setPointerCapture?.(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 1) {
        const now = performance.now();
        if (now - this.lastTapAt < 280) {
          this.resetView();
        }
        this.lastTapAt = now;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = this.activePointers.get(e.pointerId);
      if (!prev) return;
      if (this.activePointers.size === 1) {
        if (this.wasPinching) {
          this.wasPinching = false;
          this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          return;
        }
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        const mult = this.isExploreMode ? 0.0055 : 0.0022;
        this.orbitYaw = THREE.MathUtils.clamp(this.orbitYaw - dx * mult, -1.35, 1.35);
        this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * mult, -0.22, 0.55);
      } else if (this.activePointers.size === 2) {
        this.wasPinching = true;
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (this.lastPinchDist > 0) {
          const delta = (this.lastPinchDist - dist) * 0.004;
          this.orbitDistScale = THREE.MathUtils.clamp(this.orbitDistScale + delta, 0.65, 1.55);
        }
        this.lastPinchDist = dist;
        return;
      }
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };

    const onPointerUp = (e: PointerEvent) => {
      try {
        dom.releasePointerCapture?.(e.pointerId);
      } catch {
        // ignore if pointer capture was already released
      }
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) this.lastPinchDist = 0;
      if (this.activePointers.size === 0) this.wasPinching = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (!this.isExploreMode && !this.isTitleMode) return;
      this.orbitDistScale = THREE.MathUtils.clamp(
        this.orbitDistScale + e.deltaY * 0.0008,
        0.65,
        1.55
      );
    };

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (!this.gyroEnabled || this.reducedMotion) return;
      const g = (e.gamma ?? 0) * 0.004;
      const b = ((e.beta ?? 45) - 45) * 0.0025;
      this.gyroYaw = THREE.MathUtils.clamp(g, -0.25, 0.25);
      this.gyroPitch = THREE.MathUtils.clamp(b, -0.14, 0.14);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      this.callbacks.onContextLost?.(true);
    };

    const onContextRestored = () => {
      this.contextLost = false;
      this.applyToneMapping();
      this.envTex?.dispose();
      this.envTex = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = this.envTex;
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
      this.rebuildPostPipeline();
      if (this.currentChapter) {
        const ch = this.currentChapter;
        this.currentChapter = null;
        void this.loadChapter(ch, this.currentShotId);
      }
      this.callbacks.onContextLost?.(false);
      this.scheduleNextTick();
    };

    const onVisibility = () => {
      this.paused = document.hidden;
      if (!this.paused && !this.disposed) {
        this.lastTime = performance.now();
        this.scheduleNextTick();
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('deviceorientation', onDeviceOrientation);
    document.addEventListener('visibilitychange', onVisibility);

    this.resizeObserver = new ResizeObserver(() => {
      if (this.disposed) return;
      const w = Math.max(1, this.mountEl.clientWidth || window.innerWidth);
      const h = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
      const aspect = w / h;
      this.camera.fov = getResponsiveFov(aspect);
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
      if (!this.isSoftwareGl && this.settings.activeTier === 'high') {
        this.post.setSize(w, h);
      }
    });
    this.resizeObserver.observe(this.mountEl);

    this.cleanupListeners = () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }

  private cleanupListeners: () => void = () => {};

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextTick(): void {
    if (this.disposed || this.paused || this.contextLost) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed || this.paused || this.contextLost) return;

    const now = performance.now();
    // Battery saver 30 fps cap
    if (this.settings.batterySaver && !this.isSoftwareGl && now - this.lastDrawAt < 32) {
      this.scheduleNextTick();
      return;
    }

    const rawDt = (now - this.lastTime) / 1000;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.lastTime = now;
    this.lastDrawAt = now;
    this.elapsed += this.reducedMotion ? dt * 0.2 : dt;
    this.frameIdx += 1;

    // Update character idle breathing & head-turn toward speaker
    if (this.currentScene) {
      const actors = this.currentScene.actors;
      const speakerObj = this.activeSpeakerKey
        ? actors.find((a) => a.key === this.activeSpeakerKey)?.group
        : undefined;

      for (let i = 0; i < actors.length; i++) {
        const actor = actors[i];
        actor.torso.scale.y = 1 + Math.sin(this.elapsed * 1.9 + actor.phase) * 0.025;
        actor.updatePose?.(this.elapsed, dt, actor.key === this.activeSpeakerKey);
        if (speakerObj && actor.key !== this.activeSpeakerKey) {
          _tmpVec.subVectors(speakerObj.position, actor.group.position);
          const worldAngle = Math.atan2(_tmpVec.x, _tmpVec.z);
          const rel = THREE.MathUtils.clamp(worldAngle - actor.group.rotation.y, -0.7, 0.7);
          actor.headGroup.rotation.y = THREE.MathUtils.damp(actor.headGroup.rotation.y, rel, 3.0, dt);
        } else {
          actor.headGroup.rotation.y = THREE.MathUtils.damp(
            actor.headGroup.rotation.y,
            Math.sin(this.elapsed * 0.7 + actor.phase) * 0.08,
            2.2,
            dt
          );
        }
      }

      this.currentScene.update(this.elapsed, dt, this.frameIdx, {
        tier: this.settings.activeTier,
        reflectionOn: this.settings.techniques.planarReflection,
        causticsOn: this.settings.techniques.waterCaustics,
        fogOn: this.settings.techniques.volumetricFog,
        rainOn: this.isRainActive,
      });
    }

    // Smooth atmospheric lighting & sky dome transitions between presets
    const lk = 1 - Math.exp(-3.2 * dt);
    const tp = this.targetPreset;
    this.sunLight.color.lerp(this._lerpColor.setHex(tp.sunColor), lk);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, tp.sunIntensity, lk);
    this.sunLight.position.lerp(this._lerpDir.set(...tp.sunDir), lk);
    this.hemiLight.color.lerp(this._lerpColor.setHex(tp.hemiSky), lk);
    this.hemiLight.groundColor.lerp(this._lerpColor.setHex(tp.hemiGround), lk);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, tp.hemiIntensity, lk);
    const targetEnv = tp.sunIntensity < 0.7 ? 0.24 : 1.0;
    this.scene.environmentIntensity = THREE.MathUtils.lerp(
      this.scene.environmentIntensity,
      targetEnv,
      lk
    );
    const fogTarget = this.settings.techniques.volumetricFog ? tp.fogDensity : 0;
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(this._lerpColor.setHex(tp.fogColor), lk);
    }
    if (this.scene.fog && this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(this._lerpColor.setHex(tp.fogColor), lk);
      this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, fogTarget, lk);
    }
    const skyMat = this.skyDome.material as THREE.ShaderMaterial;
    if (skyMat?.uniforms) {
      skyMat.uniforms.uTop.value.lerp(this._lerpColor.setHex(tp.topColor), lk);
      skyMat.uniforms.uMid.value.lerp(this._lerpColor.setHex(tp.midColor), lk);
      skyMat.uniforms.uHorizon.value.lerp(this._lerpColor.setHex(tp.horizonColor), lk);
      skyMat.uniforms.uSunColor.value.lerp(this._lerpColor.setHex(tp.sunColor), lk);
      skyMat.uniforms.uSunDir.value.lerp(this._lerpDir.set(...tp.sunDir).normalize(), lk).normalize();
      skyMat.uniforms.uCloudCoverage.value = THREE.MathUtils.lerp(
        skyMat.uniforms.uCloudCoverage.value,
        tp.cloudCoverage ?? 0.42,
        lk
      );
      skyMat.uniforms.uCloudDarkness.value = THREE.MathUtils.lerp(
        skyMat.uniforms.uCloudDarkness.value,
        tp.cloudDarkness ?? 0.1,
        lk
      );
      skyMat.uniforms.uStars.value = THREE.MathUtils.lerp(
        skyMat.uniforms.uStars.value,
        tp.starVisibility ?? 0.0,
        lk
      );
    }
    updateSkyDomeTime(this.skyDome, this.elapsed);

    // Camera choreography: gentle dolly/pan on title or dialogue, orbit/zoom when dragging
    _camTargetLook.copy(this.baseShotLook);
    _tmpVec.subVectors(this.baseShotPos, this.baseShotLook);
    const radius = _tmpVec.length() * this.orbitDistScale;
    const baseAzimuth = Math.atan2(_tmpVec.x, _tmpVec.z);
    const basePolar = Math.asin(THREE.MathUtils.clamp(_tmpVec.y / Math.max(0.01, _tmpVec.length()), -0.1, 0.85));

    const driftYaw = this.isTitleMode && !this.reducedMotion
      ? Math.sin(this.elapsed * 0.16) * 0.28
      : !this.isExploreMode && !this.reducedMotion
      ? Math.sin(this.elapsed * 0.22) * 0.05
      : 0;
    const totalYaw = baseAzimuth + this.orbitYaw + this.gyroYaw + driftYaw;
    const totalPolar = THREE.MathUtils.clamp(basePolar + this.orbitPitch + this.gyroPitch, 0.06, 0.92);

    _camTargetPos.set(
      _camTargetLook.x + Math.sin(totalYaw) * Math.cos(totalPolar) * radius,
      Math.max(0.75, _camTargetLook.y + Math.sin(totalPolar) * radius),
      _camTargetLook.z + Math.cos(totalYaw) * Math.cos(totalPolar) * radius
    );

    const dampK = this.isSoftwareGl ? 10 : 4.2;
    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-dampK * dt));
    _curLook.lerp(_camTargetLook, 1 - Math.exp(-dampK * dt));
    this.camera.lookAt(_curLook);

    // Render via composer (High GPU) or direct renderer
    const t0 = performance.now();
    if (!this.post.render()) {
      this.renderer.render(this.scene, this.camera);
    }
    const frameMs = performance.now() - t0;

    // Adaptive rolling-average quality step down/up
    const nextTier = this.adaptive.recordFrame(frameMs, dt, this.settings, this.isSoftwareGl);
    if (nextTier && nextTier !== this.settings.activeTier) {
      this.settings = { ...this.settings, activeTier: nextTier };
      this.updateSettings(this.settings);
      this.callbacks.onTierChange?.(nextTier);
    }

    this.scheduleNextTick();
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver?.disconnect();
    this.cleanupListeners();

    if (this.currentScene) {
      this.scene.remove(this.currentScene.root);
      this.currentScene.dispose();
      disposeObjectTree(this.currentScene.root);
      this.currentScene = null;
    }
    this.texBank?.dispose();
    this.texBank = null;
    this.post.dispose();
    this.envTex?.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
