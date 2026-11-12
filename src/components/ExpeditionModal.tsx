import React, { useState, useEffect } from 'react';
import { CaughtCreature, Inventory } from '../types/game';
import { soundManager } from '../audio/soundManager';
import {
  Compass,
  Ship,
  Sparkles,
  Clock,
  Award,
  Check,
  X,
  Users,
  Shield,
  Coins,
  Gem,
  Swords,
  Flame,
  AlertTriangle,
  Heart,
  TrendingUp,
  Zap,
} from 'lucide-react';

export interface ExpeditionMission {
  id: string;
  title: string;
  location: string;
  target: 'shipwreck' | 'gem_chasm' | 'abyss_trench' | 'coral_ruins';
  icon: string;
  description: string;
  requiredLevel: number;
  durationSeconds: number;
  lootTable: {
    coins: number;
    driftwood?: number;
    iron?: number;
    sharkMeat?: number;
    whaleMeat?: number;
    gemType?: 'topaz' | 'quartz' | 'ruby' | 'sapphire' | 'amethyst';
    gemCount?: number;
  };
}

const MISSIONS: ExpeditionMission[] = [
  {
    id: 'exp-shipwreck-1',
    title: 'HMS Sunken Galleon Salvage',
    location: 'Sunken Shipwreck Hull',
    target: 'shipwreck',
    icon: '⚓',
    description: 'Enlist whales to dive deep into the pirate galleon hold to recover antique iron cannons and pirate doubloons.',
    requiredLevel: 2,
    durationSeconds: 15,
    lootTable: { coins: 85, driftwood: 12, iron: 8 },
  },
  {
    id: 'exp-gem-1',
    title: 'Luminescent Crystal Mining',
    location: 'Abyssal Quartz & Topaz Node',
    target: 'gem_chasm',
    icon: '💎',
    description: 'Dispatch enlisted whales with strong tails to excavate vibrant gemstones from the glowing seabed crystal formations.',
    requiredLevel: 3,
    durationSeconds: 25,
    lootTable: { coins: 120, gemType: 'topaz', gemCount: 3 },
  },
  {
    id: 'exp-abyss-1',
    title: 'The Great Oceanic Trench',
    location: 'Midnight Mariana Chasm',
    target: 'abyss_trench',
    icon: '🌊',
    description: 'High-risk expedition for high-level whale pods into the dark trench abyss to retrieve rare sapphire relics.',
    requiredLevel: 5,
    durationSeconds: 40,
    lootTable: { coins: 250, iron: 15, gemType: 'sapphire', gemCount: 2, sharkMeat: 10 },
  },
  {
    id: 'exp-ruins-1',
    title: 'Ancient Coral Sanctuary Expedition',
    location: 'Rainbow Coral Temple',
    target: 'coral_ruins',
    icon: '🪸',
    description: 'Survey ancient branching coral structures to gather mystical underwater flora and historic shell relics.',
    requiredLevel: 1,
    durationSeconds: 10,
    lootTable: { coins: 50, driftwood: 8 },
  },
];

interface ExpeditionModalProps {
  isOpen: boolean;
  onClose: () => void;
  roster: CaughtCreature[];
  onCompleteExpedition: (loot: ExpeditionMission['lootTable'], whaleId: string) => void;
  onToggleMilitary?: (whaleId: string) => void;
  onToggleMilitaryEnlist?: (whaleId: string) => void;
  onHealMilitaryWhale?: (whaleId: string) => void;
  threatLevelCap?: number;
  onUpgradeThreatCap?: () => void;
  onUpgradeThreatLevelCap?: () => void;
  surgeCountdownSeconds?: number;
  threatSurgeSeconds?: number;
  onTriggerSurgeBattle?: () => void;
  lastSurgeLoot?: string | null;
  playerCoins?: number;
  isSharkRaidActive?: boolean;
}

interface ActiveDeployment {
  whaleId: string;
  missionId: string;
  startTime: number;
  durationSeconds: number;
}

export const ExpeditionModal: React.FC<ExpeditionModalProps> = ({
  isOpen,
  onClose,
  roster,
  onCompleteExpedition,
  onToggleMilitary,
  onToggleMilitaryEnlist,
  onHealMilitaryWhale,
  threatLevelCap = 1,
  onUpgradeThreatCap,
  onUpgradeThreatLevelCap,
  surgeCountdownSeconds,
  threatSurgeSeconds,
  onTriggerSurgeBattle,
  lastSurgeLoot = null,
  playerCoins = 0,
  isSharkRaidActive = false,
}) => {
  const toggleEnlistHandler = onToggleMilitary || onToggleMilitaryEnlist;
  const upgradeThreatHandler = onUpgradeThreatCap || onUpgradeThreatLevelCap;
  const liveSurgeSeconds = threatSurgeSeconds !== undefined ? threatSurgeSeconds : (surgeCountdownSeconds !== undefined ? surgeCountdownSeconds : 300);
  const [activeTab, setActiveTab] = useState<'navy' | 'realm' | 'salvage'>('navy');
  const [selectedMission, setSelectedMission] = useState<ExpeditionMission>(MISSIONS[0]);
  const [selectedWhaleId, setSelectedWhaleId] = useState<string>(roster[0]?.id || '');
  const [deployments, setDeployments] = useState<Record<string, ActiveDeployment>>({});
  const [now, setNow] = useState<number>(Date.now());

  // Polling clock for live mission timers
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const enlistedMilitaryWhales = roster.filter(
    (w) => w.status?.isMilitaryEnlisted && !w.isDeceased
  );
  const eligibleWhales = roster.filter((w) => !w.isDeceased);

  const handleDeploy = (mission: ExpeditionMission) => {
    if (!selectedWhaleId) return;
    const whale = roster.find((w) => w.id === selectedWhaleId);
    if (!whale || whale.level < mission.requiredLevel) return;

    soundManager.playCatchSuccess();
    setDeployments((prev) => ({
      ...prev,
      [mission.id]: {
        whaleId: selectedWhaleId,
        missionId: mission.id,
        startTime: Date.now(),
        durationSeconds: mission.durationSeconds,
      },
    }));
  };

  const handleClaim = (mission: ExpeditionMission) => {
    const deployment = deployments[mission.id];
    if (!deployment) return;

    soundManager.playFanfare();
    onCompleteExpedition(mission.lootTable, deployment.whaleId);
    setDeployments((prev) => {
      const copy = { ...prev };
      delete copy[mission.id];
      return copy;
    });
  };

  const formatSurgeTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-in fade-in select-none">
      <div className="relative w-full max-w-4xl bg-slate-900/95 border-2 border-red-500/50 rounded-3xl p-5 sm:p-6 text-white shadow-2xl flex flex-col max-h-[92vh] h-[86vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-500/20 text-red-300 border border-red-400/40 flex items-center justify-center text-xl shadow-inner">
              ⚔️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-red-200">
                  Whale Navy, Shark Defense & Expedition Realm
                </h2>
                <span className="text-[10px] bg-red-950 text-red-300 border border-red-500/40 px-2 py-0.5 rounded-full font-mono font-bold">
                  {enlistedMilitaryWhales.length} Enlisted
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Enlist whales into the navy to intercept 45s shark raids, monitor vital injuries, and conquer the 5-min Threat Surge!
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5 mb-3.5 overflow-x-auto scrollbar-thin scrollbar-thumb-red-500/30 shrink-0">
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('navy');
            }}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shrink-0 transition whitespace-nowrap border ${
              activeTab === 'navy'
                ? 'bg-red-600 text-white border-red-400 shadow-md ring-2 ring-red-400/40'
                : 'bg-slate-950/70 text-slate-300 hover:text-white hover:bg-slate-800 border-slate-800'
            }`}
          >
            <Shield size={16} />
            <span>🛡️ Whale Navy & Coastal Defense</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('realm');
            }}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shrink-0 transition whitespace-nowrap border ${
              activeTab === 'realm'
                ? 'bg-indigo-600 text-white border-indigo-400 shadow-md ring-2 ring-indigo-400/40'
                : 'bg-slate-950/70 text-slate-300 hover:text-white hover:bg-slate-800 border-slate-800'
            }`}
          >
            <Flame size={16} />
            <span>🌊 Expedition Realm & Threat Surge (5m)</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('salvage');
            }}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shrink-0 transition whitespace-nowrap border ${
              activeTab === 'salvage'
                ? 'bg-amber-600 text-white border-amber-400 shadow-md ring-2 ring-amber-400/40'
                : 'bg-slate-950/70 text-slate-300 hover:text-white hover:bg-slate-800 border-slate-800'
            }`}
          >
            <Compass size={16} />
            <span>⚓ Deep Salvage Missions</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3.5 scrollbar-thin scrollbar-thumb-slate-700">
          {/* TAB 1: WHALE NAVY DEFENSE */}
          {activeTab === 'navy' && (
            <div className="space-y-3.5">
              {/* Shark Raid Warning Banner & Radar */}
              <div
                className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                  isSharkRaidActive
                    ? 'bg-red-950/80 border-red-500 animate-pulse text-white shadow-xl shadow-red-950'
                    : 'bg-slate-950/80 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-300 flex items-center justify-center text-2xl border border-red-500/30">
                    🦈
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-red-200">
                      {isSharkRaidActive
                        ? '⚠️ SHARK RAID IN PROGRESS! Enlisted Navy is engaging!'
                        : 'Coastal Defense Radar (30% strike chance every 45s)'}
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Without enlisted military whales, shark raids target your companion buddy & workers, depleting their health!
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-red-300 bg-red-950/80 px-2.5 py-1 rounded-lg border border-red-500/40">
                    Loot: 10x Shark Meat 🦈 + Whale Meat 🥩
                  </span>
                </div>
              </div>

              {/* Roster of Whales to Enlist & Monitor Vitals */}
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-between">
                  <span>Pod Military Fleet & Physical Condition</span>
                  <span className="text-[10px] text-slate-500">
                    {enlistedMilitaryWhales.length} active defenders
                  </span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {eligibleWhales.map((whale) => {
                    const isEnlisted = !!whale.status?.isMilitaryEnlisted;
                    const hp = whale.status?.hp ?? whale.stats?.hp ?? 100;
                    const maxHp = whale.status?.maxHp ?? 100;
                    const hpRatio = hp / maxHp;

                    // Condition: healthy, injured (HP < 50%), dying (HP < 20%)
                    const injuryState =
                      hpRatio < 0.2
                        ? '🚨 Dying (Critical!)'
                        : hpRatio < 0.5
                        ? '⚠️ Injured'
                        : '💚 Healthy';

                    return (
                      <div
                        key={whale.id}
                        className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                          isEnlisted
                            ? 'bg-slate-950/90 border-red-500/60 shadow-md'
                            : 'bg-slate-950/40 border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl">🐋</span>
                              <div>
                                <h4 className="font-bold text-xs sm:text-sm text-white">
                                  {whale.nickname}
                                </h4>
                                <span className="text-[10px] text-slate-400">
                                  Lv.{whale.level} • {whale.speciesName}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                                hpRatio < 0.2
                                  ? 'bg-rose-950 text-rose-300 border-rose-500 animate-pulse'
                                  : hpRatio < 0.5
                                  ? 'bg-amber-950 text-amber-300 border-amber-500'
                                  : 'bg-emerald-950 text-emerald-300 border-emerald-500'
                              }`}
                            >
                              {injuryState}
                            </span>
                          </div>

                          {/* Vital indicators (Mood, Hunger, Cleanliness, Health) */}
                          <div className="grid grid-cols-2 gap-1.5 text-[10px] bg-slate-900/80 p-2 rounded-xl border border-slate-800/80">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Mood:</span>
                              <span className="font-bold text-cyan-300">{whale.status.mood}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Hunger:</span>
                              <span className="font-bold text-amber-300 capitalize">
                                {whale.status.hunger.replace('_', ' ')}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Cleanliness:</span>
                              <span className="font-bold text-teal-300 capitalize">
                                {whale.status.cleanliness}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">HP:</span>
                              <span className="font-bold text-rose-300 font-mono">
                                {hp}/{maxHp}
                              </span>
                            </div>
                          </div>

                          {/* HP Bar */}
                          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                hpRatio < 0.2
                                  ? 'bg-rose-500'
                                  : hpRatio < 0.5
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.round(hpRatio * 100)}%` }}
                            />
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                          <button
                            onClick={() => toggleEnlistHandler?.(whale.id)}
                            className={`flex-1 h-8 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                              isEnlisted
                                ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                                : 'bg-red-600 hover:bg-red-500 text-white shadow'
                            }`}
                          >
                            <Shield size={13} />
                            <span>{isEnlisted ? 'Discharge from Navy' : 'Enlist in Navy'}</span>
                          </button>

                          {hp < maxHp && onHealMilitaryWhale && (
                            <button
                              onClick={() => onHealMilitaryWhale(whale.id)}
                              className="h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1 shadow"
                              title="Heal whale with fish treats and medical bandages"
                            >
                              <Heart size={12} fill="currentColor" />
                              <span>Heal</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: EXPEDITION REALM & THREAT SURGE */}
          {activeTab === 'realm' && (
            <div className="space-y-4">
              {/* Realm Header with Threat Level Cap & 5-min Countdown */}
              <div className="p-4 rounded-2xl bg-indigo-950/40 border-2 border-indigo-500/50 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 flex items-center justify-center text-2xl shrink-0">
                    🌊
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-indigo-200">
                        The Abyssal Realm & Threat Surge
                      </h3>
                      <span className="text-[10px] bg-indigo-950 text-indigo-300 border border-indigo-500/40 px-2 py-0.5 rounded-full font-bold">
                        Threat Cap: Lv.{threatLevelCap}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Enlisted military whales float in this realm and automatically engage high-level sharks and wild apex whales that surge every 5 minutes!
                    </p>
                  </div>
                </div>

                {/* Threat Surge Countdown Clock */}
                <div className="bg-slate-950/90 border border-indigo-400/50 rounded-2xl p-3 flex items-center gap-3">
                  <Clock size={20} className="text-amber-400 animate-spin" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">
                      Next Threat Surge in:
                    </span>
                    <span className="text-xl font-mono font-black text-amber-300">
                      {formatSurgeTimer(liveSurgeSeconds)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Threat Cap Upgrade Box */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-xs text-white">
                    Current Threat Cap: Level {threatLevelCap} / 10
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    Upgrading the threat cap spawns stronger apex leviathans, dropping superior Tier 2 and Tier 3 rare loot!
                  </p>
                </div>

                <button
                  onClick={upgradeThreatHandler}
                  disabled={threatLevelCap >= 10}
                  className={`h-9 px-4 rounded-xl font-bold text-xs flex items-center gap-1.5 transition ${
                    threatLevelCap < 10
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <TrendingUp size={14} />
                  <span>
                    {threatLevelCap >= 10
                      ? 'Max Threat Cap Reached'
                      : `Upgrade Threat Cap (${threatLevelCap * 100}c)`}
                  </span>
                </button>
              </div>

              {/* Floating Military Whales in the Realm */}
              <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Swords size={14} className="text-indigo-400" />
                    <span>Enlisted Whales Auto-Attacking in Realm ({enlistedMilitaryWhales.length})</span>
                  </h4>
                  <button
                    onClick={onTriggerSurgeBattle}
                    className="h-8 px-3 rounded-xl bg-gradient-to-r from-red-600 to-indigo-600 hover:from-red-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1 shadow cursor-pointer active:scale-95"
                  >
                    <span>⚡ Summon Surge Now</span>
                  </button>
                </div>

                {enlistedMilitaryWhales.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {enlistedMilitaryWhales.map((whale) => (
                      <div
                        key={whale.id}
                        className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-500/40 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-2xl animate-bounce">🐋</span>
                          <div>
                            <div className="font-bold text-xs text-white">{whale.nickname}</div>
                            <span className="text-[10px] text-indigo-300 font-mono">
                              Lv.{whale.level} • ATK: {whale.stats?.power || 20}
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] bg-indigo-900/80 text-indigo-200 px-2 py-0.5 rounded-full font-bold border border-indigo-700/60">
                          Auto-Attack
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 border border-dashed border-slate-800 rounded-xl">
                    <p className="text-xs text-slate-400">
                      No whales currently enlisted in the Navy! Switch to the Whale Navy tab and click "Enlist in Navy" to deploy your defenders into the realm.
                    </p>
                  </div>
                )}

                {/* Last Surge Battle Loot Dropped */}
                {lastSurgeLoot && (
                  <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/50 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <Sparkles size={16} className="text-emerald-400" />
                      <div>
                        <strong className="text-emerald-300">Last Surge Battle Spoils:</strong>
                        <p className="text-[11px] text-slate-300">{lastSurgeLoot}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SALVAGE EXPEDITIONS */}
          {activeTab === 'salvage' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {MISSIONS.map((mission) => {
                  const deployment = deployments[mission.id];
                  const isBusy = !!deployment;
                  const elapsed = isBusy ? (now - deployment.startTime) / 1000 : 0;
                  const isDone = isBusy && elapsed >= deployment.durationSeconds;
                  const progressPct = isBusy
                    ? Math.min(100, (elapsed / deployment.durationSeconds) * 100)
                    : 0;

                  return (
                    <div
                      key={mission.id}
                      className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-amber-500/40 transition flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">{mission.icon}</span>
                            <div>
                              <h4 className="font-bold text-sm text-white">{mission.title}</h4>
                              <span className="text-[10px] text-amber-300">{mission.location}</span>
                            </div>
                          </div>
                          <span className="text-[10px] bg-slate-900 text-slate-400 px-2 py-0.5 rounded-full font-mono border border-slate-800">
                            Req Lv.{mission.requiredLevel}
                          </span>
                        </div>

                        <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                          {mission.description}
                        </p>

                        <div className="flex items-center gap-2 mt-2 font-mono text-[10px] text-amber-300">
                          <span>💰 +{mission.lootTable.coins}c</span>
                          {mission.lootTable.iron && <span>• 🔩 +{mission.lootTable.iron}</span>}
                          {mission.lootTable.driftwood && <span>• 🪵 +{mission.lootTable.driftwood}</span>}
                          {mission.lootTable.gemType && <span>• 💎 +{mission.lootTable.gemCount} {mission.lootTable.gemType}</span>}
                          {mission.lootTable.sharkMeat && <span>• 🦈 +{mission.lootTable.sharkMeat} Shark Meat</span>}
                        </div>

                        {/* Progress Bar if deploying */}
                        {isBusy && (
                          <div className="w-full bg-slate-800 h-2 rounded-full mt-3 overflow-hidden">
                            <div
                              className="h-full bg-amber-500 transition-all duration-300"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Action */}
                      <div>
                        {isDone ? (
                          <button
                            onClick={() => handleClaim(mission)}
                            className="w-full h-9 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md"
                          >
                            <Sparkles size={14} />
                            <span>Claim Salvage Spoils!</span>
                          </button>
                        ) : isBusy ? (
                          <div className="w-full h-9 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 font-mono text-xs flex items-center justify-center gap-1.5">
                            <Clock size={13} className="animate-spin text-amber-400" />
                            <span>Exploring abyss... ({Math.ceil(deployment.durationSeconds - elapsed)}s)</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <select
                              value={selectedWhaleId}
                              onChange={(e) => setSelectedWhaleId(e.target.value)}
                              className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-xl px-2.5 py-2 flex-1 outline-none"
                            >
                              {eligibleWhales.map((w) => (
                                <option key={w.id} value={w.id}>
                                  {w.nickname} (Lv.{w.level})
                                </option>
                              ))}
                            </select>

                            <button
                              onClick={() => handleDeploy(mission)}
                              className="h-9 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1 transition cursor-pointer shadow"
                            >
                              <span>Dispatch</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400 shrink-0">
          <span>💡 Enlisted Navy whales automatically protect workers and buddy during 45s shark raids.</span>
          <button
            onClick={onClose}
            className="font-bold bg-red-600 hover:bg-red-500 text-white px-5 py-2 rounded-xl transition cursor-pointer shadow-md"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
