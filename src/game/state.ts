import type {
  ChapterNumber,
  CommunityMeter,
  FlagKey,
  FootageClip,
  GameState,
  NumericVar,
  SavePayload,
  StateCondition,
  UserSettings,
} from './types';

export const SAVE_STORAGE_KEY = 'alokito_lalmonirhat_save_v1';
export const SETTINGS_STORAGE_KEY = 'alokito_lalmonirhat_settings_v1';

export const VAR_BOUNDS: Record<NumericVar, [number, number]> = {
  T: [-3, 10],
  A: [0, 30],
  E: [0, 30],
  S: [-2, 8],
  TN: [-2, 8],
  R: [-2, 8],
  F: [-3, 6],
  L: [0, 10],
  G: [0, 10],
  CI: [0, 12],
};

export function createDefaultFlags(): Record<FlagKey, boolean> {
  return {
    MAHFUZ_OPEN: false,
    ELDER_CONSENT: false,
    PROMISE_SCREEN: false,
    SEED_BETTING: false,
    SEED_MARRIAGE: false,
    RAFIQ_APPROACHED: false,
    RAFIQ_RESOLVED: false,
    HELPED_FAMILY: false,
    SOHEL_CONFESSED: false,
    SOHEL_PRIVACY: false,
    MOTHER_MET: false,
    TANIA_SCHOLAR: false,
    TANIA_PRIVACY: false,
    FATHER_AGREED: false,
    HABIB_VISIT: false,
    JALIL_TALKED: false,
    EXAMPLE_FAMILY_VISITED: false,
    EXAMPLE_UNLOCKED: false,
    HELPLINE_USED: false,
    RINA_CAMERA_OFF: false,
    RINA_PRIVACY: false,
    RINA_PRESSURE: false,
    RINA_PRIVACY_VIOLATED: false,
    CH4_COUNTDOWN_EXPIRED: false,
    HEADMASTER_ALLY: false,
    TEACHER_ALLY: false,
    SHAME_FLAG: false,
    OVERSOLD_AGRI: false,
    PATRON_CLEARED: false,
  };
}

export function createInitialGameState(): GameState {
  return {
    chapter: 1,
    nodeId: 'ch1_1_start',
    vars: {
      T: 0,
      A: 0,
      E: 0,
      S: 0,
      TN: 0,
      R: 0,
      F: -1,
      L: 0,
      G: 0,
      CI: 0,
    },
    flags: createDefaultFlags(),
    clips: [],
    selectedClipIds: [],
    declinedClipIds: [],
    filmTone: 'honest',
    cameraOn: false,
    askedConsentOnNode: {},
    interviewsDone: [],
    allocatedTaskIds: {},
    persuasionUsed: [],
    countdownDays: null,
    chapterEndings: {},
    history: [],
    unlockedChapters: [1, 2, 3, 4, 5],
    contentNoticeSeen: {},
    finalEndingId: null,
  };
}

export function clampVar(key: NumericVar, value: number): number {
  const [min, max] = VAR_BOUNDS[key];
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function computeCommunityMeter(state: GameState): CommunityMeter {
  const trust = state.vars.T + state.vars.S + state.vars.TN + state.vars.R;
  const awareness = state.vars.A + state.vars.L;
  let youthFlags = 0;
  if (state.flags.RAFIQ_RESOLVED) youthFlags += 2;
  if (state.flags.SOHEL_CONFESSED) youthFlags += 2;
  if (state.flags.TANIA_SCHOLAR) youthFlags += 2;
  if (state.flags.TEACHER_ALLY) youthFlags += 1;
  if (state.flags.HEADMASTER_ALLY) youthFlags += 1;
  return {
    trust,
    awareness,
    youthEngagement: state.vars.G + youthFlags,
  };
}

export function computeConsentIntegrity(
  clips: FootageClip[],
  selectedClipIds: string[],
  declinedClipIds: string[] = []
): number {
  let ci = 0;
  for (const id of selectedClipIds) {
    if (declinedClipIds.includes(id)) continue;
    const clip = clips.find((c) => c.id === id);
    if (!clip) continue;
    if (clip.lockedReason) continue;
    if (clip.consentState === 'red') continue;
    if (clip.requiresBlur && !clip.blurred) continue;
    ci += 1;
  }
  return ci;
}

export function evaluateCondition(
  state: GameState,
  condition?: StateCondition
): boolean {
  if (!condition) return true;
  if (condition.minVar) {
    for (const [k, v] of Object.entries(condition.minVar)) {
      if (v !== undefined && state.vars[k as NumericVar] < v) return false;
    }
  }
  if (condition.maxVar) {
    for (const [k, v] of Object.entries(condition.maxVar)) {
      if (v !== undefined && state.vars[k as NumericVar] > v) return false;
    }
  }
  if (condition.flagTrue) {
    for (const flag of condition.flagTrue) {
      if (!state.flags[flag]) return false;
    }
  }
  if (condition.flagFalse) {
    for (const flag of condition.flagFalse) {
      if (state.flags[flag]) return false;
    }
  }
  if (condition.minInterviewsDone !== undefined) {
    if (state.interviewsDone.length < condition.minInterviewsDone) return false;
  }
  if (condition.minPersuasionUsed !== undefined) {
    if (state.persuasionUsed.length < condition.minPersuasionUsed) return false;
  }
  if (condition.endingIn && condition.endingIn.length > 0) {
    const chEndings = Object.values(state.chapterEndings).map((e) => e?.endingId);
    const hasMatch = condition.endingIn.some((id) => chEndings.includes(id));
    if (!hasMatch) return false;
  }
  return true;
}

export function buildCh5ClipCatalog(state: GameState): FootageClip[] {
  const existingMap = new Map<string, FootageClip>();
  for (const clip of state.clips) {
    existingMap.set(clip.id, clip);
  }

  const catalog: FootageClip[] = [
    {
      id: 'k1_a',
      chapter: 1,
      label: 'ক১-ক · ফেরিঘাটে মাহফুজের সাথে দেখা',
      description: 'তিস্তার পাড়ে প্রথম আলাপ ও আন্দোলনের পরিচয়।',
      consentState: 'green',
      requiresBlur: false,
      blurred: false,
      sensitive: false,
      speakerKey: 'mahfuz',
    },
    {
      id: 'k1_b',
      chapter: 1,
      label: 'ক১-খ · আব্দুল করিমের গল্প',
      description: 'নদীভাঙনের সাক্ষ্য; নাতির মুখ ঝাপসা রাখা জরুরি।',
      consentState: existingMap.get('k1_b')?.consentState ?? 'amber',
      requiresBlur: true,
      blurred: existingMap.get('k1_b')?.blurred ?? false,
      sensitive: true,
      speakerKey: 'abdul_karim',
      lockedReason: state.flags.ELDER_CONSENT
        ? undefined
        : 'ELDER_CONSENT লাগবে (অধ্যায় ১.২-এ অনুমতি নিন)',
    },
    {
      id: 'k1_g',
      chapter: 1,
      label: 'ক১-গ · ধসে পড়া ঘর (বৃষ্টির রাত)',
      description: 'অধ্যায় ১.৪-এ ক্যামেরা চালু করলে সংরক্ষিত হয়।',
      consentState: 'red',
      requiresBlur: true,
      blurred: existingMap.get('k1_g')?.blurred ?? false,
      sensitive: true,
      lockedReason: existingMap.has('k1_g')
        ? undefined
        : 'অধ্যায় ১.৪-এ এই ফুটেজ ধারণ করা হয়নি',
    },
    {
      id: 'k2_a',
      chapter: 2,
      label: 'ক২-ক · বাজারের অভিযান ও স্কুল সেশন',
      description: 'নাবালকের মুখ থাকলে ঝাপসা করা উচিত।',
      consentState: existingMap.get('k2_a')?.consentState ?? 'amber',
      requiresBlur: true,
      blurred: existingMap.get('k2_a')?.blurred ?? false,
      sensitive: false,
      speakerKey: 'shirin',
    },
    {
      id: 'k2_b',
      chapter: 2,
      label: 'ক২-খ · সোহেলের গল্প',
      description: 'অনলাইন বেটিং থেকে ফিরে আসার সৎ স্বীকারোক্তি।',
      consentState: state.vars.S >= 3 ? 'green' : 'amber',
      requiresBlur: false,
      blurred: false,
      sensitive: true,
      speakerKey: 'sohel',
      lockedReason:
        state.flags.SOHEL_CONFESSED && state.vars.S >= 3
          ? undefined
          : 'SOHEL_CONFESSED এবং S >= 3 প্রয়োজন',
    },
    {
      id: 'k2_g',
      chapter: 2,
      label: 'ক২-গ · সোহেলের মায়ের কণ্ঠ',
      description: state.flags.SOHEL_PRIVACY
        ? 'মুখ নয়, শুধু কণ্ঠ ব্যবহারের শর্ত।'
        : 'সোহেলের মায়ের সাক্ষ্য।',
      consentState:
        existingMap.get('k2_g')?.consentState === 'red' ? 'red' : 'amber',
      requiresBlur: true,
      blurred: existingMap.get('k2_g')?.blurred ?? false,
      sensitive: true,
      speakerKey: 'sohel_mother',
      lockedReason: state.flags.MOTHER_MET
        ? undefined
        : 'MOTHER_MET প্রয়োজন (অধ্যায় ২.৫)',
    },
    {
      id: 'k3_a',
      chapter: 3,
      label: 'ক৩-ক · লাইব্রেরি উদ্বোধন ও পাঠচক্র',
      description: 'গ্রামের শিশুদের হাতে বই তুলে দেওয়ার মুহূর্ত।',
      consentState: 'green',
      requiresBlur: false,
      blurred: false,
      sensitive: false,
      speakerKey: 'minhaj',
    },
    {
      id: 'k3_b',
      chapter: 3,
      label: 'ক৩-খ · তানিয়ার কণ্ঠ ও হাত',
      description: 'কুপির আলোয় পড়ার দৃশ্য; মায়ের মুখ ঝাপসা রাখা শর্ত।',
      consentState: state.flags.TANIA_PRIVACY ? 'amber' : 'green',
      requiresBlur: state.flags.TANIA_PRIVACY,
      blurred: existingMap.get('k3_b')?.blurred ?? false,
      sensitive: true,
      speakerKey: 'tania',
      lockedReason:
        state.vars.TN >= 3 ? undefined : 'TN >= 3 প্রয়োজন (অধ্যায় ৩)',
    },
    {
      id: 'k4_a',
      chapter: 4,
      label: 'ক৪-ক · পারভীন ও তাঁর বাবা',
      description: 'মেয়েকে পড়ানোর উদাহরণ-পরিবারের সাক্ষ্য।',
      consentState: 'green',
      requiresBlur: false,
      blurred: false,
      sensitive: false,
      speakerKey: 'parveen',
      lockedReason: state.flags.EXAMPLE_FAMILY_VISITED
        ? undefined
        : 'EXAMPLE_FAMILY_VISITED প্রয়োজন (অধ্যায় ৪.৪)',
    },
    {
      id: 'k4_b',
      chapter: 4,
      label: 'ক৪-খ · রিনার শুধু কণ্ঠের ক্লিপ',
      description: 'পরিবারের লিখিত সম্মতিতে, মুখ ও নাম ছাড়া।',
      consentState: 'amber',
      requiresBlur: true,
      blurred: existingMap.get('k4_b')?.blurred ?? false,
      sensitive: true,
      speakerKey: 'rina',
      lockedReason:
        state.vars.R >= 4 && state.flags.RINA_CAMERA_OFF && !state.flags.RINA_PRIVACY_VIOLATED
          ? undefined
          : state.flags.RINA_PRIVACY_VIOLATED
          ? 'অধ্যায় ৪-এ রিনার গোপনীয়তা ভঙ্গ হওয়ায় সম্মতি নেই'
          : 'R >= 4 এবং RINA_CAMERA_OFF প্রয়োজন (অধ্যায় ৪)',
    },
    {
      id: 'k4_violation',
      chapter: 4,
      label: 'ক৪-ক্ষতি · রিনার অনুমতিহীন ফুটেজ',
      description: 'গোপনীয়তার প্রতিশ্রুতি ভঙ্গ করে ধারণ/প্রকাশিত ফুটেজ (ব্যবহার করলে CI কমবে)।',
      consentState: 'red',
      requiresBlur: true,
      blurred: existingMap.get('k4_violation')?.blurred ?? false,
      sensitive: true,
      speakerKey: 'rina',
      lockedReason: state.flags.RINA_PRIVACY_VIOLATED
        ? undefined
        : 'অধ্যায় ৪.৫-এ সম্মতি অক্ষত রাখা হয়েছে',
    },
    {
      id: 'k4_g',
      chapter: 4,
      label: 'ক৪-গ · যৌতুকবিহীন বিবাহ',
      description: 'গাঁদাফুলের মাঠে প্রাপ্তবয়স্ক দম্পতির যৌতুকমুক্ত বিবাহ।',
      consentState: 'green',
      requiresBlur: false,
      blurred: false,
      sensitive: false,
      speakerKey: 'mahfuz',
    },
    {
      id: 'k5_a',
      chapter: 5,
      label: 'ক৫-ক · বৃক্ষরোপণ ও প্রবীণদের কথা',
      description: 'ভোরের তিস্তার বাঁধে চারা লাগানোর দৃশ্য।',
      consentState: 'green',
      requiresBlur: false,
      blurred: false,
      sensitive: false,
      speakerKey: 'mahfuz',
    },
    {
      id: 'k5_b',
      chapter: 5,
      label: 'ক৫-খ · স্মার্ট কৃষির প্রদর্শনী',
      description: state.flags.OVERSOLD_AGRI
        ? 'সতর্কতা: বাড়িয়ে বলার ঝুঁকি আছে।'
        : 'মাটি পরীক্ষা ও ড্রিপ সেচের সৎ উপস্থাপনা।',
      consentState: state.flags.OVERSOLD_AGRI ? 'amber' : 'green',
      requiresBlur: false,
      blurred: false,
      sensitive: false,
      speakerKey: 'agronomist',
    },
    {
      id: 'k_archival',
      chapter: 5,
      label: 'আর্কাইভ · [archival clip - to be sourced and cleared]',
      description:
        'আন্দোলনের পৃষ্ঠপোষকের যাচাইকৃত আর্কাইভ স্লট। কোনো কাল্পনিক সংলাপ লেখা হয়নি।',
      consentState: state.flags.PATRON_CLEARED ? 'green' : 'amber',
      requiresBlur: false,
      blurred: false,
      sensitive: false,
      lockedReason: state.flags.PATRON_CLEARED
        ? undefined
        : 'আন্দোলন সূত্র থেকে যাচাই ও অনুমতি প্রয়োজন',
    },
  ];

  // Merge user's blur selections from state.clips if already recorded,
  // and strictly lock any clip whose consent was declined.
  return catalog.map((item) => {
    const saved = existingMap.get(item.id);
    const isDeclined = state.declinedClipIds.includes(item.id);
    const merged: FootageClip = saved
      ? {
          ...item,
          blurred: saved.blurred,
          consentState:
            saved.consentState === 'red' ? 'red' : item.consentState,
        }
      : item;
    if (isDeclined) {
      return {
        ...merged,
        consentState: 'red',
        lockedReason: 'সম্মতি প্রত্যাখ্যান করা হয়েছে — ব্যবহার করা যাবে না',
      };
    }
    return merged;
  });
}

export function resolveCh1Ending(T: number): { id: string; title: string; goto: string } {
  if (T >= 6) return { id: 'open_door', title: 'খোলা দরজা', goto: 'ch1_5_end_open' };
  if (T >= 3) return { id: 'cautious_welcome', title: 'সতর্ক স্বাগত', goto: 'ch1_5_end_cautious' };
  if (T >= 0) return { id: 'closed_door', title: 'বন্ধ দরজা', goto: 'ch1_5_end_closed' };
  return { id: 'fracture', title: 'ফাটল', goto: 'ch1_5_end_fracture' };
}

export function resolveCh2Ending(S: number, T: number): { id: string; title: string; goto: string } {
  if (S >= 6 && T >= 6) return { id: 'shared_light', title: 'ভাগ করা আলো', goto: 'ch2_6_end_light' };
  if (S >= 3) return { id: 'quiet_respect', title: 'শান্ত সম্মান', goto: 'ch2_6_end_respect' };
  if (S >= 0) return { id: 'silent_distance', title: 'নীরব দূরত্ব', goto: 'ch2_6_end_distance' };
  return { id: 'broken_trust', title: 'ভাঙা বিশ্বাস', goto: 'ch2_6_end_broken' };
}

export function resolveCh3Ending(TN: number, L: number): { id: string; title: string; goto: string } {
  if (TN >= 6 && L >= 5) return { id: 'lamp_lit', title: 'প্রদীপ জ্বলল', goto: 'ch3_6_end_lamp' };
  if (TN >= 3) return { id: 'small_flame', title: 'ছোট শিখা', goto: 'ch3_6_end_flame' };
  if (TN >= 0) return { id: 'quiet_shelf', title: 'নীরব তাক', goto: 'ch3_6_end_shelf' };
  return { id: 'empty_door', title: 'ফাঁকা দরজা', goto: 'ch3_6_end_empty' };
}

export function resolveCh4Ending(
  R: number,
  F: number,
  helplineUsed: boolean,
  countdownExpired: boolean
): { id: string; title: string; goto: string } {
  if (countdownExpired) return { id: 'unresolved', title: 'অমীমাংসিত', goto: 'ch4_6_end_unresolved' };
  if (R >= 5 && F >= 4) return { id: 'ch4_open_door', title: 'খোলা দরজা', goto: 'ch4_6_end_open' };
  if (helplineUsed) return { id: 'protected_at_cost', title: 'সুরক্ষিত, কিন্তু মূল্য দিয়ে', goto: 'ch4_6_end_protected' };
  if (R >= 2 && F >= 2) return { id: 'postponed_date', title: 'পিছিয়ে যাওয়া তারিখ', goto: 'ch4_6_end_postponed' };
  return { id: 'unresolved', title: 'অমীমাংসিত', goto: 'ch4_6_end_unresolved' };
}

export function resolveCh5Ending(state: GameState): { id: string; title: string; goto: string } {
  const meter = computeCommunityMeter(state);
  const ci = computeConsentIntegrity(
    state.clips.length > 0 ? state.clips : buildCh5ClipCatalog(state),
    state.selectedClipIds,
    state.declinedClipIds
  );
  const highExposureLowCI = state.vars.E >= 10 && ci <= 2;
  if (highExposureLowCI) {
    return { id: 'loud_film', title: 'উচ্চস্বরের ছবি', goto: 'ch5_6_end_loud' };
  }
  if (meter.trust >= 12 && ci >= 4) {
    return { id: 'alokito', title: 'আলোকিত', goto: 'ch5_6_end_alokito' };
  }
  if (meter.trust >= 5 && ci >= 2) {
    return { id: 'honest_mirror', title: 'সৎ আয়না', goto: 'ch5_6_end_mirror' };
  }
  return { id: 'silent_reel', title: 'নীরব রিল', goto: 'ch5_6_end_silent' };
}

export function saveGame(state: GameState): void {
  try {
    const payload: SavePayload = {
      version: 1,
      savedAt: Date.now(),
      state,
    };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavePayload;
    if (parsed?.version !== 1 || !parsed.state) return null;
    return {
      ...createInitialGameState(),
      ...parsed.state,
      vars: { ...createInitialGameState().vars, ...parsed.state.vars },
      flags: { ...createDefaultFlags(), ...parsed.state.flags },
    };
  } catch {
    return null;
  }
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function loadSettings(): UserSettings | null {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    if (!parsed.graphics) return null;
    return {
      textSize: parsed.textSize ?? 'md',
      reduceMotion: Boolean(parsed.reduceMotion),
      soundEnabled: parsed.soundEnabled ?? true,
      voiceOverEnabled: parsed.voiceOverEnabled ?? true,
      voiceOverRate: typeof parsed.voiceOverRate === 'number' ? parsed.voiceOverRate : 1.0,
      gyroEnabled: Boolean(parsed.gyroEnabled),
      graphics: parsed.graphics,
    };
  } catch {
    return null;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export const CHAPTER_META: Record<
  ChapterNumber,
  { number: ChapterNumber; title: string; subtitle: string; startNode: string; needsNotice?: boolean }
> = {
  1: {
    number: 1,
    title: 'অধ্যায় ১: ফিরে আসা',
    subtitle: 'তিস্তার পাড়, নদীভাঙন ও মন দিয়ে শোনার শিক্ষা',
    startNode: 'ch1_1_start',
  },
  2: {
    number: 2,
    title: 'অধ্যায় ২: জিরো টলারেন্স',
    subtitle: 'মাদক ও অনলাইন বেটিংবিরোধী অভিযান ও সোহেলের স্বীকারোক্তি',
    startNode: 'ch2_1_start',
    needsNotice: true,
  },
  3: {
    number: 3,
    title: 'অধ্যায় ৩: লাইব্রেরি গ্রাম',
    subtitle: 'একটি গ্রাম, একটি লাইব্রেরি ও তানিয়ার স্বপ্ন',
    startNode: 'ch3_1_start',
  },
  4: {
    number: 4,
    title: 'অধ্যায় ৪: যৌতুকবিহীন বিবাহ',
    subtitle: 'রিনার গল্প, পরিবারের ভয় ও যৌতুকমুক্ত বিবাহ',
    startNode: 'ch4_0_entry',
    needsNotice: true,
  },
  5: {
    number: 5,
    title: 'অধ্যায় ৫: সবুজ তিস্তা',
    subtitle: 'বৃক্ষরোপণ, স্মার্ট কৃষি, সম্পাদনা কক্ষ ও গ্রামের প্রদর্শনী',
    startNode: 'ch5_0_entry',
  },
};
