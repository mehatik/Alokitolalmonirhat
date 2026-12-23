import * as THREE from 'three';
import type { QualityTier } from '../game/types';
import type { ProceduralTextureBank } from './textures';
import { createSurfaceMaterial } from './sceneProps';
import { createBanglaSignTexture } from './alokitoBranding';
import { applyFresnelAndSSS } from './shaders';

/**
 * Authentic rural Lalmonirhat procedural environment & storytelling props for Chapter 3:
 * "একটি গ্রাম, একটি লাইব্রেরি" (The Library Village).
 * 100% procedural geometry & CanvasTextures (zero external URLs), optimized with InstancedMesh.
 */

function hash1(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Continuous sculpted northern-Bangladesh village terrain covering the library courtyard,
 * footpath, bamboo fence garden, and eastern golden rice paddies with smooth vertex colors.
 */
export function buildChapter3Terrain(tex: ProceduralTextureBank): THREE.Group {
  const g = new THREE.Group();
  g.name = 'ch3_village_terrain';

  const geo = new THREE.PlaneGeometry(130, 110, 96, 84);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const colGrass = new THREE.Color(0x5b7641);
  const colLushGrass = new THREE.Color(0x476535);
  const colEarth = new THREE.Color(0x9a7e5c);
  const colDust = new THREE.Color(0xb2946d);
  const colPaddySoil = new THREE.Color(0x7c6e3b);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    // Keep library courtyard + verandah + footpath + rice field completely level for crisp grounding
    const inLibCourtyard = x > -13 && x < 4 && z > -8 && z < 13;
    const inRiceField = x >= 4 && x < 40 && z > -24 && z < 16;
    let y = 0;
    if (inRiceField) {
      // Slightly sunken paddy beds relative to village courtyard (-0.06m)
      y = -0.06;
    } else if (!inLibCourtyard) {
      const distOut = Math.max(0, Math.hypot(x + 2, z) - 14);
      const bump =
        (Math.sin(x * 0.14) * Math.cos(z * 0.13) * 0.22 +
          Math.sin(x * 0.31 + z * 0.27) * 0.08) *
        Math.min(1, distOut * 0.08);
      y = bump;
    }
    pos.setY(i, y);

    const n = (Math.sin(x * 0.42 + z * 0.35) + Math.cos(x * 0.78 - z * 0.64)) * 0.25;
    cTmp.copy(colGrass).lerp(colLushGrass, Math.max(0, Math.min(1, 0.45 + n * 0.5)));

    // Packed earthen courtyard centered at (-4, 2.5)
    const courtDist = Math.hypot((x + 4.0) / 6.2, (z - 2.4) / 6.0);
    const courtBlend = Math.max(0, Math.min(1, 1.15 - courtDist));
    cTmp.lerp(colEarth, courtBlend * 0.92);

    // Curving village earthen lane passing south of library toward rice fields & west road
    const laneZ = 6.2 + Math.sin(x * 0.11) * 1.4;
    const laneDist = Math.abs(z - laneZ);
    if (x > -24 && x < 9) {
      const laneBlend = Math.max(0, 1 - laneDist / 1.85);
      cTmp.lerp(colDust, laneBlend * 0.85);
    }

    // Rice field moist soil tint
    if (x > 5.0 && x < 38 && z > -22 && z < 14) {
      const rfBlend = Math.max(
        0,
        Math.min(1, (x - 5.0) * 0.5) * Math.min(1, (38 - x) * 0.25) * Math.min(1, (14 - z) * 0.35) * Math.min(1, (z + 22) * 0.35)
      );
      cTmp.lerp(colPaddySoil, rfBlend * 0.82);
    }

    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMat = createSurfaceMaterial(tex.mud, {
    repeat: [22, 18],
    color: 0xffffff,
    roughness: 0.93,
    normalScale: 0.52,
  });
  terrainMat.vertexColors = true;

  const mesh = new THREE.Mesh(geo, terrainMat);
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/**
 * Upgraded one-room rural Lalmonirhat bamboo-and-tin community library with:
 * - Grounded mud plinth (y = 0..0.28) extending forward into open reading verandah (z = +2.5..+4.65)
 * - Woven bamboo walls with subtle weathered lower trim & vertical bamboo corner/frame posts
 * - Corrugated tin gable roof with extended front verandah eaves (pillar positions kept wide so sign/banner remain 100% unobstructed)
 * - Open wooden doorway shutters, warm interior wall, side shuttered windows, and official Alokito Library signboard.
 */
export function buildLibraryBuilding(
  tex: ProceduralTextureBank,
  opts: { castShadow?: boolean; fresnel?: boolean } = {}
): { group: THREE.Group; verandahLight: THREE.PointLight; interiorWarmMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  g.name = 'village_library_building';

  const w = 6.6;
  const d = 4.6;
  const h = 2.75;
  const plinthH = 0.28;
  const porchDepth = 2.25;
  const frontZ = d / 2; // 2.3
  const porchFrontZ = frontZ + porchDepth; // 4.55

  // 1. Unified earthen mud plinth under room + front verandah (top sits flush at y = 0.28)
  const plinthMat = createSurfaceMaterial(tex.mud, {
    repeat: [3, 2],
    color: 0xa48966,
    roughness: 0.92,
  });
  const roomPlinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, plinthH, d + 0.35), plinthMat);
  roomPlinth.position.set(0, plinthH / 2, -0.05);
  roomPlinth.receiveShadow = true;
  g.add(roomPlinth);

  const porchPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.5, plinthH, porchDepth + 0.15),
    plinthMat
  );
  porchPlinth.position.set(0, plinthH / 2, frontZ + porchDepth * 0.5);
  porchPlinth.receiveShadow = true;
  g.add(porchPlinth);

  // Mud entrance steps leading up from courtyard y = 0 to porch y = 0.28
  const stepLow = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.42), plinthMat);
  stepLow.position.set(0, 0.07, porchFrontZ + 0.22);
  stepLow.receiveShadow = true;
  g.add(stepLow);

  // 2. Woven bamboo exterior walls (split left/right + transom above doorway so interior depth is genuine!)
  const wallMat = createSurfaceMaterial(tex.bamboo, {
    repeat: [2.4, 1.5],
    color: 0xd9c298,
    roughness: 0.88,
    fresnel: opts.fresnel,
  });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), wallMat);
  backWall.position.set(0, plinthH + h / 2, -d / 2 + 0.07);
  backWall.castShadow = opts.castShadow ?? false;
  backWall.receiveShadow = true;
  g.add(backWall);

  for (const sx of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, h, d), wallMat);
    sideWall.position.set(sx * (w / 2 - 0.07), plinthH + h / 2, 0);
    sideWall.castShadow = opts.castShadow ?? false;
    sideWall.receiveShadow = true;
    g.add(sideWall);
  }

  // Front facade segments flanking central 1.32m doorway
  const doorW = 1.32;
  const doorH = 1.92;
  const sidePanelW = (w - doorW) / 2;
  for (const sx of [-1, 1]) {
    const frontSeg = new THREE.Mesh(new THREE.BoxGeometry(sidePanelW, h, 0.14), wallMat);
    frontSeg.position.set(sx * (doorW / 2 + sidePanelW / 2), plinthH + h / 2, frontZ - 0.07);
    frontSeg.castShadow = opts.castShadow ?? false;
    frontSeg.receiveShadow = true;
    g.add(frontSeg);
  }
  const transom = new THREE.Mesh(new THREE.BoxGeometry(doorW, h - doorH, 0.14), wallMat);
  transom.position.set(0, plinthH + doorH + (h - doorH) / 2, frontZ - 0.07);
  g.add(transom);

  // Subtle warm interior floor + painted slate backdrop visible inside the room
  const interiorWarmMat = new THREE.MeshStandardMaterial({
    color: 0xc2ab87,
    roughness: 0.92,
    emissive: new THREE.Color(0xff9d42),
    emissiveIntensity: 0.0,
  });
  const interiorBack = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, h - 0.2), interiorWarmMat);
  interiorBack.position.set(0, plinthH + h / 2, -d / 2 + 0.16);
  g.add(interiorBack);

  // Wooden door frame & open swung double timber door leaves
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x523924, roughness: 0.86 });
  const doorLeafMat = createSurfaceMaterial(tex.wood, {
    repeat: [1, 1],
    color: 0x7b5638,
    roughness: 0.82,
  });
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.18, 0.1, 0.18), darkWoodMat);
  frameTop.position.set(0, plinthH + doorH + 0.04, frontZ);
  g.add(frameTop);

  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, doorH, 0.18), darkWoodMat);
    post.position.set(sx * (doorW / 2 + 0.04), plinthH + doorH / 2, frontZ);
    g.add(post);

    // Open door leaf hinged outward cleanly so doorway stays clear
    const leafPivot = new THREE.Group();
    leafPivot.position.set(sx * (doorW / 2), plinthH + doorH / 2, frontZ + 0.04);
    leafPivot.rotation.y = sx * -1.25;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(doorW * 0.48, doorH - 0.04, 0.06), doorLeafMat);
    leaf.position.x = -sx * (doorW * 0.24);
    leafPivot.add(leaf);
    g.add(leafPivot);
  }

  // Shuttered windows with bamboo bars on left & right front facade
  for (const sx of [-1, 1]) {
    const wx = sx * (doorW / 2 + sidePanelW * 0.52);
    const wy = plinthH + 1.48;
    const winHole = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.78, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x221b15, roughness: 0.94 })
    );
    winHole.position.set(wx, wy, frontZ - 0.06);
    g.add(winHole);

    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.88, 0.1), darkWoodMat);
    winFrame.position.set(wx, wy, frontZ + 0.01);
    // Keep center window cutout visible by putting slats over the dark recess
    for (let b = -1; b <= 1; b++) {
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.78, 6),
        new THREE.MeshStandardMaterial({ color: 0x8b6c3e, roughness: 0.8 })
      );
      bar.position.set(wx + b * 0.22, wy, frontZ + 0.03);
      g.add(bar);
    }
    // Propped-open upper tin/bamboo awning shutter
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.65, 0.05), doorLeafMat);
    shutter.position.set(wx, wy + 0.42, frontZ + 0.25);
    shutter.rotation.x = -0.78;
    g.add(winHole, winFrame, shutter);
  }

  // Structural bamboo posts (main corners + wide outer verandah posts that NEVER block doorway/banner!)
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0x6f5532, roughness: 0.82 });
  const knotMat = new THREE.MeshStandardMaterial({ color: 0x4b381f, roughness: 0.9 });
  const addBambooPost = (px: number, pz: number, postH: number, r = 0.068) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, postH, 8), bambooMat);
    p.position.set(px, plinthH + postH / 2, pz);
    p.castShadow = opts.castShadow ?? false;
    g.add(p);
    // Subtle bamboo internode rings
    for (let ky = 0.55; ky < postH - 0.2; ky += 0.68) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.03, 0.01, 5, 10), knotMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(px, plinthH + ky, pz);
      g.add(ring);
    }
  };

  addBambooPost(-w / 2, -d / 2, h + 0.16);
  addBambooPost(w / 2, -d / 2, h + 0.16);
  addBambooPost(-w / 2, frontZ, h + 0.16);
  addBambooPost(w / 2, frontZ, h + 0.16);
  // Verandah outer bamboo posts spaced wide at edges
  addBambooPost(-w / 2 - 0.05, porchFrontZ - 0.12, h - 0.18, 0.064);
  addBambooPost(w / 2 + 0.05, porchFrontZ - 0.12, h - 0.18, 0.064);
  addBambooPost(-1.55, porchFrontZ - 0.12, h - 0.18, 0.055);
  addBambooPost(1.55, porchFrontZ - 0.12, h - 0.18, 0.055);

  // Horizontal verandah front beam tying posts cleanly
  const eaveBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, w + 0.4, 7), bambooMat);
  eaveBeam.rotation.z = Math.PI / 2;
  eaveBeam.position.set(0, plinthH + h - 0.22, porchFrontZ - 0.12);
  g.add(eaveBeam);

  // 3. Corrugated weathered tin gable roof + front verandah sloped awning
  const tinMat = createSurfaceMaterial(tex.tin, {
    repeat: [2.8, 1.5],
    color: 0xc2d3c9,
    metalness: 0.4,
    roughness: 0.56,
    fresnel: opts.fresnel,
  });
  tinMat.side = THREE.DoubleSide;

  const slopeGeo = new THREE.BoxGeometry(w + 0.88, 0.07, d * 0.68);
  const slopeBack = new THREE.Mesh(slopeGeo, tinMat);
  slopeBack.position.set(0, plinthH + h + 0.36, -d * 0.27);
  slopeBack.rotation.x = -0.4;
  slopeBack.castShadow = opts.castShadow ?? false;
  slopeBack.receiveShadow = true;

  const slopeFront = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.92, 0.07, d * 0.68 + porchDepth * 0.88),
    tinMat
  );
  slopeFront.position.set(0, plinthH + h + 0.06, frontZ * 0.5 + porchDepth * 0.45);
  slopeFront.rotation.x = 0.29;
  slopeFront.castShadow = opts.castShadow ?? false;
  slopeFront.receiveShadow = true;
  g.add(slopeBack, slopeFront);

  // Gable end triangular fills (so side silhouette looks solid and handcrafted)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-d * 0.5, 0);
  gableShape.lineTo(d * 0.5, 0);
  gableShape.lineTo(0, 0.92);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.12, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  for (const sx of [-1, 1]) {
    const gable = new THREE.Mesh(gableGeo, wallMat);
    gable.position.set(sx * (w / 2 - 0.06) - 0.06, plinthH + h - 0.04, 0);
    g.add(gable);
  }

  // Tin ridge cap
  const ridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, w + 0.94, 7),
    new THREE.MeshStandardMaterial({ color: 0x676f72, metalness: 0.48, roughness: 0.45 })
  );
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, plinthH + h + 0.82, 0);
  g.add(ridge);

  // 4. Official Alokito Library Signboard mounted crisply on verandah fascia (unobstructed!)
  const signTex = createBanglaSignTexture({
    title: 'একটি গ্রাম, একটি লাইব্রেরি',
    subtitle: 'আলোকিত লালমনিরহাট · স্বেচ্ছাসেবী গ্রন্থাগার',
    bgColor: '#0e6136',
    textColor: '#fffdf5',
    accentColor: '#e7c16b',
    includeLogo: true,
  });
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.78, 0.56, 0.06),
    [
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.62 }),
      darkWoodMat,
    ]
  );
  signBoard.position.set(0, plinthH + h + 0.03, porchFrontZ - 0.14);
  signBoard.rotation.x = 0.06;
  g.add(signBoard);

  // Subtle verandah warm bounce light (only active in evening Ch3.4)
  const verandahLight = new THREE.PointLight(0xffaa4f, 0, 7.5, 1.8);
  verandahLight.position.set(0, plinthH + 2.1, frontZ + 0.8);
  g.add(verandahLight);

  // Soft perimeter contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 1.8, d + porchDepth + 1.8),
    new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.015, porchDepth * 0.45);
  shadow.name = 'contact_shadow';
  g.add(shadow);

  return { group: g, verandahLight, interiorWarmMat };
}

/**
 * Two-tier bamboo & timber village bookshelf ("নিচের তাকে ছোটদের বই, ওপরে বড়দের")
 * supporting progressive states: 'empty' (bare frame + loose plank), 'partial', or 'full'.
 */
export function buildLibraryBookshelf(
  tex: ProceduralTextureBank,
  opts: {
    width?: number;
    fillLevel: 'empty' | 'partial' | 'full';
    castShadow?: boolean;
  }
): THREE.Group {
  const g = new THREE.Group();
  g.name = `library_bookshelf_${opts.fillLevel}`;

  const w = opts.width ?? 1.72;
  const h = 1.88;
  const d = 0.36;
  const woodMat = createSurfaceMaterial(tex.wood, {
    repeat: [2, 2],
    color: 0x9b744d,
    roughness: 0.84,
  });
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0x765a34, roughness: 0.85 });

  // Vertical side frames
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, d), woodMat);
    side.position.set(sx * (w / 2 - 0.03), h / 2, 0);
    side.castShadow = opts.castShadow ?? false;
    g.add(side);
  }

  // Lower kid-reachable shelves (0.14, 0.56) + upper adult shelves (1.02, 1.44, 1.84)
  const shelfHeights =
    opts.fillLevel === 'empty' ? [0.14, 0.96, 1.84] : [0.14, 0.56, 1.0, 1.44, 1.84];
  shelfHeights.forEach((sy) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.042, d - 0.02), woodMat);
    plank.position.set(0, sy, 0);
    plank.castShadow = opts.castShadow ?? false;
    plank.receiveShadow = true;
    g.add(plank);
  });

  // Bamboo diagonal rear braces
  for (const sx of [-1, 1]) {
    const brace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, Math.hypot(w, h) * 0.86, 6),
      bambooMat
    );
    brace.position.set(0, h / 2, -d / 2 + 0.02);
    brace.rotation.z = sx * 0.72;
    g.add(brace);
  }

  if (opts.fillLevel === 'empty') {
    // One slanted unfinished board leaning against side for Scene 3.1
    const loosePlank = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.038, 0.28), woodMat);
    loosePlank.position.set(0.18, 0.58, 0.24);
    loosePlank.rotation.z = 1.24;
    g.add(loosePlank);
    return g;
  }

  // Populate shelves with realistic varied books using one low-draw-call InstancedMesh
  const bookColors = [
    0x1b6d46, 0xb84735, 0x2c5c88, 0xd49d35, 0x7b3e4f, 0x45695c, 0xc7753e, 0xe8dec8,
  ];
  const tiers = opts.fillLevel === 'partial' ? [0.14, 0.56, 1.0] : [0.14, 0.56, 1.0, 1.44];
  const booksPerRow = opts.fillLevel === 'partial' ? 9 : 14;
  const maxInstances = tiers.length * booksPerRow;

  const bookGeo = new THREE.BoxGeometry(0.068, 0.28, 0.22);
  const bookMat = new THREE.MeshStandardMaterial({ roughness: 0.74, metalness: 0.02 });
  const booksMesh = new THREE.InstancedMesh(bookGeo, bookMat, maxInstances);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  let count = 0;
  tiers.forEach((sy, rIdx) => {
    let cursorX = -w / 2 + 0.12;
    for (let b = 0; b < booksPerRow; b++) {
      if (cursorX > w / 2 - 0.12) break;
      const seed = rIdx * 31 + b * 17;
      if (opts.fillLevel === 'partial' && hash1(seed) > 0.72) {
        cursorX += 0.12;
        continue;
      }
      const bh = 0.78 + hash1(seed + 3) * 0.36;
      const bw = 0.78 + hash1(seed + 7) * 0.45;
      const tilt = hash1(seed + 11) > 0.86 ? (hash1(seed + 13) - 0.5) * 0.22 : 0;

      dummy.position.set(cursorX, sy + 0.021 + 0.14 * bh, 0.02 + (hash1(seed + 5) - 0.5) * 0.04);
      dummy.rotation.set(0, (hash1(seed + 9) - 0.5) * 0.08, tilt);
      dummy.scale.set(bw, bh, 0.92 + hash1(seed + 15) * 0.16);
      dummy.updateMatrix();
      booksMesh.setMatrixAt(count, dummy.matrix);

      cTmp.setHex(bookColors[(rIdx * 3 + b) % bookColors.length]);
      booksMesh.setColorAt(count, cTmp);
      count++;
      cursorX += 0.085 + (opts.fillLevel === 'partial' ? 0.035 : 0.014);
    }
  });

  booksMesh.count = count;
  booksMesh.instanceMatrix.needsUpdate = true;
  if (booksMesh.instanceColor) booksMesh.instanceColor.needsUpdate = true;
  g.add(booksMesh);

  return g;
}

/**
 * Carpentry & bamboo shelf-making station for Scene 3.2 (task_shelves).
 */
export function buildCarpentryWorkArea(tex: ProceduralTextureBank): THREE.Group {
  const g = new THREE.Group();
  g.name = 'carpentry_work_area';

  const woodMat = createSurfaceMaterial(tex.wood, { repeat: [2, 1], color: 0xa17a53, roughness: 0.86 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0x775c36, roughness: 0.84 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x9aa4ab, metalness: 0.72, roughness: 0.34 });

  // Stacked sawn timber planks
  for (let i = 0; i < 4; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.042, 0.28), woodMat);
    plank.position.set((i % 2) * 0.08, 0.025 + Math.floor(i / 2) * 0.046, (i % 2) * 0.16 - 0.06);
    plank.rotation.y = 0.12 + (i % 2) * 0.18;
    g.add(plank);
  }

  // Bundled bamboo poles
  for (let i = 0; i < 3; i++) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 2.0, 7), bambooMat);
    pole.rotation.z = Math.PI / 2;
    pole.rotation.y = -0.22;
    pole.position.set(-0.2, 0.04 + (i === 2 ? 0.06 : 0), 0.34 + (i % 2) * 0.075);
    g.add(pole);
  }

  // Hand saw & wooden mallet resting on planks
  const sawBlade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.008, 0.095), steelMat);
  sawBlade.position.set(0.18, 0.125, -0.02);
  sawBlade.rotation.y = 0.42;
  const sawHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.03, 0.085),
    new THREE.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.85 })
  );
  sawHandle.position.set(-0.07, 0.132, 0.1);
  sawHandle.rotation.y = 0.42;
  g.add(sawBlade, sawHandle);

  const malletHead = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.075, 0.075), woodMat);
  malletHead.position.set(-0.32, 0.14, -0.14);
  const malletHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.28, 6), bambooMat);
  malletHandle.rotation.x = Math.PI / 2;
  malletHandle.rotation.z = 0.5;
  malletHandle.position.set(-0.22, 0.12, -0.04);
  g.add(malletHead, malletHandle);

  // Subtle wood shavings / sawdust mound
  const sawdust = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.07, 10),
    new THREE.MeshStandardMaterial({ color: 0xd1b382, roughness: 0.96 })
  );
  sawdust.position.set(0.45, 0.035, 0.18);
  g.add(sawdust);

  return g;
}

/**
 * Donation cardboard boxes & tied textbook bundles (empty vs filled for 3.1 vs task_books).
 */
export function buildBookDonationBoxes(tex: ProceduralTextureBank, filled: boolean): THREE.Group {
  const g = new THREE.Group();
  g.name = filled ? 'donation_boxes_filled' : 'donation_boxes_empty';

  const cardMat = new THREE.MeshStandardMaterial({ color: 0xaf8c5e, roughness: 0.92 });
  const crateMat = createSurfaceMaterial(tex.wood, { repeat: [1, 1], color: 0x8e6b48, roughness: 0.88 });
  const twineMat = new THREE.MeshStandardMaterial({ color: 0xcab482, roughness: 0.95 });

  // Two open crates/boxes
  const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.36, 0.44), cardMat);
  box1.position.set(0, 0.18, 0);
  box1.rotation.y = 0.18;
  const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.32, 0.42), crateMat);
  box2.position.set(0.64, 0.16, 0.12);
  box2.rotation.y = -0.25;
  g.add(box1, box2);

  if (filled) {
    const colors = [0x1b6d46, 0xb84735, 0x2c5c88, 0xd49d35, 0xe6dcc4];
    for (let i = 0; i < 6; i++) {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.042, 0.16),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.78 })
      );
      book.position.set(
        (i < 3 ? 0 : 0.64) + (i % 2 - 0.5) * 0.06,
        0.38 + (i % 3) * 0.044,
        (i < 3 ? 0 : 0.12) + ((i % 2) - 0.5) * 0.04
      );
      book.rotation.y = i * 0.25;
      g.add(book);
    }

    // Neatly tied bundle of old school textbooks beside crate
    for (let k = 0; k < 4; k++) {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.044, 0.19),
        new THREE.MeshStandardMaterial({ color: colors[(k + 2) % colors.length], roughness: 0.78 })
      );
      b.position.set(-0.5, 0.022 + k * 0.045, 0.22);
      g.add(b);
    }
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.19, 0.21), twineMat);
    strap.position.set(-0.5, 0.095, 0.22);
    g.add(strap);
  } else {
    // Open box interior dark recess + 2 loose pamphlets
    const recess = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.04, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x453523, roughness: 0.96 })
    );
    recess.position.set(0, 0.35, 0);
    recess.rotation.y = 0.18;
    g.add(recess);
  }

  return g;
}

/**
 * Illustrated open science textbook CanvasTexture (heart & pulse diagram for Scene 3.4).
 */
function createOpenScienceBookTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm cream aged book pages
  ctx.fillStyle = '#f3ebd8';
  ctx.fillRect(0, 0, w, h);

  // Center spine crease shadow
  const spineGrad = ctx.createLinearGradient(w * 0.45, 0, w * 0.55, 0);
  spineGrad.addColorStop(0, 'rgba(60,42,20,0)');
  spineGrad.addColorStop(0.5, 'rgba(60,42,20,0.28)');
  spineGrad.addColorStop(1, 'rgba(60,42,20,0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(w * 0.45, 0, w * 0.1, h);

  // Left page: Anatomical heart sketch + pulse wave
  ctx.strokeStyle = '#9c2d2d';
  ctx.fillStyle = 'rgba(184, 58, 52, 0.22)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 175);
  ctx.bezierCurveTo(78, 132, 82, 74, 128, 92);
  ctx.bezierCurveTo(174, 74, 178, 132, 128, 175);
  ctx.fill();
  ctx.stroke();

  // Blue venous branch & red aorta
  ctx.strokeStyle = '#2b588c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(116, 92);
  ctx.lineTo(108, 62);
  ctx.stroke();

  // Pulse ECG line underneath
  ctx.strokeStyle = '#1b6d46';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(42, 232);
  ctx.lineTo(86, 232);
  ctx.lineTo(98, 200);
  ctx.lineTo(110, 250);
  ctx.lineTo(124, 232);
  ctx.lineTo(212, 232);
  ctx.stroke();

  // Right page: Bengali textbook lines ("হৃৎপিণ্ড ও নাড়ি")
  ctx.fillStyle = '#1c4230';
  ctx.font = 'bold 20px "Noto Sans Bengali", sans-serif';
  ctx.fillText('জীববিজ্ঞান · হৃৎপিণ্ড', 284, 54);
  ctx.fillStyle = 'rgba(40,40,40,0.65)';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(284, 84 + i * 24, 180 - (i % 3) * 26, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { cloned: true };
  return tex;
}

/**
 * Rustic study table & low bench for Scene 3.3/3.4, with open science textbook and
 * optional scholarship application form (TANIA_SCHOLAR).
 */
export function buildReadingCornerTable(tex: ProceduralTextureBank): {
  group: THREE.Group;
  scholarSheet: THREE.Mesh;
} {
  const g = new THREE.Group();
  g.name = 'library_reading_table';

  const woodMat = createSurfaceMaterial(tex.wood, { repeat: [2, 1], color: 0x8e6945, roughness: 0.85 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x543c27, roughness: 0.9 });

  // Low study table (height 0.56m so hurricane lantern + open science book sit prominently)
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.055, 0.78), woodMat);
  top.position.y = 0.56;
  top.receiveShadow = true;
  g.add(top);

  for (const [lx, lz] of [
    [-0.58, -0.31],
    [0.58, -0.31],
    [-0.58, 0.31],
    [0.58, 0.31],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.06), darkWood);
    leg.position.set(lx, 0.28, lz);
    g.add(leg);
  }

  // Open illustrated science book
  const bookGroup = new THREE.Group();
  bookGroup.position.set(-0.18, 0.596, 0.08);
  bookGroup.rotation.y = 0.16;
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.018, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x1b5c3e, roughness: 0.85 })
  );
  const pages = new THREE.Mesh(
    new THREE.PlaneGeometry(0.39, 0.25),
    new THREE.MeshStandardMaterial({ map: createOpenScienceBookTexture(), roughness: 0.86 })
  );
  pages.rotation.x = -Math.PI / 2;
  pages.position.y = 0.011;
  bookGroup.add(cover, pages);
  g.add(bookGroup);

  // Scholarship form sheet (revealed on TANIA_SCHOLAR)
  const formCanvas = document.createElement('canvas');
  formCanvas.width = 256;
  formCanvas.height = 320;
  const fctx = formCanvas.getContext('2d')!;
  fctx.fillStyle = '#fcfaf2';
  fctx.fillRect(0, 0, 256, 320);
  fctx.fillStyle = '#0e6136';
  fctx.fillRect(0, 0, 256, 46);
  fctx.fillStyle = '#ffffff';
  fctx.font = 'bold 20px "Noto Sans Bengali", sans-serif';
  fctx.fillText('শিক্ষা বৃত্তি ফর্ম', 46, 30);
  fctx.fillStyle = '#555';
  for (let i = 0; i < 6; i++) fctx.fillRect(24, 72 + i * 34, 190, 6);
  const formTex = new THREE.CanvasTexture(formCanvas);
  formTex.colorSpace = THREE.SRGBColorSpace;
  formTex.userData = { cloned: true };

  const scholarSheet = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.008, 0.31),
    new THREE.MeshStandardMaterial({ map: formTex, roughness: 0.88 })
  );
  scholarSheet.position.set(0.36, 0.594, 0.12);
  scholarSheet.rotation.y = -0.18;
  scholarSheet.visible = false;
  g.add(scholarSheet);

  return { group: g, scholarSheet };
}

/**
 * Low stool & magazine stack for Sohel's 3.1b trust-repair & 3.6 corner beat.
 */
export function buildMagazineSortPile(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'sohel_magazine_corner';

  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.24, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x7a5b3b, roughness: 0.9 })
  );
  crate.position.y = 0.12;
  g.add(crate);

  const magColors = [0xc94f3a, 0x2a6999, 0x24734d, 0xd8a33a, 0xe8dfd0];
  for (let i = 0; i < 7; i++) {
    const mag = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.018, 0.31),
      new THREE.MeshStandardMaterial({ color: magColors[i % magColors.length], roughness: 0.72 })
    );
    mag.position.set((i % 2) * 0.03 - 0.01, 0.25 + i * 0.02, (i % 3 - 1) * 0.02);
    mag.rotation.y = (i - 3) * 0.09;
    g.add(mag);
  }
  return g;
}

/**
 * Crimson inauguration ceremony ribbon stretched across the doorway with central rosette bow.
 */
export function buildInaugurationRibbon(span = 1.48): THREE.Group {
  const g = new THREE.Group();
  g.name = 'inauguration_ribbon';

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xc81e24,
    roughness: 0.38,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  // Gentle catenary ribbon band
  const bandGeo = new THREE.PlaneGeometry(span, 0.072, 12, 1);
  const pos = bandGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const t = px / (span * 0.5);
    pos.setY(i, pos.getY(i) - (1 - t * t) * 0.08);
  }
  bandGeo.computeVertexNormals();

  const ribbon = new THREE.Mesh(bandGeo, ribbonMat);
  ribbon.position.y = 1.24;
  g.add(ribbon);

  // Rosette center knot
  const rosette = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.024, 8, 14), ribbonMat);
  rosette.position.set(0, 1.16, 0.02);
  g.add(rosette);

  return g;
}

/**
 * Realistic Bangladeshi curved steel harvesting sickle (kaste) with dark wood grip.
 */
export function buildHarvestSickle(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'harvest_sickle';

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b321e, roughness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xbac3c9, metalness: 0.84, roughness: 0.28 });

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.021, 0.16, 8), woodMat);
  handle.position.y = 0.08;
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.022, 8), steelMat);
  ferrule.position.y = 0.165;

  // Crescent blade
  const blade = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.012, 6, 18, Math.PI * 1.15),
    steelMat
  );
  blade.scale.set(1.0, 1.2, 0.35);
  blade.position.set(0.075, 0.26, 0);
  blade.rotation.z = 1.1;

  g.add(handle, ferrule, blade);
  return g;
}

/**
 * Northern Bangladeshi golden mature Aman/Boro rice field with:
 * - Raised earthen mud bunds (aal) dividing paddy plots
 * - Shallow irrigation water strip along the west edge
 * - InstancedMesh dense swaying golden rice stalks + drooping grain panicles (2 draw calls total!)
 */
export function buildDetailedRiceField(
  tex: ProceduralTextureBank,
  tier: QualityTier
): {
  group: THREE.Group;
  update: (time: number) => void;
} {
  const g = new THREE.Group();
  g.name = 'detailed_rice_field';

  // Muddy raised field bunds (aal) separating rectangular paddy plots
  const bundMat = createSurfaceMaterial(tex.mud, {
    repeat: [6, 1],
    color: 0x8e7752,
    roughness: 0.92,
  });

  const addBund = (x: number, z: number, len: number, rotY = 0) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, len), bundMat);
    b.position.set(x, 0.02, z);
    b.rotation.y = rotY;
    b.receiveShadow = true;
    g.add(b);
  };
  addBund(6.8, -4.0, 32, 0);
  addBund(16.2, -4.0, 32, 0);
  addBund(25.8, -4.0, 32, 0);
  addBund(16.5, 4.4, 24, Math.PI / 2);
  addBund(16.5, -5.8, 24, Math.PI / 2);

  // Shallow irrigation water channel along west paddy edge
  const waterStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 30),
    new THREE.MeshStandardMaterial({
      color: 0x4b6a64,
      roughness: 0.14,
      metalness: 0.22,
    })
  );
  waterStrip.rotation.x = -Math.PI / 2;
  waterStrip.position.set(5.9, -0.04, -4.0);
  g.add(waterStrip);

  // Dense swaying InstancedMesh golden rice stalks + panicles
  const stalkCount = tier === 'low' ? 950 : tier === 'medium' ? 1650 : 2300;
  const stalkGeo = new THREE.CylinderGeometry(0.021, 0.04, 0.9, 4);
  stalkGeo.translate(0, 0.45, 0);
  const stalkMat = new THREE.MeshStandardMaterial({ roughness: 0.82 });
  applyFresnelAndSSS(stalkMat, {
    fresnelEnabled: false,
    sssStrength: 0.38,
    sssColor: 0xf4cf64,
    tag: 'rice_stalk',
  });

  const panicleGeo = new THREE.ConeGeometry(0.068, 0.34, 5);
  panicleGeo.rotateX(0.46);
  panicleGeo.translate(0, 0.88, 0.05);
  const panicleMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });

  const stalks = new THREE.InstancedMesh(stalkGeo, stalkMat, stalkCount);
  const panicles = new THREE.InstancedMesh(panicleGeo, panicleMat, stalkCount);

  const paddyCols = [0xc9a844, 0xd8b851, 0xb89639, 0x9aa342, 0xe1c158];
  const grainCols = [0xe8c456, 0xf2d166, 0xdcb444, 0xebd075];
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  // Save base x/z/scale/yaw for gentle breeze sway without garbage allocation
  const baseData: Array<{ x: number; z: number; rotY: number; sc: number; phase: number }> = [];
  for (let i = 0; i < stalkCount; i++) {
    // Concentrate densely in visible paddy field view (x = 7.1..25.5, z = -10.5..8.5)
    const px = 7.1 + hash1(i * 19 + 1) * 18.4;
    const pz = -10.5 + hash1(i * 23 + 3) * 19.0;
    // Push gently off the main central walking bunds (x≈16.2, z≈4.4, z≈-5.8)
    const sx = Math.abs(px - 16.2) < 0.65 ? px + 0.8 : Math.abs(px - 25.8) < 0.65 ? px - 0.8 : px;
    const sz = Math.abs(pz - 4.4) < 0.65 ? pz - 0.8 : Math.abs(pz + 5.8) < 0.65 ? pz - 0.8 : pz;

    const sc = 0.8 + hash1(i * 29 + 7) * 0.42;
    const rotY = hash1(i * 37 + 11) * Math.PI * 2;
    const phase = sx * 0.35 + sz * 0.25;
    baseData.push({ x: sx, z: sz, rotY, sc, phase });

    dummy.position.set(sx, -0.06, sz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(sc * 1.15, sc, sc * 1.15);
    dummy.updateMatrix();
    stalks.setMatrixAt(i, dummy.matrix);
    panicles.setMatrixAt(i, dummy.matrix);

    cTmp.setHex(paddyCols[i % paddyCols.length]);
    stalks.setColorAt(i, cTmp);
    cTmp.setHex(grainCols[i % grainCols.length]);
    panicles.setColorAt(i, cTmp);
  }
  stalks.instanceMatrix.needsUpdate = true;
  panicles.instanceMatrix.needsUpdate = true;
  if (stalks.instanceColor) stalks.instanceColor.needsUpdate = true;
  if (panicles.instanceColor) panicles.instanceColor.needsUpdate = true;
  g.add(stalks, panicles);

  const update = (time: number) => {
    // Gentle regional wind tilt across stalks group (fast zero-allocation wave)
    stalks.rotation.z = Math.sin(time * 1.15) * 0.012;
    panicles.rotation.z = Math.sin(time * 1.15 - 0.3) * 0.016;
  };

  return { group: g, update };
}

/**
 * Respectful articulated/instanced modest rural Bangladeshi children (ages 7-11)
 * for Scene 3.1 peeking near doorway, 3.2 reading circle, and 3.6 clean-dressed row.
 * Zero volunteer red vests (children wear clean simple frocks/shirts/trousers).
 */
export function buildVillageChildrenSet(
  contactShadowTex: THREE.CanvasTexture,
  tier: QualityTier
): {
  peekingGroup: THREE.Group;
  readingCircleGroup: THREE.Group;
  ceremonyRowGroup: THREE.Group;
} {
  const buildMiniChild = (shirtCol: number, bottomCol: number, skinCol: number, seated = false, hScale = 1.0) => {
    const cg = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: skinCol, roughness: 0.68 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtCol, roughness: 0.88 });
    const botMat = new THREE.MeshStandardMaterial({ color: bottomCol, roughness: 0.9 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1d1916, roughness: 0.9 });

    if (seated) {
      const lap = new THREE.Mesh(new THREE.CapsuleGeometry(0.11 * hScale, 0.16 * hScale, 4, 7), botMat);
      lap.rotation.x = Math.PI / 2;
      lap.position.set(0, 0.07 * hScale, 0.1 * hScale);
      cg.add(lap);

      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.115 * hScale, 0.24 * hScale, 4, 7), shirtMat);
      torso.position.y = 0.28 * hScale;
      cg.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.095 * hScale, 9, 8), skinMat);
      head.position.y = 0.52 * hScale;
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.1 * hScale, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
        hairMat
      );
      hair.position.y = 0.53 * hScale;
      cg.add(head, hair);
    } else {
      for (const sx of [-0.06, 0.06]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036 * hScale, 0.03 * hScale, 0.44 * hScale, 6), botMat);
        leg.position.set(sx * hScale, 0.22 * hScale, 0);
        cg.add(leg);
      }
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.115 * hScale, 0.28 * hScale, 4, 7), shirtMat);
      torso.position.y = 0.58 * hScale;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.096 * hScale, 9, 8), skinMat);
      head.position.y = 0.86 * hScale;
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.102 * hScale, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat
      );
      hair.position.y = 0.87 * hScale;
      cg.add(torso, head, hair);
    }

    const shad = new THREE.Mesh(
      new THREE.CircleGeometry(0.28 * hScale, 10),
      new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, opacity: 0.42, depthWrite: false })
    );
    shad.rotation.x = -Math.PI / 2;
    shad.position.y = 0.012;
    shad.name = 'contact_shadow';
    cg.add(shad);
    return cg;
  };

  // 1. Peeking children tucked beside doorway corner posts (Scene 3.1)
  const peekingGroup = new THREE.Group();
  peekingGroup.name = 'ch3_peeking_children';
  [
    { pos: [-1.7, 0.28, 2.38] as [number, number, number], rotY: 0.45, shirt: 0x5c89b5, bot: 0x2c3846, skin: 0xa4714f, sc: 1.02 },
    { pos: [1.7, 0.28, 2.32] as [number, number, number], rotY: -0.4, shirt: 0xc26e5e, bot: 0x453b4a, skin: 0x9b6b49, sc: 0.96 },
  ].forEach((c) => {
    const child = buildMiniChild(c.shirt, c.bot, c.skin, false, c.sc);
    child.position.set(...c.pos);
    child.rotation.y = c.rotY;
    peekingGroup.add(child);
  });

  // 2. Seated reading circle on woven mat (task_circle, 3.2/3.6)
  const readingCircleGroup = new THREE.Group();
  readingCircleGroup.name = 'ch3_reading_circle_children';
  const countCircle = tier === 'low' ? 4 : 5;
  const circleSpecs = [
    { x: -1.1, z: 0.45, rotY: 0.4, shirt: 0x3b7662, bot: 0x2d3740, skin: 0x9f6d4c },
    { x: -0.48, z: 0.68, rotY: 0.15, shirt: 0xc26b5c, bot: 0x3f3a47, skin: 0xad7b58 },
    { x: 0.18, z: 0.65, rotY: -0.15, shirt: 0x4a76a6, bot: 0x29333e, skin: 0x976747 },
    { x: 0.85, z: 0.42, rotY: -0.42, shirt: 0xd1a449, bot: 0x3a322d, skin: 0xa77452 },
    { x: 0.1, z: 0.1, rotY: 0.02, shirt: 0x735b8a, bot: 0x323b45, skin: 0xa26f4e },
  ];
  for (let i = 0; i < countCircle; i++) {
    const c = circleSpecs[i];
    const kid = buildMiniChild(c.shirt, c.bot, c.skin, true, 0.96 + (i % 2) * 0.06);
    kid.position.set(c.x, 0, c.z);
    kid.rotation.y = c.rotY;
    readingCircleGroup.add(kid);
  }

  // 3. Clean-dressed row of village schoolchildren for Opening Day (Scene 3.6)
  const ceremonyRowGroup = new THREE.Group();
  ceremonyRowGroup.name = 'ch3_ceremony_children_row';
  const cleanClothes = [
    [0xf2efe6, 0x25486e],
    [0xdfe8f0, 0x294435],
    [0xf2efe6, 0x563948],
    [0xe5ecd9, 0x2c3c4c],
    [0xf2efe6, 0x2b4d6e],
    [0xebd9d9, 0x39404b],
  ];
  cleanClothes.forEach(([shirt, bot], i) => {
    const kid = buildMiniChild(shirt, bot, i % 2 === 0 ? 0xa3704f : 0x966545, false, 0.95 + (i % 3) * 0.07);
    kid.position.set(-2.2 + i * 0.82, 0, 0);
    kid.rotation.y = -0.15 + (i - 2.5) * 0.04;
    ceremonyRowGroup.add(kid);
  });

  return { peekingGroup, readingCircleGroup, ceremonyRowGroup };
}

/**
 * Split-bamboo woven courtyard fence bordering the library compound & village path.
 */
export function buildBambooCourtyardFence(length = 6.5): THREE.Group {
  const g = new THREE.Group();
  g.name = 'bamboo_courtyard_fence';

  const postMat = new THREE.MeshStandardMaterial({ color: 0x674e2d, roughness: 0.86 });
  const slatMat = new THREE.MeshStandardMaterial({ color: 0x9b7e50, roughness: 0.9 });

  const posts = Math.max(2, Math.round(length / 1.6) + 1);
  for (let i = 0; i < posts; i++) {
    const px = -length / 2 + (i / (posts - 1)) * length;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.98, 6), postMat);
    post.position.set(px, 0.49, 0);
    g.add(post);
  }
  for (const ry of [0.28, 0.56, 0.82]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, length, 6), slatMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, ry, 0);
    g.add(rail);
  }
  return g;
}

/**
 * Subtle warm morning sunlight dust motes floating near the open library doorway.
 */
export function buildSunlightDustMotes(count = 28): {
  points: THREE.Points;
  update: (time: number) => void;
} {
  const pos = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 4.4;
    pos[i * 3 + 1] = 0.5 + Math.random() * 2.2;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 3.6;
    seeds[i] = Math.random() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffe4a8,
    size: 0.06,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'sunlight_dust_motes';

  const update = (time: number) => {
    const attr = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const y = attr.getY(i) + Math.sin(time * 0.6 + s) * 0.0012;
      attr.setY(i, y > 2.8 ? 0.5 : y);
      attr.setX(i, attr.getX(i) + Math.cos(time * 0.4 + s) * 0.001);
    }
    attr.needsUpdate = true;
  };
  return { points, update };
}
