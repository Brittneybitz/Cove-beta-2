import React, { useState, useEffect, useRef } from 'react';
import { resolvePublicAssetUrl } from '../services/projectAssetsClient';
import { soundManager } from '../audio/soundManager';

interface TitleScreenProps {
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart }) => {
  const [isLeaving, setIsLeaving] = useState(false);
  const [imgError, setImgError] = useState(false);
  const startTimerRef = useRef<number | null>(null);
  const hasTriggeredRef = useRef(false);

  const crestSrc = resolvePublicAssetUrl(
    'assets/aistudio/Gemini_Generated_Image_qdkw7gqdkw7gqdkw_3c75fb3a.jpeg'
  );

  const handleStart = () => {
    if (hasTriggeredRef.current) return;
    hasTriggeredRef.current = true;
    setIsLeaving(true);

    // Trigger the baked-in cute whale cry right on Start interaction
    soundManager.playBakedCryAsync('cute').catch(() => {});

    startTimerRef.current = window.setTimeout(() => {
      onStart();
    }, 520);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (startTimerRef.current !== null) {
        clearTimeout(startTimerRef.current);
      }
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Whale Cove Title Screen"
      className={`fixed inset-0 z-[60] flex flex-col items-center justify-center px-6 py-8 select-none transition-all duration-500 ease-out ${
        isLeaving ? 'opacity-0 scale-[1.015] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 42%, rgba(16, 40, 74, 0.94) 0%, rgba(6, 17, 36, 0.97) 52%, rgba(2, 7, 17, 0.99) 100%)',
        fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Subtle oceanic depth vignette & ambient bronze halo behind medallion */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 40%, rgba(212, 175, 106, 0.14) 0%, rgba(56, 130, 185, 0.08) 28%, transparent 64%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center text-center max-w-xl w-full">
        {/* Official Whale Cove Nautical Crest Medallion */}
        <div className="title-emblem-reveal relative mb-6 sm:mb-7">
          <div
            className="w-52 h-52 sm:w-64 sm:h-64 md:w-72 md:h-72 lg:w-80 lg:h-80 rounded-full overflow-hidden relative ring-1 ring-amber-200/35"
            style={{
              boxShadow:
                '0 28px 80px rgba(0, 0, 0, 0.78), 0 0 48px rgba(212, 175, 106, 0.16)',
            }}
          >
            {!imgError ? (
              <img
                src={crestSrc}
                alt="Whale Cove nautical brass and navy orca emblem"
                referrerPolicy="no-referrer"
                draggable={false}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover scale-[1.07] block"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-amber-200 border border-amber-400/40 rounded-full p-6">
                <span
                  className="text-2xl sm:text-3xl font-bold tracking-[0.18em] uppercase"
                  style={{ fontFamily: "'Cinzel', Georgia, serif" }}
                >
                  Whale Cove
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Subtitle & Creator Attribution */}
        <div className="title-fade-up-1 space-y-2 mb-6 sm:mb-8">
          <h1
            className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-[0.14em] text-amber-100 uppercase"
            style={{
              fontFamily: "'Cinzel', Georgia, serif",
              textWrap: 'balance',
              textShadow: '0 2px 18px rgba(0, 0, 0, 0.65)',
            }}
          >
            Whale Cove
          </h1>

          <p className="text-sm sm:text-base text-slate-300 font-normal tracking-wide">
            Created by{' '}
            <span className="font-semibold text-amber-200 tracking-wider">
              brittneybitz
            </span>
          </p>
        </div>

        {/* Quiet 1-line oceanic invitation */}
        <p className="title-fade-up-2 text-xs sm:text-sm text-slate-400 max-w-md leading-relaxed mb-7 sm:mb-8">
          Explore the ocean sanctuary, care for your pod, and journey across the living reef.
        </p>

        {/* Primary Action: Start */}
        <div className="title-fade-up-3">
          <button
            type="button"
            onClick={handleStart}
            disabled={isLeaving}
            className="min-h-[48px] px-10 py-3 rounded-xl font-semibold text-sm sm:text-base tracking-[0.14em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 ease-out bg-gradient-to-b from-amber-200 via-amber-300 to-amber-500 text-slate-950 border border-amber-100/80 shadow-[0_12px_36px_rgba(212,175,106,0.28)] hover:brightness-105 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:opacity-75"
          >
            Start
          </button>
        </div>
      </div>
    </div>
  );
};
