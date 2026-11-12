import React, { useState, useEffect } from 'react';
import { CaughtCreature } from '../types/game';
import { soundManager } from '../audio/soundManager';
import {
  Gavel,
  Scale,
  Users,
  ShieldAlert,
  AlertTriangle,
  Lock,
  Unlock,
  Coins,
  ChevronRight,
  ZoomIn,
  Sparkles,
  HeartCrack,
} from 'lucide-react';

export interface CourtCaseData {
  offenderId: string;
  offenderName: string;
  offenderType: string;
  offenderSpecies: string;
  crimeTitle: string;
  crimeDescription: string;
  severity: 'minor' | 'major';
  jailSentenceDays: number;
  bailAmount: number;
  victimName?: string;
}

export const SAMPLE_WHALE_CRIMES: {
  title: string;
  desc: string;
  severity: 'minor' | 'major';
  sentenceDays: number;
  bailAmount: number;
}[] = [
  {
    title: 'Biting Hardworking Worker Whales',
    desc: 'Violently bit Barnaby the Beluga during a deep-sea quartz mining shift, causing injury and 15% loss of production.',
    severity: 'minor',
    sentenceDays: 5,
    bailAmount: 60,
  },
  {
    title: 'Public Intoxication & Coral Vandalism',
    desc: 'Consumed fermented sea grapes, spiraled chaotically through the shell suburbs, and knocked over three coral mailboxes.',
    severity: 'minor',
    sentenceDays: 5,
    bailAmount: 50,
  },
  {
    title: 'Extortion of Minnow School Lunch Snacks',
    desc: 'Shook down a school of nursery minnows for lunch coins and illegal glow kelp snacks behind the kelp beds.',
    severity: 'minor',
    sentenceDays: 5,
    bailAmount: 70,
  },
  {
    title: 'Unlawful Midnight Tail-Slapping',
    desc: 'Deliberately hydro-cannon tail-slapped sleeping senior whales in the quiet sanctuary lagoon at 2:00 AM.',
    severity: 'minor',
    sentenceDays: 5,
    bailAmount: 55,
  },
  {
    title: 'Aggravated Assault on Whale Navy Patrol',
    desc: 'Rammed the coastal navy barricades in an aggressive fury and bit the chief defense patrol lieutenant.',
    severity: 'major',
    sentenceDays: 7,
    bailAmount: 130,
  },
  {
    title: 'Grand Pearl Theft & Mortgage Fraud',
    desc: 'Forged deed to Nautilus Penthouse #4 and attempted to flee toward the Outer Reef with a treasure chest of black pearls.',
    severity: 'major',
    sentenceDays: 7,
    bailAmount: 150,
  },
];

interface WhaleCourtModalProps {
  isOpen: boolean;
  onClose: () => void;
  caseData: CourtCaseData | null;
  roster: CaughtCreature[];
  playerCoins: number;
  onSendToJail: (
    offenderId: string,
    days: number,
    crime: string,
    severity: 'minor' | 'major',
    bail: number
  ) => void;
  onBailoutMan: (offenderId: string, bailAmount: number) => void;
  onOpenJail?: () => void;
}

export const WhaleCourtModal: React.FC<WhaleCourtModalProps> = ({
  isOpen,
  onClose,
  caseData,
  roster,
  playerCoins,
  onSendToJail,
  onBailoutMan,
  onOpenJail,
}) => {
  // Cutscene step: 0 = Opening & Jury, 1 = Reading Charges, 2 = Jury Deliberation, 3 = Zoom in on Criminal, 4 = Verdict & Sentencing
  const [cutsceneStep, setCutsceneStep] = useState<number>(0);
  const [isZoomedIn, setIsZoomedIn] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setCutsceneStep(0);
      setIsZoomedIn(false);
      soundManager.playAttackCrash(); // Gavel strike sound
    }
  }, [isOpen]);

  if (!isOpen || !caseData) return null;

  const offender = roster.find((w) => w.id === caseData.offenderId);
  const offenderName = offender?.nickname || offender?.name || caseData.offenderName;

  // Select 3 to 4 non-offender whales from pod to serve as the Jury of Whales
  const juryWhales = roster.filter((w) => w.id !== caseData.offenderId).slice(0, 4);

  const handleNextStep = () => {
    const next = cutsceneStep + 1;
    setCutsceneStep(next);
    if (next === 3) {
      setIsZoomedIn(true);
      soundManager.playAngryCry();
    } else {
      soundManager.playClick();
    }
    if (next === 4) {
      soundManager.playCourtGavel(); // Final gavel verdict slam!
    }
  };

  const handleDirectBail = () => {
    onBailoutMan(caseData.offenderId, caseData.bailAmount);
    onClose();
  };

  const handleRemandToJail = () => {
    soundManager.playJailSiren();
    onSendToJail(
      caseData.offenderId,
      caseData.jailSentenceDays,
      caseData.crimeTitle,
      caseData.severity,
      caseData.bailAmount
    );
    onClose();
    if (onOpenJail) onOpenJail();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/90 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-950 border-2 border-amber-600/70 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden relative">
        {/* Top Court Banner */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-950/80 via-slate-900 to-amber-950/80 border-b border-amber-600/50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-2xl shadow-inner animate-bounce">
              ⚖️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-amber-300 uppercase tracking-wide">
                  High-Seas Whale Court
                </h2>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-500/50 font-bold uppercase">
                  Criminal Proceedings
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Presided by Chief Justice Barnacle • Trial by Jury of Fellow Pod Whales
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Main Cutscene Stage */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Courtroom Bench & Judge */}
          <div className="bg-slate-900/90 border border-amber-700/60 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-lg relative overflow-hidden">
            <div className="flex items-center gap-3 z-10">
              <div className="w-14 h-14 rounded-2xl bg-amber-950/80 border border-amber-500/50 flex items-center justify-center text-4xl shadow-inner">
                🐋⚖️
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">
                  The Honorable Bench
                </span>
                <h3 className="font-bold text-base text-amber-200">Chief Justice Barnacle Rex</h3>
                <p className="text-xs text-slate-300 italic">
                  "Order! Order in the aquatic court! The jury will hear the state's evidence."
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 z-10">
              <span className="text-xs bg-slate-950/80 text-amber-300 font-mono px-3 py-1.5 rounded-xl border border-amber-600/40 font-bold">
                Case #{Math.floor(Math.random() * 800 + 100)}: {caseData.crimeTitle}
              </span>
            </div>
          </div>

          {/* JURY OF YOUR WHALES SECTION */}
          <div className="bg-slate-900/70 border border-slate-700 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Users size={14} className="text-sky-400" />
                <span>Jury Box: Sworn Pod Members ({juryWhales.length} Jurors)</span>
              </h4>
              <span className="text-[10px] text-slate-400 font-mono">Deliberating guilt</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {juryWhales.map((juror, idx) => (
                <div
                  key={juror.id}
                  className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 flex items-center gap-2.5"
                >
                  <span className="text-2xl">🐳</span>
                  <div className="min-w-0">
                    <span className="text-[10px] text-sky-400 font-bold block truncate">
                      Juror #{idx + 1}: {juror.nickname}
                    </span>
                    <span className="text-[9px] text-slate-400 truncate block">
                      {juror.personality} nature
                    </span>
                  </div>
                </div>
              ))}
              {juryWhales.length === 0 && (
                <div className="text-xs text-slate-500 italic col-span-4 py-2">
                  No other pod whales found. Appointed public defender fish are observing the trial.
                </div>
              )}
            </div>
          </div>

          {/* DEFENDANT SPOTLIGHT & DRAMATIC ZOOM-IN ON CRIMINAL OFFENDER */}
          <div
            className={`border-2 rounded-3xl p-5 transition-all duration-700 relative overflow-hidden ${
              isZoomedIn
                ? 'bg-rose-950/70 border-rose-500 ring-4 ring-rose-500/50 scale-[1.02] shadow-2xl'
                : 'bg-slate-900/80 border-slate-700'
            }`}
          >
            {isZoomedIn && (
              <div className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white font-black text-[10px] animate-pulse tracking-wider">
                <ZoomIn size={12} />
                <span>ZOOM IN ON ACCUSED CRIMINAL</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-5">
              {/* Accused Whale Mugshot / Spotlight Frame */}
              <div className="relative group shrink-0">
                <div
                  className={`w-24 h-24 sm:w-28 sm:h-28 rounded-3xl flex items-center justify-center text-6xl shadow-2xl transition-all duration-500 border-2 ${
                    isZoomedIn
                      ? 'bg-gradient-to-b from-rose-900 to-black border-rose-400 scale-110 shadow-rose-900/80 ring-4 ring-rose-500/60'
                      : 'bg-slate-950 border-slate-700'
                  }`}
                >
                  🦈
                </div>
                <span className="absolute -bottom-2 inset-x-0 mx-auto w-max text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-500">
                  DEFENDANT
                </span>
              </div>

              {/* Crime Rap Sheet */}
              <div className="space-y-1.5 text-center sm:text-left flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h3 className="font-black text-xl text-white">{offenderName}</h3>
                  <span
                    className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase border ${
                      caseData.severity === 'major'
                        ? 'bg-rose-950 text-rose-300 border-rose-500 animate-pulse'
                        : 'bg-amber-950 text-amber-300 border-amber-500'
                    }`}
                  >
                    {caseData.severity === 'major' ? '🚨 Major Felony' : '⚠️ Misdemeanor Outburst'}
                  </span>
                </div>

                <p className="text-sm font-bold text-amber-300">{caseData.crimeTitle}</p>
                <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  {caseData.crimeDescription}
                </p>

                {isZoomedIn && (
                  <div className="pt-2 text-xs italic text-rose-300 flex items-center justify-center sm:justify-start gap-1 font-semibold">
                    <span>*Angry blowhole spray and erratic defensive clicks echoing through the courtroom*</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* CUTSCENE DIALOGUE / PROCEEDINGS PHASES */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-bold uppercase tracking-wider text-amber-400">
                Trial Cutscene Phase {cutsceneStep + 1} of 5
              </span>
              <span className="text-[11px] font-mono">
                {cutsceneStep === 0
                  ? 'Opening Session'
                  : cutsceneStep === 1
                  ? 'Charges Read'
                  : cutsceneStep === 2
                  ? 'Jury Debates'
                  : cutsceneStep === 3
                  ? 'Offender Zoom-In'
                  : 'Verdict & Bailout'}
              </span>
            </div>

            {/* Cutscene Speech Bubble */}
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm leading-relaxed min-h-[64px] flex items-center">
              {cutsceneStep === 0 && (
                <p className="text-slate-200">
                  🔔 <strong>Bailiff Whale:</strong> "All rise for the High-Seas Whale Court! Today we examine charges brought against <strong>{offenderName}</strong> for aggressive disruptions in the sanctuary."
                </p>
              )}
              {cutsceneStep === 1 && (
                <p className="text-amber-200">
                  📜 <strong>Prosecutor Orca:</strong> "Your Honor and members of the jury, the evidence is overwhelming. The defendant committed: <em>'{caseData.crimeTitle}'</em>. This aggressive outburst cannot stand!"
                </p>
              )}
              {cutsceneStep === 2 && (
                <p className="text-sky-200">
                  💬 <strong>Jury Foreman:</strong> "We have reviewed the incident! The defendant has been stressed, but biting fellow worker whales crosses the line! The jury is reaching consensus."
                </p>
              )}
              {cutsceneStep === 3 && (
                <p className="text-rose-200">
                  👁️ <strong>Camera Zooms onto {offenderName}:</strong> The defendant glares defensively at the jury box. "I was stressed from unpaid shell rent and bad kelp! I'll do it again if provoked!"
                </p>
              )}
              {cutsceneStep === 4 && (
                <p className="text-emerald-300 font-bold">
                  ⚖️ <strong>Chief Justice Barnacle *GAVEL SLAMS*:</strong> "The jury finds {offenderName} GUILTY! Sentenced to {caseData.jailSentenceDays} days in Whale Jail. {caseData.severity === 'minor' ? 'Eligible for "FREE MY MAN" bail!' : 'Major offense: Must serve sentence or seek prison rehab!'}"
                </p>
              )}
            </div>

            {/* Next Cutscene Step Button */}
            {cutsceneStep < 4 && (
              <div className="flex justify-end pt-1">
                <button
                  onClick={handleNextStep}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-lg"
                >
                  <span>{cutsceneStep === 2 ? 'Zoom in on Criminal' : 'Next Court Argument'}</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>

          {/* FINAL VERDICT ACTION PANEL (Step 4) */}
          {cutsceneStep === 4 && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/60 via-slate-900 to-amber-950/60 border-2 border-amber-500/60 space-y-3 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-black text-sm text-amber-200">Sentence Handed Down</h4>
                  <p className="text-xs text-slate-300">
                    Whale Jail Sentence: <strong>{caseData.jailSentenceDays} Days</strong> • Bail Amount: <strong>{caseData.bailAmount} 🪙</strong>
                  </p>
                </div>
                <div className="text-right text-xs">
                  <span className="text-slate-400 block font-mono">Your Coin Purse:</span>
                  <span className="font-black text-amber-400 font-mono text-sm">{playerCoins} 🪙</span>
                </div>
              </div>

              {/* Action Buttons: FREE MY MAN or Remand to Jail */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {/* FREE MY MAN BUTTON */}
                {caseData.severity === 'minor' ? (
                  <button
                    onClick={handleDirectBail}
                    disabled={playerCoins < caseData.bailAmount}
                    className={`h-11 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-lg ${
                      playerCoins >= caseData.bailAmount
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white animate-pulse'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Unlock size={16} />
                    <span>FREE MY MAN! (Pay {caseData.bailAmount}🪙 Bail)</span>
                  </button>
                ) : (
                  <button
                    onClick={handleDirectBail}
                    disabled={playerCoins < caseData.bailAmount}
                    className={`h-11 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-lg ${
                      playerCoins >= caseData.bailAmount
                        ? 'bg-amber-600 hover:bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Unlock size={16} />
                    <span>Post High-Bail Bond ({caseData.bailAmount}🪙)</span>
                  </button>
                )}

                {/* REMAND TO JAIL BUTTON */}
                <button
                  onClick={handleRemandToJail}
                  className="h-11 px-4 rounded-xl font-black text-xs bg-rose-700 hover:bg-rose-600 text-white flex items-center justify-center gap-2 transition cursor-pointer shadow-lg"
                >
                  <Lock size={16} />
                  <span>Send to Whale Jail ({caseData.jailSentenceDays} Days)</span>
                </button>
              </div>

              <p className="text-[10px] text-slate-400 text-center pt-1">
                💡 In Whale Jail, inmates have a chance of seeking rehab to permanently strengthen stats and clear negative conditions like alcoholism!
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-900/90 flex justify-between items-center text-xs text-slate-400 shrink-0">
          <span>⚖️ Whale Court convenes whenever aggressive whales disturb sanctuary harmony (30% chance).</span>
          <button
            onClick={onClose}
            className="font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl transition cursor-pointer"
          >
            Dismiss Court
          </button>
        </div>
      </div>
    </div>
  );
};
