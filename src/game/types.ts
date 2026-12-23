export type ChapterNumber = 1 | 2 | 3 | 4 | 5;

export type QualityTier = 'low' | 'medium' | 'high';
export type QualityMode = 'auto' | QualityTier;

export type TechniqueKey =
  | 'proceduralNoise'
  | 'normalMapping'
  | 'roughnessMap'
  | 'ambientOcclusion'
  | 'softShadows'
  | 'subsurfaceScattering'
  | 'planarReflection'
  | 'waterCaustics'
  | 'fresnelRim'
  | 'volumetricFog'
  | 'emissiveBloom'
  | 'acesToneMapping';

export type TechniqueSettings = Record<TechniqueKey, boolean>;

export interface GraphicsSettings {
  mode: QualityMode;
  activeTier: QualityTier;
  batterySaver: boolean;
  exposure: number;
  techniques: TechniqueSettings;
}

export interface UserSettings {
  textSize: 'sm' | 'md' | 'lg';
  reduceMotion: boolean;
  soundEnabled: boolean;
  voiceOverEnabled: boolean;
  voiceOverRate: number;
  gyroEnabled: boolean;
  graphics: GraphicsSettings;
}

export type FlagKey =
  | 'MAHFUZ_OPEN'
  | 'ELDER_CONSENT'
  | 'PROMISE_SCREEN'
  | 'SEED_BETTING'
  | 'SEED_MARRIAGE'
  | 'RAFIQ_APPROACHED'
  | 'RAFIQ_RESOLVED'
  | 'HELPED_FAMILY'
  | 'SOHEL_CONFESSED'
  | 'SOHEL_PRIVACY'
  | 'MOTHER_MET'
  | 'TANIA_SCHOLAR'
  | 'TANIA_PRIVACY'
  | 'FATHER_AGREED'
  | 'HABIB_VISIT'
  | 'JALIL_TALKED'
  | 'EXAMPLE_FAMILY_VISITED'
  | 'EXAMPLE_UNLOCKED'
  | 'HELPLINE_USED'
  | 'RINA_CAMERA_OFF'
  | 'RINA_PRIVACY'
  | 'RINA_PRESSURE'
  | 'RINA_PRIVACY_VIOLATED'
  | 'CH4_COUNTDOWN_EXPIRED'
  | 'HEADMASTER_ALLY'
  | 'TEACHER_ALLY'
  | 'SHAME_FLAG'
  | 'OVERSOLD_AGRI'
  | 'PATRON_CLEARED';

export type NumericVar = 'T' | 'A' | 'E' | 'S' | 'TN' | 'R' | 'F' | 'L' | 'G' | 'CI';

export type ConsentState = 'green' | 'amber' | 'red';

export type DocumentaryTone = 'hopeful' | 'honest' | 'dramatic';

export interface FootageClip {
  id: string;
  chapter: ChapterNumber;
  label: string;
  description: string;
  consentState: ConsentState;
  requiresBlur: boolean;
  blurred: boolean;
  sensitive: boolean;
  speakerKey?: string;
  lockedReason?: string;
}

export interface StateCondition {
  minVar?: Partial<Record<NumericVar, number>>;
  maxVar?: Partial<Record<NumericVar, number>>;
  flagTrue?: FlagKey[];
  flagFalse?: FlagKey[];
  minInterviewsDone?: number;
  minPersuasionUsed?: number;
  endingIn?: string[];
}

export interface StateEffect {
  vars?: Partial<Record<NumericVar, number>>;
  setFlags?: Partial<Record<FlagKey, boolean>>;
  addClip?: Omit<FootageClip, 'blurred'>;
  interviewCompleted?: string;
  cameraOff?: boolean;
  cameraOn?: boolean;
  countdownDays?: number;
  markChapterEnding?: { chapter: ChapterNumber; endingId: string; title: string };
  toast?: string;
}

export type CameraShotId =
  | 'ghat_wide'
  | 'ghat_mahfuz'
  | 'erosion_elder'
  | 'courtyard_wide'
  | 'courtyard_nurjahan'
  | 'courtyard_rafiq'
  | 'courtyard_habib'
  | 'collapse_rain'
  | 'ghat_night'
  | 'camp_wide'
  | 'camp_shirin'
  | 'bazaar_wide'
  | 'bazaar_jalil'
  | 'bazaar_rafiq'
  | 'tea_stall'
  | 'school_session'
  | 'sohel_mother'
  | 'camp_dawn'
  | 'library_empty'
  | 'library_shelves'
  | 'library_tania'
  | 'library_lantern'
  | 'rice_field'
  | 'library_opening'
  | 'repair_field_dusk'
  | 'rina_courtyard'
  | 'school_corridor'
  | 'father_verandah'
  | 'example_family'
  | 'crisis_phone'
  | 'ch4_ghat_dawn'
  | 'wedding_field'
  | 'embankment_sunrise'
  | 'smart_agri'
  | 'editing_room'
  | 'consent_doorstep'
  | 'screening_field'
  | 'ghat_dawn';

export type NodeType =
  | 'line'
  | 'choice'
  | 'interview'
  | 'dilemma'
  | 'allocate'
  | 'editing'
  | 'consent_round'
  | 'ending';

export type InterviewTone = 'gentle' | 'direct' | 'curious';

export interface ChoiceOption {
  id: string;
  text: string;
  sublabel?: string;
  tone?: InterviewTone;
  effects?: StateEffect;
  goto: string;
  requires?: StateCondition;
  requiresCameraOff?: boolean;
  requiresCameraOn?: boolean;
  persuasionKey?: 'arg_law' | 'arg_example' | 'arg_fear' | 'arg_silence' | 'arg_shame';
  hideWhenLocked?: boolean;
}

export interface AllocationTask {
  id: string;
  title: string;
  description: string;
  effects: StateEffect;
  summaryLine: string;
}

export interface StoryNode {
  id: string;
  chapter: ChapterNumber;
  sceneId: string;
  shot: CameraShotId;
  type: NodeType;
  speaker: string;
  speakerKey?: string;
  text: string;
  ambientNote?: string;
  condition?: StateCondition;
  fallbackGoto?: string;
  next?: string;
  nextByCondition?: Array<{ condition: StateCondition; goto: string }>;
  effectsOnEnter?: StateEffect;
  choices?: ChoiceOption[];
  interviewTarget?: 'nurjahan' | 'rafiq' | 'habib';
  dilemmaSeconds?: number;
  dilemmaDefaultChoiceId?: string;
  allocationBudget?: number;
  allocationTasks?: AllocationTask[];
  allocationDoneGoto?: string;
  isPersuasionLoop?: boolean;
  maxPersuasionRounds?: number;
  endingId?: string;
  endingTitle?: string;
  endingNote?: string;
  nextChapter?: ChapterNumber;
  isFinalEnding?: boolean;
  rain?: boolean;
}

export interface HistoryEntry {
  nodeId: string;
  chapter: ChapterNumber;
  speaker: string;
  text: string;
  timestamp: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'positive' | 'negative' | 'neutral';
}

export interface WaypointDef {
  id: string;
  label: string;
  position: [number, number, number];
  lookAt: [number, number, number];
  note: string;
}

export interface GameState {
  chapter: ChapterNumber;
  nodeId: string;
  vars: Record<NumericVar, number>;
  flags: Record<FlagKey, boolean>;
  clips: FootageClip[];
  selectedClipIds: string[];
  declinedClipIds: string[];
  filmTone: DocumentaryTone;
  cameraOn: boolean;
  askedConsentOnNode: Record<string, boolean>;
  interviewsDone: string[];
  allocatedTaskIds: Record<string, string[]>;
  persuasionUsed: string[];
  countdownDays: number | null;
  chapterEndings: Partial<Record<ChapterNumber, { endingId: string; title: string }>>;
  history: HistoryEntry[];
  unlockedChapters: ChapterNumber[];
  contentNoticeSeen: Partial<Record<ChapterNumber, boolean>>;
  finalEndingId: string | null;
}

export interface CommunityMeter {
  trust: number;
  awareness: number;
  youthEngagement: number;
}

export interface SavePayload {
  version: 1;
  savedAt: number;
  state: GameState;
}
