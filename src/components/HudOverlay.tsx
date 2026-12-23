import React from 'react';
import {
  BatteryCharging,
  Camera,
  CameraOff,
  Compass,
  History,
  Settings,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  ChapterNumber,
  CommunityMeter,
  ToastMessage,
  WaypointDef,
} from '../game/types';

interface HudOverlayProps {
  chapter: ChapterNumber;
  meter: CommunityMeter;
  cameraOn: boolean;
  exploreMode: boolean;
  soundEnabled: boolean;
  countdownDays: number | null;
  waypoints: WaypointDef[];
  toasts: ToastMessage[];
  onToggleCamera: () => void;
  onToggleExplore: () => void;
  onSelectWaypoint: (wp: WaypointDef) => void;
  onToggleSound: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onOpenSupport: () => void;
  onOpenChapters: () => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  chapter,
  meter,
  cameraOn,
  exploreMode,
  soundEnabled,
  countdownDays,
  waypoints,
  toasts,
  onToggleCamera,
  onToggleExplore,
  onSelectWaypoint,
  onToggleSound,
  onOpenHistory,
  onOpenSettings,
  onOpenSupport,
  onOpenChapters,
}) => {
  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Documentary Viewfinder Overlay when Camera REC is ON */}
      {cameraOn && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 0 2px rgba(220, 76, 76, 0.55)',
          }}
        >
          {/* Corner framing guides */}
          <div className="absolute top-28 sm:top-16 left-5 w-7 h-7 border-t-2 border-l-2 border-[#f7f3e9]/75" />
          <div className="absolute top-28 sm:top-16 right-5 w-7 h-7 border-t-2 border-r-2 border-[#f7f3e9]/75" />
          <div className="absolute bottom-52 left-5 w-7 h-7 border-b-2 border-l-2 border-[#f7f3e9]/75" />
          <div className="absolute bottom-52 right-5 w-7 h-7 border-b-2 border-r-2 border-[#f7f3e9]/75" />
          <div className="absolute top-28 sm:top-16 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#0c1b16]/90 px-3 py-1 rounded text-xs font-semibold text-[#f7f3e9] flex items-center gap-2 border border-[#dc4c4c]/60">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#dc4c4c]" />
            <span>REC</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#f2b84b]">Consent যাচাই করুন</span>
            <BatteryCharging className="w-4 h-4 text-[#3cb371]" />
          </div>
        </div>
      )}

      {/* Top compact HUD bar (zero-pill metadata + accessible icon buttons) */}
      <div
        className="w-full flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 pt-2"
        style={{
          paddingTop: 'max(10px, var(--sat))',
          background: 'linear-gradient(180deg, rgba(10, 24, 18, 0.88) 0%, rgba(10, 24, 18, 0) 100%)',
        }}
      >
        {/* Left: Chapter + Community Meter */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm pointer-events-auto">
          <button
            type="button"
            onClick={onOpenChapters}
            className="font-bold text-[#f2b84b] hover:underline min-h-[40px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
            aria-label="অধ্যায় তালিকা খুলুন"
          >
            অধ্যায় {['০', '১', '২', '৩', '৪', '৫'][chapter] ?? chapter}
          </button>
          <span aria-hidden="true" className="text-[#f7f3e9]/30">·</span>
          <span className="tabular-nums text-[#f7f3e9]" data-testid="meter-trust">
            Trust <strong className="text-[#f2b84b]">{meter.trust}</strong>
          </span>
          <span aria-hidden="true" className="text-[#f7f3e9]/30">·</span>
          <span className="tabular-nums text-[#f7f3e9]" data-testid="meter-awareness">
            Awareness <strong>{meter.awareness}</strong>
          </span>
          <span aria-hidden="true" className="text-[#f7f3e9]/30 hidden sm:inline">·</span>
          <span className="tabular-nums text-[#f7f3e9] hidden sm:inline" data-testid="meter-youth">
            যুব সম্পৃক্ততা <strong>{meter.youthEngagement}</strong>
          </span>
          {countdownDays !== null && countdownDays > 0 && (
            <>
              <span aria-hidden="true" className="text-[#f7f3e9]/30">·</span>
              <span className="tabular-nums text-[#f2b84b] font-semibold">
                সময় বাকি: {countdownDays} দিন
              </span>
            </>
          )}
        </div>

        {/* Right: Utility icons + Camera consent toggle */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={onToggleCamera}
            aria-pressed={cameraOn}
            aria-label={cameraOn ? 'ক্যামেরা বন্ধ করুন (সম্মতি রক্ষা)' : 'ক্যামেরা চালু করুন (REC)'}
            className={`min-h-[44px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
              cameraOn
                ? 'bg-[#7f1d1d] border-[#dc4c4c] text-[#f7f3e9]'
                : 'bg-[#0e221b]/95 border-[#f7f3e9]/20 text-[#f7f3e9] hover:border-[#f2b84b]'
            }`}
          >
            {cameraOn ? <Camera className="w-4 h-4" /> : <CameraOff className="w-4 h-4" />}
            <span>{cameraOn ? 'REC চালু' : 'Camera বন্ধ'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleExplore}
            aria-pressed={exploreMode}
            aria-label="ঘুরে দেখার মোড"
            className={`min-w-[44px] min-h-[44px] rounded-lg border inline-flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b] ${
              exploreMode
                ? 'bg-[#145334] border-[#f2b84b] text-[#f2b84b]'
                : 'bg-[#0e221b]/95 border-[#f7f3e9]/20 text-[#f7f3e9] hover:border-[#f2b84b]'
            }`}
          >
            <Compass className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'শব্দ বন্ধ করুন' : 'শব্দ চালু করুন'}
            className="min-w-[44px] min-h-[44px] rounded-lg bg-[#0e221b]/95 border border-[#f7f3e9]/20 text-[#f7f3e9] inline-flex items-center justify-center hover:border-[#f2b84b] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            aria-label="সংলাপের ইতিহাস"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-[#0e221b]/95 border border-[#f7f3e9]/20 text-[#f7f3e9] inline-flex items-center justify-center hover:border-[#f2b84b] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
          >
            <History className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenSupport}
            aria-label="সহায়তা ও তথ্য"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-[#0e221b]/95 border border-[#f7f3e9]/20 text-[#f7f3e9] hidden sm:inline-flex items-center justify-center hover:border-[#f2b84b] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
          >
            <ShieldAlert className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="সেটিংস ও গ্রাফিক্স প্যানেল"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-[#0e221b]/95 border border-[#f7f3e9]/20 text-[#f7f3e9] inline-flex items-center justify-center hover:border-[#f2b84b] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Floating Toasts */}
      <div className="fixed top-36 sm:top-20 right-4 flex flex-col gap-1.5 items-end pointer-events-none z-20 max-w-[90vw]">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-3 py-1.5 rounded text-xs font-semibold border ${
              t.tone === 'positive'
                ? 'bg-[#0e3b25]/95 border-[#3cb371] text-[#e6f9ee]'
                : t.tone === 'negative'
                ? 'bg-[#451717]/95 border-[#dc4c4c] text-[#fde8e8]'
                : 'bg-[#0e221b]/95 border-[#f2b84b]/60 text-[#f7f3e9]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* Explore Mode Waypoint Strip */}
      {exploreMode && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex flex-wrap justify-center gap-2 px-4 pointer-events-auto z-20 max-w-[96vw]">
          {waypoints.map((wp) => (
            <button
              key={wp.id}
              type="button"
              onClick={() => onSelectWaypoint(wp)}
              className="min-h-[48px] px-4 py-2 rounded-lg bg-[#0e221b]/95 border border-[#f2b84b]/50 text-[#f7f3e9] text-sm font-semibold hover:bg-[#145334] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
            >
              {wp.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onToggleExplore}
            className="min-h-[48px] px-4 py-2 rounded-lg bg-[#f2b84b] text-[#0c1b16] text-sm font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            গল্পে ফিরুন
          </button>
        </div>
      )}
    </div>
  );
};
