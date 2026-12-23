import React, { useMemo, useState } from 'react';
import { Check, EyeOff, Film, Lock, ShieldCheck, X } from 'lucide-react';
import type { DocumentaryTone, FootageClip, GameState } from '../game/types';
import { buildCh5ClipCatalog, computeConsentIntegrity } from '../game/state';

interface EditingSuiteModalProps {
  gameState: GameState;
  onConfirm: (selectedIds: string[], updatedClips: FootageClip[], tone: DocumentaryTone) => void;
  onClose: () => void;
}

export const EditingSuiteModal: React.FC<EditingSuiteModalProps> = ({
  gameState,
  onConfirm,
  onClose,
}) => {
  const initialCatalog = useMemo(() => buildCh5ClipCatalog(gameState), [gameState]);
  const [clips, setClips] = useState<FootageClip[]>(initialCatalog);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const declined = new Set(gameState.declinedClipIds);
    const locked = new Set(initialCatalog.filter((c) => Boolean(c.lockedReason)).map((c) => c.id));
    if (gameState.selectedClipIds.length > 0) {
      return gameState.selectedClipIds.filter((id) => !declined.has(id) && !locked.has(id));
    }
    return initialCatalog
      .filter((c) => !c.lockedReason && !declined.has(c.id) && c.consentState === 'green')
      .slice(0, 4)
      .map((c) => c.id);
  });
  const [tone, setTone] = useState<DocumentaryTone>(gameState.filmTone);

  const ci = computeConsentIntegrity(clips, selectedIds, gameState.declinedClipIds);

  const toggleClip = (clip: FootageClip) => {
    if (clip.lockedReason || gameState.declinedClipIds.includes(clip.id)) return;
    if (selectedIds.includes(clip.id)) {
      setSelectedIds(selectedIds.filter((id) => id !== clip.id));
    } else if (selectedIds.length < 8) {
      setSelectedIds([...selectedIds, clip.id]);
    }
  };

  const toggleBlur = (clipId: string) => {
    setClips((prev) =>
      prev.map((c) => (c.id === clipId ? { ...c, blurred: !c.blurred } : c))
    );
  };

  const greenCount = selectedIds.filter((id) => clips.find((c) => c.id === id)?.consentState === 'green').length;
  const amberCount = selectedIds.filter((id) => clips.find((c) => c.id === id)?.consentState === 'amber').length;
  const redCount = selectedIds.filter((id) => clips.find((c) => c.id === id)?.consentState === 'red').length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="সম্পাদনা কক্ষ"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#07110d]/92"
    >
      <div className="w-full max-w-3xl max-h-[90dvh] rounded-xl bg-[#0e221b] border border-[#f2b84b]/35 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#f7f3e9]/12">
          <div>
            <h2 className="text-lg font-bold text-[#f7f3e9] flex items-center gap-2">
              <Film className="w-5 h-5 text-[#f2b84b]" />
              <span>সম্পাদনা কক্ষ · Editing Suite</span>
            </h2>
            <p className="text-xs text-[#a9bfb3] mt-0.5">
              সর্বোচ্চ ৮টি ক্লিপ বেছে নিন। ঝাপসা শর্ত ও সম্মতি রক্ষা করলে Consent Integrity (CI) বাড়ে।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="min-w-[44px] min-h-[44px] rounded-lg inline-flex items-center justify-center text-[#c2d1c8] hover:text-[#f7f3e9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary strip */}
        <div className="px-5 py-2.5 bg-[#0a1813] border-b border-[#f7f3e9]/10 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          <div className="flex items-center gap-3 text-[#e0ece5]">
            <span>নির্বাচিত: <strong className="text-[#f2b84b]">{selectedIds.length}/8</strong></span>
            <span className="text-[#3cb371]">সবুজ: {greenCount}</span>
            <span className="text-[#eab308]">হলুদ: {amberCount}</span>
            <span className="text-[#dc4c4c]">লাল: {redCount}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#f7f3e9] font-semibold">
            <ShieldCheck className="w-4 h-4 text-[#3cb371]" />
            <span>CI: {ci}</span>
          </div>
        </div>

        {/* Clip Timeline List */}
        <div className="p-4 sm:p-5 doc-scroll space-y-2.5 flex-1">
          {(gameState.flags.RINA_PRIVACY_VIOLATED || redCount > 0) && (
            <div className="rounded-lg bg-[#451717]/75 border border-[#dc4c4c]/60 px-4 py-2.5 text-xs text-[#fde8e8]">
              ক্ষতি-প্রতিফলন: অধ্যায়ে সম্মতি বা গোপনীয়তা ভঙ্গ হয়েছে। লাল ক্লিপ প্রদর্শনীতে রাখলে Consent Integrity (CI) ও সামাজিক বিশ্বাস কমে।
            </div>
          )}
          {clips.map((clip) => {
            const isLocked = Boolean(clip.lockedReason);
            const isSelected = selectedIds.includes(clip.id);
            const stateLabel =
              clip.consentState === 'green'
                ? 'সবুজ · সম্মতি ঠিক'
                : clip.consentState === 'amber'
                ? 'হলুদ · ঝাপসা/অনুমোদন'
                : 'লাল · সম্মতি ভাঙা';
            const stateColor =
              clip.consentState === 'green'
                ? 'text-[#3cb371]'
                : clip.consentState === 'amber'
                ? 'text-[#eab308]'
                : 'text-[#f87171]';

            return (
              <div
                key={clip.id}
                className={`rounded-lg border p-3.5 transition-colors ${
                  isLocked
                    ? 'bg-[#0b1612] border-[#f7f3e9]/8 opacity-65'
                    : isSelected
                    ? 'bg-[#14402b] border-[#f2b84b]'
                    : 'bg-[#132920] border-[#f7f3e9]/15'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => toggleClip(clip)}
                    className={`text-left flex-1 ${isLocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <div className="flex items-center gap-2">
                      {isLocked ? (
                        <Lock className="w-4 h-4 text-[#8ea398] shrink-0" />
                      ) : isSelected ? (
                        <Check className="w-4 h-4 text-[#f2b84b] shrink-0" />
                      ) : null}
                      <span className="font-semibold text-sm text-[#f7f3e9]">{clip.label}</span>
                    </div>
                    <p className="text-xs text-[#b8ccc1] mt-0.5">{clip.description}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                      <span className={stateColor}>{stateLabel}</span>
                      {clip.lockedReason && (
                        <>
                          <span aria-hidden="true" className="text-[#f7f3e9]/30">·</span>
                          <span className="text-[#9fb8aa]">{clip.lockedReason}</span>
                        </>
                      )}
                    </div>
                  </button>

                  {!isLocked && clip.requiresBlur && (
                    <button
                      type="button"
                      aria-pressed={clip.blurred}
                      onClick={() => toggleBlur(clip.id)}
                      className={`min-h-[40px] px-3 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                        clip.blurred
                          ? 'bg-[#145334] border-[#3cb371] text-[#e6f9ee]'
                          : 'bg-[#2c2214] border-[#eab308] text-[#fde68a]'
                      }`}
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>{clip.blurred ? 'ঝাপসা চালু ✓' : 'মুখ ঝাপসা করুন'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Documentary Tone Selection */}
          <div className="pt-4 border-t border-[#f7f3e9]/12">
            <div className="text-sm font-bold text-[#f2b84b] mb-2">ছবির সুর বেছে নিন</div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'hopeful', label: 'আশাবাদী' },
                  { id: 'honest', label: 'সৎ' },
                  { id: 'dramatic', label: 'নাটকীয়' },
                ] as Array<{ id: DocumentaryTone; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={tone === opt.id}
                  onClick={() => setTone(opt.id)}
                  className={`min-h-[44px] rounded-lg border text-sm font-semibold cursor-pointer ${
                    tone === opt.id
                      ? 'bg-[#f2b84b] text-[#0c1b16] border-[#f2b84b]'
                      : 'bg-[#132920] text-[#f7f3e9] border-[#f7f3e9]/18 hover:border-[#f2b84b]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#0a1813] border-t border-[#f7f3e9]/12 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => onConfirm(selectedIds, clips, tone)}
            className="min-h-[48px] px-6 rounded-lg bg-[#f2b84b] text-[#0c1b16] font-bold text-sm sm:text-base hover:bg-[#ffd070] cursor-pointer"
          >
            সম্পাদনা চূড়ান্ত করে সম্মতির পর্বে যান
          </button>
        </div>
      </div>
    </div>
  );
};

interface ConsentRoundModalProps {
  gameState: GameState;
  onDecision: (clipId: string, approved: boolean) => void;
  onComplete: () => void;
}

export const ConsentRoundModal: React.FC<ConsentRoundModalProps> = ({
  gameState,
  onDecision,
  onComplete,
}) => {
  const catalog = useMemo(() => buildCh5ClipCatalog(gameState), [gameState]);
  const sensitiveSelected = catalog.filter(
    (c) => gameState.selectedClipIds.includes(c.id) && c.sensitive
  );

  const linesById: Record<string, { speaker: string; text: string }> = {
    k1_b: { speaker: 'আব্দুল করিম', text: 'আমার নাতির মুখ ঝাপসা করেছেন তো? তাহলে ঠিক আছে।' },
    k1_g: { speaker: 'পরিবারের কর্তা', text: 'বৃষ্টির রাতের এই দৃশ্যটা দেখাবেন না, দয়া করে।' },
    k2_b: {
      speaker: 'সোহেল',
      text: gameState.vars.S >= 6
        ? 'ঠিক আছে। এই ছবিটা যেন অন্য কোনো ছেলের জীবন বাঁচায়।'
        : 'আমি এখনো ভাবছি। মায়ের অংশটা বাদ দিন, আমি নিজেরটা রাখতে পারি।',
    },
    k2_g: { speaker: 'সোহেলের মা', text: 'মায়ের গলা থাকবে, মুখ থাকবে না—কথা ছিল। আমি দেখে নিই।' },
    k3_b: { speaker: 'তানিয়ার মা', text: 'আমার মুখ নয়। মেয়ের গলা আর হাত থাকুক।' },
    k4_b: { speaker: 'আনোয়ার (রিনার বাবা)', text: 'মেয়ের কণ্ঠ থাকবে, মুখ থাকবে না। আমি লিখিতভাবে সম্মতি দেব।' },
    k4_violation: { speaker: 'রিনা', text: 'আপনি বলেছিলেন আমার মুখ দেখাবেন না। এই ফুটেজ রাখলে আমি আর কথা বলব না।' },
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="সম্মতির শেষ পর্ব"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#07110d]/92"
    >
      <div className="w-full max-w-2xl max-h-[88dvh] rounded-xl bg-[#0e221b] border border-[#f2b84b]/35 flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#f7f3e9]/12">
          <h2 className="text-lg font-bold text-[#f7f3e9]">সম্মতির শেষ পর্ব · দোরগোড়ায় সফর</h2>
          <p className="text-xs text-[#a9bfb3] mt-0.5">
            প্রদর্শনীর আগে প্রতিটি সংবেদনশীল ক্লিপের জন্য মানুষের চূড়ান্ত সিদ্ধান্ত নিন।
          </p>
        </div>

        <div className="p-5 doc-scroll space-y-3 flex-1">
          {sensitiveSelected.length === 0 ? (
            <p className="text-sm text-[#e0ece5]">
              আপনার নির্বাচিত ক্লিপগুলোতে কোনো সংবেদনশীল ফুটেজ নেই। আপনি সরাসরি প্রদর্শনীতে যেতে পারেন।
            </p>
          ) : (
            sensitiveSelected.map((clip) => {
              const info = linesById[clip.id] ?? { speaker: 'সাক্ষী', text: 'এই ক্লিপটি দেখানোর আগে আপনার অনুমতি নিশ্চিত করুন।' };
              return (
                <div key={clip.id} className="rounded-lg bg-[#132920] border border-[#f7f3e9]/15 p-4">
                  <div className="text-xs text-[#f2b84b] font-semibold">{clip.label}</div>
                  <div className="text-sm font-bold text-[#f7f3e9] mt-1">{info.speaker}</div>
                  <p className="text-sm text-[#e0ece5] mt-0.5">“{info.text}”</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => onDecision(clip.id, true)}
                      className="min-h-[44px] px-4 rounded-lg bg-[#145334] border border-[#3cb371] text-[#f7f3e9] text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      অনুমোদন ও শর্ত রক্ষা
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecision(clip.id, false)}
                      className="min-h-[44px] px-4 rounded-lg bg-[#451717] border border-[#dc4c4c] text-[#fde8e8] text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      ক্লিপটি বাদ দিন
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="px-5 py-3.5 bg-[#0a1813] border-t border-[#f7f3e9]/12 flex justify-end">
          <button
            type="button"
            onClick={onComplete}
            className="min-h-[48px] px-6 rounded-lg bg-[#f2b84b] text-[#0c1b16] font-bold text-sm sm:text-base cursor-pointer hover:bg-[#ffd070]"
          >
            গ্রামের প্রদর্শনী শুরু করুন
          </button>
        </div>
      </div>
    </div>
  );
};
