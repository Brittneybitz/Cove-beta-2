import {
  PlacedWorldItem,
  ShellHouse,
  Inventory,
  CaughtCreature,
  TimeOfDay,
} from '../types/game';
import { CustomModelConfig, ModelTarget } from './customModelStorage';

export interface GameSaveData {
  version: 2;
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  metadata: {
    coins: number;
    rosterCount: number;
    placedWorldItemsCount: number;
    housesCount: number;
    summary: string;
  };
  worldItems: PlacedWorldItem[];
  houses: ShellHouse[];
  inventory: Inventory;
  roster: CaughtCreature[];
  timeOfDay?: TimeOfDay;
  customModels?: Record<ModelTarget, CustomModelConfig>;
}

export interface SaveSlotMeta {
  id: string;
  defaultName: string;
  icon: string;
  isQuickSlot?: boolean;
}

export const SAVE_SLOT_DEFS: SaveSlotMeta[] = [
  { id: 'slot_1', defaultName: 'Slot 1: Sanctuary Cove', icon: '🏝️' },
  { id: 'slot_2', defaultName: 'Slot 2: Atlantis Metropolis', icon: '🏛️' },
  { id: 'slot_3', defaultName: 'Slot 3: Great Coral Reef', icon: '🪸' },
  { id: 'slot_4', defaultName: 'Slot 4: Custom Sandbox', icon: '📦' },
  { id: 'slot_quick', defaultName: '⚡ Quick Save / Auto-Save', icon: '⚡', isQuickSlot: true },
];

const LOCAL_STORAGE_PREFIX = 'whale_cove_save_';

/**
 * Saves game state into a named local slot.
 */
export function saveToSlot(
  slotId: string,
  name: string,
  state: {
    worldItems: PlacedWorldItem[];
    houses: ShellHouse[];
    inventory: Inventory;
    roster: CaughtCreature[];
    timeOfDay?: TimeOfDay;
    customModels?: Record<ModelTarget, CustomModelConfig>;
  }
): GameSaveData {
  const existing = loadFromSlot(slotId);
  const now = Date.now();

  const saveData: GameSaveData = {
    version: 2,
    id: slotId,
    name: name || existing?.name || `Save Slot ${slotId}`,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    metadata: {
      coins: state.inventory.playerCoins || 0,
      rosterCount: state.roster.length,
      placedWorldItemsCount: state.worldItems.length,
      housesCount: state.houses.length,
      summary: `${state.worldItems.length} items • ${state.roster.length} whales • 💰 ${state.inventory.playerCoins}`,
    },
    worldItems: state.worldItems,
    houses: state.houses,
    inventory: state.inventory,
    roster: state.roster,
    timeOfDay: state.timeOfDay || 'midday',
    customModels: state.customModels,
  };

  try {
    localStorage.setItem(LOCAL_STORAGE_PREFIX + slotId, JSON.stringify(saveData));
  } catch (err) {
    console.warn('Failed to save to localStorage slot:', err);
  }

  return saveData;
}

/**
 * Loads a save state from a local slot.
 */
export function loadFromSlot(slotId: string): GameSaveData | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_PREFIX + slotId);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as GameSaveData;
    }
  } catch (err) {
    console.warn(`Error reading save slot ${slotId}:`, err);
  }
  return null;
}

/**
 * Deletes a save slot.
 */
export function deleteSlot(slotId: string): void {
  try {
    localStorage.removeItem(LOCAL_STORAGE_PREFIX + slotId);
  } catch {}
}

/**
 * Returns all save slots with their live contents.
 */
export function getAllSlots(): Record<string, GameSaveData | null> {
  const result: Record<string, GameSaveData | null> = {};
  for (const def of SAVE_SLOT_DEFS) {
    result[def.id] = loadFromSlot(def.id);
  }
  return result;
}

/**
 * Exports a save state as a downloadable JSON file.
 */
export function exportSaveFile(data: GameSaveData, customFilename?: string): void {
  const filename =
    customFilename ||
    `WhaleCove_Save_${new Date().toISOString().slice(0, 10)}_${Date.now().toString().slice(-4)}.json`;

  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Imports and validates a JSON save file from disk.
 */
export function importSaveFile(file: File): Promise<GameSaveData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        // Basic schema verification
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Invalid JSON save file format.');
        }

        if (!Array.isArray(parsed.worldItems) && !Array.isArray(parsed.roster)) {
          throw new Error('File does not appear to be a valid Whale Cove save file.');
        }

        const validSave: GameSaveData = {
          version: 2,
          id: parsed.id || 'imported_' + Date.now(),
          name: parsed.name || file.name.replace(/\.json$/i, ''),
          createdAt: parsed.createdAt || Date.now(),
          updatedAt: parsed.updatedAt || Date.now(),
          metadata: {
            coins: parsed.inventory?.playerCoins ?? parsed.metadata?.coins ?? 0,
            rosterCount: Array.isArray(parsed.roster) ? parsed.roster.length : 0,
            placedWorldItemsCount: Array.isArray(parsed.worldItems) ? parsed.worldItems.length : 0,
            housesCount: Array.isArray(parsed.houses) ? parsed.houses.length : 0,
            summary: parsed.metadata?.summary || `Imported Save (${file.name})`,
          },
          worldItems: Array.isArray(parsed.worldItems) ? parsed.worldItems : [],
          houses: Array.isArray(parsed.houses) ? parsed.houses : [],
          inventory: {
            playerCoins: parsed.inventory?.playerCoins ?? 200,
            fishTreats: parsed.inventory?.fishTreats ?? 5,
            kelpSnacks: parsed.inventory?.kelpSnacks ?? 5,
            driftwood: parsed.inventory?.driftwood ?? 20,
            coral: parsed.inventory?.coral ?? 15,
            stone: parsed.inventory?.stone ?? 10,
            iron: parsed.inventory?.iron ?? 5,
            sand: parsed.inventory?.sand ?? 20,
            topaz: parsed.inventory?.topaz ?? 1,
            quartz: parsed.inventory?.quartz ?? 1,
            ruby: parsed.inventory?.ruby ?? 1,
            sapphire: parsed.inventory?.sapphire ?? 1,
            amethyst: parsed.inventory?.amethyst ?? 1,
            bloom: parsed.inventory?.bloom ?? 2,
            seaAnemone: parsed.inventory?.seaAnemone ?? 2,
            standardFlutes: parsed.inventory?.standardFlutes ?? 1,
            silverFlutes: parsed.inventory?.silverFlutes ?? 0,
            goldenFlutes: parsed.inventory?.goldenFlutes ?? 0,
            raveCandies: parsed.inventory?.raveCandies ?? 1,
            whaleMeat: parsed.inventory?.whaleMeat ?? 0,
            sharkMeat: parsed.inventory?.sharkMeat ?? 0,
            powerKelp: parsed.inventory?.powerKelp ?? 2,
            ironShell: parsed.inventory?.ironShell ?? 2,
            swiftFin: parsed.inventory?.swiftFin ?? 2,
            glowKelp: parsed.inventory?.glowKelp ?? 4,
            fish: parsed.inventory?.fish ?? 4,
            minnow: parsed.inventory?.minnow ?? 4,
            silverfish: parsed.inventory?.silverfish ?? 2,
            shrimp: parsed.inventory?.shrimp ?? 3,
            cake: parsed.inventory?.cake ?? 1,
            gift: parsed.inventory?.gift ?? 1,
            medicine: parsed.inventory?.medicine ?? 3,
          },
          roster: Array.isArray(parsed.roster) ? parsed.roster : [],
          timeOfDay: parsed.timeOfDay || 'midday',
          customModels: parsed.customModels,
        };

        resolve(validSave);
      } catch (err: any) {
        reject(new Error(err?.message || 'Failed to parse JSON file'));
      }
    };

    reader.onerror = () => reject(new Error('Failed to read file from disk'));
    reader.readAsText(file);
  });
}
