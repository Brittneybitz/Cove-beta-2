import { playCustomCryIfAvailable, setCustomCryMuted, CryEmotion } from '../services/customCryStorage';
import { resolvePublicAssetUrl } from '../services/projectAssetsClient';
import {
  playCustomSound,
  playCustomRaveMusic,
  stopCustomRaveMusic,
  playCustomBgm,
  stopCustomBgm,
  setCustomAudioMuted,
  onCustomSoundChange,
  ensureCustomSoundsLoaded,
} from '../services/customSoundStorage';
import { organicAudioController } from './organicAudioController';

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private animalsMuted: boolean = false;
  private ambientGain: GainNode | null = null;
  private ambientOscs: (OscillatorNode | AudioBufferSourceNode)[] = [];
  private ambientActive: boolean = false;

  // Baked whale_cry_snippet.mp3 buffer & raw bytes cache for instant playback
  private bakedCryRawBytes: ArrayBuffer | null = null;
  private bakedCryRawPromise: Promise<ArrayBuffer | null> | null = null;
  private bakedCryBuffer: AudioBuffer | null = null;
  private bakedCryDecodePromise: Promise<AudioBuffer | null> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      // Prefetch raw MP3 bytes early so first interaction decodes with near-zero latency
      this.prefetchBakedCryBytes().catch(() => {});

      ensureCustomSoundsLoaded()
        .then(() => {
          if (this.ambientActive && !this.muted) {
            this.refreshAmbientMusic();
          }
          if (this.isSandstormActive && !this.muted) {
            this.refreshSandstormRaveTrack();
          }
        })
        .catch(() => {});

      onCustomSoundChange((slot) => {
        if (slot === 'ambient_bgm' && this.ambientActive) {
          this.refreshAmbientMusic();
        }
        if (slot === 'rave_music' && this.isSandstormActive) {
          this.refreshSandstormRaveTrack();
        }
      });
    }
  }

  private prefetchBakedCryBytes(): Promise<ArrayBuffer | null> {
    if (this.bakedCryRawBytes) return Promise.resolve(this.bakedCryRawBytes);
    if (this.bakedCryRawPromise) return this.bakedCryRawPromise;

    this.bakedCryRawPromise = (async () => {
      try {
        const res = await fetch(resolvePublicAssetUrl('assets/audio/whale_cry_snippet.mp3'));
        if (!res.ok) return null;
        this.bakedCryRawBytes = await res.arrayBuffer();
        if (this.ctx && !this.bakedCryBuffer) {
          this.ensureBakedCryDecoded().catch(() => {});
        }
        return this.bakedCryRawBytes;
      } catch {
        return null;
      }
    })();

    return this.bakedCryRawPromise;
  }

  private ensureBakedCryDecoded(): Promise<AudioBuffer | null> {
    if (this.bakedCryBuffer) return Promise.resolve(this.bakedCryBuffer);
    if (this.bakedCryDecodePromise) return this.bakedCryDecodePromise;
    if (!this.ctx) return Promise.resolve(null);

    this.bakedCryDecodePromise = (async () => {
      try {
        const bytes = await this.prefetchBakedCryBytes();
        if (!bytes || !this.ctx) return null;
        const copy = bytes.slice(0);
        this.bakedCryBuffer = await this.ctx.decodeAudioData(copy);
        return this.bakedCryBuffer;
      } catch {
        this.bakedCryDecodePromise = null;
        return null;
      }
    })();

    return this.bakedCryDecodePromise;
  }

  private playBakedWhaleCry(emotion: CryEmotion): boolean {
    if (this.muted || this.animalsMuted) return false;
    this.initCtx();
    if (!this.ctx) return false;

    if (!this.bakedCryBuffer) {
      this.ensureBakedCryDecoded().catch(() => {});
      return false;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const profiles: Record<
      CryEmotion,
      { rateMin: number; rateMax: number; dur: number; filterType: BiquadFilterType; freq: number; gain: number; pitchDrop?: boolean }
    > = {
      happy: { rateMin: 1.6, rateMax: 2.05, dur: 1.15, filterType: 'highpass', freq: 420, gain: 0.78 },
      cute: { rateMin: 2.1, rateMax: 2.6, dur: 0.85, filterType: 'highpass', freq: 580, gain: 0.72 },
      fighting: { rateMin: 1.05, rateMax: 1.35, dur: 1.25, filterType: 'lowpass', freq: 3400, gain: 0.85 },
      victory: { rateMin: 1.8, rateMax: 2.2, dur: 1.35, filterType: 'highpass', freq: 380, gain: 0.8 },
      angry: { rateMin: 0.82, rateMax: 1.02, dur: 1.1, filterType: 'lowpass', freq: 1900, gain: 0.84 },
      sad: { rateMin: 0.72, rateMax: 0.88, dur: 1.55, filterType: 'lowpass', freq: 1700, gain: 0.7 },
      ko: { rateMin: 1.0, rateMax: 1.15, dur: 1.35, filterType: 'lowpass', freq: 1600, gain: 0.72, pitchDrop: true },
    };

    const p = profiles[emotion];
    const rate = p.rateMin + Math.random() * (p.rateMax - p.rateMin);
    const sliceDur = Math.min(p.dur, this.bakedCryBuffer.duration);
    const minStart = this.bakedCryBuffer.duration > 4 ? 0.5 : 0;
    const maxStart = Math.max(minStart, this.bakedCryBuffer.duration - sliceDur - (this.bakedCryBuffer.duration > 4 ? 0.5 : 0));
    const startOffset = minStart + Math.random() * Math.max(0, maxStart - minStart);

    const source = this.ctx.createBufferSource();
    source.buffer = this.bakedCryBuffer;
    source.playbackRate.setValueAtTime(rate, this.ctx.currentTime);

    const filter = this.ctx.createBiquadFilter();
    filter.type = p.filterType;
    filter.frequency.setValueAtTime(p.freq, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    const actualDuration = sliceDur / rate;
    const fade = Math.min(0.08, actualDuration * 0.25);

    if (p.pitchDrop) {
      source.playbackRate.exponentialRampToValueAtTime(0.45, now + Math.max(0.25, actualDuration));
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(p.gain, now + fade);
    gain.gain.setValueAtTime(p.gain, now + Math.max(fade, actualDuration - fade));
    gain.gain.exponentialRampToValueAtTime(0.001, now + actualDuration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    source.start(now, startOffset, sliceDur);
    return true;
  }

  private initCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.bakedCryBuffer) {
      this.ensureBakedCryDecoded().catch(() => {});
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    setCustomAudioMuted(muted);
    setCustomCryMuted(muted || this.animalsMuted);
    organicAudioController.setMuted(muted || this.animalsMuted);
    if (this.ambientGain) {
      this.ambientGain.gain.value = muted ? 0 : 0.12;
    }
  }

  public getMuted() {
    return this.muted;
  }

  public setAnimalsMuted(muted: boolean) {
    this.animalsMuted = muted;
    setCustomCryMuted(this.muted || muted);
    organicAudioController.setMuted(this.muted || muted);
  }

  public getAnimalsMuted() {
    return this.animalsMuted;
  }

  public isAmbientMusicPlaying() {
    return this.ambientActive;
  }

  public refreshAmbientMusic() {
    if (!this.ambientActive) return;
    // Stop synth nodes if switching to custom BGM, or restart cleanly
    stopCustomBgm();
    this.ambientOscs.forEach((n) => {
      try {
        n.stop();
        n.disconnect();
      } catch {}
    });
    this.ambientOscs = [];
    this.ambientGain = null;
    this.ambientActive = false;
    this.startOceanAmbientMusic();
  }

  public startOceanAmbientMusic() {
    if (this.ambientActive) return;
    this.ambientActive = true;

    // Check if user uploaded a custom ambient MP3 track
    if (playCustomBgm(this.muted ? 0 : undefined)) {
      return;
    }

    this.initCtx();
    if (!this.ctx) return;

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.setValueAtTime(this.muted ? 0 : 0.01, this.ctx.currentTime);
    this.ambientGain.gain.linearRampToValueAtTime(this.muted ? 0 : 0.12, this.ctx.currentTime + 3.0);
    this.ambientGain.connect(this.ctx.destination);

    // Warm chord pads: D minor 9 (D3, F3, A3, C4, E4)
    const padNotes = [146.83, 174.61, 220.0, 261.63, 329.63];
    padNotes.forEach((freq, idx) => {
      if (!this.ctx || !this.ambientGain) return;
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320 + idx * 80, this.ctx.currentTime);

      // Low subtle volume per voice
      oscGain.gain.setValueAtTime(0.04, this.ctx.currentTime);

      osc.connect(filter);
      filter.connect(oscGain);
      oscGain.connect(this.ambientGain);

      osc.start();
      this.ambientOscs.push(osc);
    });

    // Gentle filtered ocean wave wash generator
    const bufferSize = this.ctx.sampleRate * 4;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const waveFilter = this.ctx.createBiquadFilter();
    waveFilter.type = 'lowpass';
    waveFilter.frequency.setValueAtTime(180, this.ctx.currentTime);

    // LFO to swell the ocean waves slowly
    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.12, this.ctx.currentTime); // one swell every ~8 seconds
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(120, this.ctx.currentTime);
    lfo.connect(waveFilter.frequency);

    const waveGain = this.ctx.createGain();
    waveGain.gain.setValueAtTime(0.05, this.ctx.currentTime);

    noiseSource.connect(waveFilter);
    waveFilter.connect(waveGain);
    waveGain.connect(this.ambientGain);

    lfo.start();
    noiseSource.start();
    this.ambientOscs.push(lfo, noiseSource);
  }

  public stopOceanAmbientMusic() {
    stopCustomBgm();
    if (!this.ambientActive) return;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 1.5);
    }
    setTimeout(() => {
      this.ambientOscs.forEach((n) => {
        try {
          n.stop();
          n.disconnect();
        } catch {}
      });
      this.ambientOscs = [];
      this.ambientActive = false;
      this.ambientGain = null;
    }, 1600);
  }

  public toggleOceanAmbientMusic() {
    if (this.ambientActive) {
      this.stopOceanAmbientMusic();
      return false;
    } else {
      this.startOceanAmbientMusic();
      return true;
    }
  }

  // Authentic Pokémon-style victory fanfare
  public playPokemonVictoryFanfare() {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    // Classic Pokémon victory fanfare: C5, C5, C5, C5, G#4, A#4, C5 (hold), then G4, A#4, C5
    const notes = [
      { f: 523.25, d: 0.12, t: 0 },
      { f: 523.25, d: 0.12, t: 0.14 },
      { f: 523.25, d: 0.12, t: 0.28 },
      { f: 523.25, d: 0.28, t: 0.42 },
      { f: 415.30, d: 0.24, t: 0.74 },
      { f: 466.16, d: 0.24, t: 1.0 },
      { f: 523.25, d: 0.55, t: 1.26 },
      { f: 466.16, d: 0.16, t: 1.84 },
      { f: 523.25, d: 0.65, t: 2.02 },
    ];

    const now = this.ctx.currentTime;
    notes.forEach((item) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + item.t;

      osc.type = 'triangle';
      osc2.type = 'sawtooth';
      osc.frequency.setValueAtTime(item.f, t);
      osc2.frequency.setValueAtTime(item.f * 1.002, t);

      gain.gain.setValueAtTime(0.01, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.02);
      gain.gain.setValueAtTime(0.2, t + item.d * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.001, t + item.d);

      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc2.start(t);
      osc.stop(t + item.d + 0.05);
      osc2.stop(t + item.d + 0.05);
    });
  }

  // Sparkling level-up fanfare
  public playLevelUpFanfare() {
    this.playFanfare();
  }

  public playFanfare() {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const notes = [
      { f: 523.25, t: 0 },
      { f: 659.25, t: 0.1 },
      { f: 783.99, t: 0.2 },
      { f: 1046.5, t: 0.3 },
      { f: 880.0,  t: 0.45 },
      { f: 1046.5, t: 0.6 },
    ];
    const now = this.ctx.currentTime;
    notes.forEach((item) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + item.t;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(item.f, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  // Resonant, mystical Sea Flute catch tune
  public playFluteCatchChime() {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    // Oceanic pentatonic flute flourish: D5, F#5, A5, B5, D6, with fluttering vibrato
    const notes = [587.33, 739.99, 880.0, 987.77, 1174.66];
    const now = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const vibrato = this.ctx.createOscillator();
      const vibGain = this.ctx.createGain();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.12;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      // Breath vibrato
      vibrato.frequency.setValueAtTime(6.5, t);
      vibGain.gain.setValueAtTime(6, t);
      vibrato.connect(osc.frequency);

      gain.gain.setValueAtTime(0.01, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      vibrato.start(t);
      osc.start(t);
      vibrato.stop(t + 0.38);
      osc.stop(t + 0.38);
    });
  }

  public playCoinChime() {
    if (this.muted) return;
    if (playCustomSound('coin_chime')) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [987.77, 1318.51].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.07;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playCourtGavel() {
    if (this.muted) return;
    if (playCustomSound('court_gavel')) return;
    this.playAttackCrash();
  }

  public playJailSiren() {
    if (this.muted) return;
    if (playCustomSound('jail_siren')) return;

    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const tones = [960, 770, 960, 770, 960, 770];
    tones.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      const t = now + idx * 0.28;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq * 1.2, t);
      filter.Q.value = 3.0;

      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.26);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.27);
    });
  }

  public playBubble() {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;

    const startFreq = 220 + Math.random() * 200;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 2.5, now + 0.12);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playForage() {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.05;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  public playSplash() {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    // Filtered noise burst
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.25;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.exponentialRampToValueAtTime(200, now + 0.25);
    filter.Q.value = 2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(now);
    noise.stop(now + 0.26);
  }

  public playWaterSplash() {
    this.playSplash();
  }

  public playAttackCrash() {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.35);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playFluteMelody() {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    // Peaceful oceanic woodwind melody: C5 - E5 - G5 - A5 - C6
    const notes = [523.25, 659.25, 783.99, 880.0, 1046.5];
    const now = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.14;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      // gentle breath vibrato
      gain.gain.setValueAtTime(0.01, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playCatchSuccess() {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.51];
    const now = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.08;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  public playFeed() {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.18);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playWhaleChirp() {
    if (this.muted || this.animalsMuted) return;
    if (playCustomCryIfAvailable('cute')) return;
    if (this.playBakedWhaleCry('cute')) return;
    this.initCtx();
    if (!this.ctx) return;

    // Sweet FM frequency modulated whale vocalization
    const now = this.ctx.currentTime;
    const carrier = this.ctx.createOscillator();
    const modulator = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const masterGain = this.ctx.createGain();

    carrier.type = 'sine';
    modulator.type = 'sine';

    modulator.frequency.setValueAtTime(14, now);
    modGain.gain.setValueAtTime(80, now);
    modulator.connect(carrier.frequency);

    carrier.frequency.setValueAtTime(540, now);
    carrier.frequency.exponentialRampToValueAtTime(780, now + 0.18);
    carrier.frequency.exponentialRampToValueAtTime(420, now + 0.35);

    masterGain.gain.setValueAtTime(0.01, now);
    masterGain.gain.linearRampToValueAtTime(0.18, now + 0.05);
    masterGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    carrier.connect(masterGain);
    masterGain.connect(this.ctx.destination);

    modulator.start(now);
    carrier.start(now);
    modulator.stop(now + 0.4);
    carrier.stop(now + 0.4);
  }

  public playHappyWhaleCry() {
    if (this.muted || this.animalsMuted) return;
    if (playCustomCryIfAvailable('happy')) return;
    if (this.playBakedWhaleCry('happy')) return;
    this.initCtx();
    if (!this.ctx) return;

    // Joyful, multi-tone playful whale greeting song (chirp + trill)
    const now = this.ctx.currentTime;

    const carrier = this.ctx.createOscillator();
    const modulator = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    carrier.type = 'sine';
    modulator.type = 'sine';

    modulator.frequency.setValueAtTime(18, now);
    modGain.gain.setValueAtTime(95, now);
    modulator.connect(carrier.frequency);

    // Playful ascending melody curves: low chirp -> high joyous whistle -> warm resolution
    carrier.frequency.setValueAtTime(480, now);
    carrier.frequency.exponentialRampToValueAtTime(1180, now + 0.22);
    carrier.frequency.exponentialRampToValueAtTime(840, now + 0.38);
    carrier.frequency.exponentialRampToValueAtTime(1420, now + 0.58);
    carrier.frequency.exponentialRampToValueAtTime(720, now + 0.78);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.08);
    gain.gain.setValueAtTime(0.22, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    carrier.connect(gain);
    gain.connect(this.ctx.destination);

    modulator.start(now);
    carrier.start(now);
    modulator.stop(now + 0.85);
    carrier.stop(now + 0.85);

    const shimmer = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(960, now + 0.15);
    shimmer.frequency.exponentialRampToValueAtTime(1650, now + 0.45);
    sGain.gain.setValueAtTime(0.01, now + 0.15);
    sGain.gain.linearRampToValueAtTime(0.12, now + 0.25);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    shimmer.connect(sGain);
    sGain.connect(this.ctx.destination);

    shimmer.start(now + 0.15);
    shimmer.stop(now + 0.72);
  }

  public playCuteCry() {
    if (this.muted || this.animalsMuted) return;
    if (playCustomCryIfAvailable('cute')) return;
    if (this.playBakedWhaleCry('cute')) return;
    this.playWhaleChirp();
  }

  public playFightingCry() {
    if (this.muted || this.animalsMuted) return;
    if (playCustomCryIfAvailable('fighting')) return;
    if (this.playBakedWhaleCry('fighting')) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Resonant underwater battle bellow
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.15);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.5);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.56);
    this.playAttackCrash();
  }

  public playVictoryCry() {
    if (this.muted || this.animalsMuted) return;
    if (playCustomCryIfAvailable('victory')) return;
    if (this.playBakedWhaleCry('victory')) return;
    this.playCatchSuccess();
  }

  public playAngryCry() {
    if (this.muted || this.animalsMuted) return;
    if (playCustomCryIfAvailable('angry')) return;
    if (this.playBakedWhaleCry('angry')) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Menacing low whale growl and warning click burst
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(75, now + 0.6);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.68);
  }

  public playSadCry() {
    if (this.muted || this.animalsMuted) return;
    if (playCustomCryIfAvailable('sad')) return;
    if (this.playBakedWhaleCry('sad')) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Slow melancholic descending whale song
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.35);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.85);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.96);
  }

  public playKOCry() {
    if (this.muted || this.animalsMuted) return;
    if (playCustomCryIfAvailable('ko')) return;
    if (this.playBakedWhaleCry('ko')) return;
    this.initCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Pitch flutter dropping to near zero
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.7);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.76);
  }

  public playEmotionCry(emotion: CryEmotion) {
    switch (emotion) {
      case 'happy':
        this.playHappyWhaleCry();
        break;
      case 'cute':
        this.playCuteCry();
        break;
      case 'fighting':
        this.playFightingCry();
        break;
      case 'victory':
        this.playVictoryCry();
        break;
      case 'angry':
        this.playAngryCry();
        break;
      case 'sad':
        this.playSadCry();
        break;
      case 'ko':
        this.playKOCry();
        break;
    }
  }

  public async playBakedCryAsync(emotion: CryEmotion = 'cute'): Promise<void> {
    if (this.muted || this.animalsMuted) return;
    if (playCustomCryIfAvailable(emotion)) return;
    this.initCtx();
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // Ignore resume failure
      }
    }
    const buffer = await this.ensureBakedCryDecoded();
    if (buffer && this.playBakedWhaleCry(emotion)) {
      return;
    }
    this.playEmotionCry(emotion);
  }

  public playClick() {
    if (this.muted) return;
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playAttackSplash() {
    this.playFightingCry();
    this.playSplash();
  }

  public playOreoClick() {
    this.playCuteCry();
  }

  public playWildEncounterAlert() {
    this.playAttackCrash();
  }

  private sandstormTimer: number | null = null;
  private isSandstormActive = false;

  public refreshSandstormRaveTrack() {
    if (!this.isSandstormActive) return;
    stopCustomRaveMusic();
    if (this.sandstormTimer !== null) {
      clearTimeout(this.sandstormTimer);
      this.sandstormTimer = null;
    }
    this.isSandstormActive = false;
    this.startSandstormRave();
  }

  public startSandstormRave() {
    if (this.muted) return;
    if (this.isSandstormActive) return;

    this.isSandstormActive = true;

    // Check if user uploaded a custom MP3 rave track
    if (playCustomRaveMusic(this.muted ? 0 : undefined)) {
      return;
    }

    this.initCtx();
    if (!this.ctx) return;

    const ctx = this.ctx;
    const tempo = 136; // Iconic Sandstorm BPM
    const stepDuration = 60 / tempo / 4; // 16th note ~ 0.1103s

    const B4 = 493.88;
    const D5 = 587.33;
    const E5 = 659.25;
    const A4 = 440.00;
    const R = 0;

    // Iconic 64-step Darude Sandstorm 16th note pattern
    const pattern = [
      B4, B4, B4, B4, B4,  R, B4, B4, B4, B4, B4,  R, B4,  R, D5,  R,
      B4, B4, B4, B4, B4,  R, B4, B4, B4, B4, B4,  R, B4,  R, E5,  R,
      B4, B4, B4, B4, B4,  R, B4, B4, B4, B4, B4,  R, B4,  R, D5,  R,
      A4, A4, A4, A4, A4,  R, A4, A4, A4, A4, A4,  R, A4,  R, B4,  R,
    ];

    let currentStep = 0;
    const scheduleAheadTime = 0.25;
    let nextStepTime = ctx.currentTime + 0.05;

    const scheduleNotes = () => {
      if (!this.isSandstormActive || !this.ctx) return;

      while (nextStepTime < ctx.currentTime + scheduleAheadTime) {
        const stepIdx = currentStep % pattern.length;
        const noteFreq = pattern[stepIdx];
        const t = nextStepTime;

        // 1. Synth Lead Note
        if (noteFreq > 0) {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();

          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(noteFreq, t);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(2800, t);
          filter.frequency.exponentialRampToValueAtTime(750, t + stepDuration * 0.9);
          filter.Q.value = 5.5;

          gain.gain.setValueAtTime(0.24, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + stepDuration * 0.88);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);

          osc.start(t);
          osc.stop(t + stepDuration * 0.9);
        }

        // 2. Punchy 4-on-the-Floor Kick Drum on quarter notes
        if (currentStep % 4 === 0) {
          const kickOsc = ctx.createOscillator();
          const kickGain = ctx.createGain();

          kickOsc.type = 'sine';
          kickOsc.frequency.setValueAtTime(145, t);
          kickOsc.frequency.exponentialRampToValueAtTime(40, t + 0.09);

          kickGain.gain.setValueAtTime(0.38, t);
          kickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

          kickOsc.connect(kickGain);
          kickGain.connect(ctx.destination);

          kickOsc.start(t);
          kickOsc.stop(t + 0.13);
        }

        // 3. Crisp Off-Beat Sizzle Hi-Hat
        if (currentStep % 4 === 2) {
          const hatOsc = ctx.createOscillator();
          const hatGain = ctx.createGain();
          const hatFilter = ctx.createBiquadFilter();

          hatOsc.type = 'square';
          hatOsc.frequency.setValueAtTime(8000 + Math.random() * 2000, t);

          hatFilter.type = 'highpass';
          hatFilter.frequency.setValueAtTime(6500, t);

          hatGain.gain.setValueAtTime(0.12, t);
          hatGain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

          hatOsc.connect(hatFilter);
          hatFilter.connect(hatGain);
          hatGain.connect(ctx.destination);

          hatOsc.start(t);
          hatOsc.stop(t + 0.05);
        }

        currentStep++;
        nextStepTime += stepDuration;
      }

      this.sandstormTimer = window.setTimeout(scheduleNotes, 40);
    };

    scheduleNotes();
  }

  public stopSandstormRave() {
    this.isSandstormActive = false;
    stopCustomRaveMusic();
    if (this.sandstormTimer !== null) {
      clearTimeout(this.sandstormTimer);
      this.sandstormTimer = null;
    }
  }
}

export const soundManager = new SoundManager();
