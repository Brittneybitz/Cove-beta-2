import React from 'react';
import { CaughtCreature, CreatureType, RarityTier, Inventory } from '../types/game';
import { Trophy, Check, X, Sparkles, Heart, Pill, Sparkle, Utensils } from 'lucide-react';

interface RosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  roster: CaughtCreature[];
  activeCompanion: string;
  onSelectCompanion: (type: CreatureType) => void;
  inventory?: Inventory;
  onFeedStatItem?: (whaleId: string, itemType: 'powerKelp' | 'ironShell' | 'swiftFin' | 'cake') => void;
  onToggleMilitary?: (whaleId: string) => void;
  onGiveMedicine?: (whaleId: string) => void;
  onCleanWhale?: (whaleId: string) => void;
  onFeedWhale?: (whaleId: string) => void;
}

export const RosterModal: React.FC<RosterModalProps> = ({
  isOpen,
  onClose,
  roster,
  activeCompanion,
  onSelectCompanion,
  inventory,
  onFeedStatItem,
  onToggleMilitary,
  onGiveMedicine,
  onCleanWhale,
  onFeedWhale,
}) => {
  const [filter, setFilter] = React.useState<'all' | 'military' | 'workers'>('all');

  if (!isOpen) return null;

  const getRarityBadge = (r?: RarityTier) => {
    switch (r) {
      case 'mythic':
        return 'bg-gradient-to-r from-red-500 via-amber-500 to-purple-500 text-white font-extrabold';
      case 'legendary':
        return 'bg-gradient-to-r from-amber-500 to-yellow-300 text-slate-950 font-bold';
      case 'rare':
        return 'bg-purple-900 text-purple-300 border border-purple-700';
      case 'uncommon':
        return 'bg-emerald-900 text-emerald-300 border border-emerald-700';
      default:
        return 'bg-slate-800 text-slate-300 border border-slate-700';
    }
  };

  const getInjuryBadge = (injury?: 'healthy' | 'injured' | 'dying') => {
    switch (injury) {
      case 'dying':
        return 'bg-rose-950 text-rose-300 border-rose-500/60 animate-pulse';
      case 'injured':
        return 'bg-amber-950 text-amber-300 border-amber-500/60';
      default:
        return 'bg-emerald-950 text-emerald-300 border-emerald-500/40';
    }
  };

  const filteredRoster = roster.filter((w) => {
    if (filter === 'military') return !!w.status.isMilitaryEnlisted;
    if (filter === 'workers') return !w.status.isMilitaryEnlisted;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-sky-500/40 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 text-white shadow-2xl max-h-[94dvh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700/80 pb-2.5 mb-2.5 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center border border-purple-500/40 text-lg sm:text-xl shrink-0">
              🐋
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-bold text-sky-300 truncate">Pod Sanctuary, Stats & Military Vitals</h2>
              <p className="text-[10px] sm:text-xs text-slate-400 truncate">
                {roster.length} pod {roster.length === 1 ? 'creature' : 'creatures'} • Feed stat items & inspect readiness
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable, Tactile Filter Tabs Bar */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2.5 mb-3 scrollbar-thin scrollbar-thumb-sky-500/40 shrink-0">
          {[
            { id: 'all' as const, label: `✨ All Creatures (${roster.length})` },
            { id: 'military' as const, label: `🛡️ Navy Defenders (${roster.filter((w) => w.status.isMilitaryEnlisted).length})` },
            { id: 'workers' as const, label: `💼 Workers & Free Swim (${roster.filter((w) => !w.status.isMilitaryEnlisted).length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`h-11 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shrink-0 transition-all cursor-pointer whitespace-nowrap border shadow-sm ${
                filter === tab.id
                  ? 'bg-sky-600 text-white border-sky-300 shadow-md ring-2 ring-sky-400/50 scale-[1.02]'
                  : 'bg-slate-950/80 text-slate-300 hover:text-white hover:bg-slate-800/90 border-slate-700/80'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content list */}
        <div className="overflow-y-auto space-y-3 pr-1 flex-1">
          {/* Starter: Oreo */}
          {filter !== 'military' && (
            <div
              className={`border rounded-2xl p-4 flex flex-col gap-3 transition-all ${
                activeCompanion === 'orca'
                  ? 'bg-sky-950/70 border-sky-400 ring-1 ring-sky-400'
                  : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-sky-900/60 border border-sky-500/40 flex items-center justify-center text-3xl">
                    🐋
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-base text-sky-200">Oreo</h4>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-900/80 text-sky-300 font-mono border border-sky-700">
                        Starter Guardian
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 font-mono">
                        Moderate
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 font-mono font-bold">
                        LVL 12
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      Species: Orca Whale • Honor: 100/100 • Bond: 8 pts
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {activeCompanion === 'orca' ? (
                    <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-500/40">
                      <Check size={14} /> Active Companion
                    </span>
                  ) : (
                    <button
                      onClick={() => onSelectCompanion('orca')}
                      className="text-xs font-bold bg-sky-700 hover:bg-sky-600 px-3.5 py-1.5 rounded-xl text-white transition-colors cursor-pointer"
                    >
                      Swim As
                    </button>
                  )}
                </div>
              </div>

              {/* Vitals & Stat Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">HP</span>
                  <span className="font-bold text-emerald-300">100 / 100</span>
                </div>
                <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">⚔️ Power</span>
                  <span className="font-bold text-rose-300">22</span>
                </div>
                <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">🛡️ Defense</span>
                  <span className="font-bold text-sky-300">18</span>
                </div>
                <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">⚡ Speed</span>
                  <span className="font-bold text-amber-300">14</span>
                </div>
              </div>
            </div>
          )}

          {filteredRoster.length === 0 ? (
            <div className="text-center py-8 px-4 border border-dashed border-slate-800 rounded-2xl bg-slate-950/30">
              <Sparkles size={28} className="mx-auto text-slate-600 mb-2" />
              <p className="text-sm text-slate-400 font-medium">No creatures match this filter.</p>
            </div>
          ) : (
            filteredRoster.map((c) => {
              const iconMap: Record<CreatureType, string> = {
                orca: '🐋',
                humpback: '🐋',
                beluga: '🐳',
                blueWhale: '🌊',
                narwhal: '🦄',
                shark: '🦈',
                dolphin: '🐬',
                hammerhead: '🦈',
                manta: '🌊',
                turtle: '🐢',
              };
              const isCurrent = activeCompanion === c.type;
              const injury = c.status.injuryState || 'healthy';

              return (
                <div
                  key={c.id}
                  className={`border rounded-2xl p-4 flex flex-col gap-3 transition-all ${
                    isCurrent
                      ? 'bg-sky-950/70 border-sky-400 ring-1 ring-sky-400'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-3xl">
                        {iconMap[c.type] || '🐟'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-base text-slate-100">{c.nickname}</h4>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-semibold ${getRarityBadge(c.rarity)}`}>
                            {c.rarity || 'common'}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 capitalize border border-slate-700">
                            {c.personality}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 font-mono font-bold">
                            LVL {c.level}
                          </span>
                          {c.status.isMilitaryEnlisted && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold flex items-center gap-1">
                              🛡️ Navy Defender
                            </span>
                          )}
                          {c.status.isAlcoholic && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-500/40 font-bold">
                              🍷 Alcoholic / Depressed
                            </span>
                          )}
                          {c.status.daysOnStreet && c.status.daysOnStreet > 0 ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-950 text-rose-200 border border-rose-500/50 animate-pulse font-bold">
                              ⚠️ Street Day {c.status.daysOnStreet}/10
                            </span>
                          ) : null}
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          {c.speciesName || c.name} • Profession: <strong className="text-slate-300 capitalize">{c.career?.profession || 'free swim'}</strong> • Bond: <strong>{c.social?.bondPoints || 0} pts</strong>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {onToggleMilitary && (
                        <button
                          onClick={() => onToggleMilitary(c.id)}
                          className={`text-xs font-bold px-3 py-1.5 rounded-xl transition cursor-pointer border ${
                            c.status.isMilitaryEnlisted
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                          }`}
                        >
                          {c.status.isMilitaryEnlisted ? '🛡️ In Navy' : 'Enlist in Navy'}
                        </button>
                      )}
                      {isCurrent ? (
                        <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-950/60 px-3 py-1.5 rounded-xl border border-emerald-500/40">
                          <Check size={14} /> Active
                        </span>
                      ) : (
                        <button
                          onClick={() => onSelectCompanion(c.type)}
                          className="text-xs font-bold bg-indigo-700 hover:bg-indigo-600 px-3.5 py-1.5 rounded-xl text-white transition-colors cursor-pointer"
                        >
                          Swim As
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Infirmary Warning Banner */}
                  {c.status.inInfirmary && (
                    <div className="bg-rose-950/80 border border-rose-500 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-md animate-pulse text-xs text-rose-200">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">🏥</span>
                        <div>
                          <strong className="text-white block font-bold">ADMITTED TO INFIRMARY</strong>
                          <span className="text-[11px] text-rose-300">
                            Illness reached 5 days untreated! You have <strong className="text-amber-300 font-mono">{c.status.infirmaryDaysLeft ?? 10} days</strong> to heal with medicine, or they will sleep with the fishes!
                          </span>
                        </div>
                      </div>
                      {onGiveMedicine && (
                        <button
                          onClick={() => onGiveMedicine(c.id)}
                          disabled={(inventory?.medicine || 0) <= 0}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs shrink-0 cursor-pointer shadow"
                        >
                          💊 Heal ({inventory?.medicine || 0})
                        </button>
                      )}
                    </div>
                  )}

                  {/* Vitals strip (Health, Mood, Hunger, Cleanliness, Sickness State) */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs bg-slate-900/70 p-2.5 rounded-xl border border-slate-800">
                    {/* Sickness State */}
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold border flex items-center gap-1 bg-slate-950 border-slate-700">
                      {c.status.sickness === 'terminal' ? (
                        <span className="text-rose-400 font-black animate-pulse">🚨 Terminal ({c.status.sicknessDaysLeft ?? 10}d left)</span>
                      ) : c.status.sickness === 'very_sick' ? (
                        <span className="text-rose-300">🤢 Very Sick</span>
                      ) : c.status.sickness === 'sick' ? (
                        <span className="text-orange-300">🤒 Sick</span>
                      ) : c.status.sickness === 'little_cold' ? (
                        <span className="text-amber-300">🤧 Got a Little Cold</span>
                      ) : (
                        <span className="text-emerald-300">💖 Healthy</span>
                      )}
                    </span>

                    {/* Cleanliness State */}
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold border flex items-center gap-1 bg-slate-950 border-slate-700">
                      {c.status.cleanliness === 'neglected' ? (
                        <span className="text-rose-400">🪰 Neglected (Sickness Risk!)</span>
                      ) : c.status.cleanliness === 'dirty' ? (
                        <span className="text-amber-300">🫧 Dirty</span>
                      ) : c.status.cleanliness === 'normal' ? (
                        <span className="text-slate-300">🌊 Normal</span>
                      ) : (
                        <span className="text-teal-300">✨ Clean</span>
                      )}
                    </span>

                    {/* Hunger State */}
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold border flex items-center gap-1 bg-slate-950 border-slate-700">
                      {c.status.hunger === 'famished' ? (
                        <span className="text-rose-400 font-black animate-pulse">🚨 Famished ({c.status.famishedDaysLeft ?? 10}d left)</span>
                      ) : c.status.hunger === 'starving' ? (
                        <span className="text-amber-400">⚠️ Starving</span>
                      ) : c.status.hunger === 'little_hungry' ? (
                        <span className="text-sky-300">🐟 Little Hungry</span>
                      ) : (
                        <span className="text-emerald-300">🍖 Well-Fed</span>
                      )}
                    </span>

                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold border border-slate-700 bg-slate-950 text-slate-300">
                      Mood: <strong className="text-amber-300 font-mono">{c.status.mood}%</strong>
                    </span>

                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-slate-700 bg-slate-950 text-slate-300 flex items-center gap-1">
                      Injury:
                      <span className={`px-1.5 py-0.2 rounded-full capitalize font-bold ${getInjuryBadge(injury)}`}>
                        {injury}
                      </span>
                    </span>

                    {(c.status.isAggressive || ((c.status.isDepressed || c.status.isAlcoholic) && c.status.isAddicted)) && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold border border-rose-500 bg-rose-950 text-rose-300 flex items-center gap-1 animate-pulse">
                        🚨 Aggressive (Depressed + Drugs • 30% Court Risk)
                      </span>
                    )}
                  </div>

                  {/* Direct Care Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {onGiveMedicine && (
                      <button
                        onClick={() => onGiveMedicine(c.id)}
                        disabled={(inventory?.medicine || 0) <= 0}
                        title="Administer Ocean Medicine to cure colds, sickness, terminal illness, and infirmary"
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition ${
                          (inventory?.medicine || 0) > 0
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <span>💊</span>
                        <span>Give Medicine ({inventory?.medicine || 0})</span>
                      </button>
                    )}

                    {onCleanWhale && (
                      <button
                        onClick={() => onCleanWhale(c.id)}
                        title="Wash & sponge whale to restore Clean ✨ state and boost mood"
                        className="px-3 py-1.5 rounded-xl font-bold text-xs bg-teal-600 hover:bg-teal-500 text-white transition flex items-center gap-1.5 cursor-pointer shadow"
                      >
                        <span>🧼</span>
                        <span>Sponge & Wash</span>
                      </button>
                    )}

                    {onFeedWhale && (
                      <button
                        onClick={() => onFeedWhale(c.id)}
                        title="Feed marine meals to restore Well-Fed 🍖 state and prevent starvation"
                        className="px-3 py-1.5 rounded-xl font-bold text-xs bg-sky-600 hover:bg-sky-500 text-white transition flex items-center gap-1.5 cursor-pointer shadow"
                      >
                        <span>🐟</span>
                        <span>Feed Meal</span>
                      </button>
                    )}
                  </div>

                  {/* Combat Stats & Quick Feed Enhancement Tray */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                    <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-400 block">HP</span>
                      <span className="font-bold text-emerald-300">{c.status.hp} / {c.status.maxHp}</span>
                    </div>
                    <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-400 block">⚔️ Power</span>
                      <div className="flex items-center justify-center gap-1">
                        <span className="font-bold text-rose-300">{c.stats.power}</span>
                        {onFeedStatItem && inventory && (
                          <button
                            onClick={() => onFeedStatItem(c.id, 'powerKelp')}
                            disabled={(inventory.powerKelp || 0) <= 0}
                            title="Feed Power Kelp (+3 Power)"
                            className="text-[9px] px-1.5 py-0.5 rounded bg-rose-600 hover:bg-rose-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold cursor-pointer"
                          >
                            +🌿 ({inventory.powerKelp || 0})
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-400 block">🛡️ Defense</span>
                      <div className="flex items-center justify-center gap-1">
                        <span className="font-bold text-sky-300">{c.stats.defense}</span>
                        {onFeedStatItem && inventory && (
                          <button
                            onClick={() => onFeedStatItem(c.id, 'ironShell')}
                            disabled={(inventory.ironShell || 0) <= 0}
                            title="Feed Iron Shell (+3 Defense)"
                            className="text-[9px] px-1.5 py-0.5 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold cursor-pointer"
                          >
                            +🛡️ ({inventory.ironShell || 0})
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="bg-slate-900/90 p-2 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-400 block">⚡ Speed</span>
                      <div className="flex items-center justify-center gap-1">
                        <span className="font-bold text-amber-300">{c.stats.speed}</span>
                        {onFeedStatItem && inventory && (
                          <button
                            onClick={() => onFeedStatItem(c.id, 'swiftFin')}
                            disabled={(inventory.swiftFin || 0) <= 0}
                            title="Feed Swift Fin (+3 Speed)"
                            className="text-[9px] px-1.5 py-0.5 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold cursor-pointer"
                          >
                            +⚡ ({inventory.swiftFin || 0})
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-2.5 border-t border-slate-800 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="text-xs sm:text-sm font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 px-5 py-2.5 min-h-[42px] rounded-xl transition-colors cursor-pointer"
          >
            Close Roster
          </button>
        </div>
      </div>
    </div>
  );
};
