import * as THREE from 'three';
import { applyFresnelAndSSS } from './shaders';

/**
 * Composite 7-part stylised low-poly characters (NO realistic faces, NO likeness).
 * Grounded at bottom-center (y = 0). Includes contact shadow disc, idle breathing,
 * head-turn toward speaker, and Fresnel rim lighting (Technique 09).
 */

export interface CharacterConfig {
  key: string;
  label: string;
  skin: number;
  topColor: number;
  bottomColor: number;
  accentColor?: number;
  hairColor?: number;
  style?: 'panjabi' | 'saree' | 'vest' | 'youth' | 'elder' | 'school';
  height?: number;
  position?: [number, number, number];
  rotationY?: number;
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
}

export const CHARACTER_PRESETS: Record<string, Omit<CharacterConfig, 'position' | 'rotationY'>> = {
  mahfuz: { key: 'mahfuz', label: 'মাহফুজ', skin: 0xa67452, topColor: 0x1b6641, bottomColor: 0x2c363f, accentColor: 0xf2b84b, style: 'vest', height: 1.72 },
  shirin: { key: 'shirin', label: 'শিরিন আপা', skin: 0xb07c58, topColor: 0x1f6e49, bottomColor: 0xe6dcc8, accentColor: 0xf2b84b, style: 'saree', height: 1.62 },
  sohel: { key: 'sohel', label: 'সোহেল', skin: 0xa06e4d, topColor: 0x3b6073, bottomColor: 0x262f38, accentColor: 0xd9a13b, style: 'youth', height: 1.7 },
  sohel_mother: { key: 'sohel_mother', label: 'সোহেলের মা', skin: 0x9b6b4a, topColor: 0x8f4b3e, bottomColor: 0x6b352c, accentColor: 0xd9b38c, style: 'saree', height: 1.56 },
  abdul_karim: { key: 'abdul_karim', label: 'আব্দুল করিম', skin: 0x8c5e42, topColor: 0xd9d2c0, bottomColor: 0x455a6e, accentColor: 0xeee9dc, style: 'elder', height: 1.62 },
  nurjahan: { key: 'nurjahan', label: 'নূরজাহান বেগম', skin: 0x9e6c4b, topColor: 0x5c6e58, bottomColor: 0x445242, accentColor: 0xdcc49c, style: 'saree', height: 1.58 },
  rafiq: { key: 'rafiq', label: 'রফিক', skin: 0xab7754, topColor: 0xc26e45, bottomColor: 0x2f4354, style: 'youth', height: 1.54 },
  habib: { key: 'habib', label: 'হাবিব আলী', skin: 0x936547, topColor: 0xc4b79c, bottomColor: 0x405446, style: 'elder', height: 1.68 },
  jalil: { key: 'jalil', label: 'জলিল', skin: 0x966546, topColor: 0x705845, bottomColor: 0x363a42, style: 'panjabi', height: 1.67 },
  minhaj: { key: 'minhaj', label: 'মিনহাজ', skin: 0xa67351, topColor: 0x2d5e58, bottomColor: 0x2e2d2c, accentColor: 0xebce86, style: 'panjabi', height: 1.71 },
  tania: { key: 'tania', label: 'তানিয়া', skin: 0xb2815d, topColor: 0x2f6ca1, bottomColor: 0xf2efe6, accentColor: 0xf2b84b, style: 'school', height: 1.48 },
  tania_mother: { key: 'tania_mother', label: 'তানিয়ার মা', skin: 0x9c6c4a, topColor: 0x7a4854, bottomColor: 0x5c343d, style: 'saree', height: 1.56 },
  tania_father: { key: 'tania_father', label: 'তানিয়ার বাবা', skin: 0x8f6043, topColor: 0xb8a378, bottomColor: 0x3f4e3c, style: 'elder', height: 1.69 },
  rina: { key: 'rina', label: 'রিনা', skin: 0xae7b56, topColor: 0x3a7a6d, bottomColor: 0xe6e1d4, accentColor: 0xd98a5f, style: 'school', height: 1.54 },
  anwar: { key: 'anwar', label: 'আনোয়ার', skin: 0x8f5f41, topColor: 0xa38b6b, bottomColor: 0x383e45, style: 'panjabi', height: 1.7 },
  salma: { key: 'salma', label: 'সালমা ম্যাডাম', skin: 0xab7854, topColor: 0x2e5b73, bottomColor: 0xe8d9be, style: 'saree', height: 1.6 },
  headmaster: { key: 'headmaster', label: 'প্রধান শিক্ষক', skin: 0x94674a, topColor: 0xdfd8c8, bottomColor: 0x2f353d, style: 'panjabi', height: 1.7 },
  parveen: { key: 'parveen', label: 'পারভীন', skin: 0xb07c59, topColor: 0x8a5136, bottomColor: 0xeee5d5, style: 'saree', height: 1.6 },
  parveen_father: { key: 'parveen_father', label: 'পারভীনের বাবা', skin: 0x8e6043, topColor: 0xc9c2b0, bottomColor: 0x4b5c49, style: 'elder', height: 1.66 },
  sabur: { key: 'sabur', label: 'সবুর', skin: 0x8d5e40, topColor: 0x6b7a4a, bottomColor: 0x3f4a35, style: 'panjabi', height: 1.68 },
  agronomist: { key: 'agronomist', label: 'কৃষিবিদ', skin: 0xa87654, topColor: 0x236640, bottomColor: 0x2c343d, accentColor: 0xf2b84b, style: 'vest', height: 1.72 },
  groom_father: { key: 'groom_father', label: 'বরের বাবা', skin: 0x916446, topColor: 0xdfd5be, bottomColor: 0x5c4738, style: 'panjabi', height: 1.69 },
  groom: { key: 'groom', label: 'বর', skin: 0xa67452, topColor: 0xeae0c8, bottomColor: 0x8a4432, accentColor: 0xf2a93b, style: 'panjabi', height: 1.72 },
  bride: { key: 'bride', label: 'কনে', skin: 0xb2815d, topColor: 0xa63838, bottomColor: 0x8a2828, accentColor: 0xf2c14e, style: 'saree', height: 1.58 },
};

export function buildCharacter(
  cfg: CharacterConfig,
  contactShadowTex: THREE.CanvasTexture,
  fresnelEnabled: boolean,
  castShadow: boolean
): CharacterActor {
  const scale = (cfg.height ?? 1.66) / 1.66;
  const group = new THREE.Group();
  group.name = `char_${cfg.key}`;
  group.userData.speakerKey = cfg.key;
  group.userData.label = cfg.label;

  const skinMat = new THREE.MeshStandardMaterial({
    color: cfg.skin,
    roughness: 0.72,
    metalness: 0.02,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: cfg.topColor,
    roughness: 0.88,
    metalness: 0.0,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: cfg.bottomColor,
    roughness: 0.92,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: cfg.hairColor ?? (cfg.style === 'elder' ? 0xc2c4c7 : 0x1c1917),
    roughness: 0.86,
    metalness: 0.0,
  });

  // Technique 09: Fresnel rim light on character silhouettes
  applyFresnelAndSSS(topMat, { rimColor: 0xffe4b8, rimStrength: 0.32, rimPower: 2.8, fresnelEnabled, tag: 'char_top' });
  applyFresnelAndSSS(skinMat, { rimColor: 0xffd6a5, rimStrength: 0.24, rimPower: 3.1, fresnelEnabled, tag: 'char_skin' });

  // 1. Contact shadow disc (Technique 04 AO grounding)
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.46 * scale, 18),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  shadowDisc.name = 'contact_shadow';
  group.add(shadowDisc);

  // 2. Lower body (lungi/saree skirt or trousers)
  const isSkirt = cfg.style === 'saree' || cfg.style === 'elder';
  const lowerGeo = isSkirt
    ? new THREE.CylinderGeometry(0.18 * scale, 0.25 * scale, 0.78 * scale, 10)
    : new THREE.CylinderGeometry(0.16 * scale, 0.14 * scale, 0.76 * scale, 10);
  const lower = new THREE.Mesh(lowerGeo, bottomMat);
  lower.position.y = 0.39 * scale;
  lower.castShadow = castShadow;
  lower.receiveShadow = true;
  group.add(lower);

  // 3. Shoes/feet accent
  const footGeo = new THREE.BoxGeometry(0.11 * scale, 0.06 * scale, 0.19 * scale);
  const footMat = new THREE.MeshStandardMaterial({ color: 0x2b241d, roughness: 0.7 });
  const footL = new THREE.Mesh(footGeo, footMat);
  footL.position.set(-0.08 * scale, 0.03 * scale, 0.04 * scale);
  const footR = footL.clone();
  footR.position.x = 0.08 * scale;
  group.add(footL, footR);

  // 4. Torso capsule (primary silhouette)
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.19 * scale, 0.36 * scale, 6, 12),
    topMat
  );
  torso.position.y = 1.02 * scale;
  torso.scale.set(1.05, 1.0, 0.78);
  torso.castShadow = castShadow;
  torso.receiveShadow = true;
  group.add(torso);

  // 5. Accent sash / volunteer vest badge / dupatta / orna
  if (cfg.accentColor) {
    const accentMat = new THREE.MeshStandardMaterial({
      color: cfg.accentColor,
      roughness: 0.65,
      metalness: cfg.style === 'vest' ? 0.12 : 0.02,
    });
    if (cfg.style === 'vest') {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.35 * scale, 0.045 * scale, 0.29 * scale),
        accentMat
      );
      strip.position.y = 0.96 * scale;
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.08 * scale, 0.08 * scale, 0.03 * scale),
        accentMat
      );
      badge.position.set(0.09 * scale, 1.15 * scale, 0.15 * scale);
      group.add(strip, badge);
    } else {
      const sash = new THREE.Mesh(
        new THREE.BoxGeometry(0.13 * scale, 0.62 * scale, 0.33 * scale),
        accentMat
      );
      sash.position.set(0.08 * scale, 1.02 * scale, 0);
      sash.rotation.z = 0.24;
      group.add(sash);
    }
  }

  // 6. Arms (two rounded cylinders hanging naturally at shoulder height)
  const armGeo = new THREE.CapsuleGeometry(0.052 * scale, 0.34 * scale, 4, 8);
  const armL = new THREE.Mesh(armGeo, topMat);
  armL.position.set(-0.23 * scale, 0.96 * scale, 0);
  armL.rotation.z = -0.1;
  armL.castShadow = castShadow;
  const armR = armL.clone();
  armR.position.x = 0.23 * scale;
  armR.rotation.z = 0.1;
  group.add(armL, armR);

  // 7. Head group (stylised smooth head + hair cap/scarf, NO realistic face)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.44 * scale, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155 * scale, 12, 10), skinMat);
  head.scale.set(0.95, 1.06, 0.96);
  head.castShadow = castShadow;
  headGroup.add(head);

  if (cfg.style === 'saree' || cfg.style === 'school') {
    const scarf = new THREE.Mesh(
      new THREE.SphereGeometry(0.168 * scale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
      cfg.style === 'saree' ? topMat : hairMat
    );
    scarf.position.y = 0.02 * scale;
    scarf.rotation.x = -0.18;
    headGroup.add(scarf);
  } else {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.16 * scale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hairMat
    );
    cap.position.y = 0.025 * scale;
    headGroup.add(cap);
  }

  group.add(headGroup);

  if (cfg.position) group.position.set(...cfg.position);
  if (cfg.rotationY !== undefined) group.rotation.y = cfg.rotationY;

  return {
    key: cfg.key,
    label: cfg.label,
    group,
    headGroup,
    torso,
    baseY: cfg.position?.[1] ?? 0,
    phase: Math.random() * Math.PI * 2,
    targetYaw: cfg.rotationY ?? 0,
  };
}

export function spawnPresetCharacter(
  key: keyof typeof CHARACTER_PRESETS,
  position: [number, number, number],
  rotationY: number,
  contactShadowTex: THREE.CanvasTexture,
  fresnelEnabled: boolean,
  castShadow: boolean
): CharacterActor {
  const preset = CHARACTER_PRESETS[key];
  return buildCharacter(
    { ...preset, position, rotationY },
    contactShadowTex,
    fresnelEnabled,
    castShadow
  );
}
