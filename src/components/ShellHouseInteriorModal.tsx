import React, { useState, useEffect } from 'react';
import { CaughtCreature, ShellHouse, Inventory } from '../types/game';
import { soundManager } from '../audio/soundManager';
import {
  Home,
  X,
  Coins,
  AlertTriangle,
  TrendingUp,
  Heart,
  Utensils,
  Sparkles,
  ShieldCheck,
  Check,
} from 'lucide-react';

export interface ShellHouseInteriorModalProps {
  isOpen: boolean;
  onClose: () => void;
  house: ShellHouse | null;
  resident: CaughtCreature | null;
  inventory: Inventory;
  onUpdateResidentEconomy: (
    creatureId: string,
    updater: (prevEco: CaughtCreature['economy']) => CaughtCreature['economy']
  ) => void;
  onUpdateInventory: (updater: (prev: Inventory) => Inventory) => void;
  onFeedResident: (creatureId: string, itemType: 'fish' | 'cake') => void;
  onPetResident: (creatureId: string) => void;
  showToast: (msg: string) => void;
}

export const ShellHouseInteriorModal: React.FC<ShellHouseInteriorModalProps> = ({
  isOpen,
  onClose,
  house,
  resident,
  inventory,
  onUpdateResidentEconomy,
  onUpdateInventory,
  onFeedResident,
  onPetResident,
  showToast,
}) => {
  const [bubbleAnimTick, setBubbleAnimTick] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setBubbleAnimTick((prev) => (prev + 1) % 100);
    }, 100);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen || !house) return null;

  const eco = resident?.economy || {
    wallet: 0,
    debt: 0,
    rentBill: 5,
    electricBill: 2,
    utilityBill: 3,
    daysDelinquent: 0,
    accumulatedInterest: 0,
    interestRate: 0.15,
    isEvicted: false,
    isHomeless: false,
  };

  const rentDue = eco.rentBill || 5;
  const daysDelinquent = eco.daysDelinquent || 0;
  const interestRate = eco.interestRate || 0.15;
  const accumulatedInterest = eco.accumulatedInterest || 0;
  const isOverdue = daysDelinquent >= 2;
  const totalRentWithInterest = rentDue + accumulatedInterest;
  const residentWallet = eco.wallet || 0;
  const playerCoins = inventory.playerCoins || 0;

  const handleCollectFromWallet = () => {
    if (!resident) return;
    if (residentWallet < totalRentWithInterest) {
      showToast(`❌ ${resident.nickname} only has ${residentWallet}🪙 in their personal wallet!`);
      return;
    }

    soundManager.playCoinChime();
    onUpdateResidentEconomy(resident.id, (prev) => ({
      ...prev,
      wallet: Math.max(0, prev.wallet - totalRentWithInterest),
      daysDelinquent: 0,
      accumulatedInterest: 0,
    }));

    onUpdateInventory((prev) => ({
      ...prev,
      playerCoins: prev.playerCoins + totalRentWithInterest,
    }));

    showToast(`💰 Rent collected! ${resident.nickname} paid ${totalRentWithInterest}🪙 (Rent + Interest) into your city treasury!`);
  };

  const handleBailOutResident = () => {
    if (!resident) return;
    if (playerCoins < totalRentWithInterest) {
      showToast('❌ You do not have enough coins to cover their rent!');
      return;
    }

    soundManager.playCoinChime();
    onUpdateInventory((prev) => ({
      ...prev,
      playerCoins: prev.playerCoins - totalRentWithInterest,
    }));

    onUpdateResidentEconomy(resident.id, (prev) => ({
      ...prev,
      daysDelinquent: 0,
      accumulatedInterest: 0,
    }));

    showToast(`💖 Generous landlord! You bailed out ${resident.nickname}'s rent and cleared their compounding interest!`);
  };

  const handlePardonDebt = () => {
    if (!resident) return;
    soundManager.playFanfare();
    onUpdateResidentEconomy(resident.id, (prev) => ({
      ...prev,
      debt: 0,
      accumulatedInterest: 0,
      daysDelinquent: 0,
    }));
    showToast(`🕊️ All debts and interest for ${resident.nickname} have been forgiven!`);
  };

  const whaleIconMap: Record<string, string> = {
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-in fade-in duration-200 select-none">
      <div className="relative w-full max-w-4xl bg-gradient-to-b from-slate-900 via-indigo-950/90 to-slate-950 border-2 border-cyan-400/60 rounded-3xl p-5 sm:p-6 text-white shadow-2xl flex flex-col max-h-[92vh] h-[86vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cyan-500/30 pb-3 mb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 flex items-center justify-center text-2xl shadow-inner">
              🐚
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-cyan-200">
                  {house.name} — Private Seashell Chamber
                </h2>
                <span className="text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
                  Grid [{house.gridX}, {house.gridZ}]
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                A serene private space separate from the open overworld where your resident whale rests, lives, and pays rent.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Interior Chamber View (Separate From The Overworld) */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 overflow-y-auto pr-1">
          {/* Left: 3D-styled Private Seashell Room Environment */}
          <div className="relative flex-1 rounded-2xl bg-gradient-to-b from-cyan-950/60 via-slate-900/90 to-slate-950 border border-cyan-500/40 overflow-hidden flex flex-col items-center justify-between p-4 min-h-[300px] shadow-inner">
            {/* Ambient Floating Shell Decor & Light */}
            <div className="absolute top-3 left-4 text-xs font-mono font-bold text-cyan-300 bg-cyan-950/80 px-2.5 py-1 rounded-xl border border-cyan-500/40 flex items-center gap-1.5 shadow">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              <span>Private Chamber: {resident ? resident.nickname : 'Unoccupied'}</span>
            </div>

            {/* Floating bubbles animation in room space */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-30">
              {[15, 35, 55, 75, 90].map((left, idx) => (
                <div
                  key={idx}
                  className="absolute text-cyan-300 text-lg animate-pulse"
                  style={{
                    left: `${left}%`,
                    top: `${((bubbleAnimTick * 3 + idx * 25) % 100)}%`,
                    transition: 'top 0.1s linear',
                  }}
                >
                  🫧
                </div>
              ))}
            </div>

            {/* Resident Whale Floating Gracefully in Their Room Space */}
            <div className="my-auto flex flex-col items-center text-center z-10 pt-4">
              {resident ? (
                <>
                  <div
                    onClick={() => {
                      soundManager.playHappyWhaleCry();
                      onPetResident(resident.id);
                    }}
                    className="relative cursor-pointer group transition-transform hover:scale-105 active:scale-95"
                    title="Click to pet resident whale in their room!"
                  >
                    <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-cyan-500/10 border-2 border-cyan-400/40 flex items-center justify-center text-6xl sm:text-7xl shadow-2xl shadow-cyan-950 animate-pulse">
                      {whaleIconMap[resident.type] || '🐋'}
                    </div>
                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-slate-950/90 border border-cyan-400 text-cyan-200 text-[10px] px-2.5 py-0.5 rounded-full font-bold shadow whitespace-nowrap">
                      {resident.nickname} (Lv.{resident.level})
                    </div>
                  </div>

                  <p className="text-xs text-cyan-200 font-medium mt-4">
                    Floating peacefully in private waters.
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Mood: {resident.status.mood}% • Hunger: {resident.status.hunger} • Personality: {resident.personality}
                  </p>

                  {/* Room Interaction Buttons */}
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
                    <button
                      onClick={() => onPetResident(resident.id)}
                      className="flex items-center gap-1.5 h-8 px-3 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs transition cursor-pointer shadow-md"
                    >
                      <Heart size={13} fill="currentColor" />
                      <span>Pet in Room</span>
                    </button>

                    <button
                      onClick={() => onFeedResident(resident.id, 'cake')}
                      disabled={(inventory.cake || 0) <= 0}
                      className={`flex items-center gap-1.5 h-8 px-3 rounded-xl font-bold text-xs transition ${
                        (inventory.cake || 0) > 0
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer shadow-md'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <span>🎂 Feed Cake ({(inventory.cake || 0)})</span>
                    </button>

                    <button
                      onClick={() => onFeedResident(resident.id, 'fish')}
                      disabled={(inventory.fish || 0) <= 0 && (inventory.fishTreats || 0) <= 0}
                      className={`flex items-center gap-1.5 h-8 px-3 rounded-xl font-bold text-xs transition ${
                        (inventory.fish || 0) > 0 || (inventory.fishTreats || 0) > 0
                          ? 'bg-teal-600 hover:bg-teal-500 text-white cursor-pointer shadow-md'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <span>🐟 Feed Fish</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="py-12">
                  <div className="text-5xl opacity-40 mb-2">🐚</div>
                  <p className="text-sm font-bold text-slate-400">Empty Shell Cottage</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs">
                    Assign a homeless or new whale to this house from the Housing & Bills menu to give them a home!
                  </p>
                </div>
              )}
            </div>

            {/* Room Furnishings Footer Note */}
            <div className="w-full flex items-center justify-between text-[10px] text-slate-400 bg-slate-950/80 px-3 py-1.5 rounded-xl border border-slate-800">
              <span>🪸 Furnished with luminescent anemone chandeliers & pearl walls</span>
              <span className="text-emerald-400">✨ Cozy Shelter</span>
            </div>
          </div>

          {/* Right: Rent, Escalating Interest & Financial Ledger */}
          <div className="w-full lg:w-80 flex flex-col gap-3">
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <Coins size={16} className="text-amber-400" />
                  <h3 className="font-bold text-sm text-white">Rent & Interest Ledger</h3>
                </div>
                {isOverdue && (
                  <span className="text-[10px] bg-rose-950 text-rose-300 border border-rose-500/50 px-2 py-0.5 rounded-full font-bold animate-pulse flex items-center gap-1">
                    <AlertTriangle size={11} />
                    <span>Overdue!</span>
                  </span>
                )}
              </div>

              {/* Breakdown */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center text-slate-300">
                  <span>Base Rent per cycle:</span>
                  <span className="font-mono font-bold text-amber-300">{rentDue} 🪙</span>
                </div>

                <div className="flex justify-between items-center text-slate-300">
                  <span>Days Delinquent:</span>
                  <span className={`font-mono font-bold ${daysDelinquent > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {daysDelinquent} {daysDelinquent === 1 ? 'day' : 'days'}
                  </span>
                </div>

                <div className="flex justify-between items-center text-slate-300">
                  <span>Daily Interest Penalty:</span>
                  <span className="font-mono font-bold text-rose-300">
                    +{Math.round(interestRate * 100)}% / cycle
                  </span>
                </div>

                {accumulatedInterest > 0 && (
                  <div className="p-2 rounded-xl bg-rose-950/50 border border-rose-500/40 text-[11px] text-rose-200 flex items-start gap-2">
                    <TrendingUp size={15} className="shrink-0 text-rose-400 mt-0.5" />
                    <div>
                      <strong>Compounding Interest Active!</strong>
                      <p className="text-[10px] text-slate-300 mt-0.5">
                        +{accumulatedInterest}🪙 interest has accrued. Continued unpaid days will cause interest to rise higher and higher!
                      </p>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-sm font-bold">
                  <span className="text-slate-100">Total Rent Due:</span>
                  <span className="font-mono text-base text-amber-300 font-black">
                    {totalRentWithInterest} 🪙
                  </span>
                </div>
              </div>

              {/* Resident Personal Wallet */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-400">Whale's Personal Wallet:</span>
                <span className="font-mono font-bold text-emerald-400">
                  {residentWallet} 🪙
                </span>
              </div>

              {/* Action Buttons */}
              {resident && (
                <div className="space-y-2 pt-1">
                  <button
                    onClick={handleCollectFromWallet}
                    disabled={residentWallet < totalRentWithInterest}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow ${
                      residentWallet >= totalRentWithInterest
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Coins size={14} />
                    <span>Collect from Whale ({totalRentWithInterest}🪙)</span>
                  </button>

                  <button
                    onClick={handleBailOutResident}
                    disabled={playerCoins < totalRentWithInterest}
                    className={`w-full py-2 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                      playerCoins >= totalRentWithInterest
                        ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-500/40'
                        : 'bg-slate-850 text-slate-500 border-slate-800 cursor-not-allowed'
                    }`}
                  >
                    <span>Landlord Bailout (Pay {totalRentWithInterest}c)</span>
                  </button>

                  {eco.debt > 0 || accumulatedInterest > 0 ? (
                    <button
                      onClick={handlePardonDebt}
                      className="w-full py-1.5 rounded-xl text-[11px] font-semibold text-cyan-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-cyan-800/50 transition cursor-pointer"
                    >
                      🕊️ Pardon All Debt & Wipe Interest
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400 shrink-0">
          <span>💡 Whales housed in shells regenerate mood and stay clean faster.</span>
          <button
            onClick={onClose}
            className="font-bold bg-cyan-600 hover:bg-cyan-500 text-white px-5 py-2 rounded-xl transition cursor-pointer shadow-md"
          >
            Exit House 🚪
          </button>
        </div>
      </div>
    </div>
  );
};
