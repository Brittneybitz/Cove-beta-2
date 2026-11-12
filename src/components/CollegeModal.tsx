import React from 'react';
import { CaughtCreature, ProfessionType } from '../types/game';
import {
  GraduationCap,
  Clock,
  Zap,
  BookOpen,
  Award,
  Sparkles,
  Shield,
  Coins,
  Heart,
  Hammer,
} from 'lucide-react';

interface CollegeModalProps {
  isOpen: boolean;
  onClose: () => void;
  roster: CaughtCreature[];
  onEnrollCollege: (whaleId: string, profession: ProfessionType) => void;
  onAccelerateCollege?: (whaleId: string) => void;
  playerCoins: number;
}

export interface CollegeProfessionDef {
  type: ProfessionType;
  name: string;
  icon: string;
  color: string;
  badgeColor: string;
  baseTuition: number;
  description: string;
  perkTitle: string;
  perkDescription: string;
}

export const COLLEGE_PROFESSIONS: CollegeProfessionDef[] = [
  {
    type: 'miner',
    name: 'Stone & Ore Miner',
    icon: '⛏️',
    color: 'border-amber-500/50 text-amber-300 bg-amber-950/30',
    badgeColor: 'bg-amber-900/60 text-amber-200 border-amber-500/40',
    baseTuition: 120,
    description: 'Advanced geoseismic drilling, crystal seam blasting, and bedrock excavation.',
    perkTitle: '10x HUGE Mining Production',
    perkDescription:
      'Multiplies all mining activities by 10x! Stone, geodes, iron, and abyssal gems yield 10x higher rewards.',
  },
  {
    type: 'banker',
    name: 'High-Seas Banker',
    icon: '🏦',
    color: 'border-indigo-500/50 text-indigo-300 bg-indigo-950/30',
    badgeColor: 'bg-indigo-900/60 text-indigo-200 border-indigo-500/40',
    baseTuition: 95,
    description: 'Low-interest marine mortgages, liquidity management, and wealth sheltering.',
    perkTitle: 'Slower Interest Rate on Debt',
    perkDescription:
      'Bankers incur a fraction of standard interest when in debt (1%-3% vs 18%). Pod members also receive debt protection.',
  },
  {
    type: 'doctor',
    name: 'Marine Physician',
    icon: '🩺',
    color: 'border-emerald-500/50 text-emerald-300 bg-emerald-950/30',
    badgeColor: 'bg-emerald-900/60 text-emerald-200 border-emerald-500/40',
    baseTuition: 80,
    description: 'Pharmacology, trauma surgery, oceanic botany, and infirmary rescue protocols.',
    perkTitle: 'Finds Healing Items & Cures Pod',
    perkDescription:
      'Discovers and synthesizes Ocean Medicine 💊. Has a 50% passive chance to heal sick, cold, or injured pod whales.',
  },
  {
    type: 'shopkeeper',
    name: 'Boutique Merchant',
    icon: '🏪',
    color: 'border-cyan-500/50 text-cyan-300 bg-cyan-950/30',
    badgeColor: 'bg-cyan-900/60 text-cyan-200 border-cyan-500/40',
    baseTuition: 60,
    description: 'Wholesale seashell commerce, luxury supply chains, and customer negotiation.',
    perkTitle: 'Storewide Shop Discounts',
    perkDescription:
      'Grants up to a 50% discount on all purchases at the Cove Shop (15% to 50% scaling by degree level).',
  },
];

export const getCollegeTuitionCost = (profession: ProfessionType, currentLevel: number): number => {
  const prof = COLLEGE_PROFESSIONS.find((p) => p.type === profession);
  const base = prof ? prof.baseTuition : 60;
  const targetLevel = Math.min(5, Math.max(1, currentLevel + 1));
  return Math.round(base * (1 + (targetLevel - 1) * 0.35));
};

export const getLevelTitle = (lvl: number): string => {
  switch (lvl) {
    case 1:
      return 'Freshman (Lv.1)';
    case 2:
      return 'Sophomore (Lv.2)';
    case 3:
      return 'Junior (Lv.3)';
    case 4:
      return 'Senior (Lv.4)';
    case 5:
      return 'Ph.D / Master (Lv.5)';
    default:
      return `Lv.${lvl}`;
  }
};

export const CollegeModal: React.FC<CollegeModalProps> = ({
  isOpen,
  onClose,
  roster,
  onEnrollCollege,
  onAccelerateCollege,
  playerCoins,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900/98 border border-indigo-500/50 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-700/80 bg-slate-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-2xl shadow-inner">
              🎓
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-indigo-300">
                  Whale Cove Institute of Higher Learning
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-200 border border-indigo-500/40 font-mono font-bold">
                  5 Degree Levels
                </span>
              </div>
              <p className="text-xs text-slate-400">
                1-day timed college degrees with specialized career perks: 10x Mining, Lower Debt Interest, Healing & Discounts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-700 transition cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Scholarship Balance & Guidelines */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gradient-to-r from-indigo-950/60 via-slate-900 to-indigo-950/60 border border-indigo-500/40 rounded-2xl shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-2xl border border-amber-500/30">
                🪙
              </div>
              <div>
                <span className="font-bold text-sm text-indigo-200">
                  Player Scholarship Endowment Fund
                </span>
                <p className="text-xs text-slate-400">
                  College takes 1 in-game day (60s timer) per degree level. Advance through all 5 levels to unlock maximum perk potency!
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block uppercase font-mono">Available Balance</span>
              <span className="text-xl sm:text-2xl font-black text-amber-400 font-mono">
                {playerCoins} 🪙
              </span>
            </div>
          </div>

          {/* Profession Perk Cards Grid */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Award size={14} className="text-indigo-400" />
              <span>Vocational Career Degrees & Perks</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {COLLEGE_PROFESSIONS.map((prof) => (
                <div
                  key={prof.type}
                  className={`p-3.5 rounded-2xl border flex flex-col justify-between shadow-md transition-all hover:scale-[1.01] ${prof.color}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{prof.icon}</span>
                        <h4 className="font-bold text-sm text-white">{prof.name}</h4>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900/90 text-amber-300 border border-slate-700 font-mono">
                        Base {prof.baseTuition}🪙
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed mb-3">
                      {prof.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-700/60 text-xs">
                    <span className="font-bold text-amber-300 block mb-0.5 flex items-center gap-1">
                      <Sparkles size={12} />
                      {prof.perkTitle}
                    </span>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {prof.perkDescription}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Whales Enrollment Registry */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <BookOpen size={14} className="text-indigo-400" />
                <span>Whale Student Roster ({roster.length} Whales)</span>
              </span>
              <span className="text-[11px] text-slate-400 font-normal">
                Select a degree to enroll or advance level
              </span>
            </h3>

            <div className="space-y-3">
              {roster.map((whale) => {
                const career = whale.career || { profession: 'unemployed', level: 0 };
                const isEnrolled = !!career.collegeEnrolled;
                const timerLeft = career.collegeTimer || 0;
                const totalTimer = career.collegeTotalTime || 60;
                const progressPct = Math.max(0, Math.min(100, Math.round(((totalTimer - timerLeft) / totalTimer) * 100)));
                const currentProf = career.profession;
                const currentLevel = career.level || 0;
                const targetProf = career.targetProfession || currentProf;

                return (
                  <div
                    key={whale.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isEnrolled
                        ? 'bg-gradient-to-r from-indigo-950/80 via-slate-900 to-indigo-950/80 border-indigo-400/80 shadow-lg'
                        : currentLevel >= 5
                        ? 'bg-slate-900/90 border-amber-500/40 shadow-sm'
                        : 'bg-slate-800/80 border-slate-700 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {/* Whale Identity */}
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-950/80 border border-indigo-500/40 flex items-center justify-center text-3xl shrink-0 shadow-inner">
                          🐋
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-base text-white">{whale.name}</h4>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 text-cyan-300 font-mono border border-slate-700">
                              Whale Lv.{whale.level}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 font-semibold border border-purple-800/50 capitalize">
                              {whale.personality}
                            </span>
                            {currentLevel > 0 && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950 text-amber-300 font-bold border border-amber-500/50 flex items-center gap-1">
                                <GraduationCap size={12} />
                                {getLevelTitle(currentLevel)}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            Current Profession:{' '}
                            <strong className="text-slate-200 capitalize">
                              {currentProf === 'unemployed' ? 'Unenrolled Swimmer' : currentProf}
                            </strong>{' '}
                            • College Degree: <strong>{currentLevel}/5 Levels</strong>
                          </p>
                        </div>
                      </div>

                      {/* Active Classroom Timer Status */}
                      {isEnrolled && (
                        <div className="flex items-center gap-2 bg-indigo-900/40 border border-indigo-400/50 px-3.5 py-2 rounded-xl shadow-md">
                          <Clock size={16} className="text-indigo-300 animate-spin" />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-indigo-200">
                                In Class ({targetProf.toUpperCase()}):
                              </span>
                              <span className="font-mono text-xs font-bold text-amber-300">
                                {timerLeft}s remaining
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 block">
                              1-Day Academic Term in progress
                            </span>
                          </div>
                          {onAccelerateCollege && (
                            <button
                              onClick={() => onAccelerateCollege(whale.id)}
                              className="ml-2 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] flex items-center gap-1 transition cursor-pointer shadow"
                              title="Attend intensive study session to speed up graduation by 15s"
                            >
                              <Zap size={12} fill="currentColor" />
                              <span>Study (-15s)</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Progress Bar for Active Class */}
                    {isEnrolled && (
                      <div className="mt-3 space-y-1">
                        <div className="flex justify-between text-[10px] text-indigo-300 font-mono">
                          <span>Semester Progress: {progressPct}%</span>
                          <span>Day 1 / 1</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-950 border border-indigo-500/40 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Degree Enrollment Action Buttons */}
                    <div className="mt-3 pt-3 border-t border-slate-700/60 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">
                        {currentLevel >= 5
                          ? '🌟 Master of Marine Arts & Sciences (Maximum College Level 5/5 Achieved)'
                          : isEnrolled
                          ? 'Classes currently in session. Awaiting diploma graduation...'
                          : 'Select a profession to advance to the next degree level (1-Day Timer):'}
                      </span>

                      <div className="flex items-center gap-2 flex-wrap">
                        {COLLEGE_PROFESSIONS.map((p) => {
                          const isSameProf = currentProf === p.type;
                          const nextLvl = isSameProf ? currentLevel + 1 : 1;
                          const isMastered = isSameProf && currentLevel >= 5;
                          const tuition = getCollegeTuitionCost(p.type, isSameProf ? currentLevel : 0);
                          const canAfford = playerCoins >= tuition;

                          if (isMastered) {
                            return (
                              <span
                                key={p.type}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1"
                              >
                                <span>{p.icon}</span>
                                <span>{p.name.split(' ')[0]} Master (Lv.5)</span>
                              </span>
                            );
                          }

                          return (
                            <button
                              key={p.type}
                              onClick={() => onEnrollCollege(whale.id, p.type)}
                              disabled={isEnrolled || !canAfford}
                              title={`${p.name} - Tuition: ${tuition} coins. Advance to Level ${nextLvl}/5`}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow ${
                                isEnrolled
                                  ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                                  : canAfford
                                  ? 'bg-slate-700 hover:bg-indigo-600 text-white border border-slate-600 hover:border-indigo-400'
                                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
                              }`}
                            >
                              <span>{p.icon}</span>
                              <span>
                                {isSameProf ? `Advance Lv.${nextLvl}` : `Enroll ${p.name.split(' ')[0]}`}
                              </span>
                              <span className="text-[10px] text-amber-300 font-mono">
                                ({tuition}🪙)
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-700/80 bg-slate-800/80 flex justify-between items-center text-xs text-slate-400 shrink-0">
          <span>
            💡 Whales earn higher wages and amplify their perks up to Level 5. College requires 1 in-game day to complete.
          </span>
          <button
            onClick={onClose}
            className="font-bold bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-xl transition cursor-pointer shadow-md"
          >
            Close College
          </button>
        </div>
      </div>
    </div>
  );
};
