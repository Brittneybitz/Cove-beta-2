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
  Layers,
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
    <div className="fixed inset-x-0 bottom-2 sm:bottom-5 z-40 flex flex-col items-center pointer-events-none px-2 sm:px-4 select-none animate-in fade-in slide-in-from-bottom-4 duration-200">
      {/* UE5 Actor Placement Header Toolbar */}
      <div className="pointer-events-auto mb-2 bg-[#12151b]/95 border border-[#2a313d] rounded-lg px-3 py-1.5 text-slate-100 shadow-2xl flex flex-wrap items-center justify-between gap-2 max-w-4xl w-full">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-md bg-[#0e86ff]/15 text-[#0e86ff] flex items-center justify-center border border-[#0e86ff]/40 shrink-0">
            <Layers size={15} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-ue-display font-bold text-xs sm:text-sm tracking-wide uppercase text-slate-100">
                Actor Placement Mode
              </span>
              <span className="bg-[#1c2028] text-[#38a3ff] border border-[#2a313d] text-[10px] px-2 py-0.5 rounded font-ue-mono font-semibold">
                ACTORS: {placedCount}
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-slate-400">
              Click seabed to snap-place actors · Right-click to remove · [R] Rotate · [G] Grid Snap
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              soundManager.playClick();
              setShowRecommendedModal(true);
            }}
            className="flex items-center gap-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] sm:text-xs px-2.5 py-1.5 min-h-[34px] rounded-md transition cursor-pointer"
            title="Auto-arrange recommended layout with villas, kelp, reefs & gems"
          >
            <Sparkles size={13} />
            <span>Presets</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setShowResetModal(true);
            }}
            className="flex items-center gap-1 bg-[#1c2028] hover:bg-[#252b36] border border-[#2a313d] text-slate-200 hover:text-white font-semibold text-[11px] sm:text-xs px-2.5 py-1.5 min-h-[34px] rounded-md transition cursor-pointer"
            title="Reset seabed or start completely over"
          >
            <RotateCcw size={13} />
            <span className="hidden sm:inline">Reset Level</span>
            <span className="sm:hidden">Reset</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="flex items-center gap-1 bg-[#0e86ff] hover:bg-[#1e93ff] text-white font-bold text-[11px] sm:text-xs px-3 py-1.5 min-h-[34px] rounded-md transition cursor-pointer"
          >
            <Check size={14} />
            <span>Done</span>
          </button>
        </div>
      </div>

      {/* Main Actor & Transform Palette Dock */}
      <div className="pointer-events-auto bg-[#15181e]/95 border border-[#2a313d] rounded-xl p-1.5 sm:p-2 text-slate-100 shadow-2xl flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-4xl w-full sm:w-auto">
        {/* Actor Class Selector */}
        <div className="flex items-center gap-1 overflow-x-auto max-w-full p-1 rounded-lg bg-[#0d1016] border border-[#232934] no-scrollbar">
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
                className={`flex items-center gap-1.5 h-9 px-3 rounded-md text-xs font-semibold transition cursor-pointer shrink-0 whitespace-nowrap border ${
                  isSelected
                    ? 'bg-[#0e86ff] text-white border-[#4da6ff]'
                    : 'bg-[#181c24] text-slate-300 hover:text-white hover:bg-[#202631] border-[#2a313d]'
                }`}
                title={item.desc}
              >
                <span className="text-sm">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Gem Subtype Selector */}
        {activeItemType === 'gem' && !isRemoveMode && (
          <div className="flex items-center gap-1 bg-[#0d1016] p-1 rounded-lg border border-[#2a313d] overflow-x-auto">
            {(['topaz', 'quartz', 'ruby', 'sapphire', 'amethyst'] as const).map((gem) => (
              <button
                key={gem}
                onClick={() => {
                  soundManager.playClick();
                  onSelectGemType(gem);
                }}
                className={`w-8 h-8 rounded-md flex items-center justify-center text-xs font-bold transition cursor-pointer shrink-0 ${
                  GEM_COLORS[gem]
                } ${activeGemType === gem ? 'ring-2 ring-white scale-105' : 'opacity-70 hover:opacity-100'}`}
                title={`${gem} ore`}
              >
                💎
              </button>
            ))}
          </div>
        )}

        <div className="h-6 w-px bg-[#2a313d] mx-0.5 hidden sm:block" />

        {/* Transform & Snap Tools */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            onClick={() => {
              soundManager.playClick();
              onRotate();
            }}
            className="flex items-center gap-1.5 h-9 px-2.5 bg-[#1c2028] hover:bg-[#252b36] border border-[#2a313d] rounded-md text-xs font-ue-mono font-semibold text-[#38a3ff] transition cursor-pointer shrink-0"
            title="Rotate object by 45° (Press R)"
          >
            <RotateCw size={13} />
            <span>{currentRotationDeg}°</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onToggleSnap();
            }}
            className={`flex items-center gap-1.5 h-9 px-2.5 rounded-md text-xs font-ue-mono font-semibold border transition cursor-pointer shrink-0 ${
              isSnapEnabled
                ? 'bg-[#0e86ff]/20 border-[#0e86ff]/60 text-[#60b5ff]'
                : 'bg-[#1c2028] border-[#2a313d] text-slate-400 hover:text-slate-200'
            }`}
            title="Toggle Seabed Grid Snapping (Press G)"
          >
            <Grid size={13} />
            <span>{isSnapEnabled ? 'SNAP 4m' : 'FREE'}</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onToggleRemoveMode();
            }}
            className={`flex items-center gap-1.5 h-9 px-3 rounded-md text-xs font-semibold border transition cursor-pointer shrink-0 ${
              isRemoveMode
                ? 'bg-rose-600 border-rose-400 text-white'
                : 'bg-[#1c2028] hover:bg-[#252b36] border-[#2a313d] text-rose-300'
            }`}
            title="Bulldoze / Pick up placed objects"
          >
            <Trash2 size={13} />
            <span>{isRemoveMode ? 'Deleting' : 'Remove'}</span>
          </button>

          {onOpenSaveManager && (
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenSaveManager();
              }}
              className="flex items-center gap-1.5 h-9 px-3 bg-[#1c2028] hover:bg-[#252b36] border border-[#2a313d] rounded-md text-slate-200 hover:text-white text-xs font-semibold transition cursor-pointer shrink-0"
              title="Save, load states, or download JSON backup"
            >
              <span>💾</span>
              <span>Save/Load</span>
            </button>
          )}
        </div>
      </div>

      {/* Reset Level Modal */}
      {showResetModal && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-[#14171e] border border-[#2e3646] rounded-xl p-5 text-slate-100 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#2a313d] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-[#0e86ff]/15 text-[#0e86ff] flex items-center justify-center border border-[#0e86ff]/40 text-base">
                  ↺
                </div>
                <div>
                  <h3 className="font-ue-display font-bold text-sm uppercase tracking-wide text-slate-100">
                    Reset Level Actors
                  </h3>
                  <p className="text-[11px] text-slate-400">Choose how to reset your underwater cove</p>
                </div>
              </div>
              <button
                onClick={() => setShowResetModal(false)}
                className="w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-[#1c2028] flex items-center justify-center transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  soundManager.playBubble();
                  setShowResetModal(false);
                  onClearAll();
                }}
                className="flex items-start gap-3 p-3 rounded-lg bg-[#0d1016] hover:bg-rose-950/35 border border-[#2a313d] hover:border-rose-500/60 transition text-left cursor-pointer"
              >
                <div className="w-9 h-9 rounded-md bg-rose-500/15 text-rose-300 flex items-center justify-center border border-rose-500/30 shrink-0 text-base">
                  🧹
                </div>
                <div>
                  <div className="text-xs font-bold text-rose-300 flex items-center gap-2">
                    <span>Start Over (Blank Canvas)</span>
                    <span className="text-[9px] bg-rose-950/80 text-rose-300 px-1.5 py-0.5 rounded border border-rose-800/50 font-ue-mono">
                      0 ACTORS
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Clear all placed scenery, villas, and reefs so you can build fresh from scratch.
                  </p>
                </div>
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  setShowResetModal(false);
                  onResetDefaultLayout();
                }}
                className="flex items-start gap-3 p-3 rounded-lg bg-[#0d1016] hover:bg-[#0e86ff]/15 border border-[#2a313d] hover:border-[#0e86ff]/60 transition text-left cursor-pointer"
              >
                <div className="w-9 h-9 rounded-md bg-[#0e86ff]/15 text-[#60b5ff] flex items-center justify-center border border-[#0e86ff]/30 shrink-0 text-base">
                  🏝️
                </div>
                <div>
                  <div className="text-xs font-bold text-[#60b5ff] flex items-center gap-2">
                    <span>Reset to Starter Cove</span>
                    <span className="text-[9px] bg-[#1c2028] text-slate-300 px-1.5 py-0.5 rounded border border-[#2a313d] font-ue-mono">
                      DEFAULT
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Restore the starter cove with 2 shell villas, starter kelp, and reefs.
                  </p>
                </div>
              </button>

              <button
                onClick={() => {
                  setShowResetModal(false);
                  setShowRecommendedModal(true);
                }}
                className="flex items-start gap-3 p-3 rounded-lg bg-[#0d1016] hover:bg-amber-500/15 border border-[#2a313d] hover:border-amber-400/60 transition text-left cursor-pointer"
              >
                <div className="w-9 h-9 rounded-md bg-amber-500/15 text-amber-300 flex items-center justify-center border border-amber-500/30 shrink-0 text-base">
                  ✨
                </div>
                <div>
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-2">
                    <span>Apply Recommended Placement</span>
                    <span className="text-[9px] bg-amber-950/70 text-amber-300 px-1.5 py-0.5 rounded border border-amber-700/40 font-ue-mono">
                      CURATED
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Snap villas onto floating platforms, kelp borders, coral gardens, and gem nodes.
                  </p>
                </div>
              </button>

              {onOpenSaveManager && (
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setShowResetModal(false);
                    onOpenSaveManager();
                  }}
                  className="flex items-start gap-3 p-3 rounded-lg bg-[#0d1016] hover:bg-[#1c2028] border border-[#2a313d] hover:border-slate-500 transition text-left cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-md bg-[#1c2028] text-slate-200 flex items-center justify-center border border-[#2a313d] shrink-0 text-base">
                    💾
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
                      <span>Save / Load States & Backups</span>
                      <span className="text-[9px] bg-[#1c2028] text-slate-400 px-1.5 py-0.5 rounded border border-[#2a313d] font-ue-mono">
                        SLOTS
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Save your current cove layout before clearing, load previous slots, or import .json files.
                    </p>
                  </div>
                </button>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-[#2a313d]">
              <button
                onClick={() => setShowResetModal(false)}
                className="px-4 py-1.5 rounded-md bg-[#1c2028] hover:bg-[#252b36] border border-[#2a313d] text-slate-300 text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recommended Placement Presets Modal */}
      {showRecommendedModal && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-[#14171e] border border-[#2e3646] rounded-xl p-5 text-slate-100 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#2a313d] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-amber-500/15 text-amber-300 flex items-center justify-center border border-amber-400/40 text-base">
                  ✨
                </div>
                <div>
                  <h3 className="font-ue-display font-bold text-sm uppercase tracking-wide text-slate-100">
                    Recommended Level Layouts
                  </h3>
                  <p className="text-[11px] text-slate-400">Apply a curated seabed & platform layout preset</p>
                </div>
              </div>
              <button
                onClick={() => setShowRecommendedModal(false)}
                className="w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-[#1c2028] flex items-center justify-center transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {RECOMMENDED_PRESETS_META.map((preset) => (
                <div
                  key={preset.id}
                  className="p-3 rounded-lg bg-[#0d1016] border border-[#2a313d] hover:border-amber-400/50 transition flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-md bg-[#181c24] border border-[#2a313d] flex items-center justify-center text-xl shrink-0">
                      {preset.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-white">{preset.name}</span>
                        <span className="text-[9px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30 px-1.5 py-0.5 rounded">
                          {preset.badge}
                        </span>
                        <span className="text-[9px] font-ue-mono text-slate-400">
                          {preset.itemCount} actors
                        </span>
                      </div>
                      <p className="text-[10px] text-[#38a3ff] font-medium mt-0.5">{preset.tagline}</p>
                      <p className="text-[11px] text-slate-400 mt-1 leading-snug">{preset.description}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      soundManager.playFanfare();
                      setShowRecommendedModal(false);
                      onApplyRecommendedPlacement?.(preset.id);
                    }}
                    className="shrink-0 px-3 py-2 rounded-md bg-[#0e86ff] hover:bg-[#1e93ff] text-white font-bold text-xs transition cursor-pointer whitespace-nowrap"
                  >
                    Apply
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-[#2a313d] text-[11px] text-slate-400">
              <span>You can edit, rotate, or add objects after applying.</span>
              <button
                onClick={() => setShowRecommendedModal(false)}
                className="px-3.5 py-1.5 rounded-md bg-[#1c2028] hover:bg-[#252b36] border border-[#2a313d] text-slate-300 text-xs font-semibold transition cursor-pointer"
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
