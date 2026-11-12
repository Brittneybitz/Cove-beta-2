import React, { useState } from 'react';
import { CaughtCreature, Inventory, ProfessionType } from '../types/game';
import {
  TYCOON_PROFESSIONS,
  depositBasketIntoInventory,
  formatPayoutBasket,
  promoteWorker,
  feedWorker,
  petWorker,
} from '../services/tycoonManager';
import { soundManager } from '../audio/soundManager';
import {
  Briefcase,
  Award,
  Zap,
  Heart,
  TrendingUp,
  Coins,
  CheckCircle,
  Sparkles,
  MapPin,
  ChevronRight,
} from 'lucide-react';

interface TycoonCareerModalProps {
  isOpen: boolean;
  onClose: () => void;
  roster: CaughtCreature[];
  inventory: Inventory;
  onUpdateRoster: (updatedRoster: CaughtCreature[]) => void;
  onUpdateInventory: (updatedInventory: Inventory) => void;
  onFocusWorkerInOverworld?: (worldPos: { x: number; y: number; z: number }) => void;
  showToast: (msg: string) => void;
}

export const TycoonCareerModal: React.FC<TycoonCareerModalProps> = ({
  isOpen,
  onClose,
  roster,
  inventory,
  onUpdateRoster,
  onUpdateInventory,
  onFocusWorkerInOverworld,
  showToast,
}) => {
  const [selectedProfFilter, setSelectedProfFilter] = useState<string>('all');
  const [selectedCreatureId, setSelectedCreatureId] = useState<string | null>(
    roster.length > 0 ? roster[0].id : null
  );

  if (!isOpen) return null;

  const validProfessions: ProfessionType[] = [
    'miner',
    'forager',
    'fisherman',
    'shopkeeper',
    'banker',
    'doctor',
    'architect',
  ];

  // Active workers count
  const activeWorkers = roster.filter(
    (c) => c.career && c.career.profession !== 'unemployed'
  );

  // Compute total accumulated earnings across all workers
  let totalPendingCoins = 0;
  let totalPendingItemsCount = 0;
  activeWorkers.forEach((w) => {
    const basket = w.career?.accumulatedPayout || {};
    totalPendingCoins += basket.coins || 0;
    Object.values(basket).forEach((val) => {
      totalPendingItemsCount += val || 0;
    });
  });

  const handleAssignJob = (creatureId: string, newProf: ProfessionType) => {
    soundManager.playClick();
    const updated = roster.map((c) => {
      if (c.id === creatureId) {
        return {
          ...c,
          career: {
            ...c.career,
            profession: newProf,
            level: c.career?.level || 1,
            isWorking: true,
            stamina: c.career?.stamina ?? 100,
            morale: c.career?.morale ?? 100,
            workExp: c.career?.workExp ?? 0,
          },
        };
      }
      return c;
    });
    onUpdateRoster(updated);
    const profDef = TYCOON_PROFESSIONS[newProf];
    showToast(`💼 Assigned ${profDef.displayName} to worker! Stationed in overworld.`);
  };

  const handleCollectAllEarnings = () => {
    if (totalPendingItemsCount <= 0) {
      showToast('No pending earnings to collect yet. Workers are on shift!');
      return;
    }

    soundManager.playFanfare();
    let curInv = { ...inventory };
    const updated = roster.map((c) => {
      if (c.career?.accumulatedPayout) {
        const { updatedInventory } = depositBasketIntoInventory(curInv, c.career.accumulatedPayout);
        curInv = updatedInventory;
        return {
          ...c,
          career: {
            ...c.career,
            accumulatedPayout: {},
          },
        };
      }
      return c;
    });

    onUpdateInventory(curInv);
    onUpdateRoster(updated);
    showToast(`🎉 Collected ${totalPendingItemsCount} total tycoon resources across the pod!`);
  };

  const handlePromoteWorker = (creature: CaughtCreature) => {
    soundManager.playClick();
    const result = promoteWorker(creature, inventory.playerCoins);
    if (!result.success) {
      showToast(result.message);
      return;
    }

    soundManager.playFanfare();
    const updatedInv = { ...inventory, playerCoins: inventory.playerCoins - result.cost };
    const updatedRoster = roster.map((c) => (c.id === creature.id ? result.updatedCreature : c));
    onUpdateInventory(updatedInv);
    onUpdateRoster(updatedRoster);
    showToast(result.message);
  };

  const handlePetInModal = (creature: CaughtCreature) => {
    soundManager.playWhaleChirp();
    const { updatedCreature, leveledUp } = petWorker(creature);
    const updatedRoster = roster.map((c) => (c.id === creature.id ? updatedCreature : c));
    onUpdateRoster(updatedRoster);
    if (leveledUp) {
      soundManager.playFanfare();
      showToast(`🌟 ${creature.name} gained enough Work EXP and leveled up to Rank ${updatedCreature.career.level}!`);
    } else {
      showToast(`🐾 Petted ${creature.name}! Morale restored & +20 Work EXP gained!`);
    }
  };

  const handleFeedInModal = (creature: CaughtCreature, type: 'fish' | 'kelp') => {
    if (type === 'fish' && inventory.fishTreats <= 0) {
      showToast('No Fish Treats left in inventory!');
      return;
    }
    if (type === 'kelp' && inventory.kelpSnacks <= 0) {
      showToast('No Kelp Snacks left in inventory!');
      return;
    }

    soundManager.playFeed();
    const updatedInv = {
      ...inventory,
      fishTreats: type === 'fish' ? inventory.fishTreats - 1 : inventory.fishTreats,
      kelpSnacks: type === 'kelp' ? inventory.kelpSnacks - 1 : inventory.kelpSnacks,
    };
    const { updatedCreature } = feedWorker(creature, type);
    const updatedRoster = roster.map((c) => (c.id === creature.id ? updatedCreature : c));
    onUpdateInventory(updatedInv);
    onUpdateRoster(updatedRoster);
    showToast(`⚡ Fed ${type === 'fish' ? 'Fish' : 'Kelp'} to ${creature.name}! Full stamina & 2x Rush activated!`);
  };

  const selectedCreature = roster.find((c) => c.id === selectedCreatureId) || roster[0];
  const selectedCareer = selectedCreature?.career || { profession: 'unemployed', level: 1 };
  const selectedProfDef = TYCOON_PROFESSIONS[selectedCareer.profession] || TYCOON_PROFESSIONS.unemployed;
  const selectedLevel = Math.min(5, Math.max(1, selectedCareer.level || 1));
  const selectedRankMeta = selectedProfDef.ranks[selectedLevel];

  const filteredRoster = roster.filter((c) => {
    if (selectedProfFilter === 'all') return true;
    if (selectedProfFilter === 'unemployed') return !c.career || c.career.profession === 'unemployed';
    return c.career?.profession === selectedProfFilter;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-950/95 border border-amber-500/40 rounded-3xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden">
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center text-lg shadow-inner">
              <Briefcase size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-amber-300">
                  Ocean Tycoon Careers & Overworld Workplaces
                </h2>
                <span className="text-[10px] bg-amber-950 text-amber-300 border border-amber-600/40 px-2 py-0.5 rounded-full font-bold">
                  {activeWorkers.length} Employed Workers
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Put your whales, sharks, dolphins & turtles to work in the 3D overworld to generate resources, level up, and build your marine empire!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCollectAllEarnings}
              disabled={totalPendingItemsCount <= 0}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition ${
                totalPendingItemsCount > 0
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer active:scale-95 animate-pulse'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              <Coins size={14} />
              <span>Collect All ({totalPendingItemsCount} items)</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content Body: Left Worker List, Right Detail & Upgrade Panel */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-800">
          {/* Left Column: Filter and Animal List */}
          <div className="md:col-span-5 flex flex-col overflow-hidden bg-slate-900/30">
            {/* Industry Filter Tabs (Scrollable & Bigger) */}
            <div className="p-3 border-b border-slate-800 flex items-center gap-2 overflow-x-auto scrollbar-thin scrollbar-thumb-amber-500/30">
              <button
                onClick={() => setSelectedProfFilter('all')}
                className={`h-9 px-3.5 rounded-xl text-xs font-bold shrink-0 transition whitespace-nowrap border ${
                  selectedProfFilter === 'all'
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md ring-2 ring-amber-400/40'
                    : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white border-slate-700'
                }`}
              >
                All ({roster.length})
              </button>
              {validProfessions.map((prof) => {
                const def = TYCOON_PROFESSIONS[prof];
                const count = roster.filter((c) => c.career?.profession === prof).length;
                return (
                  <button
                    key={prof}
                    onClick={() => setSelectedProfFilter(prof)}
                    className={`h-9 px-3.5 rounded-xl text-xs font-bold shrink-0 transition flex items-center gap-1.5 whitespace-nowrap border ${
                      selectedProfFilter === prof
                        ? 'bg-sky-600 text-white border-sky-400 shadow-md ring-2 ring-sky-400/40'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white border-slate-700'
                    }`}
                  >
                    <span className="text-sm">{def.icon}</span>
                    <span>{def.displayName}</span>
                    <span className="text-[10px] bg-slate-950/60 px-1.5 py-0.2 rounded-full opacity-80">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Animals Scrollable List */}
            <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
              {filteredRoster.map((creature) => {
                const career = creature.career || { profession: 'unemployed', level: 1 };
                const prof = TYCOON_PROFESSIONS[career.profession] || TYCOON_PROFESSIONS.unemployed;
                const isSelected = creature.id === selectedCreatureId;
                const basket = career.accumulatedPayout || {};
                const hasPending = Object.values(basket).some((v) => (v || 0) > 0);
                const isBoosted = (career.workBoostTimer ?? 0) > Date.now();

                return (
                  <div
                    key={creature.id}
                    onClick={() => setSelectedCreatureId(creature.id)}
                    className={`p-2.5 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-sky-950/60 border-sky-400 shadow-md'
                        : 'bg-slate-900/60 hover:bg-slate-800/60 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-lg shrink-0">
                        <span>{prof.icon}</span>
                        {isBoosted && (
                          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-amber-400 rounded-full flex items-center justify-center text-[8px] font-bold text-slate-950">
                            ⚡
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-slate-100 truncate">{creature.name}</span>
                          <span className="text-[9px] px-1 py-0.2 bg-slate-800 text-slate-400 rounded capitalize">
                            {creature.type}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                          <span className="text-amber-300 font-semibold">Lvl {career.level || 1}</span>
                          <span>•</span>
                          <span className="truncate">{prof.displayName}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0 gap-1">
                      {hasPending && (
                        <span className="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-600/40 px-1.5 py-0.2 rounded font-bold animate-pulse">
                          Basket Ready 🧺
                        </span>
                      )}
                      <span className="text-[10px] text-slate-500 flex items-center gap-0.5">
                        <Heart size={10} className="text-pink-400" /> {career.morale ?? 90}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Worker Profile & Tycoon Upgrades */}
          {selectedCreature ? (
            <div className="md:col-span-7 flex flex-col overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Profile Top Banner */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500/20 to-indigo-500/20 border border-sky-400/40 flex items-center justify-center text-2xl shadow-inner">
                    {selectedProfDef.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-sky-200">{selectedCreature.name}</h3>
                      <span className="text-xs px-2 py-0.5 bg-sky-950 text-sky-300 border border-sky-600/40 rounded-full font-bold">
                        Rank {selectedLevel} {selectedRankMeta?.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Species: <span className="capitalize text-slate-200">{selectedCreature.type}</span> •
                      Personality: <span className="capitalize text-slate-200">{selectedCreature.personality}</span>
                    </p>
                  </div>
                </div>

                {onFocusWorkerInOverworld && (
                  <button
                    onClick={() => onFocusWorkerInOverworld(selectedProfDef.stationWorldPos)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <MapPin size={13} />
                    <span>View in 3D Cove</span>
                  </button>
                )}
              </div>

              {/* Station & Shift Production Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 space-y-1.5">
                  <span className="text-slate-400 font-medium block">📍 Overworld Workstation:</span>
                  <p className="text-sky-300 font-bold">{selectedProfDef.stationName}</p>
                  <p className="text-[11px] text-slate-400">
                    Station coordinates: [{selectedProfDef.stationWorldPos.x}, {selectedProfDef.stationWorldPos.z}]. You can swim up, pet, and feed them anytime!
                  </p>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 space-y-1.5">
                  <span className="text-slate-400 font-medium block">⚡ Current Production Rate:</span>
                  <p className="text-emerald-300 font-bold font-mono">{selectedRankMeta?.baseYieldDescription}</p>
                  <p className="text-[11px] text-slate-400">
                    Generates resources automatically every 12-second work cycle.
                  </p>
                </div>
              </div>

              {/* Overworld Pet & Feed Quick Interaction Strip */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1">
                    <Heart size={14} className="text-pink-400" /> Worker Care & Motivation
                  </span>
                  <p className="text-[10px] text-slate-400">
                    Stamina: {selectedCareer.stamina ?? 85}% | Morale: {selectedCareer.morale ?? 90}%
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePetInModal(selectedCreature)}
                    className="px-3 py-1.5 rounded-xl bg-pink-950/60 hover:bg-pink-900/60 border border-pink-500/40 text-pink-200 text-xs font-bold transition flex items-center gap-1 active:scale-95"
                  >
                    <span>🐾</span>
                    <span>Pet (+25 Morale)</span>
                  </button>

                  <button
                    onClick={() => handleFeedInModal(selectedCreature, 'fish')}
                    disabled={inventory.fishTreats <= 0}
                    className="px-3 py-1.5 rounded-xl bg-sky-950/60 hover:bg-sky-900/60 border border-sky-500/40 text-sky-200 text-xs font-bold transition flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                  >
                    <span>🐟</span>
                    <span>Feed Fish ({inventory.fishTreats})</span>
                  </button>

                  <button
                    onClick={() => handleFeedInModal(selectedCreature, 'kelp')}
                    disabled={inventory.kelpSnacks <= 0}
                    className="px-3 py-1.5 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-200 text-xs font-bold transition flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                  >
                    <span>🌿</span>
                    <span>Feed Kelp ({inventory.kelpSnacks})</span>
                  </button>
                </div>
              </div>

              {/* Tycoon Level Promotion Card */}
              <div className="bg-gradient-to-r from-amber-950/40 to-slate-900 border border-amber-500/40 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-md">
                <div>
                  <div className="flex items-center gap-2">
                    <Award className="text-amber-400" size={18} />
                    <span className="font-bold text-sm text-amber-200">
                      Tycoon Executive Promotion (Level {selectedLevel}/5)
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    {selectedLevel < 5
                      ? `Next Rank: ${selectedProfDef.ranks[selectedLevel + 1]?.title} — unlocks enhanced yields and coin bonuses.`
                      : '🏆 Maximum Tycoon Master Rank Achieved! Peak efficiency.'}
                  </p>
                </div>

                {selectedLevel < 5 && (
                  <button
                    onClick={() => handlePromoteWorker(selectedCreature)}
                    disabled={inventory.playerCoins < (selectedRankMeta?.upgradeCostCoins || 50)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition ${
                      inventory.playerCoins >= (selectedRankMeta?.upgradeCostCoins || 50)
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer active:scale-95'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                    }`}
                  >
                    <span>Promote</span>
                    <span className="font-mono">({selectedRankMeta?.upgradeCostCoins || 50}🪙)</span>
                  </button>
                )}
              </div>

              {/* Assign / Change Profession Selector */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Available Tycoon Industries & Station Roles
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {validProfessions.map((prof) => {
                    const def = TYCOON_PROFESSIONS[prof];
                    const isCurrent = selectedCareer.profession === prof;
                    return (
                      <button
                        key={prof}
                        onClick={() => handleAssignJob(selectedCreature.id, prof)}
                        className={`p-3 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                          isCurrent
                            ? 'bg-sky-600/30 border-sky-400 text-white font-bold shadow'
                            : 'bg-slate-900/60 hover:bg-slate-800 border-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl">{def.icon}</span>
                          <div>
                            <div className="text-xs font-bold">{def.displayName}</div>
                            <div className="text-[10px] text-slate-400">{def.ranks[1]?.title}</div>
                          </div>
                        </div>

                        {isCurrent ? (
                          <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle size={12} /> Active
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 hover:text-white">Assign ➔</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="md:col-span-7 flex items-center justify-center p-8 text-slate-500 text-sm">
              No animal selected.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
