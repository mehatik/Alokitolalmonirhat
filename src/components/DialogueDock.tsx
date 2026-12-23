import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Clock, Play, Square, Volume2 } from 'lucide-react';
import type { ChoiceOption, GameState, StoryNode } from '../game/types';
import type { VoiceStatus } from '../engine/voiceOver';
import { evaluateCondition } from '../game/state';

interface DialogueDockProps {
  node: StoryNode;
  gameState: GameState;
  textSize: 'sm' | 'md' | 'lg';
  reduceMotion: boolean;
  voiceSpeaking: boolean;
  voiceStatus: VoiceStatus;
  onPlayVoice: () => void;
  onStopVoice: () => void;
  onAdvance: () => void;
  onChoose: (option: ChoiceOption) => void;
  onToggleTask: (taskId: string) => void;
  onConfirmTasks: () => void;
  onOpenEditing: () => void;
  onOpenConsentRound: () => void;
  onNextChapter: () => void;
  onOpenCredits: () => void;
  onRestartChapter: () => void;
  hasPendingEpilogue?: boolean;
}

export const DialogueDock: React.FC<DialogueDockProps> = ({
  node,
  gameState,
  textSize,
  reduceMotion,
  voiceSpeaking,
  voiceStatus,
  onPlayVoice,
  onStopVoice,
  onAdvance,
  onChoose,
  onToggleTask,
  onConfirmTasks,
  onOpenEditing,
  onOpenConsentRound,
  onNextChapter,
  onOpenCredits,
  onRestartChapter,
  hasPendingEpilogue = false,
}) => {
  const [typedCount, setTypedCount] = useState(node.text.length);
  const [dilemmaLeft, setDilemmaLeft] = useState<number>(node.dilemmaSeconds ?? 6);
  const onChooseRef = useRef(onChoose);
  const dilemmaFiredRef = useRef(false);
  useEffect(() => {
    onChooseRef.current = onChoose;
  }, [onChoose]);

  // Typewriter text (respects reduceMotion; tap completes instantly)
  useEffect(() => {
    if (reduceMotion) {
      setTypedCount(node.text.length);
      return;
    }
    setTypedCount(0);
    let idx = 0;
    const stepMs = 20;
    const timer = window.setInterval(() => {
      idx += 2;
      if (idx >= node.text.length) {
        setTypedCount(node.text.length);
        window.clearInterval(timer);
      } else {
        setTypedCount(idx);
      }
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [node.id, node.text, reduceMotion]);

  // 6-second Dilemma countdown (Ch1.4) — ref-guarded so unrelated HUD updates never reset the clock
  useEffect(() => {
    if (node.type !== 'dilemma' || !node.dilemmaSeconds) return;
    dilemmaFiredRef.current = false;
    setDilemmaLeft(node.dilemmaSeconds);
    const start = Date.now();
    const total = node.dilemmaSeconds * 1000;
    const timer = window.setInterval(() => {
      const rem = Math.max(0, (total - (Date.now() - start)) / 1000);
      setDilemmaLeft(rem);
      if (rem <= 0 && !dilemmaFiredRef.current) {
        dilemmaFiredRef.current = true;
        window.clearInterval(timer);
        const fallback =
          node.choices?.find((c) => c.id === node.dilemmaDefaultChoiceId) ??
          node.choices?.[node.choices.length - 1];
        if (fallback) onChooseRef.current(fallback);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [node.id, node.type, node.dilemmaSeconds, node.dilemmaDefaultChoiceId, node.choices]);

  const isTyping = typedCount < node.text.length;
  const shownText = isTyping ? node.text.slice(0, typedCount) : node.text;

  const sizeClass =
    textSize === 'sm'
      ? 'text-sm leading-relaxed'
      : textSize === 'lg'
      ? 'text-lg sm:text-xl leading-relaxed'
      : 'text-base sm:text-[17px] leading-relaxed';

  const allocated = gameState.allocatedTaskIds[node.id] ?? [];
  const budget = node.allocationBudget ?? 2;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-20 flex justify-center pointer-events-none px-3 sm:px-6"
      style={{ paddingBottom: 'max(14px, var(--sab))' }}
    >
      <div
        className="w-full max-w-3xl rounded-xl pointer-events-auto border border-[#f7f3e9]/16 overflow-hidden"
        style={{
          backgroundColor: 'rgba(11, 25, 20, 0.94)',
          boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
        }}
      >
        {/* Dilemma Timer Bar */}
        {node.type === 'dilemma' && node.dilemmaSeconds && (
          <div className="w-full h-1.5 bg-[#1b2e26]">
            <div
              className="h-full bg-[#dc4c4c]"
              style={{
                width: `${Math.max(0, Math.min(100, (dilemmaLeft / node.dilemmaSeconds) * 100))}%`,
                transition: 'width 100ms linear',
              }}
            />
          </div>
        )}

        <div className="p-4 sm:p-5 max-h-[58dvh] doc-scroll">
          {/* Header line: Speaker + Ambient location (zero-pill typography) */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-bold text-[#f2b84b]">
                {node.speaker}
              </span>
              {node.ambientNote && (
                <>
                  <span aria-hidden="true" className="text-[#f7f3e9]/30">·</span>
                  <span className="text-xs text-[#9fb8aa]">{node.ambientNote}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {node.type === 'dilemma' && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#f87171] tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{dilemmaLeft.toFixed(1)} সে.</span>
                </span>
              )}
              {node.type === 'interview' && (
                <span className="text-xs text-[#c2d1c8] tabular-nums">
                  সাক্ষাৎকার সম্পন্ন: {gameState.interviewsDone.length}/3
                </span>
              )}
              {node.type === 'allocate' && (
                <span className="text-xs text-[#f2b84b] tabular-nums">
                  টোকেন: {allocated.length}/{budget}
                </span>
              )}
              {node.isPersuasionLoop && (
                <span className="text-xs text-[#f2b84b] tabular-nums">
                  বোঝানোর যুক্তি: {Math.min(gameState.persuasionUsed.length, node.maxPersuasionRounds ?? 3)}/{node.maxPersuasionRounds ?? 3}
                </span>
              )}
              <button
                type="button"
                onClick={voiceSpeaking ? onStopVoice : onPlayVoice}
                aria-label={voiceSpeaking ? 'ভয়েস-ওভার থামান' : 'সংলাপ শুনুন'}
                title={
                  voiceStatus === 'missing' || voiceStatus === 'unsupported'
                    ? 'এই ব্রাউজারে বাংলা ভয়েস প্যাক পাওয়া যায়নি'
                    : 'বাংলা ভয়েস-ওভার'
                }
                className={`min-h-[34px] px-2.5 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
                  voiceSpeaking
                    ? 'bg-[#f2b84b] text-[#0c1b16] border-[#f2b84b]'
                    : 'bg-[#132920] text-[#e0ece5] border-[#f7f3e9]/20 hover:border-[#f2b84b]'
                }`}
              >
                {voiceSpeaking ? (
                  <>
                    <Square className="w-3 h-3 fill-current" />
                    <span>থামান</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>শুনুন</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Dialogue prose (tap to complete typewriter) */}
          <div
            onClick={() => {
              if (isTyping) setTypedCount(node.text.length);
            }}
            className={`${sizeClass} text-[#f7f3e9] mb-4 cursor-pointer select-text`}
          >
            {shownText}
          </div>

          {/* Ending metadata note */}
          {node.type === 'ending' && node.endingTitle && (
            <div className="mb-4 py-2.5 px-3 rounded-lg bg-[#145334]/70 border border-[#f2b84b]/35">
              <div className="text-xs text-[#f2b84b] font-semibold">
                {node.isFinalEnding ? 'চূড়ান্ত পরিণতি' : `অধ্যায় ${node.chapter} সমাপ্তি`}
              </div>
              <div className="text-lg font-bold text-[#f7f3e9]">{node.endingTitle}</div>
              {node.endingNote && (
                <p className="text-xs sm:text-sm text-[#e0ece5] mt-1">{node.endingNote}</p>
              )}
            </div>
          )}

          {/* Action Area by Node Type */}
          {node.type === 'line' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (isTyping) setTypedCount(node.text.length);
                  else onAdvance();
                }}
                className="min-h-[48px] px-6 py-2.5 rounded-lg bg-[#f2b84b] text-[#0c1b16] font-bold text-sm sm:text-base inline-flex items-center gap-1.5 hover:bg-[#ffd070] cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
              >
                <span>{isTyping ? 'সম্পূর্ণ দেখুন' : 'পরবর্তী'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {(node.type === 'choice' || node.type === 'interview' || node.type === 'dilemma') &&
            node.choices && (
              <div className="flex flex-col gap-2">
                {node.choices.map((opt) => {
                  const locked = opt.requires ? !evaluateCondition(gameState, opt.requires) : false;
                  const persuasionAlreadyUsed = Boolean(
                    opt.persuasionKey && gameState.persuasionUsed.includes(opt.persuasionKey)
                  );
                  if ((opt.hideWhenLocked && locked) || persuasionAlreadyUsed) {
                    return null;
                  }
                  const alreadyDone =
                    node.type === 'interview' &&
                    opt.id.startsWith('talk_') &&
                    gameState.interviewsDone.includes(opt.id.replace('talk_', ''));
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={locked}
                      onClick={() => onChoose(opt)}
                      className={`w-full min-h-[48px] text-left px-4 py-3 rounded-lg border transition-colors ${
                        locked
                          ? 'bg-[#111c18] border-[#f7f3e9]/10 text-[#6c8075] cursor-not-allowed'
                          : alreadyDone
                          ? 'bg-[#143628] border-[#3cb371]/50 text-[#e0ece5] hover:bg-[#1a4734] cursor-pointer'
                          : 'bg-[#162d24] border-[#f7f3e9]/18 text-[#f7f3e9] hover:border-[#f2b84b] hover:bg-[#1a3a2d] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b]'
                      }`}
                    >
                      <div className="text-sm sm:text-[15px] font-semibold leading-snug">
                        {opt.text}
                        {alreadyDone ? ' ✓' : ''}
                      </div>
                      {opt.sublabel && (
                        <div className="text-xs text-[#a9bfb3] mt-0.5">{opt.sublabel}</div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

          {node.type === 'allocate' && node.allocationTasks && (
            <div className="space-y-2.5">
              {node.allocationTasks.map((task) => {
                const selected = allocated.includes(task.id);
                return (
                  <button
                    key={task.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onToggleTask(task.id)}
                    className={`w-full min-h-[54px] text-left px-4 py-3 rounded-lg border cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
                      selected
                        ? 'bg-[#145334] border-[#f2b84b] text-[#f7f3e9]'
                        : 'bg-[#162d24] border-[#f7f3e9]/18 text-[#f7f3e9] hover:border-[#f2b84b]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm sm:text-base">{task.title}</span>
                      <span className="text-xs font-semibold text-[#f2b84b]">
                        {selected ? 'নির্বাচিত' : 'বাছাই করুন'}
                      </span>
                    </div>
                    <p className="text-xs text-[#c2d1c8] mt-0.5">{task.description}</p>
                  </button>
                );
              })}
              <button
                type="button"
                disabled={allocated.length < budget}
                onClick={onConfirmTasks}
                className={`w-full min-h-[48px] rounded-lg font-bold text-sm sm:text-base ${
                  allocated.length >= budget
                    ? 'bg-[#f2b84b] text-[#0c1b16] hover:bg-[#ffd070] cursor-pointer'
                    : 'bg-[#1d3028] text-[#7a9185] cursor-not-allowed'
                }`}
              >
                সিদ্ধান্ত নিশ্চিত করুন ({allocated.length}/{budget})
              </button>
            </div>
          )}

          {node.type === 'editing' && (
            <button
              type="button"
              onClick={onOpenEditing}
              className="w-full min-h-[48px] rounded-lg bg-[#f2b84b] text-[#0c1b16] font-bold text-base inline-flex items-center justify-center gap-2 hover:bg-[#ffd070] cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>সম্পাদনা কক্ষ খুলুন (Editing Suite)</span>
            </button>
          )}

          {node.type === 'consent_round' && (
            <button
              type="button"
              onClick={onOpenConsentRound}
              className="w-full min-h-[48px] rounded-lg bg-[#f2b84b] text-[#0c1b16] font-bold text-base inline-flex items-center justify-center gap-2 hover:bg-[#ffd070] cursor-pointer"
            >
              <span>সম্মতির শেষ পর্ব শুরু করুন</span>
            </button>
          )}

          {node.type === 'ending' && (
            <div className="flex flex-col sm:flex-row gap-2 justify-end">
              <button
                type="button"
                onClick={onRestartChapter}
                className="min-h-[48px] px-5 py-2.5 rounded-lg bg-[#162d24] border border-[#f7f3e9]/20 text-[#f7f3e9] font-semibold text-sm cursor-pointer hover:border-[#f2b84b]"
              >
                অধ্যায়টি আবার খেলুন
              </button>
              {node.isFinalEnding ? (
                <button
                  type="button"
                  onClick={onOpenCredits}
                  className="min-h-[48px] px-6 py-2.5 rounded-lg bg-[#f2b84b] text-[#0c1b16] font-bold text-sm sm:text-base cursor-pointer hover:bg-[#ffd070]"
                >
                  উপসংহার ও ক্রেডিট দেখুন
                </button>
              ) : hasPendingEpilogue ? (
                <button
                  type="button"
                  onClick={onAdvance}
                  className="min-h-[48px] px-6 py-2.5 rounded-lg bg-[#f2b84b] text-[#0c1b16] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#ffd070]"
                >
                  <span>সমাপনী বার্তা দেখুন</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onNextChapter}
                  className="min-h-[48px] px-6 py-2.5 rounded-lg bg-[#f2b84b] text-[#0c1b16] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#ffd070]"
                >
                  <span>পরবর্তী অধ্যায়ে যান</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
