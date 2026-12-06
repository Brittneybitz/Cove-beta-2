// Client bridge for syncing custom 3D models, skins, sounds, and cries
// between the browser (IndexedDB/localStorage) and the project's static assets
// under /public/assets/custom/ so everything loaded in AI Studio persists into
// shared preview URLs, phones, tablets, and static production builds.

export interface ManifestFishSlotSkinEntry {
  slotIndex: number;
  skinFileName: string;
  skinPath?: string;
  lastUpdated?: number;
}

export interface ManifestFishSlotModelEntry {
  slotIndex: number;
  sourceType: 'url' | 'file' | 'type' | 'default';
  fishTypeId?: string;
  url?: string;
  fileName?: string;
  modelPath?: string;
  scale?: number;
  offsetY?: number;
  rotationY?: number;
  lastUpdated?: number;
}

export interface ManifestFishTypeEntry {
  id: string;
  name: string;
  sourceType: 'default' | 'url' | 'file';
  url?: string;
  fileName?: string;
  modelPath?: string;
  skinFileName?: string;
  skinPath?: string;
  scale: number;
  offsetY: number;
  rotationY?: number;
  lastUpdated?: number;
}

export interface ManifestModelEntry {
  target: string;
  sourceType: 'default' | 'url' | 'file';
  url?: string;
  fileName?: string;
  modelPath?: string;
  skinFileName?: string;
  skinPath?: string;
  individualSkins?: Record<string, ManifestFishSlotSkinEntry>;
  individualModels?: Record<string, ManifestFishSlotModelEntry>;
  fishTypes?: ManifestFishTypeEntry[];
  scale: number;
  offsetY: number;
  rotationY?: number;
  lastUpdated?: number;
}

export interface ManifestSoundEntry {
  slot: string;
  assetPath?: string;
  fileName: string;
  duration?: number;
  fileSize?: number;
  volume: number;
  loop?: boolean;
  lastUpdated: number;
}

export interface ManifestCryEntry {
  emotion: string;
  assetPath?: string;
  fileName?: string;
  duration?: number;
  lastUpdated: number;
}

export interface ProjectAssetManifest {
  version: number;
  updatedAt: number;
  models: Record<string, ManifestModelEntry>;
  sounds: Record<string, ManifestSoundEntry>;
  cries: Record<string, ManifestCryEntry>;
}

let cachedManifestPromise: Promise<ProjectAssetManifest | null> | null = null;

export function resolvePublicAssetUrl(relPath: string): string {
  const base = (import.meta as any).env?.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const normalizedRel = relPath.startsWith('/') ? relPath.slice(1) : relPath;
  return `${normalizedBase}${normalizedRel}`;
}

export async function fetchProjectManifest(forceRefresh = false): Promise<ProjectAssetManifest | null> {
  if (typeof window === 'undefined') return null;
  if (!forceRefresh && cachedManifestPromise) {
    return cachedManifestPromise;
  }

  const load = async (): Promise<ProjectAssetManifest | null> => {
    // 1. Prefer live Express API when running via server.ts (always up-to-date in AI Studio)
    try {
      const apiRes = await fetch('/api/project-assets', { cache: 'no-store' });
      if (apiRes.ok) {
        const contentType = apiRes.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          return (await apiRes.json()) as ProjectAssetManifest;
        }
      }
    } catch {
      // Static hosting without Express server
    }

    // 2. Fallback to static bundled manifest in public/assets/custom/manifest.json
    try {
      const staticUrl = resolvePublicAssetUrl(`assets/custom/manifest.json?t=${Date.now()}`);
      const staticRes = await fetch(staticUrl, { cache: 'no-store' });
      if (staticRes.ok) {
        return (await staticRes.json()) as ProjectAssetManifest;
      }
    } catch {
      // No static manifest available
    }

    return null;
  };

  cachedManifestPromise = load();
  return cachedManifestPromise;
}

export function invalidateManifestCache(): void {
  cachedManifestPromise = null;
}

export async function syncModelToProjectServer(payload: Record<string, any>): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch('/api/project-assets/model', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      invalidateManifestCache();
    }
  } catch {
    // Silent fallback when running on static hosting (e.g. GitHub Pages)
  }
}

export async function deleteModelOnProjectServer(target: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch('/api/project-assets/model/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target }),
    });
    if (res.ok) {
      invalidateManifestCache();
    }
  } catch {
    // Silent fallback on static hosting
  }
}

export async function syncSoundToProjectServer(payload: Record<string, any>): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch('/api/project-assets/sound', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      invalidateManifestCache();
    }
  } catch {
    // Silent fallback
  }
}

export async function deleteSoundOnProjectServer(slot: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch('/api/project-assets/sound/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot }),
    });
    if (res.ok) {
      invalidateManifestCache();
    }
  } catch {
    // Silent fallback
  }
}

export async function syncCryToProjectServer(payload: Record<string, any>): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch('/api/project-assets/cry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      invalidateManifestCache();
    }
  } catch {
    // Silent fallback
  }
}

export async function deleteCryOnProjectServer(emotion: string): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch('/api/project-assets/cry/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emotion }),
    });
    if (res.ok) {
      invalidateManifestCache();
    }
  } catch {
    // Silent fallback
  }
}
