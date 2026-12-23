import * as THREE from 'three';
import type { ProceduralTextureBank } from './textures';
import { createSurfaceMaterial, buildGlowBulb } from './sceneProps';
import { createBanglaSignTexture } from './alokitoBranding';

/**
 * Authentic rural Lalmonirhat procedural environment props for Chapter 2:
 * Volunteer camp tables/chairs/noticeboards, bazaar shops with Bengali signboards,
 * utility poles & sagging cables, bicycles, rural school building, rice-sorting
 * kula tray & utensils, instanced seated students, and subtle market dust motes.
 * 100% self-contained procedural geometry (zero external downloads).
 */

function hash1(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Molded rural Bangladeshi plastic chair (tapered legs, flat seat, curved slatted back).
 */
export function buildPlasticChair(color = 0x1b6d6e): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.05 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.045, 0.42), mat);
  seat.position.y = 0.44;
  g.add(seat);

  const legGeo = new THREE.CylinderGeometry(0.022, 0.018, 0.44, 6);
  [
    [-0.17, -0.17],
    [0.17, -0.17],
    [-0.17, 0.17],
    [0.17, 0.17],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mat);
    leg.position.set(lx, 0.22, lz);
    leg.rotation.z = lx > 0 ? -0.05 : 0.05;
    leg.rotation.x = lz > 0 ? 0.05 : -0.05;
    g.add(leg);
  });

  // Backrest slats
  for (const bx of [-0.18, 0.18]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.46, 0.036), mat);
    post.position.set(bx, 0.67, -0.19);
    post.rotation.x = -0.12;
    g.add(post);
  }
  const topSlat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.034), mat);
  topSlat.position.set(0, 0.84, -0.215);
  topSlat.rotation.x = -0.12;
  const midSlat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.075, 0.03), mat);
  midSlat.position.set(0, 0.68, -0.195);
  midSlat.rotation.x = -0.12;
  g.add(topSlat, midSlat);
  return g;
}

/**
 * Weathered wooden campaign/tea table with optional poster stack and steel tea kettle/cups.
 */
export function buildWoodenPrepTable(
  tex: ProceduralTextureBank,
  opts: {
    width?: number;
    depth?: number;
    withTea?: boolean;
    posterTex?: THREE.CanvasTexture;
    castShadow?: boolean;
  } = {}
): THREE.Group {
  const w = opts.width ?? 1.8;
  const d = opts.depth ?? 0.85;
  const g = new THREE.Group();
  const woodMat = createSurfaceMaterial(tex.wood, { repeat: [2, 1], color: 0x9b7450, roughness: 0.85 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x563d28, roughness: 0.9 });

  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), woodMat);
  top.position.y = 0.74;
  top.castShadow = opts.castShadow ?? false;
  top.receiveShadow = true;
  g.add(top);

  const legGeo = new THREE.BoxGeometry(0.07, 0.74, 0.07);
  [
    [-w * 0.44, -d * 0.4],
    [w * 0.44, -d * 0.4],
    [-w * 0.44, d * 0.4],
    [w * 0.44, d * 0.4],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, darkWood);
    leg.position.set(lx, 0.37, lz);
    g.add(leg);
  });

  if (opts.withTea) {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xc2c9cc, metalness: 0.78, roughness: 0.25 });
    const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.21, 10), steelMat);
    kettle.position.set(-w * 0.28, 0.87, -0.05);
    g.add(kettle);
    for (let i = 0; i < 4; i++) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, 0.068, 8), steelMat);
      cup.position.set(-w * 0.1 + i * 0.11, 0.804, 0.14 - (i % 2) * 0.14);
      g.add(cup);
    }
  }

  if (opts.posterTex) {
    const stack = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.055, 0.5),
      new THREE.MeshStandardMaterial({ map: opts.posterTex, roughness: 0.82 })
    );
    stack.position.set(w * 0.25, 0.798, 0);
    stack.rotation.y = 0.14;
    g.add(stack);
  }

  return g;
}

/**
 * Wooden camp noticeboard displaying pinned official Alokito awareness posters.
 */
export function buildCampaignPosterBoard(
  posterTextures: THREE.CanvasTexture[]
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'campaign_poster_board';
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c432b, roughness: 0.88 });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x76593b, roughness: 0.9 });

  for (const px of [-1.08, 1.08]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 2.35, 6), postMat);
    p.position.set(px, 1.175, 0);
    g.add(p);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 0.07), boardMat);
  board.position.set(0, 1.56, 0);
  g.add(board);

  posterTextures.slice(0, 3).forEach((tex, i) => {
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.76),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82 })
    );
    p.position.set((i - 1) * 0.64, 1.56, 0.042);
    p.rotation.z = (i - 1) * -0.025;
    g.add(p);
  });

  return g;
}

/**
 * Classic rural Bangladeshi steel roadster bicycle parked casually beside a shop or camp.
 */
export function buildRuralBicycle(frameColor = 0x1e2529): THREE.Group {
  const g = new THREE.Group();
  g.name = 'rural_bicycle';
  const metal = new THREE.MeshStandardMaterial({ color: frameColor, metalness: 0.55, roughness: 0.45 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x212121, roughness: 0.9 });

  const wheelGeo = new THREE.TorusGeometry(0.32, 0.026, 7, 18);
  const w1 = new THREE.Mesh(wheelGeo, rubber);
  w1.position.set(-0.5, 0.34, 0);
  const w2 = w1.clone();
  w2.position.x = 0.5;
  g.add(w1, w2);

  const hubGeo = new THREE.BoxGeometry(0.52, 0.032, 0.032);
  const cross = new THREE.Mesh(hubGeo, metal);
  cross.position.set(0, 0.62, 0);
  const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.52, 6), metal);
  seatPost.position.set(-0.2, 0.6, 0);
  seatPost.rotation.z = 0.24;
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.62, 6), metal);
  fork.position.set(0.36, 0.6, 0);
  fork.rotation.z = 0.28;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 6), metal);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0.28, 0.92, 0);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.14), rubber);
  seat.position.set(-0.26, 0.85, 0);
  g.add(cross, seatPost, fork, bar, seat);

  return g;
}

/**
 * Weathered concrete/timber bazaar utility pole with crossarm and overhead cable curves.
 */
export function buildUtilityPole(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x807d78, roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3a3e42, metalness: 0.5, roughness: 0.6 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.2, 7), poleMat);
  pole.position.y = 3.1;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.08), ironMat);
  arm.position.set(0, 5.65, 0);
  const arm2 = arm.clone();
  arm2.position.y = 5.1;
  g.add(pole, arm, arm2);
  return g;
}

export function buildOverheadCables(
  start: THREE.Vector3,
  end: THREE.Vector3,
  sag = 0.45
): THREE.Group {
  const g = new THREE.Group();
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x22252a });
  for (const offset of [-0.55, 0, 0.55]) {
    const mid = start.clone().lerp(end, 0.5);
    mid.y -= sag + Math.abs(offset) * 0.12;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(start.x + offset, start.y, start.z),
      new THREE.Vector3(mid.x + offset, mid.y, mid.z),
      new THREE.Vector3(end.x + offset, end.y, end.z),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.012, 4, false), wireMat));
  }
  return g;
}

/**
 * Detailed Lalmonirhat bazaar shop with tin awning, wooden counter, signboard,
 * grain sacks, biscuit jars, goods shelves, and optional warm bulb.
 */
export function buildBazaarShop(
  tex: ProceduralTextureBank,
  opts: {
    width?: number;
    depth?: number;
    height?: number;
    wallColor?: number;
    tinColor?: number;
    signTitle: string;
    signSub?: string;
    signBg: string;
    signText: string;
    withSacks?: boolean;
    withBulb?: boolean;
    castShadow?: boolean;
  }
): { group: THREE.Group; bulb?: THREE.Group } {
  const w = opts.width ?? 4.2;
  const d = opts.depth ?? 3.2;
  const h = opts.height ?? 2.65;
  const g = new THREE.Group();
  g.name = `bazaar_shop_${opts.signTitle}`;

  const plinthMat = createSurfaceMaterial(tex.stone, { repeat: [2, 1], color: 0x8d8880, roughness: 0.92 });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.24, d + 0.6), plinthMat);
  plinth.position.y = 0.12;
  plinth.receiveShadow = true;
  g.add(plinth);

  const wallMat = createSurfaceMaterial(tex.bamboo, {
    repeat: [3.6, 2.2],
    color: opts.wallColor ?? 0xd0c2a8,
    roughness: 0.88,
  });
  // Slightly recessed shadowed interior behind shopfront (never pitch-black void)
  const inner = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.18, h - 0.1, d - 0.25),
    new THREE.MeshStandardMaterial({ color: 0x3b3025, roughness: 0.94 })
  );
  inner.position.set(0, 0.24 + (h - 0.1) / 2, -0.15);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), wallMat);
  backWall.position.set(0, 0.24 + h / 2, -d / 2);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.14, h, d), wallMat);
  sideL.position.set(-w / 2, 0.24 + h / 2, 0);
  const sideR = sideL.clone();
  sideR.position.x = w / 2;
  g.add(inner, backWall, sideL, sideR);

  // Slanted corrugated tin roof + front shade awning grounded tightly onto walls
  const roofMat = createSurfaceMaterial(tex.tin, {
    repeat: [3.4, 1.5],
    color: opts.tinColor ?? 0x9fa39e,
    metalness: 0.36,
    roughness: 0.58,
  });
  roofMat.side = THREE.DoubleSide;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.08, d + 1.35), roofMat);
  roof.position.set(0, 0.24 + h + 0.2, 0.36);
  roof.rotation.x = 0.14;
  roof.castShadow = opts.castShadow ?? false;
  g.add(roof);

  // Timber roof beam & rafters connecting slanted tin roof cleanly to walls and front posts
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c442a, roughness: 0.88 });
  const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.1, 0.1), postMat);
  frontBeam.position.set(0, 0.24 + h - 0.08, d / 2 + 0.65);
  g.add(frontBeam);
  for (const px of [-w * 0.46, w * 0.46]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, h, 6), postMat);
    post.position.set(px, 0.24 + h / 2, d / 2 + 0.65);
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, d + 1.1), postMat);
    rafter.position.set(px, 0.24 + h + 0.14, 0.32);
    rafter.rotation.x = 0.14;
    g.add(post, rafter);
  }

  // Painted Bengali signboard mounted cleanly BELOW the front roof eave (never sliced!)
  const signTex = createBanglaSignTexture({
    title: opts.signTitle,
    subtitle: opts.signSub,
    bgColor: opts.signBg,
    textColor: opts.signText,
  });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.86, 0.54, 0.06),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.68 })
  );
  sign.position.set(0, 0.24 + h - 0.42, d / 2 + 0.72);
  g.add(sign);

  // Shop wooden counter + jars & tins
  const woodMat = createSurfaceMaterial(tex.wood, { repeat: [2, 1], color: 0x8f6b47, roughness: 0.86 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(w - 0.36, 0.82, 0.56), woodMat);
  counter.position.set(0, 0.24 + 0.41, d / 2 - 0.22);
  g.add(counter);

  const jarMat = new THREE.MeshStandardMaterial({ color: 0xdcc088, transparent: true, opacity: 0.88, roughness: 0.24 });
  for (let i = 0; i < 4; i++) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 8), jarMat);
    jar.position.set(-w * 0.32 + i * 0.24, 0.24 + 0.92, d / 2 - 0.22);
    g.add(jar);
  }

  // Everyday goods shelf & visible packets/tins inside shopfront
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.05, 0.38), woodMat);
  shelf.position.set(0, 0.24 + 1.24, -d * 0.14);
  g.add(shelf);
  const colors = [0xb34334, 0x357a5b, 0xdca539, 0x3f6e94, 0xd8c3a5];
  for (let i = 0; i < 6; i++) {
    const pkg = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.28, 0.22),
      new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.72 })
    );
    pkg.position.set(-w * 0.33 + i * 0.44, 0.24 + 1.4, -d * 0.12);
    g.add(pkg);
  }

  // Optional burlap grain sacks outside shop
  if (opts.withSacks) {
    const sackMat = createSurfaceMaterial(tex.geobag, { repeat: [1.5, 1.5], color: 0x9c825c, roughness: 0.96 });
    for (let i = 0; i < 3; i++) {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.26, 9, 7), sackMat);
      sack.scale.set(0.95, 1.15, 0.75);
      sack.position.set(w * 0.34 + (i === 2 ? -0.18 : i * 0.14), 0.24 + (i === 2 ? 0.34 : 0.18), d / 2 + 0.35);
      g.add(sack);
    }
  }

  let bulb: THREE.Group | undefined;
  if (opts.withBulb) {
    bulb = buildGlowBulb(tex, 0xffd282, 0.085, 1.1, false, 0, 9);
    bulb.position.set(0, 0.24 + h - 0.42, d / 2 + 0.2);
    g.add(bulb);
  }

  return { group: g, bulb };
}

/**
 * Authentic rural Bangladeshi tin-roof & brick-plinth school/camp hall with verandah
 * pillars, shuttered windows, and Bengali signboard.
 */
export function buildRuralSchoolBuilding(
  tex: ProceduralTextureBank,
  opts: {
    width?: number;
    depth?: number;
    height?: number;
    wallTint?: number;
    tinColor?: number;
    signTitle: string;
    signSub?: string;
    includeLogo?: boolean;
    castShadow?: boolean;
  }
): THREE.Group {
  const w = opts.width ?? 8.2;
  const d = opts.depth ?? 4.6;
  const h = opts.height ?? 3.0;
  const g = new THREE.Group();
  g.name = `rural_school_${opts.signTitle}`;

  // Raised brick/cement verandah plinth
  const plinthMat = createSurfaceMaterial(tex.stone, { repeat: [4, 2], color: 0xa29b8e, roughness: 0.92 });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.36, d + 2.0), plinthMat);
  plinth.position.set(0, 0.18, 0.65);
  plinth.receiveShadow = true;
  g.add(plinth);

  // Cream/limewashed rural brick-plaster classroom wall
  const wallMat = new THREE.MeshStandardMaterial({
    color: opts.wallTint ?? 0xdcd3be,
    roughness: 0.9,
    metalness: 0.0,
  });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  wall.position.set(0, 0.36 + h / 2, 0);
  wall.castShadow = opts.castShadow ?? false;
  wall.receiveShadow = true;
  g.add(wall);

  // Lower forest-green damp-proof wainscot band common on BD schoolhouses
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.04, 0.72, d + 0.04),
    new THREE.MeshStandardMaterial({ color: 0x3b634b, roughness: 0.88 })
  );
  band.position.set(0, 0.36 + 0.36, 0);
  g.add(band);

  // Recessed dark door + wooden shuttered windows
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1d, roughness: 0.88 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.0, 0.12), doorMat);
  door.position.set(0, 0.36 + 1.0, d / 2 + 0.02);
  g.add(door);

  for (const wx of [-w * 0.32, w * 0.32]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.05, 0.12), doorMat);
    frame.position.set(wx, 0.36 + 1.48, d / 2 + 0.02);
    const pane = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.82, 0.15),
      new THREE.MeshStandardMaterial({ color: 0x222629, roughness: 0.9 })
    );
    pane.position.set(wx, 0.36 + 1.48, d / 2 + 0.03);
    g.add(frame, pane);
  }

  // Verandah pillars supporting extended tin porch roof
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xd0c6b2, roughness: 0.88 });
  for (let i = 0; i < 4; i++) {
    const px = -w * 0.44 + i * (w * 0.88 / 3);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, h + 0.04, 0.24), pillarMat);
    p.position.set(px, 0.36 + h / 2, d / 2 + 1.38);
    g.add(p);
  }

  // Pitched corrugated tin roof overhanging verandah
  const roofMat = createSurfaceMaterial(tex.tin, {
    repeat: [5.5, 2.2],
    color: opts.tinColor ?? 0x9aa6a0,
    metalness: 0.38,
    roughness: 0.56,
  });
  roofMat.side = THREE.DoubleSide;
  const frontRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.08, d * 0.82 + 1.5), roofMat);
  frontRoof.position.set(0, 0.36 + h + 0.32, 0.85);
  frontRoof.rotation.x = 0.24;
  frontRoof.castShadow = opts.castShadow ?? false;
  const backRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.08, d * 0.68), roofMat);
  backRoof.position.set(0, 0.36 + h + 0.46, -d * 0.28);
  backRoof.rotation.x = -0.32;
  g.add(frontRoof, backRoof);

  // Official Bengali signboard above verandah
  const signTex = createBanglaSignTexture({
    title: opts.signTitle,
    subtitle: opts.signSub,
    bgColor: '#0e5e36',
    textColor: '#ffffff',
    accentColor: '#d8a63c',
    includeLogo: opts.includeLogo,
  });
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(w * 0.68, 5.2), 0.86, 0.08),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.7 })
  );
  sign.position.set(0, 0.36 + h - 0.16, d / 2 + 1.52);
  g.add(sign);

  return g;
}

/**
 * Woven bamboo winnowing tray (kula) with pale raw rice grains for Sohel's mother (Scene 2.5).
 */
export function buildKulaRiceTray(tex: ProceduralTextureBank): THREE.Group {
  const g = new THREE.Group();
  g.name = 'kula_rice_tray';
  const bambooMat = createSurfaceMaterial(tex.bamboo, { repeat: [2, 2], color: 0xcaa974, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x9b794a, roughness: 0.9 });
  const riceMat = new THREE.MeshStandardMaterial({ color: 0xe6dec7, roughness: 0.94 });

  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.04, 14), bambooMat);
  tray.scale.set(1.18, 1, 0.92);
  tray.position.y = 0.025;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.022, 6, 16), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.18, 0.92, 1);
  rim.position.y = 0.05;
  const ricePile = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), riceMat);
  ricePile.scale.set(1.05, 0.16, 0.82);
  ricePile.position.y = 0.052;
  g.add(tray, rim, ricePile);
  return g;
}

/**
 * Domestic clay kolshi pots and steel bowls for rural Bangladeshi courtyard (Scene 2.5).
 */
export function buildHouseholdUtensils(): THREE.Group {
  const g = new THREE.Group();
  const clayMat = new THREE.MeshStandardMaterial({ color: 0x965034, roughness: 0.84 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xc2c8cc, metalness: 0.78, roughness: 0.26 });

  const k1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 9), clayMat);
  k1.position.set(0, 0.18, 0);
  const k1Neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.1, 10), clayMat);
  k1Neck.position.set(0, 0.35, 0);
  const k2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), clayMat);
  k2.position.set(0.36, 0.14, -0.1);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.09, 12), steelMat);
  bowl.position.set(0.22, 0.045, 0.28);
  g.add(k1, k1Neck, k2, bowl);
  return g;
}

/**
 * Low-draw-call rows of seated school students facing the awareness speaker (Scene 2.4).
 */
export function buildInstancedStudentRows(
  placements: Array<{ pos: [number, number, number]; rotY: number; shirt: number; skin: number }>,
  contactShadowTex: THREE.CanvasTexture
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'school_students_rows';
  const count = placements.length;
  if (!count) return g;

  const torsoGeo = new THREE.CapsuleGeometry(0.135, 0.28, 4, 8);
  const lapGeo = new THREE.CapsuleGeometry(0.115, 0.2, 4, 8);
  lapGeo.rotateX(Math.PI / 2);
  const headGeo = new THREE.SphereGeometry(0.112, 8, 7);
  const hairGeo = new THREE.SphereGeometry(0.118, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const shadowGeo = new THREE.CircleGeometry(0.38, 10);

  const torsoMat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
  const lapMat = new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.92, metalness: 0 });
  const skinMat = new THREE.MeshStandardMaterial({ roughness: 0.68, metalness: 0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b1715, roughness: 0.88 });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });

  const torsos = new THREE.InstancedMesh(torsoGeo, torsoMat, count);
  const laps = new THREE.InstancedMesh(lapGeo, lapMat, count);
  const heads = new THREE.InstancedMesh(headGeo, skinMat, count);
  const hairs = new THREE.InstancedMesh(hairGeo, hairMat, count);
  const shadows = new THREE.InstancedMesh(shadowGeo, shadowMat, count);

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const p = placements[i];
    cTmp.setHex(p.shirt);
    torsos.setColorAt(i, cTmp);
    cTmp.setHex(p.skin);
    heads.setColorAt(i, cTmp);

    dummy.position.set(p.pos[0], p.pos[1] + 0.36, p.pos[2]);
    dummy.rotation.set(0.05, p.rotY, 0);
    dummy.scale.set(1.04, 1, 0.8);
    dummy.updateMatrix();
    torsos.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.pos[0] + Math.sin(p.rotY) * 0.16, p.pos[1] + 0.08, p.pos[2] + Math.cos(p.rotY) * 0.16);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    laps.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.pos[0], p.pos[1] + 0.72, p.pos[2]);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(0.92, 1.06, 0.96);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.pos[0], p.pos[1] + 0.74, p.pos[2]);
    dummy.rotation.set(-0.14, p.rotY, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    hairs.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.pos[0], p.pos[1] + 0.015, p.pos[2]);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    shadows.setMatrixAt(i, dummy.matrix);
  }

  [torsos, laps, heads, hairs, shadows].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    g.add(m);
  });

  return g;
}

/**
 * Subtle warm drifting dust motes for the mid-morning bazaar road.
 */
export function buildMarketDustParticles(
  count: number,
  center: [number, number, number],
  span: [number, number, number]
): { points: THREE.Points; update: (time: number) => void } {
  const geo = new THREE.BufferGeometry();
  const base = new Float32Array(count * 3);
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const x = center[0] + (hash1(i * 13) - 0.5) * span[0];
    const y = center[1] + 0.35 + hash1(i * 17) * span[1];
    const z = center[2] + (hash1(i * 23) - 0.5) * span[2];
    base[i * 3] = x;
    base[i * 3 + 1] = y;
    base[i * 3 + 2] = z;
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xe6d4b0,
    size: 0.075,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  return {
    points,
    update: (time: number) => {
      const attr = geo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        attr.setX(i, base[i * 3] + Math.sin(time * 0.45 + i) * 0.45);
        attr.setY(i, base[i * 3 + 1] + Math.sin(time * 0.32 + i * 1.4) * 0.16);
      }
      attr.needsUpdate = true;
    },
  };
}
