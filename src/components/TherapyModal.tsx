import React, { useState } from 'react';
import { CaughtCreature } from '../types/game';
import { DramaEvent } from './DramaNotificationModal';

interface TherapyModalProps {
  isOpen: boolean;
  onClose: () => void;
  roster: CaughtCreature[];
  onMarryWhales: (idA: string, idB: string) => void;
  onDivorceWhales: (idA: string, idB: string) => void;
  onMediateCouples: (idA: string, idB: string, outcome: 'reconcile' | 'divorce') => void;
  onSimulateGamble?: (whaleId: string) => void;
  dramaFeed?: DramaEvent[];
}

export const TherapyModal: React.FC<TherapyModalProps> = ({
  isOpen,
  onClose,
  roster,
  onMarryWhales,
  onDivorceWhales,
  onMediateCouples,
  onSimulateGamble,
  dramaFeed = [],
}) => {
  const [selectedCouple, setSelectedCouple] = useState<{ idA: string; idB: string } | null>(null);
  const [divorceConfirmStep, setDivorceConfirmStep] = useState<number>(0);
  const [mediationDialogue, setMediationDialogue] = useState<string[]>([]);
  const [isSessionActive, setIsSessionActive] = useState<boolean>(false);

  // Matchmaking selection
  const [marryA, setMarryA] = useState<string>('');
  const [marryB, setMarryB] = useState<string>('');

  if (!isOpen) return null;

  // Find married couples
  const couples: { whaleA: CaughtCreature; whaleB: CaughtCreature }[] = [];
  const processed = new Set<string>();

  roster.forEach((whale) => {
    if (whale.social.marriedToId && !processed.has(whale.id)) {
      const spouse = roster.find((r) => r.id === whale.social.marriedToId);
      if (spouse) {
        couples.push({ whaleA: whale, whaleB: spouse });
        processed.add(whale.id);
        processed.add(spouse.id);
      }
    }
  });

  const startMediation = (whaleA: CaughtCreature, whaleB: CaughtCreature) => {
    setSelectedCouple({ idA: whaleA.id, idB: whaleB.id });
    setIsSessionActive(true);
    setDivorceConfirmStep(0);

    const issues: string[] = [];

    const isFeuding =
      whaleA.social.feudingWithId === whaleB.id || whaleB.social.feudingWithId === whaleA.id;

    if (isFeuding) {
      issues.push(
        `🚨 Dr. Fin: "EMERGENCY DOMESTIC CRISIS! We have an acute domestic feud on our hands. One of you gambled away the family treasury at the casino, lost the house deed, and both of you are severely depressed!"`
      );

      const gambler = whaleA.personality === 'lavish' ? whaleA : whaleB;
      const spouse = gambler === whaleA ? whaleB : whaleA;

      issues.push(
        `${gambler.name}: "I swear I was one spin away from breaking the reef bank! The odds were 50/50!"`
      );
      issues.push(
        `${spouse.name}: "50/50?! You bet our shell cottage on a clownfish's poker tip! I threw your luggage into the abyss!"`
      );
      issues.push(
        `Dr. Fin: "Both of you are suffering from severe acute depression as a result of this domestic feud. Let's work through this grief and rebuild trust."`
      );
    } else {
      if (whaleA.personality === 'lavish' || whaleB.personality === 'lavish') {
        issues.push(
          `Dr. Fin: "Welcome both of you. It appears lavish spending and late nights at the Coral Casino have put strain on your marriage."`
        );
      }
      if (whaleA.social.isCheating || whaleB.social.isCheating) {
        issues.push(
          `Dr. Fin: "We need to address the dolphin in the room: rumors of late-night swimming flings in the deep trench."`
        );
      } else {
        issues.push(
          `Dr. Fin: "Communication is breaking down over who forages the kelp and who cleans the shell cottage floor."`
        );
      }

      issues.push(
        `${whaleA.name}: "I just feel like my sonar signals aren't being heard! *dramatic whale click*"`
      );
      issues.push(
        `${whaleB.name}: "And I'm tired of working double shifts at the Stone Mine while you dance to Sandstorm!"`
      );
    }

    setMediationDialogue(issues);
  };

  const handleReconcile = () => {
    if (!selectedCouple) return;
    onMediateCouples(selectedCouple.idA, selectedCouple.idB, 'reconcile');
    setMediationDialogue((prev) => [
      ...prev,
      `🤝 Breakthrough! Both whales practiced deep breathing exercises, forgave the gambling losses, and agreed to split the utility bills evenly. Bond increased by +3, feud cleared, and depression healed! ✨`,
    ]);
    setTimeout(() => {
      setIsSessionActive(false);
      setSelectedCouple(null);
    }, 2500);
  };

  const handleDivorceClick = () => {
    if (divorceConfirmStep < 2) {
      setDivorceConfirmStep((prev) => prev + 1);
    } else {
      if (selectedCouple) {
        onDivorceWhales(selectedCouple.idA, selectedCouple.idB);
        setMediationDialogue((prev) => [
          ...prev,
          `💔 Divorce finalized! The shell house has been partitioned, alimony negotiated in squid treats, and both whales have regained independent bachelor status.`,
        ]);
        setTimeout(() => {
          setIsSessionActive(false);
          setSelectedCouple(null);
          setDivorceConfirmStep(0);
        }, 2500);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in select-none">
      <div className="bg-slate-900 border border-pink-500/40 rounded-3xl w-full max-w-4xl max-h-[88vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-700/80 bg-slate-850 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">❤️</span>
            <div>
              <h2 className="text-xl font-bold text-pink-400">Couples Therapy & Pod Drama</h2>
              <p className="text-xs text-slate-400">
                Resolve domestic disputes, mediate gambling fallouts, heal depression, or file for divorce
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

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Active Mediation Session */}
          {isSessionActive && selectedCouple && (
            <div className="p-5 rounded-2xl bg-gradient-to-b from-slate-800 to-slate-900 border-2 border-pink-500/50 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
                <span className="font-bold text-pink-300 flex items-center gap-2">
                  <span>🛋️</span> In Mediation with Dr. Fin
                </span>
                <span className="text-xs px-2.5 py-1 bg-pink-950 text-pink-300 rounded-full border border-pink-800/60 font-semibold">
                  Active Counseling
                </span>
              </div>

              <div className="space-y-2.5 max-h-56 overflow-y-auto bg-slate-950/60 p-4 rounded-xl border border-slate-800 text-sm">
                {mediationDialogue.map((line, idx) => (
                  <p key={idx} className="leading-relaxed text-slate-200">
                    {line}
                  </p>
                ))}
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={handleReconcile}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm rounded-xl transition flex-1 shadow-lg shadow-emerald-900/30 cursor-pointer"
                >
                  🤝 Forgive Gambling Losses & Reconcile (+3 Bond)
                </button>

                <button
                  onClick={handleDivorceClick}
                  className="px-4 py-2 bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs sm:text-sm rounded-xl transition shadow-lg shadow-rose-950/40 cursor-pointer"
                >
                  {divorceConfirmStep === 0 && '💔 File for Divorce (Click 1/3)'}
                  {divorceConfirmStep === 1 && '⚠️ Confirm Irreconcilable Differences? (Click 2/3)'}
                  {divorceConfirmStep === 2 && '🚨 FINAL CONFIRMATION: Sever Matrimony (Click 3/3)'}
                </button>
              </div>
            </div>
          )}

          {/* Married Whales Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
              <span>💍 Married Whale Couples ({couples.length})</span>
              <span className="text-[11px] font-normal text-slate-400">
                Gambling losses can trigger domestic feuds & depression
              </span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {couples.map(({ whaleA, whaleB }) => {
                const isFeuding =
                  whaleA.social.feudingWithId === whaleB.id || whaleB.social.feudingWithId === whaleA.id;
                const isDepressed = whaleA.status.isDepressed || whaleB.status.isDepressed;

                return (
                  <div
                    key={`${whaleA.id}-${whaleB.id}`}
                    className={`p-4 rounded-2xl border transition flex flex-col justify-between ${
                      isFeuding
                        ? 'bg-rose-950/30 border-rose-500/60 shadow-lg shadow-rose-950/30'
                        : 'bg-slate-800/70 border-slate-700/80 hover:border-pink-500/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-pink-300 text-sm flex items-center gap-1.5">
                          <span>{isFeuding ? '🥊' : '💍'}</span>
                          <span>
                            {whaleA.name} & {whaleB.name}
                          </span>
                        </span>
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full border font-semibold ${
                            isFeuding
                              ? 'bg-rose-950 text-rose-300 border-rose-500/50'
                              : 'bg-pink-950 text-pink-300 border-pink-800/40'
                          }`}
                        >
                          {isFeuding ? '🥊 Feuding!' : `Bond: ${whaleA.social.bondPoints}/10`}
                        </span>
                      </div>

                      <div className="text-xs text-slate-300 space-y-1.5">
                        <p>
                          <strong>{whaleA.name}</strong> ({whaleA.personality}) — Wallet: {whaleA.economy.wallet}🪙 | Mood: {whaleA.status.mood}%
                        </p>
                        <p>
                          <strong>{whaleB.name}</strong> ({whaleB.personality}) — Wallet: {whaleB.economy.wallet}🪙 | Mood: {whaleB.status.mood}%
                        </p>

                        {isFeuding && (
                          <div className="bg-rose-950/80 border border-rose-500/40 p-2 rounded-xl text-[11px] text-rose-200 mt-2 space-y-0.5">
                            <p className="font-bold">⚠️ Domestic Feud Active!</p>
                            <p className="italic">"{whaleA.social.feudReason || whaleB.social.feudReason || 'Furious over gambling debts & lost house!'}"</p>
                          </div>
                        )}

                        {isDepressed && (
                          <div className="bg-amber-950/60 border border-amber-500/30 p-2 rounded-xl text-[11px] text-amber-200 mt-1">
                            <span>😔 Depressed: </span>
                            <span className="italic">
                              {whaleA.status.depressionReason || whaleB.status.depressionReason || 'Heartbroken and homeless after catastrophic gambling loss.'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-700/60 flex items-center gap-2">
                      <button
                        onClick={() => startMediation(whaleA, whaleB)}
                        className={`w-full py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-md ${
                          isFeuding
                            ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                            : 'bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white'
                        }`}
                      >
                        <span>🛋️</span>
                        <span>{isFeuding ? 'Resolve Feud with Dr. Fin' : 'Enter Couples Therapy'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {couples.length === 0 && (
                <div className="col-span-2 text-center py-6 text-slate-500 italic bg-slate-950/30 rounded-2xl border border-slate-800">
                  No married whale couples yet. Matchmake two compatible whales below!
                </div>
              )}
            </div>
          </div>

          {/* Sunken Casino: High-Stakes Gambling Table (50/50 Chance) */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-950/30 via-slate-900 to-purple-950/30 border border-amber-500/40 space-y-3.5 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">🎰</span>
                <div>
                  <h3 className="text-sm font-bold text-amber-300">The Sunken Casino & Kelp Poker Table</h3>
                  <p className="text-[11px] text-slate-400">
                    Lavish whales love to gamble their fortune (50/50 odds). Losing it all triggers wife feuds & depression!
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
              {roster.map((whale) => {
                const isLavish = whale.personality === 'lavish';
                const isFrugal = whale.personality === 'frugal';

                return (
                  <div
                    key={whale.id}
                    className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-slate-100">{whale.name}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                            isLavish
                              ? 'bg-amber-950 text-amber-300 border border-amber-600/40'
                              : isFrugal
                              ? 'bg-cyan-950 text-cyan-300 border border-cyan-600/40'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {whale.personality}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Wallet: <strong className="text-amber-300">{whale.economy.wallet}🪙</strong>
                      </p>
                      {whale.social.marriedToId && (
                        <p className="text-[10px] text-pink-300">💍 Married</p>
                      )}
                    </div>

                    <button
                      onClick={() => onSimulateGamble?.(whale.id)}
                      disabled={whale.economy.wallet <= 0}
                      className="w-full py-1.5 px-2 bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold text-[11px] rounded-lg transition cursor-pointer shadow-sm flex items-center justify-center gap-1"
                      title={
                        whale.economy.wallet <= 0
                          ? 'Broke! Cannot gamble right now'
                          : `Roll dice for ${whale.name} (50/50 win/loss)`
                      }
                    >
                      <span>🎲</span>
                      <span>Roll Dice (50/50)</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Matchmaking Section */}
          <div className="p-5 rounded-2xl bg-slate-800/40 border border-slate-700/60 space-y-3">
            <h3 className="text-sm font-bold text-pink-300">💘 Whale Matchmaking & Nuptials</h3>
            <p className="text-xs text-slate-400">
              Select two unmarried whales to tie the knot. Married whales share shell cottages and gain joint income boosts.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={marryA}
                onChange={(e) => setMarryA(e.target.value)}
                className="bg-slate-900 text-xs text-slate-200 border border-slate-700 rounded-xl p-2.5 focus:outline-hidden focus:border-pink-400"
              >
                <option value="">-- Select First Whale --</option>
                {roster
                  .filter((w) => !w.social.marriedToId && w.id !== marryB)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.personality})
                    </option>
                  ))}
              </select>

              <select
                value={marryB}
                onChange={(e) => setMarryB(e.target.value)}
                className="bg-slate-900 text-xs text-slate-200 border border-slate-700 rounded-xl p-2.5 focus:outline-hidden focus:border-pink-400"
              >
                <option value="">-- Select Second Whale --</option>
                {roster
                  .filter((w) => !w.social.marriedToId && w.id !== marryA)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.personality})
                    </option>
                  ))}
              </select>
            </div>

            <button
              onClick={() => {
                if (marryA && marryB) {
                  onMarryWhales(marryA, marryB);
                  setMarryA('');
                  setMarryB('');
                }
              }}
              disabled={!marryA || !marryB}
              className="w-full py-2.5 bg-pink-600 hover:bg-pink-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-md"
            >
              💍 Officiate Whale Marriage Ceremony
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
