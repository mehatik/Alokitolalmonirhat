import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';

/**
 * TECHNIQUES 04 (optional SSAO on High GPU) & 11 (Emissive Bloom on High GPU)
 * On mobile/Low/Medium or software WebGL we skip post-processing and use
 * additive glow sprites + contact shadow discs instead.
 */
export class PostPipeline {
  public composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private ssaoPass: SSAOPass | null = null;
  private outputPass: OutputPass | null = null;

  constructor(
    private renderer: THREE.WebGLRenderer,
    private scene: THREE.Scene,
    private camera: THREE.PerspectiveCamera
  ) {}

  public setup(
    width: number,
    height: number,
    enableBloom: boolean,
    enableSSAO: boolean
  ): void {
    this.dispose();
    if (!enableBloom && !enableSSAO) return;

    const composer = new EffectComposer(this.renderer);
    composer.addPass(new RenderPass(this.scene, this.camera));

    if (enableSSAO) {
      const ssao = new SSAOPass(this.scene, this.camera, Math.max(1, width >> 1), Math.max(1, height >> 1));
      ssao.kernelRadius = 10;
      ssao.minDistance = 0.005;
      ssao.maxDistance = 0.1;
      ssao.output = SSAOPass.OUTPUT.Default;
      composer.addPass(ssao);
      this.ssaoPass = ssao;
    }

    if (enableBloom) {
      // Half-resolution bloom pass for crisp emissive lantern/bulb/screen glow
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
        0.38,
        0.48,
        0.86
      );
      composer.addPass(bloom);
      this.bloomPass = bloom;
    }

    const out = new OutputPass();
    composer.addPass(out);
    this.outputPass = out;
    this.composer = composer;
  }

  public setSize(width: number, height: number): void {
    if (!this.composer) return;
    this.composer.setSize(width, height);
    if (this.bloomPass) {
      this.bloomPass.resolution.set(
        Math.max(1, Math.floor(width / 2)),
        Math.max(1, Math.floor(height / 2))
      );
    }
    if (this.ssaoPass) {
      this.ssaoPass.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1));
    }
  }

  public render(): boolean {
    if (!this.composer) return false;
    this.composer.render();
    return true;
  }

  public dispose(): void {
    if (this.ssaoPass) {
      this.ssaoPass.dispose();
      this.ssaoPass = null;
    }
    if (this.bloomPass) {
      this.bloomPass.dispose();
      this.bloomPass = null;
    }
    if (this.outputPass) {
      this.outputPass.dispose();
      this.outputPass = null;
    }
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
  }
}
