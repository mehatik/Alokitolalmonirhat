import * as THREE from 'three';

/**
 * TECHNIQUES 01, 02, 03, 04, 08 — Procedural Noise, Sobel Normal Mapping,
 * Roughness / Packed R-G Roughness+AO, Ambient Occlusion Contact Disc,
 * Tileable Caustics texture, and authentic northern-Bangladesh rural surfaces.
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
  soilLayers: MaterialTextureSet;
  bamboo: MaterialTextureSet;
  tin: MaterialTextureSet;
  stone: MaterialTextureSet;
  thatch: MaterialTextureSet;
  wood: MaterialTextureSet;
  grass: MaterialTextureSet;
  fabric: MaterialTextureSet;
  madur: MaterialTextureSet;
  geobag: MaterialTextureSet;
  contactShadow: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  rippleSprite: THREE.CanvasTexture;
  smokeSprite: THREE.CanvasTexture;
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

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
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
  accentRGB?: [number, number, number];
  baseRoughness: number;
  roughnessVar: number;
  normalStrength: number;
  mode:
    | 'sand'
    | 'mud'
    | 'wetMud'
    | 'soilLayers'
    | 'bamboo'
    | 'tin'
    | 'thatch'
    | 'wood'
    | 'stone'
    | 'grass'
    | 'fabric'
    | 'madur'
    | 'geobag';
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
      const macro = fbm(u, v, 3, 3, recipe.seed);
      const mid = fbm(u, v, 6, 3, recipe.seed + 17);
      const grain = hash2(x, y, recipe.seed + 53);

      let h = macro * 0.6 + mid * 0.4;
      let mixT = h;
      let accentAmt = 0;
      let aoLocal = 1;
      let roughOverride: number | null = null;

      if (recipe.mode === 'sand') {
        const ripples = Math.sin((v * 14 + macro * 1.8) * Math.PI * 2) * 0.5 + 0.5;
        h = ripples * 0.42 + macro * 0.32 + mid * 0.16 + grain * 0.1;
        mixT = clamp01(h * 0.85 + grain * 0.18);
        // Occasional cool grey mica fleck typical of Teesta river sand
        if (grain > 0.985) accentAmt = 0.65;
        aoLocal = 0.84 + ripples * 0.16;
      } else if (recipe.mode === 'mud') {
        // Ridged cracks typical of packed riverbank silt loam
        const crackNoise = Math.abs(fbm(u, v, 5, 3, recipe.seed + 71) - 0.5) * 2;
        const crack = Math.pow(1 - clamp01(crackNoise * 4.5), 2.5);
        h = macro * 0.5 + mid * 0.35 + grain * 0.15 - crack * 0.42;
        mixT = clamp01(macro * 0.65 + mid * 0.35);
        accentAmt = crack * 0.85;
        aoLocal = 1 - crack * 0.48;
      } else if (recipe.mode === 'wetMud') {
        // Dark glistening alluvial mud with shallow puddle sheen variation
        const sheenPool = clamp01((macro - 0.42) * 3.0);
        const drag = Math.sin((u * 8 + macro * 1.6) * Math.PI * 2) * 0.12;
        h = macro * 0.48 + mid * 0.32 + drag + grain * 0.08;
        mixT = clamp01(h * 0.78 + (1 - sheenPool) * 0.22);
        roughOverride = 0.12 + (1 - sheenPool) * 0.42;
        aoLocal = 0.74 + h * 0.26;
      } else if (recipe.mode === 'soilLayers') {
        // Geological horizontal strata for exposed Teesta erosion cuts
        const warp = (macro - 0.5) * 0.12;
        const sv = v + warp;
        const band1 = Math.sin(sv * Math.PI * 10) * 0.5 + 0.5;
        const band2 = Math.sin(sv * Math.PI * 24 + 1.2) * 0.5 + 0.5;
        const slump = Math.pow(1 - clamp01(Math.abs(fbm(u, v * 0.35, 6, 3, recipe.seed + 19) - 0.5) * 6.5), 2.0);
        h = band1 * 0.36 + band2 * 0.2 + mid * 0.28 + grain * 0.16 - slump * 0.35;
        mixT = clamp01(band1 * 0.65 + mid * 0.35);
        // Dark rich topsoil band along top & dark moist clay near base
        const topDark = Math.max(0, 1 - sv * 4.5);
        accentAmt = clamp01(slump * 0.75 + topDark * 0.45);
        aoLocal = clamp01(0.66 + h * 0.36 - slump * 0.32);
      } else if (recipe.mode === 'bamboo') {
        // Split bamboo chatai herringbone weave + culm nodes
        const stripU = Math.floor(u * 12);
        const stripV = Math.floor(v * 12);
        const alt = (stripU + stripV) % 2 === 0;
        const fiber = alt
          ? Math.sin(u * Math.PI * 96 + macro * 2) * 0.08
          : Math.sin(v * Math.PI * 96 + macro * 2) * 0.08;
        const bevelU = Math.min(1, Math.min((u * 12) % 1, 1 - ((u * 12) % 1)) * 5.0);
        const bevelV = Math.min(1, Math.min((v * 12) % 1, 1 - ((v * 12) % 1)) * 5.0);
        const slat = alt ? bevelU : bevelV;
        const weave = (alt ? 0.54 : 0.44) + slat * 0.32 + fiber;
        const stripTone = hash2(stripU, stripV, recipe.seed + 41);
        h = clamp01(weave * 0.8 + mid * 0.2);
        mixT = clamp01(stripTone * 0.55 + mid * 0.3 + fiber * 1.5);
        aoLocal = clamp01(0.48 + slat * 0.52);
        accentAmt = stripTone < 0.16 ? 0.45 : 0;
      } else if (recipe.mode === 'tin') {
        // Realistic corrugated galvanized iron sheet + mottled edge rust
        const corr = Math.sin(u * Math.PI * 26) * 0.5 + 0.5;
        const corrSharp = Math.pow(corr, 0.82);
        const seam = Math.abs((v * 2) % 1 - 0.5) < 0.015 ? 0.22 : 0;
        const rustRaw = fbm(u, v, 3, 4, recipe.seed + 9) + (1 - v) * 0.18 - 0.56;
        const rust = clamp01(rustRaw * 2.5);
        h = corrSharp * 0.78 + mid * 0.12 - seam * 0.6 + rust * 0.08;
        mixT = clamp01(corrSharp * 0.25 + mid * 0.25);
        accentAmt = rust;
        roughOverride = 0.28 + rust * 0.58 + (1 - corrSharp) * 0.1;
        aoLocal = clamp01(0.62 + corrSharp * 0.38 - seam * 0.45);
      } else if (recipe.mode === 'thatch') {
        const straws = Math.sin(u * Math.PI * 44 + fbm(u, v, 6, 2, recipe.seed) * 2.8) * 0.5 + 0.5;
        const rows = Math.sin(v * Math.PI * 10) * 0.2;
        h = straws * 0.58 + mid * 0.26 + rows + grain * 0.08;
        mixT = clamp01(straws * 0.4 + macro * 0.6);
        aoLocal = clamp01(0.55 + h * 0.45);
      } else if (recipe.mode === 'wood') {
        // Aged weathered timber planks with vertical seam gaps & grain knots
        const plankIdx = Math.floor(u * 5);
        const plankEdge = Math.min((u * 5) % 1, 1 - ((u * 5) % 1));
        const seam = plankEdge < 0.04 ? 1 - plankEdge / 0.04 : 0;
        const pVar = hash2(plankIdx, 3, recipe.seed + 13);
        const rings = Math.sin((u * 14 + pVar * 4 + fbm(u, v * 0.5, 4, 3, recipe.seed) * 5.2) * Math.PI) * 0.5 + 0.5;
        h = rings * 0.48 + mid * 0.32 + grain * 0.12 - seam * 0.5;
        mixT = clamp01(rings * 0.45 + pVar * 0.35 + macro * 0.2);
        accentAmt = seam * 0.85;
        aoLocal = clamp01(0.65 + rings * 0.35 - seam * 0.55);
      } else if (recipe.mode === 'stone') {
        const cell = fbm(u, v, 6, 4, recipe.seed);
        h = Math.pow(cell, 1.35) * 0.85 + grain * 0.15;
        mixT = h;
        aoLocal = clamp01(0.56 + h * 0.44);
      } else if (recipe.mode === 'grass') {
        // Natural northern Bangladesh dry-to-olive riverbank grass with earthy specks
        const tuft = fbm(u, v, 10, 3, recipe.seed + 27);
        const blade = Math.sin((u * 32 + macro * 5) * Math.PI) * Math.cos((v * 28 + mid * 4) * Math.PI) * 0.15;
        h = macro * 0.4 + tuft * 0.38 + grain * 0.12 + blade;
        mixT = clamp01(macro * 0.65 + tuft * 0.35);
        accentAmt = clamp01((0.36 - macro) * 2.8); // subtle exposed earth/dry straw
        aoLocal = clamp01(0.6 + h * 0.4);
      } else if (recipe.mode === 'fabric') {
        // Handloom cotton cross-hatch weave for sarees, lungis, panjabis
        const warp = Math.sin(u * Math.PI * 80) * 0.5 + 0.5;
        const weft = Math.sin(v * Math.PI * 80) * 0.5 + 0.5;
        const fold = Math.sin((v * 3 + macro * 0.8) * Math.PI * 2) * 0.5 + 0.5;
        h = (warp * 0.35 + weft * 0.35) * 0.35 + fold * 0.45 + mid * 0.2;
        mixT = clamp01(fold * 0.55 + mid * 0.45);
        aoLocal = clamp01(0.76 + fold * 0.24);
      } else if (recipe.mode === 'madur') {
        // Traditional Bengali woven reed mat (madur) with subtle dyed border stripes
        const reed = Math.sin(v * Math.PI * 64) * 0.5 + 0.5;
        const thread = Math.sin(u * Math.PI * 28) * 0.5 + 0.5;
        h = reed * 0.52 + thread * 0.28 + mid * 0.2;
        mixT = clamp01(reed * 0.35 + mid * 0.65);
        const stripe =
          (v > 0.08 && v < 0.14) ||
          (v > 0.86 && v < 0.92) ||
          Math.abs(v - 0.5) < 0.025 ||
          Math.abs(u - 0.2) < 0.018 ||
          Math.abs(u - 0.8) < 0.018;
        accentAmt = stripe ? 0.82 : 0;
        aoLocal = clamp01(0.62 + reed * 0.38);
      } else if (recipe.mode === 'geobag') {
        // Coarse woven sand-filled geotextile bag used along Teesta erosion zones
        const weave = (Math.sin(u * Math.PI * 48) * Math.sin(v * Math.PI * 48)) * 0.5 + 0.5;
        const sag = Math.sin(u * Math.PI * 2) * Math.sin(v * Math.PI * 2) * 0.15;
        h = weave * 0.42 + macro * 0.35 + sag + grain * 0.1;
        mixT = clamp01(macro * 0.6 + mid * 0.4);
        aoLocal = clamp01(0.65 + weave * 0.35);
      }

      h = clamp01(h);
      height[y * size + x] = h;

      let r = recipe.baseRGB[0] + (recipe.altRGB[0] - recipe.baseRGB[0]) * mixT;
      let g = recipe.baseRGB[1] + (recipe.altRGB[1] - recipe.baseRGB[1]) * mixT;
      let b = recipe.baseRGB[2] + (recipe.altRGB[2] - recipe.baseRGB[2]) * mixT;
      if (recipe.accentRGB && accentAmt > 0.001) {
        r += (recipe.accentRGB[0] - r) * accentAmt;
        g += (recipe.accentRGB[1] - g) * accentAmt;
        b += (recipe.accentRGB[2] - b) * accentAmt;
      }

      // Technique 03 roughness map
      const roughVal = clamp01(
        roughOverride !== null
          ? roughOverride
          : recipe.baseRoughness + (0.5 - h) * recipe.roughnessVar
      );
      const roughByte = Math.round(roughVal * 255);
      const aoByte = Math.round(Math.max(0.38, Math.min(1, aoLocal)) * 255);

      const idx = (y * size + x) * 4;
      aImg.data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      aImg.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      aImg.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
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
  grad.addColorStop(0, 'rgba(6, 10, 8, 0.62)');
  grad.addColorStop(0.55, 'rgba(6, 10, 8, 0.28)');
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

function createRippleSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeRepeatCanvas(size);
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(205, 224, 236, 0.78)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(205, 224, 236, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 30, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSmokeSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeRepeatCanvas(size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(220, 218, 212, 0.52)');
  grad.addColorStop(0.5, 'rgba(200, 198, 192, 0.2)');
  grad.addColorStop(1, 'rgba(180, 180, 176, 0.0)');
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
 * Generates procedural PBR textures progressively across animation frames so
 * mobile browsers never freeze while loading.
 */
export async function generateTextureBankProgressive(
  size: number,
  maxAniso: number,
  onProgress?: (pct: number, label: string) => void
): Promise<ProceduralTextureBank> {
  const yieldFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  const clamped = Math.min(512, Math.max(256, size));

  const recipes: Array<{ key: string; label: string; recipe: SurfaceRecipe }> = [
    {
      key: 'sand',
      label: 'তিস্তার বালু তৈরি হচ্ছে…',
      recipe: {
        seed: 11,
        baseRGB: [170, 158, 138],
        altRGB: [204, 192, 168],
        accentRGB: [236, 232, 224],
        baseRoughness: 0.92,
        roughnessVar: 0.12,
        normalStrength: 1.9,
        mode: 'sand',
      },
    },
    {
      key: 'mud',
      label: 'নদীপাড়ের মাটি তৈরি হচ্ছে…',
      recipe: {
        seed: 23,
        baseRGB: [104, 82, 62],
        altRGB: [142, 114, 86],
        accentRGB: [52, 38, 28],
        baseRoughness: 0.9,
        roughnessVar: 0.16,
        normalStrength: 2.8,
        mode: 'mud',
      },
    },
    {
      key: 'wetMud',
      label: 'ভেজা পাড় তৈরি হচ্ছে…',
      recipe: {
        seed: 29,
        baseRGB: [62, 50, 39],
        altRGB: [92, 74, 58],
        baseRoughness: 0.22,
        roughnessVar: 0.24,
        normalStrength: 2.2,
        mode: 'wetMud',
      },
    },
    {
      key: 'soilLayers',
      label: 'ভাঙা পাড়ের মাটির স্তর তৈরি হচ্ছে…',
      recipe: {
        seed: 31,
        baseRGB: [96, 72, 52],
        altRGB: [146, 122, 92],
        accentRGB: [44, 34, 26],
        baseRoughness: 0.92,
        roughnessVar: 0.14,
        normalStrength: 3.4,
        mode: 'soilLayers',
      },
    },
    {
      key: 'bamboo',
      label: 'বাঁশের বেড়া তৈরি হচ্ছে…',
      recipe: {
        seed: 37,
        baseRGB: [120, 96, 58],
        altRGB: [174, 144, 92],
        accentRGB: [72, 56, 36],
        baseRoughness: 0.78,
        roughnessVar: 0.22,
        normalStrength: 3.2,
        mode: 'bamboo',
      },
    },
    {
      key: 'tin',
      label: 'ঢেউটিনের চাল তৈরি হচ্ছে…',
      recipe: {
        seed: 47,
        baseRGB: [126, 134, 136],
        altRGB: [164, 170, 170],
        accentRGB: [132, 68, 42],
        baseRoughness: 0.42,
        roughnessVar: 0.26,
        normalStrength: 3.8,
        mode: 'tin',
      },
    },
    {
      key: 'stone',
      label: 'পাথর ও বাঁধ তৈরি হচ্ছে…',
      recipe: {
        seed: 59,
        baseRGB: [106, 108, 104],
        altRGB: [158, 154, 144],
        baseRoughness: 0.8,
        roughnessVar: 0.22,
        normalStrength: 2.6,
        mode: 'stone',
      },
    },
    {
      key: 'thatch',
      label: 'খড়ের চাল তৈরি হচ্ছে…',
      recipe: {
        seed: 71,
        baseRGB: [132, 108, 60],
        altRGB: [188, 158, 92],
        baseRoughness: 0.94,
        roughnessVar: 0.08,
        normalStrength: 2.8,
        mode: 'thatch',
      },
    },
    {
      key: 'wood',
      label: 'কাঠের টেক্সচার তৈরি হচ্ছে…',
      recipe: {
        seed: 83,
        baseRGB: [88, 62, 42],
        altRGB: [134, 98, 66],
        accentRGB: [40, 28, 18],
        baseRoughness: 0.78,
        roughnessVar: 0.22,
        normalStrength: 2.7,
        mode: 'wood',
      },
    },
    {
      key: 'grass',
      label: 'সবুজ মাঠ তৈরি হচ্ছে…',
      recipe: {
        seed: 97,
        baseRGB: [64, 92, 48],
        altRGB: [122, 134, 68],
        accentRGB: [120, 96, 68],
        baseRoughness: 0.92,
        roughnessVar: 0.14,
        normalStrength: 2.2,
        mode: 'grass',
      },
    },
    {
      key: 'fabric',
      label: 'তাঁতের কাপড় তৈরি হচ্ছে…',
      recipe: {
        seed: 109,
        baseRGB: [224, 220, 214],
        altRGB: [252, 248, 242],
        baseRoughness: 0.9,
        roughnessVar: 0.1,
        normalStrength: 1.6,
        mode: 'fabric',
      },
    },
    {
      key: 'madur',
      label: 'মাদুরের বুনন তৈরি হচ্ছে…',
      recipe: {
        seed: 127,
        baseRGB: [176, 144, 92],
        altRGB: [212, 184, 126],
        accentRGB: [128, 42, 34],
        baseRoughness: 0.88,
        roughnessVar: 0.1,
        normalStrength: 2.6,
        mode: 'madur',
      },
    },
    {
      key: 'geobag',
      label: 'জিও-ব্যাগ তৈরি হচ্ছে…',
      recipe: {
        seed: 149,
        baseRGB: [132, 128, 118],
        altRGB: [168, 164, 152],
        baseRoughness: 0.92,
        roughnessVar: 0.1,
        normalStrength: 2.4,
        mode: 'geobag',
      },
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
  const rippleSprite = createRippleSpriteTexture();
  const smokeSprite = createSmokeSpriteTexture();
  const causticMap = createTileableCausticTexture(Math.min(256, clamped));
  const godRayTex = createGodRayTexture();
  onProgress?.(100, 'প্রস্তুত');

  return {
    sand: built.sand,
    mud: built.mud,
    wetMud: built.wetMud,
    soilLayers: built.soilLayers,
    bamboo: built.bamboo,
    tin: built.tin,
    stone: built.stone,
    thatch: built.thatch,
    wood: built.wood,
    grass: built.grass,
    fabric: built.fabric,
    madur: built.madur,
    geobag: built.geobag,
    contactShadow,
    glowSprite,
    rippleSprite,
    smokeSprite,
    causticMap,
    godRayTex,
    size: clamped,
    dispose: () => {
      Object.values(built).forEach((set) => set.dispose());
      contactShadow.dispose();
      glowSprite.dispose();
      rippleSprite.dispose();
      smokeSprite.dispose();
      causticMap.dispose();
      godRayTex.dispose();
    },
  };
}
