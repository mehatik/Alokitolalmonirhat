import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { QualityTier } from '../game/types';
import type { ProceduralTextureBank } from './textures';
import { applyFresnelAndSSS, createWaterCausticsMaterial } from './shaders';

/**
 * Shared procedural village props for Lalmonirhat scenes:
 * - Bamboo & tin village house (composite 6-10 parts)
 * - Teesta wooden ferry boat
 * - Banana / mango trees & InstancedMesh foliage/saplings
 * - Hurricane lantern / tea stall hanging bulb with emissive + glow sprite
 * - Marigold garlands with SSS translucency (Technique 06)
 * - River with Planar Reflection (Technique 07) + Caustics (Technique 08)
 * - Rain, fireflies, falling leaves/petals particle systems
 */

export interface RiverSystem {
  group: THREE.Group;
  reflector: Reflector | null;
  causticMesh: THREE.Mesh;
  causticMat: THREE.ShaderMaterial;
  surfaceMesh: THREE.Mesh;
  update: (time: number, frameIdx: number, tier: QualityTier, reflectionOn: boolean, causticsOn: boolean) => void;
  dispose: () => void;
}

export function createSurfaceMaterial(
  set: ProceduralTextureBank['mud'],
  options: {
    repeat?: [number, number];
    color?: number;
    roughness?: number;
    metalness?: number;
    normalScale?: number;
    fresnel?: boolean;
    sssStrength?: number;
    sssColor?: number;
    tier?: QualityTier;
  } = {}
): THREE.MeshStandardMaterial {
  const map = set.map.clone();
  const normalMap = set.normalMap.clone();
  const roughnessMap = set.roughnessMap.clone();
  const aoMap = set.aoMap.clone();
  const rx = options.repeat?.[0] ?? 1;
  const ry = options.repeat?.[1] ?? 1;
  [map, normalMap, roughnessMap, aoMap].forEach((t) => {
    t.repeat.set(rx, ry);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.userData = { ...t.userData, cloned: true };
    t.needsUpdate = true;
  });

  const baseNormalScale = options.normalScale ?? 0.65;
  const baseRoughness = options.roughness ?? 1.0;

  const mat = new THREE.MeshStandardMaterial({
    color: options.color ?? 0xffffff,
    map,
    normalMap,
    normalScale: new THREE.Vector2(baseNormalScale, baseNormalScale),
    roughnessMap,
    aoMap,
    aoMapIntensity: 0.7,
    roughness: baseRoughness,
    metalness: options.metalness ?? 0.0,
  });
  mat.userData = {
    ...mat.userData,
    baseNormalScale,
    baseRoughness,
  };

  if (options.fresnel || options.sssStrength) {
    applyFresnelAndSSS(mat, {
      fresnelEnabled: options.fresnel !== false,
      sssStrength: options.sssStrength ?? 0,
      sssColor: options.sssColor ?? 0xffb347,
      rimStrength: 0.22,
      tag: 'surface',
    });
  }

  return mat;
}

export function buildBambooTinHouse(
  tex: ProceduralTextureBank,
  opts: {
    width?: number;
    depth?: number;
    height?: number;
    tinColor?: number;
    tilted?: boolean;
    castShadow?: boolean;
    fresnel?: boolean;
  } = {}
): THREE.Group {
  const w = opts.width ?? 4.2;
  const d = opts.depth ?? 3.4;
  const h = opts.height ?? 2.3;
  const g = new THREE.Group();
  g.name = 'bamboo_tin_house';

  // Mud plinth (grounded flush at y = 0)
  const plinthMat = createSurfaceMaterial(tex.mud, { repeat: [2, 1], roughness: 0.92 });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.28, d + 0.5), plinthMat);
  plinth.position.y = 0.14;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Bamboo woven walls
  const wallMat = createSurfaceMaterial(tex.bamboo, { repeat: [2, 1.4], roughness: 0.86, fresnel: opts.fresnel });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  walls.position.y = 0.28 + h / 2;
  walls.castShadow = opts.castShadow ?? false;
  walls.receiveShadow = true;
  g.add(walls);

  // Corner bamboo posts
  const postMat = new THREE.MeshStandardMaterial({ color: 0x6e5430, roughness: 0.8 });
  const postGeo = new THREE.CylinderGeometry(0.075, 0.085, h + 0.22, 7);
  [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [-w / 2, d / 2],
    [w / 2, d / 2],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(px, 0.28 + (h + 0.22) / 2, pz);
    g.add(post);
  });

  // Door frame & dark doorway
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 1.72, 0.12),
    postMat
  );
  doorFrame.position.set(0, 0.28 + 0.86, d / 2 + 0.02);
  g.add(doorFrame);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 1.62, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x261d15, roughness: 0.9 })
  );
  door.position.set(0, 0.28 + 0.81, d / 2 + 0.03);
  g.add(door);

  // Corrugated pitched tin roof (2 slopes)
  const roofMat = createSurfaceMaterial(tex.tin, {
    repeat: [2.4, 1.4],
    color: opts.tinColor ?? 0xd8e0e2,
    metalness: 0.42,
    roughness: 0.56,
    fresnel: opts.fresnel,
  });
  roofMat.side = THREE.DoubleSide;
  const slopeLen = d * 0.68;
  const roofGeo = new THREE.BoxGeometry(w + 0.8, 0.08, slopeLen);
  const slopeF = new THREE.Mesh(roofGeo, roofMat);
  slopeF.position.set(0, 0.28 + h + 0.36, d * 0.26);
  slopeF.rotation.x = 0.42;
  slopeF.castShadow = opts.castShadow ?? false;
  const slopeB = slopeF.clone();
  slopeB.position.z = -d * 0.26;
  slopeB.rotation.x = -0.42;
  g.add(slopeF, slopeB);

  // Ridge cap
  const ridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, w + 0.84, 6),
    new THREE.MeshStandardMaterial({ color: 0x6b7073, metalness: 0.5, roughness: 0.45 })
  );
  ridge.rotation.z = Math.PI / 2;
  ridge.position.y = 0.28 + h + 0.79;
  g.add(ridge);

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 1.4, d + 1.4),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  g.add(shadow);

  if (opts.tilted) {
    g.rotation.z = -0.18;
    g.rotation.x = 0.07;
  }

  return g;
}

export function buildFerryBoat(tex: ProceduralTextureBank, castShadow = false): THREE.Group {
  const g = new THREE.Group();
  g.name = 'teesta_ferry_boat';
  const woodMat = createSurfaceMaterial(tex.wood, { repeat: [2, 1], color: 0xb68b60, roughness: 0.82 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x453020, roughness: 0.88 });

  // Flat-bottom wooden hull deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.28, 4.6), woodMat);
  deck.position.y = 0.22;
  deck.castShadow = castShadow;
  deck.receiveShadow = true;
  g.add(deck);

  // Side gunwale rails
  const railGeo = new THREE.BoxGeometry(0.14, 0.28, 4.7);
  const railL = new THREE.Mesh(railGeo, darkWood);
  railL.position.set(-0.96, 0.42, 0);
  const railR = railL.clone();
  railR.position.x = 0.96;
  g.add(railL, railR);

  // Cross thwarts (wooden benches)
  const benchGeo = new THREE.BoxGeometry(1.88, 0.08, 0.34);
  for (const bz of [-1.45, 0, 1.45]) {
    const bench = new THREE.Mesh(benchGeo, darkWood);
    bench.position.set(0, 0.4, bz);
    g.add(bench);
  }

  // Sculpted sloped bow & stern ends flush with the hull
  const prowGeo = new THREE.BoxGeometry(1.55, 0.22, 1.4);
  const bow = new THREE.Mesh(prowGeo, darkWood);
  bow.position.set(0, 0.36, 2.75);
  bow.rotation.x = -0.26;
  bow.scale.set(0.86, 1, 1);

  const bowTip = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.95), darkWood);
  bowTip.position.set(0, 0.62, 3.6);
  bowTip.rotation.x = -0.34;

  const stern = bow.clone();
  stern.position.set(0, 0.36, -2.75);
  stern.rotation.x = 0.26;

  const sternTip = bowTip.clone();
  sternTip.position.set(0, 0.62, -3.6);
  sternTip.rotation.x = 0.34;
  g.add(bow, bowTip, stern, sternTip);

  // Arched bamboo canopy (chhoi) + dark bamboo arch ribs
  const canopyMat = createSurfaceMaterial(tex.bamboo, { repeat: [2, 1], color: 0xdec491, roughness: 0.86 });
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.02, 2.5, 12, 1, true, 0, Math.PI),
    canopyMat
  );
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.x = Math.PI / 2;
  canopy.position.set(0, 0.56, 0);
  (canopy.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  g.add(canopy);

  const ribGeo = new THREE.TorusGeometry(1.015, 0.036, 6, 14, Math.PI);
  for (const rz of [-1.2, 0, 1.2]) {
    const rib = new THREE.Mesh(ribGeo, darkWood);
    rib.position.set(0, 0.56, rz);
    g.add(rib);
  }

  // Boatman's bamboo oar resting along starboard gunwale
  const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 6), darkWood);
  oar.rotation.x = Math.PI / 2 + 0.06;
  oar.rotation.z = 0.14;
  oar.position.set(0.75, 0.58, -1.65);
  g.add(oar);

  // Small deck lantern (emissive Technique 11)
  const lamp = buildGlowBulb(tex, 0xffc66e, 0.09, 0.65);
  lamp.position.set(0, 1.48, 1.25);
  g.add(lamp);

  return g;
}

export function buildGlowBulb(
  tex: ProceduralTextureBank,
  colorHex: number,
  radius: number,
  spriteScale: number,
  withPointLight = false,
  lightIntensity = 2.2,
  lightDistance = 12
): THREE.Group {
  const g = new THREE.Group();
  const bulbMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), bulbMat);
  g.add(bulb);

  // Mobile/non-composer additive glow sprite fallback (Technique 11)
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glowSprite,
      color: colorHex,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sprite.scale.set(spriteScale, spriteScale, 1);
  sprite.name = 'glow_sprite';
  g.add(sprite);

  if (withPointLight) {
    const pt = new THREE.PointLight(colorHex, lightIntensity, lightDistance, 1.6);
    g.add(pt);
  }
  return g;
}

export function buildHurricaneLantern(
  tex: ProceduralTextureBank,
  withPointLight = true
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'hurricane_lantern';
  const metal = new THREE.MeshStandardMaterial({ color: 0x453b31, metalness: 0.65, roughness: 0.42 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.12, 10), metal);
  base.position.y = 0.06;
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 10), metal);
  top.position.y = 0.48;
  const glass = buildGlowBulb(tex, 0xffb347, 0.12, 1.35, withPointLight, 4.2, 11);
  glass.position.y = 0.26;
  // Technique 06 SSS sheen on paper/warm lantern halo
  g.add(base, top, glass);
  return g;
}

export function buildVillageTree(
  scale = 1.0,
  fresnel = true,
  sss = true,
  castShadow = false
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6634, roughness: 0.82 });
  applyFresnelAndSSS(leafMat, {
    rimColor: 0xc2e685,
    rimStrength: 0.24,
    sssColor: 0x87cc4a,
    sssStrength: 0.34,
    fresnelEnabled: fresnel,
    sssEnabled: sss,
    tag: 'leaf',
  });

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, 2.35 * scale, 8),
    trunkMat
  );
  trunk.position.y = 1.15 * scale;
  trunk.castShadow = castShadow;
  g.add(trunk);

  // Subtle branching limbs
  const limbGeo = new THREE.CylinderGeometry(0.055 * scale, 0.095 * scale, 1.1 * scale, 6);
  [
    [-0.36, 2.05, 0.14, 0.55, 0.15],
    [0.38, 2.1, -0.18, -0.58, -0.12],
  ].forEach(([lx, ly, lz, rz, rx]) => {
    const limb = new THREE.Mesh(limbGeo, trunkMat);
    limb.position.set(lx * scale, ly * scale, lz * scale);
    limb.rotation.set(rx, 0, rz);
    g.add(limb);
  });

  // Layered smooth organic canopy clusters (replaces harsh faceted icosahedrons)
  const leafDark = leafMat.clone();
  leafDark.color.setHex(0x28542e);
  const offsets: Array<[number, number, number, number, number, boolean]> = [
    [0, 2.85, 0, 1.25, 0.85, false],
    [-0.78, 2.45, 0.35, 0.92, 0.72, true],
    [0.82, 2.52, -0.28, 0.96, 0.74, false],
    [-0.25, 2.4, -0.62, 0.88, 0.68, true],
    [0.24, 2.38, 0.62, 0.82, 0.66, true],
    [0.12, 3.35, 0.12, 0.86, 0.68, false],
  ];
  const crownGeo = new THREE.DodecahedronGeometry(1, 1);
  for (const [ox, oy, oz, r, sy, dark] of offsets) {
    const crown = new THREE.Mesh(crownGeo, dark ? leafDark : leafMat);
    crown.position.set(ox * scale, oy * scale, oz * scale);
    crown.scale.set(r * scale, r * sy * scale, r * 0.92 * scale);
    crown.castShadow = castShadow;
    g.add(crown);
  }
  return g;
}

export function buildMarigoldGarland(
  length = 4.5,
  sag = 0.45,
  count = 16,
  sss = true
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'marigold_garland';
  const matOrange = new THREE.MeshStandardMaterial({ color: 0xe87b1e, roughness: 0.72 });
  const matYellow = new THREE.MeshStandardMaterial({ color: 0xf2ba2e, roughness: 0.72 });
  applyFresnelAndSSS(matOrange, { sssColor: 0xffb84d, sssStrength: 0.4, sssEnabled: sss, tag: 'marigold_o' });
  applyFresnelAndSSS(matYellow, { sssColor: 0xffe478, sssStrength: 0.42, sssEnabled: sss, tag: 'marigold_y' });

  const geo = new THREE.SphereGeometry(0.1, 6, 5);
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = (t - 0.5) * length;
    const y = -Math.sin(t * Math.PI) * sag;
    const m = new THREE.Mesh(geo, i % 2 === 0 ? matOrange : matYellow);
    m.position.set(x, y, 0);
    g.add(m);
  }
  return g;
}

/**
 * TECHNIQUES 07 & 08: Authentic silty Teesta River with Planar Reflection (Reflector)
 * + animated Voronoi/tileable water caustics on the muddy-sandy riverbed below.
 */
export function buildTeestaRiver(
  tex: ProceduralTextureBank,
  width: number,
  depth: number,
  tier: QualityTier,
  isSoftwareGl: boolean,
  yLevel = -0.35
): RiverSystem {
  const group = new THREE.Group();
  group.name = 'teesta_river';

  // Underwater silty riverbed
  const bedMat = createSurfaceMaterial(tex.sand, { repeat: [8, 5], color: 0x524c3e, roughness: 0.96 });
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), bedMat);
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = yLevel - 0.95;
  group.add(bed);

  // Technique 08: Subtle water caustics plane above riverbed
  const causticMat = createWaterCausticsMaterial(tex.causticMap, tier === 'high' && !isSoftwareGl);
  causticMat.uniforms.uIntensity.value = 0.22;
  const causticMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), causticMat);
  causticMesh.rotation.x = -Math.PI / 2;
  causticMesh.position.y = yLevel - 0.42;
  group.add(causticMesh);

  // Technique 07: Planar Reflection (skip Reflector on software GL to avoid extra CPU pass)
  let reflector: Reflector | null = null;
  if (!isSoftwareGl && tier !== 'low') {
    const resScale = tier === 'high' ? 0.5 : 0.25;
    const rw = Math.max(128, Math.floor(window.innerWidth * resScale));
    const rh = Math.max(128, Math.floor(window.innerHeight * resScale));
    reflector = new Reflector(new THREE.PlaneGeometry(width, depth), {
      clipBias: 0.003,
      textureWidth: rw,
      textureHeight: rh,
      color: 0x5b6457,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.y = yLevel - 0.02;
    group.add(reflector);
  }

  // Authentic silty olive-brown-grey Teesta surface (NO bright artificial blue!)
  const rippleNormal = tex.sand.normalMap.clone();
  rippleNormal.wrapS = THREE.RepeatWrapping;
  rippleNormal.wrapT = THREE.RepeatWrapping;
  rippleNormal.repeat.set(9, 5);
  rippleNormal.userData = { cloned: true };
  rippleNormal.needsUpdate = true;

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x4b5c52,
    roughness: 0.19,
    metalness: 0.18,
    transparent: true,
    opacity: reflector ? 0.62 : 0.9,
    normalMap: rippleNormal,
    normalScale: new THREE.Vector2(0.28, 0.24),
  });
  waterMat.userData = { baseNormalScale: 0.26, baseRoughness: 0.19 };

  const surfaceMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), waterMat);
  surfaceMesh.rotation.x = -Math.PI / 2;
  surfaceMesh.position.y = yLevel;
  group.add(surfaceMesh);

  return {
    group,
    reflector,
    causticMesh,
    causticMat,
    surfaceMesh,
    update: (time, frameIdx, curTier, reflectionOn, causticsOn) => {
      causticMesh.visible = causticsOn;
      if (causticsOn) {
        causticMat.uniforms.uTime.value = time;
        causticMat.uniforms.uUseVoronoi.value = curTier === 'high' && !isSoftwareGl ? 1.0 : 0.0;
      }
      if (waterMat.normalMap) {
        waterMat.normalMap.offset.x = (time * 0.042) % 1;
        waterMat.normalMap.offset.y = (time * 0.014 + Math.sin(time * 0.35) * 0.012) % 1;
      }
      if (reflector) {
        const active = reflectionOn && curTier !== 'low';
        if (curTier === 'medium' && active) {
          reflector.visible = frameIdx % 2 === 0 || reflector.visible;
        } else {
          reflector.visible = active;
        }
        waterMat.opacity = active ? 0.6 : 0.9;
      }
    },
    dispose: () => {
      if (reflector) {
        reflector.dispose?.();
      }
      rippleNormal.dispose();
      bed.geometry.dispose();
      bedMat.dispose();
      causticMesh.geometry.dispose();
      causticMat.dispose();
      surfaceMesh.geometry.dispose();
      waterMat.dispose();
    },
  };
}

function createSoftDotTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 245, 196, 1.0)');
  grad.addColorStop(0.32, 'rgba(255, 222, 120, 0.85)');
  grad.addColorStop(0.7, 'rgba(255, 196, 84, 0.22)');
  grad.addColorStop(1, 'rgba(255, 180, 60, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

export function buildFireflies(
  count: number,
  bounds: [number, number, number],
  glowTex?: THREE.Texture
): {
  points: THREE.Points;
  basePos: Float32Array;
  update: (time: number) => void;
} {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const basePos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * bounds[0];
    const y = 0.6 + Math.random() * bounds[1];
    const z = (Math.random() - 0.5) * bounds[2];
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    basePos[i * 3] = x;
    basePos[i * 3 + 1] = y;
    basePos[i * 3 + 2] = z;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dotTex = glowTex ?? createSoftDotTexture();
  const mat = new THREE.PointsMaterial({
    map: dotTex,
    color: 0xffe48f,
    size: 0.42,
    transparent: true,
    opacity: 0.82,
    alphaTest: 0.01,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'fireflies';
  return {
    points,
    basePos,
    update: (time) => {
      const attr = geo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        attr.setY(i, basePos[i * 3 + 1] + Math.sin(time * 1.4 + i * 1.7) * 0.28);
        attr.setX(i, basePos[i * 3] + Math.cos(time * 0.7 + i) * 0.22);
      }
      attr.needsUpdate = true;
    },
  };
}

export function buildRainSystem(count: number): {
  lines: THREE.LineSegments;
  update: (dt: number) => void;
} {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * 28;
    const y = Math.random() * 14;
    const z = (Math.random() - 0.5) * 28;
    pos[i * 6] = x;
    pos[i * 6 + 1] = y;
    pos[i * 6 + 2] = z;
    pos[i * 6 + 3] = x - 0.12;
    pos[i * 6 + 4] = y - 0.75;
    pos[i * 6 + 5] = z;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0xb7d4e8,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.name = 'rain_system';
  lines.visible = false;
  return {
    lines,
    update: (dt) => {
      if (!lines.visible) return;
      const attr = geo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        let y = attr.getY(i * 2) - dt * 16;
        if (y < 0) y = 14;
        const x = attr.getX(i * 2);
        const z = attr.getZ(i * 2);
        attr.setY(i * 2, y);
        attr.setXY(i * 2 + 1, x - 0.12, y - 0.75);
        attr.setZ(i * 2 + 1, z);
      }
      attr.needsUpdate = true;
    },
  };
}
