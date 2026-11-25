import React from 'react';
import { CaughtCreature } from '../types/game';
import { soundManager } from '../audio/soundManager';
import {
  Lock,
  Unlock,
  ShieldAlert,
  Sparkles,
  Heart,
  Scale,
  Zap,
  Sword,
  Shield,
  Coins,
  Smile,
  AlertTriangle,
} from 'lucide-react';

interface WhaleJailModalProps {
  isOpen: boolean;
  onClose: () => void;
  roster: CaughtCreature[];
  playerCoins: number;
  onBailoutMan: (offenderId: string, bailAmount: number) => void;
  onSeekJailRehab: (whaleId: string) => void;
  onTriggerMockCourt?: (whaleId: string) => void;
  onOpenAudioStudio?: (initialSlot?: 'ambient_bgm' | 'rave_music' | 'jail_siren' | 'court_gavel' | 'coin_chime') => void;
}

export const WhaleJailModal: React.FC<WhaleJailModalProps> = ({
  isOpen,
  onClose,
  roster,
  playerCoins,
  onBailoutMan,
  onSeekJailRehab,
  onTriggerMockCourt,
  onOpenAudioStudio,
}) => {
  if (!isOpen) return null;

  const incarceratedWhales = roster.filter((w) => w.status.inJail);
  const freeWhales = roster.filter((w) => !w.status.inJail);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-950 border-2 border-rose-600/70 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-rose-800/60 bg-gradient-to-r from-rose-950/80 via-slate-900 to-rose-950/80 flex items-center justify-between shrink-0 flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-600/30 border border-rose-500/50 flex items-center justify-center text-2xl shadow-inner">
              🔒
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-rose-300 uppercase tracking-wide">
                  Whale Cove Correctional Facility (Whale Jail)
                </h2>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-slate-900 text-rose-200 border border-rose-500/40 font-mono font-bold">
                  {incarceratedWhales.length} Inmates
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Incarcerated aggressive whales serving sentences • FREE MY MAN bail & prison rehabilitation
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => soundManager.playJailSiren()}
              className="px-2.5 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-200 text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow"
              title="Test Whale Jail Police Siren"
            >
              <span>🚨</span>
              <span>Test Siren</span>
            </button>
            {onOpenAudioStudio && (
              <button
                onClick={() => {
                  onClose();
                  onOpenAudioStudio('jail_siren');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-purple-950/80 hover:bg-purple-900 border border-purple-500/50 text-purple-200 text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow"
                title="Upload custom MP3 for Whale Jail Siren"
              >
                <span>🎵</span>
                <span>Custom MP3 Siren</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Scrollable Inmates Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Prison Reform & Rehab Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/50 via-slate-900 to-purple-950/50 border border-purple-500/40 shadow-lg flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center text-2xl border border-purple-500/30">
                🌱
              </div>
              <div>
                <h4 className="font-bold text-xs text-purple-200 uppercase tracking-wider">
                  Correctional Rehabilitation Program
                </h4>
                <p className="text-[11px] text-slate-300">
                  Whales in jail can seek rehab to clear negative statuses (alcoholism, aggression, depression) and permanently gain <strong className="text-purple-300">+4 Power, +4 Defense, +4 Speed</strong> upon release!
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block font-mono">Your Balance:</span>
              <span className="font-bold text-amber-400 font-mono text-sm">{playerCoins} 🪙</span>
            </div>
          </div>

          {/* Inmates List */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>Current Incarcerated Whales</span>
              <span className="text-[11px] text-slate-500 font-normal">
                Serving 5 to 7 days or pending bail
              </span>
            </h3>

            {incarceratedWhales.length === 0 ? (
              <div className="text-center py-12 px-4 border-2 border-dashed border-slate-800 rounded-3xl bg-slate-900/40">
                <span className="text-4xl block mb-2">🌊🕊️</span>
                <h4 className="font-bold text-slate-300 text-sm">No Whales in Jail!</h4>
                <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                  The sanctuary is peaceful. When aggressive or alcoholic whales cause disturbances, they have a 30% chance of facing trial in the High-Seas Whale Court!
                </p>
              </div>
            ) : (
              incarceratedWhales.map((whale) => {
                const bailAmount = whale.status.jailBailAmount || 60;
                const canAffordBail = playerCoins >= bailAmount;
                const isMinor = (whale.status.jailSeverity || 'minor') === 'minor';
                const daysLeft = whale.status.jailDaysLeft ?? 5;
                const inRehab = !!whale.status.inRehabInJail;

                return (
                  <div
                    key={whale.id}
                    className="p-4 sm:p-5 rounded-3xl border-2 border-rose-500/50 bg-slate-900/90 shadow-xl relative overflow-hidden"
                  >
                    {/* Simulated Iron Jail Bars Graphic Overlay */}
                    <div
                      className="absolute inset-0 pointer-events-none opacity-20"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(90deg, #e11d48 0, #e11d48 10px, transparent 10px, transparent 40px)',
                      }}
                    />

                    <div className="relative z-10 space-y-4">
                      {/* Inmate Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <div className="w-14 h-14 rounded-2xl bg-rose-950/80 border-2 border-rose-500/60 flex items-center justify-center text-4xl shadow-inner shrink-0">
                            🦈
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-black text-base text-white">{whale.name}</h4>
                              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-500/50 font-bold uppercase font-mono">
                                🔒 IN CELL ({daysLeft}d left)
                              </span>
                              {inRehab && (
                                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/50 font-bold flex items-center gap-1">
                                  🌱 In Prison Rehab
                                </span>
                              )}
                              {whale.status.isAlcoholic && !inRehab && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-500/50 font-bold">
                                  🍷 Alcoholic
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-300 mt-1">
                              Convicted Crime: <strong className="text-amber-300">{whale.status.jailCrime || 'Aggressive Sanctuary Outburst'}</strong>
                            </p>
                          </div>
                        </div>

                        {/* Bail Amount Badge */}
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block font-mono">Court Bail:</span>
                          <span className="font-mono font-bold text-amber-300 text-sm">
                            {bailAmount} 🪙
                          </span>
                        </div>
                      </div>

                      {/* Rehab Status Banner */}
                      {inRehab ? (
                        <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 flex items-center justify-between text-xs text-emerald-200">
                          <div className="flex items-center gap-2">
                            <Sparkles size={16} className="text-emerald-400 shrink-0" />
                            <span>
                              <strong>Rehab Active:</strong> Alcoholism & aggression cleared. Gained +4 Power, +4 Def, +4 Spd to be reflected on release!
                            </span>
                          </div>
                          <span className="text-[10px] font-bold text-emerald-300 font-mono">
                            ✓ REFORMED
                          </span>
                        </div>
                      ) : (
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-slate-300">
                            Negative status active (Alcoholism/Depression). Enroll in jail rehab to cure conditions and permanently boost stats!
                          </span>
                          <button
                            onClick={() => onSeekJailRehab(whale.id)}
                            className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow"
                          >
                            <Sparkles size={13} />
                            <span>Enroll in Jail Rehab</span>
                          </button>
                        </div>
                      )}

                      {/* Action Buttons Row */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
                        <span className="text-[11px] text-slate-400">
                          {isMinor
                            ? 'Eligible for immediate player bail release'
                            : 'Major felony: Can post high bail or serve full term'}
                        </span>

                        <div className="flex items-center gap-2">
                          {/* FREE MY MAN BAILOUT BUTTON */}
                          <button
                            onClick={() => onBailoutMan(whale.id, bailAmount)}
                            disabled={!canAffordBail}
                            className={`h-10 px-4 rounded-xl font-black text-xs flex items-center gap-2 transition cursor-pointer shadow-lg ${
                              canAffordBail
                                ? 'bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white animate-pulse'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <Unlock size={14} />
                            <span>FREE MY MAN! (Pay {bailAmount}🪙)</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Trial Summon for Active Whales */}
          {onTriggerMockCourt && freeWhales.length > 0 && (
            <div className="pt-2 border-t border-slate-800/80">
              <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-xs text-amber-300">
                    Host Court Trial for Disruptive Whale
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Immediately summon the High-Seas Whale Court cutscene for an aggressive whale to test courtroom proceedings.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {freeWhales.slice(0, 3).map((w) => (
                    <button
                      key={w.id}
                      onClick={() => onTriggerMockCourt(w.id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer border border-slate-700"
                    >
                      ⚖️ Try {w.nickname || w.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-900/90 flex justify-between items-center text-xs text-slate-400 shrink-0">
          <span>
            💡 Inmates serving full sentences automatically leave jail when sentence days reach 0.
          </span>
          <button
            onClick={onClose}
            className="font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl transition cursor-pointer"
          >
            Close Jail
          </button>
        </div>
      </div>
    </div>
  );
};
