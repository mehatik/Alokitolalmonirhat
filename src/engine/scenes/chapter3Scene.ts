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

export function buildChapter3Scene(
  tex: ProceduralTextureBank,
  tier: QualityTier,
  isSoftwareGl: boolean
): BuiltChapterScene {
  const root = new THREE.Group();
  root.name = 'chapter3_scene';
  const castShadow = tier !== 'low' && !isSoftwareGl;
  const fresnel = true;

  // Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 110),
    createSurfaceMaterial(tex.grass, { repeat: [14, 14], color: 0xaab589, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // Golden rice field patches (east & north-east) with InstancedMesh stalks
  const riceBase = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshStandardMaterial({ color: 0xc2a142, roughness: 0.94 })
  );
  riceBase.rotation.x = -Math.PI / 2;
  riceBase.position.set(16, 0.02, -6);
  root.add(riceBase);

  const stalkGeo = new THREE.ConeGeometry(0.08, 0.95, 5);
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0xdcb44a, roughness: 0.85 });
  const stalkCount = tier === 'low' ? 100 : 240;
  const stalks = new THREE.InstancedMesh(stalkGeo, stalkMat, stalkCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < stalkCount; i++) {
    const sx = 2 + Math.random() * 26;
    const sz = -20 + Math.random() * 26;
    dummy.position.set(sx, 0.45, sz);
    dummy.rotation.set(0, Math.random() * Math.PI, (Math.random() - 0.5) * 0.16);
    const sc = 0.78 + Math.random() * 0.42;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    stalks.setMatrixAt(i, dummy.matrix);
  }
  stalks.computeBoundingSphere();
  root.add(stalks);

  // Bamboo-and-tin village library (focal landmark)
  const libGroup = new THREE.Group();
  libGroup.position.set(-4, 0, -2);
  const library = buildBambooTinHouse(tex, {
    width: 6.4,
    depth: 4.8,
    height: 2.8,
    tinColor: 0xbfd4c8,
    castShadow,
    fresnel,
  });
  libGroup.add(library);

  // Outdoor reading verandah platform + wooden bookshelves
  const porch = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.18, 2.4),
    createSurfaceMaterial(tex.wood, { repeat: [3, 1], roughness: 0.8 })
  );
  porch.position.set(0, 0.09, 3.6);
  porch.receiveShadow = true;
  libGroup.add(porch);

  const shelfMat = createSurfaceMaterial(tex.wood, { repeat: [2, 2], roughness: 0.75 });
  const bookColors = [0x1c6e46, 0xd46a3e, 0x3b6c9e, 0xe8b43c, 0x8f4352];
  for (let s = 0; s < 2; s++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.9, 0.36), shelfMat);
    shelf.position.set(-1.9 + s * 3.8, 1.13, 2.68);
    shelf.castShadow = castShadow;
    libGroup.add(shelf);
    // Colorful book rows
    for (let row = 0; row < 3; row++) {
      for (let b = 0; b < 5; b++) {
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.34, 0.24),
          new THREE.MeshStandardMaterial({ color: bookColors[(row + b + s) % bookColors.length], roughness: 0.7 })
        );
        book.position.set(-1.9 + s * 3.8 - 0.55 + b * 0.26, 0.65 + row * 0.52, 2.75);
        libGroup.add(book);
      }
    }
  }

  // Marigold garland across library doorway
  const garland = buildMarigoldGarland(4.8, 0.35, 16, true);
  garland.position.set(0, 2.65, 2.62);
  libGroup.add(garland);

  // Warm hurricane lantern (Technique 06 + 11)
  const lantern = buildHurricaneLantern(tex, true);
  lantern.position.set(0.2, 0.18, 3.7);
  libGroup.add(lantern);
  root.add(libGroup);

  // Surrounding trees
  [
    [-16, 0, -8],
    [-14, 0, 8],
    [-4, 0, -14],
    [4, 0, -15],
    [-18, 0, 0],
  ].forEach(([x, y, z], i) => {
    const tree = buildVillageTree(0.95 + (i % 3) * 0.2, fresnel, true, castShadow);
    tree.position.set(x, y, z);
    root.add(tree);
  });

  const fireflies = buildFireflies(tier === 'low' ? 14 : 30, [26, 3.0, 20]);
  fireflies.points.position.set(-2, 0, 2);
  root.add(fireflies.points);

  // Characters
  const mahfuz = spawnPresetCharacter('mahfuz', [-6.4, 0, 3.4], 0.5, tex.contactShadow, fresnel, castShadow);
  const minhaj = spawnPresetCharacter('minhaj', [-3.4, 0, 3.2], -0.2, tex.contactShadow, fresnel, castShadow);
  const tania = spawnPresetCharacter('tania', [-1.8, 0, 3.6], -0.7, tex.contactShadow, fresnel, castShadow);
  const taniaMother = spawnPresetCharacter('tania_mother', [-5.0, 0, 4.4], 0.7, tex.contactShadow, fresnel, castShadow);
  const taniaFather = spawnPresetCharacter('tania_father', [8.5, 0, -1.2], -1.1, tex.contactShadow, fresnel, castShadow);
  const habib = spawnPresetCharacter('habib', [-0.6, 0, 5.4], -2.6, tex.contactShadow, fresnel, castShadow);

  const actors = [mahfuz, minhaj, tania, taniaMother, taniaFather, habib];
  actors.forEach((a) => root.add(a.group));

  return {
    root,
    actors,
    shots: {
      library_empty: { pos: [-1.5, 2.8, 10.6], look: [-4.2, 1.4, 2.0], preset: 'morning_camp' },
      library_shelves: { pos: [-3.8, 2.2, 8.6], look: [-4.0, 1.4, 1.2], preset: 'morning_camp' },
      library_tania: { pos: [-1.2, 1.7, 6.8], look: [-2.4, 1.15, 3.4], preset: 'golden_afternoon' },
      library_lantern: { pos: [-2.2, 1.6, 7.6], look: [-3.8, 0.9, 1.8], preset: 'warm_library' },
      rice_field: { pos: [4.2, 2.4, 5.4], look: [10.5, 1.1, -2.5], preset: 'golden_afternoon' },
      library_opening: { pos: [-0.8, 2.5, 10.8], look: [-3.8, 1.5, 1.8], preset: 'marigold_midday' },
    },
    waypoints: [
      { id: 'wp_lib', label: 'গ্রাম্য লাইব্রেরি', position: [-1.5, 2.4, 9.6], lookAt: [-4.0, 1.4, 2.0], note: 'মিনহাজ ও বইয়ের তাক' },
      { id: 'wp_lantern', label: 'পাঠচক্রের লণ্ঠন', position: [-2.6, 1.7, 7.4], lookAt: [-3.8, 0.9, 1.8], note: 'তানিয়ার পড়ার কোণ' },
      { id: 'wp_rice', label: 'ধানের মাঠ', position: [4.5, 2.3, 5.6], lookAt: [10.5, 1.1, -2.5], note: 'সোনালি ফসল ও তানিয়ার বাবা' },
    ],
    update: (time) => {
      fireflies.update(time);
      stalks.rotation.z = Math.sin(time * 0.8) * 0.004;
    },
    dispose: () => {},
  };
}
