// Storage and playback service for custom user MP3 and audio uploads
import {
  fetchProjectManifest,
  resolvePublicAssetUrl,
  syncSoundToProjectServer,
  deleteSoundOnProjectServer,
} from './projectAssetsClient';

export type CustomSoundSlot =
  | 'ambient_bgm'
  | 'rave_music'
  | 'jail_siren'
  | 'court_gavel'
  | 'coin_chime';

export interface CustomSoundConfig {
  slot: CustomSoundSlot;
  dataUrl: string; // Base64 Data URL OR resolved public asset URL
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
    defaultDescription: 'Dual-tone high-frequency oceanic patrol siren.',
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
const DELETED_MARKERS_KEY = 'whale_cove_sounds_deleted';

function getDeletedMarkers(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(DELETED_MARKERS_KEY) || '{}');
  } catch {
    return {};
  }
}

function setDeletedMarker(slot: string, ts?: number): void {
  try {
    const markers = getDeletedMarkers();
    if (ts === undefined) delete markers[slot];
    else markers[slot] = ts;
    localStorage.setItem(DELETED_MARKERS_KEY, JSON.stringify(markers));
  } catch {}
}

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
const activeConfigCache: Partial<Record<CustomSoundSlot, CustomSoundConfig>> = {};

// Background Music active looping instance
let activeBgmAudio: HTMLAudioElement | null = null;
let isBgmPlaying = false;

// Rave active music instance
let activeRaveAudio: HTMLAudioElement | null = null;

let globalAudioMuted = false;

type SoundChangeListener = (slot: CustomSoundSlot) => void;
const soundChangeListeners = new Set<SoundChangeListener>();

export function onCustomSoundChange(cb: SoundChangeListener): () => void {
  soundChangeListeners.add(cb);
  return () => soundChangeListeners.delete(cb);
}

function notifySoundChange(slot: CustomSoundSlot) {
  soundChangeListeners.forEach((cb) => {
    try {
      cb(slot);
    } catch {}
  });
}

function cacheAudioForRecord(record: CustomSoundConfig) {
  activeConfigCache[record.slot] = record;
  try {
    const existing = activeAudioCache[record.slot];
    if (existing && existing.src === record.dataUrl) {
      existing.volume = Math.max(0, Math.min(1, record.volume ?? 0.8));
      existing.loop = !!record.loop;
      existing.muted = globalAudioMuted;
      return;
    }
    const audio = new Audio(record.dataUrl);
    audio.preload = 'auto';
    audio.volume = Math.max(0, Math.min(1, record.volume ?? 0.8));
    audio.loop = !!record.loop;
    audio.muted = globalAudioMuted;
    activeAudioCache[record.slot] = audio;
  } catch {
    // Ignore decode setup errors
  }
}

export function setCustomAudioMuted(muted: boolean): void {
  globalAudioMuted = muted;
  Object.values(activeAudioCache).forEach((audio) => {
    if (audio) audio.muted = muted;
  });
  if (activeBgmAudio) activeBgmAudio.muted = muted;
  if (activeRaveAudio) activeRaveAudio.muted = muted;
}

export async function saveCustomSound(
  slot: CustomSoundSlot,
  dataUrl: string,
  fileName: string,
  duration?: number,
  fileSize?: number,
  volume = 0.8,
  loop?: boolean
): Promise<void> {
  const now = Date.now();
  setDeletedMarker(slot, undefined);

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
    lastUpdated: now,
  };

  cacheAudioForRecord(record);

  // If currently playing BGM or Rave and user edited that slot, update live playback
  if (slot === 'ambient_bgm' && isBgmPlaying && activeBgmAudio) {
    if (activeBgmAudio !== activeAudioCache['ambient_bgm']) {
      activeBgmAudio.pause();
      activeBgmAudio = activeAudioCache['ambient_bgm'] || null;
      if (activeBgmAudio) {
        activeBgmAudio.loop = shouldLoop;
        activeBgmAudio.volume = volume;
        activeBgmAudio.muted = globalAudioMuted;
        activeBgmAudio.play().catch(() => {});
      }
    } else {
      activeBgmAudio.volume = volume;
      activeBgmAudio.loop = shouldLoop;
    }
  }
  if (slot === 'rave_music' && activeRaveAudio) {
    if (activeRaveAudio !== activeAudioCache['rave_music']) {
      activeRaveAudio.pause();
      activeRaveAudio = activeAudioCache['rave_music'] || null;
      if (activeRaveAudio) {
        activeRaveAudio.loop = true;
        activeRaveAudio.volume = volume;
        activeRaveAudio.muted = globalAudioMuted;
        activeRaveAudio.play().catch(() => {});
      }
    } else {
      activeRaveAudio.volume = volume;
    }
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

  // 3. Persist to AI Studio project assets (public/assets/custom/sounds/)
  await syncSoundToProjectServer({
    slot,
    dataUrl: dataUrl.startsWith('data:') ? dataUrl : undefined,
    fileName,
    duration,
    fileSize,
    volume,
    loop: shouldLoop,
    lastUpdated: now,
  });

  notifySoundChange(slot);
}

export async function getCustomSound(slot: CustomSoundSlot): Promise<CustomSoundConfig | null> {
  const all = await getAllCustomSounds();
  return all[slot] || null;
}

export async function getAllCustomSounds(): Promise<Partial<Record<CustomSoundSlot, CustomSoundConfig>>> {
  const result: Partial<Record<CustomSoundSlot, CustomSoundConfig>> = {};
  const deletedMarkers = getDeletedMarkers();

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
          cacheAudioForRecord(item);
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
          cacheAudioForRecord(parsed);
        }
      } catch {
        // Ignore
      }
    }
  });

  // Merge project-persisted manifest sounds (public/assets/custom/manifest.json)
  try {
    const manifest = await fetchProjectManifest();
    if (manifest && manifest.sounds) {
      for (const [key, entry] of Object.entries(manifest.sounds)) {
        const slot = key as CustomSoundSlot;
        const manifestUpdated = entry.lastUpdated || 0;
        const deletedAt = deletedMarkers[slot] || 0;
        if (deletedAt > manifestUpdated) continue;

        const existing = result[slot];
        if (!existing || manifestUpdated > (existing.lastUpdated || 0)) {
          if (entry.assetPath) {
            const record: CustomSoundConfig = {
              slot,
              dataUrl: resolvePublicAssetUrl(entry.assetPath),
              fileName: entry.fileName,
              duration: entry.duration,
              fileSize: entry.fileSize,
              volume: entry.volume ?? 0.85,
              loop: entry.loop,
              lastUpdated: manifestUpdated,
            };
            result[slot] = record;
            cacheAudioForRecord(record);
          }
        }
      }
    }
  } catch {
    // Ignore manifest fetch failure
  }

  return result;
}

export async function deleteCustomSound(slot: CustomSoundSlot): Promise<void> {
  setDeletedMarker(slot, Date.now());
  delete activeConfigCache[slot];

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

  await deleteSoundOnProjectServer(slot);
  notifySoundChange(slot);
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
    audio.muted = globalAudioMuted;
    const targetVol =
      customVolume !== undefined ? customVolume : activeConfigCache[slot]?.volume ?? 0.85;
    audio.volume = Math.max(0, Math.min(1, targetVol));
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
export function playCustomBgm(volume?: number): boolean {
  const audio = activeAudioCache['ambient_bgm'];
  if (!audio) return false;

  try {
    const cfg = activeConfigCache['ambient_bgm'];
    audio.loop = cfg?.loop !== undefined ? cfg.loop : true;
    audio.volume = volume !== undefined ? volume : cfg?.volume ?? 0.65;
    audio.muted = globalAudioMuted;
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
export function playCustomRaveMusic(volume?: number): boolean {
  const audio = activeAudioCache['rave_music'];
  if (!audio) return false;

  try {
    const cfg = activeConfigCache['rave_music'];
    audio.loop = cfg?.loop !== undefined ? cfg.loop : true;
    audio.volume = volume !== undefined ? volume : cfg?.volume ?? 0.85;
    audio.muted = globalAudioMuted;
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

let initialLoadPromise: Promise<Partial<Record<CustomSoundSlot, CustomSoundConfig>>> | null = null;

export function ensureCustomSoundsLoaded() {
  if (!initialLoadPromise) {
    initialLoadPromise = getAllCustomSounds();
  }
  return initialLoadPromise;
}

// Initialize and populate audio cache on page load
if (typeof window !== 'undefined') {
  ensureCustomSoundsLoaded().catch(() => {});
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
