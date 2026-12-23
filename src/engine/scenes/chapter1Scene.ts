import * as THREE from 'three';
import type { CameraShotId, QualityTier, WaypointDef } from '../../game/types';
import type { ProceduralTextureBank } from '../textures';
import { spawnPresetCharacter, type CharacterActor } from '../characters';
import { createGodRayPlanes } from '../shaders';
import {
  buildBambooTinHouse,
  buildFerryBoat,
  buildFireflies,
  buildHurricaneLantern,
  buildRainSystem,
  buildTeestaRiver,
  buildVillageTree,
  createSurfaceMaterial,
} from '../sceneProps';

export interface BuiltChapterScene {
  root: THREE.Group;
  actors: CharacterActor[];
  shots: Partial<Record<CameraShotId, { pos: [number, number, number]; look: [number, number, number]; preset: string }>>;
  waypoints: WaypointDef[];
  update: (time: number, dt: number, frameIdx: number, opts: {
    tier: QualityTier;
    reflectionOn: boolean;
    causticsOn: boolean;
    fogOn: boolean;
    rainOn: boolean;
  }) => void;
  dispose: () => void;
}

export function buildChapter1Scene(
  tex: ProceduralTextureBank,
  tier: QualityTier,
  isSoftwareGl: boolean
): BuiltChapterScene {
  const root = new THREE.Group();
  root.name = 'chapter1_scene';
  const castShadow = tier !== 'low' && !isSoftwareGl;
  const fresnel = true;

  // Extended terrain base (natural outdoor perimeter)
  const bankMat = createSurfaceMaterial(tex.mud, { repeat: [10, 6], roughness: 0.9 });
  const bank = new THREE.Mesh(new THREE.BoxGeometry(80, 1.4, 24), bankMat);
  bank.position.set(0, -0.7, 10);
  bank.receiveShadow = true;
  root.add(bank);

  // Wet mud edge sloping into the Teesta (glossy Technique 03 roughness map)
  const wetMat = createSurfaceMaterial(tex.wetMud, { repeat: [12, 2], roughness: 0.34, metalness: 0.05 });
  const slope = new THREE.Mesh(new THREE.BoxGeometry(80, 0.9, 5), wetMat);
  slope.position.set(0, -0.45, -1.5);
  slope.rotation.x = 0.28;
  slope.receiveShadow = true;
  root.add(slope);

  // Teesta River (Planar reflection + Voronoi caustics)
  const river = buildTeestaRiver(tex, 110, 56, tier, isSoftwareGl, -0.35);
  river.group.position.set(0, 0, -24);
  root.add(river.group);

  // Distant sandbars (char) across the river with soft treeline silhouettes
  const sandMat = createSurfaceMaterial(tex.sand, { repeat: [8, 4], roughness: 0.94 });
  const sandbar1 = new THREE.Mesh(new THREE.CylinderGeometry(16, 20, 0.85, 16), sandMat);
  sandbar1.position.set(-14, -0.35, -28);
  sandbar1.scale.set(1.5, 1, 0.55);
  const sandbar2 = sandbar1.clone();
  sandbar2.position.set(18, -0.38, -32);
  root.add(sandbar1, sandbar2);

  // Distant opposite-bank treeline grounded on sandbars across the Teesta horizon
  const farTreeMat = new THREE.MeshStandardMaterial({ color: 0x3b5842, roughness: 0.95 });
  const farTrunkMat = new THREE.MeshStandardMaterial({ color: 0x4d3a27, roughness: 0.95 });
  const farTreeGeo = new THREE.IcosahedronGeometry(1.5, 0);
  const farTrunkGeo = new THREE.CylinderGeometry(0.18, 0.24, 1.1, 6);
  const farTreeCoords: Array<[number, number, number, number]> = [
    [-25, 0.0, -30, 1.25],
    [-21, 0.0, -29.5, 1.05],
    [-17, 0.0, -28.8, 1.35],
    [-12, 0.0, -29.2, 0.9],
    [11, 0.0, -32.2, 1.15],
    [16, 0.0, -32.8, 1.4],
    [21, 0.0, -32.2, 1.1],
    [26, 0.0, -31.8, 1.3],
  ];
  farTreeCoords.forEach(([x, y, z, s]) => {
    const trunk = new THREE.Mesh(farTrunkGeo, farTrunkMat);
    trunk.position.set(x, y + 0.45 * s, z);
    trunk.scale.setScalar(s);
    const t = new THREE.Mesh(farTreeGeo, farTreeMat);
    t.position.set(x, y + 1.15 * s, z);
    t.scale.set(1.25 * s, 0.78 * s, 0.95 * s);
    root.add(trunk, t);
  });

  // Riverbank kashful / reed grass clumps (InstancedMesh, kept clear of the pier walkway)
  const reedCount = tier === 'low' ? 28 : 54;
  const reedGeo = new THREE.ConeGeometry(0.06, 0.88, 4);
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x617a43, roughness: 0.92 });
  const reeds = new THREE.InstancedMesh(reedGeo, reedMat, reedCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < reedCount; i++) {
    const side = i < reedCount / 2 ? -1 : 1;
    const rx = side < 0 ? -6.2 - Math.random() * 10 : 2.2 + Math.random() * 12;
    const rz = -0.1 + Math.random() * 3.4;
    const rh = 0.55 + Math.random() * 0.65;
    dummy.position.set(rx, rh * 0.4, rz);
    dummy.rotation.set((Math.random() - 0.5) * 0.22, Math.random() * Math.PI, (Math.random() - 0.5) * 0.2);
    dummy.scale.set(1, rh, 1);
    dummy.updateMatrix();
    reeds.setMatrixAt(i, dummy.matrix);
  }
  reeds.instanceMatrix.needsUpdate = true;
  root.add(reeds);

  // Wooden ferry boat gently bobbing
  const ferry = buildFerryBoat(tex, castShadow);
  ferry.position.set(-6.5, -0.32, -6.8);
  ferry.rotation.y = 1.18;
  root.add(ferry);

  // Bamboo pier posts & walkway
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c462e, roughness: 0.85 });
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 1.85, 7), postMat);
    p.position.set(-4.6 + (i % 2) * 1.4, 0.08, -3.5 + Math.floor(i / 2) * 1.6);
    root.add(p);
  }
  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 5.2), createSurfaceMaterial(tex.wood, { repeat: [1, 3] }));
  plank.position.set(-3.9, 0.24, -1.8);
  plank.receiveShadow = true;
  root.add(plank);

  // Eroding bamboo-tin collapsing house (west edge)
  const collapsingHouse = buildBambooTinHouse(tex, {
    width: 3.8,
    depth: 3.0,
    height: 2.1,
    tinColor: 0xc29e88,
    tilted: true,
    castShadow,
    fresnel,
  });
  collapsingHouse.position.set(-12.5, -0.05, 4.2);
  root.add(collapsingHouse);

  // Modest intact courtyard home (east side)
  const home = buildBambooTinHouse(tex, {
    width: 4.8,
    depth: 3.6,
    height: 2.35,
    tinColor: 0xd0dbde,
    castShadow,
    fresnel,
  });
  home.position.set(11.5, 0, 9.8);
  home.rotation.y = -0.35;
  root.add(home);

  // Courtyard mat + hurricane lantern
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.04, 4.2),
    new THREE.MeshStandardMaterial({ color: 0xa6895b, roughness: 0.96 })
  );
  matMesh.position.set(7.2, 0.02, 7.6);
  matMesh.receiveShadow = true;
  root.add(matMesh);

  const lantern = buildHurricaneLantern(tex, true);
  lantern.position.set(7.2, 0.04, 7.6);
  root.add(lantern);

  // Background village trees along south/side perimeter
  const treePositions: Array<[number, number, number]> = [
    [-22, 0, 14],
    [-16, 0, 15],
    [-6, 0, 16],
    [3, 0, 15.5],
    [16, 0, 14],
    [22, 0, 13],
    [19, 0, 6],
  ];
  treePositions.forEach(([x, y, z], i) => {
    const tree = buildVillageTree(0.9 + (i % 3) * 0.22, fresnel, true, castShadow);
    tree.position.set(x, y, z);
    root.add(tree);
  });

  // Volumetric god-rays (Technique 10)
  const rays = createGodRayPlanes(
    tex.godRayTex,
    tier === 'high' ? 4 : 2,
    [4, 5.5, -4],
    0xffd594
  );
  root.add(rays);

  // Soft circular glowing fireflies & Rain
  const fireflies = buildFireflies(tier === 'low' ? 14 : 30, [28, 3.0, 20], tex.glowSprite);
  fireflies.points.position.set(4, 0, 6);
  root.add(fireflies.points);

  const rain = buildRainSystem(tier === 'low' ? 140 : 320);
  root.add(rain.lines);

  // Characters positioned cleanly alongside pier (Mahfuz faces player/camera warmly)
  const mahfuz = spawnPresetCharacter('mahfuz', [-0.6, 0, 2.3], 0.18, tex.contactShadow, fresnel, castShadow);
  const elder = spawnPresetCharacter('abdul_karim', [-9.4, 0, 2.6], 1.15, tex.contactShadow, fresnel, castShadow);
  const nurjahan = spawnPresetCharacter('nurjahan', [5.6, 0, 8.6], -0.4, tex.contactShadow, fresnel, castShadow);
  const rafiq = spawnPresetCharacter('rafiq', [8.6, 0, 8.8], -1.2, tex.contactShadow, fresnel, castShadow);
  const habib = spawnPresetCharacter('habib', [7.4, 0, 5.7], -3.0, tex.contactShadow, fresnel, castShadow);

  const actors = [mahfuz, elder, nurjahan, rafiq, habib];
  actors.forEach((a) => root.add(a.group));

  return {
    root,
    actors,
    shots: {
      ghat_wide: { pos: [3.2, 3.1, 10.6], look: [-3.4, 1.1, -2.2], preset: 'golden_afternoon' },
      ghat_mahfuz: { pos: [0.3, 1.78, 5.8], look: [-0.6, 1.28, 2.3], preset: 'golden_afternoon' },
      erosion_elder: { pos: [-6.4, 2.1, 6.8], look: [-9.8, 1.15, 2.8], preset: 'golden_afternoon' },
      courtyard_wide: { pos: [2.2, 3.2, 12.6], look: [7.4, 1.0, 7.6], preset: 'twilight_courtyard' },
      courtyard_nurjahan: { pos: [4.6, 1.8, 5.2], look: [5.6, 1.2, 8.6], preset: 'twilight_courtyard' },
      courtyard_rafiq: { pos: [5.4, 1.7, 6.2], look: [8.6, 1.15, 8.8], preset: 'twilight_courtyard' },
      courtyard_habib: { pos: [5.8, 1.85, 9.2], look: [7.4, 1.25, 5.7], preset: 'twilight_courtyard' },
      collapse_rain: { pos: [-7.2, 2.5, 9.8], look: [-12.2, 1.1, 4.2], preset: 'rain_night' },
      ghat_night: { pos: [2.2, 2.6, 8.6], look: [-5.5, 0.8, -5.5], preset: 'rain_night' },
    },
    waypoints: [
      { id: 'wp_ghat', label: 'ফেরিঘাট', position: [0.4, 1.9, 6.2], lookAt: [-4.5, 0.7, -4.0], note: 'তিস্তা ফেরি ও বালুচর' },
      { id: 'wp_elder', label: 'ভাঙনের পাড়', position: [-6.2, 2.1, 7.0], lookAt: [-10.5, 1.0, 3.2], note: 'আব্দুল করিম চাচা ও ভাঙা ঘর' },
      { id: 'wp_courtyard', label: 'উঠান বৈঠক', position: [2.6, 2.6, 11.4], lookAt: [7.2, 1.0, 7.6], note: 'হারিকেনের আলোয় বৈঠক' },
    ],
    update: (time, dt, frameIdx, opts) => {
      ferry.position.y = -0.32 + Math.sin(time * 1.1) * 0.06;
      ferry.rotation.z = Math.sin(time * 0.8) * 0.022;
      rays.visible = opts.fogOn && !opts.rainOn;
      rain.lines.visible = opts.rainOn;
      rain.update(dt);
      const fireflyMat = fireflies.points.material as THREE.PointsMaterial;
      fireflyMat.opacity = opts.rainOn ? 0.35 : 0.65;
      fireflies.update(time);
      river.update(time, frameIdx, opts.tier, opts.reflectionOn, opts.causticsOn);
    },
    dispose: () => {
      river.dispose();
    },
  };
}
