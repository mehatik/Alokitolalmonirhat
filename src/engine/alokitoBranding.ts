import * as THREE from 'three';

/**
 * Official Alokito Lalmonirhat Branding Module.
 *
 * Uses the EXACT user-supplied reference assets:
 * - Official logo: `${import.meta.env.BASE_URL}assets/aistudio/images__2__28bdbe64.png`
 *   (red arch with white hand symbol, red "আলোকিত লালমনিরহাট", green "আমাদের অঙ্গীকার").
 * - Volunteer uniform reference: vivid vermilion-red sleeveless community vest
 *   with small white official logo badge on left chest and exact Bengali back text:
 *   "আলোকিত লালমনিরহাট" rendered programmatically using Noto Sans Bengali so
 *   Unicode glyph shaping and connections remain sharp, accurate, and un-mirrored.
 */

export const OFFICIAL_LOGO_PATH = `${import.meta.env.BASE_URL}assets/aistudio/images__2__28bdbe64.png`;
export const VOLUNTEER_VEST_RED = 0xde2e12;
export const VOLUNTEER_VEST_RED_DARK = 0xb9220b;

let cachedLogoImg: HTMLImageElement | null = null;
let logoLoadPromise: Promise<HTMLImageElement | null> | null = null;
let fontsReadyPromise: Promise<void> | null = null;

function ensureBanglaFontLoaded(): Promise<void> {
  if (fontsReadyPromise) return fontsReadyPromise;
  fontsReadyPromise = (async () => {
    try {
      if (typeof document !== 'undefined' && document.fonts) {
        await Promise.allSettled([
          document.fonts.load('700 64px "Noto Sans Bengali"'),
          document.fonts.load('600 48px "Noto Sans Bengali"'),
          document.fonts.load('500 36px "Noto Sans Bengali"'),
          document.fonts.ready,
        ]);
      }
    } catch {
      // Fall back silently if document.fonts is unavailable
    }
  })();
  return fontsReadyPromise;
}

export function loadOfficialLogoImage(): Promise<HTMLImageElement | null> {
  if (cachedLogoImg) return Promise.resolve(cachedLogoImg);
  if (logoLoadPromise) return logoLoadPromise;
  logoLoadPromise = new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedLogoImg = img;
      resolve(img);
    };
    img.onerror = () => {
      resolve(null);
    };
    img.src = OFFICIAL_LOGO_PATH;
  });
  return logoLoadPromise;
}

/**
 * Draws the official logo preserving exact aspect ratio, colors, and typography.
 * If the image has not finished loading yet, draws a neutral white placeholder frame
 * and automatically redraws once loaded.
 */
function drawLogoContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  boxW: number,
  boxH: number,
  fillWhitePlate = false
): void {
  if (fillWhitePlate) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, boxW, boxH);
  }
  if (!img || !img.naturalWidth || !img.naturalHeight) return;
  const aspect = img.naturalWidth / img.naturalHeight;
  let dw = boxW;
  let dh = boxW / aspect;
  if (dh > boxH) {
    dh = boxH;
    dw = boxH * aspect;
  }
  const dx = x + (boxW - dw) * 0.5;
  const dy = y + (boxH - dh) * 0.5;
  ctx.drawImage(img, dx, dy, dw, dh);
}

/**
 * Creates a crisp woven fabric canvas texture for the BACK of the official red
 * Alokito Lalmonirhat volunteer vest with the exact Bengali lettering:
 *   "আলোকিত লালমনিরহাট"
 * Subtle twill weave, stitched yoke seam, and gentle crease variation keep it grounded.
 */
export function createVolunteerVestBackTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData = { cloned: true };

  const render = () => {
    // Rich vermilion-red cotton/poly volunteer vest base matching Reference Photo 2
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#ea3a18');
    grad.addColorStop(0.32, '#df2e11');
    grad.addColorStop(0.76, '#cd260e');
    grad.addColorStop(1.0, '#ae1e09');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical woven twill fabric texture
    ctx.fillStyle = 'rgba(0,0,0,0.035)';
    for (let x = 0; x < w; x += 6) {
      ctx.fillRect(x, 0, 2, h);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 0; y < h; y += 10) {
      ctx.fillRect(0, y, w, 2);
    }

    // Soft natural vertical cloth fold shading
    for (const [fx, fw, alpha] of [
      [180, 90, 0.08],
      [512, 110, 0.05],
      [840, 85, 0.09],
    ] as const) {
      const fg = ctx.createLinearGradient(fx - fw, 0, fx + fw, 0);
      fg.addColorStop(0, 'rgba(60,0,0,0)');
      fg.addColorStop(0.5, `rgba(60,0,0,${alpha})`);
      fg.addColorStop(1, 'rgba(60,0,0,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(fx - fw, 0, fw * 2, h);
    }

    // Subtle upper shoulder yoke stitching seam
    ctx.strokeStyle = 'rgba(110, 12, 4, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 165);
    ctx.lineTo(w, 165);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 190, 170, 0.25)';
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 174);
    ctx.lineTo(w, 174);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bottom hem stitching
    ctx.strokeStyle = 'rgba(90, 8, 2, 0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, h - 58);
    ctx.lineTo(w, h - 58);
    ctx.stroke();

    // EXACT Bengali back branding: "আলোকিত লালমনিরহাট"
    // Stacked cleanly in two large balanced lines AND/OR wide crisp layout —
    // measured dynamically so it stays sharply legible across the shoulders without clipping!
    const text = 'আলোকিত লালমনিরহাট';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Single horizontal line across upper-mid back (per spec: horizontally aligned)
    let fontSize = 98;
    ctx.font = `700 ${fontSize}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
    const maxW = w * 0.86;
    const measured = ctx.measureText(text).width;
    if (measured > maxW && measured > 0) {
      fontSize = Math.floor(fontSize * (maxW / measured));
      ctx.font = `700 ${fontSize}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
    }

    // Subtle screen-print edge shadow for realism
    ctx.fillStyle = 'rgba(85, 8, 2, 0.32)';
    ctx.fillText(text, w * 0.5 + 3, 408 + 4);

    // Crisp opaque white screen-printed Bengali lettering
    ctx.fillStyle = '#fcfaf7';
    ctx.fillText(text, w * 0.5, 408);

    // Subtle clean thin underline rule echoing rally banner discipline
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.fillRect(w * 0.16, 480, w * 0.68, 8);

    // Small crisp second print line for close-up authenticity: "আলোকিত" arch emblem silhouette?
    // Keep strictly aligned to the prompt: no invented logos or replacement marks!
    tex.needsUpdate = true;
  };

  render();
  void ensureBanglaFontLoaded().then(render);
  return tex;
}

/**
 * Crisp white chest logo patch texture displaying the EXACT official Alokito Lalmonirhat PNG.
 */
export function createChestLogoPatchTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData = { cloned: true };

  const render = (img: HTMLImageElement | null) => {
    ctx.fillStyle = '#fbfaf8';
    ctx.fillRect(0, 0, size, size);
    // Subtle stitched border
    ctx.strokeStyle = 'rgba(180,175,168,0.65)';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, size - 8, size - 8);
    drawLogoContain(ctx, img, 16, 12, size - 32, size - 24, false);
    tex.needsUpdate = true;
  };

  render(cachedLogoImg);
  void loadOfficialLogoImage().then(render);
  return tex;
}

let sharedVestBackTex: THREE.CanvasTexture | null = null;
let sharedChestLogoTex: THREE.CanvasTexture | null = null;

/**
 * Shared cached volunteer vest textures reused by all ~30 Chapter 2 volunteers
 * (tagged cloned:false so scene teardown preserves the cache across chapter reloads).
 */
export function getSharedVolunteerVestTextures(): {
  backTex: THREE.CanvasTexture;
  chestLogoTex: THREE.CanvasTexture;
} {
  if (!sharedVestBackTex) {
    sharedVestBackTex = createVolunteerVestBackTexture();
    sharedVestBackTex.userData = { cloned: false };
  }
  if (!sharedChestLogoTex) {
    sharedChestLogoTex = createChestLogoPatchTexture();
    sharedChestLogoTex.userData = { cloned: false };
  }
  return { backTex: sharedVestBackTex, chestLogoTex: sharedChestLogoTex };
}

/**
 * High-resolution official vinyl campaign banner inspired directly by Reference Photo 2:
 * White background, soft green left-edge diagonal accent, pale sky-blue wash on right,
 * official Alokito Lalmonirhat logo PNG (exact aspect ratio & colors), and crisp Bengali copy.
 */
export function createOfficialBannerTexture(opts: {
  tagline?: string;
  headline: string;
  subline?: string;
  width?: number;
  height?: number;
}): THREE.CanvasTexture {
  const w = opts.width ?? 1024;
  const h = opts.height ?? 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData = { cloned: true };

  const render = (img: HTMLImageElement | null) => {
    // Clean white vinyl base with very soft rally-photo sky-blue wash right side
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0.0, '#ffffff');
    bg.addColorStop(0.65, '#f4fafc');
    bg.addColorStop(1.0, '#dceef7');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle green curved/angled edge ribbon echoing Reference Photo 2 left side
    ctx.fillStyle = '#128546';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.055, 0);
    ctx.lineTo(w * 0.025, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Subtle red top/bottom pin-stripe border
    ctx.fillStyle = '#c82022';
    ctx.fillRect(0, 0, w, 10);
    ctx.fillStyle = '#0f7a3f';
    ctx.fillRect(0, h - 10, w, 10);

    // Exact official logo plate on left (preserves original aspect ratio & red/green colors)
    const logoBoxW = Math.floor(h * 0.78);
    const logoBoxH = Math.floor(h * 0.78);
    drawLogoContain(
      ctx,
      img,
      Math.floor(w * 0.06),
      Math.floor((h - logoBoxH) * 0.5),
      logoBoxW,
      logoBoxH,
      true
    );

    // Divider line
    const divX = Math.floor(w * 0.06 + logoBoxW + 24);
    ctx.fillStyle = 'rgba(18, 133, 70, 0.22)';
    ctx.fillRect(divX, 48, 3, h - 96);

    const textAreaX = divX + 36;
    const textAreaW = w - textAreaX - 36;
    const textCenterX = textAreaX + textAreaW * 0.5;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Top green header ("আলোকিত লালমনিরহাট : আমাদের অঙ্গীকার")
    const topLine = opts.tagline ?? 'আলোকিত লালমনিরহাট : আমাদের অঙ্গীকার';
    let topSize = 38;
    ctx.font = `600 ${topSize}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
    const topW = ctx.measureText(topLine).width;
    if (topW > textAreaW && topW > 0) {
      topSize = Math.floor(topSize * (textAreaW / topW));
      ctx.font = `600 ${topSize}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
    }
    ctx.fillStyle = '#0f6e3a';
    ctx.fillText(topLine, textCenterX, h * 0.28);

    // Bold crimson headline (echoing Rally Photo red display typography)
    let headSize = 86;
    ctx.font = `700 ${headSize}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
    const headW = ctx.measureText(opts.headline).width;
    if (headW > textAreaW && headW > 0) {
      headSize = Math.floor(headSize * (textAreaW / headW));
      ctx.font = `700 ${headSize}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
    }
    ctx.fillStyle = '#c82022';
    ctx.fillText(opts.headline, textCenterX, opts.subline ? h * 0.56 : h * 0.61);

    if (opts.subline) {
      let subSize = 30;
      ctx.font = `500 ${subSize}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
      const subW = ctx.measureText(opts.subline).width;
      if (subW > textAreaW && subW > 0) {
        subSize = Math.floor(subSize * (textAreaW / subW));
        ctx.font = `500 ${subSize}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
      }
      ctx.fillStyle = '#254236';
      ctx.fillText(opts.subline, textCenterX, h * 0.8);
    }

    // Soft vinyl grommet rings near corners
    ctx.strokeStyle = 'rgba(110,115,118,0.65)';
    ctx.lineWidth = 4;
    for (const [gx, gy] of [
      [26, 26],
      [w - 26, 26],
      [26, h - 26],
      [w - 26, h - 26],
    ]) {
      ctx.beginPath();
      ctx.arc(gx, gy, 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    tex.needsUpdate = true;
  };

  render(cachedLogoImg);
  void Promise.all([loadOfficialLogoImage(), ensureBanglaFontLoaded()]).then(([img]) => render(img));
  return tex;
}

/**
 * Vertical official paper/vinyl awareness poster featuring the exact official Alokito logo.
 */
export function createOfficialPosterTexture(headline: string, subline?: string): THREE.CanvasTexture {
  const w = 384;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData = { cloned: true };

  const render = (img: HTMLImageElement | null) => {
    ctx.fillStyle = '#fcfaf4';
    ctx.fillRect(0, 0, w, h);

    // Subtle green header & red footer bars
    ctx.fillStyle = '#0f7a3f';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = '#c82022';
    ctx.fillRect(0, h - 22, w, 22);

    ctx.strokeStyle = 'rgba(15,122,63,0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 34, w - 24, h - 68);

    // Exact official logo centered in upper half
    drawLogoContain(ctx, img, 84, 52, 216, 210, true);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let hs = 46;
    ctx.font = `700 ${hs}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
    const hw = ctx.measureText(headline).width;
    if (hw > w - 48 && hw > 0) {
      hs = Math.floor(hs * ((w - 48) / hw));
      ctx.font = `700 ${hs}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
    }
    ctx.fillStyle = '#c82022';
    ctx.fillText(headline, w * 0.5, 336);

    if (subline) {
      let ss = 26;
      ctx.font = `600 ${ss}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
      const sw = ctx.measureText(subline).width;
      if (sw > w - 44 && sw > 0) {
        ss = Math.floor(ss * ((w - 44) / sw));
        ctx.font = `600 ${ss}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
      }
      ctx.fillStyle = '#0f6e3a';
      ctx.fillText(subline, w * 0.5, 412);
    }

    tex.needsUpdate = true;
  };

  render(cachedLogoImg);
  void Promise.all([loadOfficialLogoImage(), ensureBanglaFontLoaded()]).then(([img]) => render(img));
  return tex;
}

/**
 * Painted Bengali wooden/tin shop signboard texture (for Jalil's store, school building, tea stall).
 */
export function createBanglaSignTexture(opts: {
  title: string;
  subtitle?: string;
  bgColor: string;
  textColor: string;
  accentColor?: string;
  includeLogo?: boolean;
}): THREE.CanvasTexture {
  const w = 768;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.userData = { cloned: true };

  const render = (img: HTMLImageElement | null) => {
    ctx.fillStyle = opts.bgColor;
    ctx.fillRect(0, 0, w, h);

    // Subtle weathering edge border
    ctx.strokeStyle = opts.accentColor ?? 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    let textX = w * 0.5;
    let maxW = w - 64;
    if (opts.includeLogo) {
      drawLogoContain(ctx, img, 24, 18, 148, h - 36, true);
      textX = 192 + (w - 216) * 0.5;
      maxW = w - 230;
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let ts = 62;
    ctx.font = `700 ${ts}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
    const tw = ctx.measureText(opts.title).width;
    if (tw > maxW && tw > 0) {
      ts = Math.floor(ts * (maxW / tw));
      ctx.font = `700 ${ts}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
    }
    ctx.fillStyle = opts.textColor;
    ctx.fillText(opts.title, textX, opts.subtitle ? h * 0.41 : h * 0.52);

    if (opts.subtitle) {
      let ss = 30;
      ctx.font = `500 ${ss}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
      const sw = ctx.measureText(opts.subtitle).width;
      if (sw > maxW && sw > 0) {
        ss = Math.floor(ss * (maxW / sw));
        ctx.font = `500 ${ss}px "Noto Sans Bengali", "Hind Siliguri", sans-serif`;
      }
      ctx.fillStyle = opts.textColor;
      ctx.globalAlpha = 0.88;
      ctx.fillText(opts.subtitle, textX, h * 0.75);
      ctx.globalAlpha = 1;
    }

    tex.needsUpdate = true;
  };

  render(cachedLogoImg);
  if (opts.includeLogo) {
    void Promise.all([loadOfficialLogoImage(), ensureBanglaFontLoaded()]).then(([img]) => render(img));
  } else {
    void ensureBanglaFontLoaded().then(() => render(null));
  }
  return tex;
}

/**
 * Physical hung official Alokito vinyl campaign banner on two bamboo poles with rope ties.
 */
export function buildOfficialCampaignBanner(opts: {
  width?: number;
  height?: number;
  headline: string;
  tagline?: string;
  subline?: string;
  withPoles?: boolean;
}): THREE.Group {
  const w = opts.width ?? 4.6;
  const h = opts.height ?? 1.55;
  const g = new THREE.Group();
  g.name = 'official_alokito_banner';

  const bannerTex = createOfficialBannerTexture({
    headline: opts.headline,
    tagline: opts.tagline,
    subline: opts.subline,
  });

  const frontMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.76,
    metalness: 0.02,
    side: THREE.FrontSide,
  });
  const backMat = new THREE.MeshStandardMaterial({
    color: 0xe6e3dc,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.FrontSide,
  });

  const clothGeo = new THREE.PlaneGeometry(w, h, 8, 2);
  // Subtle natural vinyl wave so it never looks flat like a UI card
  const pos = clothGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    pos.setZ(i, Math.sin((px / w) * Math.PI * 3) * 0.025 + Math.cos((py / h) * Math.PI) * 0.015);
  }
  clothGeo.computeVertexNormals();

  const front = new THREE.Mesh(clothGeo, frontMat);
  const back = new THREE.Mesh(clothGeo, backMat);
  back.rotation.y = Math.PI;
  back.position.z = -0.01;
  g.add(front, back);

  if (opts.withPoles) {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x624a2e, roughness: 0.88 });
    const poleH = h + 1.45;
    for (const sx of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.056, poleH, 7), poleMat);
      pole.position.set(sx * (w * 0.5 + 0.14), -0.58, 0);
      g.add(pole);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, w + 0.36, 6), poleMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, h * 0.5 + 0.04, 0);
    g.add(bar);
  }

  return g;
}

/**
 * Folded official red Alokito volunteer vest prop (Scene 2.6 Dawn Ending & Scene 2.3 Bench).
 */
export function buildFoldedVolunteerVest(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'folded_red_vest';

  const backTex = createVolunteerVestBackTexture();
  const baseMat = new THREE.MeshStandardMaterial({ color: VOLUNTEER_VEST_RED, roughness: 0.9 });
  const topMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.88 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.085, 0.3), baseMat);
  body.position.y = 0.043;
  const topFlap = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.27), topMat);
  topFlap.rotation.x = -Math.PI / 2;
  topFlap.position.y = 0.088;
  g.add(body, topFlap);
  return g;
}

/**
 * Rolled vinyl campaign banner prop showing red/green edge stripe and rope tie (Scene 2.6 Dawn Ending).
 */
export function buildRolledBannerProp(length = 1.45): THREE.Group {
  const g = new THREE.Group();
  g.name = 'rolled_campaign_banner';

  const rollMat = new THREE.MeshStandardMaterial({ color: 0xf4f3ee, roughness: 0.82 });
  const greenBandMat = new THREE.MeshStandardMaterial({ color: 0x0f7a3f, roughness: 0.82 });
  const redBandMat = new THREE.MeshStandardMaterial({ color: 0xc82022, roughness: 0.82 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xa48858, roughness: 0.95 });

  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, length, 12), rollMat);
  roll.rotation.z = Math.PI / 2;
  roll.position.y = 0.068;

  const endG = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.071, 0.16, 12), greenBandMat);
  endG.rotation.z = Math.PI / 2;
  endG.position.set(-length * 0.34, 0.068, 0);

  const endR = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.071, 0.16, 12), redBandMat);
  endR.rotation.z = Math.PI / 2;
  endR.position.set(length * 0.32, 0.068, 0);

  const tie1 = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.01, 6, 14), ropeMat);
  tie1.rotation.y = Math.PI / 2;
  tie1.position.set(-length * 0.18, 0.068, 0);
  const tie2 = tie1.clone();
  tie2.position.x = length * 0.18;

  g.add(roll, endG, endR, tie1, tie2);
  return g;
}
