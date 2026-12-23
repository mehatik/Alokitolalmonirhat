import * as THREE from 'three';
import type { QualityTier } from '../game/types';
import type { ProceduralTextureBank } from './textures';
import { applyFresnelAndSSS } from './shaders';
import { buildGlowBulb, createSurfaceMaterial } from './sceneProps';

/**
 * Realistic, grounded northern-Bangladesh (Teesta basin / Lalmonirhat) procedural
 * environment builders for Chapter 1. 100% self-contained procedural geometry
 * and PBR textures with zero external asset URLs.
 */

function tagClonedTextures(mat: THREE.MeshStandardMaterial): void {
  [mat.map, mat.normalMap, mat.roughnessMap, mat.aoMap].forEach((t) => {
    if (t) t.userData = { ...t.userData, cloned: true };
  });
}

function hash1(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Continuous sculpted northern-Bangladesh riverbank spanning all Ch1 locations
 * while keeping walkable terraces flat so characters, houses, and mats sit flush.
 */
export function buildSculptedRiverbank(tex: ProceduralTextureBank): THREE.Group {
  const g = new THREE.Group();
  g.name = 'sculpted_riverbank';

  // Main upper terrain mesh with organic vertex-color blending between grass, packed earth & wet silt
  const terrainGeo = new THREE.PlaneGeometry(98, 36, 96, 36);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.getAttribute('position') as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const colGrass = new THREE.Color(0x526b3d);
  const colDryGrass = new THREE.Color(0x7c7648);
  const colMud = new THREE.Color(0x8e7457);
  const colWet = new THREE.Color(0x4a3d30);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) + 17; // world z in [-1..35]
    let y = 0;

    // Gentle organic undulation away from flat interaction pads
    const inGhatPad = x > -6 && x < 12 && z > 0.5 && z < 11.5;
    const inErosionPad = x > -22.5 && x < -7.5 && z > 1.2 && z < 11;
    const inCourtyardPad = x > 19 && x < 39 && z > 10 && z < 28;
    const inCollapsePad = x > -37 && x < -22 && z > 1.0 && z < 12;

    if (inErosionPad) {
      y = 0.08;
    } else if (inCourtyardPad) {
      y = 0.04;
    } else if (inGhatPad || inCollapsePad) {
      y = 0.0;
    } else {
      y =
        Math.sin(x * 0.14) * Math.cos(z * 0.18) * 0.16 +
        Math.sin(x * 0.37 + z * 0.29) * 0.07;
    }

    // Slump pit for Scene 1.4 collapsed house edge
    const slumpDist = Math.hypot((x + 30.8) / 4.2, (z - 4.0) / 3.4);
    if (slumpDist < 1.0) {
      y -= (1 - slumpDist * slumpDist) * 0.22;
    }

    // Gentle river edge drop-off for z < 1.2
    if (z < 1.2) {
      const t = Math.min(1, (1.2 - z) / 2.2);
      y -= t * t * 0.62;
    }

    // Smooth vertex color blend (NO hard rectangular plane edges!)
    const noise = (Math.sin(x * 0.45 + z * 0.32) + Math.cos(x * 0.9 - z * 0.7)) * 0.25;
    const ghatBlend = Math.max(0, 1 - Math.hypot((x - 1.8) / 7.8, (z - 4.8) / 5.4));
    const erosionBlend = Math.max(0, 1 - Math.hypot((x + 15.0) / 7.6, (z - 5.2) / 5.2));
    const courtBlend = Math.max(0, 1 - Math.hypot((x - 29.2) / 8.5, (z - 18.8) / 7.2));
    const pathLine = Math.max(0, 1 - Math.abs((z - 3.6) - (x - 4.5) * 0.56) / 2.1) * (x > 3 && x < 24 ? 1 : 0);
    const earthAmt = Math.min(1, Math.max(ghatBlend * 1.15, erosionBlend * 1.2, courtBlend * 1.35, pathLine * 0.95) + noise * 0.18);

    cTmp.copy(colGrass).lerp(colDryGrass, Math.max(0, Math.min(1, 0.32 + noise * 0.5)));
    cTmp.lerp(colMud, earthAmt);

    // Wet shoreline darkening close to z < 1.6
    if (z < 1.8) {
      const wt = Math.max(0, Math.min(1, (1.8 - z) / 2.2));
      cTmp.lerp(colWet, wt * 0.85);
    }

    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;

    pos.setZ(i, z);
    pos.setY(i, y);
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const groundMat = createSurfaceMaterial(tex.mud, {
    repeat: [18, 9],
    color: 0xffffff,
    roughness: 0.92,
    normalScale: 0.58,
  });
  groundMat.vertexColors = true;
  const groundMesh = new THREE.Mesh(terrainGeo, groundMat);
  groundMesh.receiveShadow = true;
  g.add(groundMesh);

  // Wet alluvial mud shoreline dipping gently into the Teesta
  const wetGeo = new THREE.PlaneGeometry(98, 6.2, 64, 8);
  wetGeo.rotateX(-Math.PI / 2);
  const wPos = wetGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < wPos.count; i++) {
    const x = wPos.getX(i);
    const z = wPos.getZ(i) - 1.3; // world z in [-4.4..1.8]
    const wave = Math.sin(x * 0.23) * 0.45 + Math.cos(x * 0.51) * 0.2;
    const slopeT = (1.8 - z) / 6.2;
    const y = -0.04 - slopeT * 0.68 + Math.sin(x * 0.4 + z * 0.6) * 0.03;
    wPos.setZ(i, z + wave * 0.35);
    wPos.setY(i, y);
  }
  wetGeo.computeVertexNormals();
  const wetMat = createSurfaceMaterial(tex.wetMud, {
    repeat: [18, 2.2],
    roughness: 0.3,
    metalness: 0.05,
    normalScale: 0.72,
  });
  const wetMesh = new THREE.Mesh(wetGeo, wetMat);
  wetMesh.receiveShadow = true;
  g.add(wetMesh);

  return g;
}

/**
 * Irregular vertical exposed alluvial soil cliff with geological strata,
 * slump blocks, dangling tree roots, and instanced sand-filled geo-bag riprap.
 */
export function buildErosionCliff(
  tex: ProceduralTextureBank,
  tier: QualityTier,
  centerX: number,
  width: number
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'erosion_cliff';

  // Sculpted stratified soil face
  const cliffGeo = new THREE.PlaneGeometry(width, 1.55, 34, 8);
  const cPos = cliffGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const lx = cPos.getX(i);
    const ly = cPos.getY(i);
    const jag = Math.sin(lx * 0.75) * 0.38 + Math.cos(lx * 1.9 + ly * 2.2) * 0.16;
    const undercut = ly < 0 ? ly * 0.28 : ly * 0.08;
    const edgeTaper = 1 - Math.pow(Math.abs(lx) / (width * 0.5), 4);
    cPos.setZ(i, jag * edgeTaper + undercut);
  }
  cliffGeo.computeVertexNormals();
  const strataMat = createSurfaceMaterial(tex.soilLayers, {
    repeat: [3.2, 1.0],
    roughness: 0.94,
    normalScale: 1.05,
  });
  strataMat.side = THREE.DoubleSide;
  const cliffMesh = new THREE.Mesh(cliffGeo, strataMat);
  cliffMesh.position.set(centerX, -0.3, 1.15);
  cliffMesh.rotation.y = Math.PI; // face north toward river & camera? Wait: camera is south (+Z) looking slightly west/north!
  // Let's orient strata along angle so both shoreline view & elder view catch exposed soil layers.
  cliffMesh.rotation.y = 0.24;
  cliffMesh.rotation.x = -0.18;
  g.add(cliffMesh);

  // Fallen slumped soil blocks resting along base of cut
  const blockMat = createSurfaceMaterial(tex.soilLayers, { repeat: [1, 1], roughness: 0.96, normalScale: 0.85 });
  const blockGeo = new THREE.DodecahedronGeometry(0.45, 1);
  for (let i = 0; i < 12; i++) {
    const bx = centerX - width * 0.42 + i * (width * 0.075) + (hash1(i * 3) - 0.5) * 0.6;
    const bz = 0.45 + (hash1(i * 7) - 0.5) * 0.85;
    const b = new THREE.Mesh(blockGeo, blockMat);
    b.position.set(bx, -0.22 + hash1(i * 5) * 0.14, bz);
    b.scale.set(0.9 + hash1(i) * 0.9, 0.45 + hash1(i + 2) * 0.4, 0.8 + hash1(i + 4) * 0.6);
    b.rotation.set(hash1(i) * 0.6, hash1(i * 2) * Math.PI, hash1(i * 4) * 0.4);
    g.add(b);
  }

  // Exposed gnarled tree roots emerging from the top erosion lip
  const rootMat = new THREE.MeshStandardMaterial({ color: 0x4b3826, roughness: 0.95 });
  for (let r = 0; r < 7; r++) {
    const rx = centerX - 3.6 + r * 0.95 + (hash1(r * 11) - 0.5) * 0.4;
    const pts = [
      new THREE.Vector3(rx, 0.12, 1.55),
      new THREE.Vector3(rx + (hash1(r) - 0.5) * 0.35, -0.05, 0.85),
      new THREE.Vector3(rx + (hash1(r + 3) - 0.5) * 0.55, -0.34, 0.45),
      new THREE.Vector3(rx + (hash1(r + 6) - 0.5) * 0.65, -0.56, 0.25),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.032 + hash1(r) * 0.022, 5, false), rootMat);
    g.add(tube);
  }

  // Instanced sand-filled geo-bags stacked as authentic Teesta erosion protection
  const bagCount = tier === 'low' ? 28 : 52;
  const bagGeo = new THREE.CapsuleGeometry(0.18, 0.56, 5, 8);
  bagGeo.rotateZ(Math.PI / 2);
  const bagMat = createSurfaceMaterial(tex.geobag, {
    repeat: [2, 1],
    roughness: 0.94,
    normalScale: 0.72,
  });
  const bags = new THREE.InstancedMesh(bagGeo, bagMat, bagCount);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  for (let i = 0; i < bagCount; i++) {
    const row = i % 3;
    const col = Math.floor(i / 3);
    const t = col / Math.ceil(bagCount / 3);
    const bx = centerX - width * 0.46 + t * width * 0.92 + (hash1(i * 13) - 0.5) * 0.3;
    const bz = -0.35 + row * 0.36 + Math.sin(t * Math.PI * 2.5) * 0.25;
    const by = -0.36 + row * 0.16 + (hash1(i * 17) - 0.5) * 0.05;
    dummy.position.set(bx, by, bz);
    dummy.rotation.set(
      (hash1(i * 5) - 0.5) * 0.15,
      (hash1(i * 9) - 0.5) * 0.45,
      (hash1(i * 3) - 0.5) * 0.12
    );
    dummy.scale.set(0.88 + hash1(i) * 0.34, 0.72 + hash1(i + 1) * 0.22, 1.0 + hash1(i + 2) * 0.25);
    dummy.updateMatrix();
    bags.setMatrixAt(i, dummy.matrix);
    const shade = 0.76 + hash1(i * 19) * 0.28;
    cTmp.setRGB(shade * 0.96, shade * 0.95, shade * 0.89);
    bags.setColorAt(i, cTmp);
  }
  bags.instanceMatrix.needsUpdate = true;
  if (bags.instanceColor) bags.instanceColor.needsUpdate = true;
  g.add(bags);

  return g;
}

/**
 * Detailed wooden Bangladeshi flat-bottomed nouka ferry with slatted hull,
 * arched chhoi bamboo canopy, cargo sacks/baskets, oar, pole, rudder & deck lamp.
 */
export function buildDetailedNoukaFerry(
  tex: ProceduralTextureBank,
  castShadow = false,
  withLamp = true
): { group: THREE.Group; lampGlow: THREE.Group } {
  const g = new THREE.Group();
  g.name = 'nouka_ferry';

  const woodMat = createSurfaceMaterial(tex.wood, { repeat: [2.5, 1.2], color: 0xa87d54, roughness: 0.84 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3b2a1b, roughness: 0.9 });
  const gunwaleMat = new THREE.MeshStandardMaterial({ color: 0x523922, roughness: 0.86 });

  // Tapered bottom hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.32, 4.9), woodMat);
  hull.position.y = 0.22;
  hull.castShadow = castShadow;
  hull.receiveShadow = true;
  g.add(hull);

  // Side strakes & gunwale trim
  for (const side of [-1, 1]) {
    const strake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 5.1), gunwaleMat);
    strake.position.set(side * 1.0, 0.44, 0);
    strake.rotation.z = side * -0.14;
    g.add(strake);
  }

  // Interior timber floor slats + ribs
  const slatGeo = new THREE.BoxGeometry(0.24, 0.04, 4.4);
  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(slatGeo, i % 2 === 0 ? woodMat : darkWood);
    slat.position.set(i * 0.25, 0.39, 0);
    g.add(slat);
  }
  const ribGeo = new THREE.BoxGeometry(1.9, 0.07, 0.09);
  for (const rz of [-1.8, -0.9, 0, 0.9, 1.8]) {
    const rib = new THREE.Mesh(ribGeo, darkWood);
    rib.position.set(0, 0.42, rz);
    g.add(rib);
  }

  // Cross benches (thwarts)
  const benchGeo = new THREE.BoxGeometry(1.98, 0.08, 0.34);
  for (const bz of [-1.65, 1.65]) {
    const b = new THREE.Mesh(benchGeo, gunwaleMat);
    b.position.set(0, 0.56, bz);
    g.add(b);
  }

  // Curved prow & stern typical of northern-Bangladesh river boats
  const buildEnd = (dir: number) => {
    const endG = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 1.6), darkWood);
    deck.position.set(0, 0.38, dir * 2.95);
    deck.rotation.x = dir * -0.26;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 1.15), darkWood);
    tip.position.set(0, 0.68, dir * 3.92);
    tip.rotation.x = dir * -0.38;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.46, 6), gunwaleMat);
    stem.position.set(0, 0.96, dir * 4.4);
    stem.rotation.x = dir * 0.32;
    endG.add(deck, tip, stem);
    return endG;
  };
  g.add(buildEnd(1), buildEnd(-1));

  // Stern rudder oar
  const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.35, 1.35), darkWood);
  rudder.position.set(0.35, 0.42, -3.95);
  rudder.rotation.y = 0.18;
  g.add(rudder);

  // Woven arched bamboo canopy (chhoi) + ribs (finer chatai weave)
  const canopyMat = createSurfaceMaterial(tex.bamboo, {
    repeat: [5.5, 2.8],
    color: 0xd3ba86,
    roughness: 0.88,
  });
  canopyMat.side = THREE.DoubleSide;
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 1.06, 2.75, 14, 1, true, 0, Math.PI),
    canopyMat
  );
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.x = Math.PI / 2;
  canopy.position.set(0, 0.62, 0);
  canopy.castShadow = castShadow;
  g.add(canopy);

  const ribTorus = new THREE.TorusGeometry(1.055, 0.04, 6, 16, Math.PI);
  for (const rz of [-1.32, -0.44, 0.44, 1.32]) {
    const r = new THREE.Mesh(ribTorus, darkWood);
    r.position.set(0, 0.62, rz);
    g.add(r);
  }

  // Cargo jute sacks & woven basket near bow
  const sackMat = createSurfaceMaterial(tex.geobag, { repeat: [1.5, 1.5], color: 0xb0966c, roughness: 0.94 });
  const sack1 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 9, 7), sackMat);
  sack1.scale.set(1.2, 0.65, 0.88);
  sack1.position.set(-0.36, 0.54, 1.95);
  const sack2 = sack1.clone();
  sack2.position.set(0.28, 0.52, 2.15);
  sack2.rotation.y = 0.6;
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.26, 10), canopyMat);
  basket.position.set(0.42, 0.52, -1.9);
  g.add(sack1, sack2, basket);

  // Bamboo logi pole resting on roof & side oar
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 4.6, 6), darkWood);
  pole.rotation.x = Math.PI / 2;
  pole.position.set(0.84, 1.15, -0.2);
  pole.rotation.z = 0.1;
  g.add(pole);

  // Bow deck lantern (glows warmly in Scene 1.5 night)
  const lampGlow = buildGlowBulb(tex, 0xffbe62, 0.095, 1.45, withLamp, 3.6, 14);
  lampGlow.position.set(0, 1.58, 1.48);
  g.add(lampGlow);

  return { group: g, lampGlow };
}

/**
 * Stepped bamboo-and-timber ferry landing pier with pilings, cross braces,
 * gangplank deck, mooring bollard, rope curve, and lantern post.
 */
export function buildGhatPier(
  tex: ProceduralTextureBank,
  castShadow = false
): { group: THREE.Group; pierLamp: THREE.Group } {
  const g = new THREE.Group();
  g.name = 'ghat_pier';

  const bambooPostMat = new THREE.MeshStandardMaterial({ color: 0x5d472e, roughness: 0.88 });
  const plankMat = createSurfaceMaterial(tex.wood, { repeat: [1.2, 3.2], roughness: 0.86 });

  // Vertical bamboo pilings driven deeply into riverbed mud
  const postGeo = new THREE.CylinderGeometry(0.085, 0.1, 2.25, 7);
  for (let row = 0; row < 4; row++) {
    const z = -4.2 + row * 1.65;
    for (const dx of [-0.78, 0.78]) {
      const p = new THREE.Mesh(postGeo, bambooPostMat);
      p.position.set(dx, -0.15, z);
      p.castShadow = castShadow;
      g.add(p);
    }
    // Cross-beam under planks
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.12), bambooPostMat);
    beam.position.set(0, 0.12, z);
    g.add(beam);
  }

  // Individual slightly irregular timber deck planks (weathered look)
  const slatGeo = new THREE.BoxGeometry(1.86, 0.075, 0.34);
  for (let i = 0; i < 15; i++) {
    const slat = new THREE.Mesh(slatGeo, plankMat);
    const z = -4.4 + i * 0.38;
    const stepDown = z < -3.2 ? (z + 3.2) * 0.08 : 0;
    slat.position.set((hash1(i * 7) - 0.5) * 0.05, 0.22 + stepDown, z);
    slat.rotation.y = (hash1(i * 3) - 0.5) * 0.025;
    slat.receiveShadow = true;
    g.add(slat);
  }

  // Simple bamboo handrail on east side only
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 5.2, 6), bambooPostMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.set(0.84, 0.92, -1.75);
  g.add(rail);

  // Heavy wooden mooring bollard + coiled rope
  const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.9, 8), bambooPostMat);
  bollard.position.set(-0.95, 0.36, -4.1);
  g.add(bollard);
  const coil = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.042, 6, 16),
    new THREE.MeshStandardMaterial({ color: 0x9f8358, roughness: 0.94 })
  );
  coil.rotation.x = Math.PI / 2;
  coil.position.set(-0.7, 0.28, -3.7);
  g.add(coil);

  // Mooring rope catenary reaching west toward moored ferry bow
  const ropeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.95, 0.65, -4.1),
    new THREE.Vector3(-1.9, 0.25, -4.7),
    new THREE.Vector3(-3.0, 0.42, -5.2),
  ]);
  const rope = new THREE.Mesh(
    new THREE.TubeGeometry(ropeCurve, 12, 0.028, 5, false),
    new THREE.MeshStandardMaterial({ color: 0x8f744c, roughness: 0.95 })
  );
  g.add(rope);

  // Pier lantern pole (lit warmly in Scene 1.5 night)
  const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 2.35, 6), bambooPostMat);
  lPole.position.set(0.84, 1.15, -4.2);
  g.add(lPole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.055, 0.055), bambooPostMat);
  arm.position.set(0.6, 2.25, -4.2);
  g.add(arm);
  const pierLamp = buildGlowBulb(tex, 0xffb958, 0.1, 1.65, true, 4.2, 16);
  pierLamp.position.set(0.36, 2.1, -4.2);
  g.add(pierLamp);

  return { group: g, pierLamp };
}

/**
 * Instanced riverbank grass blades and tall feathery white-silver kashful plumes.
 */
function createKashfulPlumeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 192);
  // Soft feathery wispy plumes radiating from a central stalk
  for (let i = 0; i < 65; i++) {
    const t = i / 65;
    const cy = 180 - t * 155;
    const spread = Math.sin(t * Math.PI) * 38 + 4;
    const side = i % 2 === 0 ? 1 : -1;
    ctx.strokeStyle = `rgba(242, 238, 228, ${0.18 + (1 - t * 0.35) * 0.42})`;
    ctx.lineWidth = 2.2 - t * 1.1;
    ctx.beginPath();
    ctx.moveTo(64, cy + 8);
    ctx.quadraticCurveTo(64 + side * spread * 0.55, cy - 8, 64 + side * spread, cy - 22);
    ctx.stroke();
  }
  const grad = ctx.createRadialGradient(64, 96, 8, 64, 96, 62);
  grad.addColorStop(0, 'rgba(245, 240, 230, 0.7)');
  grad.addColorStop(0.55, 'rgba(235, 230, 218, 0.32)');
  grad.addColorStop(1, 'rgba(230, 224, 212, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 192);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData = { cloned: true };
  t.needsUpdate = true;
  return t;
}

function createGrassTuftTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  const blades = [
    [64, 128, 30, 60, 16, 22, '#5a6e39'],
    [64, 128, 48, 52, 42, 12, '#6b7d42'],
    [64, 128, 64, 48, 66, 8, '#7a8748'],
    [64, 128, 82, 54, 92, 18, '#5a703a'],
    [64, 128, 98, 62, 114, 28, '#857d4b'],
    [64, 128, 38, 72, 24, 42, '#4a6031'],
    [64, 128, 88, 70, 108, 40, '#62733c'],
  ] as const;
  blades.forEach(([x0, y0, cx, cy, x1, y1, col]) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData = { cloned: true };
  t.needsUpdate = true;
  return t;
}

/**
 * Natural feathery white-silver kashful river plumes & arching grass tuft cards
 * (alpha-cutout crossed billboard planes — zero stiff cones!).
 */
export function buildKashfulAndGrass(
  tier: QualityTier,
  _fresnel: boolean
): { group: THREE.Group; update: (time: number) => void } {
  const g = new THREE.Group();
  g.name = 'kashful_and_grass';

  const kashCount = tier === 'low' ? 28 : tier === 'medium' ? 46 : 64;
  const grassCount = tier === 'low' ? 36 : tier === 'medium' ? 68 : 96;

  const plumeTex = createKashfulPlumeTexture();
  const tuftTex = createGrassTuftTexture();

  const stemGeo = new THREE.CylinderGeometry(0.012, 0.02, 1.35, 4);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x677542, roughness: 0.92 });
  const stems = new THREE.InstancedMesh(stemGeo, stemMat, kashCount);

  const plumeGeo = new THREE.PlaneGeometry(0.62, 1.05);
  const plumeMat = new THREE.MeshBasicMaterial({
    map: plumeTex,
    transparent: true,
    alphaTest: 0.06,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const plumesA = new THREE.InstancedMesh(plumeGeo, plumeMat, kashCount);
  const plumesB = new THREE.InstancedMesh(plumeGeo, plumeMat, kashCount);

  const dummy = new THREE.Object3D();
  const kashZones: Array<[number, number, number, number]> = [
    [-9.6, -6.0, 0.6, 2.8],
    [6.6, 13.8, 0.7, 3.2],
    [-23.5, -18.5, 2.4, 7.2],
    [13.8, 19.2, 3.5, 9.0],
  ];

  for (let i = 0; i < kashCount; i++) {
    const zInfo = kashZones[i % kashZones.length];
    const x = zInfo[0] + hash1(i * 11) * (zInfo[1] - zInfo[0]);
    const z = zInfo[2] + hash1(i * 17) * (zInfo[3] - zInfo[2]);
    const h = 0.8 + hash1(i * 23) * 0.55;
    const leanX = (hash1(i * 5) - 0.5) * 0.28;
    const leanZ = (hash1(i * 9) - 0.5) * 0.22;
    const yaw = hash1(i * 13) * Math.PI;

    dummy.position.set(x, h * 0.62, z);
    dummy.rotation.set(leanX, yaw, leanZ);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    stems.setMatrixAt(i, dummy.matrix);

    const px = x + leanZ * -0.55;
    const py = h * 1.24 + 0.14;
    const pz = z + leanX * 0.55;
    dummy.position.set(px, py, pz);
    dummy.rotation.set(leanX * 0.5, yaw, leanZ * 0.5);
    dummy.scale.set(0.82 + hash1(i) * 0.45, 0.85 + hash1(i + 4) * 0.45, 1);
    dummy.updateMatrix();
    plumesA.setMatrixAt(i, dummy.matrix);

    dummy.rotation.set(leanX * 0.5, yaw + Math.PI / 2, leanZ * 0.5);
    dummy.updateMatrix();
    plumesB.setMatrixAt(i, dummy.matrix);
  }
  stems.instanceMatrix.needsUpdate = true;
  plumesA.instanceMatrix.needsUpdate = true;
  plumesB.instanceMatrix.needsUpdate = true;
  g.add(stems, plumesA, plumesB);

  // Arching grass tuft billboard cards clustered naturally along bank edges
  const tuftGeo = new THREE.PlaneGeometry(0.95, 0.62);
  const tuftMat = new THREE.MeshBasicMaterial({
    map: tuftTex,
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
  });
  const tuftsA = new THREE.InstancedMesh(tuftGeo, tuftMat, grassCount);
  const tuftsB = new THREE.InstancedMesh(tuftGeo, tuftMat, grassCount);
  for (let i = 0; i < grassCount; i++) {
    const x = -34 + hash1(i * 19) * 74;
    const z = 1.0 + hash1(i * 29) * 18;
    // Keep clear of main walking spots
    if (x > -5.5 && x < 6.0 && z < 7.8) {
      dummy.scale.setScalar(0);
    } else if (x > 23 && x < 35 && z > 13 && z < 23) {
      dummy.scale.setScalar(0);
    } else {
      const sc = 0.72 + hash1(i * 7) * 0.7;
      dummy.position.set(x, sc * 0.28, z);
      dummy.scale.set(sc, sc, 1);
    }
    const yRot = hash1(i * 5) * Math.PI;
    dummy.rotation.set(0, yRot, 0);
    dummy.updateMatrix();
    tuftsA.setMatrixAt(i, dummy.matrix);
    dummy.rotation.set(0, yRot + Math.PI / 2, 0);
    dummy.updateMatrix();
    tuftsB.setMatrixAt(i, dummy.matrix);
  }
  tuftsA.instanceMatrix.needsUpdate = true;
  tuftsB.instanceMatrix.needsUpdate = true;
  g.add(tuftsA, tuftsB);

  return {
    group: g,
    update: (time: number) => {
      g.rotation.z = Math.sin(time * 0.68) * 0.01;
    },
  };
}

/**
 * Authentic northern-Bangladesh tin-er ghar homestead house with mud plinth,
 * woven bamboo chatai walls, corner posts, rafters, corrugated rusted tin roof,
 * door & shuttered window, optional front verandah.
 */
export function buildVillageHomesteadHouse(
  tex: ProceduralTextureBank,
  opts: {
    width?: number;
    depth?: number;
    height?: number;
    tinColor?: number;
    verandah?: boolean;
    damaged?: boolean;
    castShadow?: boolean;
    fresnel?: boolean;
  } = {}
): THREE.Group {
  const w = opts.width ?? 4.8;
  const d = opts.depth ?? 3.5;
  const h = opts.height ?? 2.35;
  const g = new THREE.Group();
  g.name = 'village_homestead_house';

  // Mud plinth (lep-pora mati)
  const plinthMat = createSurfaceMaterial(tex.mud, { repeat: [2.2, 1], color: 0x9b8164, roughness: 0.94 });
  const plinthD = opts.verandah ? d + 1.35 : d + 0.55;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.34, plinthD), plinthMat);
  plinth.position.set(0, 0.17, opts.verandah ? 0.42 : 0);
  plinth.receiveShadow = true;
  g.add(plinth);

  // Fine-woven bamboo chatai walls
  const wallMat = createSurfaceMaterial(tex.bamboo, {
    repeat: [6.0, 3.6],
    color: 0xd8c8a8,
    roughness: 0.9,
    normalScale: 0.42,
    fresnel: opts.fresnel,
  });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  walls.position.y = 0.34 + h / 2;
  walls.castShadow = opts.castShadow ?? false;
  walls.receiveShadow = true;
  g.add(walls);

  // Structural corner bamboo posts + horizontal framing rails
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c4429, roughness: 0.85 });
  const postGeo = new THREE.CylinderGeometry(0.075, 0.088, h + 0.28, 7);
  [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [-w / 2, d / 2],
    [w / 2, d / 2],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(px, 0.34 + (h + 0.28) / 2, pz);
    g.add(post);
  });

  // Door frame, dark recessed interior, and wooden hinged door
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.78, 0.1), postMat);
  doorFrame.position.set(0, 0.34 + 0.89, d / 2 + 0.02);
  const doorVoid = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 1.66, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x1b1410, roughness: 0.95 })
  );
  doorVoid.position.set(0, 0.34 + 0.83, d / 2 + 0.03);
  g.add(doorFrame, doorVoid);

  // Shuttered window with simple bamboo bars
  const winX = w * 0.28;
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.78, 0.09), postMat);
  winFrame.position.set(winX, 0.34 + 1.25, d / 2 + 0.02);
  const winDark = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.6, 0.11),
    new THREE.MeshStandardMaterial({ color: 0x1d1712, roughness: 0.95 })
  );
  winDark.position.set(winX, 0.34 + 1.25, d / 2 + 0.03);
  g.add(winFrame, winDark);
  for (const bx of [-0.18, 0, 0.18]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 4), postMat);
    bar.position.set(winX + bx, 0.34 + 1.25, d / 2 + 0.07);
    g.add(bar);
  }

  // Corrugated rusted tin roof (2 pitched slopes + exposed eave ridge)
  const roofMat = createSurfaceMaterial(tex.tin, {
    repeat: [2.8, 1.5],
    color: opts.tinColor ?? 0xcdd4d6,
    metalness: 0.38,
    roughness: 0.54,
    fresnel: opts.fresnel,
  });
  roofMat.side = THREE.DoubleSide;
  const slopeLen = d * 0.7;
  const roofGeo = new THREE.BoxGeometry(w + 0.95, 0.07, slopeLen);
  const slopeF = new THREE.Mesh(roofGeo, roofMat);
  slopeF.position.set(0, 0.34 + h + 0.38, d * 0.27);
  slopeF.rotation.x = opts.damaged ? 0.56 : 0.44;
  if (opts.damaged) slopeF.rotation.z = -0.14;
  slopeF.castShadow = opts.castShadow ?? false;

  const slopeB = new THREE.Mesh(roofGeo, roofMat);
  slopeB.position.set(0, 0.34 + h + 0.38, -d * 0.27);
  slopeB.rotation.x = -0.44;
  slopeB.castShadow = opts.castShadow ?? false;
  g.add(slopeF, slopeB);

  const ridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, w + 1.0, 6),
    new THREE.MeshStandardMaterial({ color: 0x626668, metalness: 0.45, roughness: 0.5 })
  );
  ridge.rotation.z = Math.PI / 2;
  ridge.position.y = 0.34 + h + 0.84;
  g.add(ridge);

  // Optional simple verandah canopy + posts
  if (opts.verandah) {
    const vRoof = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.55, 0.06, 1.3),
      roofMat
    );
    vRoof.position.set(0, 0.34 + h - 0.12, d / 2 + 0.62);
    vRoof.rotation.x = 0.26;
    g.add(vRoof);
    for (const px of [-w / 2 + 0.12, w / 2 - 0.12]) {
      const vp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, h - 0.15, 6), postMat);
      vp.position.set(px, 0.34 + (h - 0.15) / 2, d / 2 + 1.05);
      g.add(vp);
    }
  }

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 1.8, d + 2.2),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  g.add(shadow);

  return g;
}

/**
 * Small weathered rural riverside tea stall (chayer dokan) with bamboo frame,
 * corrugated tin lean-to roof, serving counter, kettle, bench, hanging gamchha,
 * and warm hanging bulb (toggled brightly at night in Scene 1.5).
 */
export function buildTeaStall(
  tex: ProceduralTextureBank,
  castShadow = false
): { group: THREE.Group; stallLamp: THREE.Group } {
  const g = new THREE.Group();
  g.name = 'river_tea_stall';

  const postMat = new THREE.MeshStandardMaterial({ color: 0x563f27, roughness: 0.88 });
  const bambooMat = createSurfaceMaterial(tex.bamboo, {
    repeat: [4.8, 2.8],
    color: 0xd4c2a0,
    roughness: 0.9,
    normalScale: 0.42,
  });
  const roofMat = createSurfaceMaterial(tex.tin, {
    repeat: [3.2, 1.4],
    color: 0xb0aba2,
    metalness: 0.35,
    roughness: 0.6,
  });
  const woodMat = createSurfaceMaterial(tex.wood, { repeat: [2, 1], roughness: 0.85 });

  // 4 corner bamboo posts
  const pGeo = new THREE.CylinderGeometry(0.065, 0.075, 2.35, 6);
  [
    [-1.4, -0.9],
    [1.4, -0.9],
    [-1.4, 0.9],
    [1.4, 0.9],
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(pGeo, postMat);
    p.position.set(px, 1.17, pz);
    p.castShadow = castShadow;
    g.add(p);
  });

  // Back & half-side bamboo walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.1, 0.09), bambooMat);
  backWall.position.set(0, 1.05, -0.9);
  g.add(backWall);

  // Slanted tin lean-to roof overhanging front
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.06, 2.75), roofMat);
  roof.position.set(0, 2.38, 0.08);
  roof.rotation.x = 0.2;
  roof.castShadow = castShadow;
  g.add(roof);

  // Serving counter plank + tea kettle & glass jars
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.56), woodMat);
  counter.position.set(0, 0.92, 0.62);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.85, 0.08), bambooMat);
  apron.position.set(0, 0.44, 0.86);
  g.add(counter, apron);

  const kettleMat = new THREE.MeshStandardMaterial({ color: 0xaab0b5, metalness: 0.72, roughness: 0.34 });
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.2, 10), kettleMat);
  kettle.position.set(-0.55, 1.06, 0.6);
  const jar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: 0xd9be8a, transparent: true, opacity: 0.82, roughness: 0.25 })
  );
  jar.position.set(0.55, 1.07, 0.58);
  g.add(kettle, jar);

  // Hanging red-checked cotton gamchha under eave
  const gamchha = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.52, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x9c3d32, roughness: 0.92 })
  );
  gamchha.position.set(1.36, 1.72, 0.92);
  g.add(gamchha);

  // Simple worn wooden bench in front of stall
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.42), woodMat);
  benchTop.position.set(0, 0.43, 1.48);
  g.add(benchTop);
  for (const bx of [-0.78, 0.78]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.43, 0.36), postMat);
    leg.position.set(bx, 0.215, 1.48);
    g.add(leg);
  }

  // Hanging warm bulb under the eaves
  const stallLamp = buildGlowBulb(tex, 0xffbe63, 0.085, 1.35, true, 3.8, 13);
  stallLamp.position.set(0, 2.02, 0.68);
  g.add(stallLamp);

  return { group: g, stallLamp };
}

/**
 * Traditional rural clay stove (matir chula) with cooking pot and gentle rising smoke puffs.
 */
export function buildClayChula(
  tex: ProceduralTextureBank
): { group: THREE.Group; update: (time: number) => void } {
  const g = new THREE.Group();
  g.name = 'clay_chula';

  const clayMat = createSurfaceMaterial(tex.mud, { color: 0x876a4e, roughness: 0.96 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.38, 10), clayMat);
  base.position.y = 0.19;
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.22, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x1e140f, roughness: 0.95 })
  );
  mouth.position.set(0, 0.16, 0.38);
  const pot = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b3d3e, metalness: 0.45, roughness: 0.55 })
  );
  pot.scale.set(1.0, 0.72, 1.0);
  pot.position.y = 0.46;
  const ember = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 6, 6),
    new THREE.MeshStandardMaterial({ color: 0xff7020, emissive: 0xff5a10, emissiveIntensity: 1.6 })
  );
  ember.position.set(0, 0.11, 0.32);
  g.add(base, mouth, pot, ember);

  // Soft rising smoke wisps (using smokeSprite)
  const puffs: Array<{ sprite: THREE.Sprite; offset: number }> = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex.smokeSprite,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      })
    );
    g.add(s);
    puffs.push({ sprite: s, offset: i / 6 });
  }

  return {
    group: g,
    update: (time: number) => {
      puffs.forEach(({ sprite, offset }, idx) => {
        const life = (time * 0.24 + offset) % 1;
        sprite.position.set(
          Math.sin(time * 0.8 + idx) * 0.18 + life * 0.55,
          0.62 + life * 2.4,
          Math.cos(time * 0.6 + idx) * 0.12 - life * 0.2
        );
        const sc = 0.32 + life * 1.1;
        sprite.scale.set(sc, sc, 1);
        (sprite.material as THREE.SpriteMaterial).opacity = Math.sin(life * Math.PI) * 0.28;
      });
    },
  };
}

/**
 * Traditional Bengali woven reed mat (madur) flush on packed earth, plus optional tea tray & cups.
 */
export function buildMadurMatAndTeaSet(
  tex: ProceduralTextureBank,
  width: number,
  depth: number,
  withTea = true
): THREE.Group {
  const g = new THREE.Group();
  const matSurface = createSurfaceMaterial(tex.madur, {
    repeat: [Math.max(1, width / 1.8), Math.max(1, depth / 1.4)],
    roughness: 0.92,
    normalScale: 0.65,
  });
  const matMesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.025, depth), matSurface);
  matMesh.position.y = 0.012;
  matMesh.receiveShadow = true;
  g.add(matMesh);

  if (withTea) {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xbcc4c9, metalness: 0.78, roughness: 0.26 });
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.024, 16), steelMat);
    tray.position.y = 0.036;
    const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.17, 10), steelMat);
    kettle.position.set(-0.07, 0.12, -0.02);
    g.add(tray, kettle);
    for (const [cx, cz] of [
      [0.11, -0.05],
      [0.09, 0.1],
      [-0.08, 0.12],
    ]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.068, 8), steelMat);
      cup.position.set(cx, 0.075, cz);
      g.add(cup);
    }
  }
  return g;
}

/**
 * Sagging rural clothesline between two crooked bamboo poles with gently swaying cloth.
 */
export function buildClothesline(): { group: THREE.Group; update: (time: number) => void } {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x624a2e, roughness: 0.88 });
  for (const px of [-1.6, 1.6]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.9, 6), postMat);
    pole.position.set(px, 0.95, 0);
    pole.rotation.z = px < 0 ? 0.06 : -0.05;
    g.add(pole);
  }
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.55, 1.72, 0),
    new THREE.Vector3(0, 1.54, 0),
    new THREE.Vector3(1.55, 1.72, 0),
  ]);
  const line = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 12, 0.01, 4, false),
    new THREE.MeshStandardMaterial({ color: 0xd0c8b8, roughness: 0.9 })
  );
  g.add(line);

  const cloths: THREE.Mesh[] = [];
  const colors = [0x9e3f32, 0x3f6478, 0xd8cdb2];
  [-0.85, 0.0, 0.78].forEach((cx, i) => {
    const c = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.68, 0.015),
      new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.92 })
    );
    c.position.set(cx, 1.24 - (i === 1 ? 0.06 : 0), 0);
    g.add(c);
    cloths.push(c);
  });

  return {
    group: g,
    update: (time: number) => {
      cloths.forEach((c, i) => {
        c.rotation.x = Math.sin(time * 1.45 + i * 1.2) * 0.14 + 0.08;
      });
    },
  };
}

/**
 * Authentic bamboo grove cluster (bans-jhar) with arching culms and soft leaf canopies.
 */
export function buildBambooGrove(culmCount = 12, fresnel = true): THREE.Group {
  const g = new THREE.Group();
  g.name = 'bamboo_grove';
  const culmMat = new THREE.MeshStandardMaterial({ color: 0x5c7238, roughness: 0.72 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x325d30, roughness: 0.84 });
  applyFresnelAndSSS(leafMat, {
    rimColor: 0xbad97c,
    rimStrength: 0.22,
    sssColor: 0x8cc248,
    sssStrength: 0.3,
    fresnelEnabled: fresnel,
    tag: 'bamboo_leaf',
  });

  const culmGeo = new THREE.CylinderGeometry(0.022, 0.062, 5.4, 6);
  const leafGeo = new THREE.DodecahedronGeometry(0.62, 0);

  for (let i = 0; i < culmCount; i++) {
    const angle = (i / culmCount) * Math.PI * 2 + hash1(i) * 0.4;
    const rad = 0.2 + hash1(i * 3) * 0.85;
    const lean = 0.1 + hash1(i * 7) * 0.24;
    const cx = Math.cos(angle) * rad;
    const cz = Math.sin(angle) * rad;
    const c = new THREE.Mesh(culmGeo, culmMat);
    c.position.set(cx + Math.cos(angle) * lean * 2.2, 2.45, cz + Math.sin(angle) * lean * 2.2);
    c.rotation.set(Math.sin(angle) * lean, 0, -Math.cos(angle) * lean);
    g.add(c);

    // Organic overlapping feathery foliage puffs (avoid flat disc look)
    const tx = cx + Math.cos(angle) * lean * 4.2;
    const tz = cz + Math.sin(angle) * lean * 4.2;
    const ty = 4.35 + hash1(i * 11) * 0.7;
    if (i % 2 === 0) {
      const tuft = new THREE.Mesh(leafGeo, leafMat);
      tuft.position.set(tx, ty, tz);
      tuft.scale.set(1.15, 0.72 + hash1(i * 5) * 0.25, 0.95);
      tuft.rotation.set(hash1(i * 13) * 0.5, angle, hash1(i * 17) * 0.4);
      g.add(tuft);
    }
    const subTuft = new THREE.Mesh(leafGeo, leafMat);
    subTuft.position.set(
      tx + Math.cos(angle + 0.6) * 0.35,
      ty - 0.55 - hash1(i * 19) * 0.55,
      tz + Math.sin(angle + 0.6) * 0.35
    );
    subTuft.scale.set(0.82, 0.58, 0.78);
    subTuft.rotation.set(hash1(i * 23) * 0.6, angle + 1.1, 0.25);
    g.add(subTuft);
  }
  return g;
}

/**
 * Fallen corrugated tin sheets, splintered bamboo beams, salvaged grain sacks,
 * wooden trunk, and clay kolshi water pots for Scene 1.4 collapse & Scene 1.2 bank.
 */
export function buildCollapsedDebris(tex: ProceduralTextureBank): THREE.Group {
  const g = new THREE.Group();
  g.name = 'collapsed_debris';

  const tinMat = createSurfaceMaterial(tex.tin, {
    repeat: [2, 1.4],
    color: 0x9b8e84,
    metalness: 0.4,
    roughness: 0.56,
  });
  tinMat.side = THREE.DoubleSide;
  const woodMat = createSurfaceMaterial(tex.wood, { repeat: [1.5, 1], color: 0x7c5a3c, roughness: 0.9 });
  const sackMat = createSurfaceMaterial(tex.geobag, { repeat: [1.4, 1.4], color: 0xa48a62, roughness: 0.95 });

  // Fallen twisted corrugated tin sheets
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 1.8), tinMat);
  t1.position.set(1.9, 0.14, 1.6);
  t1.rotation.set(0.18, 0.42, -0.14);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 1.4), tinMat);
  t2.position.set(-2.0, 0.2, 1.9);
  t2.rotation.set(-0.22, -0.55, 0.24);
  g.add(t1, t2);

  // Splintered bamboo rafters / planks
  for (let i = 0; i < 6; i++) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 2.4, 6), woodMat);
    beam.position.set(-1.5 + i * 0.72, 0.12 + (i % 2) * 0.1, 1.4 + hash1(i * 7) * 1.4);
    beam.rotation.set(1.45, hash1(i * 3) * 1.8, (hash1(i) - 0.5) * 0.4);
    g.add(beam);
  }

  // Salvaged jute sacks stacked hastily near safety
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 7), sackMat);
    s.scale.set(1.25, 0.68, 0.85);
    s.position.set(2.9 + i * 0.35, 0.18 + (i === 2 ? 0.24 : 0), 2.9 - (i % 2) * 0.35);
    g.add(s);
  }

  // Weathered wooden trunk & clay kolshi water pot
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.44, 0.52), woodMat);
  trunk.position.set(3.6, 0.22, 3.6);
  trunk.rotation.y = -0.3;
  const kolshi = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x9b5436, roughness: 0.82 })
  );
  kolshi.position.set(2.4, 0.18, 3.3);
  g.add(trunk, kolshi);

  return g;
}

/**
 * Glossy wet puddles and animated expanding rain-splash rings.
 */
export function buildRainPuddlesAndSplashes(
  tex: ProceduralTextureBank,
  center: [number, number, number],
  count: number,
  radius = 4.6
): { group: THREE.Group; update: (time: number, heavy: boolean) => void } {
  const g = new THREE.Group();
  g.name = 'rain_puddles_splashes';
  g.position.set(...center);

  // Soft organic feathered-edge puddle decal so puddles blend naturally into wet mud
  const puddleCanvas = document.createElement('canvas');
  puddleCanvas.width = 256;
  puddleCanvas.height = 256;
  const pCtx = puddleCanvas.getContext('2d');
  if (pCtx) {
    pCtx.clearRect(0, 0, 256, 256);
    const lobes: Array<[number, number, number]> = [
      [128, 128, 92],
      [96, 134, 64],
      [162, 118, 60],
      [132, 92, 54],
      [120, 166, 56],
    ];
    for (const [cx, cy, rad] of lobes) {
      const grad = pCtx.createRadialGradient(cx, cy, rad * 0.18, cx, cy, rad);
      grad.addColorStop(0.0, 'rgba(38, 56, 68, 0.88)');
      grad.addColorStop(0.55, 'rgba(32, 47, 58, 0.62)');
      grad.addColorStop(0.82, 'rgba(26, 36, 44, 0.22)');
      grad.addColorStop(1.0, 'rgba(22, 30, 36, 0.0)');
      pCtx.fillStyle = grad;
      pCtx.beginPath();
      pCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      pCtx.fill();
    }
  }
  const puddleTex = new THREE.CanvasTexture(puddleCanvas);
  puddleTex.colorSpace = THREE.SRGBColorSpace;
  puddleTex.userData = { cloned: true };

  const puddleMat = new THREE.MeshStandardMaterial({
    map: puddleTex,
    roughness: 0.08,
    metalness: 0.45,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });

  const puddleCoords: Array<[number, number, number, number]> = [
    [0.0, 0.0, 3.0, 0.2],
    [1.9, 1.2, 2.35, 1.15],
    [-1.4, 1.7, 2.1, -0.75],
    [0.8, 2.6, 2.5, 2.05],
  ];
  puddleCoords.forEach(([px, pz, size, rotY]) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.82), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = rotY;
    p.position.set(px, 0.028, pz);
    g.add(p);
  });

  // Animated expanding ripple rings (flat on wet surface)
  const rings: Array<{ mesh: THREE.Mesh; offset: number; x: number; z: number }> = [];
  const ringGeo = new THREE.PlaneGeometry(0.55, 0.55);
  for (let i = 0; i < count; i++) {
    const rm = new THREE.MeshBasicMaterial({
      map: tex.rippleSprite,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    const m = new THREE.Mesh(ringGeo, rm);
    m.rotation.x = -Math.PI / 2;
    const x = (hash1(i * 11) - 0.5) * radius * 2;
    const z = (hash1(i * 17) - 0.5) * radius * 1.6;
    m.position.set(x, 0.036, z);
    g.add(m);
    rings.push({ mesh: m, offset: hash1(i * 23), x, z });
  }

  return {
    group: g,
    update: (time: number, heavy: boolean) => {
      rings.forEach(({ mesh, offset }) => {
        const speed = heavy ? 1.5 : 0.7;
        const p = (time * speed + offset) % 1;
        const sc = 0.25 + p * 1.45;
        mesh.scale.set(sc, sc, 1);
        (mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * (heavy ? 0.58 : 0.24);
      });
    },
  };
}

/**
 * Multi-layer wind-angled rain system (heavy storm vs gentle fading drizzle)
 * that repositions effortlessly around the active zone center.
 */
export function buildMultiLayerRain(
  nearCount: number,
  midCount: number
): {
  group: THREE.Group;
  update: (dt: number, centerX: number, centerZ: number, mode: 'off' | 'drizzle' | 'heavy') => void;
} {
  const g = new THREE.Group();
  g.name = 'multi_layer_rain';
  g.visible = false;

  const makeLayer = (count: number, span: number, streakY: number, windX: number, opacity: number) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * span;
      const y = Math.random() * 14;
      const z = (Math.random() - 0.5) * span;
      pos[i * 6] = x;
      pos[i * 6 + 1] = y;
      pos[i * 6 + 2] = z;
      pos[i * 6 + 3] = x + windX;
      pos[i * 6 + 4] = y - streakY;
      pos[i * 6 + 5] = z;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xc2d8e8,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const segs = new THREE.LineSegments(geo, mat);
    g.add(segs);
    return { segs, geo, mat, count, span, streakY, windX, baseOpacity: opacity };
  };

  const near = makeLayer(nearCount, 20, 0.92, -0.22, 0.48);
  const mid = makeLayer(midCount, 30, 0.65, -0.14, 0.28);

  return {
    group: g,
    update: (dt, cx, cz, mode) => {
      if (mode === 'off') {
        g.visible = false;
        return;
      }
      g.visible = true;
      g.position.set(cx, 0, cz);
      const speedMult = mode === 'heavy' ? 1.0 : 0.52;
      const opMult = mode === 'heavy' ? 1.0 : 0.36;

      [near, mid].forEach((L) => {
        L.mat.opacity = L.baseOpacity * opMult;
        const attr = L.geo.getAttribute('position') as THREE.BufferAttribute;
        const fall = dt * (L === near ? 19.5 : 13.5) * speedMult;
        const windDx = L.windX * fall * 0.28;
        for (let i = 0; i < L.count; i++) {
          let x = attr.getX(i * 2) + windDx;
          let y = attr.getY(i * 2) - fall;
          const z = attr.getZ(i * 2);
          if (y < 0) {
            y = 14;
            x = (Math.random() - 0.5) * L.span;
          }
          attr.setXY(i * 2, x, y);
          attr.setXY(i * 2 + 1, x + L.windX, y - L.streakY * (mode === 'heavy' ? 1.0 : 0.6));
          attr.setZ(i * 2 + 1, z);
        }
        attr.needsUpdate = true;
      });
    },
  };
}

/**
 * Subtle warm village pinprick lights across the distant sandbars at night (Scene 1.5).
 */
export function buildDistantVillageLights(tex: ProceduralTextureBank): THREE.Group {
  const g = new THREE.Group();
  g.name = 'distant_village_lights';
  const coords: Array<[number, number, number]> = [
    [-21, 1.4, -29.5],
    [-16.5, 1.3, -28.4],
    [-13.5, 1.5, -29.0],
    [13.0, 1.4, -31.8],
    [17.8, 1.35, -32.2],
    [22.4, 1.5, -31.5],
  ];
  coords.forEach(([x, y, z], i) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex.glowSprite,
        color: i % 2 === 0 ? 0xffbf6b : 0xffd58a,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    s.position.set(x, y, z);
    s.scale.set(1.25, 1.25, 1);
    g.add(s);
  });
  return g;
}

/**
 * Distant opposite-bank char sandbar organic treeline (no icosahedrons!).
 */
export function buildCharSandbarTreeline(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'char_treeline';
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3c2d, roughness: 0.96 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x2f4b37, roughness: 0.96 });
  const leafMid = new THREE.MeshStandardMaterial({ color: 0x3d5c40, roughness: 0.96 });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x466341, roughness: 0.96 });
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 1.4, 6);
  const clusterGeo = new THREE.DodecahedronGeometry(1.3, 1);

  const spots: Array<[number, number, number, number]> = [
    [-26.5, 0.0, -29.8, 1.35],
    [-22.8, 0.0, -29.2, 1.15],
    [-19.2, 0.0, -28.6, 1.42],
    [-15.2, 0.0, -29.0, 1.05],
    [-11.5, 0.0, -29.4, 0.96],
    [10.8, 0.0, -31.8, 1.12],
    [14.5, 0.0, -32.4, 1.32],
    [18.6, 0.0, -32.6, 1.4],
    [22.8, 0.0, -32.0, 1.18],
    [26.5, 0.0, -31.6, 1.3],
    [30.5, 0.0, -31.8, 1.15],
  ];

  spots.forEach(([x, y, z, s], i) => {
    // Grounded understory shrub band so trees don't look like lollipops
    const shrub = new THREE.Mesh(clusterGeo, bushMat);
    shrub.position.set(x, y + 0.35 * s, z + 0.4);
    shrub.scale.set(1.7 * s, 0.48 * s, 1.1 * s);
    g.add(shrub);

    const tr = new THREE.Mesh(trunkGeo, trunkMat);
    tr.position.set(x, y + 0.65 * s, z);
    tr.scale.setScalar(s);
    const c1 = new THREE.Mesh(clusterGeo, i % 2 === 0 ? leafDark : leafMid);
    c1.position.set(x, y + 1.5 * s, z);
    c1.scale.set(1.55 * s, 0.72 * s, 1.12 * s);
    const c2 = new THREE.Mesh(clusterGeo, leafMid);
    c2.position.set(x + 0.95 * s, y + 1.2 * s, z + 0.2);
    c2.scale.set(1.1 * s, 0.58 * s, 0.92 * s);
    const c3 = new THREE.Mesh(clusterGeo, leafDark);
    c3.position.set(x - 0.85 * s, y + 1.15 * s, z - 0.15);
    c3.scale.set(1.0 * s, 0.55 * s, 0.85 * s);
    g.add(tr, c1, c2, c3);
  });

  // Unused helper reference guard
  void tagClonedTextures;
  return g;
}
