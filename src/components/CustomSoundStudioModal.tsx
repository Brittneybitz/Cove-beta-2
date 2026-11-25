import React, { useState, useEffect, useRef } from 'react';
import {
  CustomSoundSlot,
  CustomSoundConfig,
  SOUND_SLOT_METAS,
  SoundSlotMeta,
  saveCustomSound,
  getCustomSound,
  getAllCustomSounds,
  deleteCustomSound,
  playCustomSound,
  stopCustomSound,
  fileToDataUrl,
} from '../services/customSoundStorage';
import { soundManager } from '../audio/soundManager';
import {
  Music,
  Upload,
  Play,
  Square,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Check,
  Radio,
  FileAudio,
  Sparkles,
  Sliders,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

interface CustomSoundStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  showToast: (msg: string) => void;
  initialSlot?: CustomSoundSlot;
}

export const CustomSoundStudioModal: React.FC<CustomSoundStudioModalProps> = ({
  isOpen,
  onClose,
  showToast,
  initialSlot,
}) => {
  const [soundsMap, setSoundsMap] = useState<Partial<Record<CustomSoundSlot, CustomSoundConfig>>>({});
  const [activePreviewSlot, setActivePreviewSlot] = useState<CustomSoundSlot | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeCategory, setActiveCategory] = useState<'all' | 'music' | 'sfx'>('all');
  const [dragOverSlot, setDragOverSlot] = useState<CustomSoundSlot | null>(null);
  const fileInputRefs = useRef<Partial<Record<CustomSoundSlot, HTMLInputElement | null>>>({});
  const slotCardRefs = useRef<Partial<Record<CustomSoundSlot, HTMLDivElement | null>>>({});

  // Load custom sounds from IndexedDB/localStorage on modal open
  useEffect(() => {
    if (!isOpen) {
      // Stop any active previews on close
      if (activePreviewSlot) {
        stopCustomSound(activePreviewSlot);
        setActivePreviewSlot(null);
      }
      return;
    }

    if (initialSlot) {
      setActiveCategory('all');
      setTimeout(() => {
        slotCardRefs.current[initialSlot]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    }

    let isMounted = true;
    setIsLoading(true);

    getAllCustomSounds()
      .then((records) => {
        if (isMounted) {
          setSoundsMap(records);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
      if (activePreviewSlot) {
        stopCustomSound(activePreviewSlot);
      }
    };
  }, [isOpen, initialSlot]);

  if (!isOpen) return null;

  const handleFileUpload = async (slot: CustomSoundSlot, file: File) => {
    // Validate file is audio
    if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|ogg|m4a|aac|webm|flac)$/i)) {
      showToast('❌ Please select a valid audio file (.mp3, .wav, .ogg, .m4a)');
      return;
    }

    // Limit to 15MB for browser storage performance
    if (file.size > 15 * 1024 * 1024) {
      showToast('❌ Audio file is too large (max 15 MB). Please choose a smaller MP3.');
      return;
    }

    try {
      showToast(`⏳ Loading ${file.name}...`);
      const dataUrl = await fileToDataUrl(file);

      // Measure audio duration
      const tempAudio = new Audio(dataUrl);
      await new Promise<void>((resolve) => {
        tempAudio.onloadedmetadata = () => resolve();
        tempAudio.onerror = () => resolve();
        setTimeout(resolve, 1500); // safety fallback
      });

      const duration = tempAudio.duration && isFinite(tempAudio.duration) ? Math.round(tempAudio.duration * 10) / 10 : undefined;
      const meta = SOUND_SLOT_METAS.find((m) => m.slot === slot);
      const shouldLoop = meta?.defaultLoop || false;

      await saveCustomSound(slot, dataUrl, file.name, duration, file.size, 0.85, shouldLoop);

      // Update state
      const updated = await getCustomSound(slot);
      if (updated) {
        setSoundsMap((prev) => ({ ...prev, [slot]: updated }));
      }

      soundManager.playClick();
      showToast(`✅ Successfully uploaded "${file.name}" for ${meta?.label || slot}!`);
    } catch (err) {
      console.error('[AudioUploadError]', err);
      showToast('❌ Failed to process audio file. Please try another MP3.');
    }
  };

  const handleTogglePreview = (slot: CustomSoundSlot) => {
    if (activePreviewSlot === slot) {
      stopCustomSound(slot);
      setActivePreviewSlot(null);
      return;
    }

    if (activePreviewSlot) {
      stopCustomSound(activePreviewSlot);
    }

    // If custom sound is uploaded, play custom; otherwise play synthesized default
    const customRecord = soundsMap[slot];
    if (customRecord) {
      const played = playCustomSound(slot, customRecord.volume ?? 0.85);
      if (played) {
        setActivePreviewSlot(slot);
        // Automatically stop preview state when non-looping audio finishes
        if (!customRecord.loop && customRecord.duration) {
          setTimeout(() => {
            setActivePreviewSlot((cur) => (cur === slot ? null : cur));
          }, (customRecord.duration + 0.5) * 1000);
        }
      }
    } else {
      // Play default synthesized sound as preview
      setActivePreviewSlot(slot);
      if (slot === 'jail_siren') {
        soundManager.playJailSiren();
      } else if (slot === 'rave_music') {
        soundManager.startSandstormRave();
      } else if (slot === 'court_gavel') {
        soundManager.playCourtGavel();
      } else if (slot === 'coin_chime') {
        soundManager.playCoinChime();
      } else if (slot === 'ambient_bgm') {
        soundManager.startOceanAmbientMusic();
      }

      // Auto clear preview button after short duration for SFX
      if (slot !== 'ambient_bgm' && slot !== 'rave_music') {
        setTimeout(() => {
          setActivePreviewSlot((cur) => (cur === slot ? null : cur));
        }, 1800);
      }
    }
  };

  const handleStopAllPreviews = () => {
    if (activePreviewSlot) {
      stopCustomSound(activePreviewSlot);
      if (activePreviewSlot === 'rave_music') {
        soundManager.stopSandstormRave();
      } else if (activePreviewSlot === 'ambient_bgm') {
        soundManager.stopOceanAmbientMusic();
      }
      setActivePreviewSlot(null);
    }
  };

  const handleResetSlot = async (slot: CustomSoundSlot) => {
    if (activePreviewSlot === slot) {
      stopCustomSound(slot);
      setActivePreviewSlot(null);
    }

    await deleteCustomSound(slot);
    setSoundsMap((prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    });

    soundManager.playClick();
    showToast(`↺ Reset ${SOUND_SLOT_METAS.find((m) => m.slot === slot)?.label || slot} to synthesized default!`);
  };

  const handleVolumeChange = async (slot: CustomSoundSlot, newVol: number) => {
    const existing = soundsMap[slot];
    if (!existing) return;

    await saveCustomSound(
      slot,
      existing.dataUrl,
      existing.fileName,
      existing.duration,
      existing.fileSize,
      newVol,
      existing.loop
    );

    setSoundsMap((prev) => ({
      ...prev,
      [slot]: { ...existing, volume: newVol },
    }));
  };

  const handleLoopToggle = async (slot: CustomSoundSlot) => {
    const existing = soundsMap[slot];
    if (!existing) return;

    const nextLoop = !existing.loop;
    await saveCustomSound(
      slot,
      existing.dataUrl,
      existing.fileName,
      existing.duration,
      existing.fileSize,
      existing.volume,
      nextLoop
    );

    setSoundsMap((prev) => ({
      ...prev,
      [slot]: { ...existing, loop: nextLoop },
    }));
  };

  const filteredMetas = SOUND_SLOT_METAS.filter((meta) => {
    if (activeCategory === 'music') return meta.category === 'music';
    if (activeCategory === 'sfx') return meta.category === 'sfx';
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/85 backdrop-blur-md animate-in fade-in select-none">
      <div className="relative w-full max-w-4xl bg-slate-950 border-2 border-purple-500/60 rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 text-white shadow-2xl flex flex-col max-h-[94dvh] h-[92dvh] sm:h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-2.5 shrink-0 flex-wrap gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-purple-600/30 to-pink-600/30 border border-purple-400/40 flex items-center justify-center text-xl sm:text-2xl shadow-inner shrink-0">
              🎵
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-lg font-black text-purple-200 tracking-wide uppercase">
                  Custom Audio & MP3 Studio
                </h2>
                <span className="text-[10px] bg-purple-950/80 text-purple-300 border border-purple-500/40 px-2 py-0.5 rounded-full font-mono font-bold">
                  {Object.keys(soundsMap).length} Active
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-400">
                Upload MP3 tracks for BGM, Rave Candy, Jail Siren & Court Gavel — synced into the app bundle!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activePreviewSlot && (
              <button
                onClick={handleStopAllPreviews}
                className="h-9 px-3 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Square size={12} className="fill-current" />
                <span>Stop</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Category Filters & Quick Guide */}
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-3 shrink-0 flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                soundManager.playClick();
                setActiveCategory('all');
              }}
              className={`h-8 px-3 rounded-xl text-xs font-bold transition cursor-pointer border ${
                activeCategory === 'all'
                  ? 'bg-purple-600 text-white border-purple-300 shadow'
                  : 'bg-slate-900/80 text-slate-400 hover:text-white border-slate-800'
              }`}
            >
              All Audio Slots ({SOUND_SLOT_METAS.length})
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                setActiveCategory('music');
              }}
              className={`h-8 px-3 rounded-xl text-xs font-bold transition cursor-pointer border flex items-center gap-1 ${
                activeCategory === 'music'
                  ? 'bg-sky-600 text-white border-sky-300 shadow'
                  : 'bg-slate-900/80 text-slate-400 hover:text-white border-slate-800'
              }`}
            >
              <span>🌊</span>
              <span>Music & BGM</span>
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                setActiveCategory('sfx');
              }}
              className={`h-8 px-3 rounded-xl text-xs font-bold transition cursor-pointer border flex items-center gap-1 ${
                activeCategory === 'sfx'
                  ? 'bg-rose-600 text-white border-rose-300 shadow'
                  : 'bg-slate-900/80 text-slate-400 hover:text-white border-slate-800'
              }`}
            >
              <span>🚨</span>
              <span>Sound Effects</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-slate-400">
            <Sparkles size={13} className="text-amber-400 shrink-0" />
            <span>Accepts .mp3, .wav, .ogg, .m4a • Saved & synced in app bundle</span>
          </div>
        </div>

        {/* Scrollable Sound Cards Grid */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 scrollbar-thin scrollbar-thumb-slate-700">
          {isLoading ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              <span className="text-2xl animate-spin block mb-2">⏳</span>
              <span>Loading custom audio configurations...</span>
            </div>
          ) : (
            filteredMetas.map((meta) => {
              const customConfig = soundsMap[meta.slot];
              const isCustom = !!customConfig;
              const isPlayingThis = activePreviewSlot === meta.slot;
              const isDragTarget = dragOverSlot === meta.slot;

              const isHighlighted = initialSlot === meta.slot;

              return (
                <div
                  key={meta.slot}
                  ref={(el) => {
                    slotCardRefs.current[meta.slot] = el;
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverSlot(meta.slot);
                  }}
                  onDragLeave={() => setDragOverSlot(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverSlot(null);
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      handleFileUpload(meta.slot, e.dataTransfer.files[0]);
                    }
                  }}
                  className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                    isDragTarget
                      ? 'bg-purple-950/70 border-purple-400 ring-2 ring-purple-400 shadow-xl'
                      : isHighlighted
                      ? 'bg-purple-950/40 border-amber-400 ring-2 ring-amber-400/60 shadow-lg'
                      : isCustom
                      ? 'bg-slate-900/90 border-purple-500/50 shadow-md hover:border-purple-400/70'
                      : 'bg-slate-950/70 border-slate-800/90 hover:border-slate-700'
                  }`}
                >
                  {/* Left: Info & Status */}
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border shadow-inner ${
                        meta.category === 'music'
                          ? 'bg-sky-950/50 border-sky-500/40 text-sky-300'
                          : 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                      }`}
                    >
                      {meta.emoji}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-sm text-white">{meta.label}</h4>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold border ${
                            isCustom
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-500/40'
                              : 'bg-slate-900 text-slate-400 border-slate-700'
                          }`}
                        >
                          {isCustom ? '✅ Custom MP3 Active' : '⚙️ Synthesized Default'}
                        </span>
                        {meta.defaultLoop && (
                          <span className="text-[9px] bg-sky-950/80 text-sky-300 border border-sky-500/30 px-1.5 py-0.2 rounded font-mono">
                            🔁 Continuous Loop
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-slate-400 mt-0.5">{meta.description}</p>

                      {/* File Details or Default Description */}
                      <div className="mt-2 text-[10px] font-mono flex items-center gap-2 flex-wrap">
                        {isCustom && customConfig ? (
                          <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 px-2.5 py-1 rounded-lg text-emerald-300">
                            <FileAudio size={12} />
                            <span className="font-bold truncate max-w-[200px]">{customConfig.fileName}</span>
                            {customConfig.duration && (
                              <span className="text-slate-400">• {customConfig.duration}s</span>
                            )}
                            {customConfig.fileSize && (
                              <span className="text-slate-500">
                                • {Math.round(customConfig.fileSize / 1024)} KB
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-500 italic">
                            Default: {meta.defaultDescription}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Controls & Upload */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto shrink-0 border-t sm:border-t-0 border-slate-800/70 pt-2 sm:pt-0">
                    {/* Volume Slider if custom */}
                    {isCustom && customConfig && (
                      <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-800 px-2.5 py-1.5 rounded-xl">
                        <Volume2 size={12} className="text-slate-400" />
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={customConfig.volume ?? 0.85}
                          onChange={(e) => handleVolumeChange(meta.slot, parseFloat(e.target.value))}
                          className="w-16 h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-purple-400"
                          title="Adjust sound volume"
                        />
                        <span className="text-[9px] font-mono text-slate-400 w-6 text-right">
                          {Math.round((customConfig.volume ?? 0.85) * 100)}%
                        </span>
                      </div>
                    )}

                    {/* Loop Toggle if music */}
                    {isCustom && customConfig && meta.category === 'music' && (
                      <button
                        onClick={() => handleLoopToggle(meta.slot)}
                        className={`px-2 py-1.5 rounded-xl text-[10px] font-bold border transition cursor-pointer flex items-center gap-1 ${
                          customConfig.loop
                            ? 'bg-sky-950/80 border-sky-500/50 text-sky-300'
                            : 'bg-slate-950 border-slate-800 text-slate-500'
                        }`}
                        title="Toggle continuous looping"
                      >
                        <span>🔁</span>
                        <span>{customConfig.loop ? 'Loop ON' : 'Loop OFF'}</span>
                      </button>
                    )}

                    {/* Preview / Stop Button */}
                    <button
                      onClick={() => handleTogglePreview(meta.slot)}
                      className={`h-9 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow ${
                        isPlayingThis
                          ? 'bg-amber-600 hover:bg-amber-500 text-white animate-pulse'
                          : 'bg-slate-850 hover:bg-slate-800 text-slate-200 border border-slate-700'
                      }`}
                    >
                      {isPlayingThis ? <Square size={13} className="fill-current" /> : <Play size={13} className="fill-current" />}
                      <span>{isPlayingThis ? 'Stop Preview' : isCustom ? 'Preview MP3' : 'Preview Default'}</span>
                    </button>

                    {/* Hidden Native File Input */}
                    <input
                      type="file"
                      ref={(el) => {
                        fileInputRefs.current[meta.slot] = el;
                      }}
                      accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.webm"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileUpload(meta.slot, e.target.files[0]);
                          e.target.value = '';
                        }
                      }}
                    />

                    {/* Upload MP3 Button */}
                    <button
                      onClick={() => fileInputRefs.current[meta.slot]?.click()}
                      className="h-9 px-3 rounded-xl font-bold text-xs bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md"
                    >
                      <Upload size={13} />
                      <span>{isCustom ? 'Replace MP3' : 'Upload MP3'}</span>
                    </button>

                    {/* Reset to Default Button */}
                    {isCustom && (
                      <button
                        onClick={() => handleResetSlot(meta.slot)}
                        className="h-9 w-9 rounded-xl font-bold text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 transition flex items-center justify-center cursor-pointer"
                        title="Reset to procedural synthesized sound"
                      >
                        <RotateCcw size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-3.5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span>💡</span>
            <span>You can drag & drop MP3 files directly onto any audio slot card!</span>
          </div>

          <button
            onClick={onClose}
            className="font-bold bg-purple-600 hover:bg-purple-500 text-white px-5 py-2.5 min-h-[42px] rounded-xl transition cursor-pointer shadow-md"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
