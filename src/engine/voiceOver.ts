/**
 * Client-side Bangla Voice-Over Engine (Web Speech API, zero backend / zero external audio files).
 * Character pitch & pacing profiles follow Alokito_VoiceOver_Guide_Bangla.pdf.
 */

export type VoiceStatus =
  | 'ready-bd'
  | 'ready-in'
  | 'ready-bn'
  | 'missing'
  | 'unsupported';

export interface VoiceProfile {
  rate: number;
  pitch: number;
  volume: number;
  label: string;
}

const DEFAULT_PROFILE: VoiceProfile = {
  rate: 0.92,
  pitch: 0.98,
  volume: 1.0,
  label: 'স্বাভাবিক',
};

const VOICE_PROFILES: Record<string, VoiceProfile> = {
  // Narrator / Filmmaker
  narrator: { rate: 0.86, pitch: 0.9, volume: 0.96, label: 'নিচু, চিন্তাশীল ও ধীর' },
  filmmaker: { rate: 0.94, pitch: 0.98, volume: 0.96, label: 'নরম ও কৌতূহলী' },
  // Primary cast
  mahfuz: { rate: 0.92, pitch: 0.88, volume: 1.0, label: 'উষ্ণ ও স্থির' },
  shirin: { rate: 0.94, pitch: 1.05, volume: 1.0, label: 'দৃঢ় ও শান্ত' },
  sohel: { rate: 0.88, pitch: 0.95, volume: 0.95, label: 'তরুণ, ধীর ও সংযত' },
  rina: { rate: 0.88, pitch: 1.15, volume: 0.92, label: 'নিচু, সতর্ক ও ধীর' },
  tania: { rate: 1.02, pitch: 1.22, volume: 1.0, label: 'উজ্জ্বল ও কৌতূহলী' },
  minhaj: { rate: 0.95, pitch: 0.97, volume: 0.98, label: 'নম্র ও স্থির' },
  // Elders & parents
  abdul_karim: { rate: 0.8, pitch: 0.78, volume: 0.96, label: 'ভারী, ক্লান্ত ও ধীর' },
  anwar: { rate: 0.87, pitch: 0.82, volume: 1.0, label: 'শক্ত ও গম্ভীর' },
  tania_father: { rate: 0.86, pitch: 0.82, volume: 0.98, label: 'দৃঢ় ও বাস্তববাদী' },
  habib: { rate: 0.88, pitch: 0.84, volume: 0.98, label: 'সন্দেহবাদী ও ধীর' },
  jalil: { rate: 0.9, pitch: 0.85, volume: 0.98, label: 'গম্ভীর ও সরাসরি' },
  headmaster: { rate: 0.89, pitch: 0.86, volume: 0.98, label: 'সংযত ও দায়িত্বশীল' },
  groom_father: { rate: 0.88, pitch: 0.83, volume: 0.98, label: 'শান্ত ও আন্তরিক' },
  parveen_father: { rate: 0.88, pitch: 0.84, volume: 0.96, label: 'ভাবুক ও ধীর' },
  // Women & mothers
  sohel_mother: { rate: 0.88, pitch: 1.06, volume: 0.94, label: 'মমতাময়ী ও ধীর' },
  tania_mother: { rate: 0.89, pitch: 1.08, volume: 0.96, label: 'নরম ও স্নেহশীল' },
  nurjahan: { rate: 0.86, pitch: 1.04, volume: 0.94, label: 'ব্যথিত ও ধীর' },
  salma: { rate: 0.94, pitch: 1.08, volume: 0.98, label: 'দায়িত্বশীল ও শান্ত' },
  parveen: { rate: 0.95, pitch: 1.1, volume: 0.98, label: 'আত্মবিশ্বাসী ও স্থির' },
  rina_mother: { rate: 0.87, pitch: 1.05, volume: 0.94, label: 'চিন্তিত ও মমতাময়ী' },
  bride_mother: { rate: 0.92, pitch: 1.07, volume: 0.98, label: 'স্বস্তি ও উষ্ণতা' },
  bride: { rate: 0.95, pitch: 1.14, volume: 0.98, label: 'শান্ত ও দৃঢ়' },
  groom: { rate: 0.94, pitch: 0.92, volume: 0.98, label: 'স্পষ্ট ও বিনয়ী' },
  helpline: { rate: 0.94, pitch: 1.02, volume: 0.95, label: 'সতর্ক ও সহায়ক' },
  // Youth / community
  rafiq: { rate: 0.98, pitch: 1.12, volume: 0.98, label: 'তরুণ ও সচেতন' },
  sabur: { rate: 0.9, pitch: 0.88, volume: 0.98, label: 'সহজ ও প্রশ্নশীল' },
  agronomist: { rate: 0.96, pitch: 0.96, volume: 0.98, label: 'স্পষ্ট ও শিক্ষণীয়' },
};

/**
 * Resolve voice pacing & pitch by speakerKey first, then Bangla speaker label fallback.
 */
export function resolveVoiceProfile(speakerKey?: string, speakerLabel?: string): VoiceProfile {
  if (speakerKey && VOICE_PROFILES[speakerKey]) {
    return VOICE_PROFILES[speakerKey];
  }
  const label = (speakerLabel ?? '').trim();
  if (label.includes('বর্ণনাকারী') || label.includes('কণ্ঠস্বর')) return VOICE_PROFILES.narrator;
  if (label.includes('নির্মাতা')) return VOICE_PROFILES.filmmaker;
  if (label.includes('মাহফুজ')) return VOICE_PROFILES.mahfuz;
  if (label.includes('শিরিন')) return VOICE_PROFILES.shirin;
  if (label.includes('সোহেলের মা')) return VOICE_PROFILES.sohel_mother;
  if (label.includes('সোহেল')) return VOICE_PROFILES.sohel;
  if (label.includes('রিনার মা')) return VOICE_PROFILES.rina_mother;
  if (label.includes('রিনা')) return VOICE_PROFILES.rina;
  if (label.includes('কনের মা')) return VOICE_PROFILES.bride_mother;
  if (label.includes('কনে')) return VOICE_PROFILES.bride;
  if (label.includes('বরের বাবা')) return VOICE_PROFILES.groom_father;
  if (label.includes('বর')) return VOICE_PROFILES.groom;
  if (label.includes('হেল্পলাইন')) return VOICE_PROFILES.helpline;
  if (label.includes('তানিয়ার মা') || label.includes('তানিয়ার মা')) return VOICE_PROFILES.tania_mother;
  if (label.includes('তানিয়ার বাবা') || label.includes('তানিয়ার বাবা')) return VOICE_PROFILES.tania_father;
  if (label.includes('তানিয়া') || label.includes('তানিয়া')) return VOICE_PROFILES.tania;
  if (label.includes('মিনহাজ')) return VOICE_PROFILES.minhaj;
  if (label.includes('আব্দুল করিম') || label.includes('প্রবীণ')) return VOICE_PROFILES.abdul_karim;
  if (label.includes('আনোয়ার') || label.includes('আনোয়ার')) return VOICE_PROFILES.anwar;
  if (label.includes('নূরজাহান') || label.includes('প্রতিবেশী')) return VOICE_PROFILES.nurjahan;
  if (label.includes('রফিক')) return VOICE_PROFILES.rafiq;
  if (label.includes('হাবিব')) return VOICE_PROFILES.habib;
  if (label.includes('জলিল')) return VOICE_PROFILES.jalil;
  if (label.includes('সালমা')) return VOICE_PROFILES.salma;
  if (label.includes('প্রধান শিক্ষক')) return VOICE_PROFILES.headmaster;
  if (label.includes('পারভীনের বাবা')) return VOICE_PROFILES.parveen_father;
  if (label.includes('পারভীন')) return VOICE_PROFILES.parveen;
  if (label.includes('সবুর')) return VOICE_PROFILES.sabur;
  if (label.includes('কৃষিবিদ')) return VOICE_PROFILES.agronomist;
  return DEFAULT_PROFILE;
}

/**
 * Strip stage directions `( ... )` and archival/placeholder markers `[ ... ]`
 * so speech synthesis reads only spoken dialogue cleanly.
 */
export function cleanSpeechText(raw: string): string {
  return raw
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface VoiceStateSnapshot {
  status: VoiceStatus;
  voiceName: string | null;
  speaking: boolean;
}

export class BanglaVoiceOver {
  private synth: SpeechSynthesis | null = null;
  private selectedVoice: SpeechSynthesisVoice | null = null;
  private status: VoiceStatus = 'unsupported';
  private speaking = false;
  private listeners = new Set<(snap: VoiceStateSnapshot) => void>();
  private boundVoicesChanged: (() => void) | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.refreshVoices();
      this.boundVoicesChanged = () => this.refreshVoices();
      this.synth.addEventListener?.('voiceschanged', this.boundVoicesChanged);
    }
  }

  public getSnapshot(): VoiceStateSnapshot {
    return {
      status: this.status,
      voiceName: this.selectedVoice?.name ?? null,
      speaking: this.speaking,
    };
  }

  public subscribe(fn: (snap: VoiceStateSnapshot) => void): () => void {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public refreshVoices(): void {
    if (!this.synth) {
      this.status = 'unsupported';
      this.selectedVoice = null;
      this.emit();
      return;
    }
    const voices = this.synth.getVoices();
    const lower = (v: SpeechSynthesisVoice) => `${v.lang} ${v.name}`.toLowerCase();

    const bd = voices.find((v) => v.lang.toLowerCase() === 'bn-bd' || lower(v).includes('bangladesh'));
    const ind = voices.find((v) => v.lang.toLowerCase() === 'bn-in' || lower(v).includes('india') && v.lang.toLowerCase().startsWith('bn'));
    const anyBn = voices.find((v) => v.lang.toLowerCase().startsWith('bn') || lower(v).includes('bengali') || lower(v).includes('bangla'));

    if (bd) {
      this.selectedVoice = bd;
      this.status = 'ready-bd';
    } else if (ind) {
      this.selectedVoice = ind;
      this.status = 'ready-in';
    } else if (anyBn) {
      this.selectedVoice = anyBn;
      this.status = 'ready-bn';
    } else {
      this.selectedVoice = null;
      this.status = 'missing';
    }
    this.emit();
  }

  public speak(
    text: string,
    opts: { speakerKey?: string; speakerLabel?: string; rateMultiplier?: number; allowMissingAlert?: boolean } = {}
  ): boolean {
    if (!this.synth) return false;
    this.refreshVoicesIfNeeded();
    const cleaned = cleanSpeechText(text);
    if (!cleaned) {
      this.stop();
      return false;
    }
    // Never read Bangla script through an English-only fallback voice silently
    if (!this.selectedVoice) {
      this.stop();
      return false;
    }

    this.synth.cancel();
    const profile = resolveVoiceProfile(opts.speakerKey, opts.speakerLabel);
    const mult = Math.max(0.75, Math.min(1.3, opts.rateMultiplier ?? 1.0));
    const utter = new SpeechSynthesisUtterance(cleaned);
    utter.voice = this.selectedVoice;
    utter.lang = this.selectedVoice.lang || 'bn-BD';
    utter.rate = Math.max(0.65, Math.min(1.4, profile.rate * mult));
    utter.pitch = Math.max(0.65, Math.min(1.4, profile.pitch));
    utter.volume = profile.volume;

    utter.onstart = () => {
      this.speaking = true;
      this.emit();
    };
    utter.onend = () => {
      this.speaking = false;
      this.emit();
    };
    utter.onerror = () => {
      this.speaking = false;
      this.emit();
    };

    try {
      this.synth.speak(utter);
      this.speaking = true;
      this.emit();
      return true;
    } catch {
      this.speaking = false;
      this.emit();
      return false;
    }
  }

  private refreshVoicesIfNeeded(): void {
    if (!this.selectedVoice && this.synth) {
      this.refreshVoices();
    }
  }

  public stop(): void {
    if (this.synth) {
      try {
        this.synth.cancel();
      } catch {
        // ignore
      }
    }
    if (this.speaking) {
      this.speaking = false;
      this.emit();
    }
  }

  public dispose(): void {
    this.stop();
    if (this.synth && this.boundVoicesChanged) {
      this.synth.removeEventListener?.('voiceschanged', this.boundVoicesChanged);
    }
    this.listeners.clear();
  }
}
