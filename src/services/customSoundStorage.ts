// Storage and playback service for custom user MP3 and audio uploads
export type CustomSoundSlot =
  | 'ambient_bgm'
  | 'rave_music'
  | 'jail_siren'
  | 'court_gavel'
  | 'coin_chime';

export interface CustomSoundConfig {
  slot: CustomSoundSlot;
  dataUrl: string; // Base64 Data URL (data:audio/mp3;base64,... or data:audio/mpeg;base64,...)
  fileName: string;
  duration?: number;
  fileSize?: number;
  volume: number; // 0.0 - 1.0
  loop?: boolean;
  lastUpdated: number;
}

export interface SoundSlotMeta {
  slot: CustomSoundSlot;
  label: string;
  category: 'music' | 'sfx';
  emoji: string;
  description: string;
  defaultDescription: string;
  defaultLoop?: boolean;
}

export const SOUND_SLOT_METAS: SoundSlotMeta[] = [
  {
    slot: 'ambient_bgm',
    label: 'Ocean Background Music (BGM)',
    category: 'music',
    emoji: '🌊',
    description: 'Continuous soundtrack played while swimming and exploring Whale Cove.',
    defaultDescription: 'Synthesized D-minor 9 ambient chord pads & slow ocean wave wash generator.',
    defaultLoop: true,
  },
  {
    slot: 'rave_music',
    label: 'Rave Candy Disco Track',
    category: 'music',
    emoji: '🍬',
    description: 'High-energy soundtrack played during the 2-minute Rave Candy party frenzy.',
    defaultDescription: '136 BPM Darude - Sandstorm synthesized sawtooth lead & 4-on-the-floor kick.',
    defaultLoop: true,
  },
  {
    slot: 'jail_siren',
    label: 'Whale Jail Police Siren',
    category: 'sfx',
    emoji: '🚨',
    description: 'Siren played when aggressive whales are convicted in court or sent to Whale Jail.',
    defaultDescription: 'Dual-tone high-frequency oceanic police patrol siren.',
    defaultLoop: false,
  },
  {
    slot: 'court_gavel',
    label: 'Whale Court Gavel',
    category: 'sfx',
    emoji: '⚖️',
    description: 'Heavy wooden gavel slam played when Chief Justice Barnacle delivers a court verdict.',
    defaultDescription: 'Resonant underwater sonic strike and resonant gavel crack.',
    defaultLoop: false,
  },
  {
    slot: 'coin_chime',
    label: 'Coin Frenzy Chime',
    category: 'sfx',
    emoji: '🪙',
    description: 'Chime sound played when showering bonus coins during rave frenzy or collecting payouts.',
    defaultDescription: 'Dual-tone synthesized crystal gold coin chime.',
    defaultLoop: false,
  },
];

const DB_NAME = 'WhaleCoveCustomSoundDB';
const DB_VERSION = 1;
const STORE_NAME = 'custom_sounds';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slot' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// In-memory HTMLAudioElement cache for instant low-latency playback
const activeAudioCache: Partial<Record<CustomSoundSlot, HTMLAudioElement>> = {};

// Background Music active looping instance
let activeBgmAudio: HTMLAudioElement | null = null;
let isBgmPlaying = false;

// Rave active music instance
let activeRaveAudio: HTMLAudioElement | null = null;

export async function saveCustomSound(
  slot: CustomSoundSlot,
  dataUrl: string,
  fileName: string,
  duration?: number,
  fileSize?: number,
  volume = 0.8,
  loop?: boolean
): Promise<void> {
  const meta = SOUND_SLOT_METAS.find((m) => m.slot === slot);
  const shouldLoop = loop !== undefined ? loop : !!meta?.defaultLoop;

  const record: CustomSoundConfig = {
    slot,
    dataUrl,
    fileName,
    duration,
    fileSize,
    volume,
    loop: shouldLoop,
    lastUpdated: Date.now(),
  };

  // Pre-create and cache Audio instance
  try {
    const audio = new Audio(dataUrl);
    audio.volume = volume;
    audio.loop = shouldLoop;
    activeAudioCache[slot] = audio;
  } catch {
    // Ignore initial audio decode error
  }

  // 1. Save to IndexedDB
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[CustomSoundStorage] IndexedDB save failed, fallback to localStorage:', err);
  }

  // 2. Backup to localStorage if size allows (< 2.5MB)
  try {
    if (dataUrl.length < 2_500_000) {
      localStorage.setItem(`custom_sound_${slot}`, JSON.stringify(record));
    }
  } catch {
    // LocalStorage quota protection
  }
}

export async function getCustomSound(slot: CustomSoundSlot): Promise<CustomSoundConfig | null> {
  // Check IndexedDB
  try {
    const db = await openDB();
    const result = await new Promise<CustomSoundConfig | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(slot);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
    if (result) {
      if (!activeAudioCache[slot]) {
        const audio = new Audio(result.dataUrl);
        audio.volume = result.volume ?? 0.8;
        audio.loop = !!result.loop;
        activeAudioCache[slot] = audio;
      }
      return result;
    }
  } catch {
    // Fallback to localStorage
  }

  try {
    const local = localStorage.getItem(`custom_sound_${slot}`);
    if (local) {
      const parsed = JSON.parse(local) as CustomSoundConfig;
      if (!activeAudioCache[slot]) {
        const audio = new Audio(parsed.dataUrl);
        audio.volume = parsed.volume ?? 0.8;
        audio.loop = !!parsed.loop;
        activeAudioCache[slot] = audio;
      }
      return parsed;
    }
  } catch {
    // Ignore
  }

  return null;
}

export async function getAllCustomSounds(): Promise<Partial<Record<CustomSoundSlot, CustomSoundConfig>>> {
  const result: Partial<Record<CustomSoundSlot, CustomSoundConfig>> = {};

  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = req.result as CustomSoundConfig[];
        list.forEach((item) => {
          result[item.slot] = item;
          if (!activeAudioCache[item.slot]) {
            const audio = new Audio(item.dataUrl);
            audio.volume = item.volume ?? 0.8;
            audio.loop = !!item.loop;
            activeAudioCache[item.slot] = audio;
          }
        });
        resolve();
      };
      req.onerror = () => resolve();
    });
  } catch {
    // Fallback
  }

  // Merge localStorage if missing from IndexedDB
  SOUND_SLOT_METAS.forEach((m) => {
    if (!result[m.slot]) {
      try {
        const local = localStorage.getItem(`custom_sound_${m.slot}`);
        if (local) {
          const parsed = JSON.parse(local) as CustomSoundConfig;
          result[m.slot] = parsed;
          if (!activeAudioCache[m.slot]) {
            const audio = new Audio(parsed.dataUrl);
            audio.volume = parsed.volume ?? 0.8;
            audio.loop = !!parsed.loop;
            activeAudioCache[m.slot] = audio;
          }
        }
      } catch {
        // Ignore
      }
    }
  });

  return result;
}

export async function deleteCustomSound(slot: CustomSoundSlot): Promise<void> {
  const audio = activeAudioCache[slot];
  if (audio) {
    audio.pause();
    audio.src = '';
    delete activeAudioCache[slot];
  }

  if (slot === 'ambient_bgm' && activeBgmAudio) {
    activeBgmAudio.pause();
    activeBgmAudio = null;
    isBgmPlaying = false;
  }

  if (slot === 'rave_music' && activeRaveAudio) {
    activeRaveAudio.pause();
    activeRaveAudio = null;
  }

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(slot);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore
  }

  try {
    localStorage.removeItem(`custom_sound_${slot}`);
  } catch {
    // Ignore
  }
}

export function isCustomSoundAvailable(slot: CustomSoundSlot): boolean {
  return !!activeAudioCache[slot];
}

/**
 * Play custom sound for a slot. Returns true if played, false if default synthesized sound should be used.
 */
export function playCustomSound(slot: CustomSoundSlot, customVolume?: number): boolean {
  const audio = activeAudioCache[slot];
  if (!audio) return false;

  try {
    audio.currentTime = 0;
    if (customVolume !== undefined) {
      audio.volume = Math.max(0, Math.min(1, customVolume));
    }
    audio.play().catch(() => {});
    return true;
  } catch {
    return false;
  }
}

export function stopCustomSound(slot: CustomSoundSlot): void {
  const audio = activeAudioCache[slot];
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
}

// Background Music Handlers
export function playCustomBgm(volume = 0.65): boolean {
  const audio = activeAudioCache['ambient_bgm'];
  if (!audio) return false;

  try {
    audio.loop = true;
    audio.volume = volume;
    activeBgmAudio = audio;
    audio.play().catch(() => {});
    isBgmPlaying = true;
    return true;
  } catch {
    return false;
  }
}

export function stopCustomBgm(): void {
  if (activeBgmAudio) {
    activeBgmAudio.pause();
    activeBgmAudio.currentTime = 0;
    activeBgmAudio = null;
  }
  isBgmPlaying = false;
}

export function isCustomBgmActive(): boolean {
  return isBgmPlaying;
}

// Rave Music Handlers
export function playCustomRaveMusic(volume = 0.85): boolean {
  const audio = activeAudioCache['rave_music'];
  if (!audio) return false;

  try {
    audio.loop = true;
    audio.volume = volume;
    activeRaveAudio = audio;
    audio.play().catch(() => {});
    return true;
  } catch {
    return false;
  }
}

export function stopCustomRaveMusic(): void {
  if (activeRaveAudio) {
    activeRaveAudio.pause();
    activeRaveAudio.currentTime = 0;
    activeRaveAudio = null;
  }
}

// Initialize and populate audio cache on page load
if (typeof window !== 'undefined') {
  getAllCustomSounds().catch(() => {});
}

export function fileToDataUrl(file: Blob | File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as Data URL'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('FileReader error'));
    reader.readAsDataURL(file);
  });
}
