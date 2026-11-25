import React, { useState } from 'react';
import { PlacedObjectType } from '../types/game';
import { soundManager } from '../audio/soundManager';
import { RECOMMENDED_PRESETS_META } from '../services/architectPresets';
import {
  RotateCw,
  Trash2,
  Grid,
  RotateCcw,
  Sparkles,
  Check,
} from 'lucide-react';

export interface WorldArchitectOverlayProps {
  isActive: boolean;
  activeItemType: PlacedObjectType;
  onSelectItemType: (type: PlacedObjectType) => void;
  activeGemType: 'topaz' | 'quartz' | 'ruby' | 'sapphire' | 'amethyst';
  onSelectGemType: (gem: 'topaz' | 'quartz' | 'ruby' | 'sapphire' | 'amethyst') => void;
  isRemoveMode: boolean;
  onToggleRemoveMode: () => void;
  currentRotationDeg: number;
  onRotate: () => void;
  isSnapEnabled: boolean;
  onToggleSnap: () => void;
  onResetDefaultLayout: () => void;
  onClearAll: () => void;
  onApplyRecommendedPlacement?: (presetId: 'sanctuary' | 'atlantis' | 'coral') => void;
  onOpenSaveManager?: () => void;
  onClose: () => void;
  placedCount: number;
}

const OBJECT_PALETTE: {
  type: PlacedObjectType;
  label: string;
  icon: string;
  desc: string;
}[] = [
  { type: 'house', label: 'Whale House', icon: '🏠', desc: 'Pod residence villa' },
  { type: 'kelp', label: 'Kelp Forest', icon: '🌿', desc: 'Towering swaying seaweed' },
  { type: 'coral', label: 'Coral Reef', icon: '🪸', desc: 'Branching vibrant reef' },
  { type: 'memorial', label: 'Memorial Shrine', icon: '🕊️', desc: 'Ancient spirit shrine' },
  { type: 'shipwreck', label: 'Sunken Galleon', icon: '⚓', desc: 'Historic pirate shipwreck' },
  { type: 'gem', label: 'Gem Ore Node', icon: '💎', desc: 'Mineable luminescent crystals' },
  { type: 'fish', label: 'Fish School', icon: '🐟', desc: 'Floating tropical fish swarm' },
];

const GEM_COLORS: Record<'topaz' | 'quartz' | 'ruby' | 'sapphire' | 'amethyst', string> = {
  topaz: 'bg-amber-500',
  quartz: 'bg-cyan-300',
  ruby: 'bg-rose-500',
  sapphire: 'bg-blue-500',
  amethyst: 'bg-purple-500',
};

export const WorldArchitectOverlay: React.FC<WorldArchitectOverlayProps> = ({
  isActive,
  activeItemType,
  onSelectItemType,
  activeGemType,
  onSelectGemType,
  isRemoveMode,
  onToggleRemoveMode,
  currentRotationDeg,
  onRotate,
  isSnapEnabled,
  onToggleSnap,
  onResetDefaultLayout,
  onClearAll,
  onApplyRecommendedPlacement,
  onOpenSaveManager,
  onClose,
  placedCount,
}) => {
  const [showResetModal, setShowResetModal] = useState<boolean>(false);
  const [showRecommendedModal, setShowRecommendedModal] = useState<boolean>(false);

  if (!isActive) return null;

  return (
    <div className="fixed inset-x-0 bottom-2 sm:bottom-6 z-40 flex flex-col items-center pointer-events-none px-2 sm:px-4 select-none animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Top Banner Guide with Reset & Recommended Placement Buttons */}
      <div className="pointer-events-auto mb-2 sm:mb-3 bg-slate-950/90 backdrop-blur-md border border-cyan-500/50 rounded-2xl px-3 sm:px-4 py-1.5 sm:py-2 text-white shadow-2xl flex flex-wrap items-center justify-between gap-2 sm:gap-3 max-w-3xl w-full">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center border border-cyan-500/40 text-sm sm:text-base shrink-0">
            🏗️
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-xs sm:text-sm text-cyan-300">Seabed World Architect</span>
              <span className="bg-cyan-950 text-cyan-400 border border-cyan-500/40 text-[10px] px-2 py-0.5 rounded-full font-semibold">
                {placedCount} placed
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-slate-400">
              Hover over seabed or floating shapes. Click to snap-place, right-click to bulldoze.
            </p>
          </div>
        </div>

        {/* Action Buttons in Banner */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Recommended Placement Button */}
          <button
            onClick={() => {
              soundManager.playClick();
              setShowRecommendedModal(true);
            }}
            className="flex items-center gap-1 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-bold text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-xl shadow-lg transition-all hover:scale-105 active:scale-95 cursor-pointer"
            title="Auto-arrange recommended layout with villas, kelp, reefs & gems"
          >
            <Sparkles size={13} className="text-slate-950" />
            <span>Recommended</span>
          </button>

          {/* Reset / Start Over Button */}
          <button
            onClick={() => {
              soundManager.playClick();
              setShowResetModal(true);
            }}
            className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 hover:text-white font-semibold text-[11px] sm:text-xs px-2.5 py-1.5 min-h-[36px] rounded-xl transition-all cursor-pointer"
            title="Reset seabed or start completely over"
          >
            <RotateCcw size={13} />
            <span className="hidden sm:inline">Reset / Start Over</span>
            <span className="sm:hidden">Reset</span>
          </button>

          {/* Done Button */}
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="flex items-center gap-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px] sm:text-xs px-3 py-1.5 min-h-[36px] rounded-xl transition-all shadow-lg cursor-pointer"
          >
            <Check size={14} />
            <span>Done</span>
          </button>
        </div>
      </div>

      {/* Main Snap-Placement Palette Dock */}
      <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-2xl p-1.5 sm:p-2 text-white shadow-2xl flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-4xl w-full sm:w-auto">
        {/* Object Selector Pills (Scrollable & Bigger) */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full p-1.5 rounded-xl bg-slate-950/80 border border-slate-800 scrollbar-thin scrollbar-thumb-cyan-500/30">
          {OBJECT_PALETTE.map((item) => {
            const isSelected = activeItemType === item.type && !isRemoveMode;
            return (
              <button
                key={item.type}
                onClick={() => {
                  soundManager.playClick();
                  if (isRemoveMode) onToggleRemoveMode();
                  onSelectItemType(item.type);
                }}
                className={`flex items-center gap-2 h-10 px-3.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap border ${
                  isSelected
                    ? 'bg-cyan-600 text-white border-cyan-400 shadow-md ring-2 ring-cyan-400/40 scale-[1.02]'
                    : 'bg-slate-900/80 text-slate-300 hover:text-white hover:bg-slate-800 border-slate-800'
                }`}
                title={item.desc}
              >
                <span className="text-base">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Gem Subtype Selector (if gem selected) */}
        {activeItemType === 'gem' && !isRemoveMode && (
          <div className="flex items-center gap-1.5 bg-slate-950/80 p-1.5 rounded-xl border border-purple-500/30 overflow-x-auto">
            {(['topaz', 'quartz', 'ruby', 'sapphire', 'amethyst'] as const).map((gem) => (
              <button
                key={gem}
                onClick={() => {
                  soundManager.playClick();
                  onSelectGemType(gem);
                }}
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs uppercase font-bold transition-transform cursor-pointer shrink-0 ${
                  GEM_COLORS[gem]
                } ${activeGemType === gem ? 'ring-2 ring-white scale-110 shadow-md' : 'opacity-70 hover:opacity-100'}`}
                title={`${gem} ore`}
              >
                💎
              </button>
            ))}
          </div>
        )}

        {/* Separator */}
        <div className="h-7 w-px bg-slate-700/80 mx-0.5 hidden sm:block" />

        {/* Control Tools */}
        <div className="flex items-center gap-2 overflow-x-auto">
          {/* Rotate Tool */}
          <button
            onClick={() => {
              soundManager.playClick();
              onRotate();
            }}
            className="flex items-center gap-1.5 h-10 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs sm:text-sm font-bold text-cyan-300 transition-colors cursor-pointer shrink-0"
            title="Rotate object by 45° (Press R)"
          >
            <RotateCw size={14} />
            <span>{currentRotationDeg}°</span>
          </button>

          {/* Grid Snap Toggle */}
          <button
            onClick={() => {
              soundManager.playClick();
              onToggleSnap();
            }}
            className={`flex items-center gap-1.5 h-10 px-3 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer shrink-0 ${
              isSnapEnabled
                ? 'bg-cyan-950/70 border-cyan-500/50 text-cyan-300'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
            title="Toggle Seabed Grid Snapping (Press G)"
          >
            <Grid size={14} />
            <span>{isSnapEnabled ? 'Snap: 4m' : 'Free Place'}</span>
          </button>

          {/* Bulldoze / Remove Tool */}
          <button
            onClick={() => {
              soundManager.playClick();
              onToggleRemoveMode();
            }}
            className={`flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer shrink-0 ${
              isRemoveMode
                ? 'bg-rose-600 border-rose-500 text-white shadow-md'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-rose-300'
            }`}
            title="Bulldoze / Pick up placed objects"
          >
            <Trash2 size={14} />
            <span>{isRemoveMode ? 'Bulldozing' : 'Remove'}</span>
          </button>

          {/* Quick Recommended Placement button in dock */}
          <button
            onClick={() => {
              soundManager.playClick();
              setShowRecommendedModal(true);
            }}
            className="flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-xs sm:text-sm font-bold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 transition-colors cursor-pointer shrink-0"
            title="Recommended Placement"
          >
            <Sparkles size={14} />
            <span>Recommended</span>
          </button>

          {/* Save / Load States button in dock */}
          {onOpenSaveManager && (
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenSaveManager();
              }}
              className="flex items-center gap-1.5 h-10 px-3.5 bg-sky-950/70 hover:bg-sky-900/80 border border-sky-500/40 rounded-xl text-sky-300 hover:text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer shrink-0 shadow-sm"
              title="Save, load states, or download JSON backup"
            >
              <span>💾</span>
              <span>Save/Load</span>
            </button>
          )}

          {/* Quick Reset / Start Over button in dock */}
          <button
            onClick={() => {
              soundManager.playClick();
              setShowResetModal(true);
            }}
            className="flex items-center gap-1.5 h-10 px-3.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 hover:text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer shrink-0"
            title="Reset to starter or start over"
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* In-UI Reset / Start Over Modal Dialog */}
      {showResetModal && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-slate-900/95 border-2 border-cyan-500/80 rounded-3xl p-5 text-white shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center border border-cyan-500/40 text-base">
                  ↺
                </div>
                <div>
                  <h3 className="font-bold text-sm text-cyan-200">Reset Build Mode</h3>
                  <p className="text-[11px] text-slate-400">Choose how you want to reset your underwater cove</p>
                </div>
              </div>
              <button
                onClick={() => setShowResetModal(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {/* Option 1: Start completely over (Blank Canvas) */}
              <button
                onClick={() => {
                  soundManager.playBubble();
                  setShowResetModal(false);
                  onClearAll();
                }}
                className="flex items-start gap-3 p-3 rounded-2xl bg-slate-950/80 hover:bg-rose-950/40 border border-slate-800 hover:border-rose-500/50 transition-all text-left group cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-300 flex items-center justify-center border border-rose-500/30 shrink-0 text-base group-hover:scale-105 transition-transform">
                  🧹
                </div>
                <div>
                  <div className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                    <span>Start Over (Blank Canvas)</span>
                    <span className="text-[9px] bg-rose-950 text-rose-400 px-1.5 py-0.2 rounded-full border border-rose-800/40 font-mono">
                      0 Items
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Clear all placed scenery, villas, and reefs from the seabed so you can build completely fresh from scratch.
                  </p>
                </div>
              </button>

              {/* Option 2: Reset to default starter layout */}
              <button
                onClick={() => {
                  soundManager.playClick();
                  setShowResetModal(false);
                  onResetDefaultLayout();
                }}
                className="flex items-start gap-3 p-3 rounded-2xl bg-slate-950/80 hover:bg-cyan-950/40 border border-slate-800 hover:border-cyan-500/50 transition-all text-left group cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center border border-cyan-500/30 shrink-0 text-base group-hover:scale-105 transition-transform">
                  🏝️
                </div>
                <div>
                  <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <span>Reset to Starter Cove</span>
                    <span className="text-[9px] bg-cyan-950 text-cyan-400 px-1.5 py-0.2 rounded-full border border-cyan-800/40 font-mono">
                      Default
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Restore the starter cove with 2 shell villas (Nautilus Haven & Coral Villa), starter kelp, and reefs.
                  </p>
                </div>
              </button>

              {/* Option 3: Apply recommended placement */}
              <button
                onClick={() => {
                  setShowResetModal(false);
                  setShowRecommendedModal(true);
                }}
                className="flex items-start gap-3 p-3 rounded-2xl bg-gradient-to-r from-amber-500/15 to-purple-500/15 hover:from-amber-500/25 hover:to-purple-500/25 border border-amber-400/40 hover:border-amber-400/70 transition-all text-left group cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-500/40 shrink-0 text-base group-hover:scale-105 transition-transform">
                  ✨
                </div>
                <div>
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <span>Apply Recommended Placement</span>
                    <span className="text-[9px] bg-amber-950 text-amber-300 px-1.5 py-0.2 rounded-full border border-amber-800/40 font-mono">
                      Curated
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Instantly snap villas onto floating platforms, kelp forest borders, coral gardens, and gem nodes.
                  </p>
                </div>
              </button>

              {/* Option 4: Open Save & Load Manager */}
              {onOpenSaveManager && (
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setShowResetModal(false);
                    onOpenSaveManager();
                  }}
                  className="flex items-start gap-3 p-3 rounded-2xl bg-sky-950/30 hover:bg-sky-950/60 border border-sky-500/40 hover:border-sky-400/70 transition-all text-left group cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center border border-sky-500/40 shrink-0 text-base group-hover:scale-105 transition-transform">
                    💾
                  </div>
                  <div>
                    <div className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                      <span>Save / Load States & Backup Files</span>
                      <span className="text-[9px] bg-sky-950 text-sky-400 px-1.5 py-0.2 rounded-full border border-sky-800/40 font-mono">
                        Slots
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Save your current cove layout before clearing, load previous save slots, or import .json files.
                    </p>
                  </div>
                </button>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowResetModal(false)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-UI Recommended Placement Themes Modal */}
      {showRecommendedModal && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-slate-900/95 border-2 border-amber-400/70 rounded-3xl p-5 text-white shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-400/40 text-base">
                  ✨
                </div>
                <div>
                  <h3 className="font-bold text-sm text-amber-200">Recommended Underwater Placements</h3>
                  <p className="text-[11px] text-slate-400">Choose a professionally arranged seabed & platform layout</p>
                </div>
              </div>
              <button
                onClick={() => setShowRecommendedModal(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {RECOMMENDED_PRESETS_META.map((preset) => (
                <div
                  key={preset.id}
                  className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-amber-400/50 transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-xl shrink-0 group-hover:scale-105 transition-transform">
                      {preset.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-white">{preset.name}</span>
                        <span className="text-[9px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-400/30 px-1.5 py-0.2 rounded-full">
                          {preset.badge}
                        </span>
                        <span className="text-[9px] font-mono text-slate-400">
                          {preset.itemCount} items
                        </span>
                      </div>
                      <p className="text-[10px] text-cyan-300 font-medium mt-0.5">{preset.tagline}</p>
                      <p className="text-[11px] text-slate-400 mt-1 leading-snug">{preset.description}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      soundManager.playFanfare();
                      setShowRecommendedModal(false);
                      onApplyRecommendedPlacement?.(preset.id);
                    }}
                    className="shrink-0 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-bold text-xs transition shadow-md hover:scale-105 active:scale-95 cursor-pointer whitespace-nowrap"
                  >
                    Apply Layout
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-slate-800 text-[11px] text-slate-400">
              <span>💡 You can freely edit, rotate, or add more objects after applying.</span>
              <button
                onClick={() => setShowRecommendedModal(false)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
