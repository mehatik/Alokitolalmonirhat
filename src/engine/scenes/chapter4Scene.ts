import * as THREE from 'three';
import type { QualityTier } from '../../game/types';
import type { ProceduralTextureBank } from '../textures';
import {
  buildCharacter,
  CHARACTER_PRESETS,
  spawnPresetCharacter,
  type CharacterActor,
} from '../characters';
import {
  buildFireflies,
  buildHurricaneLantern,
  buildVillageTree,
} from '../sceneProps';
import { buildChapter4Zones } from '../chapter4Props';
import type { BuiltChapterScene, StorySceneProgress } from './chapter1Scene';

function setLanternActive(lantern: THREE.Object3D, on: boolean, lightIntensity = 4.0): void {
  lantern.traverse((child) => {
    if (child.name === 'glow_sprite') {
      child.visible = on;
    } else if ((child as THREE.PointLight).isLight) {
      (child as THREE.PointLight).intensity = on ? lightIntensity : 0;
    } else if ((child as THREE.Mesh).isMesh) {
      const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (mat && 'emissiveIntensity' in mat) {
        mat.emissiveIntensity = on ? Math.max(1.2, lightIntensity * 0.4) : 0;
      }
    }
  });
}

export function buildChapter4Scene(
  tex: ProceduralTextureBank,
  tier: QualityTier,
  isSoftwareGl: boolean
): BuiltChapterScene {
  const root = new THREE.Group();
  root.name = 'chapter4_scene';
  const castShadow = tier !== 'low' && !isSoftwareGl;
  const fresnel = true;

  const zones = buildChapter4Zones(tex, tier, isSoftwareGl);
  root.add(
    zones.repairZone,
    zones.courtyardZone,
    zones.schoolZone,
    zones.verandahZone,
    zones.exampleZone,
    zones.dawnGhatZone,
    zones.weddingZone
  );

  // Hurricane lantern on Anwar's evening verandah
  const verandahLantern = buildHurricaneLantern(tex, true);
  verandahLantern.position.set(1.55, 0.27, 0.65);
  zones.verandahZone.add(verandahLantern);

  // Surrounding trees per zone for natural horizon framing
  const zoneTreeOffsets: Array<{ zone: THREE.Group; pts: Array<[number, number, number, number]> }> = [
    {
      zone: zones.courtyardZone,
      pts: [
        [-6.5, 0, -4.5, 1.08],
        [6.8, 0, -3.5, 1.15],
        [-7.5, 0, 4.2, 1.0],
      ],
    },
    {
      zone: zones.schoolZone,
      pts: [
        [-8.0, 0, -3.8, 1.2],
        [8.2, 0, -3.5, 1.16],
        [-6.4, 0, 5.2, 1.02],
      ],
    },
    {
      zone: zones.verandahZone,
      pts: [
        [-6.8, 0, -4.2, 1.1],
        [6.5, 0, -3.8, 1.15],
      ],
    },
    {
      zone: zones.exampleZone,
      pts: [
        [-7.2, 0, -4.0, 1.12],
        [7.4, 0, -4.4, 1.2],
      ],
    },
    {
      zone: zones.weddingZone,
      pts: [
        [-8.8, 0, -6.2, 1.22],
        [8.8, 0, -6.2, 1.18],
        [-9.2, 0, 5.8, 1.08],
        [9.2, 0, 5.8, 1.1],
      ],
    },
  ];
  zoneTreeOffsets.forEach(({ zone, pts }) => {
    pts.forEach(([x, y, z, s]) => {
      const t = buildVillageTree(s, fresnel, true, castShadow);
      t.position.set(x, y, z);
      zone.add(t);
    });
  });

  // Fireflies over evening verandah zone
  const verandahFireflies = buildFireflies(tier === 'low' ? 10 : 22, [16, 2.6, 14]);
  verandahFireflies.points.position.set(0, 0, 1.5);
  zones.verandahZone.add(verandahFireflies.points);

  // --- Characters (zone-local groups; strictly separate safeguarding rules) ---

  // 4.0 Repair zone ([45, 0, -30])
  const repairFather = spawnPresetCharacter('tania_father', [0.6, 0.28, 0.0], -0.45, tex.contactShadow, fresnel, castShadow, {
    holdingSickle: true,
    gesture: 'idle',
  });
  zones.repairZone.add(repairFather.group);

  // 4.1 Courtyard zone ([-12, 0, -2])
  const rinaCourt = spawnPresetCharacter('rina', [-0.4, 0.03, 0.9], 0.35, tex.contactShadow, fresnel, castShadow, {
    gesture: 'idle',
  });
  const mahfuzCourt = spawnPresetCharacter('mahfuz', [-2.2, 0, 1.35], 0.72, tex.contactShadow, fresnel, castShadow, {
    uniform: 'alokito_red_vest',
    shirtUnderColor: 0xf4f1ea,
    gesture: 'talk',
  });
  const nurjahanCourt = spawnPresetCharacter('nurjahan', [2.6, 0, 0.25], -0.95, tex.contactShadow, fresnel, castShadow);
  nurjahanCourt.group.visible = false;
  const rinaMotherCourt = spawnPresetCharacter('rina_mother', [0.15, 0.02, -0.7], 0.15, tex.contactShadow, fresnel, castShadow);
  rinaMotherCourt.group.visible = false;
  const taniaCameoCourt = spawnPresetCharacter('tania', [1.4, 0, 2.1], -0.75, tex.contactShadow, fresnel, castShadow, {
    holdingScienceBook: true,
    gesture: 'talk',
  });
  taniaCameoCourt.group.visible = false;
  zones.courtyardZone.add(
    rinaCourt.group,
    mahfuzCourt.group,
    nurjahanCourt.group,
    rinaMotherCourt.group,
    taniaCameoCourt.group
  );

  // 4.2 School corridor zone ([0, 0, -24])
  const salmaSchool = spawnPresetCharacter('salma', [0.35, 0.32, 3.18], 0.12, tex.contactShadow, fresnel, castShadow, {
    gesture: 'talk',
  });
  const headmasterSchool = spawnPresetCharacter('headmaster', [2.65, 0.32, 2.65], -0.35, tex.contactShadow, fresnel, castShadow, {
    gesture: 'idle',
  });
  const mahfuzSchool = spawnPresetCharacter('mahfuz', [-2.1, 0, 4.3], 0.55, tex.contactShadow, fresnel, castShadow, {
    uniform: 'alokito_red_vest',
    shirtUnderColor: 0xf4f1ea,
  });
  zones.schoolZone.add(salmaSchool.group, headmasterSchool.group, mahfuzSchool.group);

  // 4.3 & 4.5 Verandah zone ([-12, 0, 14])
  const anwarVerandah = spawnPresetCharacter('anwar', [0.35, 0.27, 0.45], -0.15, tex.contactShadow, fresnel, castShadow, {
    pose: 'sit',
  });
  const rinaMotherVerandah = spawnPresetCharacter('rina_mother', [-1.25, 0.24, -0.32], 0.32, tex.contactShadow, fresnel, castShadow);
  const mahfuzVerandah = spawnPresetCharacter('mahfuz', [2.05, 0, 1.45], -0.82, tex.contactShadow, fresnel, castShadow, {
    uniform: 'alokito_red_vest',
    shirtUnderColor: 0xf4f1ea,
    gesture: 'talk',
  });
  const headmasterVerandah = spawnPresetCharacter('headmaster', [-1.75, 0, 1.65], 0.72, tex.contactShadow, fresnel, castShadow);
  headmasterVerandah.group.visible = false;

  const rinaCrisis = spawnPresetCharacter('rina', [-1.6, 0.24, 0.9], 0.45, tex.contactShadow, fresnel, castShadow, {
    holdingPhone: true,
  });
  rinaCrisis.group.visible = false;

  zones.verandahZone.add(
    anwarVerandah.group,
    rinaMotherVerandah.group,
    mahfuzVerandah.group,
    headmasterVerandah.group,
    rinaCrisis.group
  );

  // 4.4 Example family zone ([22, 0, -4])
  const parveenExample = spawnPresetCharacter('parveen', [-0.55, 0, 0.55], 0.35, tex.contactShadow, fresnel, castShadow, {
    gesture: 'talk',
  });
  const parveenFatherExample = spawnPresetCharacter('parveen_father', [1.1, 0, 0.4], -0.45, tex.contactShadow, fresnel, castShadow, {
    gesture: 'talk',
  });
  const anwarExample = spawnPresetCharacter('anwar', [0.25, 0, 2.0], -0.1, tex.contactShadow, fresnel, castShadow, {
    gesture: 'idle',
  });
  zones.exampleZone.add(parveenExample.group, parveenFatherExample.group, anwarExample.group);

  // 4.5 / 4.6 Dawn Teesta ghat zone ([45, 0, 22])
  const mahfuzDawn = spawnPresetCharacter('mahfuz', [0, 0.08, 1.0], 0.15, tex.contactShadow, fresnel, castShadow, {
    uniform: 'alokito_red_vest',
    shirtUnderColor: 0xf4f1ea,
    gesture: 'idle',
  });
  zones.dawnGhatZone.add(mahfuzDawn.group);

  // 4.6 Marigold-decorated dowry-free wedding zone ([0, 0, 32])
  // Adult couple strictly separate from Rina
  const groom = spawnPresetCharacter('groom', [-0.65, 0.08, -0.45], 0.1, tex.contactShadow, fresnel, castShadow);
  const bride = spawnPresetCharacter('bride', [0.65, 0.08, -0.45], -0.1, tex.contactShadow, fresnel, castShadow);
  const groomFather = spawnPresetCharacter('groom_father', [-2.15, 0.08, 0.2], 0.55, tex.contactShadow, fresnel, castShadow, {
    gesture: 'talk',
  });
  const brideMother = spawnPresetCharacter('bride_mother', [2.15, 0.08, 0.2], -0.55, tex.contactShadow, fresnel, castShadow, {
    gesture: 'talk',
  });
  const mahfuzWedding = spawnPresetCharacter('mahfuz', [-3.1, 0.08, 1.5], 0.42, tex.contactShadow, fresnel, castShadow, {
    uniform: 'alokito_red_vest',
    shirtUnderColor: 0xf4f1ea,
    gesture: 'talk',
  });
  // Two Alokito volunteers in red vests serving guests at banquet tables (never on civilians)
  const volWedding1 = buildCharacter(
    {
      ...CHARACTER_PRESETS.mahfuz,
      key: 'ch4_vol1',
      label: 'স্বেচ্ছাসেবী',
      skin: 0x996a4a,
      uniform: 'alokito_red_vest',
      shirtUnderColor: 0xf4f1ea,
      position: [-4.45, 0, 0.85],
      rotationY: -1.1,
      gesture: 'prepare',
      fabricSet: tex.fabric,
    },
    tex.contactShadow,
    fresnel,
    castShadow
  );
  const volWedding2 = buildCharacter(
    {
      ...CHARACTER_PRESETS.salma,
      key: 'ch4_vol2',
      label: 'স্বেচ্ছাসেবী',
      skin: 0xa67350,
      topColor: 0xf4f1ea,
      bottomColor: 0xe6dfd0,
      uniform: 'alokito_red_vest',
      shirtUnderColor: 0xf4f1ea,
      position: [4.45, 0, 0.85],
      rotationY: 1.1,
      gesture: 'prepare',
      fabricSet: tex.fabric,
    },
    tex.contactShadow,
    fresnel,
    castShadow
  );

  // Conditional Ch4.6 cameos (Tania if FATHER_AGREED, Salma if TEACHER_ALLY, Rina + Anwar ONLY if ch4_open_door in everyday clothes)
  const taniaWedding = spawnPresetCharacter('tania', [3.35, 0.08, 2.0], -0.45, tex.contactShadow, fresnel, castShadow, {
    holdingScienceBook: true,
    gesture: 'talk',
  });
  taniaWedding.group.visible = false;
  const salmaWedding = spawnPresetCharacter('salma', [-3.4, 0.08, 2.25], 0.4, tex.contactShadow, fresnel, castShadow, {
    gesture: 'talk',
  });
  salmaWedding.group.visible = false;
  const rinaWedding = spawnPresetCharacter('rina', [4.1, 0, 3.3], -0.65, tex.contactShadow, fresnel, castShadow, {
    holdingNotebook: true,
    gesture: 'idle',
  });
  rinaWedding.group.visible = false;
  const anwarWedding = spawnPresetCharacter('anwar', [4.95, 0, 3.4], -0.7, tex.contactShadow, fresnel, castShadow);
  anwarWedding.group.visible = false;

  zones.weddingZone.add(
    groom.group,
    bride.group,
    groomFather.group,
    brideMother.group,
    mahfuzWedding.group,
    volWedding1.group,
    volWedding2.group,
    taniaWedding.group,
    salmaWedding.group,
    rinaWedding.group,
    anwarWedding.group
  );

  const actors: CharacterActor[] = [
    repairFather,
    rinaCourt,
    mahfuzCourt,
    nurjahanCourt,
    rinaMotherCourt,
    taniaCameoCourt,
    salmaSchool,
    headmasterSchool,
    mahfuzSchool,
    anwarVerandah,
    rinaMotherVerandah,
    mahfuzVerandah,
    headmasterVerandah,
    rinaCrisis,
    parveenExample,
    parveenFatherExample,
    anwarExample,
    mahfuzDawn,
    groom,
    bride,
    groomFather,
    brideMother,
    mahfuzWedding,
    volWedding1,
    volWedding2,
    taniaWedding,
    salmaWedding,
    rinaWedding,
    anwarWedding,
  ];

  let curProgress: StorySceneProgress = {
    sceneId: 'ch4_courtyard',
    shotId: 'rina_courtyard',
    nodeId: 'ch4_1_intro',
    allocatedTasks: [],
    flags: {},
    vars: {},
  };

  const applyProgress = (p: StorySceneProgress) => {
    curProgress = p;
    const s = p.sceneId;

    zones.repairZone.visible = s === 'ch4_repair';
    zones.courtyardZone.visible = s === 'ch4_courtyard';
    zones.schoolZone.visible = s === 'ch4_school';
    zones.verandahZone.visible = s === 'ch4_verandah';
    zones.exampleZone.visible = s === 'ch4_example';
    zones.dawnGhatZone.visible = s === 'ch4_dawn_ghat';
    zones.weddingZone.visible = s === 'ch4_wedding';

    // Conditional courtyard appearances
    nurjahanCourt.group.visible = Boolean(p.flags.SEED_MARRIAGE);
    rinaMotherCourt.group.visible = p.nodeId === 'ch4_1_mother_stop';
    taniaCameoCourt.group.visible =
      Boolean(p.flags.FATHER_AGREED) &&
      (p.nodeId === 'ch4_1_tania_cameo' || p.nodeId === 'ch4_1_tania_reply');

    // Evening verandah & crisis phone transitions
    const isWaitBlackout = p.nodeId === 'ch4_5_after_wait';
    const isCrisis = p.shotId === 'crisis_phone' || p.nodeId.startsWith('ch4_5_');
    headmasterVerandah.group.visible = Boolean(p.flags.HEADMASTER_ALLY) && !isWaitBlackout;
    anwarVerandah.group.visible = !isCrisis && !isWaitBlackout;
    rinaMotherVerandah.group.visible = !isWaitBlackout;
    mahfuzVerandah.group.visible = !isWaitBlackout;
    rinaCrisis.group.visible = isCrisis && !isWaitBlackout && p.nodeId !== 'ch4_5_harm_reflect';
    verandahFireflies.points.visible = s === 'ch4_verandah' && !isWaitBlackout;
    setLanternActive(verandahLantern, s === 'ch4_verandah' && !isWaitBlackout, isCrisis ? 2.2 : 4.2);

    // Ch4.6 wedding cameos (Rina never appears as bride or near wedding mandap)
    taniaWedding.group.visible = Boolean(p.flags.FATHER_AGREED);
    salmaWedding.group.visible = Boolean(p.flags.TEACHER_ALLY);
    const showOpenRina = p.nodeId === 'ch4_6_end_open';
    rinaWedding.group.visible = showOpenRina;
    anwarWedding.group.visible = showOpenRina;
  };

  applyProgress(curProgress);

  return {
    root,
    actors,
    shots: {
      repair_field_dusk: { pos: [41.5, 1.9, -24.8], look: [45.6, 1.15, -30.0], preset: 'dusk_paddy' },
      rina_courtyard: { pos: [-9.2, 1.85, 3.8], look: [-12.2, 1.15, -1.2], preset: 'morning_camp' },
      school_corridor: { pos: [0.4, 2.05, -15.6], look: [0.6, 1.35, -21.2], preset: 'marigold_midday' },
      father_verandah: { pos: [-9.6, 1.75, 19.6], look: [-11.8, 1.12, 14.3], preset: 'twilight_courtyard' },
      example_family: { pos: [19.4, 1.88, 1.6], look: [22.2, 1.25, -3.2], preset: 'golden_afternoon' },
      crisis_phone: { pos: [-11.2, 1.68, 18.6], look: [-13.4, 1.15, 14.7], preset: 'rain_night' },
      ch4_ghat_dawn: { pos: [45.0, 2.0, 27.6], look: [45.0, 1.15, 22.0], preset: 'sunrise_embankment' },
      wedding_field: { pos: [0.0, 2.6, 40.6], look: [0.0, 1.5, 31.8], preset: 'marigold_midday' },
    },
    waypoints: [
      { id: 'wp_ch4_courtyard', label: 'রিনার উঠান', position: [-9.2, 1.85, 3.8], lookAt: [-12.2, 1.15, -1.2], note: 'রিনা, মাটির উঠান ও শুকনো মরিচ' },
      { id: 'wp_ch4_school', label: 'স্কুলের বারান্দা', position: [0.4, 2.05, -15.6], lookAt: [0.6, 1.35, -21.2], note: 'সালমা ম্যাডাম ও প্রধান শিক্ষক' },
      { id: 'wp_ch4_verandah', label: 'আনোয়ারের বারান্দা', position: [-9.6, 1.75, 19.6], lookAt: [-11.8, 1.12, 14.3], note: 'সন্ধ্যার হারিকেন ও বোঝানোর পর্ব' },
      { id: 'wp_ch4_example', label: 'আদর্শ পরিবার', position: [19.4, 1.88, 1.6], lookAt: [22.2, 1.25, -3.2], note: 'পারভীন ও তাঁর বাবার বাড়ি' },
      { id: 'wp_ch4_wedding', label: 'যৌতুকবিহীন বিবাহ', position: [0.0, 2.6, 40.6], lookAt: [0.0, 1.5, 31.8], note: 'গাঁদাফুলের মঞ্চ ও স্বেচ্ছাসেবক' },
    ],
    setSceneContext: (sceneId: string) => {
      applyProgress({ ...curProgress, sceneId });
    },
    setStoryState: (state: StorySceneProgress) => {
      applyProgress(state);
    },
    update: (time, _dt, frameIdx, opts) => {
      if (zones.repairZone.visible) {
        zones.repairField.update(time);
      }
      if (zones.courtyardZone.visible) {
        zones.hens.forEach((h) => h.update(time));
      }
      if (zones.verandahZone.visible && verandahFireflies.points.visible) {
        verandahFireflies.update(time);
        const flicker =
          (curProgress.nodeId.startsWith('ch4_5_') ? 2.1 : 4.0) +
          Math.sin(time * 8.4) * 0.24 +
          Math.cos(time * 14.7) * 0.12;
        verandahLantern.traverse((child) => {
          if ((child as THREE.PointLight).isLight) {
            (child as THREE.PointLight).intensity = flicker;
          }
        });
      }
      if (zones.dawnGhatZone.visible) {
        zones.dawnRiver.update(time, frameIdx, opts.tier, opts.reflectionOn, opts.causticsOn);
      }
    },
    dispose: () => {},
  };
}
