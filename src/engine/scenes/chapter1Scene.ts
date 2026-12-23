import * as THREE from 'three';
import type { CameraShotId, QualityTier, WaypointDef } from '../../game/types';
import type { ProceduralTextureBank } from '../textures';
import {
  buildInstancedSeatedCrowd,
  spawnPresetCharacter,
  type CharacterActor,
} from '../characters';
import { createGodRayPlanes } from '../shaders';
import {
  buildFireflies,
  buildGlowBulb,
  buildHurricaneLantern,
  buildTeestaRiver,
  buildVillageTree,
  createSurfaceMaterial,
} from '../sceneProps';
import {
  buildBambooGrove,
  buildCharSandbarTreeline,
  buildClayChula,
  buildClothesline,
  buildCollapsedDebris,
  buildDetailedNoukaFerry,
  buildDistantVillageLights,
  buildErosionCliff,
  buildGhatPier,
  buildKashfulAndGrass,
  buildMadurMatAndTeaSet,
  buildMultiLayerRain,
  buildRainPuddlesAndSplashes,
  buildSculptedRiverbank,
  buildTeaStall,
  buildVillageHomesteadHouse,
} from '../chapter1Props';

export interface StorySceneProgress {
  sceneId: string;
  shotId: string;
  nodeId: string;
  allocatedTasks: string[];
  flags: Record<string, boolean>;
  vars: Record<string, number>;
}

export interface BuiltChapterScene {
  root: THREE.Group;
  actors: CharacterActor[];
  shots: Partial<Record<CameraShotId, { pos: [number, number, number]; look: [number, number, number]; preset: string }>>;
  waypoints: WaypointDef[];
  setSceneContext?: (sceneId: string) => void;
  setStoryState?: (state: StorySceneProgress) => void;
  update: (time: number, dt: number, frameIdx: number, opts: {
    tier: QualityTier;
    reflectionOn: boolean;
    causticsOn: boolean;
    fogOn: boolean;
    rainOn: boolean;
  }) => void;
  dispose: () => void;
}

function setLampActive(group: THREE.Group, on: boolean, lightIntensity: number): void {
  group.traverse((obj) => {
    if ((obj as THREE.PointLight).isPointLight) {
      (obj as THREE.PointLight).intensity = on ? lightIntensity : 0;
    } else if (obj.name === 'glow_sprite') {
      obj.userData.lampEnabled = on;
      obj.visible = on;
    } else if ((obj as THREE.Mesh).isMesh) {
      const m = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (m && 'emissiveIntensity' in m) {
        m.emissiveIntensity = on ? 2.1 : 0.04;
      }
    }
  });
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
  let activeSceneId = 'ch1_ghat';

  // ── Shared Continuous Teesta Riverbank & River ─────────────────────────────
  const riverbank = buildSculptedRiverbank(tex);
  root.add(riverbank);

  const river = buildTeestaRiver(tex, 128, 60, tier, isSoftwareGl, -0.35);
  river.group.position.set(0, 0, -25.5);
  root.add(river.group);

  // Distant sandbars (chars) across the Teesta with realistic organic treeline
  const sandMat = createSurfaceMaterial(tex.sand, { repeat: [10, 4], roughness: 0.94 });
  const sandbar1 = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 21.5, 0.85, 18), sandMat);
  sandbar1.position.set(-16, -0.36, -28.8);
  sandbar1.scale.set(1.5, 1, 0.55);
  const sandbar2 = sandbar1.clone();
  sandbar2.position.set(19, -0.38, -32.2);
  root.add(sandbar1, sandbar2);

  const charTrees = buildCharSandbarTreeline();
  root.add(charTrees);

  const distantLights = buildDistantVillageLights(tex);
  distantLights.visible = false;
  root.add(distantLights);

  // Swaying kashful river plumes & grass blades along bank edges
  const kashful = buildKashfulAndGrass(tier, fresnel);
  root.add(kashful.group);

  // ── 1.1 & 1.5 — TEESTA FERRY GHAT (x: -8..10, z: -6..10) ──────────────────
  const ghatGroup = new THREE.Group();
  ghatGroup.name = 'zone_ch1_ghat';
  root.add(ghatGroup);

  const pier = buildGhatPier(tex, castShadow);
  pier.group.position.set(-3.8, 0.0, -0.6);
  ghatGroup.add(pier.group);

  const mooredFerry = buildDetailedNoukaFerry(tex, castShadow, true);
  mooredFerry.group.position.set(-7.1, -0.32, -6.2);
  mooredFerry.group.rotation.y = 1.05;
  ghatGroup.add(mooredFerry.group);

  // Second distant crossing ferry gliding slowly across the Teesta during daylight
  const crossingFerry = buildDetailedNoukaFerry(tex, false, false);
  crossingFerry.group.position.set(14, -0.33, -15.5);
  crossingFerry.group.rotation.y = -Math.PI / 2 + 0.08;
  crossingFerry.group.scale.setScalar(0.88);
  ghatGroup.add(crossingFerry.group);

  // Weathered riverside bamboo-tin tea stall at the ghat edge
  const teaStall = buildTeaStall(tex, castShadow);
  teaStall.group.position.set(4.5, 0.0, 2.2);
  teaStall.group.rotation.y = -0.65;
  ghatGroup.add(teaStall.group);

  // Night tea-time low stool & tray between Mahfuz & Filmmaker (1.5)
  const nightTeaGroup = new THREE.Group();
  nightTeaGroup.name = 'ch1_5_night_tea_props';
  const stoolMat = createSurfaceMaterial(tex.wood, { repeat: [1, 1], roughness: 0.86 });
  const lowTable = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.42), stoolMat);
  lowTable.position.set(2.85, 0.17, 3.85);
  const nightLantern = buildHurricaneLantern(tex, true);
  nightLantern.position.set(2.72, 0.34, 3.75);
  const smallTray = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.16, 0.02, 12),
    new THREE.MeshStandardMaterial({ color: 0xbcc4c9, metalness: 0.78, roughness: 0.28 })
  );
  smallTray.position.set(3.02, 0.35, 3.9);
  nightTeaGroup.add(lowTable, nightLantern, smallTray);
  // Two low wooden sitting stools spaced clearly beside the low table
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.4), stoolMat);
  s1.position.set(2.02, 0.21, 3.6);
  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.4), stoolMat);
  s2.position.set(3.68, 0.21, 3.65);
  nightTeaGroup.add(s1, s2);
  nightTeaGroup.visible = false;
  root.add(nightTeaGroup);

  // Glistening post-rain puddles at the ghat (visible in Scene 1.5)
  const ghatPuddles = buildRainPuddlesAndSplashes(tex, [1.2, 0.0, 4.2], tier === 'low' ? 6 : 12, 3.6);
  ghatPuddles.group.visible = false;
  root.add(ghatPuddles.group);

  // Framing bamboo groves & trees around ghat
  const ghatBamboo1 = buildBambooGrove(10, fresnel);
  ghatBamboo1.position.set(9.2, 0, 4.8);
  const ghatBamboo2 = buildBambooGrove(9, fresnel);
  ghatBamboo2.position.set(1.2, 0, 12.2);
  root.add(ghatBamboo1, ghatBamboo2);

  // Daylight disembarking passengers walking away from the pier
  const pass1 = spawnPresetCharacter(
    'sabur',
    [-2.8, 0, 0.6],
    0.45,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'walk', fabricSet: tex.fabric }
  );
  const pass2 = spawnPresetCharacter(
    'parveen',
    [-3.9, 0, -1.6],
    0.08,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'walk', fabricSet: tex.fabric }
  );
  ghatGroup.add(pass1.group, pass2.group);

  // Daylight Mahfuz standing near pier entrance
  const mahfuzGhat = spawnPresetCharacter(
    'mahfuz',
    [-0.6, 0, 2.3],
    0.22,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'stand', fabricSet: tex.fabric }
  );
  root.add(mahfuzGhat.group);

  // Night 1.5 seated Mahfuz + Filmmaker drinking tea overlooking the glowing ferry
  const mahfuzTea = spawnPresetCharacter(
    'mahfuz',
    [2.02, 0, 3.6],
    1.18,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'tea', fabricSet: tex.fabric }
  );
  const filmmakerTea = spawnPresetCharacter(
    'filmmaker',
    [3.68, 0, 3.65],
    -1.25,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'tea', fabricSet: tex.fabric }
  );
  mahfuzTea.group.visible = false;
  filmmakerTea.group.visible = false;
  root.add(mahfuzTea.group, filmmakerTea.group);

  // ── 1.2 — TEESTA EROSION BANK (x: -22..-8, z: -1..10) ──────────────────────
  const erosionCliff = buildErosionCliff(tex, tier, -14.8, 13.5);
  root.add(erosionCliff);

  // Damaged tin-roof shelter pulled back slightly from the crumbling lip
  const elderShelter = buildVillageHomesteadHouse(tex, {
    width: 3.9,
    depth: 2.9,
    height: 2.05,
    tinColor: 0xb99d88,
    damaged: true,
    castShadow,
    fresnel,
  });
  elderShelter.position.set(-18.2, 0.08, 5.8);
  elderShelter.rotation.y = 0.55;
  root.add(elderShelter);

  // Salvaged jute sacks & wooden stool for Abdul Karim
  const sackMat = createSurfaceMaterial(tex.geobag, { repeat: [1.5, 1.5], color: 0xa68c64, roughness: 0.94 });
  const elderSack = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 7), sackMat);
  elderSack.scale.set(1.25, 0.65, 0.85);
  elderSack.position.set(-15.1, 0.25, 4.1);
  const elderStool = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.44), stoolMat);
  elderStool.position.set(-13.6, 0.29, 3.5);
  elderStool.rotation.y = 0.9;
  root.add(elderSack, elderStool);

  const elder = spawnPresetCharacter(
    'abdul_karim',
    [-13.6, 0.08, 3.5],
    0.9,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'sit', fabricSet: tex.fabric }
  );
  root.add(elder.group);

  // ── 1.3 — RURAL COURTYARD MEETING (x: 20..38, z: 12..28) ───────────────────
  const courtyardGroup = new THREE.Group();
  courtyardGroup.name = 'zone_ch1_courtyard';
  root.add(courtyardGroup);

  // U-shaped rural homestead (3 distinct tin-er ghar structures around uthan)
  const mainHouse = buildVillageHomesteadHouse(tex, {
    width: 5.8,
    depth: 3.6,
    height: 2.4,
    tinColor: 0xcfd6d8,
    verandah: true,
    castShadow,
    fresnel,
  });
  mainHouse.position.set(29.2, 0.04, 24.4);
  mainHouse.rotation.y = Math.PI;
  courtyardGroup.add(mainHouse);

  const eastHouse = buildVillageHomesteadHouse(tex, {
    width: 4.5,
    depth: 3.2,
    height: 2.25,
    tinColor: 0xc1cac9,
    castShadow,
    fresnel,
  });
  eastHouse.position.set(35.8, 0.04, 19.0);
  eastHouse.rotation.y = -Math.PI / 2;
  courtyardGroup.add(eastHouse);

  const kitchenHut = buildVillageHomesteadHouse(tex, {
    width: 3.4,
    depth: 2.8,
    height: 1.95,
    tinColor: 0xbda794,
    castShadow,
    fresnel,
  });
  kitchenHut.position.set(22.4, 0.04, 22.4);
  kitchenHut.rotation.y = 1.32;
  courtyardGroup.add(kitchenHut);

  // Clay chula stove with gentle cooking smoke
  const chula = buildClayChula(tex);
  chula.group.position.set(24.4, 0.04, 19.4);
  courtyardGroup.add(chula.group);

  // Swaying rural clothesline
  const clothesline = buildClothesline();
  clothesline.group.position.set(25.4, 0.04, 22.5);
  clothesline.group.rotation.y = 0.28;
  courtyardGroup.add(clothesline.group);

  // Woven bamboo boundary fence behind/side of courtyard
  const fenceMat = createSurfaceMaterial(tex.bamboo, { repeat: [4, 1], roughness: 0.9 });
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.35, 0.08), fenceMat);
  f1.position.set(33.4, 0.7, 24.6);
  const f2 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.35, 0.08), fenceMat);
  f2.position.set(24.8, 0.7, 24.8);
  courtyardGroup.add(f1, f2);

  // Woven madur reed mats arranged in welcoming semi-circle + tea tray & cups
  const centerMat = buildMadurMatAndTeaSet(tex, 4.4, 3.0, true);
  centerMat.position.set(29.2, 0.052, 18.0);
  const leftMat = buildMadurMatAndTeaSet(tex, 2.8, 2.0, false);
  leftMat.position.set(26.4, 0.052, 18.6);
  leftMat.rotation.y = 0.45;
  const rightMat = buildMadurMatAndTeaSet(tex, 2.8, 2.0, false);
  rightMat.position.set(32.0, 0.052, 18.8);
  rightMat.rotation.y = -0.45;
  courtyardGroup.add(centerMat, leftMat, rightMat);

  // Hurricane lanterns + single hanging dusk bulb on bamboo cross-pole
  const courtLantern1 = buildHurricaneLantern(tex, true);
  courtLantern1.position.set(28.5, 0.07, 17.8);
  const courtLantern2 = buildHurricaneLantern(tex, false);
  courtLantern2.position.set(30.2, 0.07, 18.2);
  courtyardGroup.add(courtLantern1, courtLantern2);

  const bulbPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.065, 3.4, 6),
    new THREE.MeshStandardMaterial({ color: 0x564129, roughness: 0.88 })
  );
  bulbPole.position.set(27.0, 1.72, 20.8);
  const bulbArm = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.05, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x564129, roughness: 0.88 })
  );
  bulbArm.position.set(28.2, 3.35, 20.8);
  const courtBulb = buildGlowBulb(tex, 0xffd082, 0.085, 1.65, true, 4.4, 15);
  courtBulb.position.set(29.1, 3.12, 20.8);
  courtyardGroup.add(bulbPole, bulbArm, courtBulb);

  // Courtyard main speaking actors (seated naturally on low woven mora stools over madur mats!)
  const moraMat = createSurfaceMaterial(tex.bamboo, { repeat: [2, 1], color: 0xb99a6a, roughness: 0.88 });
  const moraGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.36, 10);
  [
    [26.8, 0.23, 18.2],
    [31.5, 0.23, 18.5],
    [28.1, 0.23, 16.0],
  ].forEach(([mx, my, mz]) => {
    const mora = new THREE.Mesh(moraGeo, moraMat);
    mora.position.set(mx, my, mz);
    courtyardGroup.add(mora);
  });

  const mahfuzCourt = spawnPresetCharacter(
    'mahfuz',
    [29.1, 0.052, 20.5],
    Math.PI,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'stand', fabricSet: tex.fabric }
  );
  const nurjahan = spawnPresetCharacter(
    'nurjahan',
    [26.8, 0.052, 18.2],
    1.18,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'sit', fabricSet: tex.fabric }
  );
  const rafiq = spawnPresetCharacter(
    'rafiq',
    [31.5, 0.052, 18.5],
    -1.22,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'sit', fabricSet: tex.fabric }
  );
  const habib = spawnPresetCharacter(
    'habib',
    [28.1, 0.052, 16.0],
    0.45,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'sit', fabricSet: tex.fabric }
  );
  courtyardGroup.add(mahfuzCourt.group, nurjahan.group, rafiq.group, habib.group);

  // 15 instanced seated villagers forming a natural ~19-person gathering
  const crowdPlacements = [
    { pos: [25.6, 0.06, 17.6] as [number, number, number], rotY: 1.1, color: 0x5c6859, skin: 0x9b6a49 },
    { pos: [25.9, 0.06, 19.3] as [number, number, number], rotY: 1.4, color: 0x7a5042, skin: 0x8c5d3f },
    { pos: [26.8, 0.06, 19.8] as [number, number, number], rotY: 0.9, color: 0xc2b69e, skin: 0xa4714f },
    { pos: [27.9, 0.06, 20.4] as [number, number, number], rotY: 0.5, color: 0x455a69, skin: 0x926548 },
    { pos: [30.2, 0.06, 20.5] as [number, number, number], rotY: -0.4, color: 0x6b5c49, skin: 0x9e6c4a },
    { pos: [31.2, 0.06, 20.1] as [number, number, number], rotY: -0.8, color: 0x8a5248, skin: 0xad7a57 },
    { pos: [32.4, 0.06, 19.7] as [number, number, number], rotY: -1.1, color: 0x4e664d, skin: 0x8f6041 },
    { pos: [32.7, 0.06, 18.2] as [number, number, number], rotY: -1.5, color: 0xd0c6b2, skin: 0xa57452 },
    { pos: [32.1, 0.06, 17.0] as [number, number, number], rotY: -2.0, color: 0x596573, skin: 0x906244 },
    { pos: [30.8, 0.06, 16.4] as [number, number, number], rotY: -2.6, color: 0x826646, skin: 0x9b6a49 },
    { pos: [29.4, 0.06, 15.6] as [number, number, number], rotY: 2.9, color: 0x664949, skin: 0xa06e4d },
    { pos: [26.8, 0.06, 16.2] as [number, number, number], rotY: 1.8, color: 0x4f645e, skin: 0x885c40 },
    { pos: [25.2, 0.06, 16.5] as [number, number, number], rotY: 1.3, color: 0xb9aa90, skin: 0x996948 },
    { pos: [33.4, 0.06, 19.1] as [number, number, number], rotY: -1.3, color: 0x705844, skin: 0x936344 },
    { pos: [28.6, 0.06, 21.8] as [number, number, number], rotY: 0.1, color: 0x3f5446, skin: 0xab7855, scale: 0.96 },
  ];
  courtyardGroup.add(buildInstancedSeatedCrowd(crowdPlacements, tex.contactShadow));

  // Bamboo groves & mango/jackfruit trees framing the homestead perimeter
  const courtBamboo = buildBambooGrove(12, fresnel);
  courtBamboo.position.set(22.5, 0, 27.6);
  root.add(courtBamboo);

  // ── 1.4 — COLLAPSED HOUSE & RAIN EMERGENCY (x: -36..-22, z: -1..12) ────────
  const collapseGroup = new THREE.Group();
  collapseGroup.name = 'zone_ch1_collapse';
  root.add(collapseGroup);

  const collapsingHouse = buildVillageHomesteadHouse(tex, {
    width: 4.4,
    depth: 3.3,
    height: 2.15,
    tinColor: 0x9e8c80,
    damaged: true,
    castShadow,
    fresnel,
  });
  collapsingHouse.position.set(-31.0, -0.18, 4.1);
  collapsingHouse.rotation.set(0.11, 0.28, -0.24);
  collapseGroup.add(collapsingHouse);

  const debris = buildCollapsedDebris(tex);
  debris.position.set(-30.0, 0.0, 4.6);
  collapseGroup.add(debris);

  // Reflective puddles & animated expanding rain-splash rings
  const collapsePuddles = buildRainPuddlesAndSplashes(
    tex,
    [-28.2, 0.0, 6.2],
    tier === 'low' ? 8 : 16,
    4.6
  );
  collapseGroup.add(collapsePuddles.group);

  // Ground lantern providing warm emotional key relief against cool storm blue
  const collapseLantern = buildHurricaneLantern(tex, true);
  collapseLantern.position.set(-26.8, 0.04, 6.8);
  collapseGroup.add(collapseLantern);

  // 3-person rescuing family actively carrying/saving belongings + Mahfuz
  const rescuerFather = spawnPresetCharacter(
    'anwar',
    [-28.0, 0.0, 5.8],
    0.72,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'carry', fabricSet: tex.fabric }
  );
  const rescuerMother = spawnPresetCharacter(
    'sohel_mother',
    [-28.9, 0.0, 7.1],
    1.12,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'carry', fabricSet: tex.fabric }
  );
  const rescuerYouth = spawnPresetCharacter(
    'sohel',
    [-26.5, 0.0, 5.9],
    -0.55,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'walk', fabricSet: tex.fabric }
  );
  const mahfuzRescue = spawnPresetCharacter(
    'mahfuz',
    [-25.6, 0.0, 7.7],
    -0.9,
    tex.contactShadow,
    fresnel,
    castShadow,
    { pose: 'stand', fabricSet: tex.fabric }
  );
  collapseGroup.add(
    rescuerFather.group,
    rescuerMother.group,
    rescuerYouth.group,
    mahfuzRescue.group
  );

  // Subtle rare distant sheet-lightning fill light (NO harsh horror strobe!)
  const lightningLight = new THREE.DirectionalLight(0xaec8f2, 0);
  lightningLight.position.set(-34, 18, -16);
  root.add(lightningLight);

  // ── Background Village Trees along South Perimeter ─────────────────────────
  const treePositions: Array<[number, number, number]> = [
    [-35, 0, 14.5],
    [-24, 0, 15.2],
    [-16, 0, 14.8],
    [-7, 0, 15.8],
    [4, 0, 15.6],
    [14, 0, 15.5],
    [25, 0, 29.5],
    [32.5, 0, 29.2],
    [38.5, 0, 25.0],
    [39.2, 0, 15.5],
  ];
  treePositions.forEach(([x, y, z], i) => {
    const tree = buildVillageTree(0.9 + (i % 3) * 0.24, fresnel, true, castShadow);
    tree.position.set(x, y, z);
    root.add(tree);
  });

  // Volumetric god-rays (golden afternoon / erosion only)
  const rays = createGodRayPlanes(
    tex.godRayTex,
    tier === 'high' ? 4 : 2,
    [2, 5.2, -4],
    0xffd796
  );
  root.add(rays);

  // Fireflies ONLY active at dusk in the courtyard (NOT in daylight!)
  const fireflies = buildFireflies(tier === 'low' ? 12 : 24, [15, 2.8, 12], tex.glowSprite);
  fireflies.points.position.set(29, 0.2, 19);
  fireflies.points.visible = false;
  root.add(fireflies.points);

  // Multi-layer wind-angled rain system (switches between heavy 1.4 and drizzle 1.5)
  const multiRain = buildMultiLayerRain(tier === 'low' ? 140 : 280, tier === 'low' ? 90 : 180);
  root.add(multiRain.group);

  // Primary speaker-tracking actor list
  const actors: CharacterActor[] = [
    mahfuzGhat,
    mahfuzTea,
    filmmakerTea,
    elder,
    mahfuzCourt,
    nurjahan,
    rafiq,
    habib,
    mahfuzRescue,
    pass1,
    pass2,
    rescuerFather,
    rescuerMother,
    rescuerYouth,
  ];

  // Configure visibility & lighting moods cleanly when switching Ch1 scenes
  const setSceneContext = (sceneId: string) => {
    activeSceneId = sceneId || 'ch1_ghat';
    const isNightGhat = activeSceneId === 'ch1_ghat_night';
    const isCourtyard = activeSceneId === 'ch1_courtyard';
    const isCollapse = activeSceneId === 'ch1_collapse';
    const isDayGhat = activeSceneId === 'ch1_ghat';
    const isErosion = activeSceneId === 'ch1_erosion';

    // Swap ghat daylight actors vs night tea duo cleanly
    mahfuzGhat.group.visible = !isNightGhat;
    pass1.group.visible = isDayGhat;
    pass2.group.visible = isDayGhat;
    crossingFerry.group.visible = isDayGhat || isErosion;

    mahfuzTea.group.visible = isNightGhat;
    filmmakerTea.group.visible = isNightGhat;
    nightTeaGroup.visible = isNightGhat;
    ghatPuddles.group.visible = isNightGhat;
    distantLights.visible = isNightGhat;

    // Toggle lamps so daylight stays natural and nights reflect warmly
    setLampActive(pier.pierLamp, isNightGhat, 5.2);
    setLampActive(mooredFerry.lampGlow, isNightGhat, 4.4);
    setLampActive(teaStall.stallLamp, isNightGhat, 4.2);
    setLampActive(nightLantern, isNightGhat, 3.6);
    setLampActive(courtLantern1, isCourtyard, 4.8);
    setLampActive(courtLantern2, isCourtyard, 0);
    setLampActive(courtBulb, isCourtyard, 5.0);
    setLampActive(collapseLantern, isCollapse, 5.4);

    // Fireflies strictly only at courtyard twilight!
    fireflies.points.visible = isCourtyard;

    // Position god-rays subtly near active afternoon zone
    if (isErosion) {
      rays.position.set(-14, 0, 0);
      rays.visible = true;
    } else if (isDayGhat) {
      rays.position.set(0, 0, 0);
      rays.visible = true;
    } else {
      rays.visible = false;
    }
  };
  setSceneContext('ch1_ghat');

  return {
    root,
    actors,
    setSceneContext,
    shots: {
      ghat_wide: { pos: [3.8, 2.8, 10.2], look: [-3.2, 0.9, -2.6], preset: 'golden_afternoon' },
      ghat_mahfuz: { pos: [0.6, 1.65, 5.4], look: [-0.6, 1.25, 2.2], preset: 'golden_afternoon' },
      erosion_elder: { pos: [-10.0, 1.85, 6.2], look: [-14.4, 0.95, 3.5], preset: 'erosion_golden' },
      courtyard_wide: { pos: [24.2, 2.75, 11.4], look: [29.4, 1.0, 18.8], preset: 'twilight_courtyard' },
      courtyard_nurjahan: { pos: [29.4, 1.45, 15.8], look: [26.8, 0.95, 18.2], preset: 'twilight_courtyard' },
      courtyard_rafiq: { pos: [28.6, 1.42, 16.0], look: [31.6, 0.95, 18.6], preset: 'twilight_courtyard' },
      courtyard_habib: { pos: [30.8, 1.48, 13.6], look: [28.2, 0.98, 15.8], preset: 'twilight_courtyard' },
      collapse_rain: { pos: [-23.4, 2.35, 10.6], look: [-29.4, 0.95, 4.8], preset: 'rain_night' },
      ghat_night: { pos: [5.4, 2.05, 7.6], look: [-0.8, 0.9, 0.2], preset: 'after_rain_night' },
    },
    waypoints: [
      { id: 'wp_ghat', label: 'ফেরিঘাট', position: [3.2, 2.4, 9.4], lookAt: [-3.4, 0.8, -2.5], note: 'তিস্তা ফেরি, চা-স্টল ও কাশফুল' },
      { id: 'wp_elder', label: 'ভাঙনের পাড়', position: [-10.0, 1.85, 6.2], lookAt: [-14.4, 0.95, 3.5], note: 'জিও-ব্যাগ ও আব্দুল করিম চাচা' },
      { id: 'wp_courtyard', label: 'উঠান বৈঠক', position: [24.2, 2.75, 11.4], lookAt: [29.4, 1.0, 18.8], note: 'মাদুরে গ্রামবাসীর গোধূলি বৈঠক' },
      { id: 'wp_collapse', label: 'ধসে পড়া ঘর', position: [-23.4, 2.35, 10.6], lookAt: [-29.4, 0.95, 4.8], note: 'বৃষ্টিভেজা ভাঙা ঘর ও উদ্ধার' },
      { id: 'wp_ghat_night', label: 'রাতের ঘাট', position: [5.4, 2.05, 7.6], lookAt: [-0.8, 0.9, 0.2], note: 'বৃষ্টি-পরবর্তী ঘাটে চায়ের আসর' },
    ],
    update: (time, dt, frameIdx, opts) => {
      // Gentle river ferry bobbing
      mooredFerry.group.position.y = -0.32 + Math.sin(time * 1.1) * 0.055;
      mooredFerry.group.rotation.z = Math.sin(time * 0.82) * 0.02;

      // Distant crossing ferry gently cruising west→east→west
      if (crossingFerry.group.visible) {
        const cx = 14 + Math.sin(time * 0.06) * 14;
        crossingFerry.group.position.x = cx;
        crossingFerry.group.position.y = -0.33 + Math.sin(time * 0.95 + 1.0) * 0.04;
      }

      // Gentle wind sway on kashful & courtyard clothesline
      kashful.update(time);
      if (activeSceneId === 'ch1_courtyard') {
        chula.update(time);
        clothesline.update(time);
      }

      // Disembarking ferry passengers walking gently off pier clear of Mahfuz's silhouette
      if (pass1.group.visible) {
        const p1 = (time * 0.14) % 1;
        pass1.group.position.set(-5.4 - p1 * 1.6, 0, 0.4 + p1 * 2.2);
        const p2 = (time * 0.11 + 0.5) % 1;
        pass2.group.position.set(-3.2 - p2 * 1.8, 0, -3.5 + p2 * 2.4);
      }

      // Subtle rescue urgency sway on Scene 1.4 family
      if (activeSceneId === 'ch1_collapse') {
        rescuerFather.group.position.x = -28.0 + Math.sin(time * 0.55) * 0.45;
        rescuerMother.group.position.z = 7.1 + Math.cos(time * 0.48) * 0.35;
        rescuerYouth.group.position.x = -26.5 + Math.sin(time * 0.65 + 1.2) * 0.55;
      }

      // Volumetric god-rays only during afternoon scenes with fog enabled
      rays.visible = opts.fogOn && (activeSceneId === 'ch1_ghat' || activeSceneId === 'ch1_erosion');

      // Multi-layer wind-angled rain: heavy in 1.4, gentle drizzle in 1.5
      if (activeSceneId === 'ch1_collapse' || opts.rainOn) {
        multiRain.update(dt, -28.5, 5.8, 'heavy');
        collapsePuddles.update(time, true);
      } else if (activeSceneId === 'ch1_ghat_night') {
        multiRain.update(dt, 1.5, 1.5, 'drizzle');
        ghatPuddles.update(time, false);
      } else {
        multiRain.update(dt, 0, 0, 'off');
      }

      // Rare, subtle distant sheet lightning pulse on Scene 1.4 (never strobe!)
      if (activeSceneId === 'ch1_collapse') {
        const cycle = time % 12.5;
        const flash =
          cycle > 9.0 && cycle < 9.38
            ? Math.sin(((cycle - 9.0) / 0.38) * Math.PI) * 1.45
            : cycle > 9.48 && cycle < 9.66
            ? Math.sin(((cycle - 9.48) / 0.18) * Math.PI) * 0.72
            : 0;
        lightningLight.intensity = flash;
      } else {
        lightningLight.intensity = 0;
      }

      // Courtyard twilight fireflies only
      if (fireflies.points.visible) {
        if (
          opts.tier === 'high' ||
          (opts.tier === 'medium' && frameIdx % 2 === 0) ||
          (opts.tier === 'low' && frameIdx % 4 === 0)
        ) {
          fireflies.update(time);
        }
      }

      // Subtle warm flicker on night lanterns
      if (activeSceneId === 'ch1_courtyard') {
        const fl = 4.6 + Math.sin(time * 6.5) * 0.25 + Math.cos(time * 11.2) * 0.15;
        courtLantern1.traverse((o) => {
          if ((o as THREE.PointLight).isPointLight) (o as THREE.PointLight).intensity = fl;
        });
      }

      river.update(time, frameIdx, opts.tier, opts.reflectionOn, opts.causticsOn);
    },
    dispose: () => {
      river.dispose();
    },
  };
}
