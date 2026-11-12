import { ProfessionType, TycoonPayoutBasket, CaughtCreature, Inventory } from '../types/game';

export interface TycoonRankMeta {
  level: number;
  title: string;
  expNeeded: number;
  baseYieldDescription: string;
  perks: string;
  upgradeCostCoins: number;
}

export interface TycoonProfessionDefinition {
  type: ProfessionType;
  displayName: string;
  icon: string;
  category: 'Resource Extraction' | 'Harvesting & Foraging' | 'Commerce & Banking' | 'Health & Engineering';
  themeColor: string;
  stationName: string;
  stationWorldPos: { x: number; y: number; z: number };
  workAnimationHint: 'drilling' | 'grazing' | 'hunting' | 'trading' | 'vaulting' | 'healing' | 'building';
  ranks: Record<number, TycoonRankMeta>;
  calculateShiftYield: (level: number, hasBoost: boolean) => TycoonPayoutBasket;
}

export const TYCOON_PROFESSIONS: Record<ProfessionType, TycoonProfessionDefinition> = {
  unemployed: {
    type: 'unemployed',
    displayName: 'Unemployed Drifter',
    icon: '💤',
    category: 'Commerce & Banking',
    themeColor: 'slate',
    stationName: 'Open Ocean Current',
    stationWorldPos: { x: 0, y: 0, z: 0 },
    workAnimationHint: 'grazing',
    ranks: {
      1: {
        level: 1,
        title: 'Idle Swimmer',
        expNeeded: 50,
        baseYieldDescription: 'No resources generated. Enroll in Whale College or assign a Tycoon Job!',
        perks: 'Free to roam anywhere in the cove.',
        upgradeCostCoins: 0,
      },
    },
    calculateShiftYield: () => ({}),
  },
  miner: {
    type: 'miner',
    displayName: 'Abyssal Gem Miner',
    icon: '⛏️',
    category: 'Resource Extraction',
    themeColor: 'amber',
    stationName: 'Crystal Quarry & Gem Seam',
    stationWorldPos: { x: 16, y: -7.5, z: -17 },
    workAnimationHint: 'drilling',
    ranks: {
      1: {
        level: 1,
        title: 'Pebble Chipper',
        expNeeded: 60,
        baseYieldDescription: '+1 Stone, +1 Topaz every shift',
        perks: 'Extracts starter crystals from seafloor nodes.',
        upgradeCostCoins: 30,
      },
      2: {
        level: 2,
        title: 'Reef Excavator',
        expNeeded: 150,
        baseYieldDescription: '+2 Stone, +1 Quartz, +1 Topaz',
        perks: 'Learns to fracture quartz veins with acoustic sonar strikes.',
        upgradeCostCoins: 60,
      },
      3: {
        level: 3,
        title: 'Crystal Driller',
        expNeeded: 300,
        baseYieldDescription: '+2 Stone, +1 Ruby, +1 Quartz, +1 Iron',
        perks: 'Penetrates deep metamorphic rock; recovers rare Iron.',
        upgradeCostCoins: 110,
      },
      4: {
        level: 4,
        title: 'Geode Master',
        expNeeded: 600,
        baseYieldDescription: '+3 Stone, +2 Iron, +1 Sapphire, +1 Ruby',
        perks: 'Extracts luminous Sapphires and dense structural iron.',
        upgradeCostCoins: 180,
      },
      5: {
        level: 5,
        title: 'Diamond Baron',
        expNeeded: 1200,
        baseYieldDescription: '+3 Iron, +1 Amethyst, +1 Sapphire, +1 Ruby, +30 Coins',
        perks: 'Master tycoon excavator. Regular Amethyst & Coin dividend yields.',
        upgradeCostCoins: 300,
      },
    },
    calculateShiftYield: (lvl: number, hasBoost: boolean) => {
      // 10x HUGE production boost for Stone & Ore Miner activities
      const mult = (hasBoost ? 2 : 1) * 10;
      switch (Math.min(5, Math.max(1, lvl))) {
        case 1:
          return { stone: 1 * mult, topaz: 1 * mult };
        case 2:
          return { stone: 2 * mult, topaz: 1 * mult, quartz: 1 * mult };
        case 3:
          return { stone: 2 * mult, ruby: 1 * mult, quartz: 1 * mult, iron: 1 * mult };
        case 4:
          return { stone: 3 * mult, iron: 2 * mult, sapphire: 1 * mult, ruby: 1 * mult };
        case 5:
        default:
          return { iron: 3 * mult, amethyst: 1 * mult, sapphire: 1 * mult, ruby: 1 * mult, coins: 30 * mult };
      }
    },
  },
  forager: {
    type: 'forager',
    displayName: 'Kelp Forest Forager',
    icon: '🌿',
    category: 'Harvesting & Foraging',
    themeColor: 'emerald',
    stationName: 'Amber & Emerald Kelp Groves',
    stationWorldPos: { x: -17, y: -6.5, z: -11 },
    workAnimationHint: 'grazing',
    ranks: {
      1: {
        level: 1,
        title: 'Sprout Gatherer',
        expNeeded: 50,
        baseYieldDescription: '+2 Kelp Snacks, +1 Driftwood',
        perks: 'Gathers tender kelp shoots to keep the pod energized.',
        upgradeCostCoins: 25,
      },
      2: {
        level: 2,
        title: 'Canopy Harvester',
        expNeeded: 120,
        baseYieldDescription: '+3 Kelp Snacks, +1 Coral, +1 Driftwood',
        perks: 'Harvests pristine coral branchlets from reef crests.',
        upgradeCostCoins: 50,
      },
      3: {
        level: 3,
        title: 'Tide Botanist',
        expNeeded: 250,
        baseYieldDescription: '+4 Kelp Snacks, +2 Coral, +2 Driftwood',
        perks: 'Identifies ancient sea currents rich with timber salvage.',
        upgradeCostCoins: 90,
      },
      4: {
        level: 4,
        title: 'Kelp Grove Overseer',
        expNeeded: 500,
        baseYieldDescription: '+6 Kelp Snacks, +3 Coral, +3 Driftwood, +15 Coins',
        perks: 'Cultivates dense forest canopies yielding large snack baskets.',
        upgradeCostCoins: 150,
      },
      5: {
        level: 5,
        title: 'Marine Forest Tycoon',
        expNeeded: 1000,
        baseYieldDescription: '+8 Kelp Snacks, +5 Coral, +5 Driftwood, +35 Coins',
        perks: 'Supreme harvest yields. Constant surplus of feeding treats & building timber.',
        upgradeCostCoins: 260,
      },
    },
    calculateShiftYield: (lvl: number, hasBoost: boolean) => {
      const mult = hasBoost ? 2 : 1;
      switch (Math.min(5, Math.max(1, lvl))) {
        case 1:
          return { kelpSnacks: 2 * mult, driftwood: 1 * mult };
        case 2:
          return { kelpSnacks: 3 * mult, coral: 1 * mult, driftwood: 1 * mult };
        case 3:
          return { kelpSnacks: 4 * mult, coral: 2 * mult, driftwood: 2 * mult };
        case 4:
          return { kelpSnacks: 6 * mult, coral: 3 * mult, driftwood: 3 * mult, coins: 15 * mult };
        case 5:
        default:
          return { kelpSnacks: 8 * mult, coral: 5 * mult, driftwood: 5 * mult, coins: 35 * mult };
      }
    },
  },
  fisherman: {
    type: 'fisherman',
    displayName: 'Deep-Sea Fisherman',
    icon: '🎣',
    category: 'Harvesting & Foraging',
    themeColor: 'cyan',
    stationName: 'Schooling Feeding Grounds',
    stationWorldPos: { x: -14, y: -4.5, z: 15 },
    workAnimationHint: 'hunting',
    ranks: {
      1: {
        level: 1,
        title: 'Bait Caster',
        expNeeded: 55,
        baseYieldDescription: '+2 Fish Treats, +1 Whale/Shark Meat',
        perks: 'Nets silvery anchovies and fish treats for pod feeding.',
        upgradeCostCoins: 30,
      },
      2: {
        level: 2,
        title: 'School Tracker',
        expNeeded: 140,
        baseYieldDescription: '+3 Fish Treats, +2 Meat, +5 Coins',
        perks: 'Tracks migratory schools with ultrasonic click trains.',
        upgradeCostCoins: 60,
      },
      3: {
        level: 3,
        title: 'Deep Trawler',
        expNeeded: 280,
        baseYieldDescription: '+5 Fish Treats, +3 Meat, +15 Coins',
        perks: 'Dives into twilight trenches to harvest abundant protein.',
        upgradeCostCoins: 110,
      },
      4: {
        level: 4,
        title: 'Abyssal Harpooner',
        expNeeded: 550,
        baseYieldDescription: '+7 Fish Treats, +5 Meat, +25 Coins',
        perks: 'Subdues deep pelagic schools with effortless precision.',
        upgradeCostCoins: 175,
      },
      5: {
        level: 5,
        title: 'King of the Catch',
        expNeeded: 1100,
        baseYieldDescription: '+10 Fish Treats, +8 Meat, +50 Coins',
        perks: 'Unrivaled fishery tycoon. Never run out of treats to feed companions.',
        upgradeCostCoins: 280,
      },
    },
    calculateShiftYield: (lvl: number, hasBoost: boolean) => {
      const mult = hasBoost ? 2 : 1;
      switch (Math.min(5, Math.max(1, lvl))) {
        case 1:
          return { fishTreats: 2 * mult, whaleMeat: 1 * mult };
        case 2:
          return { fishTreats: 3 * mult, whaleMeat: 2 * mult, coins: 5 * mult };
        case 3:
          return { fishTreats: 5 * mult, whaleMeat: 3 * mult, coins: 15 * mult };
        case 4:
          return { fishTreats: 7 * mult, whaleMeat: 5 * mult, coins: 25 * mult };
        case 5:
        default:
          return { fishTreats: 10 * mult, whaleMeat: 8 * mult, coins: 50 * mult };
      }
    },
  },
  shopkeeper: {
    type: 'shopkeeper',
    displayName: 'Boutique Merchant',
    icon: '🏪',
    category: 'Commerce & Banking',
    themeColor: 'sky',
    stationName: 'Seashell Bazaar & Market Stall',
    stationWorldPos: { x: -7, y: -6.5, z: -7 },
    workAnimationHint: 'trading',
    ranks: {
      1: {
        level: 1,
        title: 'Shell Vendor',
        expNeeded: 50,
        baseYieldDescription: '+12 Coins every shift',
        perks: 'Trades polished shells and beach curios to visiting dolphins.',
        upgradeCostCoins: 35,
      },
      2: {
        level: 2,
        title: 'Souvenir Artisan',
        expNeeded: 130,
        baseYieldDescription: '+22 Coins, +1 Standard Flute chance (35%)',
        perks: 'Carves wooden musical flutes alongside coin sales.',
        upgradeCostCoins: 70,
      },
      3: {
        level: 3,
        title: 'Bazaar Trader',
        expNeeded: 270,
        baseYieldDescription: '+35 Coins, +1 Standard Flute guaranteed',
        perks: 'Established stall trading sea instruments directly for gold.',
        upgradeCostCoins: 120,
      },
      4: {
        level: 4,
        title: 'Emporium Director',
        expNeeded: 550,
        baseYieldDescription: '+55 Coins, +1 Silver Flute chance (50%)',
        perks: 'Imports polished silver flutes for taming higher rarity species.',
        upgradeCostCoins: 190,
      },
      5: {
        level: 5,
        title: 'Oceanic Retail Mogul',
        expNeeded: 1100,
        baseYieldDescription: '+90 Coins, +1 Silver Flute + 25% Golden Flute chance',
        perks: 'Boutique franchise magnate. Highest direct coin revenue generator.',
        upgradeCostCoins: 320,
      },
    },
    calculateShiftYield: (lvl: number, hasBoost: boolean) => {
      const mult = hasBoost ? 2 : 1;
      switch (Math.min(5, Math.max(1, lvl))) {
        case 1:
          return { coins: 12 * mult };
        case 2:
          return { coins: 22 * mult, standardFlutes: (Math.random() < 0.4 ? 1 : 0) * mult };
        case 3:
          return { coins: 35 * mult, standardFlutes: 1 * mult };
        case 4:
          return { coins: 55 * mult, silverFlutes: (Math.random() < 0.5 ? 1 : 0) * mult };
        case 5:
        default:
          return {
            coins: 90 * mult,
            silverFlutes: 1 * mult,
            goldenFlutes: (Math.random() < 0.35 ? 1 : 0) * mult,
          };
      }
    },
  },
  banker: {
    type: 'banker',
    displayName: 'High-Seas Financier',
    icon: '🏦',
    category: 'Commerce & Banking',
    themeColor: 'indigo',
    stationName: 'Submerged Vault & Coral Treasury',
    stationWorldPos: { x: -1, y: -6.5, z: -11 },
    workAnimationHint: 'vaulting',
    ranks: {
      1: {
        level: 1,
        title: 'Coin Teller',
        expNeeded: 65,
        baseYieldDescription: '+15 Coins every shift',
        perks: 'Counts gold coins and organizes pod treasury accounts.',
        upgradeCostCoins: 40,
      },
      2: {
        level: 2,
        title: 'Sand Account Clerk',
        expNeeded: 160,
        baseYieldDescription: '+30 Coins every shift',
        perks: 'Invests sand reserves in low-risk kelp exchange futures.',
        upgradeCostCoins: 80,
      },
      3: {
        level: 3,
        title: 'Investment Broker',
        expNeeded: 320,
        baseYieldDescription: '+50 Coins every shift',
        perks: 'Manages loan dividends and protects pod from debt feuds.',
        upgradeCostCoins: 140,
      },
      4: {
        level: 4,
        title: 'Coral Hedge Manager',
        expNeeded: 650,
        baseYieldDescription: '+75 Coins every shift',
        perks: 'Multiplies pod financial equity through compound returns.',
        upgradeCostCoins: 220,
      },
      5: {
        level: 5,
        title: 'Federal Marine Chair',
        expNeeded: 1300,
        baseYieldDescription: '+120 Coins every shift',
        perks: 'Ultimate financial titan. Hands-off passive wealth generation.',
        upgradeCostCoins: 350,
      },
    },
    calculateShiftYield: (lvl: number, hasBoost: boolean) => {
      const mult = hasBoost ? 2 : 1;
      switch (Math.min(5, Math.max(1, lvl))) {
        case 1:
          return { coins: 15 * mult };
        case 2:
          return { coins: 30 * mult };
        case 3:
          return { coins: 50 * mult };
        case 4:
          return { coins: 75 * mult };
        case 5:
        default:
          return { coins: 120 * mult };
      }
    },
  },
  doctor: {
    type: 'doctor',
    displayName: 'Marine Physician',
    icon: '🩺',
    category: 'Health & Engineering',
    themeColor: 'rose',
    stationName: 'Wellness Coral Clinic',
    stationWorldPos: { x: 9, y: -5.0, z: 13 },
    workAnimationHint: 'healing',
    ranks: {
      1: {
        level: 1,
        title: 'First Aid Cadet',
        expNeeded: 50,
        baseYieldDescription: '+1 Kelp Snack (Medicinal), +8 Coins',
        perks: 'Treats mild fin scrapes and stabilizes sick pod members.',
        upgradeCostCoins: 35,
      },
      2: {
        level: 2,
        title: 'Fin Nurse',
        expNeeded: 130,
        baseYieldDescription: '+2 Kelp Snacks, +18 Coins',
        perks: 'Administers natural antibiotic kelp poultices.',
        upgradeCostCoins: 70,
      },
      3: {
        level: 3,
        title: 'Reef Surgeon',
        expNeeded: 270,
        baseYieldDescription: '+3 Kelp Snacks, +1 Ruby, +30 Coins',
        perks: 'Cures severe infections and repairs traumatic bite wounds.',
        upgradeCostCoins: 120,
      },
      4: {
        level: 4,
        title: 'Chief Medical Officer',
        expNeeded: 550,
        baseYieldDescription: '+4 Kelp Snacks, +2 Rubies, +50 Coins',
        perks: 'Clears lingering depression and feuds in pod families.',
        upgradeCostCoins: 190,
      },
      5: {
        level: 5,
        title: 'Pod Wellness Tycoon',
        expNeeded: 1100,
        baseYieldDescription: '+6 Kelp Snacks, +1 Amethyst, +80 Coins',
        perks: 'Full immunity shield for the pod against diseases and shark distress.',
        upgradeCostCoins: 300,
      },
    },
    calculateShiftYield: (lvl: number, hasBoost: boolean) => {
      const mult = hasBoost ? 2 : 1;
      switch (Math.min(5, Math.max(1, lvl))) {
        case 1:
          return { kelpSnacks: 1 * mult, coins: 8 * mult };
        case 2:
          return { kelpSnacks: 2 * mult, coins: 18 * mult };
        case 3:
          return { kelpSnacks: 3 * mult, ruby: 1 * mult, coins: 30 * mult };
        case 4:
          return { kelpSnacks: 4 * mult, ruby: 2 * mult, coins: 50 * mult };
        case 5:
        default:
          return { kelpSnacks: 6 * mult, amethyst: 1 * mult, coins: 80 * mult };
      }
    },
  },
  architect: {
    type: 'architect',
    displayName: 'Seabed Architect',
    icon: '🏗️',
    category: 'Health & Engineering',
    themeColor: 'teal',
    stationName: 'Underwater Drydock & Scaffolding',
    stationWorldPos: { x: 0, y: -7.5, z: -19 },
    workAnimationHint: 'building',
    ranks: {
      1: {
        level: 1,
        title: 'Draftsman',
        expNeeded: 55,
        baseYieldDescription: '+2 Driftwood, +1 Stone, +1 Iron',
        perks: 'Surveys seabed terrain for new shell cottage foundations.',
        upgradeCostCoins: 35,
      },
      2: {
        level: 2,
        title: 'Mason',
        expNeeded: 140,
        baseYieldDescription: '+2 Iron, +2 Stone, +2 Driftwood',
        perks: 'Refines durable limestone blocks for housing upgrades.',
        upgradeCostCoins: 75,
      },
      3: {
        level: 3,
        title: 'Habitat Builder',
        expNeeded: 290,
        baseYieldDescription: '+3 Iron, +3 Stone, +3 Driftwood, +20 Coins',
        perks: 'Constructs spacious villas and lowers world building costs.',
        upgradeCostCoins: 130,
      },
      4: {
        level: 4,
        title: 'Shell Engineer',
        expNeeded: 580,
        baseYieldDescription: '+5 Iron, +4 Stone, +4 Driftwood, +40 Coins',
        perks: 'Architects reinforced titanium-shell shelters against shark raids.',
        upgradeCostCoins: 210,
      },
      5: {
        level: 5,
        title: 'Metropolis Architect',
        expNeeded: 1150,
        baseYieldDescription: '+8 Iron, +6 Stone, +6 Driftwood, +75 Coins',
        perks: 'Visionary civic builder. Endless stream of high-grade construction materials.',
        upgradeCostCoins: 320,
      },
    },
    calculateShiftYield: (lvl: number, hasBoost: boolean) => {
      const mult = hasBoost ? 2 : 1;
      switch (Math.min(5, Math.max(1, lvl))) {
        case 1:
          return { driftwood: 2 * mult, stone: 1 * mult, iron: 1 * mult };
        case 2:
          return { iron: 2 * mult, stone: 2 * mult, driftwood: 2 * mult };
        case 3:
          return { iron: 3 * mult, stone: 3 * mult, driftwood: 3 * mult, coins: 20 * mult };
        case 4:
          return { iron: 5 * mult, stone: 4 * mult, driftwood: 4 * mult, coins: 40 * mult };
        case 5:
        default:
          return { iron: 8 * mult, stone: 6 * mult, driftwood: 6 * mult, coins: 75 * mult };
      }
    },
  },
};

/**
 * Merge a payout basket into an existing basket
 */
export function mergePayoutBasket(
  base: TycoonPayoutBasket = {},
  add: TycoonPayoutBasket = {}
): TycoonPayoutBasket {
  const result: TycoonPayoutBasket = { ...base };
  const keys = Object.keys(add) as (keyof TycoonPayoutBasket)[];
  for (const k of keys) {
    result[k] = (result[k] || 0) + (add[k] || 0);
  }
  return result;
}

/**
 * Format a payout basket into a human-readable badge string
 */
export function formatPayoutBasket(basket: TycoonPayoutBasket): string {
  const parts: string[] = [];
  if (basket.coins) parts.push(`+${basket.coins} 🪙`);
  if (basket.fishTreats) parts.push(`+${basket.fishTreats} 🐟`);
  if (basket.kelpSnacks) parts.push(`+${basket.kelpSnacks} 🌿`);
  if (basket.driftwood) parts.push(`+${basket.driftwood} 🪵`);
  if (basket.coral) parts.push(`+${basket.coral} 🪸`);
  if (basket.stone) parts.push(`+${basket.stone} 🪨`);
  if (basket.iron) parts.push(`+${basket.iron} 🔩`);
  if (basket.topaz) parts.push(`+${basket.topaz} 💎 Topaz`);
  if (basket.quartz) parts.push(`+${basket.quartz} 💎 Quartz`);
  if (basket.ruby) parts.push(`+${basket.ruby} 💎 Ruby`);
  if (basket.sapphire) parts.push(`+${basket.sapphire} 💎 Sapphire`);
  if (basket.amethyst) parts.push(`+${basket.amethyst} 💎 Amethyst`);
  if (basket.whaleMeat || basket.sharkMeat) parts.push(`+${(basket.whaleMeat || 0) + (basket.sharkMeat || 0)} 🍖`);
  if (basket.standardFlutes) parts.push(`+${basket.standardFlutes} 🎵 Std`);
  if (basket.silverFlutes) parts.push(`+${basket.silverFlutes} 🎵 Silv`);
  if (basket.goldenFlutes) parts.push(`+${basket.goldenFlutes} 🎵 Gold`);

  return parts.length > 0 ? parts.join(', ') : 'No items';
}

/**
 * Deposit a payout basket directly into inventory
 */
export function depositBasketIntoInventory(
  inventory: Inventory,
  basket: TycoonPayoutBasket
): { updatedInventory: Inventory; totalItems: number } {
  let totalItems = 0;
  const updated = { ...inventory };

  if (basket.coins) {
    updated.playerCoins += basket.coins;
    totalItems += basket.coins;
  }
  if (basket.fishTreats) {
    updated.fishTreats += basket.fishTreats;
    totalItems += basket.fishTreats;
  }
  if (basket.kelpSnacks) {
    updated.kelpSnacks += basket.kelpSnacks;
    totalItems += basket.kelpSnacks;
  }
  if (basket.driftwood) {
    updated.driftwood += basket.driftwood;
    totalItems += basket.driftwood;
  }
  if (basket.coral) {
    updated.coral += basket.coral;
    totalItems += basket.coral;
  }
  if (basket.stone) {
    updated.stone += basket.stone;
    totalItems += basket.stone;
  }
  if (basket.iron) {
    updated.iron += basket.iron;
    totalItems += basket.iron;
  }
  if (basket.topaz) {
    updated.topaz += basket.topaz;
    totalItems += basket.topaz;
  }
  if (basket.quartz) {
    updated.quartz += basket.quartz;
    totalItems += basket.quartz;
  }
  if (basket.ruby) {
    updated.ruby += basket.ruby;
    totalItems += basket.ruby;
  }
  if (basket.sapphire) {
    updated.sapphire += basket.sapphire;
    totalItems += basket.sapphire;
  }
  if (basket.amethyst) {
    updated.amethyst += basket.amethyst;
    totalItems += basket.amethyst;
  }
  if (basket.whaleMeat) {
    updated.whaleMeat += basket.whaleMeat;
    totalItems += basket.whaleMeat;
  }
  if (basket.sharkMeat) {
    updated.sharkMeat += basket.sharkMeat;
    totalItems += basket.sharkMeat;
  }
  if (basket.standardFlutes) {
    updated.standardFlutes += basket.standardFlutes;
    totalItems += basket.standardFlutes;
  }
  if (basket.silverFlutes) {
    updated.silverFlutes += basket.silverFlutes;
    totalItems += basket.silverFlutes;
  }
  if (basket.goldenFlutes) {
    updated.goldenFlutes += basket.goldenFlutes;
    totalItems += basket.goldenFlutes;
  }

  return { updatedInventory: updated, totalItems };
}

/**
 * Handle Petting an Overworld Worker
 * - Boosts Morale by +25 (max 100)
 * - Awards +20 Work EXP
 * - Returns updated creature
 */
export function petWorker(creature: CaughtCreature): {
  updatedCreature: CaughtCreature;
  moraleGain: number;
  expGain: number;
  leveledUp: boolean;
} {
  const currentCareer = creature.career || { profession: 'unemployed', level: 1 };
  const currentMorale = currentCareer.morale ?? 75;
  const newMorale = Math.min(100, currentMorale + 25);
  const expGain = 20;
  const currentExp = currentCareer.workExp ?? 0;
  const newExp = currentExp + expGain;
  const currentLevel = Math.min(5, Math.max(1, currentCareer.level || 1));

  const profDef = TYCOON_PROFESSIONS[currentCareer.profession] || TYCOON_PROFESSIONS.unemployed;
  const rankMeta = profDef.ranks[currentLevel];
  const targetExp = rankMeta ? rankMeta.expNeeded : 100;

  let finalLevel = currentLevel;
  let finalExp = newExp;
  let leveledUp = false;

  if (currentLevel < 5 && newExp >= targetExp) {
    finalLevel += 1;
    finalExp = newExp - targetExp;
    leveledUp = true;
  }

  const updatedCreature: CaughtCreature = {
    ...creature,
    career: {
      ...currentCareer,
      morale: newMorale,
      workExp: finalExp,
      level: finalLevel,
    },
  };

  return { updatedCreature, moraleGain: 25, expGain, leveledUp };
}

/**
 * Handle Feeding an Overworld Worker
 * - Consumes 1 Fish Treat or Kelp Snack
 * - Fully restores Stamina to 100
 * - Grants 45-second 2x Speed / Double Production Boost!
 */
export function feedWorker(
  creature: CaughtCreature,
  feedType: 'fish' | 'kelp'
): {
  updatedCreature: CaughtCreature;
  boostDurationSec: number;
} {
  const currentCareer = creature.career || { profession: 'unemployed', level: 1 };
  const boostDurationMs = 45 * 1000; // 45 seconds of 2x boost
  const now = Date.now();

  const updatedCreature: CaughtCreature = {
    ...creature,
    career: {
      ...currentCareer,
      stamina: 100,
      morale: Math.min(100, (currentCareer.morale ?? 75) + 15),
      workBoostTimer: now + boostDurationMs,
      workExp: (currentCareer.workExp ?? 0) + (feedType === 'fish' ? 30 : 20),
    },
  };

  return { updatedCreature, boostDurationSec: 45 };
}

/**
 * Promote / Level Up a Worker using coins or exp
 */
export function promoteWorker(
  creature: CaughtCreature,
  playerCoins: number
): {
  updatedCreature: CaughtCreature;
  cost: number;
  success: boolean;
  message: string;
} {
  const currentCareer = creature.career;
  if (!currentCareer || currentCareer.profession === 'unemployed') {
    return { updatedCreature: creature, cost: 0, success: false, message: 'Assign a Tycoon job first!' };
  }

  const curLevel = currentCareer.level || 1;
  if (curLevel >= 5) {
    return { updatedCreature: creature, cost: 0, success: false, message: 'Already reached Max Tycoon Rank (Level 5)!' };
  }

  const profDef = TYCOON_PROFESSIONS[currentCareer.profession];
  const nextRank = curLevel + 1;
  const cost = profDef.ranks[curLevel]?.upgradeCostCoins || 50;

  if (playerCoins < cost) {
    return { updatedCreature: creature, cost, success: false, message: `Need ${cost} Coins for Tycoon Promotion!` };
  }

  const updatedCreature: CaughtCreature = {
    ...creature,
    career: {
      ...currentCareer,
      level: nextRank,
      workExp: 0,
      morale: 100,
      stamina: 100,
    },
  };

  return {
    updatedCreature,
    cost,
    success: true,
    message: `🌟 Promoted ${creature.name} to Level ${nextRank} ${profDef.ranks[nextRank]?.title}!`,
  };
}
