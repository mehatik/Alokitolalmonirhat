import * as THREE from 'three';
import type { QualityTier } from '../../game/types';
import type { ProceduralTextureBank } from '../textures';
import { spawnPresetCharacter } from '../characters';
import { applyFresnelAndSSS, createGodRayPlanes } from '../shaders';
import {
  buildBambooTinHouse,
  buildFerryBoat,
  buildFireflies,
  buildGlowBulb,
  buildTeestaRiver,
  buildVillageTree,
  createSurfaceMaterial,
} from '../sceneProps';
import type { BuiltChapterScene } from './chapter1Scene';

export function buildChapter5Scene(
  tex: ProceduralTextureBank,
  tier: QualityTier,
  isSoftwareGl: boolean
): BuiltChapterScene {
  const root = new THREE.Group();
  root.name = 'chapter5_scene';
  const castShadow = tier !== 'low' && !isSoftwareGl;
  const fresnel = true;

  // Ground embankment
  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(90, 1.4, 42),
    createSurfaceMaterial(tex.grass, { repeat: [12, 6], roughness: 0.9 })
  );
  ground.position.set(0, -0.7, 14);
  ground.receiveShadow = true;
  root.add(ground);

  // Teesta River (dawn reflection & caustics)
  const river = buildTeestaRiver(tex, 110, 50, tier, isSoftwareGl, -0.35);
  river.group.position.set(0, 0, -24);
  root.add(river.group);

  const ferry = buildFerryBoat(tex, castShadow);
  ferry.position.set(-7.5, -0.35, -6.5);
  ferry.rotation.y = 1.1;
  root.add(ferry);

  // 5.1 Saplings along embankment (InstancedMesh)
  const sapCount = 24;
  const sapGeo = new THREE.CylinderGeometry(0.05, 0.08, 0.9, 6);
  const sapMat = new THREE.MeshStandardMaterial({ color: 0x458038, roughness: 0.8 });
  const saplings = new THREE.InstancedMesh(sapGeo, sapMat, sapCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < sapCount; i++) {
    const sx = -18 + i * 1.45;
    const sz = -2.2 + Math.sin(i * 0.7) * 1.2;
    dummy.position.set(sx, 0.45, sz);
    dummy.rotation.set(0, i * 0.5, 0);
    dummy.scale.setScalar(0.85 + (i % 3) * 0.14);
    dummy.updateMatrix();
    saplings.setMatrixAt(i, dummy.matrix);
  }
  saplings.computeBoundingSphere();
  root.add(saplings);

  // 5.2 Smart-agriculture demo plot with drip lines (east)
  const plot = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.18, 5.6),
    createSurfaceMaterial(tex.mud, { repeat: [3, 2], color: 0x6e533c, roughness: 0.86 })
  );
  plot.position.set(11.5, 0.09, 4.5);
  plot.receiveShadow = true;
  root.add(plot);

  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x262d30, roughness: 0.4, metalness: 0.2 });
  const cropMat = new THREE.MeshStandardMaterial({ color: 0x3b8c47, roughness: 0.78 });
  for (let r = 0; r < 4; r++) {
    const zPos = 2.6 + r * 1.25;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 7.6, 6), pipeMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(11.5, 0.22, zPos);
    root.add(pipe);
    for (let c = 0; c < 6; c++) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), cropMat);
      bush.position.set(8.8 + c * 1.1, 0.3, zPos);
      root.add(bush);
    }
  }

  // 5.3 Editing room above library (west)
  const libEdit = buildBambooTinHouse(tex, {
    width: 6.0,
    depth: 4.4,
    height: 3.4,
    tinColor: 0xb6cbc0,
    castShadow,
    fresnel,
  });
  libEdit.position.set(-11.5, 0, 8.5);
  root.add(libEdit);
  const editBulb = buildGlowBulb(tex, 0xf2b84b, 0.12, 1.8, true, 3.8, 12);
  editBulb.position.set(-11.5, 2.7, 10.9);
  root.add(editBulb);

  // 5.5 Evening cloth-screen village screening (emissive + SSS translucency showcase!)
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0, 0, 14.5);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c462e, roughness: 0.85 });
  const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 4.2, 7), poleMat);
  poleL.position.set(-3.2, 2.1, 0);
  const poleR = poleL.clone();
  poleR.position.x = 3.2;
  screenGroup.add(poleL, poleR);

  const screenMat = new THREE.MeshStandardMaterial({
    color: 0xf7f0df,
    emissive: 0xffd594,
    emissiveIntensity: 0.92,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  // Technique 06: Cloth screen translucency
  applyFresnelAndSSS(screenMat, {
    sssColor: 0xffe4b3,
    sssStrength: 0.65,
    sssEnabled: true,
    fresnelEnabled: true,
    rimColor: 0xffd98a,
    rimStrength: 0.35,
    tag: 'cloth_screen',
  });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 3.3), screenMat);
  screenMesh.position.set(0, 2.35, 0);
  screenGroup.add(screenMesh);

  // Audience mat + subtle glow light
  const screenGlow = new THREE.PointLight(0xffd28a, 4.5, 16, 1.4);
  screenGlow.position.set(0, 2.2, 2.2);
  screenGroup.add(screenGlow);

  const audienceMat = new THREE.Mesh(
    new THREE.BoxGeometry(7.0, 0.04, 4.4),
    new THREE.MeshStandardMaterial({ color: 0x91774f, roughness: 0.96 })
  );
  audienceMat.position.set(0, 0.02, 4.2);
  screenGroup.add(audienceMat);
  root.add(screenGroup);

  // Surrounding trees
  [
    [-19, 0, 12],
    [-17, 0, 20],
    [18, 0, 14],
    [19, 0, 4],
    [6, 0, 22],
    [-6, 0, 22],
  ].forEach(([x, y, z], i) => {
    const t = buildVillageTree(1.0 + (i % 2) * 0.25, fresnel, true, castShadow);
    t.position.set(x, y, z);
    root.add(t);
  });

  // Volumetric god rays for sunrise embankment
  const rays = createGodRayPlanes(
    tex.godRayTex,
    tier === 'high' ? 4 : 2,
    [-6, 5.2, -3],
    0xffcf94
  );
  root.add(rays);

  const fireflies = buildFireflies(tier === 'low' ? 16 : 36, [28, 3.2, 24]);
  fireflies.points.position.set(0, 0, 14);
  root.add(fireflies.points);

  // Characters
  const mahfuz = spawnPresetCharacter('mahfuz', [-2.2, 0, 1.2], 0.2, tex.contactShadow, fresnel, castShadow);
  const shirin = spawnPresetCharacter('shirin', [-0.6, 0, 1.0], -0.25, tex.contactShadow, fresnel, castShadow);
  const habib = spawnPresetCharacter('habib', [-4.6, 0, 1.4], 0.5, tex.contactShadow, fresnel, castShadow);
  const rafiq = spawnPresetCharacter('rafiq', [1.4, 0, 0.8], -0.5, tex.contactShadow, fresnel, castShadow);
  const sabur = spawnPresetCharacter('sabur', [9.2, 0, 6.8], 0.6, tex.contactShadow, fresnel, castShadow);
  const agronomist = spawnPresetCharacter('agronomist', [12.4, 0, 7.2], -0.6, tex.contactShadow, fresnel, castShadow);
  const tania = spawnPresetCharacter('tania', [-1.8, 0, 18.2], Math.PI, tex.contactShadow, fresnel, castShadow);
  const sohel = spawnPresetCharacter('sohel', [0.0, 0, 18.6], Math.PI, tex.contactShadow, fresnel, castShadow);
  const rina = spawnPresetCharacter('rina', [1.8, 0, 18.2], Math.PI, tex.contactShadow, fresnel, castShadow);

  const actors = [mahfuz, shirin, habib, rafiq, sabur, agronomist, tania, sohel, rina];
  actors.forEach((a) => root.add(a.group));

  return {
    root,
    actors,
    shots: {
      embankment_sunrise: { pos: [-1.2, 2.7, 7.6], look: [-1.8, 1.1, -2.0], preset: 'sunrise_embankment' },
      smart_agri: { pos: [8.4, 2.4, 11.4], look: [11.2, 0.8, 4.6], preset: 'marigold_midday' },
      editing_room: { pos: [-8.2, 2.8, 15.2], look: [-11.5, 1.9, 8.8], preset: 'warm_library' },
      consent_doorstep: { pos: [-7.2, 2.1, 13.8], look: [-11.0, 1.5, 9.0], preset: 'twilight_courtyard' },
      screening_field: { pos: [0, 2.7, 23.2], look: [0, 2.0, 14.5], preset: 'evening_screening' },
      ghat_dawn: { pos: [3.2, 3.0, 8.2], look: [-4.5, 0.9, -4.5], preset: 'dawn_ghat' },
    },
    waypoints: [
      { id: 'wp_embankment', label: 'তিস্তার বাঁধ', position: [-1.2, 2.5, 7.2], lookAt: [-2.0, 1.0, -2.0], note: 'বৃক্ষরোপণ ও সূর্যোদয়' },
      { id: 'wp_agri', label: 'স্মার্ট কৃষি প্লট', position: [8.4, 2.3, 11.2], lookAt: [11.2, 0.8, 4.6], note: 'ড্রিপ সেচ প্রদর্শনী' },
      { id: 'wp_screen', label: 'চাদরের পর্দা', position: [0, 2.5, 22.8], lookAt: [0, 2.0, 14.5], note: 'সন্ধ্যার প্রদর্শনী' },
    ],
    update: (time, _dt, frameIdx, opts) => {
      ferry.position.y = -0.35 + Math.sin(time * 1.1) * 0.08;
      rays.visible = opts.fogOn;
      fireflies.update(time);
      screenMat.emissiveIntensity = 0.88 + Math.sin(time * 3.1) * 0.06;
      river.update(time, frameIdx, opts.tier, opts.reflectionOn, opts.causticsOn);
    },
    dispose: () => {
      river.dispose();
    },
  };
}
