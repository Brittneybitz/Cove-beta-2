import { CreatureType } from '../types/game';
import {
  fetchProjectManifest,
  resolvePublicAssetUrl,
  syncModelToProjectServer,
  deleteModelOnProjectServer,
} from './projectAssetsClient';

export type WorldSceneryTarget = 'house' | 'kelp' | 'coral' | 'memorial' | 'shipwreck' | 'gem' | 'sandFloor';
export type ModelTarget = CreatureType | 'fish' | 'player' | WorldSceneryTarget;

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

export const SCHOOL_FISH_COUNT = 16;

export interface IndividualFishSkin {
  slotIndex: number;
  skinFileName: string;
  skinAssetUrl?: string;
  skinBuffer?: ArrayBuffer;
  skinBase64?: string;
  lastUpdated?: number;
}

export interface IndividualFishModel {
  slotIndex: number;
  sourceType: 'url' | 'file' | 'type' | 'default';
  fishTypeId?: string;
  url?: string;
  assetUrl?: string;
  fileName?: string;
  fileBuffer?: ArrayBuffer;
  base64Data?: string;
  scale?: number;
  offsetY?: number;
  rotationY?: number;
  lastUpdated?: number;
}

export interface FishTypeEntry {
  id: string;
  name: string;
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
  individualSkins?: Record<number, IndividualFishSkin>;
  individualModels?: Record<number, IndividualFishModel>;
  fishTypes?: FishTypeEntry[];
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

  // Normalize per-fish individual skin textures if present
  let normalizedIndividualSkins: Record<number, IndividualFishSkin> | undefined;
  const serverIndividualSkinsPayload: Record<string, any> = {};
  if (config.individualSkins && Object.keys(config.individualSkins).length > 0) {
    normalizedIndividualSkins = {};
    for (const [rawIdx, slot] of Object.entries(config.individualSkins)) {
      if (!slot || !slot.skinFileName) continue;
      const slotIdx = Number(rawIdx);
      if (!Number.isFinite(slotIdx) || slotIdx < 0) continue;

      let sBuf = slot.skinBuffer;
      let sB64 = slot.skinBase64;
      if (sBuf && !sB64) {
        try {
          sB64 = arrayBufferToBase64(sBuf);
        } catch {}
      } else if (sB64 && !sBuf) {
        try {
          sBuf = base64ToArrayBuffer(sB64);
        } catch {}
      }

      if (!sBuf && !sB64 && !slot.skinAssetUrl) continue;

      normalizedIndividualSkins[slotIdx] = {
        slotIndex: slotIdx,
        skinFileName: slot.skinFileName,
        skinAssetUrl: slot.skinAssetUrl,
        skinBuffer: sBuf,
        skinBase64: sB64,
        lastUpdated: slot.lastUpdated || now,
      };

      serverIndividualSkinsPayload[String(slotIdx)] = {
        slotIndex: slotIdx,
        skinFileName: slot.skinFileName,
        skinBase64: sB64,
        preserveExistingSkin: !!slot.skinFileName && !sB64 && !!slot.skinAssetUrl,
        lastUpdated: slot.lastUpdated || now,
      };
    }
    if (Object.keys(normalizedIndividualSkins).length === 0) {
      normalizedIndividualSkins = undefined;
    }
  }

  // Normalize per-fish individual 3D models if present
  let normalizedIndividualModels: Record<number, IndividualFishModel> | undefined;
  const serverIndividualModelsPayload: Record<string, any> = {};
  if (config.individualModels && Object.keys(config.individualModels).length > 0) {
    normalizedIndividualModels = {};
    for (const [rawIdx, slot] of Object.entries(config.individualModels)) {
      if (!slot) continue;
      const slotIdx = Number(rawIdx);
      if (!Number.isFinite(slotIdx) || slotIdx < 0) continue;

      if (slot.sourceType === 'type') {
        if (!slot.fishTypeId) continue;
        normalizedIndividualModels[slotIdx] = {
          slotIndex: slotIdx,
          sourceType: 'type',
          fishTypeId: slot.fishTypeId,
          scale: typeof slot.scale === 'number' ? slot.scale : undefined,
          offsetY: typeof slot.offsetY === 'number' ? slot.offsetY : undefined,
          rotationY: typeof slot.rotationY === 'number' ? slot.rotationY : undefined,
          lastUpdated: slot.lastUpdated || now,
        };
        serverIndividualModelsPayload[String(slotIdx)] = {
          slotIndex: slotIdx,
          sourceType: 'type',
          fishTypeId: slot.fishTypeId,
          scale: typeof slot.scale === 'number' ? slot.scale : undefined,
          offsetY: typeof slot.offsetY === 'number' ? slot.offsetY : undefined,
          rotationY: typeof slot.rotationY === 'number' ? slot.rotationY : undefined,
          lastUpdated: slot.lastUpdated || now,
        };
        continue;
      }

      if (slot.sourceType === 'default') {
        normalizedIndividualModels[slotIdx] = {
          slotIndex: slotIdx,
          sourceType: 'default',
          scale: slot.scale ?? 1.0,
          offsetY: slot.offsetY ?? 0,
          rotationY: slot.rotationY ?? 0,
          lastUpdated: slot.lastUpdated || now,
        };
        serverIndividualModelsPayload[String(slotIdx)] = {
          slotIndex: slotIdx,
          sourceType: 'default',
          scale: slot.scale ?? 1.0,
          offsetY: slot.offsetY ?? 0,
          rotationY: slot.rotationY ?? 0,
          lastUpdated: slot.lastUpdated || now,
        };
        continue;
      }

      let mBuf = slot.fileBuffer;
      let mB64 = slot.base64Data;
      if (mBuf && !mB64) {
        try {
          mB64 = arrayBufferToBase64(mBuf);
        } catch {}
      } else if (mB64 && !mBuf) {
        try {
          mBuf = base64ToArrayBuffer(mB64);
        } catch {}
      }

      if (slot.sourceType === 'file' && !mBuf && !mB64 && !slot.assetUrl) continue;
      if (slot.sourceType === 'url' && !slot.url) continue;

      normalizedIndividualModels[slotIdx] = {
        slotIndex: slotIdx,
        sourceType: slot.sourceType,
        url: slot.url,
        assetUrl: slot.assetUrl,
        fileName: slot.fileName,
        fileBuffer: mBuf,
        base64Data: mB64,
        scale: slot.scale ?? 1.0,
        offsetY: slot.offsetY ?? 0,
        rotationY: slot.rotationY ?? 0,
        lastUpdated: slot.lastUpdated || now,
      };

      serverIndividualModelsPayload[String(slotIdx)] = {
        slotIndex: slotIdx,
        sourceType: slot.sourceType,
        url: slot.url,
        fileName: slot.fileName,
        base64Data: mB64,
        preserveExistingModel: slot.sourceType === 'file' && !mB64 && !!slot.assetUrl,
        scale: slot.scale ?? 1.0,
        offsetY: slot.offsetY ?? 0,
        rotationY: slot.rotationY ?? 0,
        lastUpdated: slot.lastUpdated || now,
      };
    }
    if (Object.keys(normalizedIndividualModels).length === 0) {
      normalizedIndividualModels = undefined;
    }
  }

  // Normalize custom fish types list if present
  let normalizedFishTypes: FishTypeEntry[] | undefined;
  const serverFishTypesPayload: Record<string, any>[] = [];
  if (config.fishTypes && config.fishTypes.length > 0) {
    normalizedFishTypes = [];
    for (const ft of config.fishTypes) {
      if (!ft || !ft.id) continue;
      let tBuf = ft.fileBuffer;
      let tB64 = ft.base64Data;
      if (tBuf && !tB64) {
        try {
          tB64 = arrayBufferToBase64(tBuf);
        } catch {}
      } else if (tB64 && !tBuf) {
        try {
          tBuf = base64ToArrayBuffer(tB64);
        } catch {}
      }

      let sBuf = ft.skinBuffer;
      let sB64 = ft.skinBase64;
      if (sBuf && !sB64) {
        try {
          sB64 = arrayBufferToBase64(sBuf);
        } catch {}
      } else if (sB64 && !sBuf) {
        try {
          sBuf = base64ToArrayBuffer(sB64);
        } catch {}
      }

      normalizedFishTypes.push({
        id: ft.id,
        name: ft.name || ft.fileName || 'Custom Fish',
        sourceType: ft.sourceType,
        url: ft.url,
        assetUrl: ft.assetUrl,
        fileName: ft.fileName,
        fileBuffer: tBuf,
        base64Data: tB64,
        skinFileName: ft.skinFileName,
        skinAssetUrl: ft.skinAssetUrl,
        skinBuffer: sBuf,
        skinBase64: sB64,
        scale: typeof ft.scale === 'number' ? ft.scale : 1.0,
        offsetY: typeof ft.offsetY === 'number' ? ft.offsetY : 0,
        rotationY: typeof ft.rotationY === 'number' ? ft.rotationY : 0,
        lastUpdated: ft.lastUpdated || now,
      });

      serverFishTypesPayload.push({
        id: ft.id,
        name: ft.name || ft.fileName || 'Custom Fish',
        sourceType: ft.sourceType,
        url: ft.url,
        fileName: ft.fileName,
        base64Data: tB64,
        preserveExistingModel: ft.sourceType === 'file' && !tB64 && !!ft.assetUrl,
        skinFileName: ft.skinFileName,
        skinBase64: sB64,
        preserveExistingSkin: !!ft.skinFileName && !sB64 && !!ft.skinAssetUrl,
        scale: typeof ft.scale === 'number' ? ft.scale : 1.0,
        offsetY: typeof ft.offsetY === 'number' ? ft.offsetY : 0,
        rotationY: typeof ft.rotationY === 'number' ? ft.rotationY : 0,
        lastUpdated: ft.lastUpdated || now,
      });
    }
    if (normalizedFishTypes.length === 0) {
      normalizedFishTypes = undefined;
    }
  }

  const modelRecord: CustomModelConfig = {
    ...config,
    fileBuffer,
    base64Data: base64,
    skinBuffer,
    skinBase64,
    individualSkins: normalizedIndividualSkins,
    individualModels: normalizedIndividualModels,
    fishTypes: normalizedFishTypes,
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
    let metaIndividualSkins: Record<number, any> | undefined;
    if (normalizedIndividualSkins) {
      metaIndividualSkins = {};
      for (const [k, s] of Object.entries(normalizedIndividualSkins)) {
        metaIndividualSkins[Number(k)] = {
          slotIndex: s.slotIndex,
          skinFileName: s.skinFileName,
          skinAssetUrl: s.skinAssetUrl,
          lastUpdated: s.lastUpdated,
          skinBase64: s.skinBase64 && s.skinBase64.length < 250_000 ? s.skinBase64 : undefined,
        };
      }
    }

    let metaIndividualModels: Record<number, any> | undefined;
    if (normalizedIndividualModels) {
      metaIndividualModels = {};
      for (const [k, m] of Object.entries(normalizedIndividualModels)) {
        metaIndividualModels[Number(k)] = {
          slotIndex: m.slotIndex,
          sourceType: m.sourceType,
          fishTypeId: m.fishTypeId,
          url: m.url,
          assetUrl: m.assetUrl,
          fileName: m.fileName,
          scale: m.scale,
          offsetY: m.offsetY,
          rotationY: m.rotationY,
          lastUpdated: m.lastUpdated,
          base64Data: m.base64Data && m.base64Data.length < 250_000 ? m.base64Data : undefined,
        };
      }
    }

    let metaFishTypes: any[] | undefined;
    if (normalizedFishTypes) {
      metaFishTypes = normalizedFishTypes.map((ft) => ({
        id: ft.id,
        name: ft.name,
        sourceType: ft.sourceType,
        url: ft.url,
        assetUrl: ft.assetUrl,
        fileName: ft.fileName,
        skinFileName: ft.skinFileName,
        skinAssetUrl: ft.skinAssetUrl,
        scale: ft.scale,
        offsetY: ft.offsetY,
        rotationY: ft.rotationY || 0,
        lastUpdated: ft.lastUpdated,
        base64Data: ft.base64Data && ft.base64Data.length < 250_000 ? ft.base64Data : undefined,
        skinBase64: ft.skinBase64 && ft.skinBase64.length < 250_000 ? ft.skinBase64 : undefined,
      }));
    }

    meta[config.target] = {
      target: config.target,
      sourceType: config.sourceType,
      url: config.url,
      assetUrl: config.assetUrl,
      fileName: config.fileName,
      skinFileName: config.skinFileName,
      skinAssetUrl: config.skinAssetUrl,
      individualSkins: metaIndividualSkins,
      individualModels: metaIndividualModels,
      fishTypes: metaFishTypes,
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
    individualSkins: serverIndividualSkinsPayload,
    individualModels: serverIndividualModelsPayload,
    fishTypes: serverFishTypesPayload,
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
          if (item.individualSkins) {
            for (const slot of Object.values(item.individualSkins)) {
              if (slot && !slot.skinBuffer && slot.skinBase64) {
                try {
                  slot.skinBuffer = base64ToArrayBuffer(slot.skinBase64);
                } catch {}
              }
            }
          }
          if (item.individualModels) {
            for (const slot of Object.values(item.individualModels)) {
              if (slot && !slot.fileBuffer && slot.base64Data) {
                try {
                  slot.fileBuffer = base64ToArrayBuffer(slot.base64Data);
                } catch {}
              }
            }
          }
          if (item.fishTypes) {
            for (const ft of item.fishTypes) {
              if (ft && !ft.fileBuffer && ft.base64Data) {
                try {
                  ft.fileBuffer = base64ToArrayBuffer(ft.base64Data);
                } catch {}
              }
              if (ft && !ft.skinBuffer && ft.skinBase64) {
                try {
                  ft.skinBuffer = base64ToArrayBuffer(ft.skinBase64);
                } catch {}
              }
            }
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
        if (item.individualSkins) {
          for (const slot of Object.values(item.individualSkins as Record<string, IndividualFishSkin>)) {
            if (slot && !slot.skinBuffer && slot.skinBase64) {
              try {
                slot.skinBuffer = base64ToArrayBuffer(slot.skinBase64);
              } catch {}
            }
          }
        }
        if (item.individualModels) {
          for (const slot of Object.values(item.individualModels as Record<string, IndividualFishModel>)) {
            if (slot && !slot.fileBuffer && slot.base64Data) {
              try {
                slot.fileBuffer = base64ToArrayBuffer(slot.base64Data);
              } catch {}
            }
          }
        }
        if (item.fishTypes) {
          for (const ft of item.fishTypes as FishTypeEntry[]) {
            if (ft && !ft.fileBuffer && ft.base64Data) {
              try {
                ft.fileBuffer = base64ToArrayBuffer(ft.base64Data);
              } catch {}
            }
            if (ft && !ft.skinBuffer && ft.skinBase64) {
              try {
                ft.skinBuffer = base64ToArrayBuffer(ft.skinBase64);
              } catch {}
            }
          }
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
        const existingHasIndividual = !!(
          (existing?.individualSkins && Object.keys(existing.individualSkins).length > 0) ||
          (existing?.individualModels && Object.keys(existing.individualModels).length > 0) ||
          (existing?.fishTypes && existing.fishTypes.length > 0)
        );
        const existingHasAsset =
          existing &&
          ((existing.sourceType === 'file' && (existing.fileBuffer || existing.base64Data || existing.assetUrl)) ||
            (existing.sourceType === 'url' && existing.url) ||
            existing.skinBuffer ||
            existing.skinBase64 ||
            existing.skinAssetUrl ||
            existing.skinFileName ||
            existingHasIndividual);

        const existingUpdated = existing?.lastUpdated || 0;

        let mappedIndividualSkins: Record<number, IndividualFishSkin> | undefined;
        if (entry.individualSkins && Object.keys(entry.individualSkins).length > 0) {
          mappedIndividualSkins = {};
          for (const [slotKey, slotEntry] of Object.entries(entry.individualSkins)) {
            const idx = Number(slotKey);
            if (!Number.isFinite(idx) || !slotEntry?.skinFileName) continue;
            mappedIndividualSkins[idx] = {
              slotIndex: idx,
              skinFileName: slotEntry.skinFileName,
              skinAssetUrl: slotEntry.skinPath ? resolvePublicAssetUrl(slotEntry.skinPath) : undefined,
              lastUpdated: slotEntry.lastUpdated || manifestUpdated,
            };
          }
          if (Object.keys(mappedIndividualSkins).length === 0) {
            mappedIndividualSkins = undefined;
          }
        }

        let mappedIndividualModels: Record<number, IndividualFishModel> | undefined;
        if (entry.individualModels && Object.keys(entry.individualModels).length > 0) {
          mappedIndividualModels = {};
          for (const [slotKey, slotEntry] of Object.entries(entry.individualModels)) {
            const idx = Number(slotKey);
            if (!Number.isFinite(idx) || !slotEntry) continue;
            mappedIndividualModels[idx] = {
              slotIndex: idx,
              sourceType: slotEntry.sourceType,
              fishTypeId: slotEntry.fishTypeId,
              url: slotEntry.url,
              fileName: slotEntry.fileName,
              assetUrl: slotEntry.modelPath ? resolvePublicAssetUrl(slotEntry.modelPath) : undefined,
              scale: typeof slotEntry.scale === 'number' ? slotEntry.scale : 1.0,
              offsetY: typeof slotEntry.offsetY === 'number' ? slotEntry.offsetY : 0,
              rotationY: typeof slotEntry.rotationY === 'number' ? slotEntry.rotationY : 0,
              lastUpdated: slotEntry.lastUpdated || manifestUpdated,
            };
          }
          if (Object.keys(mappedIndividualModels).length === 0) {
            mappedIndividualModels = undefined;
          }
        }

        let mappedFishTypes: FishTypeEntry[] | undefined;
        if (entry.fishTypes && entry.fishTypes.length > 0) {
          mappedFishTypes = entry.fishTypes.map((ft) => ({
            id: ft.id,
            name: ft.name,
            sourceType: ft.sourceType || 'default',
            url: ft.url,
            fileName: ft.fileName,
            assetUrl: ft.modelPath ? resolvePublicAssetUrl(ft.modelPath) : undefined,
            skinFileName: ft.skinFileName,
            skinAssetUrl: ft.skinPath ? resolvePublicAssetUrl(ft.skinPath) : undefined,
            scale: typeof ft.scale === 'number' ? ft.scale : 1.0,
            offsetY: typeof ft.offsetY === 'number' ? ft.offsetY : 0,
            rotationY: typeof ft.rotationY === 'number' ? ft.rotationY : 0,
            lastUpdated: ft.lastUpdated || manifestUpdated,
          }));
        }

        if (!existing || !existingHasAsset || manifestUpdated > existingUpdated) {
          result[t] = {
            target: t,
            sourceType: entry.sourceType || 'default',
            url: entry.url,
            assetUrl: entry.modelPath ? resolvePublicAssetUrl(entry.modelPath) : undefined,
            fileName: entry.fileName,
            skinFileName: entry.skinFileName,
            skinAssetUrl: entry.skinPath ? resolvePublicAssetUrl(entry.skinPath) : undefined,
            individualSkins: mappedIndividualSkins,
            individualModels: mappedIndividualModels,
            fishTypes: mappedFishTypes,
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
        individualSkins?: Record<
          number,
          {
            slotIndex: number;
            skinFileName: string;
            skinBase64?: string;
          }
        >;
        individualModels?: Record<
          number,
          {
            slotIndex: number;
            sourceType: 'url' | 'file' | 'type' | 'default';
            fishTypeId?: string;
            url?: string;
            fileName?: string;
            base64Data?: string;
            scale?: number;
            offsetY?: number;
            rotationY?: number;
          }
        >;
        fishTypes?: Array<{
          id: string;
          name: string;
          sourceType: 'default' | 'url' | 'file';
          url?: string;
          fileName?: string;
          base64Data?: string;
          skinFileName?: string;
          skinBase64?: string;
          scale: number;
          offsetY: number;
          rotationY?: number;
        }>;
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
    const hasIndividual = !!(
      (m?.individualSkins && Object.keys(m.individualSkins).length > 0) ||
      (m?.individualModels && Object.keys(m.individualModels).length > 0) ||
      (m?.fishTypes && m.fishTypes.length > 0)
    );
    if (m && (m.sourceType !== 'default' || m.skinBase64 || m.skinFileName || hasIndividual)) {
      let exportedIndividual: Record<number, { slotIndex: number; skinFileName: string; skinBase64?: string }> | undefined;
      if (m.individualSkins && Object.keys(m.individualSkins).length > 0) {
        exportedIndividual = {};
        for (const [k, slot] of Object.entries(m.individualSkins)) {
          if (slot && slot.skinFileName) {
            exportedIndividual[Number(k)] = {
              slotIndex: slot.slotIndex,
              skinFileName: slot.skinFileName,
              skinBase64: slot.skinBase64,
            };
          }
        }
      }
      let exportedModels: NonNullable<ModelExportPreset['models'][ModelTarget]>['individualModels'];
      if (m.individualModels && Object.keys(m.individualModels).length > 0) {
        exportedModels = {};
        for (const [k, slot] of Object.entries(m.individualModels)) {
          if (slot) {
            exportedModels[Number(k)] = {
              slotIndex: slot.slotIndex,
              sourceType: slot.sourceType,
              fishTypeId: slot.fishTypeId,
              url: slot.url,
              fileName: slot.fileName,
              base64Data: slot.base64Data,
              scale: slot.scale,
              offsetY: slot.offsetY,
              rotationY: slot.rotationY,
            };
          }
        }
      }
      const exportedFishTypes = m.fishTypes?.map((ft) => ({
        id: ft.id,
        name: ft.name,
        sourceType: ft.sourceType,
        url: ft.url,
        fileName: ft.fileName,
        base64Data: ft.base64Data,
        skinFileName: ft.skinFileName,
        skinBase64: ft.skinBase64,
        scale: ft.scale,
        offsetY: ft.offsetY,
        rotationY: ft.rotationY || 0,
      }));
      exportData.models[key] = {
        url: m.url,
        fileName: m.fileName,
        base64Data: m.base64Data,
        skinFileName: m.skinFileName,
        skinBase64: m.skinBase64,
        individualSkins: exportedIndividual,
        individualModels: exportedModels,
        fishTypes: exportedFishTypes,
        scale: m.scale,
        offsetY: m.offsetY,
        rotationY: m.rotationY || 0,
      };
    }
  });

  return JSON.stringify(exportData, null, 2);
}
