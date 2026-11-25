import { CreatureType } from '../types/game';
import {
  fetchProjectManifest,
  resolvePublicAssetUrl,
  syncModelToProjectServer,
  deleteModelOnProjectServer,
} from './projectAssetsClient';

export type WorldSceneryTarget = 'house' | 'kelp' | 'coral' | 'memorial' | 'shipwreck' | 'gem' | 'sandFloor';
export type ModelTarget = CreatureType | 'fish' | WorldSceneryTarget;

export interface SandFloorPreset {
  id: string;
  name: string;
  color: string;
  repeat: number;
  roughness: number;
  description: string;
}

export const SAND_FLOOR_PRESETS: SandFloorPreset[] = [
  { id: 'golden', name: 'Golden Tropical Sand', color: '#fef08a', repeat: 10, roughness: 0.85, description: 'Sun-drenched Caribbean gold seabed ripples' },
  { id: 'abyssal', name: 'Deep Abyssal White', color: '#f8fafc', repeat: 12, roughness: 0.75, description: 'Fine silica powdered white oceanic floor' },
  { id: 'teal', name: 'Bioluminescent Lagoon', color: '#38bdf8', repeat: 8, roughness: 0.65, description: 'Glowing turquoise phytoplankton sand bed' },
  { id: 'volcanic', name: 'Volcanic Basalt Sand', color: '#1e293b', repeat: 14, roughness: 0.95, description: 'Dark obsidian geothermal volcanic sand' },
  { id: 'pink', name: 'Coral Pink Shell Sand', color: '#f472b6', repeat: 10, roughness: 0.8, description: 'Crushed pink sea shells and rosy quartz sand' },
];

export interface CustomModelConfig {
  target: ModelTarget;
  sourceType: 'default' | 'url' | 'file';
  url?: string;
  assetUrl?: string;
  fileName?: string;
  fileBuffer?: ArrayBuffer;
  base64Data?: string;
  skinFileName?: string;
  skinAssetUrl?: string;
  skinBuffer?: ArrayBuffer;
  skinBase64?: string;
  scale: number;
  offsetY: number;
  rotationY?: number;
  lastUpdated?: number;
}

const DB_NAME = 'WhaleCoveModelDB';
const DB_VERSION = 3;
const STORE_NAME = 'custom_models';
const DELETED_MARKERS_KEY = 'whale_cove_models_deleted';

// Chunked ArrayBuffer to Base64 helper (fast for large GLBs)
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    parts.push(String.fromCharCode(...chunk));
  }
  return window.btoa(parts.join(''));
}

// Base64 to ArrayBuffer helper
export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const clean = base64.includes(',') ? base64.split(',')[1] : base64;
  const binaryString = window.atob(clean);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

function getDeletedMarkers(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(DELETED_MARKERS_KEY) || '{}');
  } catch {
    return {};
  }
}

function setDeletedMarker(target: string, ts?: number): void {
  try {
    const markers = getDeletedMarkers();
    if (ts === undefined) {
      delete markers[target];
    } else {
      markers[target] = ts;
    }
    localStorage.setItem(DELETED_MARKERS_KEY, JSON.stringify(markers));
  } catch {
    // ignore
  }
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
        db.createObjectStore(STORE_NAME, { keyPath: 'target' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveCustomModel(config: CustomModelConfig): Promise<void> {
  const now = Date.now();
  setDeletedMarker(config.target, undefined);

  let fileBuffer = config.fileBuffer;
  let base64 = config.base64Data;
  if (fileBuffer && !base64) {
    try {
      base64 = arrayBufferToBase64(fileBuffer);
    } catch {
      // ignore
    }
  } else if (base64 && !fileBuffer) {
    try {
      fileBuffer = base64ToArrayBuffer(base64);
    } catch {
      // ignore
    }
  }

  let skinBuffer = config.skinBuffer;
  let skinBase64 = config.skinBase64;
  if (skinBuffer && !skinBase64) {
    try {
      skinBase64 = arrayBufferToBase64(skinBuffer);
    } catch {
      // ignore
    }
  } else if (skinBase64 && !skinBuffer) {
    try {
      skinBuffer = base64ToArrayBuffer(skinBase64);
    } catch {
      // ignore
    }
  }

  const modelRecord: CustomModelConfig = {
    ...config,
    fileBuffer,
    base64Data: base64,
    skinBuffer,
    skinBase64,
    lastUpdated: now,
  };

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(modelRecord);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback handled by localStorage
  }

  try {
    const meta = JSON.parse(localStorage.getItem('whale_cove_models_meta') || '{}');
    meta[config.target] = {
      target: config.target,
      sourceType: config.sourceType,
      url: config.url,
      assetUrl: config.assetUrl,
      fileName: config.fileName,
      skinFileName: config.skinFileName,
      skinAssetUrl: config.skinAssetUrl,
      scale: config.scale,
      offsetY: config.offsetY,
      rotationY: config.rotationY || 0,
      lastUpdated: now,
      base64Data: base64 && base64.length < 2_500_000 ? base64 : undefined,
      skinBase64: skinBase64 && skinBase64.length < 2_500_000 ? skinBase64 : undefined,
    };
    localStorage.setItem('whale_cove_models_meta', JSON.stringify(meta));
  } catch {
    // Storage quota protection
  }

  // Persist to AI Studio / Express project bundle under public/assets/custom/
  await syncModelToProjectServer({
    target: config.target,
    sourceType: config.sourceType,
    url: config.url,
    fileName: config.fileName,
    base64Data: base64,
    preserveExistingModel: config.sourceType === 'file' && !base64 && !!config.assetUrl,
    skinFileName: config.skinFileName,
    skinBase64,
    preserveExistingSkin: !!config.skinFileName && !skinBase64 && !!config.skinAssetUrl,
    scale: config.scale,
    offsetY: config.offsetY,
    rotationY: config.rotationY || 0,
    lastUpdated: now,
  });
}

export async function getCustomModel(target: ModelTarget): Promise<CustomModelConfig | null> {
  const all = await getAllCustomModels();
  return all[target] || null;
}

export async function getAllCustomModels(): Promise<Record<ModelTarget, CustomModelConfig>> {
  const result = {} as Record<ModelTarget, CustomModelConfig>;
  const deletedMarkers = getDeletedMarkers();

  // 1. Load from IndexedDB
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = req.result as CustomModelConfig[];
        list.forEach((item) => {
          if (!item.fileBuffer && item.base64Data) {
            try {
              item.fileBuffer = base64ToArrayBuffer(item.base64Data);
            } catch {}
          }
          if (!item.skinBuffer && item.skinBase64) {
            try {
              item.skinBuffer = base64ToArrayBuffer(item.skinBase64);
            } catch {}
          }
          result[item.target] = item;
        });
        resolve();
      };
      req.onerror = () => resolve();
    });
  } catch {
    // fallback
  }

  // 2. Merge from localStorage metadata if IndexedDB missed anything
  try {
    const meta = JSON.parse(localStorage.getItem('whale_cove_models_meta') || '{}');
    Object.keys(meta).forEach((key) => {
      const t = key as ModelTarget;
      if (!result[t] && meta[t]) {
        const item = meta[t];
        if (item.base64Data && !item.fileBuffer) {
          try {
            item.fileBuffer = base64ToArrayBuffer(item.base64Data);
          } catch {}
        }
        if (item.skinBase64 && !item.skinBuffer) {
          try {
            item.skinBuffer = base64ToArrayBuffer(item.skinBase64);
          } catch {}
        }
        result[t] = item;
      }
    });
  } catch {
    // ignore
  }

  // 3. Merge project-persisted manifest assets (public/assets/custom/manifest.json)
  // Ensures shared URLs, phones, tablets, and dist builds always reflect AI Studio loaded assets
  try {
    const manifest = await fetchProjectManifest();
    if (manifest && manifest.models) {
      for (const [key, entry] of Object.entries(manifest.models)) {
        const t = key as ModelTarget;
        const manifestUpdated = entry.lastUpdated || 0;
        const deletedAt = deletedMarkers[t] || 0;
        if (deletedAt > manifestUpdated) continue;

        const existing = result[t];
        const existingHasAsset =
          existing &&
          ((existing.sourceType === 'file' && (existing.fileBuffer || existing.base64Data || existing.assetUrl)) ||
            (existing.sourceType === 'url' && existing.url) ||
            existing.skinBuffer ||
            existing.skinBase64 ||
            existing.skinAssetUrl ||
            existing.skinFileName);

        const existingUpdated = existing?.lastUpdated || 0;

        if (!existing || !existingHasAsset || manifestUpdated > existingUpdated) {
          result[t] = {
            target: t,
            sourceType: entry.sourceType || 'default',
            url: entry.url,
            assetUrl: entry.modelPath ? resolvePublicAssetUrl(entry.modelPath) : undefined,
            fileName: entry.fileName,
            skinFileName: entry.skinFileName,
            skinAssetUrl: entry.skinPath ? resolvePublicAssetUrl(entry.skinPath) : undefined,
            scale: typeof entry.scale === 'number' ? entry.scale : t === 'sandFloor' ? 10 : 1.0,
            offsetY: typeof entry.offsetY === 'number' ? entry.offsetY : 0,
            rotationY: typeof entry.rotationY === 'number' ? entry.rotationY : 0,
            lastUpdated: manifestUpdated,
          };
        }
      }
    }
  } catch {
    // Ignore manifest fetch failure
  }

  return result;
}

export async function deleteCustomModel(target: ModelTarget): Promise<void> {
  setDeletedMarker(target, Date.now());

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(target);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }

  try {
    const meta = JSON.parse(localStorage.getItem('whale_cove_models_meta') || '{}');
    delete meta[target];
    localStorage.setItem('whale_cove_models_meta', JSON.stringify(meta));
  } catch {
    // ignore
  }

  await deleteModelOnProjectServer(target);
}

export interface ModelExportPreset {
  version: number;
  models: Partial<
    Record<
      ModelTarget,
      {
        url?: string;
        fileName?: string;
        base64Data?: string;
        skinFileName?: string;
        skinBase64?: string;
        scale: number;
        offsetY: number;
        rotationY?: number;
      }
    >
  >;
}

export function exportConfigToJSON(models: Record<ModelTarget, CustomModelConfig>): string {
  const exportData: ModelExportPreset = {
    version: 3,
    models: {},
  };

  (Object.keys(models) as ModelTarget[]).forEach((key) => {
    const m = models[key];
    if (m && (m.sourceType !== 'default' || m.skinBase64 || m.skinFileName)) {
      exportData.models[key] = {
        url: m.url,
        fileName: m.fileName,
        base64Data: m.base64Data,
        skinFileName: m.skinFileName,
        skinBase64: m.skinBase64,
        scale: m.scale,
        offsetY: m.offsetY,
        rotationY: m.rotationY || 0,
      };
    }
  });

  return JSON.stringify(exportData, null, 2);
}
