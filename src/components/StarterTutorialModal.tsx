import React, { useState, useEffect } from 'react';
import {
  Compass,
  Heart,
  Gem,
  Music,
  Home,
  GraduationCap,
  Flame,
  Box,
  Coins,
  CheckCircle2,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  X,
  Volume2,
  Gamepad2,
  RotateCcw,
} from 'lucide-react';
import { soundManager } from '../audio/soundManager';

interface TutorialChapter {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  icon: string;
  rewardCoins: number;
  sections: {
    heading: string;
    description: string;
    tips?: string[];
  }[];
  controlsGuide?: {
    action: string;
    keyboard: string;
    xbox: string;
    touch: string;
  }[];
}

const TUTORIAL_CHAPTERS: TutorialChapter[] = [
  {
    id: 'swimming',
    number: 1,
    title: 'Swimming & Movement',
    subtitle: 'Master 3D navigation across the vibrant underwater cove',
    icon: '🌊',
    rewardCoins: 25,
    sections: [
      {
        heading: '3D Ocean Mobility',
        description:
          'Whale Cove offers full 6-degree-of-freedom underwater swimming. You can glide across the surface, dive down into deep trenches, and navigate through coral arches.',
        tips: [
          'Use elevation controls (Space/Shift or A/B) to match the depth of swimming whales and seabed gems.',
          'Adjust your swim speed slider in the HUD or settings for serene gliding or high-speed darting.',
        ],
      },
    ],
    controlsGuide: [
      { action: 'Swim / Strafe', keyboard: 'W / A / S / D', xbox: 'Left Stick (LS)', touch: 'Virtual D-Pad (Left)' },
      { action: 'Ascend (Float Up)', keyboard: 'Spacebar', xbox: 'A Button / LB', touch: 'UP Button' },
      { action: 'Descend (Dive Down)', keyboard: 'C or Shift', xbox: 'B Button / LT', touch: 'DOWN Button' },
      { action: 'Look / Rotate Camera', keyboard: 'Right-Click & Drag', xbox: 'Right Stick (RS)', touch: 'Drag Right Screen' },
      { action: 'Sprint Boost', keyboard: 'Hold Shift while W', xbox: 'Click Left Stick (L3)', touch: 'Double Tap D-Pad' },
    ],
  },
  {
    id: 'companion',
    number: 2,
    title: 'Oreo & Companion Care',
    subtitle: 'Bond with your loyal orca and communicate using whale song',
    icon: '🐾',
    rewardCoins: 25,
    sections: [
      {
        heading: 'Screen Call & Affection',
        description:
          'Oreo is your pod leader! Tap or pet Oreo to boost bond points and mood. Use the Screen Call (Nintendogs mode) to summon Oreo right up against your glass display.',
        tips: [
          'Tap the glass screen at any time to watch Oreo playfully bump back and emit purring chirps.',
          'Feed Oreo harvested Kelp Snacks and Fish Treats to maintain high energy and happiness.',
        ],
      },
      {
        heading: 'Voice & Whistle Summoning',
        description:
          'Activate the Whistle Mic in the HUD. Whistling or speaking will cause Oreo to respond with pitch-shifted organic vocalizations and swim to your side.',
        tips: [
          'Use the Whale Cry Studio to synthesize custom harmonic songs and broadcast them across the reef.',
        ],
      },
    ],
  },
  {
    id: 'foraging',
    number: 3,
    title: 'Ocean Foraging & Gem Mining',
    subtitle: 'Harvest marine resources and mine precious seafloor mineral nodes',
    icon: '💎',
    rewardCoins: 25,
    sections: [
      {
        heading: 'Harvesting Kelp & Fish Schools',
        description:
          'Swaying kelp groves and swirling fish schools respawn across the cove. Simply swim into them or click them to collect Kelp Snacks and Fish Treats.',
        tips: [
          'Resources are used for crafting Sea Flutes, feeding pod companions, and cooking.',
          'Keep your eye out for glowing phytoplankton blooms for crafting rave party snacks.',
        ],
      },
      {
        heading: 'Seafloor Gem Nodes',
        description:
          'Crystalline nodes sparkle on the seabed. Click or swim up to mine Topaz, Quartz, Ruby, Sapphire, and Amethyst. Whales with the Miner profession yield 2x gems!',
        tips: [
          'Mined gems provide immediate coin bonuses and are required for advanced Sea Flutes.',
        ],
      },
    ],
  },
  {
    id: 'flutes_encounters',
    number: 4,
    title: 'Sea Flutes & Befriending Species',
    subtitle: 'Craft melodic flutes to befriend 50 unique wild marine species',
    icon: '🪈',
    rewardCoins: 25,
    sections: [
      {
        heading: 'Flute Crafting Tiers',
        description:
          'Combine fish, kelp, and gems in the HUD crafting bar to forge musical flutes. Standard (40% catch), Silver (50% catch), and Golden Flutes (80% catch rate).',
        tips: [
          'Golden flutes are master instruments capable of befriending even legendary leviathans.',
        ],
      },
      {
        heading: 'Pokémon-Style Turn-Based Encounters',
        description:
          'Summon or encounter wild creatures swimming in the open sea. Play melodic flute harmonies to lower their guard, splash to weaken stamina, and welcome them to your Pod Roster.',
        tips: [
          'Consult the 50 Species Dex to track rarity tiers, personalities, and migration habitats.',
        ],
      },
    ],
  },
  {
    id: 'society_housing',
    number: 5,
    title: 'Whale Pod Society & Housing',
    subtitle: 'Construct Nautilus Shell Cottages and manage underwater municipal bills',
    icon: '🏠',
    rewardCoins: 25,
    sections: [
      {
        heading: 'Nautilus Shell Villas',
        description:
          'Build comfortable shell cottages for your whales. Each resident pays weekly rent and utility bills based on their house tier and profession income.',
        tips: [
          'Happy housed whales gain mood boosts, breed pearls, and protect the cove from marauding sharks.',
        ],
      },
      {
        heading: 'Evictions & The Reef',
        description:
          'Whales delinquent on rent for more than 3 cycles are evicted to The Reef and become homeless. As pod caretaker, you can grant Debt Pardons to restore their dignity.',
        tips: [
          'Pardoned whales receive a mood reset to 100% and eagerly rejoin the pod workforce.',
        ],
      },
    ],
  },
  {
    id: 'education_careers',
    number: 6,
    title: 'Higher Education & Careers',
    subtitle: 'Certify whales as Doctors, Bankers, Shopkeepers, and Miners',
    icon: '🎓',
    rewardCoins: 25,
    sections: [
      {
        heading: 'Whale College Degrees',
        description:
          'Enroll whales in Whale College to unlock powerful pod-wide economic and health perks. As their level rises (up to Level 5), their profession benefits multiply.',
        tips: [
          'Doctor: Automatically cures sickness and heals sick pod members across the cove.',
          'Banker: Earns compound interest on savings and accelerates pod financial growth.',
          'Shopkeeper: Generates passive coin revenue directly into your player treasury.',
          'Miner: Doubles gem mining yield from seabed nodes.',
        ],
      },
    ],
  },
  {
    id: 'casino_feuds',
    number: 7,
    title: 'Love, High-Stakes Casino & Feuds',
    subtitle: 'Whale matrimony, 50/50 casino dice rolls, and dramatic domestic feuds',
    icon: '🎰',
    rewardCoins: 25,
    sections: [
      {
        heading: 'The Sunken Casino & 50/50 Win Rate',
        description:
          'Pod members can test their fortune at The Sunken Casino. Lavish whales bet 50% to 100% of their wallet (or go All In!), while frugal whales only risk loose pocket change. Win rate is strictly 50/50!',
        tips: [
          'When high-roller whales hit the jackpot, celebratory champagne plankton alerts trigger.',
        ],
      },
      {
        heading: 'Lost the House & Domestic Feuds',
        description:
          'If a married whale gambles away their entire savings and loses the house, a bitter domestic feud erupts! Spouses throw their luggage into the trench, and both whales become clinically depressed.',
        tips: [
          'Enter Couples Therapy to mediate the dispute, heal their depression, and restore +4 Bond Points!',
        ],
      },
    ],
  },
  {
    id: 'architect_3d',
    number: 8,
    title: 'Seabed Architect & 3D Models',
    subtitle: 'Snap-place underwater scenery and load custom 3D Fish GLBs',
    icon: '🏗️',
    rewardCoins: 25,
    sections: [
      {
        heading: 'World Architect Snap Grid',
        description:
          'Activate the Seabed World Architect to snap-place Nautilus cottages, amber kelp groves, brain corals, and shipwrecks directly onto floating preset shapes or seabed terrain.',
        tips: [
          'Press R to rotate items by 45 degrees, G to toggle grid snapping, or Esc to exit.',
          'Click "Recommended" (or press P) to instantly auto-arrange an idyllic marine layout, or "Reset / Start Over" to clear the seabed to a blank canvas.',
        ],
      },
      {
        heading: '3D Custom Model Manager & Expeditions',
        description:
          'Use the 3D Model Manager to inject baked Clownfish, Azure Blue Tang, and Imperial Koi GLBs with binary IndexedDB persistence. Enlist pod explorers on Shipwreck Expeditions for rare artifacts!',
        tips: [
          'All placed items and custom models persist across browser sessions automatically.',
        ],
      },
    ],
  },
];

const CLAIMED_STEPS_STORAGE = 'whale_cove_tutorial_claimed_chapters_v1';
const GRAND_BONUS_STORAGE = 'whale_cove_tutorial_grand_bonus_claimed_v1';

interface StarterTutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEarnCoins: (amount: number, reason: string) => void;
  onCallOreo: () => void;
  onPetOreo: () => void;
  onOpenQuests?: () => void;
  playerCoins: number;
}

export const StarterTutorialModal: React.FC<StarterTutorialModalProps> = ({
  isOpen,
  onClose,
  onEarnCoins,
  onCallOreo,
  onPetOreo,
  onOpenQuests,
  playerCoins,
}) => {
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [claimedChapters, setClaimedChapters] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(CLAIMED_STEPS_STORAGE);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [grandBonusClaimed, setGrandBonusClaimed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(GRAND_BONUS_STORAGE) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CLAIMED_STEPS_STORAGE, JSON.stringify(claimedChapters));
    } catch {}
  }, [claimedChapters]);

  useEffect(() => {
    try {
      localStorage.setItem(GRAND_BONUS_STORAGE, String(grandBonusClaimed));
    } catch {}
  }, [grandBonusClaimed]);

  if (!isOpen) return null;

  const currentChapter = TUTORIAL_CHAPTERS[activeChapterIdx];
  const isCurrentClaimed = claimedChapters.includes(currentChapter.id);
  const allChaptersClaimed =
    TUTORIAL_CHAPTERS.length > 0 &&
    TUTORIAL_CHAPTERS.every((ch) => claimedChapters.includes(ch.id));

  const handleClaimChapterReward = (ch: TutorialChapter) => {
    if (claimedChapters.includes(ch.id)) return;
    soundManager.playPokemonVictoryFanfare();
    setClaimedChapters((prev) => [...prev, ch.id]);
    onEarnCoins(ch.rewardCoins, `Completed Tutorial Chapter: ${ch.title}`);
  };

  const handleClaimGrandBonus = () => {
    if (grandBonusClaimed || !allChaptersClaimed) return;
    soundManager.playLevelUpFanfare();
    setGrandBonusClaimed(true);
    onEarnCoins(100, 'Master Marine Biologist Diploma - All Tutorial Chapters Completed!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 select-none">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl text-white shadow-2xl shadow-sky-950/80 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 border border-sky-400/30 flex items-center justify-center text-lg">
              📘
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-100 tracking-wide">
                  Whale Cove Starter Tutorial & Field Guide
                </h2>
                <span className="text-[10px] font-mono font-bold text-amber-300 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded-full">
                  Earn Up to 300 Coins
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium">
                Learn every game mechanic, practice in real time, and earn coin rewards for your pod!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-amber-300">
              <Coins size={13} className="text-amber-400" />
              <span>{playerCoins} Coins</span>
            </div>
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition cursor-pointer"
              title="Close (Esc)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Main Body: Two-Column Layout */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          {/* Left Column: Chapters Navigation List */}
          <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-950/40 p-2.5 overflow-y-auto space-y-1 shrink-0">
            <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>Chapters ({claimedChapters.length}/{TUTORIAL_CHAPTERS.length})</span>
              <span className="text-amber-400 font-mono">+{TUTORIAL_CHAPTERS.length * 25 + 100} Coins</span>
            </div>

            {TUTORIAL_CHAPTERS.map((ch, idx) => {
              const isClaimed = claimedChapters.includes(ch.id);
              const isActive = idx === activeChapterIdx;

              return (
                <button
                  key={ch.id}
                  onClick={() => {
                    soundManager.playBubble();
                    setActiveChapterIdx(idx);
                  }}
                  className={`w-full text-left p-2.5 rounded-xl transition flex items-center gap-2.5 cursor-pointer text-xs ${
                    isActive
                      ? 'bg-sky-600/20 border border-sky-400/40 text-white font-bold'
                      : 'hover:bg-slate-800/60 border border-transparent text-slate-300'
                  }`}
                >
                  <span className="text-base shrink-0">{ch.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="truncate">{ch.title}</span>
                      {isClaimed ? (
                        <CheckCircle2 size={13} className="text-emerald-400 shrink-0 ml-1" />
                      ) : (
                        <span className="text-[10px] font-mono text-amber-300 shrink-0 ml-1">
                          +25
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Grand Diploma Bonus Button */}
            <div className="pt-2 border-t border-slate-800">
              <div
                className={`p-2.5 rounded-xl border flex flex-col gap-1.5 transition ${
                  grandBonusClaimed
                    ? 'bg-slate-900/60 border-slate-800 opacity-70'
                    : allChaptersClaimed
                    ? 'bg-amber-950/40 border-amber-500/50 shadow-md shadow-amber-950/50'
                    : 'bg-slate-900/40 border-slate-800/80'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-300 flex items-center gap-1">
                    <span>🎓</span> Master Diploma
                  </span>
                  <span className="text-[10px] font-mono text-amber-400 font-bold">+100 Coins</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-tight">
                  Complete all 8 tutorial chapters to claim the Grand Bonus!
                </p>
                {grandBonusClaimed ? (
                  <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1 mt-0.5">
                    <CheckCircle2 size={12} /> Claimed Grand Bonus!
                  </span>
                ) : allChaptersClaimed ? (
                  <button
                    onClick={handleClaimGrandBonus}
                    className="mt-1 w-full py-1.5 px-2 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-[11px] rounded-lg shadow-md cursor-pointer transition transform active:scale-95"
                  >
                    CLAIM +100 COINS!
                  </button>
                ) : (
                  <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden border border-slate-800 mt-1">
                    <div
                      className="h-full bg-amber-400 transition-all duration-300"
                      style={{
                        width: `${(claimedChapters.length / TUTORIAL_CHAPTERS.length) * 100}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Active Chapter Content */}
          <div className="flex-1 flex flex-col p-4 sm:p-5 overflow-y-auto min-h-0 space-y-4">
            {/* Chapter Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-center text-2xl shrink-0 shadow-inner">
                  {currentChapter.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 bg-sky-950/60 border border-sky-500/30 px-2 py-0.5 rounded-md">
                      Chapter {currentChapter.number} of {TUTORIAL_CHAPTERS.length}
                    </span>
                    {isCurrentClaimed && (
                      <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 size={12} /> Completed
                      </span>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white mt-1">
                    {currentChapter.title}
                  </h3>
                  <p className="text-xs text-slate-300 font-medium">
                    {currentChapter.subtitle}
                  </p>
                </div>
              </div>

              {/* Claim Reward Button */}
              <div>
                {isCurrentClaimed ? (
                  <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700 flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-400" />
                    <span>+25 Claimed</span>
                  </span>
                ) : (
                  <button
                    onClick={() => handleClaimChapterReward(currentChapter)}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 shadow-lg shadow-amber-950/60 flex items-center gap-1.5 transition transform active:scale-95 cursor-pointer animate-pulse"
                  >
                    <Coins size={14} className="text-slate-950" />
                    <span>Complete & Claim +25 Coins</span>
                  </button>
                )}
              </div>
            </div>

            {/* Sections */}
            <div className="space-y-3.5 text-xs">
              {currentChapter.sections.map((sec, sIdx) => (
                <div
                  key={sIdx}
                  className="bg-slate-950/50 border border-slate-800 rounded-2xl p-3.5 space-y-2"
                >
                  <h4 className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                    <span>{sec.heading}</span>
                  </h4>
                  <p className="text-slate-300 leading-relaxed font-normal">
                    {sec.description}
                  </p>
                  {sec.tips && sec.tips.length > 0 && (
                    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-2.5 space-y-1 text-slate-400 text-[11px]">
                      {sec.tips.map((t, tIdx) => (
                        <div key={tIdx} className="flex items-start gap-1.5">
                          <span className="text-amber-400">💡</span>
                          <span>{t}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {/* Controls Mapping Table if provided */}
              {currentChapter.controlsGuide && (
                <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/50">
                  <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                    <Gamepad2 size={13} className="text-sky-400" />
                    <span>Quick Controls Reference</span>
                  </div>
                  <div className="divide-y divide-slate-800/80 text-[11px]">
                    {currentChapter.controlsGuide.map((cg, cgIdx) => (
                      <div
                        key={cgIdx}
                        className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-900/30"
                      >
                        <span className="font-semibold text-slate-200 min-w-28">{cg.action}</span>
                        <div className="flex items-center gap-3 text-[10px] font-mono">
                          <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700 text-sky-300">
                            ⌨️ {cg.keyboard}
                          </span>
                          <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700 text-emerald-300">
                            🎮 {cg.xbox}
                          </span>
                          <span className="bg-slate-900 px-2 py-0.5 rounded border border-slate-700 text-amber-300">
                            📱 {cg.touch}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Interactive Practice Action if relevant */}
              {currentChapter.id === 'companion' && (
                <div className="bg-sky-950/20 border border-sky-500/30 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Heart size={16} className="text-pink-400" />
                    <span className="text-[11px] text-sky-200 font-semibold">
                      Practice live companion interaction right now:
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        onPetOreo();
                        soundManager.playCuteCry();
                      }}
                      className="px-2.5 py-1 bg-pink-600 hover:bg-pink-500 text-white rounded-lg text-[11px] font-bold cursor-pointer transition"
                    >
                      🐾 Pet Oreo
                    </button>
                    <button
                      onClick={() => {
                        onCallOreo();
                        soundManager.playHappyWhaleCry();
                      }}
                      className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-[11px] font-bold cursor-pointer transition"
                    >
                      🎶 Call Oreo
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Chapter Navigation Pager */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between mt-auto">
              <button
                disabled={activeChapterIdx === 0}
                onClick={() => {
                  soundManager.playBubble();
                  setActiveChapterIdx((prev) => Math.max(0, prev - 1));
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
              >
                <ChevronLeft size={14} />
                <span>Previous</span>
              </button>

              <span className="text-[11px] text-slate-400 font-mono">
                {activeChapterIdx + 1} / {TUTORIAL_CHAPTERS.length}
              </span>

              {activeChapterIdx < TUTORIAL_CHAPTERS.length - 1 ? (
                <button
                  onClick={() => {
                    soundManager.playBubble();
                    setActiveChapterIdx((prev) => Math.min(TUTORIAL_CHAPTERS.length - 1, prev + 1));
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow transition cursor-pointer"
                >
                  <span>Next Chapter</span>
                  <ChevronRight size={14} />
                </button>
              ) : (
                <button
                  onClick={() => {
                    soundManager.playClick();
                    onClose();
                  }}
                  className="flex items-center gap-1 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition cursor-pointer"
                >
                  <span>Ready to Swim! 🌊</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
