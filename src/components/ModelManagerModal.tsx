import React, { useState } from 'react';
import {
  CustomModelConfig,
  ModelTarget,
  exportConfigToJSON,
  SAND_FLOOR_PRESETS,
  SandFloorPreset,
} from '../services/customModelStorage';
import { generateFishGLBPreset } from '../services/fishModelPresets';
import { soundManager } from '../audio/soundManager';
import {
  Upload,
  Link,
  Copy,
  ClipboardCheck,
  RotateCcw,
  Sliders,
  X,
  FileCode,
  Sparkles,
  Layers,
  Compass,
} from 'lucide-react';

interface ModelManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  models: Record<ModelTarget, CustomModelConfig>;
  onSaveModel: (config: CustomModelConfig) => Promise<void>;
  onResetModel: (target: ModelTarget) => Promise<void>;
  onImportConfig: (jsonText: string) => Promise<boolean>;
  onLaunchArchitectMode?: () => void;
}

export type TabCategory = 'all' | 'whales' | 'animals' | 'world' | 'floor';

interface TargetTabItem {
  id: ModelTarget;
  category: 'whales' | 'animals' | 'world' | 'floor';
  label: string;
  icon: string;
  defaultDesc: string;
}

const ALL_TARGET_TABS: TargetTabItem[] = [
  // 1. Whales
  { id: 'orca', category: 'whales', label: 'Oreo (Orca)', icon: '🐋', defaultDesc: 'Hero companion with white patches & flukes' },
  { id: 'humpback', category: 'whales', label: 'Humpback Whale', icon: '🐋', defaultDesc: 'Baleen titan with long knobby pectoral flippers' },
  { id: 'beluga', category: 'whales', label: 'Beluga Whale', icon: '🐳', defaultDesc: 'Melon-headed white arctic singing whale' },
  { id: 'blueWhale', category: 'whales', label: 'Titan Blue Whale', icon: '🌊', defaultDesc: 'Streamlined titan of the deep ocean abyss' },
  { id: 'narwhal', category: 'whales', label: 'Arctic Narwhal', icon: '🦄', defaultDesc: 'Mottled arctic whale with spiraled unicorn tusk' },

  // 2. Marine Animals
  { id: 'shark', category: 'animals', label: 'Great White Shark', icon: '🦈', defaultDesc: 'Apex predator with sharp dorsal and gills' },
  { id: 'dolphin', category: 'animals', label: 'Wild Dolphin', icon: '🐬', defaultDesc: 'Playful marine friend with curved rostrum' },
  { id: 'hammerhead', category: 'animals', label: 'Titan Hammerhead', icon: '🦈', defaultDesc: 'Apex titan with electro-sensory T-head' },
  { id: 'manta', category: 'animals', label: 'Azure Manta Ray', icon: '🌊', defaultDesc: 'Cove glider with wide diamond pectoral wings' },
  { id: 'turtle', category: 'animals', label: 'Ancient Sea Turtle', icon: '🐢', defaultDesc: 'Reef navigator with paddling flippers & carapace' },
  { id: 'fish', category: 'animals', label: 'Schooling Fish', icon: '🐟', defaultDesc: 'Ambient orange koi & tropical swimmers' },

  // 3. World & Seabed Scenery
  { id: 'house', category: 'world', label: 'Whale House', icon: '🏠', defaultDesc: 'Seabed cottage & villa homes for pod whales' },
  { id: 'kelp', category: 'world', label: 'Giant Kelp Forest', icon: '🌿', defaultDesc: 'Towering amber-green swaying seabed stalks' },
  { id: 'coral', category: 'world', label: 'Coral Reef Nursery', icon: '🪸', defaultDesc: 'Vibrant staghorn, brain coral & sea anemones' },
  { id: 'memorial', category: 'world', label: 'Memorial Shrine', icon: '🕊️', defaultDesc: 'Ancient stone sanctuary honoring fallen whales' },
  { id: 'shipwreck', category: 'world', label: 'Sunken Galleon', icon: '⚓', defaultDesc: 'Ancient pirate shipwreck with anchor & wooden ribs' },
  { id: 'gem', category: 'world', label: 'Gem Ore Deposit', icon: '💎', defaultDesc: 'Prismatic crystal clusters on the seabed' },

  // 4. Floor Sand
  { id: 'sandFloor', category: 'floor', label: 'Seabed Floor Sand', icon: '🏖️', defaultDesc: 'Custom ripple sand texture, color, and tiling for the ocean floor' },
];

export const ModelManagerModal: React.FC<ModelManagerModalProps> = ({
  isOpen,
  onClose,
  models,
  onSaveModel,
  onResetModel,
  onImportConfig,
  onLaunchArchitectMode,
}) => {
  const [selectedTarget, setSelectedTarget] = useState<ModelTarget>('orca');
  const [activeCategory, setActiveCategory] = useState<TabCategory>('all');
  const [urlInput, setUrlInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [pastedJson, setPastedJson] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [modalNotice, setModalNotice] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const showNotice = (type: 'error' | 'success', text: string) => {
    setModalNotice({ type, text });
    setTimeout(() => {
      setModalNotice((cur) => (cur?.text === text ? null : cur));
    }, 3500);
  };

  if (!isOpen) return null;

  const currentConfig: CustomModelConfig = models[selectedTarget] || {
    target: selectedTarget,
    sourceType: 'default',
    scale: selectedTarget === 'sandFloor' ? 10.0 : 1.0,
    offsetY: 0,
  };

  const filteredTabs = ALL_TARGET_TABS.filter((t) =>
    activeCategory === 'all' ? true : t.category === activeCategory
  );

  const activeTabMeta = ALL_TARGET_TABS.find((t) => t.id === selectedTarget);

  // Handle local GLB/GLTF file upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const isImage = /\.(png|jpe?g|webp|gif)$/i.test(file.name);
      if (isImage) {
        // Automatically save as skin texture if user uploads an image here
        await onSaveModel({
          ...currentConfig,
          skinFileName: file.name,
          skinBuffer: buffer,
        });
      } else {
        await onSaveModel({
          ...currentConfig,
          target: selectedTarget,
          sourceType: 'file',
          fileName: file.name,
          fileBuffer: buffer,
        });
      }
      soundManager.playCatchSuccess();
      showNotice('success', `Saved & synced custom asset for ${selectedTarget}!`);
    } catch {
      showNotice('error', 'Error loading 3D file or image. Make sure it is a valid .glb/.gltf or image.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Custom Skin / Floor Texture (.png, .jpg, .webp) upload
  const handleSkinUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      await onSaveModel({
        ...currentConfig,
        skinFileName: file.name,
        skinBuffer: buffer,
      });
      soundManager.playCatchSuccess();
      showNotice('success', `Applied skin "${file.name}" to ${selectedTarget}!`);
    } catch {
      showNotice('error', 'Error loading image. Ensure it is a valid PNG, JPG, or WEBP file.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveSkin = async () => {
    await onSaveModel({
      ...currentConfig,
      skinFileName: undefined,
      skinBuffer: undefined,
      skinBase64: undefined,
    });
    soundManager.playBubble();
  };

  const handleRotationChange = async (deg: number) => {
    await onSaveModel({
      ...currentConfig,
      rotationY: deg,
    });
  };

  const handleToggleFlip = async () => {
    const cur = currentConfig.rotationY || 0;
    const next = (cur + 180) % 360;
    await onSaveModel({
      ...currentConfig,
      rotationY: next,
    });
    soundManager.playClick();
  };

  // Handle URL model load
  const handleUrlLoad = async () => {
    if (!urlInput.trim()) return;
    setIsLoading(true);
    try {
      await onSaveModel({
        ...currentConfig,
        target: selectedTarget,
        sourceType: 'url',
        url: urlInput.trim(),
        fileName: urlInput.split('/').pop() || 'model.glb',
      });
      setUrlInput('');
      soundManager.playCatchSuccess();
      showNotice('success', `Loaded online asset for ${selectedTarget}!`);
    } catch {
      showNotice('error', 'Failed to load model from URL. Check if CORS is enabled on the host.');
    } finally {
      setIsLoading(false);
    }
  };

  // Sliders for scale and offset
  const handleScaleChange = async (newScale: number) => {
    await onSaveModel({
      ...currentConfig,
      scale: newScale,
    });
  };

  const handleOffsetChange = async (newOffset: number) => {
    await onSaveModel({
      ...currentConfig,
      offsetY: newOffset,
    });
  };

  // Apply Sand Floor Preset
  const handleApplySandPreset = async (preset: SandFloorPreset) => {
    await onSaveModel({
      ...currentConfig,
      target: 'sandFloor',
      skinFileName: `Preset: ${preset.name}`,
      scale: preset.repeat,
      rotationY: preset.id === 'volcanic' ? 1 : preset.id === 'teal' ? 2 : preset.id === 'pink' ? 3 : 0,
    });
    soundManager.playCatchSuccess();
  };

  // Copy Config JSON to clipboard
  const handleCopyConfig = () => {
    const json = exportConfigToJSON(models);
    navigator.clipboard.writeText(json);
    setCopied(true);
    soundManager.playForage();
    setTimeout(() => setCopied(false), 2000);
  };

  // Paste & Apply Config
  const handleApplyPastedConfig = async () => {
    if (!pastedJson.trim()) return;
    setIsLoading(true);
    try {
      const success = await onImportConfig(pastedJson);
      if (success) {
        setImportStatus('Config applied successfully!');
        soundManager.playCatchSuccess();
        setTimeout(() => setImportStatus(null), 3000);
      } else {
        setImportStatus('Invalid JSON format or missing model keys.');
      }
    } catch {
      setImportStatus('Failed to parse JSON config.');
    } finally {
      setIsLoading(false);
    }
  };

  const isSandFloor = selectedTarget === 'sandFloor';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-sky-500/40 rounded-2xl sm:rounded-3xl p-3 sm:p-6 text-white shadow-2xl max-h-[94dvh] h-[92dvh] sm:h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700/80 pb-2.5 mb-2 shrink-0 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center border border-sky-500/40 text-base sm:text-lg shrink-0">
              📦
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-bold text-sky-300 truncate">3D Models, Species & World Architect</h2>
              <p className="text-[10px] sm:text-xs text-slate-400 truncate">
                Load custom .GLB models & skins — synced in project assets & all devices
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {modalNotice && (
          <div
            className={`mb-2 px-3 py-1.5 rounded-xl text-xs font-semibold border shrink-0 ${
              modalNotice.type === 'error'
                ? 'bg-rose-950/90 border-rose-500/60 text-rose-200'
                : 'bg-emerald-950/90 border-emerald-500/60 text-emerald-200'
            }`}
          >
            {modalNotice.text}
          </div>
        )}

        {/* Snap-Placer World Design Callout Banner */}
        {onLaunchArchitectMode && (
          <div className="mb-2.5 bg-gradient-to-r from-cyan-950/80 via-slate-900 to-indigo-950/80 border border-cyan-500/40 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 shadow-lg shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center text-base border border-cyan-500/30">
                🏗️
              </div>
              <div>
                <h3 className="text-xs font-bold text-cyan-200">Seabed World Architect & Snap-Placer</h3>
                <p className="text-[10px] text-slate-300">
                  Snap-place your custom models, houses, kelp, coral, shrines, and shipwrecks directly onto the sea floor!
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
                onLaunchArchitectMode();
              }}
              className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-3 py-1 rounded-lg transition-colors cursor-pointer shrink-0 shadow-md"
            >
              <span>Launch Snap-Placer</span>
              <span>→</span>
            </button>
          </div>
        )}

        {/* Category Filters (Scrollable, Taller & Tactile) */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2.5 mb-2.5 scrollbar-thin scrollbar-thumb-sky-500/40 shrink-0">
          {[
            { id: 'all' as const, label: '✨ All (17)' },
            { id: 'whales' as const, label: '🐋 Whales (5)' },
            { id: 'animals' as const, label: '🦈 Marine Animals (6)' },
            { id: 'world' as const, label: '🏛️ World & Scenery (6)' },
            { id: 'floor' as const, label: '🏖️ Sand Floor' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                soundManager.playClick();
                setActiveCategory(cat.id);
                // Auto-select first tab in this category if current not present
                const firstInCat = ALL_TARGET_TABS.find((t) => cat.id === 'all' || t.category === cat.id);
                if (firstInCat && (cat.id !== 'all' && activeTabMeta?.category !== cat.id)) {
                  setSelectedTarget(firstInCat.id);
                }
              }}
              className={`h-9 sm:h-11 px-3 sm:px-5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-sm font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer whitespace-nowrap border shadow-sm ${
                activeCategory === cat.id
                  ? 'bg-sky-600 text-white border-sky-300 shadow-md ring-2 ring-sky-400/50 scale-[1.02]'
                  : 'bg-slate-950/80 text-slate-300 hover:text-white hover:bg-slate-800/90 border-slate-700/80'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Target Item Tabs Dock (Smoothly Scrollable & Bigger, Touch-Friendly) */}
        <div className="mb-3 shrink-0">
          <div className="flex items-center gap-3 overflow-x-auto p-2.5 bg-slate-950/90 rounded-2xl border border-slate-800 scrollbar-thin scrollbar-thumb-sky-500/50 scrollbar-track-slate-900/60">
            {filteredTabs.map((tab) => {
              const hasCustom = models[tab.id]?.sourceType && models[tab.id].sourceType !== 'default';
              const hasSkin = !!models[tab.id]?.skinFileName;
              const isActive = selectedTarget === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedTarget(tab.id);
                  }}
                  className={`flex flex-col items-center justify-center min-w-[115px] sm:min-w-[130px] h-[80px] sm:h-[88px] px-3.5 py-2 rounded-xl text-xs transition-all relative shrink-0 cursor-pointer border ${
                    isActive
                      ? 'bg-gradient-to-b from-sky-500 to-sky-600 text-white font-bold border-sky-300 shadow-lg shadow-sky-950 ring-2 ring-sky-400/60 scale-[1.03]'
                      : 'bg-slate-900/90 text-slate-300 hover:text-white hover:bg-slate-800/80 border-slate-800 hover:border-slate-700'
                  }`}
                  title={tab.label}
                >
                  <span className="text-2xl sm:text-3xl mb-1 filter drop-shadow">{tab.icon}</span>
                  <span className="text-center text-[11px] sm:text-xs font-semibold leading-tight line-clamp-1 max-w-[105px]">
                    {tab.label}
                  </span>
                  {(hasCustom || hasSkin) && (
                    <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 border border-slate-950"></span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Target Management Panel */}
        <div className="overflow-y-auto space-y-3.5 pr-1 flex-1 min-h-0">
          {/* Status Card */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sm text-sky-300">
                  {activeTabMeta?.label}
                </span>
                {!isSandFloor && (
                  currentConfig.sourceType !== 'default' ? (
                    <span className="bg-emerald-950 text-emerald-400 border border-emerald-500/40 text-[10px] px-2 py-0.5 rounded-md font-medium">
                      3D Model: {currentConfig.fileName || 'URL Model'}
                    </span>
                  ) : (
                    <span className="bg-slate-800 text-slate-400 text-[10px] px-2 py-0.5 rounded-md font-medium">
                      Procedural 3D Mesh
                    </span>
                  )
                )}
                {currentConfig.skinFileName ? (
                  <span className="bg-indigo-950 text-indigo-300 border border-indigo-500/40 text-[10px] px-2 py-0.5 rounded-md font-medium flex items-center gap-1">
                    <span>🎨 {isSandFloor ? 'Texture' : 'Skin'}: {currentConfig.skinFileName}</span>
                    <button
                      onClick={handleRemoveSkin}
                      className="hover:text-rose-300 text-slate-400 font-bold ml-1"
                      title="Remove Custom Texture/Skin"
                    >
                      ✕
                    </button>
                  </span>
                ) : (
                  <span className="bg-slate-800/80 text-slate-500 text-[10px] px-2 py-0.5 rounded-md">
                    Standard {isSandFloor ? 'Ocean Sand' : 'Skin'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {activeTabMeta?.defaultDesc}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {!isSandFloor && (
                <button
                  onClick={handleToggleFlip}
                  className="flex items-center gap-1.5 text-xs text-sky-300 hover:text-white bg-sky-950/60 hover:bg-sky-900 border border-sky-500/30 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                  title="Flip model facing orientation by 180°"
                >
                  <span>🔄 Flip 180°</span>
                </button>
              )}
              {(currentConfig.sourceType !== 'default' || currentConfig.skinFileName) && (
                <button
                  onClick={() => onResetModel(selectedTarget)}
                  className="flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200 bg-rose-950/50 hover:bg-rose-950 border border-rose-500/30 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw size={13} />
                  <span>Reset All</span>
                </button>
              )}
            </div>
          </div>

          {/* Special Sand Floor Presets Selector */}
          {isSandFloor && (
            <div className="bg-slate-950/60 border border-amber-500/30 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                <span>🏖️ Seabed Sand Texture Presets</span>
                <span className="text-[11px] text-slate-400 font-normal">Instant high-res underwater sand biomes</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {SAND_FLOOR_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleApplySandPreset(p)}
                    className="flex flex-col items-start p-2 rounded-lg bg-slate-900/90 border border-slate-700 hover:border-amber-400 transition-colors text-left cursor-pointer"
                  >
                    <div className="w-full h-3.5 rounded mb-1.5" style={{ backgroundColor: p.color }} />
                    <span className="font-bold text-[11px] text-slate-200 truncate w-full">{p.name.split(' ')[0]}</span>
                    <span className="text-[10px] text-slate-400 leading-tight line-clamp-1">{p.description}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Special Fish GLB Baked Presets Selector */}
          {selectedTarget === 'fish' && (
            <div className="bg-slate-950/70 border border-orange-500/40 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-orange-300">
                <span className="flex items-center gap-1.5">
                  <span>🐠</span>
                  <span>Baked Fish .GLB Presets (One-Click Load & Save)</span>
                </span>
                <span className="text-[11px] text-slate-400 font-normal">
                  Loads real .GLB binary with baked materials & saves to IndexedDB
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    id: 'clownfish' as const,
                    name: 'Tropical Clownfish',
                    icon: '🐠',
                    badge: 'Orange / White / Black',
                    desc: 'Baked .GLB with 3 white bands & translucent fins',
                  },
                  {
                    id: 'blueTang' as const,
                    name: 'Azure Regal Tang',
                    icon: '🐟',
                    badge: 'Royal Blue & Yellow',
                    desc: 'Baked .GLB with yellow tail & midnight flank swoosh',
                  },
                  {
                    id: 'goldenKoi' as const,
                    name: 'Imperial Golden Koi',
                    icon: '✨',
                    badge: 'Amber Gold & Pearl',
                    desc: 'Baked .GLB with flowing fins & whiskers',
                  },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    onClick={async () => {
                      setIsLoading(true);
                      try {
                        const result = await generateFishGLBPreset(preset.id);
                        await onSaveModel({
                          ...currentConfig,
                          target: 'fish',
                          sourceType: 'file',
                          fileName: result.fileName,
                          fileBuffer: result.buffer,
                          scale: result.scale,
                          offsetY: 0,
                          rotationY: result.rotationY,
                        });
                        soundManager.playCatchSuccess();
                        showNotice('success', `Loaded ${preset.name} .GLB preset!`);
                      } catch {
                        showNotice('error', 'Error baking fish GLB preset.');
                      } finally {
                        setIsLoading(false);
                      }
                    }}
                    disabled={isLoading}
                    className="flex flex-col items-start p-2.5 rounded-xl bg-slate-900 hover:bg-slate-850 border border-orange-500/30 hover:border-orange-400 transition-all text-left cursor-pointer group shadow-sm"
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className="text-lg">{preset.icon}</span>
                      <span className="text-[10px] font-bold text-orange-300 bg-orange-950/80 px-2 py-0.5 rounded-full border border-orange-600/30">
                        {preset.badge}
                      </span>
                    </div>
                    <span className="font-bold text-xs text-slate-100 group-hover:text-orange-200">
                      {preset.name}
                    </span>
                    <span className="text-[10px] text-slate-400 leading-tight mt-0.5">
                      {preset.desc}
                    </span>
                    <span className="mt-2 text-[10px] font-bold text-orange-400 group-hover:text-orange-300 flex items-center gap-1">
                      <span>Load .GLB</span>
                      <span>→</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Model & Skin Import Options Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* 1. Upload Local 3D Model (or Custom Floor Image) */}
            {!isSandFloor ? (
              <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-200 mb-1">
                    <Upload size={14} className="text-sky-400" />
                    <span>Custom 3D Model</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-2">
                    Upload your <code>.glb</code> or <code>.gltf</code> 3D model file.
                  </p>
                </div>

                <label className="cursor-pointer flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold py-2 px-2.5 rounded-xl text-sky-300 transition-colors">
                  <Upload size={14} />
                  <span>Select .GLB</span>
                  <input
                    type="file"
                    accept=".glb,.gltf"
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={isLoading}
                  />
                </label>
              </div>
            ) : (
              <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-300 mb-1">
                    <Upload size={14} className="text-amber-400" />
                    <span>Custom Floor Image</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-2">
                    Upload custom seabed sand texture (<code>.png</code> or <code>.jpg</code>).
                  </p>
                </div>

                <label className="cursor-pointer flex items-center justify-center gap-1.5 bg-amber-950/80 hover:bg-amber-900 border border-amber-500/40 text-xs font-semibold py-2 px-2.5 rounded-xl text-amber-200 transition-colors">
                  <Upload size={14} />
                  <span>Upload Sand Texture</span>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp"
                    onChange={handleSkinUpload}
                    className="hidden"
                    disabled={isLoading}
                  />
                </label>
              </div>
            )}

            {/* 2. Upload Custom Skin Texture */}
            <div className="bg-slate-950/50 border border-indigo-500/30 rounded-xl p-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 mb-1">
                  <span>🎨</span>
                  <span>{isSandFloor ? 'Texture Map' : 'Custom Skin Texture'}</span>
                </div>
                <p className="text-[11px] text-slate-400 mb-2">
                  Apply a <code>.png</code> or <code>.jpg</code> texture directly onto the {isSandFloor ? 'seabed sand' : 'model'}!
                </p>
              </div>

              <label className="cursor-pointer flex items-center justify-center gap-1.5 bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-500/40 text-xs font-semibold py-2 px-2.5 rounded-xl text-indigo-200 transition-colors">
                <span>Upload .PNG Skin</span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp"
                  onChange={handleSkinUpload}
                  className="hidden"
                  disabled={isLoading}
                />
              </label>
            </div>

            {/* 3. Load from Direct URL */}
            <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-200 mb-1">
                  <Link size={14} className="text-sky-400" />
                  <span>Online Model or Texture URL</span>
                </div>
                <p className="text-[11px] text-slate-400 mb-2">
                  Direct link to online <code>.glb</code> or <code>.png</code>.
                </p>
              </div>

              <div className="flex gap-1.5">
                <input
                  type="url"
                  placeholder="https://...glb or png"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-sky-500"
                />
                <button
                  onClick={handleUrlLoad}
                  disabled={!urlInput.trim() || isLoading}
                  className="bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-xs px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  Load
                </button>
              </div>
            </div>
          </div>

          {/* Model Adjustments (Scale, Offset & Orientation) */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
              <Sliders size={14} className="text-sky-400" />
              <span>{isSandFloor ? 'Sand Floor Tiling & Repeat Scale' : 'Scale, Height & Heading Alignment'}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>{isSandFloor ? 'Texture Tiling (Repeat)' : 'Model Scale'}</span>
                  <span className="font-mono text-sky-400">
                    {isSandFloor ? `${(currentConfig.scale || 10).toFixed(0)}x Tiling` : `${(currentConfig.scale || 1.0).toFixed(2)}x`}
                  </span>
                </div>
                <input
                  type="range"
                  min={isSandFloor ? '4' : '0.2'}
                  max={isSandFloor ? '30' : '3.0'}
                  step={isSandFloor ? '1' : '0.05'}
                  value={currentConfig.scale || (isSandFloor ? 10 : 1.0)}
                  onChange={(e) => handleScaleChange(parseFloat(e.target.value))}
                  className="w-full accent-sky-400 h-1.5 bg-slate-700 rounded-lg cursor-pointer"
                />
              </div>

              {!isSandFloor && (
                <>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Vertical Offset (Y)</span>
                      <span className="font-mono text-sky-400">
                        {(currentConfig.offsetY || 0).toFixed(2)}m
                      </span>
                    </div>
                    <input
                      type="range"
                      min="-2.0"
                      max="2.0"
                      step="0.1"
                      value={currentConfig.offsetY || 0}
                      onChange={(e) => handleOffsetChange(parseFloat(e.target.value))}
                      className="w-full accent-sky-400 h-1.5 bg-slate-700 rounded-lg cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Rotation Heading</span>
                      <span className="font-mono text-sky-400">
                        {currentConfig.rotationY || 0}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="360"
                      step="15"
                      value={currentConfig.rotationY || 0}
                      onChange={(e) => handleRotationChange(parseInt(e.target.value, 10))}
                      className="w-full accent-sky-400 h-1.5 bg-slate-700 rounded-lg cursor-pointer"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Copy & Paste Configuration */}
          <div className="bg-slate-950/60 border border-purple-500/30 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
                <FileCode size={15} />
                <span>Export & Import All 3D Models & Skins</span>
              </div>
              <button
                onClick={handleCopyConfig}
                className="flex items-center gap-1.5 bg-purple-700 hover:bg-purple-600 text-white text-xs font-semibold py-1 px-3 rounded-lg transition-colors cursor-pointer"
              >
                {copied ? <ClipboardCheck size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copied Config!' : 'Copy Config JSON'}</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400">
              Copy all creature models, skins, and world scenery configurations to backup or transfer:
            </p>

            <div className="space-y-2">
              <textarea
                rows={2}
                placeholder="Paste model configuration JSON here to import..."
                value={pastedJson}
                onChange={(e) => setPastedJson(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-xs font-mono text-slate-300 placeholder-slate-600 focus:outline-hidden focus:border-purple-500 resize-none"
              />

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-emerald-400 font-medium">
                  {importStatus}
                </span>
                <button
                  onClick={handleApplyPastedConfig}
                  disabled={!pastedJson.trim() || isLoading}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 text-white text-xs font-bold py-1 px-3 rounded-lg transition-colors cursor-pointer"
                >
                  Import Configuration
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2.5 border-t border-slate-800 flex justify-between items-center text-[11px] sm:text-xs text-slate-400 gap-2 shrink-0">
          <span className="truncate">💡 Saved models & skins sync into the app bundle and all reloads.</span>
          <button
            onClick={onClose}
            className="font-bold bg-sky-600 hover:bg-sky-500 text-white px-5 py-2.5 min-h-[42px] rounded-xl transition-colors cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
