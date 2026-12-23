import * as THREE from 'three';
import { applyFresnelAndSSS } from './shaders';
import type { MaterialTextureSet } from './textures';
import {
  VOLUNTEER_VEST_RED,
  VOLUNTEER_VEST_RED_DARK,
  getSharedVolunteerVestTextures,
} from './alokitoBranding';
import { buildHarvestSickle } from './chapter3Props';

/**
 * Upgraded rural northern-Bangladesh documentary character builder.
 * All characters remain respectful fictional composites (no real likenesses).
 * Backward-compatible with Chapters 2–5 while adding realistic proportions,
 * regional attire (lungi, panjabi, saree with anchol & paar, field vest),
 * subtle stylized eyes with blinking, articulated limbs, and poses:
 * 'stand' | 'sit' | 'carry' | 'tea' | 'walk'.
 */

export type CharacterPose = 'stand' | 'sit' | 'carry' | 'tea' | 'walk';

export type CharacterGesture = 'idle' | 'talk' | 'prepare' | 'fold' | 'read' | 'cut_ribbon';

export interface CharacterConfig {
  key: string;
  label: string;
  skin: number;
  topColor: number;
  bottomColor: number;
  accentColor?: number;
  hairColor?: number;
  style?: 'panjabi' | 'saree' | 'vest' | 'youth' | 'elder' | 'school';
  uniform?: 'alokito_red_vest';
  height?: number;
  pose?: CharacterPose;
  gesture?: CharacterGesture;
  hasBeard?: boolean;
  hasGamchha?: boolean;
  holdingPhone?: boolean;
  holdingPosterTex?: THREE.CanvasTexture;
  holdingSickle?: boolean;
  sickleUpsideDown?: boolean;
  holdingNotebook?: boolean;
  holdingScienceBook?: boolean;
  holdingScissors?: boolean;
  shirtUnderColor?: number;
  position?: [number, number, number];
  rotationY?: number;
  fabricSet?: MaterialTextureSet;
}

export interface CharacterActor {
  key: string;
  label: string;
  group: THREE.Group;
  headGroup: THREE.Group;
  torso: THREE.Mesh;
  baseY: number;
  phase: number;
  targetYaw: number;
  pose: CharacterPose;
  updatePose?: (time: number, dt: number, isSpeaking: boolean) => void;
}

export const CHARACTER_PRESETS: Record<
  string,
  Omit<CharacterConfig, 'position' | 'rotationY' | 'fabricSet'>
> = {
  mahfuz: {
    key: 'mahfuz',
    label: 'মাহফুজ',
    skin: 0xa1704d,
    topColor: 0x1d5d3f,
    bottomColor: 0x2b353e,
    accentColor: 0xdba948,
    style: 'vest',
    height: 1.72,
  },
  filmmaker: {
    key: 'filmmaker',
    label: 'নির্মাতা',
    skin: 0xab7855,
    topColor: 0x4b5b63,
    bottomColor: 0x2e3136,
    accentColor: 0x8b6a48,
    style: 'panjabi',
    height: 1.71,
  },
  shirin: {
    key: 'shirin',
    label: 'শিরিন আপা',
    skin: 0xad7a57,
    topColor: 0x206546,
    bottomColor: 0xe3dac6,
    accentColor: 0xdca944,
    style: 'saree',
    height: 1.61,
  },
  sohel: {
    key: 'sohel',
    label: 'সোহেল',
    skin: 0x9e6c4a,
    topColor: 0x3b5f70,
    bottomColor: 0x273038,
    accentColor: 0xd19c38,
    style: 'youth',
    height: 1.7,
  },
  sohel_mother: {
    key: 'sohel_mother',
    label: 'সোহেলের মা',
    skin: 0x986847,
    topColor: 0x85463a,
    bottomColor: 0x623027,
    accentColor: 0xc9a57e,
    style: 'saree',
    height: 1.56,
  },
  abdul_karim: {
    key: 'abdul_karim',
    label: 'আব্দুল করিম',
    skin: 0x885c40,
    topColor: 0xd6cfc0,
    bottomColor: 0x3e5266,
    accentColor: 0xe3ddd0,
    style: 'elder',
    hasBeard: true,
    hasGamchha: true,
    height: 1.62,
  },
  nurjahan: {
    key: 'nurjahan',
    label: 'নূরজাহান বেগম',
    skin: 0x9b6a49,
    topColor: 0x546854,
    bottomColor: 0x3f4e3f,
    accentColor: 0xcfb68e,
    style: 'saree',
    height: 1.58,
  },
  rafiq: {
    key: 'rafiq',
    label: 'রফিক',
    skin: 0xa87552,
    topColor: 0xb0633e,
    bottomColor: 0x2f4354,
    style: 'youth',
    height: 1.52,
  },
  habib: {
    key: 'habib',
    label: 'হাবিব আলী',
    skin: 0x906244,
    topColor: 0xbfb39a,
    bottomColor: 0x3c4e41,
    accentColor: 0x8b4634,
    style: 'elder',
    hasBeard: true,
    hasGamchha: true,
    height: 1.68,
  },
  jalil: {
    key: 'jalil',
    label: 'জলিল',
    skin: 0x936344,
    topColor: 0x6b5442,
    bottomColor: 0x353940,
    style: 'panjabi',
    height: 1.67,
  },
  minhaj: {
    key: 'minhaj',
    label: 'মিনহাজ',
    skin: 0xa4714f,
    topColor: 0x2c5a54,
    bottomColor: 0x2d2c2b,
    accentColor: 0xdcc07b,
    style: 'panjabi',
    height: 1.71,
  },
  tania: {
    key: 'tania',
    label: 'তানিয়া',
    skin: 0xb07f5c,
    topColor: 0x2d6799,
    bottomColor: 0xeeebe2,
    accentColor: 0xdfb04a,
    style: 'school',
    height: 1.48,
  },
  tania_mother: {
    key: 'tania_mother',
    label: 'তানিয়ার মা',
    skin: 0x996948,
    topColor: 0x73434f,
    bottomColor: 0x562f38,
    style: 'saree',
    height: 1.56,
  },
  tania_father: {
    key: 'tania_father',
    label: 'তানিয়ার বাবা',
    skin: 0x8c5e41,
    topColor: 0xb29d74,
    bottomColor: 0x3c4a39,
    style: 'elder',
    hasBeard: true,
    height: 1.69,
  },
  rina: {
    key: 'rina',
    label: 'রিনা',
    skin: 0xab7854,
    topColor: 0x387467,
    bottomColor: 0xe2ddd0,
    accentColor: 0xcf8056,
    style: 'school',
    height: 1.54,
  },
  anwar: {
    key: 'anwar',
    label: 'আনোয়ার',
    skin: 0x8c5d3f,
    topColor: 0x9d8667,
    bottomColor: 0x363c42,
    style: 'panjabi',
    height: 1.7,
  },
  salma: {
    key: 'salma',
    label: 'সালমা ম্যাডাম',
    skin: 0xa87652,
    topColor: 0x2d586e,
    bottomColor: 0xe4d5ba,
    style: 'saree',
    height: 1.6,
  },
  headmaster: {
    key: 'headmaster',
    label: 'প্রধান শিক্ষক',
    skin: 0x926548,
    topColor: 0xdad3c3,
    bottomColor: 0x2d333b,
    style: 'panjabi',
    hasBeard: true,
    height: 1.7,
  },
  parveen: {
    key: 'parveen',
    label: 'পারভীন',
    skin: 0xad7a57,
    topColor: 0x844d33,
    bottomColor: 0xe9e0d0,
    style: 'saree',
    height: 1.6,
  },
  parveen_father: {
    key: 'parveen_father',
    label: 'পারভীনের বাবা',
    skin: 0x8b5d40,
    topColor: 0xc4bcaa,
    bottomColor: 0x485846,
    style: 'elder',
    hasBeard: true,
    height: 1.66,
  },
  sabur: {
    key: 'sabur',
    label: 'সবুর',
    skin: 0x8a5b3d,
    topColor: 0x677547,
    bottomColor: 0x3c4733,
    style: 'panjabi',
    height: 1.68,
  },
  agronomist: {
    key: 'agronomist',
    label: 'কৃষিবিদ',
    skin: 0xa57452,
    topColor: 0x22613d,
    bottomColor: 0x2b333c,
    accentColor: 0xdba948,
    style: 'vest',
    height: 1.72,
  },
  groom_father: {
    key: 'groom_father',
    label: 'বরের বাবা',
    skin: 0x8e6144,
    topColor: 0xd9cfb8,
    bottomColor: 0x574335,
    style: 'panjabi',
    height: 1.69,
  },
  groom: {
    key: 'groom',
    label: 'বর',
    skin: 0xa47250,
    topColor: 0xe5dbc3,
    bottomColor: 0x82402f,
    accentColor: 0xdfa038,
    style: 'panjabi',
    height: 1.72,
  },
  bride: {
    key: 'bride',
    label: 'কনে',
    skin: 0xaf7f5b,
    topColor: 0x9c3434,
    bottomColor: 0x802525,
    accentColor: 0xe2b346,
    style: 'saree',
    height: 1.58,
  },
  rina_mother: {
    key: 'rina_mother',
    label: 'রিনার মা',
    skin: 0x996948,
    topColor: 0x7c5b48,
    bottomColor: 0x5c4234,
    accentColor: 0xd1b794,
    style: 'saree',
    height: 1.56,
  },
  bride_mother: {
    key: 'bride_mother',
    label: 'কনের মা',
    skin: 0xa2714f,
    topColor: 0x1f6343,
    bottomColor: 0xd9a845,
    accentColor: 0xe6c873,
    style: 'saree',
    height: 1.58,
  },
};

function makeFabricMaterial(
  color: number,
  roughness: number,
  fabricSet?: MaterialTextureSet
): THREE.MeshStandardMaterial {
  if (!fabricSet) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.0 });
  }
  const nMap = fabricSet.normalMap.clone();
  nMap.repeat.set(3, 3);
  nMap.wrapS = THREE.RepeatWrapping;
  nMap.wrapT = THREE.RepeatWrapping;
  nMap.userData = { cloned: true };
  nMap.needsUpdate = true;

  const mat = new THREE.MeshStandardMaterial({
    color,
    normalMap: nMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness,
    metalness: 0.0,
  });
  mat.userData = { baseNormalScale: 0.32, baseRoughness: roughness };
  return mat;
}

export function buildCharacter(
  cfg: CharacterConfig,
  contactShadowTex: THREE.CanvasTexture,
  fresnelEnabled: boolean,
  castShadow: boolean
): CharacterActor {
  const s = (cfg.height ?? 1.66) / 1.66;
  const pose: CharacterPose = cfg.pose ?? 'stand';
  const group = new THREE.Group();
  group.name = `char_${cfg.key}`;
  group.userData.speakerKey = cfg.key;
  group.userData.label = cfg.label;

  const skinMat = new THREE.MeshStandardMaterial({
    color: cfg.skin,
    roughness: 0.64,
    metalness: 0.02,
  });
  const isRedVest = cfg.uniform === 'alokito_red_vest';
  const topMat = makeFabricMaterial(cfg.topColor, 0.9, cfg.fabricSet);
  const bottomMat = makeFabricMaterial(cfg.bottomColor, 0.93, cfg.fabricSet);
  const hairMat = new THREE.MeshStandardMaterial({
    color: cfg.hairColor ?? (cfg.style === 'elder' ? 0xb5b7ba : 0x1c1816),
    roughness: 0.88,
    metalness: 0.0,
  });
  const sandalMat = new THREE.MeshStandardMaterial({ color: 0x362a20, roughness: 0.88 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e1915, roughness: 0.35 });
  const shirtUnderMat = makeFabricMaterial(
    cfg.shirtUnderColor ?? (isRedVest ? 0xf2efe9 : 0xd5cec0),
    0.9,
    cfg.fabricSet
  );

  // Subtle documentary rim + warm skin translucency
  applyFresnelAndSSS(topMat, {
    rimColor: 0xffe4b8,
    rimStrength: 0.22,
    rimPower: 3.1,
    fresnelEnabled,
    tag: 'char_top',
  });
  applyFresnelAndSSS(skinMat, {
    rimColor: 0xffd7a8,
    rimStrength: 0.16,
    rimPower: 3.2,
    sssColor: 0xd96e4a,
    sssStrength: 0.14,
    fresnelEnabled,
    tag: 'char_skin',
  });

  // 1. Contact shadow disc (Technique 04 AO grounding)
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(pose === 'sit' ? 0.56 * s : 0.44 * s, 20),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.014;
  shadowDisc.name = 'contact_shadow';
  group.add(shadowDisc);

  // Body pivot lets seated/carrying characters bend naturally from the hips
  const bodyRoot = new THREE.Group();
  const isSeated = pose === 'sit' || pose === 'tea';
  bodyRoot.position.y = isSeated ? -0.35 * s : 0;
  group.add(bodyRoot);

  // 2. Legs & Footwear (hinged at hip for stand/walk/sit!)
  const legL = new THREE.Group();
  const legR = new THREE.Group();
  legL.position.set(-0.095 * s, 0.78 * s, 0);
  legR.position.set(0.095 * s, 0.78 * s, 0);

  const isDraped = cfg.style === 'saree' || cfg.style === 'elder';
  const buildLimbLeg = (side: number) => {
    const g = side < 0 ? legL : legR;
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088 * s, 0.072 * s, 0.39 * s, 9),
      bottomMat
    );
    thigh.position.y = -0.19 * s;
    thigh.castShadow = castShadow;
    g.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.37 * s;
    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068 * s, 0.052 * s, 0.37 * s, 9),
      isDraped ? bottomMat : bottomMat
    );
    shin.position.y = -0.18 * s;
    shin.castShadow = castShadow;
    kneePivot.add(shin);

    // Ankle + foot + sandal strap
    const ankle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042 * s, 0.039 * s, 0.06 * s, 8),
      skinMat
    );
    ankle.position.y = -0.38 * s;
    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.095 * s, 0.025 * s, 0.21 * s),
      sandalMat
    );
    sole.position.set(0, -0.4 * s, 0.05 * s);
    const footTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.082 * s, 0.038 * s, 0.16 * s),
      skinMat
    );
    footTop.position.set(0, -0.382 * s, 0.05 * s);
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.09 * s, 0.016 * s, 0.035 * s),
      sandalMat
    );
    strap.position.set(0, -0.36 * s, 0.08 * s);
    kneePivot.add(ankle, sole, footTop, strap);
    g.add(kneePivot);
    return kneePivot;
  };
  const kneeL = buildLimbLeg(-1);
  const kneeR = buildLimbLeg(1);

  if (isDraped && !isSeated) {
    // Flowing lungi or saree drape with contrasting lower hem border (paar)
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17 * s, 0.245 * s, 0.72 * s, 14),
      bottomMat
    );
    skirt.position.y = 0.44 * s;
    skirt.scale.set(1.02, 1, 0.86);
    skirt.castShadow = castShadow;
    skirt.receiveShadow = true;
    bodyRoot.add(skirt);

    if (cfg.style === 'saree' && cfg.accentColor) {
      const hem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.242 * s, 0.252 * s, 0.075 * s, 14),
        makeFabricMaterial(cfg.accentColor, 0.86, cfg.fabricSet)
      );
      hem.position.y = 0.11 * s;
      hem.scale.set(1.02, 1, 0.86);
      bodyRoot.add(hem);
    }
  } else {
    bodyRoot.add(legL, legR);
    if (isSeated && isDraped) {
      // Draped cloth over lap
      const lapCloth = new THREE.Mesh(
        new THREE.BoxGeometry(0.36 * s, 0.16 * s, 0.42 * s),
        bottomMat
      );
      lapCloth.position.set(0, 0.81 * s, 0.19 * s);
      lapCloth.castShadow = castShadow;
      bodyRoot.add(lapCloth);
    }
  }

  // 3. Upper torso & pelvis silhouette (no rigid cylinder look)
  const pelvis = new THREE.Mesh(
    new THREE.SphereGeometry(0.175 * s, 12, 9),
    bottomMat
  );
  pelvis.scale.set(1.04, 0.65, 0.78);
  pelvis.position.y = 0.81 * s;
  bodyRoot.add(pelvis);

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(
      (cfg.style === 'saree' ? 0.172 : isRedVest ? 0.188 : 0.205) * s,
      (cfg.style === 'panjabi' || cfg.style === 'elder' ? 0.2 : 0.162) * s,
      0.5 * s,
      16
    ),
    isRedVest ? shirtUnderMat : topMat
  );
  torso.position.y = 1.09 * s;
  torso.scale.set(isRedVest ? 1.0 : 1.08, 1.0, isRedVest ? 0.68 : 0.74);
  torso.castShadow = castShadow;
  torso.receiveShadow = true;
  bodyRoot.add(torso);

  // Tapered shoulders so arms sit naturally flush (slightly tucked under red vest shell!)
  const shoulders = new THREE.Mesh(
    new THREE.SphereGeometry((isRedVest ? 0.202 : 0.215) * s, 12, 8),
    isRedVest ? shirtUnderMat : topMat
  );
  shoulders.position.y = (isRedVest ? 1.285 : cfg.pose === 'tea' || cfg.pose === 'sit' ? 1.275 : 1.3) * s;
  shoulders.scale.set(isRedVest ? 1.06 : 1.12, 0.39, isRedVest ? 0.66 : 0.72);
  shoulders.castShadow = castShadow;
  bodyRoot.add(shoulders);

  // Panjabi / elder lower kurta skirt flap
  if (cfg.style === 'panjabi' || cfg.style === 'elder') {
    const kurtaHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19 * s, 0.215 * s, 0.28 * s, 12),
      topMat
    );
    kurtaHem.position.y = 0.76 * s;
    kurtaHem.scale.set(1.05, 1, 0.76);
    bodyRoot.add(kurtaHem);
    // Mandarin collar & front placket
    const placket = new THREE.Mesh(
      new THREE.BoxGeometry(0.036 * s, 0.22 * s, 0.025 * s),
      shirtUnderMat
    );
    placket.position.set(0, 1.21 * s, 0.155 * s);
    bodyRoot.add(placket);
  }

  // Official Alokito Lalmonirhat Red Volunteer Vest (worn over white shirt/panjabi/saree)
  if (isRedVest) {
    const { backTex, chestLogoTex } = getSharedVolunteerVestTextures();
    const vestRedMat = makeFabricMaterial(VOLUNTEER_VEST_RED, 0.88, cfg.fabricSet);
    const vestDarkMat = new THREE.MeshStandardMaterial({ color: VOLUNTEER_VEST_RED_DARK, roughness: 0.9 });
    applyFresnelAndSSS(vestRedMat, {
      rimColor: 0xffc6a8,
      rimStrength: 0.18,
      rimPower: 3.3,
      fresnelEnabled,
      tag: 'alokito_vest',
    });

    // Sleeveless red vest body shell cleanly enclosing the inner white torso with ZERO clipping
    const vestShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.222 * s, 0.204 * s, 0.49 * s, 20),
      vestRedMat
    );
    vestShell.position.y = 1.095 * s;
    vestShell.scale.set(1.09, 1.0, 0.82);
    vestShell.castShadow = castShadow;
    vestShell.receiveShadow = true;
    bodyRoot.add(vestShell);

    // Rounded red upper shoulder yoke enclosing top of vest smoothly
    const vestYoke = new THREE.Mesh(
      new THREE.SphereGeometry(0.22 * s, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      vestRedMat
    );
    vestYoke.position.set(0, 1.3 * s, 0);
    vestYoke.scale.set(1.08, 0.28, 0.81);
    bodyRoot.add(vestYoke);

    // Subtle red shoulder straps enclosing the inner white shirt/panjabi collar
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(0.088 * s, 0.055 * s, 0.26 * s),
        vestRedMat
      );
      strap.position.set(side * 0.125 * s, 1.34 * s, 0);
      bodyRoot.add(strap);
    }

    // Inner collared white shirt / panjabi V-neck peeking out front center (matches Rally Photo!)
    const collarRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082 * s, 0.098 * s, 0.085 * s, 10),
      shirtUnderMat
    );
    collarRing.position.set(0, 1.35 * s, 0.02 * s);
    bodyRoot.add(collarRing);

    const openShirtCenter = new THREE.Mesh(
      new THREE.BoxGeometry(0.094 * s, 0.45 * s, 0.024 * s),
      shirtUnderMat
    );
    openShirtCenter.position.set(0, 1.11 * s, 0.168 * s);
    bodyRoot.add(openShirtCenter);

    // Dark front zipper / hem seam lines left & right of open front placket
    for (const side of [-1, 1]) {
      const edge = new THREE.Mesh(
        new THREE.BoxGeometry(0.012 * s, 0.468 * s, 0.026 * s),
        vestDarkMat
      );
      edge.position.set(side * 0.049 * s, 1.1 * s, 0.17 * s);
      bodyRoot.add(edge);
    }

    // Front waist utility pockets with stitched flap seams
    for (const side of [-1, 1]) {
      const pocket = new THREE.Mesh(
        new THREE.BoxGeometry(0.092 * s, 0.085 * s, 0.018 * s),
        vestDarkMat
      );
      pocket.position.set(side * 0.11 * s, 0.96 * s, 0.162 * s);
      const flap = new THREE.Mesh(
        new THREE.BoxGeometry(0.096 * s, 0.022 * s, 0.024 * s),
        vestRedMat
      );
      flap.position.set(side * 0.11 * s, 1.0 * s, 0.166 * s);
      bodyRoot.add(pocket, flap);
    }

    // Official Alokito Lalmonirhat Logo Patch on LEFT chest (wearer's left = +X facing +Z)
    const chestPatch = new THREE.Mesh(
      new THREE.PlaneGeometry(0.094 * s, 0.1 * s),
      new THREE.MeshStandardMaterial({
        map: chestLogoTex,
        roughness: 0.72,
        metalness: 0.0,
      })
    );
    chestPatch.position.set(0.116 * s, 1.195 * s, 0.178 * s);
    chestPatch.rotation.y = 0.24;
    chestPatch.name = 'alokito_chest_logo_patch';
    bodyRoot.add(chestPatch);

    // Exact Bengali BACK branding curved flush onto the elliptical vest back: "আলোকিত লালমনিরহাট"
    // Flipped U coordinate on the curved arc so looking from behind (-Z -> +Z) reads left-to-right!
    const backArcGeo = new THREE.CylinderGeometry(
      0.228 * s,
      0.21 * s,
      0.43 * s,
      18,
      1,
      true,
      Math.PI * 0.65,
      Math.PI * 0.7
    );
    const backUv = backArcGeo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < backUv.count; i++) {
      backUv.setX(i, 1 - backUv.getX(i));
    }
    backUv.needsUpdate = true;
    const backPanel = new THREE.Mesh(
      backArcGeo,
      new THREE.MeshStandardMaterial({
        map: backTex,
        roughness: 0.88,
        metalness: 0.0,
      })
    );
    backPanel.position.set(0, 1.1 * s, 0);
    backPanel.scale.set(1.09, 1.0, 0.825);
    backPanel.name = 'alokito_vest_back_branding';
    bodyRoot.add(backPanel);
  } else if (cfg.style === 'vest' && cfg.accentColor) {
    // Non-red field vest (used by Ch1 Mahfuz / Ch5 Agronomist to preserve prior chapters cleanly)
    const accentMat = new THREE.MeshStandardMaterial({
      color: cfg.accentColor,
      roughness: 0.68,
      metalness: 0.08,
    });
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08 * s, 0.095 * s, 0.08 * s, 10),
      shirtUnderMat
    );
    collar.position.set(0, 1.35 * s, 0.02 * s);
    bodyRoot.add(collar);
    const zip = new THREE.Mesh(
      new THREE.BoxGeometry(0.015 * s, 0.44 * s, 0.018 * s),
      new THREE.MeshStandardMaterial({ color: 0x16241d, roughness: 0.7 })
    );
    zip.position.set(0, 1.08 * s, 0.158 * s);
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.082 * s, 0.068 * s, 0.016 * s),
      new THREE.MeshStandardMaterial({ color: 0x14452e, roughness: 0.85 })
    );
    pocket.position.set(0.082 * s, 1.15 * s, 0.152 * s);
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.056 * s, 0.024 * s, 0.018 * s),
      accentMat
    );
    badge.position.set(0.082 * s, 1.198 * s, 0.154 * s);
    const waistTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.172 * s, 0.176 * s, 0.024 * s, 14),
      accentMat
    );
    waistTrim.scale.set(1.06, 1, 0.75);
    waistTrim.position.y = 0.94 * s;
    bodyRoot.add(zip, pocket, badge, waistTrim);
  }

  // Saree diagonal anchol drape & folded shoulder gamchha
  if (!isRedVest && cfg.style === 'saree' && cfg.accentColor) {
    const anchol = new THREE.Mesh(
      new THREE.BoxGeometry(0.15 * s, 0.56 * s, 0.29 * s),
      makeFabricMaterial(cfg.accentColor, 0.88, cfg.fabricSet)
    );
    anchol.position.set(-0.06 * s, 1.09 * s, 0.01 * s);
    anchol.rotation.z = -0.36;
    anchol.castShadow = castShadow;
    bodyRoot.add(anchol);
  } else if (cfg.hasGamchha) {
    // Traditional cotton gamchha draped casually over one shoulder
    const gamchhaMat = makeFabricMaterial(cfg.accentColor ?? 0xa84332, 0.92, cfg.fabricSet);
    const gFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.1 * s, 0.42 * s, 0.03 * s),
      gamchhaMat
    );
    gFront.position.set(-0.12 * s, 1.14 * s, 0.15 * s);
    gFront.rotation.z = 0.08;
    const gTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.11 * s, 0.04 * s, 0.28 * s),
      gamchhaMat
    );
    gTop.position.set(-0.12 * s, 1.35 * s, 0.02 * s);
    bodyRoot.add(gFront, gTop);
  }

  // Neck
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056 * s, 0.066 * s, 0.11 * s, 10),
    skinMat
  );
  neck.position.y = 1.38 * s;
  bodyRoot.add(neck);

  // 4. Jointed Arms (upper arm + forearm + hand)
  const buildArm = (side: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.245 * s, 1.29 * s, 0);
    const upper = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.048 * s, 0.21 * s, 4, 8),
      isRedVest ? shirtUnderMat : cfg.style === 'vest' ? shirtUnderMat : topMat
    );
    upper.position.y = -0.12 * s;
    upper.castShadow = castShadow;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.24 * s;
    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.038 * s, 0.19 * s, 4, 8),
      isRedVest
        ? cfg.style === 'saree'
          ? skinMat
          : shirtUnderMat
        : cfg.style === 'saree' || cfg.style === 'youth'
        ? skinMat
        : topMat
    );
    forearm.position.y = -0.11 * s;
    forearm.castShadow = castShadow;
    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.042 * s, 8, 7),
      skinMat
    );
    hand.scale.set(0.82, 1.15, 0.72);
    hand.position.y = -0.23 * s;
    elbow.add(forearm, hand);
    shoulder.add(elbow);
    bodyRoot.add(shoulder);
    return { shoulder, elbow, hand };
  };
  const armL = buildArm(-1);
  const armR = buildArm(1);

  // Optional steel tea cup held in right hand for 'tea' pose
  let teaCup: THREE.Mesh | null = null;
  if (pose === 'tea') {
    teaCup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034 * s, 0.028 * s, 0.072 * s, 10),
      new THREE.MeshStandardMaterial({ color: 0xc2c8cc, metalness: 0.72, roughness: 0.28 })
    );
    teaCup.position.set(0, -0.24 * s, 0.045 * s);
    armR.elbow.add(teaCup);
  }

  // Optional woven bundle / grain sack carried in Scene 1.4 rescue pose
  if (pose === 'carry') {
    const sackMat = makeFabricMaterial(0x7a6449, 0.96, cfg.fabricSet);
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 10, 8), sackMat);
    sack.scale.set(1.15, 0.56, 0.72);
    sack.position.set(0, 0.98 * s, 0.34 * s);
    sack.castShadow = castShadow;
    bodyRoot.add(sack);
  }

  // Optional friend's phone held by Rafiq in Scene 2.2 when SEED_BETTING is active
  if (cfg.holdingPhone) {
    const phoneBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.068 * s, 0.13 * s, 0.014 * s),
      new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.45, metalness: 0.35 })
    );
    const phoneScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.056 * s, 0.11 * s),
      new THREE.MeshBasicMaterial({ color: 0x99d6ff })
    );
    phoneScreen.position.z = 0.008 * s;
    phoneBody.add(phoneScreen);
    phoneBody.position.set(0, -0.23 * s, 0.06 * s);
    phoneBody.rotation.x = -0.8;
    armR.elbow.add(phoneBody);
  }

  // Optional awareness poster held naturally by volunteers in Ch2
  if (cfg.holdingPosterTex) {
    const posterMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.38 * s, 0.5 * s, 0.012 * s),
      new THREE.MeshStandardMaterial({ map: cfg.holdingPosterTex, roughness: 0.8 })
    );
    posterMesh.position.set(0, -0.18 * s, 0.12 * s);
    posterMesh.rotation.y = 0.18;
    armL.elbow.add(posterMesh);
  }

  // Optional curved Bangladeshi harvesting sickle (kaste) held by Tania's father
  if (cfg.holdingSickle) {
    const sickle = buildHarvestSickle();
    sickle.scale.setScalar(s);
    sickle.position.set(0, -0.23 * s, 0.04 * s);
    sickle.rotation.set(cfg.sickleUpsideDown ? 2.15 : 0.72, 0, cfg.sickleUpsideDown ? 0.5 : -0.15);
    armR.elbow.add(sickle);
  }

  // Optional worn exercise notebook (Tania 3.3 / Rafiq 3.1)
  if (cfg.holdingNotebook) {
    const nb = new THREE.Mesh(
      new THREE.BoxGeometry(0.18 * s, 0.24 * s, 0.022 * s),
      new THREE.MeshStandardMaterial({ color: 0xb78b56, roughness: 0.88 })
    );
    nb.position.set(0.05 * s, -0.21 * s, 0.11 * s);
    nb.rotation.set(-0.55, 0.15, 0);
    armL.elbow.add(nb);
  }

  // Optional hardcover science textbook held by Tania (3.3 / 3.6)
  if (cfg.holdingScienceBook) {
    const sb = new THREE.Mesh(
      new THREE.BoxGeometry(0.2 * s, 0.26 * s, 0.03 * s),
      new THREE.MeshStandardMaterial({ color: 0x1b6d46, roughness: 0.76 })
    );
    sb.position.set(-0.04 * s, -0.21 * s, 0.12 * s);
    sb.rotation.set(-0.62, -0.14, 0);
    armR.elbow.add(sb);
  }

  // Optional silver ribbon-cutting scissors (Minhaj 3.6)
  if (cfg.holdingScissors) {
    const scGroup = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0xd0d6db, metalness: 0.86, roughness: 0.25 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.015 * s, 0.18 * s, 0.008 * s), steel);
    b1.rotation.z = 0.2;
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.015 * s, 0.18 * s, 0.008 * s), steel);
    b2.rotation.z = -0.2;
    scGroup.add(b1, b2);
    scGroup.position.set(0, -0.23 * s, 0.09 * s);
    scGroup.rotation.x = Math.PI * 0.45;
    armR.elbow.add(scGroup);
  }

  // 5. Head group (subtle sculpted features, respectful stylized composite)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.52 * s, 0.01 * s);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.132 * s, 14, 12), skinMat);
  cranium.scale.set(0.92, 1.09, 0.98);
  cranium.castShadow = castShadow;
  headGroup.add(cranium);

  // Subtle jaw / chin contour
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.095 * s, 10, 8), skinMat);
  jaw.scale.set(0.88, 0.82, 0.86);
  jaw.position.set(0, -0.068 * s, 0.026 * s);
  headGroup.add(jaw);

  // Soft ears
  const earGeo = new THREE.SphereGeometry(0.028 * s, 6, 6);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.45, 1.0, 0.8);
  earL.position.set(-0.118 * s, -0.005 * s, -0.01 * s);
  const earR = earL.clone();
  earR.position.x = 0.118 * s;
  headGroup.add(earL, earR);

  // Soft nose bridge
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.02 * s, 0.056 * s, 6), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.012 * s, 0.125 * s);
  headGroup.add(nose);

  // Quiet understated eyes (scaled vertically during blink!)
  const eyeGeo = new THREE.SphereGeometry(0.014 * s, 7, 6);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.044 * s, 0.018 * s, 0.116 * s);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.044 * s;
  headGroup.add(eyeL, eyeR);

  // Subtle brows
  const browGeo = new THREE.BoxGeometry(0.036 * s, 0.009 * s, 0.012 * s);
  const browL = new THREE.Mesh(browGeo, hairMat);
  browL.position.set(-0.044 * s, 0.044 * s, 0.118 * s);
  browL.rotation.z = 0.06;
  const browR = browL.clone();
  browR.position.x = 0.044 * s;
  browR.rotation.z = -0.06;
  headGroup.add(browL, browR);

  // Subtle beard for elder men
  if (cfg.hasBeard) {
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.098 * s, 10, 8, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.46),
      hairMat
    );
    beard.scale.set(0.92, 0.96, 0.88);
    beard.position.set(0, -0.05 * s, 0.032 * s);
    headGroup.add(beard);
  }

  // Hair / Saree pallu head-drape
  if (cfg.style === 'saree' && !isRedVest) {
    const hairBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.136 * s, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairBase.position.set(0, 0.012 * s, 0.006 * s);
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.15 * s, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.65),
      topMat
    );
    hood.position.set(0, 0.018 * s, -0.042 * s);
    hood.rotation.x = -0.36;
    headGroup.add(hairBase, hood);
  } else if (cfg.style === 'school' || (cfg.style === 'saree' && isRedVest)) {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.14 * s, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.6),
      hairMat
    );
    hair.position.set(0, 0.016 * s, -0.01 * s);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.058 * s, 8, 7), hairMat);
    bun.position.set(0, -0.04 * s, -0.14 * s);
    headGroup.add(hair, bun);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.138 * s, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.5),
      hairMat
    );
    hair.position.set(0, 0.018 * s, -0.008 * s);
    hair.rotation.x = -0.14;
    headGroup.add(hair);
  }

  bodyRoot.add(headGroup);

  // Set base pose joint angles
  if (isSeated) {
    legL.rotation.x = -1.48;
    legR.rotation.x = -1.48;
    kneeL.rotation.x = 1.48;
    kneeR.rotation.x = 1.48;
    armL.shoulder.rotation.set(-0.35, 0, -0.14);
    armL.elbow.rotation.set(-0.65, 0, 0);
    if (pose === 'tea') {
      armR.shoulder.rotation.set(-0.55, 0, 0.16);
      armR.elbow.rotation.set(-1.15, 0, 0);
    } else {
      armR.shoulder.rotation.set(-0.35, 0, 0.14);
      armR.elbow.rotation.set(-0.68, 0, 0);
    }
  } else if (pose === 'carry') {
    torso.rotation.x = 0.22;
    headGroup.position.z = 0.08 * s;
    armL.shoulder.rotation.set(-0.95, 0, 0.18);
    armR.shoulder.rotation.set(-0.95, 0, -0.18);
    armL.elbow.rotation.set(-0.55, 0, 0);
    armR.elbow.rotation.set(-0.55, 0, 0);
  } else {
    armL.shoulder.rotation.z = -0.1;
    armR.shoulder.rotation.z = 0.1;
    armL.elbow.rotation.x = -0.14;
    armR.elbow.rotation.x = -0.14;
  }

  if (cfg.position) group.position.set(...cfg.position);
  if (cfg.rotationY !== undefined) group.rotation.y = cfg.rotationY;

  const phase = Math.random() * Math.PI * 2;
  let nextBlink = 1.5 + Math.random() * 4.5;
  let blinkElapsed = 0;

  const updatePose = (time: number, dt: number, isSpeaking: boolean) => {
    // Natural eye blinking
    nextBlink -= dt;
    if (nextBlink <= 0) {
      blinkElapsed += dt;
      const blinkScale = blinkElapsed < 0.07 ? 0.12 : 1.0;
      eyeL.scale.y = blinkScale;
      eyeR.scale.y = blinkScale;
      if (blinkElapsed >= 0.14) {
        blinkElapsed = 0;
        nextBlink = 2.8 + Math.random() * 3.8;
        eyeL.scale.y = 1.0;
        eyeR.scale.y = 1.0;
      }
    }

    // Subtle speaking gesture & pose-specific motion
    if (pose === 'walk') {
      const w = Math.sin(time * 2.8 + phase);
      legL.rotation.x = w * 0.36;
      legR.rotation.x = -w * 0.36;
      armL.shoulder.rotation.x = -w * 0.28;
      armR.shoulder.rotation.x = w * 0.28;
      bodyRoot.position.y = Math.abs(w) * 0.03 * s;
    } else if (pose === 'tea') {
      const sip = Math.pow(Math.max(0, Math.sin(time * 0.48 + phase)), 6);
      armR.shoulder.rotation.x = -0.55 - sip * 0.35;
      armR.elbow.rotation.x = -1.12 - sip * 0.36;
    } else if (pose === 'carry') {
      const step = Math.sin(time * 2.2 + phase);
      legL.rotation.x = step * 0.22;
      legR.rotation.x = -step * 0.22;
      bodyRoot.position.y = Math.abs(step) * 0.025 * s;
    } else if (isSpeaking && !isSeated) {
      const g = Math.sin(time * 3.2 + phase);
      armR.shoulder.rotation.x = THREE.MathUtils.damp(armR.shoulder.rotation.x, -0.32 + g * 0.18, 4.0, dt);
      armR.elbow.rotation.x = THREE.MathUtils.damp(armR.elbow.rotation.x, -0.78 + g * 0.12, 4.0, dt);
      armL.shoulder.rotation.x = THREE.MathUtils.damp(armL.shoulder.rotation.x, -0.14 - g * 0.08, 4.0, dt);
    } else if (cfg.holdingPhone && !isSeated) {
      armR.shoulder.rotation.x = THREE.MathUtils.damp(armR.shoulder.rotation.x, -0.62, 3.0, dt);
      armR.elbow.rotation.x = THREE.MathUtils.damp(armR.elbow.rotation.x, -0.95, 3.0, dt);
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, 0.22, 3.0, dt);
    } else if (cfg.gesture === 'talk' && !isSeated) {
      const g = Math.sin(time * 2.1 + phase);
      armR.shoulder.rotation.x = THREE.MathUtils.damp(armR.shoulder.rotation.x, -0.26 + g * 0.14, 3.0, dt);
      armR.elbow.rotation.x = THREE.MathUtils.damp(armR.elbow.rotation.x, -0.64 + g * 0.1, 3.0, dt);
    } else if (cfg.gesture === 'prepare' && !isSeated) {
      const p = Math.sin(time * 1.6 + phase);
      armL.shoulder.rotation.x = THREE.MathUtils.damp(armL.shoulder.rotation.x, -0.45 + p * 0.08, 3.0, dt);
      armL.elbow.rotation.x = THREE.MathUtils.damp(armL.elbow.rotation.x, -0.65, 3.0, dt);
      armR.shoulder.rotation.x = THREE.MathUtils.damp(armR.shoulder.rotation.x, -0.35 - p * 0.08, 3.0, dt);
      armR.elbow.rotation.x = THREE.MathUtils.damp(armR.elbow.rotation.x, -0.58, 3.0, dt);
    } else if (cfg.gesture === 'fold' && !isSeated) {
      const f = Math.sin(time * 1.4 + phase);
      armL.shoulder.rotation.x = -0.52 + f * 0.06;
      armR.shoulder.rotation.x = -0.52 - f * 0.06;
      armL.elbow.rotation.x = -0.78;
      armR.elbow.rotation.x = -0.78;
    } else if (cfg.gesture === 'read' && !isSeated) {
      armL.shoulder.rotation.x = -0.45;
      armL.elbow.rotation.x = -0.78;
      armR.shoulder.rotation.x = -0.42;
      armR.elbow.rotation.x = -0.76;
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, 0.16, 3.0, dt);
    } else if (cfg.gesture === 'cut_ribbon' && !isSeated) {
      const snip = Math.sin(time * 2.4 + phase) * 0.08;
      armR.shoulder.rotation.x = -0.72 + snip;
      armR.elbow.rotation.x = -0.45;
      armL.shoulder.rotation.x = -0.25;
      armL.elbow.rotation.x = -0.4;
    } else if (!isSeated) {
      armR.shoulder.rotation.x = THREE.MathUtils.damp(armR.shoulder.rotation.x, 0, 3.0, dt);
      armR.elbow.rotation.x = THREE.MathUtils.damp(armR.elbow.rotation.x, -0.14, 3.0, dt);
      armL.shoulder.rotation.x = THREE.MathUtils.damp(armL.shoulder.rotation.x, 0, 3.0, dt);
    }
  };

  return {
    key: cfg.key,
    label: cfg.label,
    group,
    headGroup,
    torso,
    baseY: cfg.position?.[1] ?? 0,
    phase,
    targetYaw: cfg.rotationY ?? 0,
    pose,
    updatePose,
  };
}

export function spawnPresetCharacter(
  key: keyof typeof CHARACTER_PRESETS,
  position: [number, number, number],
  rotationY: number,
  contactShadowTex: THREE.CanvasTexture,
  fresnelEnabled: boolean,
  castShadow: boolean,
  options?: {
    pose?: CharacterPose;
    fabricSet?: MaterialTextureSet;
    uniform?: 'alokito_red_vest';
    shirtUnderColor?: number;
    gesture?: CharacterConfig['gesture'];
    holdingPhone?: boolean;
    holdingPosterTex?: THREE.CanvasTexture;
    holdingSickle?: boolean;
    sickleUpsideDown?: boolean;
    holdingNotebook?: boolean;
    holdingScienceBook?: boolean;
    holdingScissors?: boolean;
  }
): CharacterActor {
  const preset = CHARACTER_PRESETS[key];
  return buildCharacter(
    {
      ...preset,
      position,
      rotationY,
      pose: options?.pose,
      fabricSet: options?.fabricSet,
      uniform: options?.uniform,
      shirtUnderColor: options?.shirtUnderColor,
      gesture: options?.gesture,
      holdingPhone: options?.holdingPhone,
      holdingPosterTex: options?.holdingPosterTex,
      holdingSickle: options?.holdingSickle,
      sickleUpsideDown: options?.sickleUpsideDown,
      holdingNotebook: options?.holdingNotebook,
      holdingScienceBook: options?.holdingScienceBook,
      holdingScissors: options?.holdingScissors,
    },
    contactShadowTex,
    fresnelEnabled,
    castShadow
  );
}

/**
 * Low-draw-call instanced crowd of seated villagers for Scene 1.3's ~20-person
 * courtyard gathering (respectful varied muted regional garments).
 */
export function buildInstancedSeatedCrowd(
  placements: Array<{ pos: [number, number, number]; rotY: number; color: number; skin: number; scale?: number }>,
  contactShadowTex: THREE.CanvasTexture
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'seated_villager_crowd';
  const count = placements.length;
  if (count === 0) return g;

  const torsoGeo = new THREE.CapsuleGeometry(0.165, 0.34, 4, 8);
  const lapGeo = new THREE.CapsuleGeometry(0.135, 0.24, 4, 8);
  lapGeo.rotateX(Math.PI / 2);
  const headGeo = new THREE.SphereGeometry(0.125, 8, 7);
  const hairGeo = new THREE.SphereGeometry(0.132, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const shadowGeo = new THREE.CircleGeometry(0.46, 12);

  const garmentMat = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 });
  const skinMat = new THREE.MeshStandardMaterial({ roughness: 0.68, metalness: 0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x201c19, roughness: 0.88 });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });

  const torsos = new THREE.InstancedMesh(torsoGeo, garmentMat, count);
  const laps = new THREE.InstancedMesh(lapGeo, garmentMat, count);
  const heads = new THREE.InstancedMesh(headGeo, skinMat, count);
  const hairs = new THREE.InstancedMesh(hairGeo, hairMat, count);
  const shadows = new THREE.InstancedMesh(shadowGeo, shadowMat, count);

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const p = placements[i];
    const sc = p.scale ?? 1.0;

    cTmp.setHex(p.color);
    torsos.setColorAt(i, cTmp);
    laps.setColorAt(i, cTmp.clone().multiplyScalar(0.72));
    cTmp.setHex(p.skin);
    heads.setColorAt(i, cTmp);

    dummy.position.set(p.pos[0], p.pos[1] + 0.42 * sc, p.pos[2]);
    dummy.rotation.set(0.04, p.rotY, 0);
    dummy.scale.set(1.06 * sc, sc, 0.82 * sc);
    dummy.updateMatrix();
    torsos.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.pos[0] + Math.sin(p.rotY) * 0.2 * sc, p.pos[1] + 0.09 * sc, p.pos[2] + Math.cos(p.rotY) * 0.2 * sc);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    laps.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.pos[0], p.pos[1] + 0.84 * sc, p.pos[2]);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(0.92 * sc, 1.08 * sc, 0.96 * sc);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.pos[0], p.pos[1] + 0.86 * sc, p.pos[2]);
    dummy.rotation.set(-0.14, p.rotY, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    hairs.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.pos[0], p.pos[1] + 0.015, p.pos[2]);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    shadows.setMatrixAt(i, dummy.matrix);
  }

  [torsos, laps, heads, hairs, shadows].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    g.add(m);
  });

  return g;
}
