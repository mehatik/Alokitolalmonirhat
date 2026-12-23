import * as THREE from 'three';
import type { QualityTier } from '../game/types';
import type { ProceduralTextureBank } from './textures';
import { createBanglaSignTexture, buildOfficialCampaignBanner } from './alokitoBranding';
import {
  buildBambooTinHouse,
  buildMarigoldGarland,
  buildTeestaRiver,
  createSurfaceMaterial,
} from './sceneProps';
import { buildBambooCourtyardFence, buildLibraryBookshelf } from './chapter3Props';

/**
 * Hand-built procedural 3D environment builders for Chapter 4 ("যৌতুকবিহীন বিবাহ"):
 * 1. Dusk paddy bund & golden-green rice stalks (4.0 Trust Repair)
 * 2. Rina's mud courtyard: drying red-chili mats, clay pitcher, bamboo-tin homestead (4.1)
 * 3. Rural high school corridor: Bangla school signboard, open headmaster doorway, benches & register (4.2)
 * 4. Evening bamboo verandah & matchmaker gift basket (4.3 & 4.5)
 * 5. Parveen's neat painted example homestead, garden bed & verandah bookshelf (4.4)
 * 6. Quiet misty dawn Teesta ghat embankment (4.5/4.6 unresolved fallback)
 * 7. Marigold-decorated dowry-free adult wedding canopy with official Alokito Lalmonirhat banner & banquet tables (4.6)
 */

function createDuskPaddyField(
  tex: ProceduralTextureBank,
  tier: QualityTier
): { group: THREE.Group; update: (time: number) => void } {
  const g = new THREE.Group();
  g.name = 'ch4_dusk_paddy_field';

  // Muddy paddy floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 32),
    createSurfaceMaterial(tex.mud, { repeat: [8, 8], color: 0x5c5b34, roughness: 0.94 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);

  // Raised earthen bund (ধানের আল) running across center for Tania's father & player path
  const bundMat = createSurfaceMaterial(tex.mud, { repeat: [5, 1.5], color: 0x826c4c, roughness: 0.92 });
  const bund = new THREE.Mesh(new THREE.BoxGeometry(22, 0.28, 1.35), bundMat);
  bund.position.set(0, 0.14, 0);
  bund.receiveShadow = true;
  g.add(bund);

  const crossBund = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.26, 22), bundMat);
  crossBund.position.set(-4.5, 0.13, 0);
  crossBund.receiveShadow = true;
  g.add(crossBund);

  // Instanced dusk rice stalks flanking the bund
  const stalkCount = tier === 'low' ? 280 : tier === 'medium' ? 520 : 820;
  const bladeGeo = new THREE.ConeGeometry(0.055, 0.92, 4);
  bladeGeo.translate(0, 0.46, 0);
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0xc2ab4d, roughness: 0.86, metalness: 0.0 });
  const stalks = new THREE.InstancedMesh(bladeGeo, stalkMat, stalkCount);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const palette = [0x9da842, 0xc9af4e, 0x81963c, 0xd4b65c];

  let idx = 0;
  for (let i = 0; i < stalkCount; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const rx = ((i * 73) % 240) / 10 - 12;
    const rz = side * (1.2 + (((i * 37) % 100) / 10));
    if (Math.abs(rx + 4.5) < 0.85) continue;
    dummy.position.set(rx, 0.0, rz);
    dummy.rotation.set(
      Math.sin(i * 1.7) * 0.12,
      (i * 0.83) % (Math.PI * 2),
      Math.cos(i * 1.3) * 0.12
    );
    const s = 0.85 + ((i * 19) % 30) / 100;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    stalks.setMatrixAt(idx, dummy.matrix);
    col.setHex(palette[i % palette.length]);
    stalks.setColorAt(idx, col);
    idx++;
  }
  stalks.count = idx;
  stalks.instanceMatrix.needsUpdate = true;
  if (stalks.instanceColor) stalks.instanceColor.needsUpdate = true;
  g.add(stalks);

  return {
    group: g,
    update: (time: number) => {
      stalks.rotation.z = Math.sin(time * 1.15) * 0.014;
    },
  };
}

function buildDryingChiliMat(tex: ProceduralTextureBank, width: number, depth: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.024, depth),
    createSurfaceMaterial(tex.madur, { repeat: [1.5, 1], color: 0xb79b6a, roughness: 0.94 })
  );
  mat.position.y = 0.012;
  mat.receiveShadow = true;
  g.add(mat);

  // Scattered sun-drying red chilies (Lalmonirhat rural courtyard touch)
  const chiliGeo = new THREE.CapsuleGeometry(0.018, 0.06, 3, 5);
  chiliGeo.rotateZ(Math.PI / 2);
  const chiliMat = new THREE.MeshStandardMaterial({ color: 0xb82921, roughness: 0.65 });
  const count = 48;
  const chilies = new THREE.InstancedMesh(chiliGeo, chiliMat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const px = (((i * 31) % 100) / 100 - 0.5) * (width * 0.8);
    const pz = (((i * 61) % 100) / 100 - 0.5) * (depth * 0.8);
    dummy.position.set(px, 0.032, pz);
    dummy.rotation.set(0, (i * 1.1) % Math.PI, 0);
    dummy.updateMatrix();
    chilies.setMatrixAt(i, dummy.matrix);
  }
  chilies.instanceMatrix.needsUpdate = true;
  g.add(chilies);

  return g;
}

function buildCourtyardHen(offsetSeed: number): { group: THREE.Group; update: (t: number) => void } {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x8f5634, roughness: 0.88 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.9 });
  const combMat = new THREE.MeshStandardMaterial({ color: 0xc22b2b, roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), bodyMat);
  body.scale.set(1.25, 0.9, 0.85);
  body.position.y = 0.2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6), bodyMat);
  head.position.set(0.15, 0.34, 0);
  const comb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.02), combMat);
  comb.position.set(0.15, 0.41, 0);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 5), tailMat);
  tail.rotation.z = 0.85;
  tail.position.set(-0.18, 0.25, 0);
  g.add(body, head, comb, tail);

  return {
    group: g,
    update: (t: number) => {
      const peck = Math.max(0, Math.sin(t * 2.8 + offsetSeed));
      head.position.y = 0.34 - peck * 0.1;
      head.position.x = 0.15 + peck * 0.04;
    },
  };
}

function buildRuralSchoolCorridor(tex: ProceduralTextureBank, castShadow: boolean, fresnel: boolean): THREE.Group {
  const g = new THREE.Group();
  g.name = 'ch4_school_corridor';

  // Main long schoolroom block with open front verandah
  const body = buildBambooTinHouse(tex, {
    width: 8.6,
    depth: 3.8,
    height: 2.85,
    tinColor: 0xd6dfd8,
    castShadow,
    fresnel,
  });
  g.add(body);

  // Raised brick/cement verandah plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(9.0, 0.32, 2.2),
    createSurfaceMaterial(tex.mud, { repeat: [4, 1], color: 0xb7b5ad, roughness: 0.9 })
  );
  plinth.position.set(0, 0.16, 2.85);
  plinth.receiveShadow = true;
  g.add(plinth);

  // Verandah pillars supporting tin awning
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xdedbd2, roughness: 0.84 });
  [-4.1, -1.4, 1.4, 4.1].forEach((px) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.55, 0.22), pillarMat);
    p.position.set(px, 1.58, 3.82);
    p.castShadow = castShadow;
    g.add(p);
  });

  // Verandah corrugated tin overhang
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.07, 2.45),
    createSurfaceMaterial(tex.tin, { repeat: [4.5, 1.2], color: 0x7e9199, roughness: 0.56, metalness: 0.2 })
  );
  awning.position.set(0, 2.82, 2.85);
  awning.rotation.x = 0.12;
  g.add(awning);

  // Official Bangla school signboard with Alokito seal
  const signTex = createBanglaSignTexture({
    title: 'উচ্চ বিদ্যালয়',
    subtitle: 'লালমনিরহাট · শিক্ষাই আলো',
    bgColor: '#145334',
    textColor: '#ffffff',
    accentColor: '#e0b34c',
    includeLogo: true,
  });
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.68, 0.06),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.52 })
  );
  signMesh.position.set(0, 3.12, 3.92);
  g.add(signMesh);

  // Headmaster office ajar dark doorway frame (right side of corridor)
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x4b3523, roughness: 0.82 });
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.14), frameMat);
  jambL.position.set(2.1, 1.35, 1.92);
  const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.14), frameMat);
  jambR.position.set(3.2, 1.35, 1.92);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 0.14), frameMat);
  lintel.position.set(2.65, 2.42, 1.92);
  const darkOpening = new THREE.Mesh(
    new THREE.PlaneGeometry(0.98, 2.04),
    new THREE.MeshBasicMaterial({ color: 0x16120f })
  );
  darkOpening.position.set(2.65, 1.34, 1.91);
  // Half-open wooden door leaf angled inward
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.0, 0.06), frameMat);
  doorLeaf.position.set(2.22, 1.34, 1.65);
  doorLeaf.rotation.y = 0.62;
  g.add(jambL, jambR, lintel, darkOpening, doorLeaf);

  // Empty classroom benches lined along verandah + Salma Madam's register table
  const woodMat = createSurfaceMaterial(tex.wood, { repeat: [2, 1], color: 0x7b5636, roughness: 0.84 });
  [-2.9, -1.2].forEach((bx) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.07, 0.42), woodMat);
    bench.position.set(bx, 0.72, 2.45);
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.36), woodMat);
    leg1.position.set(bx - 0.56, 0.51, 2.45);
    const leg2 = leg1.clone();
    leg2.position.x = bx + 0.56;
    g.add(bench, leg1, leg2);
  });

  // Register table & open attendance book
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.68), woodMat);
  tableTop.position.set(0.35, 1.04, 2.55);
  g.add(tableTop);
  for (const [lx, lz] of [
    [-0.12, 2.28],
    [0.82, 2.28],
    [-0.12, 2.82],
    [0.82, 2.82],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), woodMat);
    leg.position.set(lx, 0.68, lz);
    g.add(leg);
  }
  const registerCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.03, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x204d39, roughness: 0.78 })
  );
  registerCover.position.set(0.35, 1.085, 2.55);
  const registerPages = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.02, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xf4efdf, roughness: 0.9 })
  );
  registerPages.position.set(0.35, 1.102, 2.55);
  g.add(registerCover, registerPages);

  return g;
}

function buildMatchmakerGiftBasket(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'matchmaker_gift_basket';

  // Woven cane basket + cloth-wrapped sweet boxes
  const caneMat = new THREE.MeshStandardMaterial({ color: 0x99703c, roughness: 0.92 });
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 0.28, 12), caneMat);
  basket.position.y = 0.14;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.028, 6, 14), caneMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.28;

  const clothBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.14, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xb54434, roughness: 0.78 })
  );
  clothBox.position.set(0.02, 0.28, 0);
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.33, 0.04, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xe6b84c, roughness: 0.45 })
  );
  ribbon.position.set(0.02, 0.355, 0);
  g.add(basket, rim, clothBox, ribbon);
  return g;
}

function buildWeddingCanopyField(tex: ProceduralTextureBank, castShadow: boolean): THREE.Group {
  const g = new THREE.Group();
  g.name = 'ch4_wedding_field';

  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 34),
    createSurfaceMaterial(tex.mud, { repeat: [10, 10], color: 0x5c7542, roughness: 0.93 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  g.add(grass);

  // Clean festive woven pandal floor mat
  const stageMat = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.08, 5.8),
    new THREE.MeshStandardMaterial({ color: 0x1a593a, roughness: 0.88 })
  );
  stageMat.position.y = 0.04;
  stageMat.receiveShadow = true;
  g.add(stageMat);

  // Bamboo canopy uprights & overhead stringers
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0x7a6236, roughness: 0.82 });
  const corners: Array<[number, number]> = [
    [-3.9, -2.7],
    [3.9, -2.7],
    [-3.9, 2.7],
    [3.9, 2.7],
    [0, -2.7],
    [0, 2.7],
  ];
  corners.forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 3.15, 7), bambooMat);
    post.position.set(px, 1.58, pz);
    post.castShadow = castShadow;
    g.add(post);
  });

  // Overhead canopy cloth strips (alternating deep emerald and cream)
  [-1.9, 0, 1.9].forEach((cz, idx) => {
    const drape = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, 0.04, 1.1),
      new THREE.MeshStandardMaterial({
        color: idx % 2 === 0 ? 0xf5efe0 : 0x206844,
        roughness: 0.85,
        side: THREE.DoubleSide,
      })
    );
    drape.position.set(0, 3.12, cz);
    g.add(drape);
  });

  // Dense marigold garlands framing the pandal entrance & canopy
  for (let i = 0; i < 4; i++) {
    const gar = buildMarigoldGarland(7.8, 0.45, 20, true);
    gar.position.set(0, 2.95, -2.6 + i * 1.72);
    g.add(gar);
  }

  // Official Alokito Lalmonirhat Dowry-Free Wedding campaign banner at canopy top-back
  const banner = buildOfficialCampaignBanner({
    width: 3.6,
    height: 0.82,
    tagline: 'আলোকিত লালমনিরহাট · আমাদের অঙ্গীকার',
    headline: 'যৌতুকবিহীন বিবাহ',
    subline: 'কোনো দাবি নেই · শুধু দুটো মানুষ ও দুটো পরিবার',
    withPoles: false,
  });
  banner.position.set(0, 2.48, -2.62);
  g.add(banner);

  // Two community banquet tables (left/right) with plates & water jugs for volunteers serving guests
  const tableMat = new THREE.MeshStandardMaterial({ color: 0xf0ece0, roughness: 0.78 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xcfd6dc, metalness: 0.55, roughness: 0.35 });
  for (const tx of [-5.5, 5.5]) {
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 3.6), tableMat);
    top.position.set(tx, 0.76, 0.8);
    top.castShadow = castShadow;
    g.add(top);
    for (const tz of [-0.8, 2.4]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.76, 0.1), bambooMat);
      leg.position.set(tx, 0.38, tz);
      g.add(leg);
    }
    for (let p = -1.2; p <= 1.25; p += 0.8) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.02, 12), plateMat);
      plate.position.set(tx + (tx < 0 ? 0.25 : -0.25), 0.8, 0.8 + p);
      g.add(plate);
    }
  }

  return g;
}

export interface Chapter4ZoneKit {
  repairZone: THREE.Group;
  repairField: { group: THREE.Group; update: (t: number) => void };
  courtyardZone: THREE.Group;
  hens: Array<{ group: THREE.Group; update: (t: number) => void }>;
  schoolZone: THREE.Group;
  verandahZone: THREE.Group;
  exampleZone: THREE.Group;
  dawnGhatZone: THREE.Group;
  dawnRiver: ReturnType<typeof buildTeestaRiver>;
  weddingZone: THREE.Group;
}

export function buildChapter4Zones(
  tex: ProceduralTextureBank,
  tier: QualityTier,
  isSoftwareGl: boolean
): Chapter4ZoneKit {
  const castShadow = tier !== 'low' && !isSoftwareGl;
  const fresnel = true;

  // Zone 1: 4.0 Dusk paddy field ([45, 0, -30])
  const repairZone = new THREE.Group();
  repairZone.name = 'zone_ch4_repair';
  repairZone.position.set(45, 0, -30);
  const repairField = createDuskPaddyField(tex, tier);
  repairZone.add(repairField.group);

  // Zone 2: 4.1 Rina's mud courtyard ([-12, 0, -2])
  const courtyardZone = new THREE.Group();
  courtyardZone.name = 'zone_ch4_courtyard';
  courtyardZone.position.set(-12, 0, -2);
  const courtGround = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 30),
    createSurfaceMaterial(tex.mud, { repeat: [7, 7], color: 0xa4896a, roughness: 0.94 })
  );
  courtGround.rotation.x = -Math.PI / 2;
  courtGround.receiveShadow = true;
  courtyardZone.add(courtGround);

  const rinaHouse = buildBambooTinHouse(tex, {
    width: 4.6,
    depth: 3.3,
    height: 2.25,
    tinColor: 0xc2b7a5,
    castShadow,
    fresnel,
  });
  rinaHouse.position.set(0, 0, -2.5);
  courtyardZone.add(rinaHouse);

  const rinaMadur = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.03, 1.8),
    createSurfaceMaterial(tex.madur, { repeat: [1.5, 1], color: 0xb6935f, roughness: 0.93 })
  );
  rinaMadur.position.set(-0.2, 0.015, 0.95);
  rinaMadur.receiveShadow = true;
  courtyardZone.add(rinaMadur);

  const chiliMat = buildDryingChiliMat(tex, 1.9, 1.3);
  chiliMat.position.set(2.1, 0, 1.45);
  courtyardZone.add(chiliMat);

  // Clay pitcher beside verandah step
  const pitcher = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x9b5436, roughness: 0.88 })
  );
  pitcher.position.set(-2.0, 0.16, -0.55);
  courtyardZone.add(pitcher);

  const hen1 = buildCourtyardHen(0.2);
  hen1.group.position.set(2.6, 0, 2.7);
  hen1.group.rotation.y = 0.8;
  const hen2 = buildCourtyardHen(2.4);
  hen2.group.position.set(1.9, 0, 3.15);
  hen2.group.rotation.y = -1.2;
  courtyardZone.add(hen1.group, hen2.group);

  // Zone 3: 4.2 School corridor ([0, 0, -24])
  const schoolZone = new THREE.Group();
  schoolZone.name = 'zone_ch4_school';
  schoolZone.position.set(0, 0, -24);
  const schoolGround = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 30),
    createSurfaceMaterial(tex.mud, { repeat: [8, 8], color: 0x8b8468, roughness: 0.92 })
  );
  schoolGround.rotation.x = -Math.PI / 2;
  schoolGround.receiveShadow = true;
  schoolZone.add(schoolGround);
  schoolZone.add(buildRuralSchoolCorridor(tex, castShadow, fresnel));

  // Zone 4: 4.3 & 4.5 Anwar's evening bamboo verandah ([-12, 0, 14])
  const verandahZone = new THREE.Group();
  verandahZone.name = 'zone_ch4_verandah';
  verandahZone.position.set(-12, 0, 14);
  const verGround = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 30),
    createSurfaceMaterial(tex.mud, { repeat: [7, 7], color: 0x79644c, roughness: 0.94 })
  );
  verGround.rotation.x = -Math.PI / 2;
  verGround.receiveShadow = true;
  verandahZone.add(verGround);

  const anwarHouse = buildBambooTinHouse(tex, {
    width: 5.0,
    depth: 3.4,
    height: 2.35,
    tinColor: 0xada394,
    castShadow,
    fresnel,
  });
  anwarHouse.position.set(0, 0, -2.2);
  verandahZone.add(anwarHouse);

  const verDeck = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.24, 1.85),
    createSurfaceMaterial(tex.mud, { repeat: [2.5, 1], color: 0x8e7254, roughness: 0.94 })
  );
  verDeck.position.set(0, 0.12, 0.42);
  verDeck.receiveShadow = true;
  verandahZone.add(verDeck);

  const verAsan = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.03, 1.05),
    createSurfaceMaterial(tex.madur, { repeat: [1, 1], color: 0xb68b52, roughness: 0.92 })
  );
  verAsan.position.set(0.35, 0.255, 0.45);
  verandahZone.add(verAsan);

  const giftBasket = buildMatchmakerGiftBasket();
  giftBasket.position.set(-1.75, 0.24, 0.85);
  verandahZone.add(giftBasket);

  // Zone 5: 4.4 Parveen's neat example homestead ([22, 0, -4])
  const exampleZone = new THREE.Group();
  exampleZone.name = 'zone_ch4_example';
  exampleZone.position.set(22, 0, -4);
  const exGround = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 30),
    createSurfaceMaterial(tex.mud, { repeat: [7, 7], color: 0x7b8858, roughness: 0.92 })
  );
  exGround.rotation.x = -Math.PI / 2;
  exGround.receiveShadow = true;
  exampleZone.add(exGround);

  const exampleHouse = buildBambooTinHouse(tex, {
    width: 5.2,
    depth: 3.6,
    height: 2.5,
    tinColor: 0xdbe9df,
    castShadow,
    fresnel,
  });
  exampleHouse.position.set(0, 0, -2.4);
  exampleZone.add(exampleHouse);

  const exVerShelf = buildLibraryBookshelf(tex, { fillLevel: 'full', castShadow });
  exVerShelf.position.set(-1.5, 0.05, -0.35);
  exampleZone.add(exVerShelf);

  const exFenceLeft = buildBambooCourtyardFence(4.2);
  exFenceLeft.rotation.y = Math.PI / 2;
  exFenceLeft.position.set(-3.8, 0, 0.6);
  const exFenceRight = buildBambooCourtyardFence(4.2);
  exFenceRight.rotation.y = Math.PI / 2;
  exFenceRight.position.set(3.8, 0, 0.6);
  exampleZone.add(exFenceLeft, exFenceRight);

  // Neat flower border beds outside fence
  const flowerColors = [0xe8a832, 0xd45242, 0xf2d15b];
  for (let i = 0; i < 6; i++) {
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: 0x2d6634, roughness: 0.88 })
    );
    const bx = i < 3 ? -3.1 + i * 0.7 : 1.7 + (i - 3) * 0.7;
    bush.position.set(bx, 0.2, 2.25);
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 6, 5),
      new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.72 })
    );
    bloom.position.set(bx, 0.42, 2.25);
    exampleZone.add(bush, bloom);
  }

  // Zone 6: 4.5/4.6 Dawn Teesta riverbank fallback ([45, 0, 22])
  const dawnGhatZone = new THREE.Group();
  dawnGhatZone.name = 'zone_ch4_dawn_ghat';
  dawnGhatZone.position.set(45, 0, 22);
  const ghatBank = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 22),
    createSurfaceMaterial(tex.mud, { repeat: [8, 5], color: 0x6b5c49, roughness: 0.94 })
  );
  ghatBank.rotation.x = -Math.PI / 2;
  ghatBank.position.set(0, 0.08, 4.5);
  ghatBank.receiveShadow = true;
  dawnGhatZone.add(ghatBank);

  const dawnRiver = buildTeestaRiver(tex, 42, 22, tier, isSoftwareGl, -0.35);
  dawnRiver.group.position.set(0, 0, -13);
  dawnGhatZone.add(dawnRiver.group);

  // Zone 7: 4.6 Marigold-decorated dowry-free adult wedding field ([0, 0, 32])
  const weddingZone = new THREE.Group();
  weddingZone.name = 'zone_ch4_wedding';
  weddingZone.position.set(0, 0, 32);
  weddingZone.add(buildWeddingCanopyField(tex, castShadow));

  return {
    repairZone,
    repairField,
    courtyardZone,
    hens: [hen1, hen2],
    schoolZone,
    verandahZone,
    exampleZone,
    dawnGhatZone,
    dawnRiver,
    weddingZone,
  };
}
