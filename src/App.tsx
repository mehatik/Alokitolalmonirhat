import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlokitoEngine } from './engine/engine';
import { ProceduralAudio, type AmbienceMode } from './engine/audio';
import { BanglaVoiceOver, type VoiceStateSnapshot } from './engine/voiceOver';
import { createDefaultSettings, isWebGLAvailable } from './engine/quality';
import type {
  ChapterNumber,
  ChoiceOption,
  DocumentaryTone,
  FlagKey,
  FootageClip,
  GameState,
  ToastMessage,
  UserSettings,
  WaypointDef,
} from './game/types';
import {
  CHAPTER_META,
  computeCommunityMeter,
  createInitialGameState,
  evaluateCondition,
  loadGame,
  loadSettings,
  saveGame,
  saveSettings,
} from './game/state';
import { getNodeById } from './game/data/index';
import {
  advanceLine,
  applyConsentRoundDecision,
  chooseOption,
  confirmAllocation,
  jumpToChapter,
  navigateToNode,
  toggleAllocationTask,
  toggleCameraConsent,
  updateEditingSelection,
} from './game/storyRunner';
import { TitleScreen } from './components/TitleScreen';
import { HudOverlay } from './components/HudOverlay';
import { DialogueDock } from './components/DialogueDock';
import { ConsentRoundModal, EditingSuiteModal } from './components/EditingSuiteModal';
import {
  ChapterSelectModal,
  ContentNoticeModal,
  CreditsModal,
  DebugModal,
  HistoryModal,
  SettingsModal,
  SupportModal,
} from './components/Modals';

type ScreenState = 'title' | 'playing';
type ActiveModal =
  | null
  | 'chapters'
  | 'history'
  | 'settings'
  | 'support'
  | 'debug'
  | 'editing'
  | 'consent'
  | 'credits'
  | 'notice';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AlokitoEngine | null>(null);
  const audioRef = useRef<ProceduralAudio | null>(null);
  const voiceRef = useRef<BanglaVoiceOver | null>(null);
  const userInteractedRef = useRef(false);
  const toastSeqRef = useRef(0);
  const [voiceSnap, setVoiceSnap] = useState<VoiceStateSnapshot>({
    status: 'unsupported',
    voiceName: null,
    speaking: false,
  });

  const [webglOk] = useState(() => isWebGLAvailable());
  const [contextLost, setContextLost] = useState(false);
  const [loadPct, setLoadPct] = useState(0);
  const [loadLabel, setLoadLabel] = useState('দৃশ্য প্রস্তুত হচ্ছে…');
  const [ready, setReady] = useState(false);

  const [settings, setSettings] = useState<UserSettings>(() => loadSettings() ?? createDefaultSettings());
  const [savedExists, setSavedExists] = useState<boolean>(() => Boolean(loadGame()));
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState());
  const [screen, setScreen] = useState<ScreenState>('title');
  const [exploreMode, setExploreMode] = useState(false);
  const [waypoints, setWaypoints] = useState<WaypointDef[]>([]);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [pendingNoticeChapter, setPendingNoticeChapter] = useState<ChapterNumber | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const activeNode = useMemo(() => getNodeById(gameState.nodeId) ?? getNodeById('ch1_1_start')!, [gameState.nodeId]);
  const meter = useMemo(() => computeCommunityMeter(gameState), [gameState]);
  const hasPendingEpilogue = useMemo(() => {
    if (activeNode.type !== 'ending') return false;
    if (activeNode.nextByCondition) {
      return activeNode.nextByCondition.some((b) => {
        const target = getNodeById(b.goto);
        return Boolean(target && evaluateCondition(gameState, b.condition) && evaluateCondition(gameState, target.condition));
      });
    }
    if (!activeNode.next) return false;
    const epilogue = getNodeById(activeNode.next);
    return Boolean(epilogue && evaluateCondition(gameState, epilogue.condition));
  }, [activeNode, gameState]);

  const pushToasts = useCallback((items: Array<{ text: string; tone: 'positive' | 'negative' | 'neutral' }>) => {
    if (items.length === 0) return;
    const stamped = items.map((i) => ({ ...i, id: ++toastSeqRef.current }));
    setToasts((prev) => [...prev.slice(-2), ...stamped]);
    if (audioRef.current) {
      audioRef.current.playChime(items[0].tone === 'neutral' ? 'tap' : items[0].tone);
    }
    stamped.forEach((item) => {
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 2800);
    });
  }, []);

  // Sync body dataset state for accessibility/testing
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  // Mount Three.js engine once
  useEffect(() => {
    if (!webglOk || !mountRef.current) {
      setReady(true);
      return;
    }
    const audio = new ProceduralAudio();
    audio.setEnabled(settings.soundEnabled);
    audioRef.current = audio;

    const voice = new BanglaVoiceOver();
    const unsubVoice = voice.subscribe(setVoiceSnap);
    voiceRef.current = voice;

    const engine = new AlokitoEngine(mountRef.current, settings.graphics, {
      onLoadProgress: (pct, label) => {
        setLoadPct(pct);
        setLoadLabel(label);
      },
      onTierChange: (tier) => {
        setSettings((prev) => ({
          ...prev,
          graphics: { ...prev.graphics, activeTier: tier },
        }));
      },
      onContextLost: (lost) => setContextLost(lost),
      onWaypointsReady: (wps) => setWaypoints(wps),
    });
    engineRef.current = engine;

    void engine.init(1, 'ghat_wide').then(() => {
      setReady(true);
      // Support ?autostart=1 for instant entry
      if (new URLSearchParams(window.location.search).get('autostart') === '1') {
        engine.setTitleMode(false);
        setScreen('playing');
      }
    });

    const onVis = () => {
      if (document.hidden) {
        audio.pause();
        voice.stop();
      } else {
        audio.resume();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      unsubVoice();
      voice.dispose();
      voiceRef.current = null;
      engine.dispose();
      engineRef.current = null;
      audio.dispose();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync settings to engine, audio, localStorage
  useEffect(() => {
    saveSettings(settings);
    engineRef.current?.updateSettings(settings.graphics);
    engineRef.current?.setReducedMotion(settings.reduceMotion);
    engineRef.current?.setGyroEnabled(settings.gyroEnabled);
    audioRef.current?.setEnabled(settings.soundEnabled);
    if (!settings.voiceOverEnabled) {
      voiceRef.current?.stop();
    }
  }, [settings]);

  // Speak active dialogue line automatically when Voice-Over is enabled after user gesture
  useEffect(() => {
    const voice = voiceRef.current;
    if (!voice) return;
    if (!ready || screen !== 'playing' || exploreMode || modal !== null) {
      voice.stop();
      return;
    }
    if (!settings.voiceOverEnabled || !userInteractedRef.current) return;
    voice.speak(activeNode.text, {
      speakerKey: activeNode.speakerKey,
      speakerLabel: activeNode.speaker,
      rateMultiplier: settings.voiceOverRate,
    });
  }, [activeNode.id, activeNode.text, activeNode.speaker, activeNode.speakerKey, ready, screen, exploreMode, modal, settings.voiceOverEnabled, settings.voiceOverRate]);

  // Sync active chapter, scene mood, camera shot, speaker, and rain with 3D engine & audio
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !ready) return;
    engine.setTitleMode(screen === 'title');
    if (screen === 'playing') {
      const sceneId = activeNode.sceneId;
      const storyProgress = {
        sceneId,
        shotId: activeNode.shot,
        nodeId: activeNode.id,
        allocatedTasks: gameState.allocatedTaskIds['ch3_2_allocate'] ?? [],
        flags: gameState.flags,
        vars: gameState.vars,
      };
      engine.setSceneContext(sceneId);
      engine.setStoryState(storyProgress);
      void engine.loadChapter(activeNode.chapter, activeNode.shot).then(() => {
        engine.setSceneContext(sceneId);
        engine.setStoryState(storyProgress);
        if (!exploreMode) {
          engine.setShot(activeNode.shot);
        }
      });
      engine.setSpeaker(activeNode.speakerKey);
      engine.setRain(Boolean(activeNode.rain));
      audioRef.current?.setRain(Boolean(activeNode.rain));
      const modeMap: Record<string, AmbienceMode> = {
        ch1_ghat: 'ch1_ghat',
        ch1_erosion: 'ch1_erosion',
        ch1_courtyard: 'ch1_courtyard',
        ch1_collapse: 'ch1_collapse',
        ch1_ghat_night: 'ch1_ghat_night',
        ch2_camp: 'ch2_camp',
        ch2_bazaar: 'ch2_bazaar',
        ch2_tea_stall: 'ch2_tea_stall',
        ch2_school: 'ch2_school',
        ch2_home: 'ch2_home',
        ch2_camp_dawn: 'ch2_camp_dawn',
        ch3_library: 'ch3_library',
        ch3_library_night: 'ch3_library_night',
        ch3_rice_field: 'ch3_rice_field',
        ch3_library_open: 'ch3_library_open',
        ch4_repair: 'ch4_repair',
        ch4_courtyard: 'ch4_courtyard',
        ch4_school: 'ch4_school',
        ch4_verandah: 'ch4_verandah',
        ch4_example: 'ch4_example',
        ch4_dawn_ghat: 'ch4_dawn',
        ch4_wedding: 'ch4_wedding',
      };
      audioRef.current?.setMode(modeMap[sceneId] ?? 'default');
    } else {
      audioRef.current?.setMode('ch1_ghat');
    }
  }, [activeNode, gameState.allocatedTaskIds, gameState.flags, gameState.vars, ready, screen, exploreMode]);

  // Persist save state in localStorage
  useEffect(() => {
    if (screen === 'playing') {
      saveGame(gameState);
      setSavedExists(true);
    }
  }, [gameState, screen]);

  const startNewGame = useCallback(() => {
    userInteractedRef.current = true;
    audioRef.current?.unlock();
    audioRef.current?.playChime('tap');
    const fresh = createInitialGameState();
    setGameState(fresh);
    setExploreMode(false);
    engineRef.current?.setExploreMode(false);
    setScreen('playing');
    engineRef.current?.setTitleMode(false);
  }, []);

  const continueGame = useCallback(() => {
    userInteractedRef.current = true;
    audioRef.current?.unlock();
    const loaded = loadGame();
    if (loaded) {
      setGameState(loaded);
      setExploreMode(false);
      engineRef.current?.setExploreMode(false);
      setScreen('playing');
      engineRef.current?.setTitleMode(false);
    } else {
      startNewGame();
    }
  }, [startNewGame]);

  // Keyboard shortcuts (Enter/Space starts from title)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen === 'title' && modal === null && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startNewGame();
      } else if (e.key === 'Escape' && modal !== null) {
        setModal(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, screen, startNewGame]);

  const handleSelectChapter = useCallback(
    (ch: ChapterNumber) => {
      audioRef.current?.unlock();
      setModal(null);
      if (CHAPTER_META[ch].needsNotice && !gameState.contentNoticeSeen[ch]) {
        setPendingNoticeChapter(ch);
        setModal('notice');
        return;
      }
      const res = jumpToChapter(gameState, ch);
      setGameState(res.state);
      setExploreMode(false);
      engineRef.current?.setExploreMode(false);
      setScreen('playing');
      pushToasts(res.toasts);
    },
    [gameState, pushToasts]
  );

  const confirmContentNotice = useCallback(() => {
    const ch = pendingNoticeChapter;
    setModal(null);
    setPendingNoticeChapter(null);
    if (!ch) return;
    const marked: GameState = {
      ...gameState,
      contentNoticeSeen: { ...gameState.contentNoticeSeen, [ch]: true },
    };
    const res = jumpToChapter(marked, ch);
    setGameState(res.state);
    setExploreMode(false);
    engineRef.current?.setExploreMode(false);
    setScreen('playing');
    pushToasts(res.toasts);
  }, [gameState, pendingNoticeChapter, pushToasts]);

  const handlePlayVoice = useCallback(() => {
    userInteractedRef.current = true;
    audioRef.current?.unlock();
    const ok = voiceRef.current?.speak(activeNode.text, {
      speakerKey: activeNode.speakerKey,
      speakerLabel: activeNode.speaker,
      rateMultiplier: settings.voiceOverRate,
    });
    if (!ok) {
      pushToasts([
        {
          text: 'এই ব্রাউজারে বাংলা ভয়েস প্যাক পাওয়া যায়নি (সেটিংস দেখুন)',
          tone: 'neutral',
        },
      ]);
    }
  }, [activeNode.speaker, activeNode.speakerKey, activeNode.text, pushToasts, settings.voiceOverRate]);

  const handleStopVoice = useCallback(() => {
    voiceRef.current?.stop();
  }, []);

  const handleAdvance = useCallback(() => {
    userInteractedRef.current = true;
    audioRef.current?.unlock();
    voiceRef.current?.stop();
    if (!activeNode.next && !activeNode.nextByCondition && activeNode.nextChapter) {
      handleSelectChapter(activeNode.nextChapter);
      return;
    }
    const res = advanceLine(gameState);
    setGameState(res.state);
    pushToasts(res.toasts);
  }, [activeNode.next, activeNode.nextByCondition, activeNode.nextChapter, gameState, handleSelectChapter, pushToasts]);

  const handleChoose = useCallback(
    (option: ChoiceOption) => {
      userInteractedRef.current = true;
      audioRef.current?.unlock();
      voiceRef.current?.stop();
      const res = chooseOption(gameState, option);
      setGameState(res.state);
      pushToasts(res.toasts);
    },
    [gameState, pushToasts]
  );

  const handleToggleCamera = useCallback(() => {
    audioRef.current?.unlock();
    const res = toggleCameraConsent(gameState);
    setGameState(res.state);
    pushToasts(res.toasts);
  }, [gameState, pushToasts]);

  const handleToggleExplore = useCallback(() => {
    setExploreMode((prev) => {
      const next = !prev;
      if (!next) {
        const sceneId = activeNode.sceneId;
        engineRef.current?.setSceneContext(sceneId);
        engineRef.current?.setRain(Boolean(activeNode.rain));
        audioRef.current?.setRain(Boolean(activeNode.rain));
        const modeMap: Record<string, AmbienceMode> = {
          ch1_ghat: 'ch1_ghat',
          ch1_erosion: 'ch1_erosion',
          ch1_courtyard: 'ch1_courtyard',
          ch1_collapse: 'ch1_collapse',
          ch1_ghat_night: 'ch1_ghat_night',
          ch2_camp: 'ch2_camp',
          ch2_bazaar: 'ch2_bazaar',
          ch2_tea_stall: 'ch2_tea_stall',
          ch2_school: 'ch2_school',
          ch2_home: 'ch2_home',
          ch2_camp_dawn: 'ch2_camp_dawn',
          ch3_library: 'ch3_library',
          ch3_library_night: 'ch3_library_night',
          ch3_rice_field: 'ch3_rice_field',
          ch3_library_open: 'ch3_library_open',
          ch4_repair: 'ch4_repair',
          ch4_courtyard: 'ch4_courtyard',
          ch4_school: 'ch4_school',
          ch4_verandah: 'ch4_verandah',
          ch4_example: 'ch4_example',
          ch4_dawn_ghat: 'ch4_dawn',
          ch4_wedding: 'ch4_wedding',
        };
        audioRef.current?.setMode(modeMap[sceneId] ?? 'default');
      }
      engineRef.current?.setExploreMode(next);
      return next;
    });
  }, [activeNode.rain, activeNode.sceneId]);

  const handleRequestGyro = useCallback(async () => {
    try {
      const DOE = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DOE?.requestPermission === 'function') {
        const res = await DOE.requestPermission();
        if (res !== 'granted') return;
      }
      setSettings((prev) => ({ ...prev, gyroEnabled: !prev.gyroEnabled }));
    } catch {
      setSettings((prev) => ({ ...prev, gyroEnabled: !prev.gyroEnabled }));
    }
  }, []);

  const handleConfirmEditing = useCallback(
    (selectedIds: string[], updatedClips: FootageClip[], tone: DocumentaryTone) => {
      const updated = updateEditingSelection(gameState, selectedIds, updatedClips, tone);
      const next = navigateToNode(updated, 'ch5_4_consent_round');
      setGameState(next.state);
      setModal(null);
      pushToasts([{ text: `Consent Integrity (CI): ${updated.vars.CI}`, tone: 'positive' }]);
    },
    [gameState, pushToasts]
  );

  const handleConsentDecision = useCallback(
    (clipId: string, approved: boolean) => {
      setGameState((prev) => applyConsentRoundDecision(prev, clipId, approved));
      pushToasts([
        {
          text: approved ? 'সম্মতি নিশ্চিত হয়েছে' : 'ক্লিপটি বাদ দেওয়া হয়েছে',
          tone: approved ? 'positive' : 'neutral',
        },
      ]);
    },
    [pushToasts]
  );

  return (
    <div className={settings.reduceMotion ? 'reduce-motion' : ''}>
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="webgl-mount" data-testid="webgl-canvas-mount" />

      {/* Friendly fallback if WebGL is unavailable */}
      {!webglOk && (
        <div className="fixed inset-0 z-10 flex items-center justify-center p-6 bg-gradient-to-b from-[#0e3b25] to-[#0b1814] text-center">
          <div className="max-w-md space-y-2">
            <h1 className="text-xl font-bold text-[#f2b84b]">আলোকিত — লালমনিরহাটের জাগরণ</h1>
            <p className="text-sm text-[#e0ece5]">
              আপনার ডিভাইসে WebGL পাওয়া যায়নি, তবে আপনি সম্পূর্ণ গল্প ও সিদ্ধান্তগুলো এখানেই পড়তে ও খেলতে পারবেন।
            </p>
          </div>
        </div>
      )}

      {/* WebGL context lost notice */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060f0b]/92 p-6 text-center">
          <p className="text-base text-[#f2b84b] font-semibold">
            গ্রাফিক্স কনটেক্সট পুনরায় তৈরি হচ্ছে… অনুগ্রহ করে একটু অপেক্ষা করুন।
          </p>
        </div>
      )}

      {/* Progressive texture loading screen */}
      {!ready && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0b1814] px-6 text-center">
          <div className="text-2xl font-bold text-[#f7f3e9] mb-1">আলোকিত</div>
          <div className="text-sm text-[#f2b84b] mb-5">লালমনিরহাটের জাগরণ</div>
          <div className="w-64 h-1.5 bg-[#1b2e26] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#f2b84b]"
              style={{ width: `${Math.max(4, loadPct)}%`, transition: 'width 180ms ease' }}
            />
          </div>
          <p className="text-xs text-[#9fb8aa] mt-3 tabular-nums">
            {loadLabel} ({loadPct}%)
          </p>
        </div>
      )}

      {/* Title Screen */}
      {ready && screen === 'title' && (
        <TitleScreen
          hasSave={savedExists}
          onStartNew={startNewGame}
          onContinue={continueGame}
          onOpenChapters={() => setModal('chapters')}
          onOpenSupport={() => setModal('support')}
          onTripleTapDebug={() => setModal('debug')}
        />
      )}

      {/* Playing HUD + Dialogue Dock */}
      {ready && screen === 'playing' && (
        <>
          <HudOverlay
            chapter={gameState.chapter}
            meter={meter}
            cameraOn={gameState.cameraOn}
            exploreMode={exploreMode}
            soundEnabled={settings.soundEnabled}
            countdownDays={gameState.countdownDays}
            waypoints={waypoints}
            toasts={toasts}
            onToggleCamera={handleToggleCamera}
            onToggleExplore={handleToggleExplore}
            onSelectWaypoint={(wp) => {
              const wpScene: Record<string, { sceneId: string; preset: string; mode: AmbienceMode }> = {
                wp_ghat: { sceneId: 'ch1_ghat', preset: 'golden_afternoon', mode: 'ch1_ghat' },
                wp_elder: { sceneId: 'ch1_erosion', preset: 'erosion_golden', mode: 'ch1_erosion' },
                wp_courtyard: { sceneId: 'ch1_courtyard', preset: 'twilight_courtyard', mode: 'ch1_courtyard' },
                wp_collapse: { sceneId: 'ch1_collapse', preset: 'rain_night', mode: 'ch1_collapse' },
                wp_ghat_night: { sceneId: 'ch1_ghat_night', preset: 'after_rain_night', mode: 'ch1_ghat_night' },
                wp_camp: { sceneId: 'ch2_camp', preset: 'morning_camp_haze', mode: 'ch2_camp' },
                wp_bazaar: { sceneId: 'ch2_bazaar', preset: 'bazaar_midmorning', mode: 'ch2_bazaar' },
                wp_tea: { sceneId: 'ch2_tea_stall', preset: 'night_bulb', mode: 'ch2_tea_stall' },
                wp_school: { sceneId: 'ch2_school', preset: 'school_morning', mode: 'ch2_school' },
                wp_home: { sceneId: 'ch2_home', preset: 'afternoon_home', mode: 'ch2_home' },
                wp_camp_dawn: { sceneId: 'ch2_camp_dawn', preset: 'dawn_camp', mode: 'ch2_camp_dawn' },
                wp_lib: { sceneId: 'ch3_library', preset: 'library_morning', mode: 'ch3_library' },
                wp_lantern: { sceneId: 'ch3_library_night', preset: 'library_lantern_night', mode: 'ch3_library_night' },
                wp_rice: { sceneId: 'ch3_rice_field', preset: 'rice_field_morning', mode: 'ch3_rice_field' },
                wp_ch4_courtyard: { sceneId: 'ch4_courtyard', preset: 'golden_afternoon', mode: 'ch4_courtyard' },
                wp_ch4_school: { sceneId: 'ch4_school', preset: 'school_morning', mode: 'ch4_school' },
                wp_ch4_verandah: { sceneId: 'ch4_verandah', preset: 'twilight_courtyard', mode: 'ch4_verandah' },
                wp_ch4_example: { sceneId: 'ch4_example', preset: 'afternoon_home', mode: 'ch4_example' },
                wp_ch4_wedding: { sceneId: 'ch4_wedding', preset: 'golden_afternoon', mode: 'ch4_wedding' },
              };
              const mapped = wpScene[wp.id];
              if (mapped) {
                engineRef.current?.setSceneContext(mapped.sceneId);
                engineRef.current?.applyLightingPreset(mapped.preset, true);
                engineRef.current?.setRain(mapped.sceneId === 'ch1_collapse');
                audioRef.current?.setMode(mapped.mode);
              }
              engineRef.current?.moveToWaypoint(wp);
            }}
            onToggleSound={() =>
              setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            onOpenHistory={() => setModal('history')}
            onOpenSettings={() => setModal('settings')}
            onOpenSupport={() => setModal('support')}
            onOpenChapters={() => setModal('chapters')}
          />

          {!exploreMode && (
            <DialogueDock
              node={activeNode}
              gameState={gameState}
              textSize={settings.textSize}
              reduceMotion={settings.reduceMotion}
              voiceSpeaking={voiceSnap.speaking}
              voiceStatus={voiceSnap.status}
              onPlayVoice={handlePlayVoice}
              onStopVoice={handleStopVoice}
              onAdvance={handleAdvance}
              onChoose={handleChoose}
              onToggleTask={(taskId) =>
                setGameState((prev) => toggleAllocationTask(prev, activeNode, taskId))
              }
              onConfirmTasks={() => {
                const res = confirmAllocation(gameState, activeNode);
                setGameState(res.state);
                pushToasts(res.toasts);
              }}
              onOpenEditing={() => setModal('editing')}
              onOpenConsentRound={() => setModal('consent')}
              onNextChapter={() => {
                if (activeNode.nextChapter) {
                  handleSelectChapter(activeNode.nextChapter);
                } else {
                  setModal('credits');
                }
              }}
              onOpenCredits={() => setModal('credits')}
              onRestartChapter={() => handleSelectChapter(gameState.chapter)}
              hasPendingEpilogue={hasPendingEpilogue}
            />
          )}
        </>
      )}

      {/* Modals */}
      {modal === 'notice' && pendingNoticeChapter && (
        <ContentNoticeModal
          chapter={pendingNoticeChapter}
          onProceed={confirmContentNotice}
          onSkipToResources={() => setModal('support')}
        />
      )}
      {modal === 'chapters' && (
        <ChapterSelectModal
          gameState={gameState}
          onSelect={handleSelectChapter}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'history' && (
        <HistoryModal history={gameState.history} onClose={() => setModal(null)} />
      )}
      {modal === 'support' && <SupportModal onClose={() => setModal(null)} />}
      {modal === 'settings' && (
        <SettingsModal
          settings={settings}
          voiceStatus={voiceSnap.status}
          voiceName={voiceSnap.voiceName}
          onTestVoice={() => {
            const ok = voiceRef.current?.speak(
              'নদীটা আমার মনে ছিল অনেক বড়। এখন দেখি, নদী বড় হয়নি, পাড়টাই ছোট হয়ে গেছে।',
              {
                speakerKey: 'narrator',
                speakerLabel: 'বর্ণনাকারী',
                rateMultiplier: settings.voiceOverRate,
              }
            );
            if (!ok) {
              pushToasts([
                {
                  text: 'বাংলা ভয়েস প্যাক নেই — Chrome/Edge বা Android ব্যবহার করুন',
                  tone: 'neutral',
                },
              ]);
            }
          }}
          onChange={setSettings}
          onRequestGyro={handleRequestGyro}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'debug' && (
        <DebugModal
          gameState={gameState}
          onJumpChapter={handleSelectChapter}
          onToggleFlag={(flag: FlagKey) =>
            setGameState((prev) => ({
              ...prev,
              flags: { ...prev.flags, [flag]: !prev.flags[flag] },
            }))
          }
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'editing' && (
        <EditingSuiteModal
          gameState={gameState}
          onConfirm={handleConfirmEditing}
          onClose={() => setModal(null)}
        />
      )}
      {modal === 'consent' && (
        <ConsentRoundModal
          gameState={gameState}
          onDecision={handleConsentDecision}
          onComplete={() => {
            setModal(null);
            const res = navigateToNode(gameState, 'ch5_5_screening');
            setGameState(res.state);
          }}
        />
      )}
      {modal === 'credits' && (
        <CreditsModal
          gameState={gameState}
          onReEdit={() => {
            setModal(null);
            const res = navigateToNode(gameState, 'ch5_3_editing');
            setGameState(res.state);
            setModal('editing');
          }}
          onRestart={() => {
            setModal(null);
            setScreen('title');
            engineRef.current?.setTitleMode(true);
          }}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
