import * as THREE from 'three';
import type { QualityTier } from '../../game/types';
import type { ProceduralTextureBank } from '../textures';
import { spawnPresetCharacter } from '../characters';
import {
  buildBambooTinHouse,
  buildFireflies,
  buildHurricaneLantern,
  buildMarigoldGarland,
  buildVillageTree,
  createSurfaceMaterial,
} from '../sceneProps';
import type { BuiltChapterScene } from './chapter1Scene';

export function buildChapter4Scene(
  tex: ProceduralTextureBank,
  tier: QualityTier,
  isSoftwareGl: boolean
): BuiltChapterScene {
  const root = new THREE.Group();
  root.name = 'chapter4_scene';
  const castShadow = tier !== 'low' && !isSoftwareGl;
  const fresnel = true;

  // Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 110),
    createSurfaceMaterial(tex.mud, { repeat: [14, 14], roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // 4.1 Rina's mud courtyard house
  const rinaHouse = buildBambooTinHouse(tex, {
    width: 4.4,
    depth: 3.2,
    height: 2.2,
    tinColor: 0xc2b8a8,
    castShadow,
    fresnel,
  });
  rinaHouse.position.set(-10, 0, -4);
  root.add(rinaHouse);

  // Courtyard mat + kerosene lantern
  const rinaMat = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.04, 2.8),
    new THREE.MeshStandardMaterial({ color: 0xa6895a, roughness: 0.95 })
  );
  rinaMat.position.set(-10, 0.02, -0.5);
  rinaMat.receiveShadow = true;
  root.add(rinaMat);

  const verandahLantern = buildHurricaneLantern(tex, true);
  verandahLantern.position.set(-8.6, 0.04, -1.6);
  root.add(verandahLantern);

  // 4.2 School corridor
  const school = buildBambooTinHouse(tex, {
    width: 7.0,
    depth: 3.6,
    height: 2.7,
    tinColor: 0xd0dad4,
    castShadow,
    fresnel,
  });
  school.position.set(1.5, 0, -9.5);
  root.add(school);

  // 4.4 Example family neat house (Parveen)
  const exampleHouse = buildBambooTinHouse(tex, {
    width: 4.8,
    depth: 3.6,
    height: 2.5,
    tinColor: 0xd9e8df,
    castShadow,
    fresnel,
  });
  exampleHouse.position.set(11.5, 0, -2.5);
  exampleHouse.rotation.y = -0.35;
  root.add(exampleHouse);

  // 4.6 Marigold-decorated dowry-free adult wedding field
  const weddingGroup = new THREE.Group();
  weddingGroup.position.set(0, 0, 8.5);
  const archPostMat = new THREE.MeshStandardMaterial({ color: 0x6e5430, roughness: 0.8 });
  const posts: Array<[number, number]> = [
    [-3.4, -2.0],
    [3.4, -2.0],
    [-3.4, 2.0],
    [3.4, 2.0],
  ];
  posts.forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 3.0, 7), archPostMat);
    p.position.set(px, 1.5, pz);
    weddingGroup.add(p);
  });

  // Marigold canopy garlands (SSS Technique 06)
  for (let i = 0; i < 3; i++) {
    const gar = buildMarigoldGarland(6.8, 0.48, 18, true);
    gar.position.set(0, 2.9, -2.0 + i * 2.0);
    weddingGroup.add(gar);
  }
  const stageMat = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.08, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x185c3a, roughness: 0.9 })
  );
  stageMat.position.y = 0.04;
  stageMat.receiveShadow = true;
  weddingGroup.add(stageMat);
  root.add(weddingGroup);

  // Trees
  [
    [-16, 0, -8],
    [-16, 0, 6],
    [16, 0, -10],
    [17, 0, 6],
    [-8, 0, 14],
    [8, 0, 14],
  ].forEach(([x, y, z], i) => {
    const t = buildVillageTree(0.95 + (i % 2) * 0.2, fresnel, true, castShadow);
    t.position.set(x, y, z);
    root.add(t);
  });

  const fireflies = buildFireflies(tier === 'low' ? 12 : 24, [24, 2.8, 22]);
  root.add(fireflies.points);

  // Characters
  const rina = spawnPresetCharacter('rina', [-10.4, 0, -0.4], 0.35, tex.contactShadow, fresnel, castShadow);
  const anwar = spawnPresetCharacter('anwar', [-8.4, 0, -0.6], -0.4, tex.contactShadow, fresnel, castShadow);
  const salma = spawnPresetCharacter('salma', [0.6, 0, -6.2], 0.2, tex.contactShadow, fresnel, castShadow);
  const headmaster = spawnPresetCharacter('headmaster', [2.6, 0, -6.2], -0.35, tex.contactShadow, fresnel, castShadow);
  const parveen = spawnPresetCharacter('parveen', [10.4, 0, 0.4], -0.5, tex.contactShadow, fresnel, castShadow);
  const parveenFather = spawnPresetCharacter('parveen_father', [12.0, 0, 0.8], -0.9, tex.contactShadow, fresnel, castShadow);
  // Adult couple for dowry-free wedding (separate from Rina's case)
  const groom = spawnPresetCharacter('groom', [-0.7, 0.08, 8.2], 0, tex.contactShadow, fresnel, castShadow);
  const bride = spawnPresetCharacter('bride', [0.7, 0.08, 8.2], 0, tex.contactShadow, fresnel, castShadow);
  const groomFather = spawnPresetCharacter('groom_father', [-2.2, 0.08, 8.6], 0.4, tex.contactShadow, fresnel, castShadow);
  const mahfuz = spawnPresetCharacter('mahfuz', [2.2, 0.08, 8.6], -0.4, tex.contactShadow, fresnel, castShadow);

  const actors = [rina, anwar, salma, headmaster, parveen, parveenFather, groom, bride, groomFather, mahfuz];
  actors.forEach((a) => root.add(a.group));

  return {
    root,
    actors,
    shots: {
      rina_courtyard: { pos: [-7.2, 1.85, 3.8], look: [-10.0, 1.2, -0.8], preset: 'morning_camp' },
      school_corridor: { pos: [1.5, 2.1, -1.8], look: [1.5, 1.25, -6.2], preset: 'marigold_midday' },
      father_verandah: { pos: [-6.4, 1.7, 2.8], look: [-8.6, 1.2, -0.8], preset: 'twilight_courtyard' },
      example_family: { pos: [7.6, 1.9, 4.0], look: [11.2, 1.25, -0.2], preset: 'golden_afternoon' },
      crisis_phone: { pos: [-7.8, 1.65, 2.2], look: [-10.2, 1.15, -0.6], preset: 'rain_night' },
      wedding_field: { pos: [0, 2.8, 16.5], look: [0, 1.4, 8.2], preset: 'marigold_midday' },
    },
    waypoints: [
      { id: 'wp_rina', label: 'রিনার উঠান', position: [-6.8, 1.9, 3.6], lookAt: [-10.0, 1.2, -0.8], note: 'রিনা ও আনোয়ার' },
      { id: 'wp_school', label: 'স্কুলের বারান্দা', position: [1.5, 2.1, -1.8], lookAt: [1.5, 1.25, -6.2], note: 'সালমা ম্যাডাম ও প্রধান শিক্ষক' },
      { id: 'wp_wedding', label: 'গাঁদাফুলের মাঠ', position: [0, 2.6, 15.8], lookAt: [0, 1.4, 8.2], note: 'যৌতুকবিহীন বিবাহ' },
    ],
    update: (time) => {
      fireflies.update(time);
    },
    dispose: () => {},
  };
}
