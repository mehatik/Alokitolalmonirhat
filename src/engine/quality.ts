import type {
  GraphicsSettings,
  QualityTier,
  TechniqueKey,
  TechniqueSettings,
  UserSettings,
} from '../game/types';

export interface TechniqueMeta {
  key: TechniqueKey;
  index: string;
  label: string;
  hint: string;
}

export const TECHNIQUES_META: TechniqueMeta[] = [
  { key: 'proceduralNoise', index: '01', label: 'Procedural Noise', hint: 'বালু, কাদা, বাঁশ, টিন ও পানির কোড-নির্মিত টেক্সচার' },
  { key: 'normalMapping', index: '02', label: 'Normal Mapping', hint: 'হাইট ম্যাপ থেকে Sobel নরমাল ম্যাপ' },
  { key: 'roughnessMap', index: '03', label: 'Roughness Map', hint: 'ভেজা কাদা ও পাথরে চকচকে প্রতিফলন' },
  { key: 'ambientOcclusion', index: '04', label: 'Ambient Occlusion', hint: 'কন্ট্যাক্ট শ্যাডো ও কোণার ছায়া (High-এ SSAO)' },
  { key: 'softShadows', index: '05', label: 'Soft Shadows', hint: 'PCFSoftShadowMap (একটি মূল আলো)' },
  { key: 'subsurfaceScattering', index: '06', label: 'Subsurface Scattering', hint: 'পাতা, গাঁদাফুল, লণ্ঠন ও চাদরের পর্দায় আলো ভেদ' },
  { key: 'planarReflection', index: '07', label: 'Planar Reflection', hint: 'তিস্তা নদীতে ঢেউ-বিকৃত প্রতিফলন' },
  { key: 'waterCaustics', index: '08', label: 'Water Caustics', hint: 'পানির নিচে আলোর নাচন (Worley/tileable)' },
  { key: 'fresnelRim', index: '09', label: 'Fresnel Rim Light', hint: 'চরিত্র, চাল ও পাতার কিনারায় আলোর রেখা' },
  { key: 'volumetricFog', index: '10', label: 'Volumetric Fog', hint: 'FogExp2 + উচ্চতা-ভিত্তিক কুয়াশা ও আলোর রশ্মি' },
  { key: 'emissiveBloom', index: '11', label: 'Emissive Bloom', hint: 'লণ্ঠন, বাল্ব, জোনাকি ও পর্দার দ্যুতি' },
  { key: 'acesToneMapping', index: '12', label: 'ACES Tone Mapping', hint: 'ACESFilmic ও sRGB কালার পাইপলাইন' },
];

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    const ok = Boolean(gl);
    if (gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    return ok;
  } catch {
    return false;
  }
}

export function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const narrow = window.innerWidth <= 900;
  const cores = navigator.hardwareConcurrency ?? 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  return coarse || (narrow && (cores <= 6 || mem <= 4));
}

export function createDefaultTechniques(tier: QualityTier): TechniqueSettings {
  return {
    proceduralNoise: true,
    normalMapping: tier !== 'low',
    roughnessMap: tier !== 'low',
    ambientOcclusion: true,
    softShadows: tier !== 'low',
    subsurfaceScattering: true,
    planarReflection: tier !== 'low',
    waterCaustics: true,
    fresnelRim: true,
    volumetricFog: true,
    emissiveBloom: tier !== 'low',
    acesToneMapping: true,
  };
}

export function createDefaultSettings(): UserSettings {
  const isMobile = detectMobileDevice();
  const isSoftware = detectSoftwareWebGL();
  const tier: QualityTier = isSoftware ? 'medium' : isMobile ? 'medium' : 'high';
  const reduceMotion =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

  return {
    textSize: 'md',
    reduceMotion,
    soundEnabled: true,
    voiceOverEnabled: true,
    voiceOverRate: 1.0,
    gyroEnabled: false,
    graphics: {
      mode: 'auto',
      activeTier: tier,
      batterySaver: false,
      exposure: 1.08,
      techniques: createDefaultTechniques(tier),
    },
  };
}

export function getTierPixelRatio(tier: QualityTier, isSoftwareGl: boolean): number {
  if (isSoftwareGl) return 1;
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  if (tier === 'low') return 1;
  if (tier === 'medium') return Math.min(dpr, 1.5);
  return Math.min(dpr, 2);
}

export function getTierShadowSize(tier: QualityTier): number {
  if (tier === 'high') return 2048;
  if (tier === 'medium') return 1024;
  return 0;
}

export function getTierTextureSize(tier: QualityTier, isMobile: boolean): number {
  if (tier === 'low') return 256;
  if (tier === 'medium' || isMobile) return 512;
  return 1024;
}

/**
 * Rolling-average adaptive frame-time controller:
 * - Steps down if avg > 25ms for 3s
 * - Steps up after 10 stable seconds (< 14ms), at most once per minute
 */
export class AdaptiveQualityController {
  private samples: number[] = [];
  private maxSamples = 60;
  private badAccum = 0;
  private goodAccum = 0;
  private lastStepUpAt = 0;

  public reset(): void {
    this.samples = [];
    this.badAccum = 0;
    this.goodAccum = 0;
  }

  public recordFrame(
    frameMs: number,
    dtSec: number,
    settings: GraphicsSettings,
    isSoftwareGl: boolean
  ): QualityTier | null {
    if (isSoftwareGl || settings.mode !== 'auto') return null;

    this.samples.push(frameMs);
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }
    if (this.samples.length < 20) return null;

    let sum = 0;
    for (let i = 0; i < this.samples.length; i++) sum += this.samples[i];
    const avg = sum / this.samples.length;

    const current = settings.activeTier;
    if (avg > 25) {
      this.badAccum += dtSec;
      this.goodAccum = 0;
      if (this.badAccum >= 3) {
        this.badAccum = 0;
        this.samples = [];
        if (current === 'high') return 'medium';
        if (current === 'medium') return 'low';
      }
    } else if (avg < 15) {
      this.goodAccum += dtSec;
      this.badAccum = 0;
      const now = performance.now();
      if (this.goodAccum >= 10 && now - this.lastStepUpAt > 60000) {
        this.goodAccum = 0;
        this.samples = [];
        this.lastStepUpAt = now;
        if (current === 'low') return 'medium';
        if (current === 'medium') return 'high';
      }
    } else {
      this.badAccum = Math.max(0, this.badAccum - dtSec * 0.5);
      this.goodAccum = Math.max(0, this.goodAccum - dtSec * 0.5);
    }

    return null;
  }
}
