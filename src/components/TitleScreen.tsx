import React, { useRef } from 'react';
import { BookOpen, Play, RotateCcw, ShieldAlert } from 'lucide-react';

interface TitleScreenProps {
  hasSave: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenChapters: () => void;
  onOpenSupport: () => void;
  onTripleTapDebug: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  onStartNew,
  onContinue,
  onOpenChapters,
  onOpenSupport,
  onTripleTapDebug,
}) => {
  const tapTimesRef = useRef<number[]>([]);

  const handleTitleTap = () => {
    const now = Date.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 750);
    recent.push(now);
    tapTimesRef.current = recent;
    if (recent.length >= 3) {
      tapTimesRef.current = [];
      onTripleTapDebug();
    }
  };

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none"
      style={{
        paddingTop: 'max(24px, var(--sat))',
        paddingBottom: 'max(20px, var(--sab))',
        paddingLeft: 'max(20px, var(--sal))',
        paddingRight: 'max(20px, var(--sar))',
        background:
          'linear-gradient(115deg, rgba(10, 26, 20, 0.90) 0%, rgba(10, 26, 20, 0.62) 42%, rgba(10, 26, 20, 0.12) 100%)',
      }}
    >
      {/* Top quiet brand strip */}
      <div className="flex items-center justify-between text-xs text-[#c2d1c8] pointer-events-auto">
        <span>ইন্টারঅ্যাক্টিভ ৩ডি ডকুমেন্টারি</span>
        <button
          type="button"
          onClick={onOpenSupport}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-2 text-xs text-[#f7f3e9]/85 hover:text-[#f2b84b] focus-visible:outline-2 focus-visible:outline-[#f2b84b] cursor-pointer"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>সহায়তা</span>
        </button>
      </div>

      {/* Main asymmetric title lockup over calm negative space */}
      <div className="max-w-xl my-auto pointer-events-auto">
        <button
          type="button"
          onClick={handleTitleTap}
          aria-label="আলোকিত লালমনিরহাটের জাগরণ"
          className="text-left focus-visible:outline-2 focus-visible:outline-[#f2b84b] cursor-default bg-transparent border-0 p-0"
        >
          {/* Bespoke inline SVG documentary emblem */}
          <svg
            viewBox="0 0 380 86"
            className="w-[290px] sm:w-[370px] h-auto mb-3 select-none"
            role="img"
            aria-label="আলোকিত — লালমনিরহাটের জাগরণ"
          >
            <g transform="translate(0, 8)">
              <circle cx="30" cy="30" r="24" fill="none" stroke="#f2b84b" strokeWidth="2" />
              <path
                d="M12 36 Q24 22 30 32 T48 28"
                fill="none"
                stroke="#f2b84b"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="30" cy="20" r="5" fill="#f2b84b" />
            </g>
            <text
              x="72"
              y="44"
              fill="#f7f3e9"
              fontFamily="Noto Sans Bengali, sans-serif"
              fontSize="40"
              fontWeight="700"
            >
              আলোকিত
            </text>
            <text
              x="74"
              y="72"
              fill="#f2b84b"
              fontFamily="Noto Sans Bengali, sans-serif"
              fontSize="19"
              fontWeight="500"
            >
              লালমনিরহাটের জাগরণ
            </text>
          </svg>
        </button>

        <p className="text-sm sm:text-base text-[#f7f3e9]/90 leading-relaxed max-w-md mb-6">
          তিস্তার পাড়ের পাঁচটি অধ্যায়। আপনি ঠিক করবেন কোন গল্প বলা হবে, আর কার সম্মতি রক্ষা করে কোন হাত ধরা হবে।
        </p>

        <div className="flex flex-col sm:flex-row gap-3 max-w-md">
          <button
            type="button"
            data-start="true"
            onClick={onStartNew}
            className="min-h-[48px] px-6 py-3 rounded-lg bg-[#f2b84b] text-[#0c1b16] font-bold text-base inline-flex items-center justify-center gap-2 hover:bg-[#ffd070] active:scale-[0.98] transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>{hasSave ? 'নতুন করে শুরু' : 'শুরু করুন'}</span>
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="min-h-[48px] px-5 py-3 rounded-lg bg-[#145334] text-[#f7f3e9] font-semibold text-base inline-flex items-center justify-center gap-2 hover:bg-[#1a6942] border border-[#f7f3e9]/20 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>চালিয়ে যান</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenChapters}
            className="min-h-[48px] px-5 py-3 rounded-lg bg-[#0e221b]/90 text-[#f7f3e9] font-semibold text-base inline-flex items-center justify-center gap-2 hover:bg-[#16362b] border border-[#f7f3e9]/20 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2b84b]"
          >
            <BookOpen className="w-4 h-4" />
            <span>অধ্যায় তালিকা</span>
          </button>
        </div>
      </div>

      {/* Single flat borderless hint line in safe bottom margin */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#c2d1c8]">
        <span>Enter শুরু · টেনে ঘোরান · দুই আঙুলে জুম · ডাবল-ট্যাপ রিসেট</span>
        <span>পাঁচ অধ্যায় · ৬০–৯০ মিনিট · Consent ভিত্তিক গল্প</span>
      </div>
    </div>
  );
};
