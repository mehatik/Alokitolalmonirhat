import * as THREE from 'three';
import type { QualityTier } from '../../game/types';
import type { ProceduralTextureBank } from '../textures';
import { spawnPresetCharacter } from '../characters';
import {
  buildBambooTinHouse,
  buildFireflies,
  buildGlowBulb,
  buildVillageTree,
  createSurfaceMaterial,
} from '../sceneProps';
import type { BuiltChapterScene } from './chapter1Scene';

export function buildChapter2Scene(
  tex: ProceduralTextureBank,
  tier: QualityTier,
  isSoftwareGl: boolean
): BuiltChapterScene {
  const root = new THREE.Group();
  root.name = 'chapter2_scene';
  const castShadow = tier !== 'low' && !isSoftwareGl;
  const fresnel = true;

  // Extended village ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 110),
    createSurfaceMaterial(tex.mud, { repeat: [14, 14], roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // Bazaar dirt road strip (offset y >= 0.02 to prevent Z-fighting)
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 42),
    createSurfaceMaterial(tex.sand, { repeat: [2, 10], color: 0xb8a07a, roughness: 0.94 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, 0);
  road.receiveShadow = true;
  root.add(road);

  // 2.1 Volunteer Camp schoolhouse (north)
  const campHall = buildBambooTinHouse(tex, {
    width: 7.4,
    depth: 4.4,
    height: 2.7,
    tinColor: 0xbfd0c7,
    castShadow,
    fresnel,
  });
  campHall.position.set(-10, 0, -6);
  campHall.rotation.y = 0.2;
  root.add(campHall);

  // Banner sign for camp (clean wood frame + forest green cloth)
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.72, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x145334, roughness: 0.85 })
  );
  banner.position.set(-9.5, 2.55, -3.55);
  banner.rotation.y = 0.2;
  root.add(banner);

  // 2.2 Bazaar Street: Jalil's shop
  const jalilShop = buildBambooTinHouse(tex, {
    width: 4.4,
    depth: 3.4,
    height: 2.4,
    tinColor: 0xc2b29b,
    castShadow,
    fresnel,
  });
  jalilShop.position.set(6.5, 0, -4);
  jalilShop.rotation.y = -Math.PI / 2;
  root.add(jalilShop);

  const shopBulb = buildGlowBulb(tex, 0xffd584, 0.1, 1.15, true, 2.6, 10);
  shopBulb.position.set(4.5, 2.15, -4);
  root.add(shopBulb);

  // 2.3 Night Tea Stall with single bright hanging bulb (signature Ch2 landmark)
  const stallGroup = new THREE.Group();
  stallGroup.position.set(6.2, 0, 7.2);
  const stallBase = buildBambooTinHouse(tex, {
    width: 3.6,
    depth: 2.6,
    height: 2.1,
    tinColor: 0x8f8a82,
    castShadow,
    fresnel,
  });
  stallGroup.add(stallBase);

  const benchMat = createSurfaceMaterial(tex.wood, { repeat: [2, 1], roughness: 0.78 });
  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 0.52), benchMat);
  bench.position.set(0, 0.225, 2.1);
  stallGroup.add(bench);

  const table = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.68, 0.8), benchMat);
  table.position.set(0, 0.34, 3.0);
  stallGroup.add(table);

  // Single iconic hanging bulb
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.7, 5),
    new THREE.MeshBasicMaterial({ color: 0x1a1a1a })
  );
  cord.position.set(0, 2.0, 2.55);
  stallGroup.add(cord);

  const teaBulb = buildGlowBulb(tex, 0xffc668, 0.12, 2.1, true, 5.2, 14);
  teaBulb.position.set(0, 1.65, 2.55);
  stallGroup.add(teaBulb);
  root.add(stallGroup);

  // 2.4 School courtyard mats (west)
  const schoolMat = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 0.04, 4.0),
    new THREE.MeshStandardMaterial({ color: 0xa38756, roughness: 0.94 })
  );
  schoolMat.position.set(-10.5, 0.02, 7.5);
  schoolMat.receiveShadow = true;
  root.add(schoolMat);

  // 2.5 Sohel's modest home (south-east)
  const sohelHome = buildBambooTinHouse(tex, {
    width: 3.8,
    depth: 3.1,
    height: 2.15,
    tinColor: 0xaab0ad,
    castShadow,
    fresnel,
  });
  sohelHome.position.set(-2.5, 0, 14.5);
  sohelHome.rotation.y = Math.PI;
  root.add(sohelHome);

  // Surrounding trees
  [
    [-18, 0, -10],
    [-17, 0, 4],
    [-16, 0, 14],
    [14, 0, -11],
    [15, 0, 2],
    [13, 0, 15],
  ].forEach(([x, y, z], i) => {
    const t = buildVillageTree(1.0 + (i % 2) * 0.2, fresnel, true, castShadow);
    t.position.set(x, y, z);
    root.add(t);
  });

  const fireflies = buildFireflies(tier === 'low' ? 12 : 28, [30, 3.0, 26]);
  root.add(fireflies.points);

  // Characters
  const mahfuz = spawnPresetCharacter('mahfuz', [-8.0, 0, -1.5], 0.4, tex.contactShadow, fresnel, castShadow);
  const shirin = spawnPresetCharacter('shirin', [-10.8, 0, -1.2], 0.15, tex.contactShadow, fresnel, castShadow);
  const jalil = spawnPresetCharacter('jalil', [3.8, 0, -4.0], -Math.PI / 2, tex.contactShadow, fresnel, castShadow);
  const rafiq = spawnPresetCharacter('rafiq', [2.4, 0, -1.2], -2.1, tex.contactShadow, fresnel, castShadow);
  const sohel = spawnPresetCharacter('sohel', [5.8, 0, 9.5], 0.1, tex.contactShadow, fresnel, castShadow);
  const sohelMother = spawnPresetCharacter('sohel_mother', [-2.5, 0, 12.1], Math.PI, tex.contactShadow, fresnel, castShadow);

  const actors = [mahfuz, shirin, jalil, rafiq, sohel, sohelMother];
  actors.forEach((a) => root.add(a.group));

  return {
    root,
    actors,
    shots: {
      camp_wide: { pos: [-3.8, 3.6, 4.5], look: [-9.5, 1.3, -3.5], preset: 'morning_camp' },
      camp_shirin: { pos: [-9.0, 1.8, 2.2], look: [-10.8, 1.25, -1.2], preset: 'morning_camp' },
      bazaar_wide: { pos: [-1.5, 2.9, 3.2], look: [3.2, 1.1, -3.6], preset: 'morning_camp' },
      bazaar_jalil: { pos: [0.4, 1.85, -3.6], look: [4.2, 1.2, -4.0], preset: 'morning_camp' },
      bazaar_rafiq: { pos: [-0.2, 1.65, 1.4], look: [2.4, 1.15, -1.2], preset: 'morning_camp' },
      tea_stall: { pos: [4.8, 1.8, 13.0], look: [6.0, 1.15, 9.4], preset: 'night_bulb' },
      school_session: { pos: [-5.5, 2.6, 11.8], look: [-10.5, 1.1, 7.5], preset: 'morning_camp' },
      sohel_mother: { pos: [-2.2, 1.75, 8.6], look: [-2.5, 1.15, 12.2], preset: 'twilight_courtyard' },
      camp_dawn: { pos: [-3.2, 3.2, 6.2], look: [-9.5, 1.4, -3.0], preset: 'dawn_ghat' },
    },
    waypoints: [
      { id: 'wp_camp', label: 'স্বেচ্ছাসেবী শিবির', position: [-5.2, 2.2, 3.5], lookAt: [-9.5, 1.3, -3.5], note: 'শিরিন আপা ও মাহফুজ' },
      { id: 'wp_bazaar', label: 'বাজারের সড়ক', position: [-0.5, 2.0, -2.5], lookAt: [4.0, 1.2, -4.0], note: 'জলিলের দোকান' },
      { id: 'wp_tea', label: 'রাতের চায়ের দোকান', position: [4.4, 1.8, 13.2], lookAt: [6.0, 1.15, 9.4], note: 'সোহেলের সাক্ষাৎকার' },
    ],
    update: (time) => {
      fireflies.update(time);
      teaBulb.rotation.z = Math.sin(time * 1.6) * 0.04;
    },
    dispose: () => {},
  };
}
