import React, { useState, useEffect, useRef } from 'react';
import { resolvePublicAssetUrl } from '../services/projectAssetsClient';
import { soundManager } from '../audio/soundManager';
import { GraphicsQualityPreset } from '../types/game';
import { Play, Sliders, Sparkles } from 'lucide-react';

interface TitleScreenProps {
  onStart: () => void;
  graphicsQuality?: GraphicsQualityPreset;
  onChangeGraphicsQuality?: (preset: GraphicsQualityPreset) => void;
}

const QUALITY_OPTIONS: { id: GraphicsQualityPreset; label: string; desc: string }[] = [
  { id: 'cinematic', label: 'Cinematic', desc: 'Bloom + Filmic Color Grade + Shadows' },
  { id: 'high', label: 'High', desc: 'Fast 60 FPS + Crisp PBR & Shadows' },
  { id: 'performance', label: 'Performance', desc: 'Max FPS / Low Overhead' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  graphicsQuality = 'high',
  onChangeGraphicsQuality,
}) => {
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
      className={`fixed inset-0 z-[60] flex flex-col justify-between px-4 sm:px-8 py-4 sm:py-6 select-none transition-all duration-500 ease-out bg-[#0b0d11] text-slate-100 ${
        isLeaving ? 'opacity-0 scale-[1.015] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle UE5 Viewport Technical Grid + Ambient Oceanic Backlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(42, 49, 61, 0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(42, 49, 61, 0.45) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(14, 134, 255, 0.16) 0%, rgba(212, 175, 106, 0.08) 28%, rgba(11, 13, 17, 0.94) 68%)',
        }}
      />

      {/* Corner Viewport Reticle Brackets */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-4 sm:inset-6 border border-[#2a313d]/60 rounded-lg">
        <span className="absolute -top-px -left-px w-4 h-4 border-t-2 border-l-2 border-[#0e86ff]/80 rounded-tl" />
        <span className="absolute -top-px -right-px w-4 h-4 border-t-2 border-r-2 border-[#0e86ff]/80 rounded-tr" />
        <span className="absolute -bottom-px -left-px w-4 h-4 border-b-2 border-l-2 border-[#0e86ff]/80 rounded-bl" />
        <span className="absolute -bottom-px -right-px w-4 h-4 border-b-2 border-r-2 border-[#0e86ff]/80 rounded-br" />
      </div>

      {/* Top UE5 Project Header Bar */}
      <header className="relative z-10 flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#15181e]/95 border border-[#2a313d] max-w-4xl w-full mx-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-2.5 h-2.5 rounded-sm bg-[#0e86ff] shrink-0" />
          <span className="font-ue-display text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-slate-100 truncate">
            Whale Cove
          </span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="hidden sm:inline font-ue-mono text-[11px] text-slate-400">
            REAL-TIME 3D OCEAN SANCTUARY
          </span>
        </div>

        <div className="flex items-center gap-2 font-ue-mono text-[10px] sm:text-[11px] text-slate-300 shrink-0">
          <span className="text-slate-400">Creator:</span>
          <span className="px-2 py-0.5 rounded bg-[#1c2028] border border-[#2a313d] text-amber-300 font-semibold">
            brittneybitz
          </span>
        </div>
      </header>

      {/* Center Project Emblem & Launch Panel */}
      <main className="relative z-10 flex flex-col items-center text-center max-w-xl w-full mx-auto my-auto py-2">
        {/* Official Whale Cove Nautical Crest Medallion */}
        <div className="title-emblem-reveal relative mb-4 sm:mb-6">
          <div
            className="w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 rounded-full overflow-hidden relative border-2 border-amber-300/45"
            style={{
              boxShadow:
                '0 24px 72px rgba(0, 0, 0, 0.85), 0 0 42px rgba(14, 134, 255, 0.18)',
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
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#15181e] text-amber-200 border border-amber-400/40 rounded-full p-6">
                <span className="font-ue-display text-2xl sm:text-3xl font-bold tracking-[0.16em] uppercase">
                  Whale Cove
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Title & Creator Attribution */}
        <div className="title-fade-up-1 space-y-1.5 mb-3 sm:mb-4">
          <h1
            className="font-ue-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-[0.12em] text-slate-50 uppercase"
            style={{ textWrap: 'balance' }}
          >
            Whale Cove
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 tracking-wide">
            Created by{' '}
            <span className="font-semibold text-amber-300 tracking-wider">
              brittneybitz
            </span>
          </p>
        </div>

        {/* Quiet 1-line invitation */}
        <p className="title-fade-up-2 text-xs sm:text-sm text-slate-400 max-w-md leading-relaxed mb-5 sm:mb-6">
          Explore the ocean sanctuary, care for your pod, and shape your living seabed reef.
        </p>

        {/* Graphics Quality Preset Selector (UE5 Engine Viewport Quality) */}
        {onChangeGraphicsQuality && (
          <div className="title-fade-up-2 w-full max-w-md mb-5 bg-[#15181e]/95 border border-[#2a313d] rounded-lg p-2.5 text-left">
            <div className="flex items-center justify-between mb-2 px-0.5">
              <span className="font-ue-mono text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Sliders size={11} className="text-[#0e86ff]" />
                <span>Render Quality</span>
              </span>
              <span className="font-ue-mono text-[10px] text-[#0e86ff] flex items-center gap-1">
                <Sparkles size={10} />
                <span>{QUALITY_OPTIONS.find((q) => q.id === graphicsQuality)?.desc}</span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {QUALITY_OPTIONS.map((opt) => {
                const active = graphicsQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      onChangeGraphicsQuality(opt.id);
                    }}
                    className={`min-h-[36px] px-2 py-1.5 rounded-md font-ue-display text-xs font-semibold tracking-wide transition cursor-pointer border ${
                      active
                        ? 'bg-[#0e86ff] text-white border-[#38a3ff] shadow-sm'
                        : 'bg-[#1c2028] text-slate-300 border-[#2a313d] hover:text-white hover:border-slate-500'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Primary Action: Play / Launch */}
        <div className="title-fade-up-3">
          <button
            type="button"
            onClick={handleStart}
            disabled={isLeaving}
            className="min-h-[48px] px-10 py-3 rounded-lg font-ue-display font-bold text-sm sm:text-base tracking-[0.14em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 ease-out bg-[#0e86ff] hover:bg-[#1e93ff] text-white border border-[#5bb0ff]/70 shadow-[0_10px_30px_rgba(14,134,255,0.32)] hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e86ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0d11] disabled:opacity-75 inline-flex items-center gap-2.5"
          >
            <Play size={16} className="fill-current" />
            <span>Start</span>
          </button>
        </div>
      </main>

      {/* Subtle Bottom Prompt */}
      <footer className="relative z-10 flex items-center justify-center gap-3 text-[11px] font-ue-mono text-slate-500 max-w-4xl w-full mx-auto">
        <span>PRESS ENTER OR CLICK START TO LAUNCH VIEWPORT</span>
      </footer>
    </div>
  );
};
