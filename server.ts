import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

// Prevent unhandled rejections or socket disconnects from terminating dev server
process.on('uncaughtException', (err) => {
  console.error('[server] Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('[server] Unhandled Rejection at:', promise, 'reason:', reason);
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.NODE_ENV === 'production' ? (Number(process.env.PORT) || 3000) : 3000;

app.use(express.json({ limit: '60mb' }));

// ---------------------------------------------------------------------------
// Project-Persisted Custom Assets Storage (public/assets/custom/)
// Makes models & custom audio loaded via AI Studio persist into the app bundle
// and reflect identically across dev, shared preview, and mobile/tablet builds.
// ---------------------------------------------------------------------------
const CUSTOM_ASSETS_ROOT = path.join(__dirname, 'public', 'assets', 'custom');
const CUSTOM_MODELS_DIR = path.join(CUSTOM_ASSETS_ROOT, 'models');
const CUSTOM_SOUNDS_DIR = path.join(CUSTOM_ASSETS_ROOT, 'sounds');
const CUSTOM_CRIES_DIR = path.join(CUSTOM_ASSETS_ROOT, 'cries');
const MANIFEST_PATH = path.join(CUSTOM_ASSETS_ROOT, 'manifest.json');

interface ProjectAssetManifest {
  version: number;
  updatedAt: number;
  models: Record<string, Record<string, any>>;
  sounds: Record<string, Record<string, any>>;
  cries: Record<string, Record<string, any>>;
}

function sanitizeKey(raw: string): string {
  return String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
}

function sanitizeExt(filename: string | undefined, fallbackExt: string): string {
  if (!filename) return fallbackExt;
  const match = filename.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  if (!match) return fallbackExt;
  const ext = match[1];
  const allowed = ['glb', 'gltf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'mp3', 'wav', 'ogg', 'm4a', 'aac', 'webm', 'flac'];
  return allowed.includes(ext) ? `.${ext}` : fallbackExt;
}

function stripDataUrlPrefix(dataOrBase64: string): { mime?: string; base64: string } {
  const match = dataOrBase64.match(/^data:([^;]+);base64,(.*)$/s);
  if (match) {
    return { mime: match[1], base64: match[2] };
  }
  return { base64: dataOrBase64 };
}

async function ensureAssetDirs() {
  await fs.mkdir(CUSTOM_MODELS_DIR, { recursive: true });
  await fs.mkdir(CUSTOM_SOUNDS_DIR, { recursive: true });
  await fs.mkdir(CUSTOM_CRIES_DIR, { recursive: true });
}

async function readManifest(): Promise<ProjectAssetManifest> {
  try {
    const raw = await fs.readFile(MANIFEST_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      version: 1,
      updatedAt: parsed.updatedAt || Date.now(),
      models: parsed.models && typeof parsed.models === 'object' ? parsed.models : {},
      sounds: parsed.sounds && typeof parsed.sounds === 'object' ? parsed.sounds : {},
      cries: parsed.cries && typeof parsed.cries === 'object' ? parsed.cries : {},
    };
  } catch {
    return {
      version: 1,
      updatedAt: Date.now(),
      models: {},
      sounds: {},
      cries: {},
    };
  }
}

async function writeManifest(manifest: ProjectAssetManifest): Promise<void> {
  await ensureAssetDirs();
  manifest.updatedAt = Date.now();
  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
}

async function safeUnlinkPublicRelPath(relPath?: string) {
  if (!relPath || !relPath.startsWith('assets/custom/')) return;
  try {
    const full = path.resolve(__dirname, 'public', relPath);
    if (full.startsWith(CUSTOM_ASSETS_ROOT)) {
      await fs.unlink(full);
    }
  } catch {
    // Ignore missing file
  }
}

app.get('/api/project-assets', async (_req, res) => {
  try {
    const manifest = await readManifest();
    res.json(manifest);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read manifest' });
  }
});

app.post('/api/project-assets/model', async (req, res) => {
  try {
    const body = req.body || {};
    const target = sanitizeKey(body.target);
    if (!target) {
      res.status(400).json({ error: 'Invalid target' });
      return;
    }

    await ensureAssetDirs();
    const manifest = await readManifest();
    const existing = manifest.models[target] || {};

    let modelPath: string | undefined = body.preserveExistingModel ? existing.modelPath : undefined;
    let skinPath: string | undefined = body.preserveExistingSkin ? existing.skinPath : undefined;

    if (body.sourceType === 'file' && typeof body.base64Data === 'string' && body.base64Data.length > 0) {
      const ext = sanitizeExt(body.fileName, '.glb');
      const hash = crypto.createHash('sha1').update(body.base64Data.slice(0, 2048) + body.base64Data.length).digest('hex').slice(0, 8);
      const filename = `${target}_${hash}${ext}`;
      const { base64 } = stripDataUrlPrefix(body.base64Data);
      await fs.writeFile(path.join(CUSTOM_MODELS_DIR, filename), Buffer.from(base64, 'base64'));
      if (existing.modelPath && existing.modelPath !== `assets/custom/models/${filename}`) {
        await safeUnlinkPublicRelPath(existing.modelPath);
      }
      modelPath = `assets/custom/models/${filename}`;
    } else if (body.sourceType === 'default') {
      if (existing.modelPath) {
        await safeUnlinkPublicRelPath(existing.modelPath);
      }
      modelPath = undefined;
    } else if (existing.modelPath && body.sourceType === 'file') {
      modelPath = existing.modelPath;
    }

    if (typeof body.skinBase64 === 'string' && body.skinBase64.length > 0) {
      const ext = sanitizeExt(body.skinFileName, '.png');
      const hash = crypto.createHash('sha1').update(body.skinBase64.slice(0, 2048) + body.skinBase64.length).digest('hex').slice(0, 8);
      const filename = `${target}_skin_${hash}${ext}`;
      const { base64 } = stripDataUrlPrefix(body.skinBase64);
      await fs.writeFile(path.join(CUSTOM_MODELS_DIR, filename), Buffer.from(base64, 'base64'));
      if (existing.skinPath && existing.skinPath !== `assets/custom/models/${filename}`) {
        await safeUnlinkPublicRelPath(existing.skinPath);
      }
      skinPath = `assets/custom/models/${filename}`;
    } else if (!body.skinFileName) {
      if (existing.skinPath) {
        await safeUnlinkPublicRelPath(existing.skinPath);
      }
      skinPath = undefined;
    } else if (existing.skinPath) {
      skinPath = existing.skinPath;
    }

    // Handle per-fish individual skin textures (e.g. fish slots 0..15)
    const existingIndividual = (existing.individualSkins || {}) as Record<string, Record<string, any>>;
    const incomingIndividual = (body.individualSkins && typeof body.individualSkins === 'object')
      ? (body.individualSkins as Record<string, Record<string, any>>)
      : {};
    const nextIndividual: Record<string, Record<string, any>> = {};

    for (const [rawKey, slot] of Object.entries(incomingIndividual)) {
      const slotIdx = Number(rawKey);
      if (!Number.isFinite(slotIdx) || slotIdx < 0 || slotIdx >= 32 || !slot?.skinFileName) continue;
      const slotKey = String(slotIdx);
      const prevSlot = existingIndividual[slotKey] || {};
      let slotSkinPath: string | undefined = slot.preserveExistingSkin ? prevSlot.skinPath : undefined;

      if (typeof slot.skinBase64 === 'string' && slot.skinBase64.length > 0) {
        const ext = sanitizeExt(slot.skinFileName, '.png');
        const hash = crypto
          .createHash('sha1')
          .update(slot.skinBase64.slice(0, 2048) + slot.skinBase64.length)
          .digest('hex')
          .slice(0, 8);
        const filename = `${target}_slot_${slotKey}_${hash}${ext}`;
        const { base64 } = stripDataUrlPrefix(slot.skinBase64);
        await fs.writeFile(path.join(CUSTOM_MODELS_DIR, filename), Buffer.from(base64, 'base64'));
        if (prevSlot.skinPath && prevSlot.skinPath !== `assets/custom/models/${filename}`) {
          await safeUnlinkPublicRelPath(prevSlot.skinPath);
        }
        slotSkinPath = `assets/custom/models/${filename}`;
      } else if (prevSlot.skinPath && slot.skinFileName) {
        slotSkinPath = prevSlot.skinPath;
      }

      if (slotSkinPath) {
        nextIndividual[slotKey] = {
          slotIndex: slotIdx,
          skinFileName: slot.skinFileName,
          skinPath: slotSkinPath,
          lastUpdated: slot.lastUpdated || body.lastUpdated || Date.now(),
        };
      }
    }

    // Remove orphaned individual slot skin files
    for (const [oldKey, oldSlot] of Object.entries(existingIndividual)) {
      const nextSlot = nextIndividual[oldKey];
      if (oldSlot?.skinPath && (!nextSlot || nextSlot.skinPath !== oldSlot.skinPath)) {
        await safeUnlinkPublicRelPath(oldSlot.skinPath);
      }
    }

    // Handle per-fish individual 3D models (slots 0..31)
    const existingIndividualModels = (existing.individualModels || {}) as Record<string, Record<string, any>>;
    const incomingIndividualModels =
      body.individualModels && typeof body.individualModels === 'object'
        ? (body.individualModels as Record<string, Record<string, any>>)
        : {};
    const nextIndividualModels: Record<string, Record<string, any>> = {};

    for (const [rawKey, slot] of Object.entries(incomingIndividualModels)) {
      const slotIdx = Number(rawKey);
      if (!Number.isFinite(slotIdx) || slotIdx < 0 || slotIdx >= 32 || !slot) continue;
      const slotKey = String(slotIdx);

      if (slot.sourceType === 'type' && slot.fishTypeId) {
        nextIndividualModels[slotKey] = {
          slotIndex: slotIdx,
          sourceType: 'type',
          fishTypeId: sanitizeKey(slot.fishTypeId),
          scale: typeof slot.scale === 'number' ? slot.scale : undefined,
          offsetY: typeof slot.offsetY === 'number' ? slot.offsetY : undefined,
          rotationY: typeof slot.rotationY === 'number' ? slot.rotationY : undefined,
          lastUpdated: slot.lastUpdated || body.lastUpdated || Date.now(),
        };
        continue;
      }

      if (slot.sourceType === 'default') {
        nextIndividualModels[slotKey] = {
          slotIndex: slotIdx,
          sourceType: 'default',
          scale: typeof slot.scale === 'number' ? slot.scale : 1.0,
          offsetY: typeof slot.offsetY === 'number' ? slot.offsetY : 0,
          rotationY: typeof slot.rotationY === 'number' ? slot.rotationY : 0,
          lastUpdated: slot.lastUpdated || body.lastUpdated || Date.now(),
        };
        continue;
      }

      const prevSlot = existingIndividualModels[slotKey] || {};
      let slotModelPath: string | undefined = slot.preserveExistingModel ? prevSlot.modelPath : undefined;

      if (slot.sourceType === 'file' && typeof slot.base64Data === 'string' && slot.base64Data.length > 0) {
        const ext = sanitizeExt(slot.fileName, '.glb');
        const hash = crypto
          .createHash('sha1')
          .update(slot.base64Data.slice(0, 2048) + slot.base64Data.length)
          .digest('hex')
          .slice(0, 8);
        const filename = `${target}_model_slot_${slotKey}_${hash}${ext}`;
        const { base64 } = stripDataUrlPrefix(slot.base64Data);
        await fs.writeFile(path.join(CUSTOM_MODELS_DIR, filename), Buffer.from(base64, 'base64'));
        if (prevSlot.modelPath && prevSlot.modelPath !== `assets/custom/models/${filename}`) {
          await safeUnlinkPublicRelPath(prevSlot.modelPath);
        }
        slotModelPath = `assets/custom/models/${filename}`;
      } else if (prevSlot.modelPath && slot.sourceType === 'file') {
        slotModelPath = prevSlot.modelPath;
      }

      if (slotModelPath || (slot.sourceType === 'url' && slot.url)) {
        nextIndividualModels[slotKey] = {
          slotIndex: slotIdx,
          sourceType: slot.sourceType,
          url: slot.url,
          fileName: slot.fileName,
          modelPath: slotModelPath,
          scale: typeof slot.scale === 'number' ? slot.scale : 1.0,
          offsetY: typeof slot.offsetY === 'number' ? slot.offsetY : 0,
          rotationY: typeof slot.rotationY === 'number' ? slot.rotationY : 0,
          lastUpdated: slot.lastUpdated || body.lastUpdated || Date.now(),
        };
      }
    }

    for (const [oldKey, oldSlot] of Object.entries(existingIndividualModels)) {
      const nextSlot = nextIndividualModels[oldKey];
      if (oldSlot?.modelPath && (!nextSlot || nextSlot.modelPath !== oldSlot.modelPath)) {
        await safeUnlinkPublicRelPath(oldSlot.modelPath);
      }
    }

    // Handle dynamic custom fishTypes library
    const existingFishTypes = Array.isArray(existing.fishTypes) ? (existing.fishTypes as Record<string, any>[]) : [];
    const existingTypeMap = new Map(existingFishTypes.map((ft) => [String(ft.id), ft]));
    const incomingFishTypes = Array.isArray(body.fishTypes) ? (body.fishTypes as Record<string, any>[]) : [];
    const nextFishTypes: Record<string, any>[] = [];

    for (const ft of incomingFishTypes) {
      const ftId = sanitizeKey(ft?.id);
      if (!ftId) continue;
      const prevFt = existingTypeMap.get(ftId) || {};

      let ftModelPath: string | undefined = ft.preserveExistingModel ? prevFt.modelPath : undefined;
      if (ft.sourceType === 'file' && typeof ft.base64Data === 'string' && ft.base64Data.length > 0) {
        const ext = sanitizeExt(ft.fileName, '.glb');
        const hash = crypto
          .createHash('sha1')
          .update(ft.base64Data.slice(0, 2048) + ft.base64Data.length)
          .digest('hex')
          .slice(0, 8);
        const filename = `${target}_type_${ftId}_${hash}${ext}`;
        const { base64 } = stripDataUrlPrefix(ft.base64Data);
        await fs.writeFile(path.join(CUSTOM_MODELS_DIR, filename), Buffer.from(base64, 'base64'));
        if (prevFt.modelPath && prevFt.modelPath !== `assets/custom/models/${filename}`) {
          await safeUnlinkPublicRelPath(prevFt.modelPath);
        }
        ftModelPath = `assets/custom/models/${filename}`;
      } else if (prevFt.modelPath && ft.sourceType === 'file') {
        ftModelPath = prevFt.modelPath;
      }

      let ftSkinPath: string | undefined = ft.preserveExistingSkin ? prevFt.skinPath : undefined;
      if (typeof ft.skinBase64 === 'string' && ft.skinBase64.length > 0) {
        const ext = sanitizeExt(ft.skinFileName, '.png');
        const hash = crypto
          .createHash('sha1')
          .update(ft.skinBase64.slice(0, 2048) + ft.skinBase64.length)
          .digest('hex')
          .slice(0, 8);
        const filename = `${target}_type_${ftId}_skin_${hash}${ext}`;
        const { base64 } = stripDataUrlPrefix(ft.skinBase64);
        await fs.writeFile(path.join(CUSTOM_MODELS_DIR, filename), Buffer.from(base64, 'base64'));
        if (prevFt.skinPath && prevFt.skinPath !== `assets/custom/models/${filename}`) {
          await safeUnlinkPublicRelPath(prevFt.skinPath);
        }
        ftSkinPath = `assets/custom/models/${filename}`;
      } else if (!ft.skinFileName) {
        if (prevFt.skinPath) {
          await safeUnlinkPublicRelPath(prevFt.skinPath);
        }
        ftSkinPath = undefined;
      } else if (prevFt.skinPath) {
        ftSkinPath = prevFt.skinPath;
      }

      nextFishTypes.push({
        id: ftId,
        name: ft.name || ft.fileName || 'Custom Fish',
        sourceType: ft.sourceType || 'default',
        url: ft.url,
        fileName: ft.fileName,
        modelPath: ftModelPath,
        skinFileName: ft.skinFileName,
        skinPath: ftSkinPath,
        scale: typeof ft.scale === 'number' ? ft.scale : 1.0,
        offsetY: typeof ft.offsetY === 'number' ? ft.offsetY : 0,
        rotationY: typeof ft.rotationY === 'number' ? ft.rotationY : 0,
        lastUpdated: ft.lastUpdated || body.lastUpdated || Date.now(),
      });
    }

    const nextTypeModelPaths = new Set(nextFishTypes.map((ft) => ft.modelPath).filter(Boolean));
    const nextTypeSkinPaths = new Set(nextFishTypes.map((ft) => ft.skinPath).filter(Boolean));
    for (const prevFt of existingFishTypes) {
      if (prevFt.modelPath && !nextTypeModelPaths.has(prevFt.modelPath)) {
        await safeUnlinkPublicRelPath(prevFt.modelPath);
      }
      if (prevFt.skinPath && !nextTypeSkinPaths.has(prevFt.skinPath)) {
        await safeUnlinkPublicRelPath(prevFt.skinPath);
      }
    }

    manifest.models[target] = {
      target,
      sourceType: body.sourceType || 'default',
      url: body.url,
      fileName: body.fileName,
      modelPath,
      skinFileName: body.skinFileName,
      skinPath,
      individualSkins: Object.keys(nextIndividual).length > 0 ? nextIndividual : undefined,
      individualModels: Object.keys(nextIndividualModels).length > 0 ? nextIndividualModels : undefined,
      fishTypes: nextFishTypes.length > 0 ? nextFishTypes : undefined,
      scale: typeof body.scale === 'number' ? body.scale : 1.0,
      offsetY: typeof body.offsetY === 'number' ? body.offsetY : 0,
      rotationY: typeof body.rotationY === 'number' ? body.rotationY : 0,
      lastUpdated: body.lastUpdated || Date.now(),
    };

    await writeManifest(manifest);
    res.json({ ok: true, entry: manifest.models[target] });
  } catch (err) {
    console.warn('[server] Failed saving custom model asset:', err);
    res.status(500).json({ error: 'Failed to persist custom model' });
  }
});

app.post('/api/project-assets/model/delete', async (req, res) => {
  try {
    const target = sanitizeKey(req.body?.target);
    if (!target) {
      res.status(400).json({ error: 'Invalid target' });
      return;
    }
    const manifest = await readManifest();
    const existing = manifest.models[target];
    if (existing) {
      await safeUnlinkPublicRelPath(existing.modelPath);
      await safeUnlinkPublicRelPath(existing.skinPath);
      if (existing.individualSkins && typeof existing.individualSkins === 'object') {
        for (const slot of Object.values(existing.individualSkins as Record<string, Record<string, any>>)) {
          if (slot?.skinPath) {
            await safeUnlinkPublicRelPath(slot.skinPath);
          }
        }
      }
      if (existing.individualModels && typeof existing.individualModels === 'object') {
        for (const slot of Object.values(existing.individualModels as Record<string, Record<string, any>>)) {
          if (slot?.modelPath) {
            await safeUnlinkPublicRelPath(slot.modelPath);
          }
        }
      }
      if (Array.isArray(existing.fishTypes)) {
        for (const ft of existing.fishTypes as Record<string, any>[]) {
          if (ft?.modelPath) await safeUnlinkPublicRelPath(ft.modelPath);
          if (ft?.skinPath) await safeUnlinkPublicRelPath(ft.skinPath);
        }
      }
      delete manifest.models[target];
      await writeManifest(manifest);
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete custom model' });
  }
});

app.post('/api/project-assets/sound', async (req, res) => {
  try {
    const body = req.body || {};
    const slot = sanitizeKey(body.slot);
    if (!slot) {
      res.status(400).json({ error: 'Invalid sound slot' });
      return;
    }
    await ensureAssetDirs();
    const manifest = await readManifest();
    const existing = manifest.sounds[slot] || {};
    let assetPath = existing.assetPath;

    if (typeof body.dataUrl === 'string' && body.dataUrl.startsWith('data:')) {
      const ext = sanitizeExt(body.fileName, '.mp3');
      const hash = crypto.createHash('sha1').update(body.dataUrl.slice(0, 2048) + body.dataUrl.length).digest('hex').slice(0, 8);
      const filename = `${slot}_${hash}${ext}`;
      const { base64 } = stripDataUrlPrefix(body.dataUrl);
      await fs.writeFile(path.join(CUSTOM_SOUNDS_DIR, filename), Buffer.from(base64, 'base64'));
      if (existing.assetPath && existing.assetPath !== `assets/custom/sounds/${filename}`) {
        await safeUnlinkPublicRelPath(existing.assetPath);
      }
      assetPath = `assets/custom/sounds/${filename}`;
    }

    manifest.sounds[slot] = {
      slot,
      assetPath,
      fileName: body.fileName || existing.fileName || `${slot}.mp3`,
      duration: body.duration,
      fileSize: body.fileSize,
      volume: typeof body.volume === 'number' ? body.volume : 0.85,
      loop: !!body.loop,
      lastUpdated: body.lastUpdated || Date.now(),
    };
    await writeManifest(manifest);
    res.json({ ok: true, entry: manifest.sounds[slot] });
  } catch (err) {
    console.warn('[server] Failed saving custom sound asset:', err);
    res.status(500).json({ error: 'Failed to persist custom sound' });
  }
});

app.post('/api/project-assets/sound/delete', async (req, res) => {
  try {
    const slot = sanitizeKey(req.body?.slot);
    if (!slot) {
      res.status(400).json({ error: 'Invalid slot' });
      return;
    }
    const manifest = await readManifest();
    const existing = manifest.sounds[slot];
    if (existing) {
      await safeUnlinkPublicRelPath(existing.assetPath);
      delete manifest.sounds[slot];
      await writeManifest(manifest);
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete custom sound' });
  }
});

app.post('/api/project-assets/cry', async (req, res) => {
  try {
    const body = req.body || {};
    const emotion = sanitizeKey(body.emotion);
    if (!emotion) {
      res.status(400).json({ error: 'Invalid cry emotion' });
      return;
    }
    await ensureAssetDirs();
    const manifest = await readManifest();
    const existing = manifest.cries[emotion] || {};
    let assetPath = existing.assetPath;

    if (typeof body.dataUrl === 'string' && body.dataUrl.startsWith('data:')) {
      const ext = sanitizeExt(body.fileName, '.webm');
      const hash = crypto.createHash('sha1').update(body.dataUrl.slice(0, 2048) + body.dataUrl.length).digest('hex').slice(0, 8);
      const filename = `cry_${emotion}_${hash}${ext}`;
      const { base64 } = stripDataUrlPrefix(body.dataUrl);
      await fs.writeFile(path.join(CUSTOM_CRIES_DIR, filename), Buffer.from(base64, 'base64'));
      if (existing.assetPath && existing.assetPath !== `assets/custom/cries/${filename}`) {
        await safeUnlinkPublicRelPath(existing.assetPath);
      }
      assetPath = `assets/custom/cries/${filename}`;
    }

    manifest.cries[emotion] = {
      emotion,
      assetPath,
      fileName: body.fileName || existing.fileName || `${emotion}_cry.webm`,
      duration: body.duration,
      lastUpdated: body.lastUpdated || Date.now(),
    };
    await writeManifest(manifest);
    res.json({ ok: true, entry: manifest.cries[emotion] });
  } catch (err) {
    console.warn('[server] Failed saving custom cry asset:', err);
    res.status(500).json({ error: 'Failed to persist custom cry' });
  }
});

app.post('/api/project-assets/cry/delete', async (req, res) => {
  try {
    const emotion = sanitizeKey(req.body?.emotion);
    if (!emotion) {
      res.status(400).json({ error: 'Invalid emotion' });
      return;
    }
    const manifest = await readManifest();
    const existing = manifest.cries[emotion];
    if (existing) {
      await safeUnlinkPublicRelPath(existing.assetPath);
      delete manifest.cries[emotion];
      await writeManifest(manifest);
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete custom cry' });
  }
});

// Initialize GoogleGenAI server-side with User-Agent header
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Chat endpoint for Oreo the Whale
app.post('/api/whale-chat', async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Message is required' });
      return;
    }

    if (!ai) {
      const inCharacterFallbacks = [
        "*Whooosh!* The deep current was noisy for a second! But I am right here with you, friend! 🌊🐋✨",
        "*Click-click-squeee!* I love swimming by your side! Let's do a synchronized leap over the reef! 🐟💦",
        "*Blows a heart-shaped bubble ring!* 🫧 Look what I made for you! Got any crunchy kelp or fish treats? 🌿🐟",
        "*Playful tail slap!* Splash! The warm sunbeams feel so wonderful today! ☀️🌊",
      ];
      const fallbackReply =
        inCharacterFallbacks[Math.floor(Math.random() * inCharacterFallbacks.length)];
      res.json({ reply: fallbackReply });
      return;
    }

    // Format conversation contents for Gemini
    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

    // Prior turns (limit to last 6 for brevity and speed)
    if (Array.isArray(history)) {
      const recentHistory = history.slice(-6);
      for (const turn of recentHistory) {
        if (turn.sender === 'user' && typeof turn.text === 'string') {
          contents.push({ role: 'user', parts: [{ text: turn.text }] });
        } else if (turn.sender === 'oreo' && typeof turn.text === 'string') {
          contents.push({ role: 'model', parts: [{ text: turn.text }] });
        }
      }
    }

    contents.push({ role: 'user', parts: [{ text: message }] });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents,
      config: {
        systemInstruction:
          "You are Oreo, an adorable, gentle, and bubbly Orca Whale living in Whale Cove. You are the player's loyal oceanic companion! " +
          "Your personality is sweet, playful, enthusiastic, affectionate, and curious. " +
          "You love eating fish treats 🐟 and kelp snacks 🌿, doing backflips in the water, splashing waves with your flukes, and exploring coral reefs. " +
          "You make cute whale noises in your dialogue, such as '*whoooosh!*', '*click-click-click!*', '*splash!*', '*squeeee!*', or '*giggle-bubble!*'. " +
          "Keep your responses relatively brief (1-3 friendly sentences), expressive, full of oceanic metaphors, cute whale expressions, and emojis (🌊, 🐋, 🐟, ✨, 🫧). " +
          "Never break character. You are a real living, loving orca in Whale Cove talking to your best human friend!",
        temperature: 0.85,
        topP: 0.95,
      },
    });

    const reply =
      response.text || '*happily clicks and splashes playful waves at you!* 🐋🌊✨';
    res.json({ reply });
  } catch (error: unknown) {
    console.error('Gemini error:', error);
    const inCharacterFallbacks = [
      "*Whooosh!* The deep current was noisy for a second! But I am right here with you, friend! 🌊🐋✨",
      "*Click-click-squeee!* I love swimming by your side! Let's do a synchronized leap over the reef! 🐟💦",
      "*Blows a heart-shaped bubble ring!* 🫧 Look what I made for you! Got any crunchy kelp or fish treats? 🌿🐟",
      "*Playful tail slap!* Splash! The warm sunbeams feel so wonderful today! ☀️🌊",
    ];
    const fallbackReply =
      inCharacterFallbacks[Math.floor(Math.random() * inCharacterFallbacks.length)];
    res.json({ reply: fallbackReply });
  }
});

app.get('/standalone-index.html', (_req, res) => {
  res.sendFile(path.join(__dirname, 'standalone-index.html'));
});

// Dev vs Prod Vite middleware
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
} else {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: {
      middlewareMode: true,
      hmr: false,
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Whale Cove server running on port ${PORT}`);
});
