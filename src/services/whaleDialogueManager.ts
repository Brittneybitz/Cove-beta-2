import { CaughtCreature } from '../types/game';

export type WhaleDialect = 'slang' | 'normal' | 'uppity';

export interface WhaleSpeechBubbleData {
  id: string;
  whaleId: string;
  whaleName: string;
  dialect: WhaleDialect;
  text: string;
  screenPos: { x: number; y: number };
  targetName?: string;
  expiresAt: number;
}

/**
 * Categorizes whale dialect by socio-economic status and education level:
 * - Uneducated / low money: AAVE & authentic ocean slang
 * - Moderate money & education: Normal, everyday casual English
 * - High money & college experience: Uppity, pretentious, high-society vocabulary
 */
export function getWhaleDialect(whale: CaughtCreature): WhaleDialect {
  const collegeLvl = whale.career?.level || 0;
  const wallet = whale.economy?.wallet || 0;
  const isEvicted = !!whale.economy?.isEvicted;

  // High money and high college experience (Level 4 - 5)
  if (collegeLvl >= 4 && wallet >= 90 && !isEvicted) {
    return 'uppity';
  }

  // Moderate money and some college experience (Level 2 - 3)
  if ((collegeLvl >= 2 && wallet >= 35) || (wallet >= 70 && !isEvicted)) {
    return 'normal';
  }

  // Low education & low money: speaks in AAVE and ocean slang
  return 'slang';
}

// 1. LOOKED AT FOR 5 SECONDS (Solo monologue directed at player)
export const LOOK_AT_5S_DIALOGUES: Record<WhaleDialect, string[]> = {
  slang: [
    "Ayo fam, why you starin' at my blowhole like that? Rent out here trippin fr fr, I'm just tryin' to get my coins up!",
    "Finna catch these minnows real quick, on god. You lookin' at me like you got some extra kelp to slide over!",
    "No cap bruh, you starin' for 5 whole seconds. What's good? Free my man Oreo, the system stay tryin' to lock us up!",
    "Man, these landlord whales be taxing heavy on the reef. I'm out here grindin' in the trenches, you feel me?",
    "Ayo, don't be clockin' my swimming routine! We out here surviving off krill scraps and vibes, straight up.",
    "Bruh, you starin' like you the coral police. I ain't bite nobody today, I'm keepin' it peaceful on everything!",
  ],
  normal: [
    "Hey there! You've been watching me swim for a while now. The water currents are really pleasant today, aren't they?",
    "Hello! Just catching a quick breath between shifts. Hoping to save up enough coins for a new shell cottage soon.",
    "Good to see you! Have you spotted any good schools of fish near the reef? I'm thinking of doing some foraging.",
    "Hey! I'm keeping my bills paid and staying out of trouble. Honest work at the stations keeps the pod moving forward.",
    "Oh, hi! Always nice when a companion stops to check in. Let me know if you need help finding the crystal quarry!",
  ],
  uppity: [
    "Pardon me, darling, but is there a particular reason you've been gazing at my hydrodynamic form for five whole seconds?",
    "One must cultivate an appreciation for high-benthic aesthetics, but staring is rather gauche in polite cetacean society.",
    "As an accredited Master of Marine Sciences, I assure you my acoustic echolocation frequency is of the finest pedigree.",
    "Shall we converse, or do you simply admire the pristine luster of my blubber? My quarterly dividends are flourishing, naturally.",
    "Do take note, darling: one does not simply linger in the presence of greatness without offering a vintage kelp aperitif.",
  ],
};

// 2. PLAYER PASSES THEIR HITBOX (Proximity brush / swim-by)
export const HITBOX_PASS_DIALOGUES: Record<WhaleDialect, string[]> = {
  slang: [
    "Ayo watch the slipstream, fam! You almost clipped my left flipper, on god!",
    "Whoa there, heavy on the hydro-jets! Watch the hitbox, bruh!",
    "Yooo, passin' through real swift! Leave some bubbles for the rest of us!",
    "Ayyy, my guy zoomin'! Don't bring none of them sharks behind you though, no cap!",
    "Hold up kinfolk, you got that quick flick! Where the function at tonight?",
  ],
  normal: [
    "Whoops, pardon my drift! Good to see you swimming by!",
    "Hey, careful with the current there! Have a safe swim through the cove!",
    "Nice glide! The slipstream behind you is pretty strong today.",
    "Oh, excuse me! Didn't mean to bump your path. Catch you around!",
  ],
  uppity: [
    "Mercy! Do mind one's nautical distance, darling. That coarse wake of yours nearly ruffled my dorsal composure.",
    "Exquisite propulsion, though perhaps a tad uncouth to brush past a distinguished academician so closely.",
    "Heavens! A polite cetacean signals with a gentle sonar chirp before overtaking one's private current.",
    "Do watch the nautical clearance, darling. One cannot purchase such pristine scales at the common bazaar.",
  ],
};

// 3. WHALE-TO-WHALE HITBOX CONTACT (Two whales touching hitboxes / conversational dialogue)
export const WHALE_TO_WHALE_CONVERSATIONS: {
  speakerDialect: WhaleDialect;
  text: string;
}[] = [
  // Slang conversations
  {
    speakerDialect: 'slang',
    text: "Ayo what's good, kinfolk! Watch your fins, you bumpin' heavy into my current fr fr!",
  },
  {
    speakerDialect: 'slang',
    text: "Y'all hear bout that court trial? Judge Barnacle wildin' out with that gavel on god!",
  },
  {
    speakerDialect: 'slang',
    text: "Put me on game, where the fresh shrimp at? I'm starvin' out here on the street!",
  },
  {
    speakerDialect: 'slang',
    text: "No cap, we gotta get that bail money together. Free my man before they transfer him to the reef!",
  },
  // Normal conversations
  {
    speakerDialect: 'normal',
    text: "Hey neighbor! Nice day for a cruise through the reef, isn't it? Water is crystal clear.",
  },
  {
    speakerDialect: 'normal',
    text: "Pardon me there! Current pushed me a bit close. Hope your work shift is going smoothly!",
  },
  {
    speakerDialect: 'normal',
    text: "Did you hear about the new classes at Whale College? Thinking about enrolling next semester.",
  },
  {
    speakerDialect: 'normal',
    text: "Stay safe out there! Shark raids have been picking up near the outer reef boundary.",
  },
  // Uppity conversations
  {
    speakerDialect: 'uppity',
    text: "Oh do mind the perimeter, darling. That unrefined blubber of yours is infringing upon my slipstream.",
  },
  {
    speakerDialect: 'uppity',
    text: "Ah, colleague! Splendid dissertation on benthic hydrodynamics at the Institute yesterday, simply marvelous.",
  },
  {
    speakerDialect: 'uppity',
    text: "Indeed, the common riff-raff on the reef lack proper etiquette. One must maintain standards.",
  },
  {
    speakerDialect: 'uppity',
    text: "Shall we convene at the Nautilus estate later for imported phytoplankton tea? Do RSVP promptly.",
  },
];

export const LAVISH_SLACKING_DIALOGUES: Record<WhaleDialect, string[]> = {
  slang: [
    "Ayo forget that shift for a minute, watch me hit this underwater moonwalk real quick! 🕺✨",
    "Man I'm too fly to be minin' rocks all day, on god! Look at this fin spin! 💃🔥",
    "Catch me if you can bruh! I'm lavish with it, we vibin' in the current! 🪩",
  ],
  normal: [
    "Wheeee! It's so nice to take an impromptu dance break! Look at this loop-de-loop! 🌊✨",
    "I just felt like dancing and twirling! Work can wait just five minutes, can't it? 💃",
    "Catch me if you can! The current feels way too good to stay stuck at the station! 🐬",
  ],
  uppity: [
    "One is far too distinguished for manual labor at this hour, darling! Behold my pirouette! 💃👑",
    "Mining? In this bespoke blubber? Preposterous! A creature of my stature deserves champagne bubbles! ✨",
    "Catch me if your plebeian flippers can keep pace, darling! Wheeeee! 🪩✨",
  ],
};

export const LAVISH_CAUGHT_DIALOGUES: Record<WhaleDialect, string[]> = {
  slang: [
    "Aight aight, you caught me! My bad fam, headin' back to the station now! 😅🧼",
    "Dang you quick with it! Okay okay, back on the grind, let's get these coins! 🪙",
  ],
  normal: [
    "Oops! You caught me red-finned! Alright, back to work I go! 😅🌊",
    "Haha you got me! Okay, time to be productive again. Thanks for keeping me on track!",
  ],
  uppity: [
    "Mercy, you actually pursued me! Very well, darling, I shall resume my executive duties. 👑",
    "Busted! Even aristocracy must answer to the pod supervisor, it appears. Back to work! ✨",
  ],
};

/**
 * Generates an authentic, whale-themed speech bubble based on dialect and trigger context.
 */
export function generateWhaleDialogue(
  whale: CaughtCreature,
  trigger: 'look_5s' | 'hitbox_pass' | 'whale_to_whale' | 'lavish_slacking' | 'lavish_caught',
  targetWhale?: CaughtCreature
): string {
  const dialect = getWhaleDialect(whale);

  if (trigger === 'look_5s') {
    const pool = LOOK_AT_5S_DIALOGUES[dialect];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  if (trigger === 'hitbox_pass') {
    const pool = HITBOX_PASS_DIALOGUES[dialect];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  if (trigger === 'whale_to_whale') {
    const matching = WHALE_TO_WHALE_CONVERSATIONS.filter(
      (c) => c.speakerDialect === dialect
    );
    const chosen = matching[Math.floor(Math.random() * matching.length)];
    if (targetWhale) {
      return `${chosen.text} (${targetWhale.nickname || targetWhale.name})`;
    }
    return chosen.text;
  }

  if (trigger === 'lavish_slacking') {
    const pool = LAVISH_SLACKING_DIALOGUES[dialect];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  if (trigger === 'lavish_caught') {
    const pool = LAVISH_CAUGHT_DIALOGUES[dialect];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  return "Whale chirps softly in the ocean current... 🌊";
}

