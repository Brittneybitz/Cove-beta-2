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

    manifest.models[target] = {
      target,
      sourceType: body.sourceType || 'default',
      url: body.url,
      fileName: body.fileName,
      modelPath,
      skinFileName: body.skinFileName,
      skinPath,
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
