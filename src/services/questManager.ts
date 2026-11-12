export type QuestActionType =
  | 'forage_kelp'
  | 'harvest_fish'
  | 'pet_oreo'
  | 'feed_companion'
  | 'mine_gem'
  | 'wild_encounter'
  | 'craft_flute'
  | 'call_whale'
  | 'place_architect'
  | 'gamble_roll';

export interface DailyQuest {
  id: string;
  actionType: QuestActionType;
  category: 'forage' | 'care' | 'adventure' | 'craft' | 'social';
  title: string;
  description: string;
  icon: string;
  targetCount: number;
  currentCount: number;
  coinReward: number;
  completed: boolean;
  claimed: boolean;
}

export const QUEST_TEMPLATES: Omit<DailyQuest, 'id' | 'currentCount' | 'completed' | 'claimed'>[] = [
  {
    actionType: 'forage_kelp',
    category: 'forage',
    title: 'Forage 3 Kelp',
    description: 'Harvest amber kelp fronds swaying along the seafloor.',
    icon: '🌿',
    targetCount: 3,
    coinReward: 35,
  },
  {
    actionType: 'pet_oreo',
    category: 'care',
    title: 'Pet Oreo 3 Times',
    description: 'Show affection to Oreo in Screen Call mode or with tap-glass.',
    icon: '🐾',
    targetCount: 3,
    coinReward: 40,
  },
  {
    actionType: 'harvest_fish',
    category: 'forage',
    title: 'Catch 3 Fish Treats',
    description: 'Swim through swimming fish schools to harvest treats.',
    icon: '🐟',
    targetCount: 3,
    coinReward: 30,
  },
  {
    actionType: 'mine_gem',
    category: 'adventure',
    title: 'Mine 1 Seafloor Gem',
    description: 'Crack open a shimmering Topaz, Quartz, or Ruby seabed node.',
    icon: '💎',
    targetCount: 1,
    coinReward: 50,
  },
  {
    actionType: 'feed_companion',
    category: 'care',
    title: 'Feed Oreo Snacks',
    description: 'Feed Oreo 2 fish treats or kelp snacks to keep them happy.',
    icon: '🍎',
    targetCount: 2,
    coinReward: 30,
  },
  {
    actionType: 'call_whale',
    category: 'social',
    title: 'Whistle or Voice Call',
    description: 'Use your mic, whistle, or controller to call Oreo to your side.',
    icon: '🎶',
    targetCount: 2,
    coinReward: 35,
  },
  {
    actionType: 'wild_encounter',
    category: 'adventure',
    title: 'Encounter Wild Creature',
    description: 'Swim into the deep blue or summon a wild sea creature.',
    icon: '⚔️',
    targetCount: 1,
    coinReward: 45,
  },
  {
    actionType: 'craft_flute',
    category: 'craft',
    title: 'Craft a Sea Flute',
    description: 'Craft a Standard, Silver, or Golden flute from sea materials.',
    icon: '🪈',
    targetCount: 1,
    coinReward: 40,
  },
  {
    actionType: 'place_architect',
    category: 'craft',
    title: 'Architect Seafloor Snap',
    description: 'Snap-place any house, kelp grove, or coral in Architect mode.',
    icon: '🏗️',
    targetCount: 1,
    coinReward: 45,
  },
  {
    actionType: 'gamble_roll',
    category: 'social',
    title: 'Roll at Sunken Casino',
    description: 'Take a spin at the Sunken Casino dice table in Therapy & Drama.',
    icon: '🎲',
    targetCount: 1,
    coinReward: 30,
  },
];

const STORAGE_KEY = 'whale_cove_daily_quests_state_v1';
const LAST_DAY_KEY = 'whale_cove_daily_quests_day_v1';

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function generateDailyQuests(): DailyQuest[] {
  // Always include 'forage_kelp' and 'pet_oreo' as requested by the user, plus 2 other random objectives
  const mustHave = ['forage_kelp', 'pet_oreo'];
  const pool = QUEST_TEMPLATES.filter((t) => !mustHave.includes(t.actionType));

  // Shuffle the remaining pool
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const selectedTemplates = [
    ...QUEST_TEMPLATES.filter((t) => mustHave.includes(t.actionType)),
    ...shuffled.slice(0, 2),
  ];

  return selectedTemplates.map((template, idx) => ({
    ...template,
    id: `quest-${Date.now()}-${idx}-${template.actionType}`,
    currentCount: 0,
    completed: false,
    claimed: false,
  }));
}

export function loadSavedDailyQuests(): { quests: DailyQuest[]; bonusClaimed: boolean } {
  try {
    const today = getTodayKey();
    const lastDay = localStorage.getItem(LAST_DAY_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);

    if (lastDay === today && raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.quests) && parsed.quests.length > 0) {
        return {
          quests: parsed.quests,
          bonusClaimed: !!parsed.bonusClaimed,
        };
      }
    }

    // New day or first load
    const freshQuests = generateDailyQuests();
    const state = { quests: freshQuests, bonusClaimed: false };
    localStorage.setItem(LAST_DAY_KEY, today);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return state;
  } catch {
    const fallback = generateDailyQuests();
    return { quests: fallback, bonusClaimed: false };
  }
}

export function saveDailyQuests(quests: DailyQuest[], bonusClaimed: boolean): void {
  try {
    const today = getTodayKey();
    localStorage.setItem(LAST_DAY_KEY, today);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        quests,
        bonusClaimed,
      })
    );
  } catch {}
}
