import React, { useState, useEffect } from 'react';
import { DailyQuest } from '../services/questManager';
import { soundManager } from '../audio/soundManager';
import {
  CheckCircle2,
  Clock,
  Sparkles,
  Trophy,
  X,
  Gift,
  RotateCw,
  Coins,
  ChevronRight,
  Flame,
} from 'lucide-react';

interface DailyQuestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  quests: DailyQuest[];
  onClaimQuest: (questId: string) => void;
  onClaimBonus: () => void;
  bonusClaimed: boolean;
  onRefreshQuests: () => void;
  playerCoins: number;
}

export const DailyQuestsModal: React.FC<DailyQuestsModalProps> = ({
  isOpen,
  onClose,
  quests,
  onClaimQuest,
  onClaimBonus,
  bonusClaimed,
  onRefreshQuests,
  playerCoins,
}) => {
  // Live countdown to midnight
  const [timeLeft, setTimeLeft] = useState<string>('');

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);
      const diff = midnight.getTime() - now.getTime();

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setTimeLeft(
        `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(
          seconds
        ).padStart(2, '0')}s`
      );
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!isOpen) return null;

  const completedCount = quests.filter((q) => q.completed).length;
  const allCompleted = quests.length > 0 && completedCount === quests.length;
  const claimableCount = quests.filter((q) => q.completed && !q.claimed).length;

  const categoryColors: Record<DailyQuest['category'], { badge: string; border: string }> = {
    forage: { badge: 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40', border: 'border-emerald-500/30' },
    care: { badge: 'bg-pink-950/80 text-pink-300 border-pink-500/40', border: 'border-pink-500/30' },
    adventure: { badge: 'bg-amber-950/80 text-amber-300 border-amber-500/40', border: 'border-amber-500/30' },
    craft: { badge: 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40', border: 'border-cyan-500/30' },
    social: { badge: 'bg-purple-950/80 text-purple-300 border-purple-500/40', border: 'border-purple-500/30' },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200 select-none">
      <div className="relative w-full max-w-2xl bg-slate-900 border-2 border-sky-500/50 rounded-3xl p-5 sm:p-6 text-white shadow-2xl shadow-sky-950/80 flex flex-col gap-4 max-h-[92vh] overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-600 to-indigo-500 flex items-center justify-center text-xl shadow-md shadow-sky-900/50">
              🎯
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-wide">
                  Daily Pod Quests
                </h2>
                {claimableCount > 0 && (
                  <span className="bg-emerald-500 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-full animate-pulse shadow-xs">
                    {claimableCount} READY TO CLAIM
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mt-0.5">
                <Clock size={13} className="text-sky-400" />
                <span>Resets in: <strong className="text-sky-300 font-mono">{timeLeft}</strong></span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-950/80 border border-amber-500/40 rounded-xl px-3 py-1 flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <Coins size={14} className="text-amber-400" />
              <span>{playerCoins}</span>
            </div>
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition cursor-pointer"
              title="Close (Esc / B)"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Completionist Grand Bonus Card */}
        <div className="bg-gradient-to-r from-slate-950/90 via-slate-900/90 to-indigo-950/70 border border-indigo-500/40 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-inner">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="w-12 h-12 rounded-2xl bg-indigo-900/60 border border-indigo-400/40 flex items-center justify-center text-2xl shrink-0 shadow-lg shadow-indigo-950">
              🎁
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                  Daily Completionist Chest
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  ({completedCount}/{quests.length} done)
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Complete all objectives to earn <strong className="text-amber-300">+100 Coins</strong> & <strong className="text-amber-300">1 Golden Sea Flute</strong>!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            {bonusClaimed ? (
              <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-500/40 px-3.5 py-2 rounded-xl">
                <CheckCircle2 size={15} />
                <span>Bonus Claimed!</span>
              </span>
            ) : allCompleted ? (
              <button
                onClick={() => {
                  soundManager.playLevelUpFanfare();
                  onClaimBonus();
                }}
                className="flex items-center gap-2 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-xs px-4 py-2.5 rounded-xl shadow-lg shadow-amber-950 animate-bounce cursor-pointer transition transform active:scale-95"
              >
                <Sparkles size={16} />
                <span>CLAIM GRAND CHEST!</span>
              </button>
            ) : (
              <div className="w-32 bg-slate-950 rounded-full h-3 border border-slate-700/80 overflow-hidden relative">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-300"
                  style={{ width: `${quests.length > 0 ? (completedCount / quests.length) * 100 : 0}%` }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Quests List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[50vh] custom-scrollbar">
          {quests.map((quest) => {
            const isDone = quest.completed;
            const isClaimed = quest.claimed;
            const progressPct = Math.min(100, Math.round((quest.currentCount / quest.targetCount) * 100));
            const colors = categoryColors[quest.category] || categoryColors.forage;

            return (
              <div
                key={quest.id}
                className={`group relative bg-slate-950/70 border rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition duration-150 ${
                  isClaimed
                    ? 'border-slate-800 opacity-60'
                    : isDone
                    ? 'border-emerald-500/70 bg-emerald-950/20 shadow-md shadow-emerald-950/40'
                    : 'border-slate-800 hover:border-slate-700 hover:bg-slate-950/90'
                }`}
              >
                {/* Left side: Icon & Title */}
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 border ${
                      isDone
                        ? 'bg-emerald-900/50 border-emerald-500/60 shadow-sm'
                        : 'bg-slate-800/80 border-slate-700'
                    }`}
                  >
                    {isDone ? '✨' : quest.icon}
                  </div>

                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-extrabold text-slate-100 truncate">
                        {quest.title}
                      </h4>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${colors.badge}`}
                      >
                        {quest.category}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 leading-snug line-clamp-1">
                      {quest.description}
                    </p>

                    {/* Progress Bar & Numerical Counter */}
                    <div className="flex items-center gap-2 pt-1 max-w-xs">
                      <div className="flex-1 bg-slate-900 rounded-full h-2 border border-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isDone ? 'bg-emerald-400' : 'bg-sky-500'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-slate-300 font-bold shrink-0">
                        {quest.currentCount} / {quest.targetCount}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right side: Reward & Action Button */}
                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800">
                  <div className="flex items-center gap-1.5 bg-amber-950/60 border border-amber-500/40 px-3 py-1.5 rounded-xl text-xs font-black text-amber-300 shadow-inner">
                    <Coins size={14} className="text-amber-400" />
                    <span>+{quest.coinReward} Coins</span>
                  </div>

                  {isClaimed ? (
                    <span className="flex items-center gap-1 text-xs font-bold text-slate-400 bg-slate-800/80 px-3 py-1.5 rounded-xl">
                      <CheckCircle2 size={14} className="text-emerald-400" />
                      <span>Claimed</span>
                    </span>
                  ) : isDone ? (
                    <button
                      onClick={() => {
                        soundManager.playPokemonVictoryFanfare();
                        onClaimQuest(quest.id);
                      }}
                      className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs px-3.5 py-1.5 rounded-xl shadow-lg shadow-emerald-950 animate-pulse transition transform active:scale-95 cursor-pointer"
                    >
                      <Sparkles size={14} />
                      <span>CLAIM!</span>
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-slate-400 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-xl">
                      In Progress
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer info & manual test refresh button */}
        <div className="border-t border-slate-800 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span>💡 Progress updates automatically as you forage, pet Oreo, and explore!</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                soundManager.playBubble();
                onRefreshQuests();
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer border border-slate-700"
              title="Reroll new daily quests immediately"
            >
              <RotateCw size={13} />
              <span>Reroll Quests</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-1.5 rounded-xl shadow-md transition cursor-pointer"
            >
              Back to Sea
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
