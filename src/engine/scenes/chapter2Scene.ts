import * as THREE from 'three';
import type { QualityTier } from '../../game/types';
import type { ProceduralTextureBank } from '../textures';
import {
  buildCharacter,
  spawnPresetCharacter,
  type CharacterActor,
  type CharacterGesture,
} from '../characters';
import {
  buildFireflies,
  buildGlowBulb,
  buildVillageTree,
  createSurfaceMaterial,
} from '../sceneProps';
import {
  buildBambooGrove,
  buildClayChula,
  buildClothesline,
  buildMadurMatAndTeaSet,
  buildVillageHomesteadHouse,
} from '../chapter1Props';
import {
  buildBazaarShop,
  buildCampaignPosterBoard,
  buildHouseholdUtensils,
  buildInstancedStudentRows,
  buildKulaRiceTray,
  buildMarketDustParticles,
  buildOverheadCables,
  buildPlasticChair,
  buildRuralBicycle,
  buildRuralSchoolBuilding,
  buildUtilityPole,
  buildWoodenPrepTable,
} from '../chapter2Props';
import {
  buildFoldedVolunteerVest,
  buildOfficialCampaignBanner,
  buildRolledBannerProp,
  createOfficialPosterTexture,
} from '../alokitoBranding';
import type { BuiltChapterScene } from './chapter1Scene';

/**
 * Toggle lamp mesh + glow halo + point light cleanly (also flags userData.lampEnabled
 * so engine applyTechniqueUniforms keeps daytime lamps off!).
 */
function setLampActive(obj: THREE.Object3D | undefined, on: boolean, lightIntensity = 0): void {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.name === 'glow_sprite') {
      child.visible = on;
      child.userData.lampEnabled = on;
    } else if ((child as THREE.PointLight).isLight) {
      (child as THREE.PointLight).intensity = on ? lightIntensity : 0;
    } else if ((child as THREE.Mesh).isMesh) {
      const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (mat && 'emissiveIntensity' in mat) {
        mat.emissiveIntensity = on ? Math.max(1.2, lightIntensity * 0.45) : 0.0;
      }
    }
  });
}

function hash1(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Generates a realistic varied fictional Bangladeshi volunteer roster wearing
 * the official Alokito Lalmonirhat red volunteer vest (NO cloned appearances).
 */
function spawnVolunteerGroup(
  tex: ProceduralTextureBank,
  placements: Array<{
    pos: [number, number, number];
    rotY: number;
    gesture?: CharacterGesture;
    pose?: 'stand' | 'walk';
    withPoster?: THREE.CanvasTexture;
    female?: boolean;
  }>,
  fresnel: boolean,
  castShadow: boolean
): CharacterActor[] {
  const skins = [0x8e5f41, 0x9b6b4a, 0xa87653, 0x936344, 0xb07e5a, 0x875a3d];
  const trousers = [0x262d36, 0x363b42, 0x2e3b46, 0x3d3832, 0x222930];
  const underShirts = [0xf4f1eb, 0xebe8e0, 0xe7edf2, 0xf2eee4, 0xe8e4db];

  return placements.map((p, idx) => {
    const isFemale = Boolean(p.female);
    const height = isFemale
      ? 1.56 + hash1(idx * 17) * 0.08
      : 1.64 + hash1(idx * 13) * 0.14;
    const isElder = !isFemale && idx % 7 === 4;
    return buildCharacter(
      {
        key: `vol_${idx}`,
        label: 'স্বেচ্ছাসেবী',
        skin: skins[idx % skins.length],
        topColor: isFemale ? 0xebe4d6 : underShirts[idx % underShirts.length],
        bottomColor: isFemale ? 0xe5dcd0 : trousers[idx % trousers.length],
        shirtUnderColor: underShirts[(idx + 1) % underShirts.length],
        style: isFemale ? 'saree' : isElder ? 'elder' : idx % 3 === 0 ? 'panjabi' : 'youth',
        uniform: 'alokito_red_vest',
        hasBeard: isElder,
        height,
        pose: p.pose ?? 'stand',
        gesture: p.gesture ?? (idx % 3 === 0 ? 'talk' : idx % 3 === 1 ? 'prepare' : 'idle'),
        holdingPosterTex: p.withPoster,
        position: p.pos,
        rotationY: p.rotY,
        fabricSet: tex.fabric,
      },
      tex.contactShadow,
      fresnel,
      castShadow
    );
  });
}

export function buildChapter2Scene(
  tex: ProceduralTextureBank,
  tier: QualityTier,
  isSoftwareGl: boolean
): BuiltChapterScene {
  const root = new THREE.Group();
  root.name = 'chapter2_scene';
  const castShadow = tier !== 'low' && !isSoftwareGl;
  const fresnel = true;
  let activeSceneId = 'ch2_camp';

  // Official awareness posters shared across camp, bazaar, and school
  const posterAntiDrug = createOfficialPosterTexture('মাদককে না বলুন', 'সুস্থ তরুণ, আলোকিত ভবিষ্যৎ');
  const posterZeroTol = createOfficialPosterTexture('জিরো টলারেন্স', 'জুয়া ও অনলাইন বেটিং প্রতিরোধ');
  const posterPledge = createOfficialPosterTexture('সচেতনতার শপথ', 'আমাদের অঙ্গীকার · লালমনিরহাট');

  // ── Seamless Village Ground with Vertex-Blended Roads & Courtyards ─────────
  const groundGeo = new THREE.PlaneGeometry(110, 110, 80, 80);
  groundGeo.rotateX(-Math.PI / 2);
  const gPos = groundGeo.getAttribute('position') as THREE.BufferAttribute;
  const gColors = new Float32Array(gPos.count * 3);
  const colGrass = new THREE.Color(0x526b3d);
  const colEarth = new THREE.Color(0x988062);
  const colRoad = new THREE.Color(0xb29873);
  const colCourt = new THREE.Color(0x8e7455);
  const cTmp = new THREE.Color();

  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    const z = gPos.getZ(i);
    // Bazaar dirt road strip along X ~ 0..4, Z ~ -12..10
    const roadDist = Math.abs(x - 1.5);
    const inRoad = z > -14 && z < 8 && roadDist < 4.5;
    const inCamp = x > -19 && x < -2.5 && z > -11 && z < 5.5;
    const inSchool = x > -32 && x < -17 && z > 17 && z < 29;
    const inHome = x > -8 && x < 3 && z > 10 && z < 21;

    cTmp.copy(colGrass);
    if (inCamp || inSchool) {
      cTmp.lerp(colCourt, 0.72);
    } else if (inHome) {
      cTmp.lerp(colEarth, 0.85);
    } else if (inRoad) {
      const f = Math.max(0, 1 - roadDist / 4.5);
      cTmp.lerp(colRoad, 0.35 + f * 0.65);
    } else {
      cTmp.lerp(colEarth, 0.25 + hash1(i) * 0.14);
    }
    gColors[i * 3] = cTmp.r;
    gColors[i * 3 + 1] = cTmp.g;
    gColors[i * 3 + 2] = cTmp.b;
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(gColors, 3));

  const groundMat = createSurfaceMaterial(tex.mud, { repeat: [18, 18], roughness: 0.94 });
  groundMat.vertexColors = true;
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  root.add(ground);

  // ── 2.1 & 2.6 — VOLUNTEER CAMP (x: -18..-3, z: -11..4) ─────────────────────
  const campGroup = new THREE.Group();
  campGroup.name = 'zone_ch2_camp';
  root.add(campGroup);

  const campHall = buildRuralSchoolBuilding(tex, {
    width: 8.6,
    depth: 4.4,
    height: 2.9,
    wallTint: 0xdcd4c0,
    tinColor: 0x99aba1,
    signTitle: 'আলোকিত লালমনিরহাট',
    signSub: 'স্বেচ্ছাসেবী শিবির · জিরো টলারেন্স',
    includeLogo: true,
    castShadow,
  });
  campHall.position.set(-10.5, 0, -6.5);
  campHall.rotation.y = 0.14;
  campGroup.add(campHall);

  // Early-morning hung official Alokito vinyl banner placed cleanly on the RIGHT courtyard flank
  // so BOTH the camp hall green signboard AND the white rally banner remain fully legible!
  const campHangingBanner = buildOfficialCampaignBanner({
    width: 4.5,
    height: 1.48,
    headline: 'জিরো টলারেন্স অভিযান',
    tagline: 'আলোকিত লালমনিরহাট : আমাদের অঙ্গীকার',
    subline: 'মাদক, অনলাইন জুয়া ও বাল্যবিবাহমুক্ত সমাজ গড়ি',
    withPoles: true,
  });
  campHangingBanner.position.set(-4.95, 2.02, -3.65);
  campHangingBanner.rotation.y = -0.34;
  campGroup.add(campHangingBanner);

  // Camp wooden prep table (tea kettle, cups, stacked official awareness posters)
  const prepTable = buildWoodenPrepTable(tex, {
    width: 2.1,
    depth: 0.9,
    withTea: true,
    posterTex: posterAntiDrug,
    castShadow,
  });
  prepTable.position.set(-7.2, 0, -0.8);
  prepTable.rotation.y = -0.3;
  campGroup.add(prepTable);

  // Dawn-only props: rolled campaign banners + folded red volunteer vest cleanly resting on table!
  const dawnPropsGroup = new THREE.Group();
  dawnPropsGroup.name = 'ch2_dawn_camp_props';
  const rolledBanner1 = buildRolledBannerProp(1.55);
  rolledBanner1.position.set(-6.9, 0.77, -0.78);
  rolledBanner1.rotation.y = 0.35;
  const rolledBanner2 = buildRolledBannerProp(1.25);
  rolledBanner2.position.set(-6.75, 0.77, -0.52);
  rolledBanner2.rotation.y = 0.18;
  const foldedVestProp = buildFoldedVolunteerVest();
  foldedVestProp.position.set(-7.62, 0.77, -0.88);
  foldedVestProp.rotation.y = 0.25;
  dawnPropsGroup.add(rolledBanner1, rolledBanner2, foldedVestProp);
  dawnPropsGroup.visible = false;
  campGroup.add(dawnPropsGroup);

  // Plastic chairs & camp noticeboard with pinned official posters
  [
    [-8.6, 0, -0.2, 0.65],
    [-9.4, 0, 0.15, 0.35],
    [-6.1, 0, -1.6, -1.1],
    [-12.2, 0, -1.0, 0.9],
  ].forEach(([cx, cy, cz, ry], i) => {
    const ch = buildPlasticChair(i % 2 === 0 ? 0x1b6e6d : 0x9c3228);
    ch.position.set(cx, cy, cz);
    ch.rotation.y = ry;
    campGroup.add(ch);
  });

  const campNoticeboard = buildCampaignPosterBoard([posterAntiDrug, posterZeroTol, posterPledge]);
  campNoticeboard.position.set(-13.6, 0, -2.0);
  campNoticeboard.rotation.y = 0.78;
  campGroup.add(campNoticeboard);

  const campMat = buildMadurMatAndTeaSet(tex, 3.8, 2.5, true);
  campMat.position.set(-11.4, 0.02, 0.8);
  campGroup.add(campMat);

  const campBike = buildRuralBicycle(0x1f272b);
  campBike.position.set(-14.6, 0, -4.6);
  campBike.rotation.y = 0.55;
  campGroup.add(campBike);

  // Core Camp Speakers in Official Red Alokito Volunteer Vests!
  const mahfuz = spawnPresetCharacter('mahfuz', [-8.3, 0, -1.0], 0.35, tex.contactShadow, fresnel, castShadow, {
    uniform: 'alokito_red_vest',
    fabricSet: tex.fabric,
    gesture: 'talk',
  });
  const shirin = spawnPresetCharacter('shirin', [-10.7, 0, -1.2], 0.25, tex.contactShadow, fresnel, castShadow, {
    uniform: 'alokito_red_vest',
    fabricSet: tex.fabric,
    shirtUnderColor: 0xf4efe4,
    gesture: 'talk',
  });
  campGroup.add(mahfuz.group, shirin.group);

  // Dawn Sohel (appears at camp dawn 2.6 alongside Mahfuz)
  const sohelDawn = spawnPresetCharacter('sohel', [-9.4, 0, -0.8], 0.55, tex.contactShadow, fresnel, castShadow, {
    uniform: 'alokito_red_vest',
    fabricSet: tex.fabric,
    gesture: 'idle',
  });
  sohelDawn.group.visible = false;
  campGroup.add(sohelDawn.group);

  // Varied Red-Vest Volunteer Group (~26 on HIGH, ~18 on MEDIUM, ~10 on LOW)
  // Several volunteers purposefully angled AWAY from camp_wide camera so exact white
  // Bengali back branding "আলোকিত লালমনিরহাট" reads naturally in documentary framing!
  const allCampVolunteerSpots: Array<{
    pos: [number, number, number];
    rotY: number;
    gesture?: CharacterGesture;
    pose?: 'stand' | 'walk';
    withPoster?: THREE.CanvasTexture;
    female?: boolean;
  }> = [
    // Foreground-mid heroes turned away so "আলোকিত লালমনিরহাট" back lettering shines clearly!
    { pos: [-7.0, 0, 1.4], rotY: 2.85, gesture: 'prepare' },
    { pos: [-8.5, 0, 1.5], rotY: 3.0, gesture: 'talk', female: true },
    { pos: [-10.1, 0, 1.85], rotY: 2.7, gesture: 'talk', withPoster: posterAntiDrug },
    // Mid-courtyard groups facing each other naturally
    { pos: [-11.8, 0, -0.3], rotY: 1.4, gesture: 'talk', female: true },
    { pos: [-12.5, 0, -0.9], rotY: 0.7, gesture: 'idle' },
    { pos: [-12.1, 0, 1.2], rotY: 2.35, gesture: 'prepare' },
    { pos: [-6.6, 0, -1.7], rotY: -1.1, gesture: 'talk' },
    { pos: [-5.6, 0, -0.8], rotY: -1.8, gesture: 'idle', female: true },
    { pos: [-7.9, 0, -2.5], rotY: -0.4, gesture: 'prepare' },
    { pos: [-13.4, 0, 0.3], rotY: 1.0, withPoster: posterZeroTol },
    // Walking / arriving volunteers (medium+)
    { pos: [-5.2, 0, 0.6], rotY: -1.2, pose: 'walk' },
    { pos: [-9.2, 0, -2.9], rotY: 0.4, gesture: 'talk' },
    { pos: [-11.4, 0, -3.1], rotY: 0.1, gesture: 'idle', female: true },
    { pos: [-13.2, 0, -3.2], rotY: 0.5, gesture: 'talk' },
    { pos: [-14.2, 0, -1.3], rotY: 1.6, gesture: 'prepare' },
    { pos: [-10.6, 0, 3.1], rotY: 2.95, pose: 'walk' },
    { pos: [-6.6, 0, 2.7], rotY: 2.55, gesture: 'talk' },
    { pos: [-12.7, 0, 2.4], rotY: 2.15, gesture: 'idle', female: true },
    // Outer ring (high tier fills to ~30 total volunteers!)
    { pos: [-14.8, 0, 0.8], rotY: 1.4, gesture: 'talk' },
    { pos: [-14.5, 0, 2.2], rotY: 2.2, gesture: 'idle' },
    { pos: [-8.0, 0, 3.0], rotY: 3.1, gesture: 'talk' },
    { pos: [-15.2, 0, -2.4], rotY: 0.9, gesture: 'prepare', female: true },
    { pos: [-5.9, 0, -1.9], rotY: -1.6, gesture: 'idle' },
    { pos: [-4.5, 0, -1.0], rotY: -1.9, gesture: 'talk' },
    { pos: [-12.0, 0, -4.0], rotY: 0.3, gesture: 'idle' },
    { pos: [-9.0, 0, -4.1], rotY: 0.2, gesture: 'talk' },
  ];
  const campVolCount = tier === 'low' ? 10 : tier === 'medium' ? 18 : allCampVolunteerSpots.length;
  const campVolunteers = spawnVolunteerGroup(tex, allCampVolunteerSpots.slice(0, campVolCount), fresnel, castShadow);
  campVolunteers.forEach((v) => campGroup.add(v.group));

  // ── 2.2 — LOCAL BAZAAR STREET (x: -4..12, z: -11..3) ───────────────────────
  const bazaarGroup = new THREE.Group();
  bazaarGroup.name = 'zone_ch2_bazaar';
  root.add(bazaarGroup);

  // Jalil's identifiable shop (story landmark)
  const jalilShop = buildBazaarShop(tex, {
    width: 4.5,
    depth: 3.4,
    height: 2.65,
    wallColor: 0xcabaa0,
    tinColor: 0x9b8f82,
    signTitle: 'জলিল স্টোর',
    signSub: 'চা · বিস্কুট · নিত্যপণ্য',
    signBg: '#1c4d3e',
    signText: '#f7e5b4',
    withSacks: true,
    withBulb: true,
    castShadow,
  });
  jalilShop.group.position.set(6.8, 0, -4.0);
  jalilShop.group.rotation.y = -Math.PI / 2;
  bazaarGroup.add(jalilShop.group);

  // Neighboring bazaar shops (grocery + tea/stationery)
  const shopNorth = buildBazaarShop(tex, {
    width: 4.0,
    depth: 3.0,
    height: 2.5,
    wallColor: 0xbcb7aa,
    tinColor: 0x8e9694,
    signTitle: 'মদিনা মুদি ভান্ডার',
    signSub: 'চাল · ডাল · তেল',
    signBg: '#7a2f26',
    signText: '#ffffff',
    withSacks: true,
    castShadow,
  });
  shopNorth.group.position.set(6.8, 0, -8.8);
  shopNorth.group.rotation.y = -Math.PI / 2;
  bazaarGroup.add(shopNorth.group);

  const shopWest = buildBazaarShop(tex, {
    width: 3.8,
    depth: 2.8,
    height: 2.4,
    wallColor: 0xc7bea9,
    tinColor: 0x999084,
    signTitle: 'ভাই ভাই স্টোর',
    signBg: '#274d6c',
    signText: '#f2f0e8',
    castShadow,
  });
  shopWest.group.position.set(-2.6, 0, -7.2);
  shopWest.group.rotation.y = Math.PI / 2;
  bazaarGroup.add(shopWest.group);

  // Utility poles & sagging overhead electrical wires framing the bazaar street
  const pole1 = buildUtilityPole();
  pole1.position.set(3.8, 0, -10.5);
  const pole2 = buildUtilityPole();
  pole2.position.set(3.8, 0, 1.5);
  const cables = buildOverheadCables(
    new THREE.Vector3(3.8, 5.6, -10.5),
    new THREE.Vector3(3.8, 5.6, 1.5),
    0.55
  );
  bazaarGroup.add(pole1, pole2, cables);

  // Parked bicycle & plastic chairs outside bazaar shops
  const bzBike = buildRuralBicycle(0x2a3136);
  bzBike.position.set(3.9, 0, -6.2);
  bzBike.rotation.y = 1.4;
  const bzChair1 = buildPlasticChair(0x1f6484);
  bzChair1.position.set(4.1, 0, -2.1);
  bzChair1.rotation.y = -1.2;
  bazaarGroup.add(bzBike, bzChair1);

  // Bazaar campaign characters
  const jalil = spawnPresetCharacter('jalil', [4.55, 0, -4.0], -Math.PI / 2, tex.contactShadow, fresnel, castShadow, {
    fabricSet: tex.fabric,
  });
  // Rafiq holding friend's glowing phone (for SEED_BETTING story beat)
  const rafiq = spawnPresetCharacter('rafiq', [2.4, 0, -1.2], -2.1, tex.contactShadow, fresnel, castShadow, {
    fabricSet: tex.fabric,
    holdingPhone: true,
  });
  bazaarGroup.add(jalil.group, rafiq.group);

  // Bazaar campaigning volunteers in official red Alokito vests (holding awareness posters)
  const bazaarVolSpots: Array<{
    pos: [number, number, number];
    rotY: number;
    gesture?: CharacterGesture;
    pose?: 'stand' | 'walk';
    withPoster?: THREE.CanvasTexture;
    female?: boolean;
  }> = [
    { pos: [1.6, 0, -4.6], rotY: 1.45, gesture: 'talk', withPoster: posterAntiDrug },
    { pos: [1.2, 0, -2.9], rotY: 2.3, gesture: 'talk' }, // angled away to show back lettering!
    { pos: [0.4, 0, -5.8], rotY: 0.7, pose: 'walk', withPoster: posterZeroTol },
    { pos: [2.8, 0, -7.2], rotY: 1.6, gesture: 'talk', female: true },
    { pos: [-0.2, 0, -3.5], rotY: 2.9, gesture: 'idle' },
  ];
  const bazaarVolunteers = spawnVolunteerGroup(
    tex,
    tier === 'low' ? bazaarVolSpots.slice(0, 3) : bazaarVolSpots,
    fresnel,
    castShadow
  );
  bazaarVolunteers.forEach((v) => bazaarGroup.add(v.group));

  // Subtle sunlit market dust motes (bright mid-morning bazaar)
  const marketDust = buildMarketDustParticles(tier === 'low' ? 20 : 48, [2.0, 1.0, -4.0], [10, 2.8, 12]);
  bazaarGroup.add(marketDust.points);

  // ── 2.3 — NIGHT TEA STALL (x: 2..11, z: 5..14) ─────────────────────────────
  const stallGroup = new THREE.Group();
  stallGroup.name = 'zone_ch2_tea_stall';
  stallGroup.position.set(6.2, 0, 7.2);
  root.add(stallGroup);

  const teaShack = buildBazaarShop(tex, {
    width: 3.8,
    depth: 2.5,
    height: 2.25,
    wallColor: 0x9b8c78,
    tinColor: 0x767470,
    signTitle: 'রাতের চায়ের দোকান',
    signBg: '#2e261f',
    signText: '#e6d3ad',
    withBulb: false,
    castShadow,
  });
  stallGroup.add(teaShack.group);

  // Intimate wooden bench + scarred table + steel tea kettle & cups
  const benchMat = createSurfaceMaterial(tex.wood, { repeat: [2, 1], color: 0x826040, roughness: 0.84 });
  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.44, 0.48), benchMat);
  bench.position.set(0, 0.22, 2.25);
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.66, 0.78), benchMat);
  table.position.set(0, 0.33, 3.05);
  stallGroup.add(bench, table);

  // Detailed aluminum rural tea kettle (body + lid + knob + handle + spout)
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xc2c8cc, metalness: 0.78, roughness: 0.25 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x26292c, roughness: 0.65 });
  const teaKettle = new THREE.Group();
  const kBody = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.125, 0.16, 12), steelMat);
  kBody.position.y = 0.08;
  const kLid = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.086, 0.032, 12), steelMat);
  kLid.position.y = 0.172;
  const kKnob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), darkMetal);
  kKnob.position.y = 0.205;
  const kHandle = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.011, 6, 12, Math.PI), darkMetal);
  kHandle.position.set(0, 0.155, 0);
  const kSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.028, 0.13, 8), steelMat);
  kSpout.position.set(0.115, 0.115, 0);
  kSpout.rotation.z = -0.78;
  teaKettle.add(kBody, kLid, kKnob, kHandle, kSpout);
  teaKettle.position.set(-0.36, 0.66, 2.98);
  teaKettle.rotation.y = 0.4;

  const teaCup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.072, 8), steelMat);
  teaCup.position.set(0.24, 0.696, 3.12);
  const biscuitJar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.19, 8),
    new THREE.MeshStandardMaterial({ color: 0xdcc088, transparent: true, opacity: 0.85, roughness: 0.22 })
  );
  biscuitJar.position.set(0.46, 0.755, 2.94);
  stallGroup.add(teaKettle, teaCup, biscuitJar);

  // Folded official red volunteer vest resting prominently on bench right beside Sohel!
  const benchFoldedVest = buildFoldedVolunteerVest();
  benchFoldedVest.position.set(0.68, 0.44, 2.26);
  benchFoldedVest.rotation.set(0.0, -0.22, 0.0);
  stallGroup.add(benchFoldedVest);

  // Single iconic hanging warm bulb on wire
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.78, 5),
    new THREE.MeshBasicMaterial({ color: 0x161616 })
  );
  cord.position.set(0, 2.04, 2.75);
  const teaBulb = buildGlowBulb(tex, 0xffc668, 0.11, 2.0, true, 5.4, 15);
  teaBulb.position.set(0, 1.66, 2.75);
  stallGroup.add(cord, teaBulb);

  // Sohel seated with tea cup communicating quiet vulnerability
  const sohel = spawnPresetCharacter('sohel', [5.9, 0, 9.45], 0.1, tex.contactShadow, fresnel, castShadow, {
    pose: 'tea',
    fabricSet: tex.fabric,
  });
  root.add(sohel.group);

  // Subtle warm moths / night fireflies strictly around the night tea bulb
  const fireflies = buildFireflies(tier === 'low' ? 6 : 12, [4.2, 1.8, 4.2], tex.glowSprite);
  fireflies.points.position.set(6.2, 1.0, 9.8);
  (fireflies.points.material as THREE.PointsMaterial).size = 0.09;
  (fireflies.points.material as THREE.PointsMaterial).opacity = 0.65;
  fireflies.points.visible = false;
  root.add(fireflies.points);

  // ── 2.4 — SCHOOL AWARENESS SESSION (shifted south-west clear of camp & home!) ──
  const schoolGroup = new THREE.Group();
  schoolGroup.name = 'zone_ch2_school';
  schoolGroup.position.set(-13.0, 0, 14.0);
  root.add(schoolGroup);

  const schoolBuilding = buildRuralSchoolBuilding(tex, {
    width: 8.8,
    depth: 4.0,
    height: 3.1,
    wallTint: 0xe3dcc9,
    tinColor: 0x8ea0a6,
    signTitle: 'আদিতমারী নিম্ন মাধ্যমিক বিদ্যালয়',
    signSub: 'সচেতনতা ও নৈতিক শিক্ষা আসর',
    includeLogo: false,
    castShadow,
  });
  schoolBuilding.position.set(-12.6, 0, 5.0);
  schoolBuilding.rotation.y = 0.08;
  schoolGroup.add(schoolBuilding);

  // Official Alokito campaign banner hung across school verandah pillars (clear of doorway!)
  const schoolBanner = buildOfficialCampaignBanner({
    width: 4.6,
    height: 1.32,
    headline: 'জিরো টলারেন্স সচেতনতা',
    tagline: 'আলোকিত লালমনিরহাট : আমাদের অঙ্গীকার',
    withPoles: false,
  });
  schoolBanner.position.set(-12.4, 2.34, 8.52);
  schoolBanner.rotation.y = 0.08;
  schoolGroup.add(schoolBanner);

  // Woven mats & seated rows of modestly dressed Bangladeshi school students
  const schoolMat1 = buildMadurMatAndTeaSet(tex, 5.2, 3.6, false);
  schoolMat1.position.set(-11.4, 0.02, 11.4);
  schoolGroup.add(schoolMat1);

  const studentSpots: Array<{ pos: [number, number, number]; rotY: number; shirt: number; skin: number }> = [];
  const rowCount = tier === 'low' ? 2 : 3;
  const colCount = tier === 'low' ? 5 : 6;
  const studentSkins = [0x9f6e4c, 0xaa7854, 0x936444, 0xb07e5b];
  for (let r = 0; r < rowCount; r++) {
    for (let c = 0; c < colCount; c++) {
      studentSpots.push({
        pos: [-13.3 + c * 0.78, 0.04, 10.6 + r * 0.92],
        rotY: Math.PI + (hash1(r * 10 + c) - 0.5) * 0.14,
        shirt: (r + c) % 3 === 0 ? 0xdde5ee : 0xedeae2,
        skin: studentSkins[(r + c) % studentSkins.length],
      });
    }
  }
  schoolGroup.add(buildInstancedStudentRows(studentSpots, tex.contactShadow));

  // Speakers conducting calm awareness dialogue in official red Alokito vests
  const shirinSchool = spawnPresetCharacter('shirin', [-12.6, 0, 9.25], 0.05, tex.contactShadow, fresnel, castShadow, {
    uniform: 'alokito_red_vest',
    fabricSet: tex.fabric,
    gesture: 'talk',
  });
  const sohelSchool = spawnPresetCharacter('sohel', [-10.9, 0, 9.35], -0.25, tex.contactShadow, fresnel, castShadow, {
    uniform: 'alokito_red_vest',
    fabricSet: tex.fabric,
    gesture: 'talk',
  });
  const rafiqSchool = spawnPresetCharacter('rafiq', [-9.1, 0, 10.9], -1.8, tex.contactShadow, fresnel, castShadow, {
    fabricSet: tex.fabric,
  });
  schoolGroup.add(shirinSchool.group, sohelSchool.group, rafiqSchool.group);

  const schoolVolunteers = spawnVolunteerGroup(
    tex,
    [
      { pos: [-14.2, 0, 9.5], rotY: 0.45, withPoster: posterPledge },
      { pos: [-8.8, 0, 9.2], rotY: -0.55, gesture: 'idle', female: true },
    ],
    fresnel,
    castShadow
  );
  schoolVolunteers.forEach((v) => schoolGroup.add(v.group));

  // ── 2.5 — SOHEL'S HOME (x: -7..2, z: 12..19) ───────────────────────────────
  const homeGroup = new THREE.Group();
  homeGroup.name = 'zone_ch2_home';
  root.add(homeGroup);

  const sohelHome = buildVillageHomesteadHouse(tex, {
    width: 4.5,
    depth: 3.4,
    height: 2.25,
    tinColor: 0x9ea5a0,
    verandah: true,
    castShadow,
    fresnel,
  });
  sohelHome.position.set(-2.5, 0, 16.5);
  sohelHome.rotation.y = Math.PI;
  homeGroup.add(sohelHome);

  // Domestic earthen courtyard details: clay chula, rice-sorting kula tray, kolshi utensils, clothesline
  const homeChula = buildClayChula(tex);
  homeChula.group.position.set(-3.7, 0, 14.0);
  const kulaTray = buildKulaRiceTray(tex);
  kulaTray.position.set(-2.5, 0.04, 13.55);
  const utensils = buildHouseholdUtensils();
  utensils.position.set(-4.35, 0, 14.5);
  const clothesline = buildClothesline();
  clothesline.group.position.set(0.6, 0, 15.2);
  clothesline.group.rotation.y = 0.65;
  homeGroup.add(homeChula.group, kulaTray, utensils, clothesline.group);

  // Low woven mora stool for Sohel's mother while sorting rice
  const moraStool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.36, 10),
    createSurfaceMaterial(tex.bamboo, { repeat: [2, 1], color: 0xb99a6a, roughness: 0.88 })
  );
  moraStool.position.set(-2.5, 0.18, 14.2);
  homeGroup.add(moraStool);

  const sohelMother = spawnPresetCharacter('sohel_mother', [-2.5, 0, 14.2], Math.PI, tex.contactShadow, fresnel, castShadow, {
    pose: 'sit',
    fabricSet: tex.fabric,
  });
  homeGroup.add(sohelMother.group);

  // ── Surrounding Trees & Bamboo Groves Framing All 4 Horizons ───────────────
  [
    [-19.2, 0, -9.5],
    [-18.8, 0, 2.5],
    [-16.5, 0, -11.5],
    [-6.5, 0, -12.0],
    [-4.8, 0, -7.8],
    [12.5, 0, -11.5],
    [12.8, 0, 1.5],
    [12.2, 0, 13.8],
    [-5.8, 0, 20.5],
    [-2.5, 0, 22.8],
    [2.4, 0, 19.6],
    [3.8, 0, 15.2],
    [-31.5, 0, 17.5],
    [-24.5, 0, 13.5],
    [-17.8, 0, 19.5],
  ].forEach(([x, y, z], i) => {
    const t = buildVillageTree(0.95 + (i % 3) * 0.18, fresnel, true, castShadow);
    t.position.set(x, y, z);
    root.add(t);
  });

  const bamboo1 = buildBambooGrove(10, fresnel);
  bamboo1.position.set(-16.8, 0, -4.5);
  const bamboo2 = buildBambooGrove(9, fresnel);
  bamboo2.position.set(-6.5, 0, 17.8);
  const bamboo3 = buildBambooGrove(10, fresnel);
  bamboo3.position.set(-5.8, 0, -11.2);
  const bamboo4 = buildBambooGrove(9, fresnel);
  bamboo4.position.set(-30.5, 0, 23.0);
  root.add(bamboo1, bamboo2, bamboo3, bamboo4);

  // Keep primary speaker actors unique for clean engine head-tracking
  const actors: CharacterActor[] = [
    mahfuz,
    shirin,
    jalil,
    rafiq,
    sohel,
    sohelMother,
    sohelDawn,
    shirinSchool,
    sohelSchool,
    rafiqSchool,
    ...campVolunteers,
    ...bazaarVolunteers,
    ...schoolVolunteers,
  ];

  // Configure lighting/visibility per active Chapter 2 scene
  const setSceneContext = (sceneId: string) => {
    activeSceneId = sceneId || 'ch2_camp';
    const isTeaNight = activeSceneId === 'ch2_tea_stall';
    const isCampDawn = activeSceneId === 'ch2_camp_dawn';
    const isBazaar = activeSceneId === 'ch2_bazaar';

    // Swap morning banner vs dawn rolled banner & folded vest at Volunteer Camp!
    campHangingBanner.visible = !isCampDawn;
    dawnPropsGroup.visible = isCampDawn;
    sohelDawn.group.visible = isCampDawn;

    // Fewer volunteers lingering quietly at dawn vs ~30 preparing in early morning
    campVolunteers.forEach((v, i) => {
      v.group.visible = isCampDawn ? i < 6 : true;
    });

    // Isolate night tea stall from daytime bazaar/camp actors so mood stays intimate & dark
    campGroup.visible = !isTeaNight;
    bazaarGroup.visible = !isTeaNight;
    schoolGroup.visible = !isTeaNight;
    homeGroup.visible = !isTeaNight;
    stallGroup.visible = true;
    sohel.group.visible = isTeaNight;

    // Night bulbs & moths STRICTLY active only at night tea stall (never in daytime!)
    setLampActive(teaBulb, isTeaNight, 5.4);
    setLampActive(jalilShop.bulb, false, 0);
    fireflies.points.visible = isTeaNight;
    marketDust.points.visible = isBazaar;
  };
  setSceneContext('ch2_camp');

  return {
    root,
    actors,
    setSceneContext,
    shots: {
      camp_wide: { pos: [-3.4, 2.75, 5.8], look: [-9.8, 1.35, -3.2], preset: 'morning_camp_haze' },
      camp_shirin: { pos: [-7.2, 1.78, 2.4], look: [-10.6, 1.25, -1.6], preset: 'morning_camp_haze' },
      bazaar_wide: { pos: [-1.8, 2.45, 4.6], look: [3.8, 1.3, -4.0], preset: 'bazaar_midmorning' },
      bazaar_jalil: { pos: [0.4, 1.72, -3.6], look: [5.0, 1.25, -4.0], preset: 'bazaar_midmorning' },
      bazaar_rafiq: { pos: [0.0, 1.65, 1.2], look: [2.4, 1.15, -1.2], preset: 'bazaar_midmorning' },
      tea_stall: { pos: [4.2, 1.78, 12.8], look: [6.2, 1.15, 8.9], preset: 'night_bulb' },
      school_session: { pos: [-17.6, 2.35, 25.4], look: [-24.2, 1.25, 21.6], preset: 'school_morning' },
      sohel_mother: { pos: [-1.2, 1.72, 10.4], look: [-2.6, 1.04, 14.5], preset: 'afternoon_home' },
      camp_dawn: { pos: [-3.8, 2.6, 5.8], look: [-9.8, 1.35, -3.2], preset: 'dawn_camp' },
    },
    waypoints: [
      { id: 'wp_camp', label: 'স্বেচ্ছাসেবী শিবির', position: [-3.4, 2.75, 5.8], lookAt: [-9.8, 1.35, -3.2], note: 'আলোকিত লালমনিরহাট শিবির ও ব্যানার' },
      { id: 'wp_bazaar', label: 'বাজারের সড়ক', position: [-1.8, 2.45, 4.6], lookAt: [3.8, 1.3, -4.0], note: 'জলিল স্টোর ও সচেতনতা অভিযান' },
      { id: 'wp_tea', label: 'রাতের চায়ের দোকান', position: [4.2, 1.78, 12.8], lookAt: [6.2, 1.15, 8.9], note: 'এক বাল্বের আলোয় সোহেল' },
      { id: 'wp_school', label: 'স্কুল সেশন', position: [-17.6, 2.35, 25.4], lookAt: [-24.2, 1.25, 21.6], note: 'ছাত্রদের সঙ্গে সচেতনতা বৈঠক' },
      { id: 'wp_home', label: 'সোহেলের বাড়ি', position: [-1.2, 1.72, 10.4], lookAt: [-2.6, 1.04, 14.5], note: 'চাল বাছাই ও মাটির চুলা' },
      { id: 'wp_camp_dawn', label: 'শিবিরে ভোর', position: [-3.8, 2.6, 5.8], lookAt: [-9.8, 1.35, -3.2], note: 'গোটানো ব্যানার ও ভোরের আলো' },
    ],
    update: (time) => {
      if (activeSceneId === 'ch2_tea_stall') {
        fireflies.update(time);
        teaBulb.rotation.z = Math.sin(time * 1.5) * 0.035;
      }
      if (activeSceneId === 'ch2_bazaar') {
        marketDust.update(time);
      }
      if (activeSceneId === 'ch2_home') {
        homeChula.update(time);
        clothesline.update(time);
      }
    },
    dispose: () => {},
  };
}
