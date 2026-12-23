import * as THREE from 'three';

/**
 * TECHNIQUES 01, 02, 03, 04, 08 — Procedural Noise, Sobel Normal Mapping,
 * Roughness / Packed R-G Roughness+AO, Ambient Occlusion Contact Disc,
 * and Tileable Caustics texture.
 * Zero external image dependencies.
 */

export interface MaterialTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
  /** Mobile packed map: R = roughness, G = AO */
  packedRoughAoMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface ProceduralTextureBank {
  sand: MaterialTextureSet;
  mud: MaterialTextureSet;
  wetMud: MaterialTextureSet;
  bamboo: MaterialTextureSet;
  tin: MaterialTextureSet;
  stone: MaterialTextureSet;
  thatch: MaterialTextureSet;
  wood: MaterialTextureSet;
  grass: MaterialTextureSet;
  contactShadow: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  causticMap: THREE.CanvasTexture;
  godRayTex: THREE.CanvasTexture;
  size: number;
  dispose: () => void;
}

// Fast deterministic hash for value noise / FBM
function hash2(ix: number, iy: number, seed: number): number {
  let n = ix * 374761393 + iy * 668265263 + seed * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function tileableNoise(x: number, y: number, period: number, seed: number): number {
  const gx = x * period;
  const gy = y * period;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = gx - ix;
  const fy = gy - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);

  const x0 = ((ix % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((iy % period) + period) % period;
  const y1 = (y0 + 1) % period;

  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);

  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

// Technique 01: Procedural FBM noise
function fbm(u: number, v: number, basePeriod: number, octaves: number, seed: number): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += tileableNoise(u, v, basePeriod * freq, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return value / norm;
}

// Technique 02: Derive tangent-space normal map from height buffer using Sobel operator
function buildSobelNormalTexture(
  height: Float32Array,
  size: number,
  strength: number
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1;
      const len = Math.hypot(dx, dy, dz) || 1;

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRepeatCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(tex: THREE.CanvasTexture, isColor: boolean, maxAniso: number): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

interface SurfaceRecipe {
  seed: number;
  baseRGB: [number, number, number];
  altRGB: [number, number, number];
  baseRoughness: number;
  roughnessVar: number;
  normalStrength: number;
  mode: 'fbm' | 'bamboo' | 'tin' | 'thatch' | 'wood' | 'stone';
}

function generateSurfaceSet(
  recipe: SurfaceRecipe,
  size: number,
  maxAniso: number
): MaterialTextureSet {
  const [albedoC, aCtx] = makeRepeatCanvas(size);
  const [roughC, rCtx] = makeRepeatCanvas(size);
  const [aoC, aoCtx] = makeRepeatCanvas(size);
  const [packedC, pCtx] = makeRepeatCanvas(size);

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const aoImg = aoCtx.createImageData(size, size);
  const pImg = pCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let h = fbm(u, v, 4, 4, recipe.seed);

      if (recipe.mode === 'bamboo') {
        const slats = Math.sin(u * Math.PI * 16) * 0.5 + 0.5;
        const weave = Math.sin((u * 8 + Math.floor(v * 12)) * Math.PI) * 0.14;
        const node = Math.pow(Math.abs(Math.sin(v * Math.PI * 6)), 14) * 0.25;
        h = h * 0.28 + slats * 0.52 + weave + node;
      } else if (recipe.mode === 'tin') {
        const corr = Math.sin(u * Math.PI * 24) * 0.5 + 0.5;
        const rust = Math.max(0, fbm(u, v, 3, 3, recipe.seed + 9) - 0.52) * 1.4;
        h = corr * 0.72 + h * 0.18 + rust * 0.1;
      } else if (recipe.mode === 'thatch') {
        const straws = Math.sin(u * Math.PI * 36 + fbm(u, v, 6, 2, recipe.seed) * 2.5) * 0.5 + 0.5;
        const rows = Math.sin(v * Math.PI * 8) * 0.18;
        h = straws * 0.58 + h * 0.3 + rows;
      } else if (recipe.mode === 'wood') {
        const grain = Math.sin(u * Math.PI * 12 + fbm(u, v, 4, 3, recipe.seed) * 5.0) * 0.5 + 0.5;
        h = grain * 0.55 + h * 0.45;
      } else if (recipe.mode === 'stone') {
        const cell = fbm(u, v, 6, 4, recipe.seed);
        h = Math.pow(cell, 1.35);
      }

      h = Math.max(0, Math.min(1, h));
      height[y * size + x] = h;

      // Technique 01 albedo blend
      const t = recipe.mode === 'tin'
        ? Math.max(0, Math.min(1, (fbm(u, v, 3, 3, recipe.seed + 9) - 0.48) * 2.0))
        : h;
      const r = Math.round(recipe.baseRGB[0] + (recipe.altRGB[0] - recipe.baseRGB[0]) * t);
      const g = Math.round(recipe.baseRGB[1] + (recipe.altRGB[1] - recipe.baseRGB[1]) * t);
      const b = Math.round(recipe.baseRGB[2] + (recipe.altRGB[2] - recipe.baseRGB[2]) * t);

      // Technique 03 roughness map
      const roughVal = Math.max(
        0.06,
        Math.min(0.98, recipe.baseRoughness + (0.5 - h) * recipe.roughnessVar)
      );
      const roughByte = Math.round(roughVal * 255);

      // Technique 04 baked AO (darker in crevices)
      const aoVal = Math.max(0.45, Math.min(1, 0.55 + h * 0.45));
      const aoByte = Math.round(aoVal * 255);

      const idx = (y * size + x) * 4;
      aImg.data[idx] = r;
      aImg.data[idx + 1] = g;
      aImg.data[idx + 2] = b;
      aImg.data[idx + 3] = 255;

      rImg.data[idx] = roughByte;
      rImg.data[idx + 1] = roughByte;
      rImg.data[idx + 2] = roughByte;
      rImg.data[idx + 3] = 255;

      aoImg.data[idx] = aoByte;
      aoImg.data[idx + 1] = aoByte;
      aoImg.data[idx + 2] = aoByte;
      aoImg.data[idx + 3] = 255;

      // Mobile packed map: R = roughness, G = AO
      pImg.data[idx] = roughByte;
      pImg.data[idx + 1] = aoByte;
      pImg.data[idx + 2] = 255;
      pImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  aoCtx.putImageData(aoImg, 0, 0);
  pCtx.putImageData(pImg, 0, 0);

  const map = configureTexture(new THREE.CanvasTexture(albedoC), true, maxAniso);
  const roughnessMap = configureTexture(new THREE.CanvasTexture(roughC), false, maxAniso);
  const aoMap = configureTexture(new THREE.CanvasTexture(aoC), false, maxAniso);
  const packedRoughAoMap = configureTexture(new THREE.CanvasTexture(packedC), false, maxAniso);
  const normalMap = buildSobelNormalTexture(height, size, recipe.normalStrength);

  return {
    map,
    normalMap,
    roughnessMap,
    aoMap,
    packedRoughAoMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
      aoMap.dispose();
      packedRoughAoMap.dispose();
    },
  };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeRepeatCanvas(size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(6, 10, 8, 0.58)');
  grad.addColorStop(0.55, 'rgba(6, 10, 8, 0.24)');
  grad.addColorStop(1, 'rgba(6, 10, 8, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeRepeatCanvas(size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 240, 195, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 196, 98, 0.55)');
  grad.addColorStop(0.65, 'rgba(242, 162, 64, 0.16)');
  grad.addColorStop(1, 'rgba(242, 162, 64, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Technique 08 mobile fallback: tileable baked Voronoi/Worley caustic texture
function createTileableCausticTexture(size = 256): THREE.CanvasTexture {
  const [c, ctx] = makeRepeatCanvas(size);
  const img = ctx.createImageData(size, size);
  const count = 20;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < count; i++) {
    pts.push([hash2(i, 1, 77), hash2(i, 2, 91)]);
  }
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let d1 = 10;
      let d2 = 10;
      for (let i = 0; i < count; i++) {
        let dx = Math.abs(u - pts[i][0]);
        let dy = Math.abs(v - pts[i][1]);
        if (dx > 0.5) dx = 1 - dx;
        if (dy > 0.5) dy = 1 - dy;
        const d = Math.hypot(dx, dy);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }
      const edge = Math.max(0, 1 - (d2 - d1) * 11);
      const val = Math.pow(edge, 2.2);
      const b = Math.round(Math.min(255, val * 255));
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(b * 0.85);
      img.data[idx + 1] = b;
      img.data[idx + 2] = Math.round(b * 0.92);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGodRayTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeRepeatCanvas(128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255, 226, 168, 0.28)');
  grad.addColorStop(0.5, 'rgba(255, 212, 136, 0.12)');
  grad.addColorStop(1, 'rgba(255, 200, 110, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const sideGrad = ctx.createLinearGradient(0, 0, 128, 0);
  sideGrad.addColorStop(0, 'rgba(0,0,0,0)');
  sideGrad.addColorStop(0.3, 'rgba(255,255,255,1)');
  sideGrad.addColorStop(0.7, 'rgba(255,255,255,1)');
  sideGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates procedural textures progressively across animation frames so
 * mobile browsers never freeze while loading.
 */
export async function generateTextureBankProgressive(
  size: number,
  maxAniso: number,
  onProgress?: (pct: number, label: string) => void
): Promise<ProceduralTextureBank> {
  const yieldFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  const clamped = Math.min(512, size); // keep CPU generation crisp and fast (512 max at runtime; desktop gets Sobel detail)

  const recipes: Array<{ key: string; label: string; recipe: SurfaceRecipe }> = [
    {
      key: 'sand',
      label: 'তিস্তার বালু তৈরি হচ্ছে…',
      recipe: { seed: 11, baseRGB: [188, 166, 126], altRGB: [222, 204, 165], baseRoughness: 0.9, roughnessVar: 0.14, normalStrength: 1.6, mode: 'fbm' },
    },
    {
      key: 'mud',
      label: 'নদীপাড়ের মাটি তৈরি হচ্ছে…',
      recipe: { seed: 23, baseRGB: [118, 92, 66], altRGB: [154, 122, 88], baseRoughness: 0.88, roughnessVar: 0.18, normalStrength: 2.2, mode: 'fbm' },
    },
    {
      key: 'wetMud',
      label: 'ভেজা পাড় তৈরি হচ্ছে…',
      recipe: { seed: 29, baseRGB: [72, 56, 42], altRGB: [98, 76, 56], baseRoughness: 0.24, roughnessVar: 0.18, normalStrength: 1.9, mode: 'fbm' },
    },
    {
      key: 'bamboo',
      label: 'বাঁশের বেড়া তৈরি হচ্ছে…',
      recipe: { seed: 37, baseRGB: [132, 108, 66], altRGB: [184, 156, 98], baseRoughness: 0.72, roughnessVar: 0.24, normalStrength: 2.8, mode: 'bamboo' },
    },
    {
      key: 'tin',
      label: 'ঢেউটিনের চাল তৈরি হচ্ছে…',
      recipe: { seed: 47, baseRGB: [122, 134, 138], altRGB: [158, 96, 68], baseRoughness: 0.42, roughnessVar: 0.28, normalStrength: 3.1, mode: 'tin' },
    },
    {
      key: 'stone',
      label: 'পাথর ও বাঁধ তৈরি হচ্ছে…',
      recipe: { seed: 59, baseRGB: [110, 114, 110], altRGB: [162, 160, 150], baseRoughness: 0.78, roughnessVar: 0.24, normalStrength: 2.6, mode: 'stone' },
    },
    {
      key: 'thatch',
      label: 'খড়ের চাল তৈরি হচ্ছে…',
      recipe: { seed: 71, baseRGB: [138, 112, 62], altRGB: [194, 164, 96], baseRoughness: 0.92, roughnessVar: 0.1, normalStrength: 2.6, mode: 'thatch' },
    },
    {
      key: 'wood',
      label: 'কাঠের টেক্সচার তৈরি হচ্ছে…',
      recipe: { seed: 83, baseRGB: [96, 68, 44], altRGB: [142, 104, 68], baseRoughness: 0.74, roughnessVar: 0.22, normalStrength: 2.1, mode: 'wood' },
    },
    {
      key: 'grass',
      label: 'সবুজ মাঠ তৈরি হচ্ছে…',
      recipe: { seed: 97, baseRGB: [62, 104, 52], altRGB: [112, 146, 68], baseRoughness: 0.88, roughnessVar: 0.14, normalStrength: 1.8, mode: 'fbm' },
    },
  ];

  const built: Record<string, MaterialTextureSet> = {};
  for (let i = 0; i < recipes.length; i++) {
    const item = recipes[i];
    onProgress?.(Math.round(((i + 0.5) / (recipes.length + 1)) * 100), item.label);
    await yieldFrame();
    built[item.key] = generateSurfaceSet(item.recipe, clamped, maxAniso);
  }

  onProgress?.(94, 'আলোর কস্টিক্স ও ছায়া তৈরি হচ্ছে…');
  await yieldFrame();
  const contactShadow = createContactShadowTexture();
  const glowSprite = createGlowSpriteTexture();
  const causticMap = createTileableCausticTexture(Math.min(256, clamped));
  const godRayTex = createGodRayTexture();
  onProgress?.(100, 'প্রস্তুত');

  return {
    sand: built.sand,
    mud: built.mud,
    wetMud: built.wetMud,
    bamboo: built.bamboo,
    tin: built.tin,
    stone: built.stone,
    thatch: built.thatch,
    wood: built.wood,
    grass: built.grass,
    contactShadow,
    glowSprite,
    causticMap,
    godRayTex,
    size: clamped,
    dispose: () => {
      Object.values(built).forEach((set) => set.dispose());
      contactShadow.dispose();
      glowSprite.dispose();
      causticMap.dispose();
      godRayTex.dispose();
    },
  };
}
