import * as THREE from 'three';
import type { QualityTier } from '../../game/types';
import type { ProceduralTextureBank } from '../textures';
import {
  buildCharacter,
  spawnPresetCharacter,
  type CharacterActor,
} from '../characters';
import {
  buildFireflies,
  buildHurricaneLantern,
  buildMarigoldGarland,
  buildVillageTree,
} from '../sceneProps';
import {
  buildBambooGrove,
  buildMadurMatAndTeaSet,
  buildVillageHomesteadHouse,
} from '../chapter1Props';
import {
  buildOfficialCampaignBanner,
} from '../alokitoBranding';
import {
  buildBambooCourtyardFence,
  buildBookDonationBoxes,
  buildCarpentryWorkArea,
  buildChapter3Terrain,
  buildDetailedRiceField,
  buildInaugurationRibbon,
  buildLibraryBookshelf,
  buildLibraryBuilding,
  buildMagazineSortPile,
  buildReadingCornerTable,
  buildSunlightDustMotes,
  buildVillageChildrenSet,
} from '../chapter3Props';
import type { BuiltChapterScene, StorySceneProgress } from './chapter1Scene';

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
        mat.emissiveIntensity = on ? Math.max(1.25, lightIntensity * 0.5) : 0.0;
      }
    }
  });
}

export function buildChapter3Scene(
  tex: ProceduralTextureBank,
  tier: QualityTier,
  isSoftwareGl: boolean
): BuiltChapterScene {
  const root = new THREE.Group();
  root.name = 'chapter3_scene';
  const castShadow = tier !== 'low' && !isSoftwareGl;
  const fresnel = true;

  // 1. Continuous sculpted northern-Bangladesh village terrain & golden rice paddy beds
  root.add(buildChapter3Terrain(tex));

  const riceField = buildDetailedRiceField(tex, tier);
  root.add(riceField.group);

  // 2. Bamboo-and-tin community library anchored at (-4, 0, -2)
  const libGroup = new THREE.Group();
  libGroup.position.set(-4.0, 0, -2.0);
  const libBuilt = buildLibraryBuilding(tex, { castShadow, fresnel });
  libGroup.add(libBuilt.group);

  // Progressive bookshelf pairs seated flush on verandah plinth top (y = 0.28)
  const shelvesEmptyGroup = new THREE.Group();
  const shelvesPartialGroup = new THREE.Group();
  const shelvesFullGroup = new THREE.Group();
  for (const sx of [-1.95, 1.95]) {
    const emptyShelf = buildLibraryBookshelf(tex, { fillLevel: 'empty', castShadow });
    emptyShelf.position.set(sx, 0.28, 2.52);
    shelvesEmptyGroup.add(emptyShelf);

    const partialShelf = buildLibraryBookshelf(tex, { fillLevel: 'partial', castShadow });
    partialShelf.position.set(sx, 0.28, 2.52);
    shelvesPartialGroup.add(partialShelf);

    const fullShelf = buildLibraryBookshelf(tex, { fillLevel: 'full', castShadow });
    fullShelf.position.set(sx, 0.28, 2.52);
    shelvesFullGroup.add(fullShelf);
  }
  shelvesPartialGroup.visible = false;
  shelvesFullGroup.visible = false;
  libGroup.add(shelvesEmptyGroup, shelvesPartialGroup, shelvesFullGroup);

  // Reading study corner table + open heart-diagram science book + scholarship form
  const readingCorner = buildReadingCornerTable(tex);
  readingCorner.group.position.set(1.55, 0.28, 3.35);
  libGroup.add(readingCorner.group);

  // Single realistic hurricane lantern on corner of study table (OFF during day, warm amber pool in 3.4 night!)
  const lantern = buildHurricaneLantern(tex, true);
  lantern.position.set(1.12, 0.87, 3.22);
  libGroup.add(lantern);

  // Magazine sorting pile for Sohel's trust-repair beat (3.1b) & 3.6 SOHEL_REPAIRED corner
  const magazineCorner = buildMagazineSortPile();
  magazineCorner.position.set(-2.35, 0.28, 3.45);
  magazineCorner.visible = false;
  libGroup.add(magazineCorner);

  // Opening-day celebratory dressings (marigold garland, official Alokito banner, crimson ribbon)
  const openingDressGroup = new THREE.Group();
  openingDressGroup.name = 'ch3_opening_ceremony_dressing';

  const garland = buildMarigoldGarland(4.6, 0.34, 18, true);
  garland.position.set(0, 2.66, 4.45);
  openingDressGroup.add(garland);

  const officialInaugurationBanner = buildOfficialCampaignBanner({
    width: 2.86,
    height: 0.64,
    tagline: 'আলোকিত লালমনিরহাট · একটি গ্রাম, একটি লাইব্রেরি',
    headline: 'গ্রামীণ পাঠাগার উদ্বোধন',
    subline: 'একটি মেয়ে যদি পড়ে, পুরো পাড়া জানে',
    withPoles: false,
  });
  // Hung cleanly inside the wide clear span (3.1m) between inner verandah posts below the permanent signboard
  officialInaugurationBanner.position.set(0, 2.26, 4.46);
  openingDressGroup.add(officialInaugurationBanner);

  const ceremonyRibbon = buildInaugurationRibbon(2.96);
  ceremonyRibbon.position.set(0, 0.28, 4.42);
  openingDressGroup.add(ceremonyRibbon);
  openingDressGroup.visible = false;
  libGroup.add(openingDressGroup);

  root.add(libGroup);

  // 3. Courtyard progressive task props (visible as tasks unlock or during opening day)
  const emptyBoxes = buildBookDonationBoxes(tex, false);
  emptyBoxes.position.set(-5.7, 0, 3.25);
  root.add(emptyBoxes);

  const filledBoxes = buildBookDonationBoxes(tex, true);
  filledBoxes.position.set(-5.7, 0, 3.25);
  filledBoxes.visible = false;
  root.add(filledBoxes);

  const carpentryArea = buildCarpentryWorkArea(tex);
  carpentryArea.position.set(-7.3, 0, 3.7);
  carpentryArea.visible = false;
  root.add(carpentryArea);

  const readingCircleGroup = new THREE.Group();
  readingCircleGroup.position.set(-1.35, 0, 4.45);
  const madurSet = buildMadurMatAndTeaSet(tex, 2.6, 1.95, false);
  madurSet.rotation.y = 0.2;
  readingCircleGroup.add(madurSet);
  const childrenSet = buildVillageChildrenSet(tex.contactShadow, tier);
  childrenSet.readingCircleGroup.position.set(0, 0, 0);
  readingCircleGroup.add(childrenSet.readingCircleGroup);
  readingCircleGroup.visible = false;
  root.add(readingCircleGroup);

  // Peeking children (3.1) + clean-dressed ceremony children (3.6)
  childrenSet.peekingGroup.position.set(-4.0, 0, -2.0);
  root.add(childrenSet.peekingGroup);

  childrenSet.ceremonyRowGroup.position.set(-1.6, 0, 5.25);
  childrenSet.ceremonyRowGroup.rotation.y = -0.25;
  childrenSet.ceremonyRowGroup.visible = false;
  root.add(childrenSet.ceremonyRowGroup);

  // 4. Courtyard bamboo fence & surrounding rural Lalmonirhat village homesteads & foliage
  const westFence = buildBambooCourtyardFence(7.2);
  westFence.rotation.y = Math.PI / 2;
  westFence.position.set(-8.9, 0, 1.8);
  const northFence = buildBambooCourtyardFence(7.8);
  northFence.position.set(-4.2, 0, -5.6);
  root.add(westFence, northFence);

  const neighborHouse1 = buildVillageHomesteadHouse(tex, {
    width: 4.8,
    depth: 3.6,
    height: 2.3,
    tinColor: 0xb7c2be,
    castShadow,
    fresnel,
  });
  neighborHouse1.position.set(-16.5, 0, -8.5);
  neighborHouse1.rotation.y = 0.35;

  const neighborHouse2 = buildVillageHomesteadHouse(tex, {
    width: 4.4,
    depth: 3.3,
    height: 2.2,
    tinColor: 0xc7bab0,
    castShadow,
    fresnel,
  });
  neighborHouse2.position.set(-18.2, 0, 6.2);
  neighborHouse2.rotation.y = 1.1;

  const distantFarmHouse = buildVillageHomesteadHouse(tex, {
    width: 4.5,
    depth: 3.4,
    height: 2.2,
    tinColor: 0xc2cbc7,
    castShadow: false,
    fresnel,
  });
  distantFarmHouse.position.set(27.5, 0, -16.0);
  distantFarmHouse.rotation.y = -0.6;
  root.add(neighborHouse1, neighborHouse2, distantFarmHouse);

  const groveNorth = buildBambooGrove(tier === 'low' ? 10 : 18, fresnel);
  groveNorth.position.set(-11.5, 0, -11.5);
  const groveEast = buildBambooGrove(tier === 'low' ? 8 : 16, fresnel);
  groveEast.position.set(22.5, 0, -18.5);
  root.add(groveNorth, groveEast);

  [
    [-13.5, 0, -4.5, 1.15],
    [-14.2, 0, 8.8, 1.05],
    [-5.8, 0, -12.8, 1.25],
    [3.5, 0, -14.5, 1.2],
    [13.5, 0, -18.5, 1.18],
    [29.5, 0, 4.5, 1.1],
    [-21.5, 0, -1.5, 1.3],
    [6.8, 0, 12.2, 1.08],
  ].forEach(([x, y, z, s]) => {
    const tree = buildVillageTree(s, fresnel, true, castShadow);
    tree.position.set(x, y, z);
    root.add(tree);
  });

  // Atmospheric particles (dust motes for morning sunbeams, fireflies ONLY at night)
  const dustMotes = buildSunlightDustMotes(tier === 'low' ? 14 : 28);
  dustMotes.points.position.set(-3.2, 0.2, 1.8);
  root.add(dustMotes.points);

  const fireflies = buildFireflies(tier === 'low' ? 14 : 30, [22, 3.0, 18]);
  fireflies.points.position.set(-2.5, 0, 1.5);
  fireflies.points.visible = false;
  root.add(fireflies.points);

  // 5. Realistic fictional composite characters (only Alokito volunteers wear red vests!)
  const mahfuz = spawnPresetCharacter('mahfuz', [-5.35, 0, 3.85], 0.42, tex.contactShadow, fresnel, castShadow, {
    uniform: 'alokito_red_vest',
    shirtUnderColor: 0xf4f1ea,
    gesture: 'talk',
  });
  const minhaj = spawnPresetCharacter('minhaj', [-3.75, 0.28, 1.78], 0.12, tex.contactShadow, fresnel, castShadow, {
    gesture: 'talk',
  });
  const minhajCut = spawnPresetCharacter('minhaj', [-3.65, 0.28, 2.08], 0.15, tex.contactShadow, fresnel, castShadow, {
    holdingScissors: true,
    gesture: 'cut_ribbon',
  });
  minhajCut.group.visible = false;

  const tania = spawnPresetCharacter('tania', [-2.55, 0, 3.3], -0.45, tex.contactShadow, fresnel, castShadow, {
    holdingNotebook: true,
    gesture: 'idle',
  });
  const taniaStudy = spawnPresetCharacter('tania', [-1.88, 0.28, 1.48], -0.82, tex.contactShadow, fresnel, castShadow, {
    holdingScienceBook: true,
    gesture: 'read',
  });
  taniaStudy.group.visible = false;

  const taniaMother = spawnPresetCharacter('tania_mother', [-4.15, 0.28, 2.38], 0.75, tex.contactShadow, fresnel, castShadow);
  taniaMother.group.visible = false;

  const taniaFather = spawnPresetCharacter('tania_father', [7.75, 0.12, 0.95], -1.2, tex.contactShadow, fresnel, castShadow, {
    holdingSickle: true,
  });
  const taniaFatherLaugh = spawnPresetCharacter('tania_father', [7.75, 0.12, 0.95], -1.2, tex.contactShadow, fresnel, castShadow, {
    holdingSickle: true,
    sickleUpsideDown: true,
    gesture: 'talk',
  });
  taniaFatherLaugh.group.visible = false;

  const habib = spawnPresetCharacter('habib', [0.35, 0, 4.15], -1.95, tex.contactShadow, fresnel, castShadow, {
    gesture: 'idle',
  });
  habib.group.visible = false;

  const rafiq = spawnPresetCharacter('rafiq', [-5.1, 0, 3.55], 0.35, tex.contactShadow, fresnel, castShadow, {
    holdingNotebook: true,
  });
  rafiq.group.visible = false;

  const sohel = spawnPresetCharacter('sohel', [-6.25, 0.28, 1.2], 0.55, tex.contactShadow, fresnel, castShadow, {
    gesture: 'prepare',
  });
  sohel.group.visible = false;

  // 2 additional Alokito volunteers in official red vests + white shirts (respectful varied composite appearance)
  const vol1 = buildCharacter(
    {
      key: 'ch3_vol1',
      label: 'স্বেচ্ছাসেবী',
      skin: 0x996948,
      topColor: 0xf4f1ea,
      bottomColor: 0x2a333d,
      shirtUnderColor: 0xf4f1ea,
      style: 'youth',
      uniform: 'alokito_red_vest',
      height: 1.68,
      gesture: 'prepare',
      position: [-7.35, 0, 3.55],
      rotationY: 0.65,
      fabricSet: tex.fabric,
    },
    tex.contactShadow,
    fresnel,
    castShadow
  );
  const vol2 = buildCharacter(
    {
      key: 'ch3_vol2',
      label: 'স্বেচ্ছাসেবী',
      skin: 0xa87654,
      topColor: 0xebe6db,
      bottomColor: 0xe3dac9,
      shirtUnderColor: 0xf4f1ea,
      style: 'saree',
      uniform: 'alokito_red_vest',
      height: 1.58,
      gesture: 'talk',
      position: [-0.85, 0, 2.95],
      rotationY: -0.65,
      fabricSet: tex.fabric,
    },
    tex.contactShadow,
    fresnel,
    castShadow
  );

  // Respectful gathered villagers for Opening Day (modest sarees & panjabis, NO red vests)
  const villagerGroup = new THREE.Group();
  const villagerActors: CharacterActor[] = [
    buildCharacter(
      {
        key: 'ch3_vil_1',
        label: 'গ্রামবাসী',
        skin: 0x8f6043,
        topColor: 0xc9bfa8,
        bottomColor: 0x3b4d42,
        style: 'elder',
        hasBeard: true,
        height: 1.65,
        position: [1.35, 0, 4.9],
        rotationY: -1.1,
        fabricSet: tex.fabric,
      },
      tex.contactShadow,
      fresnel,
      castShadow
    ),
    buildCharacter(
      {
        key: 'ch3_vil_2',
        label: 'গ্রামবাসী',
        skin: 0x9b6a48,
        topColor: 0x5c755e,
        bottomColor: 0x415442,
        style: 'saree',
        height: 1.56,
        position: [-7.05, 0, 5.1],
        rotationY: 0.9,
        fabricSet: tex.fabric,
      },
      tex.contactShadow,
      fresnel,
      castShadow
    ),
    buildCharacter(
      {
        key: 'ch3_vil_3',
        label: 'গ্রামবাসী',
        skin: 0xa2704e,
        topColor: 0x6f5a46,
        bottomColor: 0x2f353d,
        style: 'panjabi',
        height: 1.69,
        position: [2.1, 0, 5.8],
        rotationY: -1.25,
        fabricSet: tex.fabric,
      },
      tex.contactShadow,
      fresnel,
      castShadow
    ),
  ];
  villagerActors.forEach((v) => villagerGroup.add(v.group));
  villagerGroup.visible = false;
  root.add(villagerGroup);

  const actors: CharacterActor[] = [
    mahfuz,
    minhaj,
    minhajCut,
    tania,
    taniaStudy,
    taniaMother,
    taniaFather,
    taniaFatherLaugh,
    habib,
    rafiq,
    sohel,
    vol1,
    vol2,
    ...villagerActors,
  ];
  [
    mahfuz,
    minhaj,
    minhajCut,
    tania,
    taniaStudy,
    taniaMother,
    taniaFather,
    taniaFatherLaugh,
    habib,
    rafiq,
    sohel,
    vol1,
    vol2,
  ].forEach((a) => root.add(a.group));

  // Track dynamic story state for live visual progression
  let curProgress: StorySceneProgress = {
    sceneId: 'ch3_library',
    shotId: 'library_empty',
    nodeId: 'ch3_1_start',
    allocatedTasks: [],
    flags: {},
    vars: {},
  };

  const applyProgress = (p: StorySceneProgress) => {
    curProgress = p;
    const isNight = p.sceneId === 'ch3_library_night';
    const isRice = p.sceneId === 'ch3_rice_field';
    const isOpen = p.sceneId === 'ch3_library_open';
    const isArrival = p.nodeId.startsWith('ch3_1_');
    const isAlloc = p.nodeId === 'ch3_2_allocate';
    const isTaniaMeet = p.nodeId.startsWith('ch3_3_');
    const isHabibCheck = p.nodeId === 'ch3_5_habib';
    const isLaugh = p.nodeId === 'ch3_5_laugh';
    const isEmptyDoor = p.nodeId === 'ch3_6_end_empty';

    const tasks = new Set(p.allocatedTasks);
    const shelvesDone = tasks.has('task_shelves') || (p.vars.L ?? 0) >= 3 || isOpen;
    const booksDone = tasks.has('task_books') || (p.vars.L ?? 0) >= 4 || isOpen;
    const circleDone = tasks.has('task_circle') || isOpen;

    // 1. Lighting & atmosphere contrast (lantern + fireflies ONLY active at night!)
    setLampActive(lantern, isNight, 4.4);
    libBuilt.verandahLight.intensity = isNight ? 1.85 : 0;
    libBuilt.interiorWarmMat.emissiveIntensity = isNight ? 0.34 : 0;
    fireflies.points.visible = isNight;
    dustMotes.points.visible = !isNight && !isRice;

    // 2. Library progression props
    if (isOpen) {
      shelvesEmptyGroup.visible = false;
      shelvesPartialGroup.visible = false;
      shelvesFullGroup.visible = true;
    } else if (shelvesDone || booksDone || !isArrival) {
      shelvesEmptyGroup.visible = false;
      shelvesPartialGroup.visible = true;
      shelvesFullGroup.visible = false;
    } else {
      shelvesEmptyGroup.visible = true;
      shelvesPartialGroup.visible = false;
      shelvesFullGroup.visible = false;
    }

    emptyBoxes.visible = isArrival && !booksDone;
    filledBoxes.visible = booksDone || isOpen || (!isArrival && !isAlloc);
    carpentryArea.visible = tasks.has('task_shelves') || (isOpen && !isNight);
    readingCircleGroup.visible = circleDone && !isNight && !isArrival;
    readingCorner.scholarSheet.visible = Boolean(p.flags.TANIA_SCHOLAR);

    // Peeking children appear only at initial 3.1 arrival
    childrenSet.peekingGroup.visible = isArrival;

    // Opening day dressings & celebratory crowd
    openingDressGroup.visible = isOpen;
    childrenSet.ceremonyRowGroup.visible = isOpen;
    villagerGroup.visible = isOpen;

    // 3. Conditional characters & scene placements
    rafiq.group.visible =
      Boolean(p.flags.RAFIQ_RESOLVED) && (p.nodeId === 'ch3_1_rafiq_check' || isArrival || isAlloc || isOpen);

    const showSohel =
      p.nodeId === 'ch3_1_sohel_repair_check' || (isOpen && Boolean(p.flags.SOHEL_REPAIRED));
    sohel.group.visible = showSohel;
    magazineCorner.visible = showSohel;

    minhaj.group.visible = !isOpen && !isRice;
    if (isNight) {
      minhaj.group.position.set(-5.05, 0.28, 1.42);
      minhaj.group.rotation.y = 0.65;
    } else {
      minhaj.group.position.set(-3.75, 0.28, 1.78);
      minhaj.group.rotation.y = 0.12;
    }
    minhajCut.group.visible = isOpen;

    // Volunteers wear red vests at library courtyard
    vol1.group.visible = !isNight && !isRice;
    vol2.group.visible = !isNight && !isRice;
    mahfuz.group.visible = !isRice || isHabibCheck;

    // Tania positions & visibility by scene beat
    tania.group.visible = false;
    taniaStudy.group.visible = false;
    if (isTaniaMeet) {
      tania.group.position.set(-2.85, 0.28, 2.1);
      tania.group.rotation.y = -0.35;
      tania.group.visible = true;
    } else if (isNight) {
      taniaStudy.group.position.set(-1.92, 0.28, 1.48);
      taniaStudy.group.rotation.y = 0.25;
      taniaStudy.group.visible = true;
    } else if (isRice && !isHabibCheck) {
      // Positioned cleanly between library footpath and golden rice field
      tania.group.position.set(5.1, 0, 2.45);
      tania.group.rotation.y = 0.85;
      tania.group.visible = true;
    } else if (isOpen && !isEmptyDoor) {
      taniaStudy.group.position.set(-2.35, 0, 3.48);
      taniaStudy.group.rotation.y = 0.12;
      taniaStudy.group.visible = true;
    }

    taniaMother.group.visible = isNight;

    // Tania's father: on rice field bund in 3.5, or warmly beside Tania in 3.6 good/flame endings
    taniaFather.group.visible = false;
    taniaFatherLaugh.group.visible = false;
    if (isRice && !isHabibCheck) {
      if (isLaugh) {
        taniaFatherLaugh.group.position.set(7.75, 0.12, 0.95);
        taniaFatherLaugh.group.rotation.y = -1.2;
        taniaFatherLaugh.group.visible = true;
      } else {
        taniaFather.group.position.set(7.75, 0.12, 0.95);
        taniaFather.group.rotation.y = -1.2;
        taniaFather.group.visible = true;
      }
    } else if (isOpen && !isEmptyDoor && (p.nodeId === 'ch3_6_end_lamp' || p.nodeId === 'ch3_6_end_flame' || p.flags.FATHER_AGREED)) {
      taniaFather.group.position.set(-1.45, 0, 3.65);
      taniaFather.group.rotation.y = -0.18;
      taniaFather.group.visible = true;
    }

    // Habib Ali visits during ch3_5_habib (which uses sceneId ch3_rice_field + shot library_opening) and stays in 3.6 if HABIB_VISIT
    habib.group.visible = isHabibCheck || (isOpen && Boolean(p.flags.HABIB_VISIT));
  };

  applyProgress(curProgress);

  return {
    root,
    actors,
    shots: {
      library_empty: { pos: [-0.8, 2.45, 9.8], look: [-4.0, 1.25, 1.4], preset: 'library_morning' },
      library_shelves: { pos: [-3.2, 2.45, 9.2], look: [-3.95, 0.95, 1.2], preset: 'library_morning' },
      library_tania: { pos: [-0.8, 1.92, 7.0], look: [-2.85, 0.78, 1.9], preset: 'golden_afternoon' },
      library_lantern: { pos: [-0.45, 1.62, 4.95], look: [-2.85, 1.05, 1.35], preset: 'library_lantern_night' },
      rice_field: { pos: [2.4, 2.25, 7.6], look: [8.4, 0.95, 0.2], preset: 'rice_field_morning' },
      library_opening: { pos: [-0.35, 2.55, 10.6], look: [-3.45, 1.5, 2.0], preset: 'marigold_midday' },
    },
    waypoints: [
      { id: 'wp_lib', label: 'গ্রাম্য লাইব্রেরি', position: [-0.8, 2.4, 9.6], lookAt: [-4.0, 1.35, 1.4], note: 'মিনহাজ, স্বেচ্ছাসেবী ও বইয়ের তাক' },
      { id: 'wp_lantern', label: 'পাঠচক্রের লণ্ঠন', position: [-0.5, 1.62, 5.0], lookAt: [-2.85, 1.05, 1.35], note: 'তানিয়ার পড়ার কোণ ও হারিকেন' },
      { id: 'wp_rice', label: 'ধানের মাঠ', position: [2.4, 2.25, 7.6], lookAt: [8.4, 0.95, 0.2], note: 'সোনালি ধান ও তানিয়ার বাবা' },
    ],
    setSceneContext: (sceneId: string) => {
      applyProgress({ ...curProgress, sceneId });
    },
    setStoryState: (state: StorySceneProgress) => {
      applyProgress(state);
    },
    update: (time, dt) => {
      riceField.update(time);
      if (fireflies.points.visible) {
        fireflies.update(time);
      }
      if (dustMotes.points.visible) {
        dustMotes.update(time);
      }
      // Gentle hurricane lantern flicker at night
      if (curProgress.sceneId === 'ch3_library_night') {
        const flicker = 4.2 + Math.sin(time * 9.5) * 0.28 + Math.cos(time * 16.3) * 0.14;
        lantern.traverse((child) => {
          if ((child as THREE.PointLight).isLight) {
            (child as THREE.PointLight).intensity = flicker;
          }
        });
      }
      void dt;
    },
    dispose: () => {},
  };
}
