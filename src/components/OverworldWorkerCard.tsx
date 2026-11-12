import React, { useState } from 'react';
import { CaughtCreature, Inventory } from '../types/game';
import { TYCOON_PROFESSIONS, formatPayoutBasket } from '../services/tycoonManager';
import { Sparkles, Heart, Zap, Award, CheckCircle2 } from 'lucide-react';

interface OverworldWorkerCardProps {
  creature: CaughtCreature | null;
  onClose: () => void;
  onPet: (creatureId: string) => void;
  onFeed: (creatureId: string, feedType: 'fish' | 'kelp') => void;
  onPromote: (creatureId: string) => void;
  onCollectBasket: (creatureId: string) => void;
  inventory: Inventory;
  screenPos?: { x: number; y: number } | null;
}

export const OverworldWorkerCard: React.FC<OverworldWorkerCardProps> = ({
  creature,
  onClose,
  onPet,
  onFeed,
  onPromote,
  onCollectBasket,
  inventory,
  screenPos,
}) => {
  const [pettingEffect, setPettingEffect] = useState(false);
  const [feedEffect, setFeedEffect] = useState(false);

  if (!creature) return null;

  const career = creature.career || { profession: 'unemployed', level: 1 };
  const profDef = TYCOON_PROFESSIONS[career.profession] || TYCOON_PROFESSIONS.unemployed;
  const level = Math.min(5, Math.max(1, career.level || 1));
  const rankMeta = profDef.ranks[level] || profDef.ranks[1];

  const stamina = career.stamina ?? 85;
  const morale = career.morale ?? 90;
  const isBoostActive = (career.workBoostTimer ?? 0) > Date.now();
  const boostSecondsLeft = isBoostActive ? Math.ceil(((career.workBoostTimer ?? 0) - Date.now()) / 1000) : 0;

  const basket = career.accumulatedPayout || {};
  const hasBasket = Object.values(basket).some((v) => (v || 0) > 0);
  const basketSummary = formatPayoutBasket(basket);

  const upgradeCost = rankMeta?.upgradeCostCoins || 50;
  const canAffordUpgrade = inventory.playerCoins >= upgradeCost && level < 5;

  const handlePetClick = () => {
    setPettingEffect(true);
    onPet(creature.id);
    setTimeout(() => setPettingEffect(false), 900);
  };

  const handleFeedClick = (feedType: 'fish' | 'kelp') => {
    setFeedEffect(true);
    onFeed(creature.id, feedType);
    setTimeout(() => setFeedEffect(false), 900);
  };

  // Compute position (default to bottom-center if no screenPos)
  const stylePos = screenPos
    ? {
        left: `${Math.max(16, Math.min(window.innerWidth - 340, screenPos.x - 160))}px`,
        top: `${Math.max(16, Math.min(window.innerHeight - 380, screenPos.y - 120))}px`,
      }
    : {
        left: '50%',
        bottom: '80px',
        transform: 'translateX(-50%)',
      };

  return (
    <div
      style={stylePos}
      className="pointer-events-auto fixed z-40 w-80 bg-slate-950/95 border border-sky-400/60 rounded-2xl p-3.5 shadow-2xl backdrop-blur-xl text-white animate-in zoom-in-95 duration-150 select-none"
    >
      {/* Top Header */}
      <div className="flex items-start justify-between border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2.5">
          <div className="relative w-10 h-10 rounded-xl bg-slate-900 border border-sky-500/40 flex items-center justify-center text-xl shadow-inner">
            <span>{profDef.icon}</span>
            {isBoostActive && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-400 rounded-full flex items-center justify-center text-[10px] text-slate-950 animate-bounce font-bold">
                ⚡
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm text-sky-200">{creature.name}</span>
              <span className="text-[10px] px-1.5 py-0.2 bg-sky-950 text-sky-300 border border-sky-600/40 rounded font-semibold capitalize">
                {creature.type}
              </span>
            </div>
            <p className="text-[11px] font-medium text-amber-300 flex items-center gap-1 mt-0.5">
              <span>Lvl {level}</span>
              <span>•</span>
              <span className="font-semibold text-slate-200">{rankMeta?.title || profDef.displayName}</span>
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 text-xs transition"
        >
          ✕
        </button>
      </div>

      {/* Workplace & Active Perks */}
      <div className="mt-2.5 bg-slate-900/80 border border-slate-800 rounded-xl p-2 text-[10px] space-y-1">
        <div className="flex justify-between items-center text-slate-300">
          <span className="text-slate-400">Workstation:</span>
          <span className="font-semibold text-sky-300 truncate max-w-[170px]">{profDef.stationName}</span>
        </div>
        <div className="flex justify-between items-center text-slate-300">
          <span className="text-slate-400">Yield:</span>
          <span className="font-mono text-emerald-300">{rankMeta?.baseYieldDescription}</span>
        </div>
        {isBoostActive && (
          <div className="flex items-center justify-between text-amber-300 font-bold bg-amber-950/40 px-2 py-0.5 rounded border border-amber-600/30">
            <span className="flex items-center gap-1">
              <Zap size={11} className="text-amber-400 animate-pulse" /> Well-Fed Rush (2x Speed)
            </span>
            <span className="font-mono">{boostSecondsLeft}s</span>
          </div>
        )}
      </div>

      {/* Vitals: Stamina & Morale Bars */}
      <div className="mt-2.5 grid grid-cols-2 gap-2 text-[10px]">
        {/* Stamina */}
        <div className="bg-slate-900/60 p-1.5 rounded-lg border border-slate-800/80">
          <div className="flex justify-between text-slate-400 mb-1">
            <span>⚡ Stamina</span>
            <span className="font-mono text-cyan-300 font-bold">{stamina}%</span>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                stamina > 50 ? 'bg-cyan-400' : stamina > 20 ? 'bg-amber-400' : 'bg-rose-500 animate-pulse'
              }`}
              style={{ width: `${stamina}%` }}
            />
          </div>
        </div>

        {/* Morale */}
        <div className="bg-slate-900/60 p-1.5 rounded-lg border border-slate-800/80">
          <div className="flex justify-between text-slate-400 mb-1">
            <span>💖 Morale</span>
            <span className="font-mono text-pink-300 font-bold">{morale}%</span>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full bg-pink-400 transition-all duration-300"
              style={{ width: `${morale}%` }}
            />
          </div>
        </div>
      </div>

      {/* Accumulated Work Basket */}
      {hasBasket && (
        <div className="mt-2 bg-emerald-950/40 border border-emerald-500/40 rounded-xl p-2 flex items-center justify-between">
          <div className="min-w-0 pr-1">
            <span className="text-[10px] text-emerald-300 font-bold block">🧺 Work Basket Ready:</span>
            <p className="text-[10px] font-mono text-slate-200 truncate">{basketSummary}</p>
          </div>
          <button
            onClick={() => onCollectBasket(creature.id)}
            className="shrink-0 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold rounded-lg shadow transition active:scale-95 flex items-center gap-1"
          >
            <CheckCircle2 size={11} /> Collect
          </button>
        </div>
      )}

      {/* Interaction Buttons: Pet & Feed */}
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {/* Pet Worker */}
        <button
          onClick={handlePetClick}
          className={`py-1.5 px-1 rounded-xl text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 border transition cursor-pointer active:scale-95 ${
            pettingEffect
              ? 'bg-pink-600 border-pink-400 text-white scale-105'
              : 'bg-slate-900 hover:bg-pink-950/60 border-pink-500/40 text-pink-200 hover:border-pink-400'
          }`}
          title="Pet to boost morale (+25) and earn work EXP (+20)!"
        >
          <Heart size={13} className={pettingEffect ? 'animate-ping text-white' : 'text-pink-400'} />
          <span>{pettingEffect ? 'Purr! 💕' : 'Pet Worker'}</span>
        </button>

        {/* Feed Fish Treat */}
        <button
          onClick={() => handleFeedClick('fish')}
          disabled={inventory.fishTreats <= 0}
          className={`py-1.5 px-1 rounded-xl text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 border transition cursor-pointer active:scale-95 ${
            feedEffect
              ? 'bg-sky-600 border-sky-400 text-white'
              : inventory.fishTreats > 0
              ? 'bg-slate-900 hover:bg-sky-950/60 border-sky-500/40 text-sky-200 hover:border-sky-400'
              : 'bg-slate-900/40 border-slate-800 text-slate-500 cursor-not-allowed opacity-60'
          }`}
          title="Feed Fish to fully restore Stamina & give 45s 2x Work Rush!"
        >
          <span className="text-xs">🐟</span>
          <span className="leading-tight">Feed Fish ({inventory.fishTreats})</span>
        </button>

        {/* Feed Kelp Snack */}
        <button
          onClick={() => handleFeedClick('kelp')}
          disabled={inventory.kelpSnacks <= 0}
          className={`py-1.5 px-1 rounded-xl text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 border transition cursor-pointer active:scale-95 ${
            inventory.kelpSnacks > 0
              ? 'bg-slate-900 hover:bg-emerald-950/60 border-emerald-500/40 text-emerald-200 hover:border-emerald-400'
              : 'bg-slate-900/40 border-slate-800 text-slate-500 cursor-not-allowed opacity-60'
          }`}
          title="Feed Kelp to restore stamina (+50) and morale (+15)!"
        >
          <span className="text-xs">🌿</span>
          <span className="leading-tight">Feed Kelp ({inventory.kelpSnacks})</span>
        </button>
      </div>

      {/* Tycoon Level Up / Promote Bar */}
      {level < 5 && (
        <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between">
          <div className="text-[10px] text-slate-400">
            Next: <span className="text-slate-200 font-semibold">{profDef.ranks[level + 1]?.title}</span>
          </div>
          <button
            onClick={() => onPromote(creature.id)}
            disabled={!canAffordUpgrade}
            className={`px-3 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition ${
              canAffordUpgrade
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md cursor-pointer active:scale-95'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
            }`}
          >
            <Award size={12} />
            <span>Promote (Lvl {level + 1})</span>
            <span className="font-mono">({upgradeCost}🪙)</span>
          </button>
        </div>
      )}
    </div>
  );
};
