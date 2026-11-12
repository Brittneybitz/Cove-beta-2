import React, { useState } from 'react';
import { Inventory, CaughtCreature } from '../types/game';
import { soundManager } from '../audio/soundManager';
import {
  Sparkles,
  ShoppingBag,
  Hammer,
  Gift,
  X,
  Check,
  ChevronRight,
  TrendingUp,
  Shield,
  Zap,
  Sword,
  Heart,
  Coins,
} from 'lucide-react';

export interface CraftingRecipe {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  category: 'stats' | 'food' | 'flutes';
  cost: Partial<Inventory>;
  produce: (inv: Inventory) => Partial<Inventory>;
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_power_kelp',
    name: 'Power Kelp',
    emoji: '🌿',
    desc: 'Luminescent nutrient kelp. Permanently raises Power stat & boosts attack damage in battles.',
    category: 'stats',
    cost: { glowKelp: 2, bloom: 2, topaz: 1 },
    produce: (inv) => ({ powerKelp: (inv.powerKelp || 0) + 1 }),
  },
  {
    id: 'craft_iron_shell',
    name: 'Iron Shell',
    emoji: '🛡️',
    desc: 'Reinforced crustacean carapace. Permanently raises Defense stat & grants fortified battle shields.',
    category: 'stats',
    cost: { iron: 3, seaAnemone: 2, stone: 1 },
    produce: (inv) => ({ ironShell: (inv.ironShell || 0) + 1 }),
  },
  {
    id: 'craft_swift_fin',
    name: 'Swift Fin',
    emoji: '⚡',
    desc: 'Hydrodynamic fin slipstream. Permanently raises Speed stat & grants swift counter-attacks.',
    category: 'stats',
    cost: { driftwood: 2, shrimp: 2, sapphire: 1 },
    produce: (inv) => ({ swiftFin: (inv.swiftFin || 0) + 1 }),
  },
  {
    id: 'craft_cake',
    name: 'Ocean Coral Cake',
    emoji: '🎂',
    desc: 'Sweet frosted coral spongecake. Restores 100% whale mood, refills stamina, and grants +10 bond.',
    category: 'food',
    cost: { bloom: 2, glowKelp: 2, fish: 2 },
    produce: (inv) => ({ cake: (inv.cake || 0) + 1 }),
  },
  {
    id: 'craft_flute_standard',
    name: 'Standard Sea Flute',
    emoji: '🎵',
    desc: 'Standard melody instrument. 40% chance to befriend wild marine creatures.',
    category: 'flutes',
    cost: { fish: 3, kelpSnacks: 3 },
    produce: (inv) => ({ standardFlutes: (inv.standardFlutes || 0) + 1 }),
  },
  {
    id: 'craft_flute_silver',
    name: 'Silver Sea Flute',
    emoji: '🎶',
    desc: 'Refined silver flute. 50% catch rate for rare ocean creatures.',
    category: 'flutes',
    cost: { fish: 5, kelpSnacks: 5, quartz: 2 },
    produce: (inv) => ({ silverFlutes: (inv.silverFlutes || 0) + 1 }),
  },
  {
    id: 'craft_flute_golden',
    name: 'Golden Sea Flute',
    emoji: '🎺',
    desc: 'Masterwork harmonic horn. 80% catch rate for legendary & mythic whales.',
    category: 'flutes',
    cost: { fish: 8, kelpSnacks: 8, topaz: 2 },
    produce: (inv) => ({ goldenFlutes: (inv.goldenFlutes || 0) + 1 }),
  },
  {
    id: 'craft_ocean_medicine',
    name: 'Ocean Medicine',
    emoji: '💊',
    desc: 'Marine curative formulated from glow kelp, blooms & sea anemones. Heals colds, cures sickness & saves terminal/infirmary whales.',
    category: 'food',
    cost: { glowKelp: 1, bloom: 1, seaAnemone: 1 },
    produce: (inv) => ({ medicine: (inv.medicine || 0) + 1 }),
  },
  {
    id: 'craft_rave_candy',
    name: 'Rave Candy',
    emoji: '🍬',
    desc: 'Special rainbow confection made with 1 Bloom and 1 Sea Anemone. Triggers a wild 2-minute Darude Sandstorm disco rave where all whales dance erratically & earn coins in a frenzy!',
    category: 'food',
    cost: { bloom: 1, seaAnemone: 1 },
    produce: (inv) => ({ raveCandies: (inv.raveCandies || 0) + 1 }),
  },
];

export interface ShopBuyItem {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  price: number;
  effectText: string;
  deliver: (inv: Inventory) => Partial<Inventory>;
}

export const SHOP_BUY_ITEMS: ShopBuyItem[] = [
  {
    id: 'buy_rave_candy',
    name: 'Rave Candy 🍬',
    emoji: '🍬',
    desc: 'Special rainbow candy that sparks a 2-minute Darude Sandstorm rave party with rapid erratic whale spinning & a coin frenzy!',
    price: 60,
    effectText: '+1 Rave Candy 🍬',
    deliver: (inv) => ({ raveCandies: (inv.raveCandies || 0) + 1 }),
  },
  {
    id: 'buy_ocean_medicine',
    name: 'Ocean Medicine 💊',
    emoji: '💊',
    desc: 'Emergency cure for sickness, cold, terminal illness, and infirmary rescue.',
    price: 45,
    effectText: '+1 Medicine 💊',
    deliver: (inv) => ({ medicine: (inv.medicine || 0) + 1 }),
  },
  {
    id: 'buy_cake',
    name: 'Ocean Coral Cake',
    emoji: '🎂',
    desc: 'Delicious whale pastry that completely fills mood & stamina.',
    price: 110,
    effectText: '+1 Cake 🎂',
    deliver: (inv) => ({ cake: (inv.cake || 0) + 1 }),
  },
  {
    id: 'buy_shrimp',
    name: 'Succulent Shrimp (x3)',
    emoji: '🦐',
    desc: 'Fresh deep-sea shrimp pack for crafting and feeding.',
    price: 45,
    effectText: '+3 Shrimp 🦐',
    deliver: (inv) => ({ shrimp: (inv.shrimp || 0) + 3 }),
  },
  {
    id: 'buy_power_kelp',
    name: 'Power Kelp',
    emoji: '🌿',
    desc: 'Levels up the Power stat permanently on any pod whale!',
    price: 140,
    effectText: '+1 Power Kelp 🌿',
    deliver: (inv) => ({ powerKelp: (inv.powerKelp || 0) + 1 }),
  },
  {
    id: 'buy_iron_shell',
    name: 'Iron Shell',
    emoji: '🛡️',
    desc: 'Levels up the Defense stat permanently on any pod whale!',
    price: 140,
    effectText: '+1 Iron Shell 🛡️',
    deliver: (inv) => ({ ironShell: (inv.ironShell || 0) + 1 }),
  },
  {
    id: 'buy_swift_fin',
    name: 'Swift Fin',
    emoji: '⚡',
    desc: 'Levels up the Speed stat permanently on any pod whale!',
    price: 140,
    effectText: '+1 Swift Fin ⚡',
    deliver: (inv) => ({ swiftFin: (inv.swiftFin || 0) + 1 }),
  },
  {
    id: 'buy_gift',
    name: 'Mystery Cove Gift Box',
    emoji: '🎁',
    desc: 'Contains surprise coins, rare gems, cakes, or stat items!',
    price: 75,
    effectText: '+1 Gift Box 🎁',
    deliver: (inv) => ({ gift: (inv.gift || 0) + 1 }),
  },
  {
    id: 'buy_minnows',
    name: 'Minnows & Fresh Fish (x5)',
    emoji: '🐟',
    desc: 'School of fresh schooling fish for crafting and feeding.',
    price: 35,
    effectText: '+5 Fish 🐟',
    deliver: (inv) => ({
      fish: (inv.fish || 0) + 3,
      minnow: (inv.minnow || 0) + 2,
    }),
  },
  {
    id: 'buy_glow_kelp',
    name: 'Bioluminescent Glow Kelp (x3)',
    emoji: '💡',
    desc: 'Radiant glowing seabed kelp used in high-tier crafting.',
    price: 40,
    effectText: '+3 Glow Kelp 💡',
    deliver: (inv) => ({ glowKelp: (inv.glowKelp || 0) + 3 }),
  },
  {
    id: 'buy_gold_flute',
    name: 'Golden Sea Flute',
    emoji: '🎺',
    desc: 'High tier flute with 80% catch rate for legendary whales.',
    price: 180,
    effectText: '+1 Golden Flute 🎺',
    deliver: (inv) => ({ goldenFlutes: (inv.goldenFlutes || 0) + 1 }),
  },
];

export interface ShopSellItem {
  key: keyof Inventory;
  name: string;
  emoji: string;
  payout: number;
}

export const SHOP_SELL_ITEMS: ShopSellItem[] = [
  { key: 'sharkMeat', name: 'Shark Meat', emoji: '🦈', payout: 25 },
  { key: 'whaleMeat', name: 'Whale Meat', emoji: '🥩', payout: 22 },
  { key: 'topaz', name: 'Topaz Gem', emoji: '💎', payout: 45 },
  { key: 'quartz', name: 'Quartz Gem', emoji: '💎', payout: 35 },
  { key: 'ruby', name: 'Ruby Gem', emoji: '💎', payout: 50 },
  { key: 'sapphire', name: 'Sapphire Gem', emoji: '💎', payout: 50 },
  { key: 'amethyst', name: 'Amethyst Gem', emoji: '💎', payout: 40 },
  { key: 'fish', name: 'Fresh Fish', emoji: '🐟', payout: 6 },
  { key: 'minnow', name: 'Minnow', emoji: '🐟', payout: 5 },
  { key: 'silverfish', name: 'Silverfish', emoji: '🪱', payout: 8 },
  { key: 'shrimp', name: 'Shrimp', emoji: '🦐', payout: 10 },
  { key: 'driftwood', name: 'Driftwood', emoji: '🪵', payout: 3 },
  { key: 'iron', name: 'Iron Ore', emoji: '🔩', payout: 12 },
];

export interface CraftingShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: Inventory;
  roster: CaughtCreature[];
  onUpdateInventory: (updater: (prev: Inventory) => Inventory) => void;
  onUpdateRoster: (updater: (prev: CaughtCreature[]) => CaughtCreature[]) => void;
  showToast: (msg: string) => void;
  initialTab?: 'craft' | 'shop' | 'bag';
  onTriggerRave?: () => void;
}

export const CraftingShopModal: React.FC<CraftingShopModalProps> = ({
  isOpen,
  onClose,
  inventory,
  roster,
  onUpdateInventory,
  onUpdateRoster,
  showToast,
  initialTab = 'craft',
  onTriggerRave,
}) => {
  const [activeTab, setActiveTab] = useState<'craft' | 'shop' | 'bag'>(initialTab);
  const [selectedWhaleId, setSelectedWhaleId] = useState<string>(
    roster[0]?.id || 'oreo-starter'
  );

  if (!isOpen) return null;

  const currentCoins = inventory.playerCoins || 0;
  const targetWhale = roster.find((w) => w.id === selectedWhaleId) || roster[0];

  // Shopkeeper College Perk: Discount calculation
  const shopkeeperWhales = roster.filter((w) => w.career?.profession === 'shopkeeper');
  const highestShopkeeperLvl = shopkeeperWhales.reduce(
    (max, w) => Math.max(max, w.career?.level || 1),
    0
  );
  // 15% discount at Lv 1, up to 50% discount at Lv 5!
  const shopkeeperDiscountPct =
    highestShopkeeperLvl > 0 ? Math.min(50, 15 + (highestShopkeeperLvl - 1) * 8) : 0;

  const getItemPrice = (basePrice: number) => {
    if (shopkeeperDiscountPct <= 0) return basePrice;
    return Math.max(1, Math.round(basePrice * (1 - shopkeeperDiscountPct / 100)));
  };

  // Crafting check
  const canCraft = (recipe: CraftingRecipe) => {
    for (const [key, req] of Object.entries(recipe.cost)) {
      const invVal = (inventory as any)[key] || 0;
      if (invVal < (req as number)) return false;
    }
    return true;
  };

  const handleCraft = (recipe: CraftingRecipe) => {
    if (!canCraft(recipe)) {
      showToast('❌ Not enough ingredients to craft this item!');
      return;
    }

    soundManager.playCatchSuccess();
    onUpdateInventory((prev) => {
      const next = { ...prev };
      for (const [key, req] of Object.entries(recipe.cost)) {
        (next as any)[key] = Math.max(0, ((next as any)[key] || 0) - (req as number));
      }
      const additions = recipe.produce(next);
      return { ...next, ...additions };
    });

    showToast(`🔨 Crafted ${recipe.emoji} ${recipe.name}! Added to your inventory.`);
  };

  const handleBuy = (item: ShopBuyItem) => {
    const finalPrice = getItemPrice(item.price);
    if (currentCoins < finalPrice) {
      showToast('❌ Not enough coins in your purse!');
      return;
    }

    soundManager.playCoinChime();
    onUpdateInventory((prev) => {
      const additions = item.deliver(prev);
      return {
        ...prev,
        ...additions,
        playerCoins: prev.playerCoins - finalPrice,
      };
    });

    showToast(
      `🛍️ Purchased ${item.emoji} ${item.name} for ${finalPrice} coins! ${
        shopkeeperDiscountPct > 0 ? `(${shopkeeperDiscountPct}% Shopkeeper Discount)` : ''
      }`
    );
  };

  const handleSell = (sellItem: ShopSellItem) => {
    const qty = (inventory as any)[sellItem.key] || 0;
    if (qty <= 0) {
      showToast(`❌ You have no ${sellItem.name} to sell.`);
      return;
    }

    soundManager.playCoinChime();
    onUpdateInventory((prev) => ({
      ...prev,
      [sellItem.key]: Math.max(0, ((prev as any)[sellItem.key] || 0) - 1),
      playerCoins: prev.playerCoins + sellItem.payout,
    }));

    showToast(`💰 Sold 1x ${sellItem.emoji} ${sellItem.name} for +${sellItem.payout} Coins!`);
  };

  // Stat raising and medicine application
  const handleApplyStat = (type: 'power' | 'defense' | 'speed' | 'cake' | 'medicine') => {
    if (!targetWhale) return;

    if (type === 'medicine') {
      if ((inventory.medicine || 0) <= 0) {
        showToast('❌ You have no Ocean Medicine 💊! Craft or buy some at the shop.');
        return;
      }

      onUpdateInventory((prev) => ({ ...prev, medicine: Math.max(0, (prev.medicine || 0) - 1) }));
      onUpdateRoster((prev) =>
        prev.map((w) => {
          if (w.id === targetWhale.id) {
            const curSick = w.status.sickness || 'healthy';
            const nextSick =
              curSick === 'terminal' ? 'sick'
              : curSick === 'very_sick' ? 'little_cold'
              : 'healthy';
            const isFullyCured = nextSick === 'healthy';

            return {
              ...w,
              status: {
                ...w.status,
                sickness: nextSick,
                sickDaysCount: isFullyCured ? 0 : 1,
                inInfirmary: isFullyCured ? false : w.status.inInfirmary,
                infirmaryDaysLeft: isFullyCured ? undefined : w.status.infirmaryDaysLeft,
                sicknessDaysLeft: 10,
                hp: Math.min(w.status.maxHp, (w.status.hp || 50) + 35),
                mood: Math.min(100, (w.status.mood || 50) + 25),
                isDepressed: false,
              },
            };
          }
          return w;
        })
      );

      soundManager.playLevelUpFanfare();
      showToast(`💊 Administered Ocean Medicine to ${targetWhale.nickname}! Sickness cured & HP restored!`);
      return;
    }
    if (!targetWhale) return;

    if (type === 'power') {
      if ((inventory.powerKelp || 0) <= 0) {
        showToast('❌ You have no Power Kelp 🌿! Craft or buy some at the shop.');
        return;
      }

      onUpdateInventory((prev) => ({ ...prev, powerKelp: prev.powerKelp - 1 }));
      onUpdateRoster((prev) =>
        prev.map((w) =>
          w.id === targetWhale.id
            ? {
                ...w,
                stats: {
                  ...w.stats,
                  power: (w.stats?.power || 20) + 3,
                },
                status: {
                  ...w.status,
                  mood: Math.min(100, (w.status.mood || 80) + 10),
                },
              }
            : w
        )
      );

      soundManager.playLevelUpFanfare();
      showToast(`🌿 Fed Power Kelp to ${targetWhale.nickname}! Power leveled up (+3) ⚔️!`);
    } else if (type === 'defense') {
      if ((inventory.ironShell || 0) <= 0) {
        showToast('❌ You have no Iron Shells 🛡️! Craft or buy some at the shop.');
        return;
      }

      onUpdateInventory((prev) => ({ ...prev, ironShell: prev.ironShell - 1 }));
      onUpdateRoster((prev) =>
        prev.map((w) =>
          w.id === targetWhale.id
            ? {
                ...w,
                stats: {
                  ...w.stats,
                  defense: (w.stats?.defense || 15) + 3,
                },
                status: {
                  ...w.status,
                  mood: Math.min(100, (w.status.mood || 80) + 10),
                },
              }
            : w
        )
      );

      soundManager.playLevelUpFanfare();
      showToast(`🛡️ Equipped Iron Shell on ${targetWhale.nickname}! Defense leveled up (+3) 🛡️!`);
    } else if (type === 'speed') {
      if ((inventory.swiftFin || 0) <= 0) {
        showToast('❌ You have no Swift Fins ⚡! Craft or buy some at the shop.');
        return;
      }

      onUpdateInventory((prev) => ({ ...prev, swiftFin: prev.swiftFin - 1 }));
      onUpdateRoster((prev) =>
        prev.map((w) =>
          w.id === targetWhale.id
            ? {
                ...w,
                stats: {
                  ...w.stats,
                  speed: (w.stats?.speed || 12) + 3,
                },
                status: {
                  ...w.status,
                  mood: Math.min(100, (w.status.mood || 80) + 10),
                },
              }
            : w
        )
      );

      soundManager.playLevelUpFanfare();
      showToast(`⚡ Attached Swift Fin to ${targetWhale.nickname}! Speed leveled up (+3) in battles ⚡!`);
    } else if (type === 'cake') {
      if ((inventory.cake || 0) <= 0) {
        showToast('❌ You have no Ocean Cakes 🎂! Craft or buy some at the shop.');
        return;
      }

      onUpdateInventory((prev) => ({ ...prev, cake: prev.cake - 1 }));
      onUpdateRoster((prev) =>
        prev.map((w) =>
          w.id === targetWhale.id
            ? {
                ...w,
                status: {
                  ...w.status,
                  mood: 100,
                  hunger: 'well_fed',
                  cleanliness: 'clean',
                },
                social: {
                  ...w.social,
                  bondPoints: Math.min(10, (w.social.bondPoints || 0) + 2),
                },
                career: {
                  ...w.career,
                  stamina: 100,
                  morale: 100,
                },
              }
            : w
        )
      );

      soundManager.playHappyWhaleCry();
      showToast(`🎂 Fed delicious Ocean Coral Cake to ${targetWhale.nickname}! Mood & stamina 100%, +2 Bond! 💕`);
    }
  };

  const handleOpenGift = () => {
    if ((inventory.gift || 0) <= 0) {
      showToast('❌ You have no Mystery Gifts to open.');
      return;
    }

    soundManager.playFanfare();
    const roll = Math.random();
    let giftReward = '';

    onUpdateInventory((prev) => {
      const next = { ...prev, gift: prev.gift - 1 };
      if (roll < 0.3) {
        next.playerCoins = (next.playerCoins || 0) + 100;
        giftReward = '+100 Coins 💰!';
      } else if (roll < 0.5) {
        next.powerKelp = (next.powerKelp || 0) + 1;
        giftReward = '+1 Power Kelp 🌿 (Stat Raiser)!';
      } else if (roll < 0.7) {
        next.ironShell = (next.ironShell || 0) + 1;
        giftReward = '+1 Iron Shell 🛡️ (Stat Raiser)!';
      } else if (roll < 0.85) {
        next.swiftFin = (next.swiftFin || 0) + 1;
        giftReward = '+1 Swift Fin ⚡ (Stat Raiser)!';
      } else {
        next.cake = (next.cake || 0) + 1;
        giftReward = '+1 Delicious Coral Cake 🎂!';
      }
      return next;
    });

    showToast(`🎁 You opened a Mystery Gift and found ${giftReward}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in select-none">
      <div className="relative w-full max-w-3xl bg-slate-900/95 border-2 border-amber-500/50 rounded-3xl p-5 sm:p-6 text-white shadow-2xl flex flex-col max-h-[92vh] h-[86vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-300 border border-amber-400/30 flex items-center justify-center text-xl shadow-inner">
              🔨
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-amber-200">
                  Seabed Crafting, Shop & Stat Upgrades
                </h2>
                <span className="text-[10px] bg-amber-950 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
                  💰 {currentCoins}c
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Craft stat-raising Power Kelp, Iron Shells & Swift Fins, bake cakes, or trade at the cove shop!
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

        {/* Tab Switcher (Bigger & Scrollable) */}
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-2.5 mb-3.5 overflow-x-auto scrollbar-thin scrollbar-thumb-amber-500/40 shrink-0">
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('craft');
            }}
            className={`h-11 sm:h-12 px-4.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shrink-0 transition whitespace-nowrap border cursor-pointer ${
              activeTab === 'craft'
                ? 'bg-amber-600 text-white border-amber-300 shadow-md ring-2 ring-amber-400/40 scale-[1.02]'
                : 'bg-slate-950/80 text-slate-300 hover:text-white hover:bg-slate-800/90 border-slate-800'
            }`}
          >
            <Hammer size={16} />
            <span>🔨 Seabed Crafting</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('shop');
            }}
            className={`h-11 sm:h-12 px-4.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shrink-0 transition whitespace-nowrap border cursor-pointer ${
              activeTab === 'shop'
                ? 'bg-emerald-600 text-white border-emerald-300 shadow-md ring-2 ring-emerald-400/40 scale-[1.02]'
                : 'bg-slate-950/80 text-slate-300 hover:text-white hover:bg-slate-800/90 border-slate-800'
            }`}
          >
            <ShoppingBag size={16} />
            <span>🏪 Ocean Shop & Trade</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('bag');
            }}
            className={`h-11 sm:h-12 px-4.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shrink-0 transition whitespace-nowrap border cursor-pointer ${
              activeTab === 'bag'
                ? 'bg-sky-600 text-white border-sky-300 shadow-md ring-2 ring-sky-400/40 scale-[1.02]'
                : 'bg-slate-950/80 text-slate-300 hover:text-white hover:bg-slate-800/90 border-slate-800'
            }`}
          >
            <Sparkles size={16} />
            <span>🎒 Stat Enhancer & Bag</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3.5 scrollbar-thin scrollbar-thumb-slate-700">
          {/* TAB 1: SEABED CRAFTING */}
          {activeTab === 'craft' && (
            <div className="space-y-3">
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  Combine gathered flora, fish, and minerals into stat-raising kelp, battle shells, cakes & flutes!
                </span>
                <span className="text-xs font-mono font-bold text-amber-300 bg-amber-950/70 border border-amber-600/40 px-2.5 py-0.5 rounded-lg">
                  💰 {currentCoins} Coins
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CRAFTING_RECIPES.map((recipe) => {
                  const possible = canCraft(recipe);
                  return (
                    <div
                      key={recipe.id}
                      className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                        possible
                          ? 'bg-slate-950/80 border-slate-700 hover:border-amber-400/60 shadow-md'
                          : 'bg-slate-950/40 border-slate-800/80 opacity-80'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">{recipe.emoji}</span>
                            <div>
                              <h4 className="font-bold text-sm text-white">{recipe.name}</h4>
                              <span className="text-[10px] text-amber-300 font-mono">
                                {recipe.category === 'stats'
                                  ? '⭐ Stat-Raising Item'
                                  : recipe.category === 'food'
                                  ? '🍰 Feast & Happiness'
                                  : '🎵 Sea Music Flute'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                          {recipe.desc}
                        </p>

                        {/* Ingredients */}
                        <div className="flex flex-wrap gap-1.5 mt-2.5 pt-2 border-t border-slate-800/80">
                          {Object.entries(recipe.cost).map(([key, req]) => {
                            const have = (inventory as any)[key] || 0;
                            const ok = have >= (req as number);
                            const labelNames: Record<string, string> = {
                              glowKelp: '💡 Glow Kelp',
                              bloom: '🌸 Bloom',
                              seaAnemone: '🪸 Anemone',
                              fish: '🐟 Fish',
                              minnow: '🐟 Minnow',
                              silverfish: '🪱 Silverfish',
                              shrimp: '🦐 Shrimp',
                              driftwood: '🪵 Driftwood',
                              iron: '🔩 Iron',
                              stone: '🪨 Stone',
                              topaz: '💎 Topaz',
                              quartz: '💎 Quartz',
                              sapphire: '💎 Sapphire',
                              kelpSnacks: '🌿 Kelp',
                            };
                            return (
                              <span
                                key={key}
                                className={`text-[10px] px-2 py-0.5 rounded-lg border font-mono ${
                                  ok
                                    ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300 font-bold'
                                    : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                                }`}
                              >
                                {labelNames[key] || key}: {have}/{req}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        onClick={() => handleCraft(recipe)}
                        disabled={!possible}
                        className={`w-full h-9 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition shadow cursor-pointer ${
                          possible
                            ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black shadow-amber-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Hammer size={14} />
                        <span>{possible ? `Craft ${recipe.name}` : 'Missing Ingredients'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: OCEAN SHOP */}
          {activeTab === 'shop' && (
            <div className="space-y-4">
              {/* Boutique Merchant Discount Banner */}
              {shopkeeperDiscountPct > 0 ? (
                <div className="bg-emerald-950/60 border border-emerald-500/50 rounded-2xl p-3 flex items-center justify-between gap-3 shadow">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">🏪</span>
                    <div>
                      <h4 className="font-bold text-xs text-emerald-200">
                        Boutique Merchant Perk Active! (Lv.{highestShopkeeperLvl} Shopkeeper)
                      </h4>
                      <p className="text-[10px] text-slate-300">
                        Whale college business training applies a <strong className="text-emerald-300">{shopkeeperDiscountPct}% storewide discount</strong> to all cove purchases!
                      </p>
                    </div>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono font-bold shrink-0">
                    -{shopkeeperDiscountPct}% OFF
                  </span>
                </div>
              ) : (
                <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-2.5 text-[11px] text-slate-400 flex items-center gap-2">
                  <span>💡</span>
                  <span>Tip: Graduate a whale in Whale College as a <strong>Shopkeeper</strong> to unlock storewide discounts up to 50%!</span>
                </div>
              )}

              {/* Buy Section */}
              <div>
                <h3 className="font-bold text-xs uppercase tracking-wider text-emerald-300 mb-2 flex items-center gap-1.5">
                  <ShoppingBag size={14} />
                  <span>Cove Supplies (Buy with Coins)</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {SHOP_BUY_ITEMS.map((item) => {
                    const finalPrice = getItemPrice(item.price);
                    const affordable = currentCoins >= finalPrice;
                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3 hover:border-emerald-500/50 transition"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-2xl shrink-0">{item.emoji}</span>
                          <div className="min-w-0">
                            <h4 className="font-bold text-xs text-white truncate">{item.name}</h4>
                            <p className="text-[10px] text-slate-400 truncate">{item.desc}</p>
                            <span className="text-[10px] text-emerald-400 font-mono font-bold">
                              {item.effectText}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleBuy(item)}
                          disabled={!affordable}
                          className={`h-8 px-3 rounded-xl font-bold text-xs flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
                            affordable
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Coins size={12} />
                          {shopkeeperDiscountPct > 0 ? (
                            <div className="flex items-center gap-1">
                              <span className="line-through text-slate-400 text-[10px]">{item.price}c</span>
                              <span className="text-white font-black">{finalPrice}c</span>
                            </div>
                          ) : (
                            <span>{item.price}c</span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sell Section */}
              <div className="pt-2 border-t border-slate-800">
                <h3 className="font-bold text-xs uppercase tracking-wider text-amber-300 mb-2 flex items-center gap-1.5">
                  <Coins size={14} />
                  <span>Sell Catches & Meat for Gold (Earn Coins)</span>
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {SHOP_SELL_ITEMS.map((sellItem) => {
                    const have = (inventory as any)[sellItem.key] || 0;
                    return (
                      <div
                        key={sellItem.key}
                        className={`p-2.5 rounded-xl border flex flex-col justify-between gap-1.5 ${
                          have > 0
                            ? 'bg-slate-950/80 border-slate-700'
                            : 'bg-slate-950/40 border-slate-800/60 opacity-60'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-lg">{sellItem.emoji}</span>
                          <span className="text-[11px] font-mono text-slate-300 font-bold">
                            x{have}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-slate-200 truncate">
                          {sellItem.name}
                        </div>
                        <button
                          onClick={() => handleSell(sellItem)}
                          disabled={have <= 0}
                          className={`w-full py-1 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition ${
                            have > 0
                              ? 'bg-amber-600 hover:bg-amber-500 text-slate-950 cursor-pointer shadow'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <span>Sell 1x (+{sellItem.payout}c)</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STAT ENHANCER & MY BAG */}
          {activeTab === 'bag' && (
            <div className="space-y-4">
              {/* Mystery Gift Opener Banner */}
              <div className="bg-gradient-to-r from-purple-950/60 via-indigo-950/60 to-purple-950/60 border border-purple-500/50 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center text-2xl border border-purple-500/30">
                    🎁
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-purple-200">
                      Mystery Cove Gifts: {(inventory.gift || 0)} in bag
                    </h4>
                    <p className="text-[10px] text-slate-400">
                      Randomly found while swimming, exploring shipwrecks, or retrieved by your foraging buddy!
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleOpenGift}
                  disabled={(inventory.gift || 0) <= 0}
                  className={`h-9 px-4 rounded-xl font-bold text-xs flex items-center gap-1.5 transition ${
                    (inventory.gift || 0) > 0
                      ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg animate-pulse cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Gift size={14} />
                  <span>Open Mystery Gift!</span>
                </button>
              </div>

              {/* Rave Candy Sandstorm Disco Party Banner */}
              <div className="bg-gradient-to-r from-pink-950/70 via-purple-950/70 to-pink-950/70 border-2 border-pink-500/50 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-pink-500/20 text-pink-300 flex items-center justify-center text-2xl border border-pink-500/30">
                    🍬
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-xs text-pink-200">
                        Rave Candy: {(inventory.raveCandies || 0)} in bag
                      </h4>
                      <span className="text-[9px] bg-pink-500/30 text-pink-200 px-2 py-0.5 rounded-full font-bold">
                        Darude - Sandstorm
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Craft with 1 Bloom + 1 Sea Anemone. 2-minute party: whales spin erratically in rainbow strobes & shower coins in a frenzy!
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    if ((inventory.raveCandies || 0) <= 0) {
                      showToast('❌ You need at least 1 Rave Candy! Craft it with 1 Bloom + 1 Sea Anemone.');
                      return;
                    }
                    onClose();
                    onTriggerRave?.();
                  }}
                  disabled={(inventory.raveCandies || 0) <= 0}
                  className={`h-9 px-4 rounded-xl font-bold text-xs flex items-center gap-1.5 transition ${
                    (inventory.raveCandies || 0) > 0
                      ? 'bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white shadow-lg cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <span>🍬</span>
                  <span>Trigger 2-Min Sandstorm Rave!</span>
                </button>
              </div>

              {/* Whale Stat Trainer Card */}
              {targetWhale && (
                <div className="bg-slate-950/80 border-2 border-sky-500/40 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">🐋</span>
                      <div>
                        <h4 className="font-bold text-sm text-sky-200">{targetWhale.nickname}</h4>
                        <span className="text-[10px] text-slate-400">
                          {targetWhale.speciesName} • Lv.{targetWhale.level} • {targetWhale.personality} nature
                        </span>
                      </div>
                    </div>

                    {/* Whale Selector */}
                    {roster.length > 1 && (
                      <select
                        value={selectedWhaleId}
                        onChange={(e) => setSelectedWhaleId(e.target.value)}
                        className="bg-slate-900 border border-slate-700 text-xs text-sky-300 rounded-lg px-2.5 py-1 outline-none"
                      >
                        {roster.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.nickname} (Lv.{w.level})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* Current Live Stats */}
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="bg-slate-900/90 border border-rose-500/40 rounded-xl p-2">
                      <div className="flex items-center justify-center gap-1 text-[10px] text-rose-300 font-bold">
                        <Sword size={12} />
                        <span>POWER</span>
                      </div>
                      <div className="text-base font-mono font-black text-white mt-0.5">
                        {targetWhale.stats?.power || 20}
                      </div>
                    </div>

                    <div className="bg-slate-900/90 border border-teal-500/40 rounded-xl p-2">
                      <div className="flex items-center justify-center gap-1 text-[10px] text-teal-300 font-bold">
                        <Shield size={12} />
                        <span>DEFENSE</span>
                      </div>
                      <div className="text-base font-mono font-black text-white mt-0.5">
                        {targetWhale.stats?.defense || 15}
                      </div>
                    </div>

                    <div className="bg-slate-900/90 border border-amber-500/40 rounded-xl p-2">
                      <div className="flex items-center justify-center gap-1 text-[10px] text-amber-300 font-bold">
                        <Zap size={12} />
                        <span>SPEED</span>
                      </div>
                      <div className="text-base font-mono font-black text-white mt-0.5">
                        {targetWhale.stats?.speed || 12}
                      </div>
                    </div>

                    <div className="bg-slate-900/90 border border-sky-500/40 rounded-xl p-2">
                      <div className="flex items-center justify-center gap-1 text-[10px] text-sky-300 font-bold">
                        <Heart size={12} />
                        <span>HP</span>
                      </div>
                      <div className="text-base font-mono font-black text-white mt-0.5">
                        {targetWhale.stats?.hp || 100}
                      </div>
                    </div>
                  </div>

                  {/* Stat Training Buttons */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <button
                      onClick={() => handleApplyStat('power')}
                      disabled={(inventory.powerKelp || 0) <= 0}
                      className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition ${
                        (inventory.powerKelp || 0) > 0
                          ? 'bg-rose-950/40 border-rose-500/50 hover:bg-rose-900/50 text-white cursor-pointer shadow'
                          : 'bg-slate-900 border-slate-800 text-slate-500 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-rose-300">
                        <span>🌿 Power Kelp</span>
                        <span className="font-mono">x{inventory.powerKelp || 0}</span>
                      </div>
                      <span className="text-[10px] text-rose-200 mt-1 font-semibold">+3 Power (Perm)</span>
                    </button>

                    <button
                      onClick={() => handleApplyStat('defense')}
                      disabled={(inventory.ironShell || 0) <= 0}
                      className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition ${
                        (inventory.ironShell || 0) > 0
                          ? 'bg-teal-950/40 border-teal-500/50 hover:bg-teal-900/50 text-white cursor-pointer shadow'
                          : 'bg-slate-900 border-slate-800 text-slate-500 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-teal-300">
                        <span>🛡️ Iron Shell</span>
                        <span className="font-mono">x{inventory.ironShell || 0}</span>
                      </div>
                      <span className="text-[10px] text-teal-200 mt-1 font-semibold">+3 Defense (Perm)</span>
                    </button>

                    <button
                      onClick={() => handleApplyStat('speed')}
                      disabled={(inventory.swiftFin || 0) <= 0}
                      className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition ${
                        (inventory.swiftFin || 0) > 0
                          ? 'bg-amber-950/40 border-amber-500/50 hover:bg-amber-900/50 text-white cursor-pointer shadow'
                          : 'bg-slate-900 border-slate-800 text-slate-500 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                        <span>⚡ Swift Fin</span>
                        <span className="font-mono">x{inventory.swiftFin || 0}</span>
                      </div>
                      <span className="text-[10px] text-amber-200 mt-1 font-semibold">+3 Speed (Perm)</span>
                    </button>

                    <button
                      onClick={() => handleApplyStat('cake')}
                      disabled={(inventory.cake || 0) <= 0}
                      className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition ${
                        (inventory.cake || 0) > 0
                          ? 'bg-pink-950/40 border-pink-500/50 hover:bg-pink-900/50 text-white cursor-pointer shadow'
                          : 'bg-slate-900 border-slate-800 text-slate-500 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-pink-300">
                        <span>🎂 Ocean Cake</span>
                        <span className="font-mono">x{inventory.cake || 0}</span>
                      </div>
                      <span className="text-[10px] text-pink-200 mt-1 font-semibold">Max Mood + Stamina</span>
                    </button>

                    <button
                      onClick={() => handleApplyStat('medicine')}
                      disabled={(inventory.medicine || 0) <= 0}
                      className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition ${
                        (inventory.medicine || 0) > 0
                          ? 'bg-emerald-950/50 border-emerald-500/60 hover:bg-emerald-900/60 text-white cursor-pointer shadow ring-1 ring-emerald-500/30'
                          : 'bg-slate-900 border-slate-800 text-slate-500 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                        <span>💊 Ocean Meds</span>
                        <span className="font-mono">x{inventory.medicine || 0}</span>
                      </div>
                      <span className="text-[10px] text-emerald-200 mt-1 font-semibold">Cure Sickness / Infirmary</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Complete Bag Inventory with Emojis */}
              <div>
                <h4 className="font-bold text-xs uppercase text-slate-400 mb-2">
                  All Harvested Items & Flora
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2 font-mono text-xs">
                  <div className="bg-pink-950/40 border border-pink-500/40 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🍬</span>
                    <div>
                      <div className="text-[10px] text-pink-300 font-bold">Rave Candy</div>
                      <div className="font-bold text-pink-200">{inventory.raveCandies || 0}</div>
                    </div>
                  </div>
                  <div className="bg-emerald-950/40 border border-emerald-500/40 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">💊</span>
                    <div>
                      <div className="text-[10px] text-emerald-300 font-bold">Ocean Medicine</div>
                      <div className="font-bold text-emerald-200">{inventory.medicine || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🌿</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Power Kelp</div>
                      <div className="font-bold">{inventory.powerKelp || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🛡️</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Iron Shell</div>
                      <div className="font-bold">{inventory.ironShell || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">⚡</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Swift Fin</div>
                      <div className="font-bold">{inventory.swiftFin || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">💡</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Glow Kelp</div>
                      <div className="font-bold">{inventory.glowKelp || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🌸</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Bloom</div>
                      <div className="font-bold">{inventory.bloom || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🪸</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Sea Anemone</div>
                      <div className="font-bold">{inventory.seaAnemone || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🐟</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Fish</div>
                      <div className="font-bold">{inventory.fish || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🐟</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Minnow</div>
                      <div className="font-bold">{inventory.minnow || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🪱</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Silverfish</div>
                      <div className="font-bold">{inventory.silverfish || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🦐</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Shrimp</div>
                      <div className="font-bold">{inventory.shrimp || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🎂</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Cake</div>
                      <div className="font-bold">{inventory.cake || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🎁</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Gifts</div>
                      <div className="font-bold">{inventory.gift || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🥩</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Whale Meat</div>
                      <div className="font-bold">{inventory.whaleMeat || 0}</div>
                    </div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 p-2 rounded-xl flex items-center gap-2 text-slate-200">
                    <span className="text-base">🦈</span>
                    <div>
                      <div className="text-[10px] text-slate-400">Shark Meat</div>
                      <div className="font-bold">{inventory.sharkMeat || 0}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400 shrink-0">
          <span>💡 Defeat sharks or raids for 10x Shark Meat. Tapping fish harvests fish & minnows.</span>
          <button
            onClick={onClose}
            className="font-bold bg-amber-600 hover:bg-amber-500 text-slate-950 px-5 py-2 rounded-xl transition cursor-pointer shadow-md"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
