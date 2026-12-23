import React from 'react';
import { X, ShieldAlert, Bug, Award } from 'lucide-react';
import type {
  ChapterNumber,
  FlagKey,
  GameState,
  QualityMode,
  TechniqueKey,
  UserSettings,
} from '../game/types';
import { CHAPTER_META } from '../game/state';
import { TECHNIQUES_META } from '../engine/quality';
import type { VoiceStatus } from '../engine/voiceOver';

interface ShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalShell: React.FC<ShellProps> = ({ title, onClose, children }) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label={title}
    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#060f0b]/90"
  >
    <div className="w-full max-w-xl max-h-[88dvh] rounded-xl bg-[#0e221b] border border-[#f7f3e9]/18 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#f7f3e9]/12">
        <h2 className="text-base sm:text-lg font-bold text-[#f7f3e9]">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="min-w-[44px] min-h-[44px] rounded-lg inline-flex items-center justify-center text-[#c2d1c8] hover:text-[#f7f3e9] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-5 doc-scroll flex-1">{children}</div>
    </div>
  </div>
);

export const ContentNoticeModal: React.FC<{
  chapter: ChapterNumber;
  onProceed: () => void;
  onSkipToResources: () => void;
}> = ({ chapter, onProceed, onSkipToResources }) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label="বিষয়বস্তু সতর্কবার্তা"
    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060f0b]/94"
  >
    <div className="w-full max-w-lg rounded-xl bg-[#0e221b] border border-[#f2b84b]/45 p-6">
      <div className="flex items-center gap-2 text-[#f2b84b] font-bold text-base mb-2">
        <ShieldAlert className="w-5 h-5" />
        <span>বিষয়বস্তু সতর্কবার্তা · অধ্যায় {chapter}</span>
      </div>
      <p className="text-sm sm:text-base text-[#f7f3e9] leading-relaxed mb-4">
        {chapter === 2
          ? 'এই অধ্যায়ে মাদকাসক্তি, অনলাইন জুয়া (বেটিং) এবং পারিবারিক লজ্জার প্রসঙ্গ আছে। কোনো গ্রাফিক দৃশ্য দেখানো হয় না।'
          : 'এই অধ্যায়ে বাল্যবিবাহ ও পারিবারিক চাপের প্রসঙ্গ আছে। কোনো গ্রাফিক দৃশ্য নেই এবং পর্দায় কখনোই বাল্যবিবাহ দেখানো হয় না।'}
      </p>
      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={onProceed}
          className="min-h-[48px] flex-1 px-5 rounded-lg bg-[#f2b84b] text-[#0c1b16] font-bold text-sm cursor-pointer hover:bg-[#ffd070]"
        >
          বুঝেছি, এগিয়ে যান
        </button>
        <button
          type="button"
          onClick={onSkipToResources}
          className="min-h-[48px] px-4 rounded-lg bg-[#162d24] border border-[#f7f3e9]/20 text-[#f7f3e9] font-semibold text-sm cursor-pointer"
        >
          সহায়তা তথ্য দেখুন
        </button>
      </div>
    </div>
  </div>
);

export const ChapterSelectModal: React.FC<{
  gameState: GameState;
  onSelect: (ch: ChapterNumber) => void;
  onClose: () => void;
}> = ({ gameState, onSelect, onClose }) => (
  <ModalShell title="অধ্যায় তালিকা" onClose={onClose}>
    <div className="space-y-2.5">
      {([1, 2, 3, 4, 5] as ChapterNumber[]).map((num) => {
        const meta = CHAPTER_META[num];
        const ending = gameState.chapterEndings[num];
        return (
          <button
            key={num}
            type="button"
            onClick={() => onSelect(num)}
            className="w-full min-h-[60px] text-left p-4 rounded-lg bg-[#132920] border border-[#f7f3e9]/15 hover:border-[#f2b84b] cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#f7f3e9] text-sm sm:text-base">{meta.title}</span>
              {ending && <span className="text-xs text-[#3cb371] font-semibold">{ending.title}</span>}
            </div>
            <p className="text-xs text-[#a9bfb3] mt-0.5">{meta.subtitle}</p>
          </button>
        );
      })}
    </div>
  </ModalShell>
);

export const HistoryModal: React.FC<{
  history: GameState['history'];
  onClose: () => void;
}> = ({ history, onClose }) => (
  <ModalShell title="সংলাপের ইতিহাস (শেষ ৩০ লাইন)" onClose={onClose}>
    {history.length === 0 ? (
      <p className="text-sm text-[#a9bfb3]">এখনো কোনো সংলাপ সংরক্ষিত হয়নি।</p>
    ) : (
      <div className="space-y-3">
        {[...history].reverse().map((entry, idx) => (
          <div key={`${entry.nodeId}_${idx}`} className="pb-2.5 border-b border-[#f7f3e9]/10">
            <div className="text-xs text-[#f2b84b] font-semibold">
              {entry.speaker} · অধ্যায় {entry.chapter}
            </div>
            <p className="text-sm text-[#f7f3e9] mt-0.5">{entry.text}</p>
          </div>
        ))}
      </div>
    )}
  </ModalShell>
);

export const SupportModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <ModalShell title="সহায়তা ও নিরাপত্তা তথ্য" onClose={onClose}>
    <div className="space-y-4 text-sm text-[#e0ece5] leading-relaxed">
      <div className="p-3.5 rounded-lg bg-[#132920] border border-[#f2b84b]/30">
        <div className="font-bold text-[#f2b84b] mb-1">স্থানীয় হেল্পলাইন (যাচাইকৃত তথ্য)</div>
        <p>[local helpline numbers to be verified by local partners]</p>
        <p className="mt-1 text-xs text-[#a9bfb3]">
          [আনুষ্ঠানিক হেল্পলাইন নম্বর স্থানীয় অংশীদারদের দ্বারা যাচাই করে বসাতে হবে]
        </p>
      </div>
      <div>
        <div className="font-bold text-[#f7f3e9] mb-1">নীতি ও গোপনীয়তা</div>
        <p>
          এই গেমের সব চরিত্র কাল্পনিক সমন্বিত চরিত্র। কোনো বাস্তব ব্যক্তির মুখ, কণ্ঠ বা বানানো বক্তব্য ব্যবহার করা হয়নি। আন্দোলনের পৃষ্ঠপোষক কেবল যাচাইকৃত আর্কাইভ স্লটে উল্লেখিত।
        </p>
      </div>
      <div>
        <div className="font-bold text-[#f7f3e9] mb-1">আন্দোলনে যুক্ত হোন</div>
        <p className="text-[#f2b84b] font-semibold">alokitolalmonirhat.org/get-involved</p>
      </div>
    </div>
  </ModalShell>
);

export const SettingsModal: React.FC<{
  settings: UserSettings;
  voiceStatus: VoiceStatus;
  voiceName: string | null;
  onTestVoice: () => void;
  onChange: (next: UserSettings) => void;
  onRequestGyro: () => void;
  onClose: () => void;
}> = ({ settings, voiceStatus, voiceName, onTestVoice, onChange, onRequestGyro, onClose }) => {
  const toggleTech = (key: TechniqueKey) => {
    onChange({
      ...settings,
      graphics: {
        ...settings.graphics,
        techniques: {
          ...settings.graphics.techniques,
          [key]: !settings.graphics.techniques[key],
        },
      },
    });
  };

  const setQualityMode = (mode: QualityMode) => {
    const activeTier = mode === 'auto' ? settings.graphics.activeTier : mode;
    onChange({
      ...settings,
      graphics: {
        ...settings.graphics,
        mode,
        activeTier,
      },
    });
  };

  return (
    <ModalShell title="সেটিংস ও গ্রাফিক্স প্যানেল" onClose={onClose}>
      <div className="space-y-5">
        {/* General Accessibility */}
        <section className="space-y-3">
          <div className="text-sm font-bold text-[#f2b84b]">সাধারণ ও পাঠযোগ্যতা</div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-[#f7f3e9]">লেখার আকার</span>
            <div className="flex gap-1.5">
              {(['sm', 'md', 'lg'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onChange({ ...settings, textSize: sz })}
                  className={`min-h-[40px] px-3 rounded border text-xs font-semibold cursor-pointer ${
                    settings.textSize === sz
                      ? 'bg-[#f2b84b] text-[#0c1b16] border-[#f2b84b]'
                      : 'bg-[#132920] text-[#f7f3e9] border-[#f7f3e9]/20'
                  }`}
                >
                  {sz === 'sm' ? 'ছোট' : sz === 'md' ? 'মাঝারি' : 'বড়'}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between text-sm text-[#f7f3e9] cursor-pointer min-h-[44px]">
            <span>Reduce Motion (কম নড়াচড়া)</span>
            <input
              type="checkbox"
              checked={settings.reduceMotion}
              onChange={(e) => onChange({ ...settings, reduceMotion: e.target.checked })}
              className="w-5 h-5 accent-[#f2b84b]"
            />
          </label>

          <label className="flex items-center justify-between text-sm text-[#f7f3e9] cursor-pointer min-h-[44px]">
            <span>Battery Saver (৩০ fps সীমা)</span>
            <input
              type="checkbox"
              checked={settings.graphics.batterySaver}
              onChange={(e) =>
                onChange({
                  ...settings,
                  graphics: { ...settings.graphics, batterySaver: e.target.checked },
                })
              }
              className="w-5 h-5 accent-[#f2b84b]"
            />
          </label>

          <div className="flex items-center justify-between gap-2 min-h-[44px]">
            <span className="text-sm text-[#f7f3e9]">জাইরোস্কোপ প্যারালাক্স</span>
            <button
              type="button"
              onClick={onRequestGyro}
              className="min-h-[40px] px-3 rounded-lg bg-[#132920] border border-[#f7f3e9]/20 text-xs font-semibold text-[#f7f3e9] hover:border-[#f2b84b] cursor-pointer"
            >
              {settings.gyroEnabled ? 'সক্রিয় ✓' : 'অনুমতি দিন'}
            </button>
          </div>
        </section>

        {/* Bangla Voice-Over */}
        <section className="space-y-3 pt-4 border-t border-[#f7f3e9]/12">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#f2b84b]">ভয়েস-ওভার (বাংলা কণ্ঠ)</span>
            <span className="text-xs text-[#a9bfb3]">
              {voiceStatus === 'ready-bd'
                ? 'bn-BD প্রস্তুত'
                : voiceStatus === 'ready-in'
                ? 'bn-IN প্রস্তুত'
                : voiceStatus === 'ready-bn'
                ? 'বাংলা ভয়েস প্রস্তুত'
                : 'ভয়েস প্যাক নেই'}
            </span>
          </div>

          <label className="flex items-center justify-between text-sm text-[#f7f3e9] cursor-pointer min-h-[44px]">
            <span>স্বয়ংক্রিয় ভয়েস-ওভার</span>
            <input
              type="checkbox"
              checked={settings.voiceOverEnabled}
              onChange={(e) => onChange({ ...settings, voiceOverEnabled: e.target.checked })}
              className="w-5 h-5 accent-[#f2b84b]"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs text-[#e0ece5]">
              <span>কথার গতি</span>
              <span className="tabular-nums">{settings.voiceOverRate.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={0.8}
              max={1.25}
              step={0.05}
              value={settings.voiceOverRate}
              onChange={(e) =>
                onChange({ ...settings, voiceOverRate: parseFloat(e.target.value) })
              }
              className="w-full accent-[#f2b84b]"
            />
          </label>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#a9bfb3] truncate">
              {voiceName
                ? `কণ্ঠ: ${voiceName}`
                : 'Chrome/Edge বা Android ফোনে বাংলা (bn-BD) ভয়েস প্যাক চালু করুন।'}
            </span>
            <button
              type="button"
              onClick={onTestVoice}
              className="min-h-[38px] px-3 rounded-lg bg-[#145334] border border-[#f2b84b]/40 text-xs font-semibold text-[#f7f3e9] hover:border-[#f2b84b] cursor-pointer shrink-0"
            >
              নমুনা শুনুন
            </button>
          </div>
        </section>

        {/* Quality Tier */}
        <section className="space-y-3 pt-4 border-t border-[#f7f3e9]/12">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#f2b84b]">মানের স্তর (Quality Tier)</span>
            <span className="text-xs text-[#a9bfb3]">সক্রিয়: {settings.graphics.activeTier.toUpperCase()}</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {(['auto', 'low', 'medium', 'high'] as QualityMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setQualityMode(m)}
                className={`min-h-[42px] rounded border text-xs font-semibold cursor-pointer ${
                  settings.graphics.mode === m
                    ? 'bg-[#f2b84b] text-[#0c1b16] border-[#f2b84b]'
                    : 'bg-[#132920] text-[#f7f3e9] border-[#f7f3e9]/20'
                }`}
              >
                {m === 'auto' ? 'Auto' : m === 'low' ? 'Low' : m === 'medium' ? 'Med' : 'High'}
              </button>
            ))}
          </div>

          {/* Exposure slider */}
          <label className="block space-y-1.5">
            <div className="flex justify-between text-xs text-[#e0ece5]">
              <span>এক্সপোজার (ACES Exposure)</span>
              <span className="tabular-nums">{settings.graphics.exposure.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.75}
              max={1.45}
              step={0.01}
              value={settings.graphics.exposure}
              onChange={(e) =>
                onChange({
                  ...settings,
                  graphics: { ...settings.graphics, exposure: parseFloat(e.target.value) },
                })
              }
              className="w-full accent-[#f2b84b]"
            />
          </label>
        </section>

        {/* All 12 Visual Techniques */}
        <section className="space-y-2 pt-4 border-t border-[#f7f3e9]/12">
          <div className="text-sm font-bold text-[#f2b84b] mb-2">১২টি ভিজ্যুয়াল টেকনিক</div>
          <div className="space-y-1.5">
            {TECHNIQUES_META.map((t) => (
              <label
                key={t.key}
                className="flex items-start justify-between gap-3 py-2 border-b border-[#f7f3e9]/8 cursor-pointer"
              >
                <div>
                  <div className="text-xs sm:text-sm font-semibold text-[#f7f3e9]">
                    {t.index}. {t.label}
                  </div>
                  <div className="text-[11px] text-[#9fb8aa]">{t.hint}</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.graphics.techniques[t.key]}
                  onChange={() => toggleTech(t.key)}
                  className="w-5 h-5 mt-0.5 accent-[#f2b84b] shrink-0"
                />
              </label>
            ))}
          </div>
        </section>
      </div>
    </ModalShell>
  );
};

export const DebugModal: React.FC<{
  gameState: GameState;
  onJumpChapter: (ch: ChapterNumber) => void;
  onToggleFlag: (flag: FlagKey) => void;
  onClose: () => void;
}> = ({ gameState, onJumpChapter, onToggleFlag, onClose }) => (
  <ModalShell title="ডিবাগ প্যানেল (ট্রিপল-ট্যাপ)" onClose={onClose}>
    <div className="space-y-4 text-xs">
      <div className="flex items-center gap-2 text-[#f2b84b] font-semibold">
        <Bug className="w-4 h-4" />
        <span>অধ্যায়ে যান</span>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {([1, 2, 3, 4, 5] as ChapterNumber[]).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onJumpChapter(c)}
            className="min-h-[40px] rounded bg-[#132920] border border-[#f2b84b]/40 text-[#f7f3e9] font-bold cursor-pointer"
          >
            Ch {c}
          </button>
        ))}
      </div>
      <div>
        <div className="font-bold text-[#f2b84b] mb-1">Variables</div>
        <div className="grid grid-cols-2 gap-1 text-[#e0ece5] tabular-nums">
          {Object.entries(gameState.vars).map(([k, v]) => (
            <div key={k} className="bg-[#132920] px-2.5 py-1.5 rounded flex justify-between">
              <span>{k}</span>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
      </div>
      <div>
        <div className="font-bold text-[#f2b84b] mb-1">Flags</div>
        <div className="grid grid-cols-2 gap-1">
          {(Object.keys(gameState.flags) as FlagKey[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onToggleFlag(f)}
              className={`px-2 py-1.5 rounded text-left border cursor-pointer ${
                gameState.flags[f]
                  ? 'bg-[#145334] border-[#3cb371] text-[#f7f3e9]'
                  : 'bg-[#0b1612] border-[#f7f3e9]/10 text-[#8ea398]'
              }`}
            >
              {f}: {gameState.flags[f] ? 'ON' : 'OFF'}
            </button>
          ))}
        </div>
      </div>
    </div>
  </ModalShell>
);

export const CreditsModal: React.FC<{
  gameState: GameState;
  onReEdit: () => void;
  onRestart: () => void;
  onClose: () => void;
}> = ({ gameState, onReEdit, onRestart, onClose }) => {
  const ending = gameState.chapterEndings[5];
  return (
    <ModalShell title="উপসংহার ও ক্রেডিট" onClose={onClose}>
      <div className="space-y-4 text-center">
        <Award className="w-10 h-10 text-[#f2b84b] mx-auto" />
        <div>
          <div className="text-xs text-[#f2b84b] font-semibold">চূড়ান্ত পরিণতি</div>
          <h3 className="text-2xl font-bold text-[#f7f3e9] mt-0.5">{ending?.title ?? 'আলোকিত'}</h3>
        </div>
        <p className="text-base text-[#f7f3e9] font-medium">
          “ছবি শেষ হয়, কাজ শেষ হয় না।”
        </p>
        <p className="text-sm text-[#c2d1c8] leading-relaxed">
          এই গল্পের চরিত্রগুলো কাল্পনিক, কিন্তু আন্দোলনটি বাস্তব। আপনিও স্বেচ্ছাসেবী হতে পারেন।
        </p>
        <div className="py-2.5 px-4 rounded-lg bg-[#145334]/75 border border-[#f2b84b]/40 text-sm font-bold text-[#f2b84b]">
          alokitolalmonirhat.org/get-involved
        </div>
        <p className="text-xs text-[#9fb8aa]">
          তিস্তার পাড় থেকে সবুজ স্বপ্ন · [archival clip - to be sourced and cleared] · [local helpline numbers to be verified by local partners]
        </p>
        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <button
            type="button"
            onClick={onReEdit}
            className="min-h-[48px] flex-1 rounded-lg bg-[#132920] border border-[#f7f3e9]/20 text-[#f7f3e9] font-semibold text-sm cursor-pointer hover:border-[#f2b84b]"
          >
            আবার সম্পাদনা করুন (Re-edit)
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[48px] flex-1 rounded-lg bg-[#f2b84b] text-[#0c1b16] font-bold text-sm cursor-pointer hover:bg-[#ffd070]"
          >
            শিরোনাম পর্দায় ফিরুন
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
