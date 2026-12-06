import React, { useState } from 'react';
import {
  CustomModelConfig,
  FishTypeEntry,
  IndividualFishModel,
  IndividualFishSkin,
  ModelTarget,
  SCHOOL_FISH_COUNT,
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
  Plus,
  Trash2,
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

export type TabCategory = 'all' | 'whales' | 'animals' | 'player' | 'world' | 'floor';

interface TargetTabItem {
  id: ModelTarget;
  category: 'whales' | 'animals' | 'player' | 'world' | 'floor';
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

  // 3. Third-Person Seafloor Player
  { id: 'player', category: 'player', label: '3rd Person Player', icon: '🤿', defaultDesc: 'Walkable explorer character on the sea floor in 3rd Person Explore Mode' },

  // 4. World & Seabed Scenery
  { id: 'house', category: 'world', label: 'Whale House', icon: '🏠', defaultDesc: 'Seabed cottage & villa homes for pod whales' },
  { id: 'kelp', category: 'world', label: 'Giant Kelp Forest', icon: '🌿', defaultDesc: 'Towering amber-green swaying seabed stalks' },
  { id: 'coral', category: 'world', label: 'Coral Reef Nursery', icon: '🪸', defaultDesc: 'Vibrant staghorn, brain coral & sea anemones' },
  { id: 'memorial', category: 'world', label: 'Memorial Shrine', icon: '🕊️', defaultDesc: 'Ancient stone sanctuary honoring fallen whales' },
  { id: 'shipwreck', category: 'world', label: 'Sunken Galleon', icon: '⚓', defaultDesc: 'Ancient pirate shipwreck with anchor & wooden ribs' },
  { id: 'gem', category: 'world', label: 'Gem Ore Deposit', icon: '💎', defaultDesc: 'Prismatic crystal clusters on the seabed' },

  // 5. Floor Sand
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
  const [distributeMultiFish, setDistributeMultiFish] = useState(true);
  const [fishTypeUrlInput, setFishTypeUrlInput] = useState('');
  const [fishTypeSearch, setFishTypeSearch] = useState('');
  const [selectedFishTypeIds, setSelectedFishTypeIds] = useState<Set<string>>(() => new Set());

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
      skinAssetUrl: undefined,
      skinBuffer: undefined,
      skinBase64: undefined,
    });
    soundManager.playBubble();
  };

  const handleRemoveBaseModel = async () => {
    setIsLoading(true);
    try {
      await onSaveModel({
        ...currentConfig,
        sourceType: 'default',
        url: undefined,
        assetUrl: undefined,
        fileName: undefined,
        fileBuffer: undefined,
        base64Data: undefined,
      });
      soundManager.playBubble();
      showNotice('success', `Deleted custom 3D model for ${activeTabMeta?.label || selectedTarget}.`);
    } finally {
      setIsLoading(false);
    }
  };

  // Upload a custom skin texture onto one specific schooling fish slot (0..15)
  const handleSingleFishSkinUpload = async (slotIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const nextIndividual: Record<number, IndividualFishSkin> = {
        ...(currentConfig.individualSkins || {}),
        [slotIndex]: {
          slotIndex,
          skinFileName: file.name,
          skinBuffer: buffer,
          lastUpdated: Date.now(),
        },
      };
      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        individualSkins: nextIndividual,
      });
      soundManager.playCatchSuccess();
      showNotice('success', `Applied texture "${file.name}" to Fish #${slotIndex + 1}!`);
    } catch {
      showNotice('error', `Error loading texture for Fish #${slotIndex + 1}.`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveSingleFishSkin = async (slotIndex: number) => {
    const existing = { ...(currentConfig.individualSkins || {}) };
    delete existing[slotIndex];
    await onSaveModel({
      ...currentConfig,
      target: 'fish',
      individualSkins: Object.keys(existing).length > 0 ? existing : undefined,
    });
    soundManager.playBubble();
  };

  // Batch upload multiple textures at once onto individual schooling fish
  const handleBatchFishSkinsUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setIsLoading(true);
    try {
      const loadedFiles = await Promise.all(
        files.map(async (file) => ({
          name: file.name,
          buffer: await file.arrayBuffer(),
        }))
      );

      const nextIndividual: Record<number, IndividualFishSkin> = distributeMultiFish
        ? {}
        : { ...(currentConfig.individualSkins || {}) };

      const assignCount = distributeMultiFish
        ? SCHOOL_FISH_COUNT
        : Math.min(loadedFiles.length, SCHOOL_FISH_COUNT);

      for (let i = 0; i < assignCount; i++) {
        const picked = loadedFiles[i % loadedFiles.length];
        nextIndividual[i] = {
          slotIndex: i,
          skinFileName: picked.name,
          skinBuffer: picked.buffer.slice(0),
          lastUpdated: Date.now(),
        };
      }

      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        individualSkins: nextIndividual,
      });
      soundManager.playCatchSuccess();
      showNotice(
        'success',
        distributeMultiFish
          ? `Applied ${loadedFiles.length} textures across all ${SCHOOL_FISH_COUNT} schooling fishes!`
          : `Assigned ${assignCount} texture(s) to Fish #1–#${assignCount}!`
      );
    } catch {
      showNotice('error', 'Failed to batch upload fish textures.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearAllIndividualFishSkins = async () => {
    setIsLoading(true);
    try {
      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        individualSkins: undefined,
        individualModels: undefined,
      });
      soundManager.playBubble();
      showNotice('success', 'Cleared all individual fish models and textures.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearAllFishSlotModels = async () => {
    setIsLoading(true);
    try {
      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        individualModels: undefined,
      });
      soundManager.playBubble();
      showNotice('success', 'Deleted all per-slot fish 3D models (kept textures).');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearAllFishSlotSkins = async () => {
    setIsLoading(true);
    try {
      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        individualSkins: undefined,
      });
      soundManager.playBubble();
      showNotice('success', 'Cleared all per-slot fish textures (kept models).');
    } finally {
      setIsLoading(false);
    }
  };

  // Upload a custom 3D model (.glb/.gltf) onto a single individual fish slot (0..15)
  const handleSingleFishModelUpload = async (slotIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const prevSlot = currentConfig.individualModels?.[slotIndex];
      const nextModels: Record<number, IndividualFishModel> = {
        ...(currentConfig.individualModels || {}),
        [slotIndex]: {
          slotIndex,
          sourceType: 'file',
          fileName: file.name,
          fileBuffer: buffer,
          scale: prevSlot?.scale ?? 1.0,
          offsetY: prevSlot?.offsetY ?? 0,
          rotationY: prevSlot?.rotationY ?? 0,
          lastUpdated: Date.now(),
        },
      };
      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        individualModels: nextModels,
      });
      soundManager.playCatchSuccess();
      showNotice('success', `Assigned "${file.name}" 3D model to Fish #${slotIndex + 1}!`);
    } catch {
      showNotice('error', `Failed to load 3D model for Fish #${slotIndex + 1}.`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAssignFishSlotType = async (slotIndex: number, fishTypeId: string) => {
    const nextModels: Record<number, IndividualFishModel> = {
      ...(currentConfig.individualModels || {}),
    };
    const prevSlot = nextModels[slotIndex];
    if (!fishTypeId) {
      if (prevSlot?.scale && Math.abs(prevSlot.scale - 1.0) > 0.01) {
        nextModels[slotIndex] = {
          slotIndex,
          sourceType: 'default',
          scale: prevSlot.scale,
          offsetY: prevSlot.offsetY ?? 0,
          rotationY: prevSlot.rotationY ?? 0,
          lastUpdated: Date.now(),
        };
      } else {
        delete nextModels[slotIndex];
      }
    } else {
      nextModels[slotIndex] = {
        slotIndex,
        sourceType: 'type',
        fishTypeId,
        scale: prevSlot?.scale,
        offsetY: prevSlot?.offsetY,
        rotationY: prevSlot?.rotationY,
        lastUpdated: Date.now(),
      };
    }
    await onSaveModel({
      ...currentConfig,
      target: 'fish',
      individualModels: Object.keys(nextModels).length > 0 ? nextModels : undefined,
    });
    soundManager.playClick();
  };

  const handleSingleFishSlotScaleChange = async (slotIndex: number, newScale: number) => {
    const nextModels: Record<number, IndividualFishModel> = {
      ...(currentConfig.individualModels || {}),
    };
    const prev = nextModels[slotIndex];
    if (!prev) {
      if (Math.abs(newScale - 1.0) <= 0.01) return;
      nextModels[slotIndex] = {
        slotIndex,
        sourceType: 'default',
        scale: newScale,
        offsetY: 0,
        rotationY: 0,
        lastUpdated: Date.now(),
      };
    } else if (prev.sourceType === 'default' && Math.abs(newScale - 1.0) <= 0.01) {
      delete nextModels[slotIndex];
    } else {
      nextModels[slotIndex] = {
        ...prev,
        scale: newScale,
        lastUpdated: Date.now(),
      };
    }
    await onSaveModel({
      ...currentConfig,
      target: 'fish',
      individualModels: Object.keys(nextModels).length > 0 ? nextModels : undefined,
    });
  };

  const handleRemoveSingleFishModel = async (slotIndex: number) => {
    const existing = { ...(currentConfig.individualModels || {}) };
    delete existing[slotIndex];
    await onSaveModel({
      ...currentConfig,
      target: 'fish',
      individualModels: Object.keys(existing).length > 0 ? existing : undefined,
    });
    soundManager.playBubble();
  };

  // Batch upload multiple .GLB/.GLTF models directly across individual fish slots
  const handleBatchFishModelsUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setIsLoading(true);
    try {
      const loadedFiles = await Promise.all(
        files.map(async (file) => ({
          name: file.name,
          buffer: await file.arrayBuffer(),
        }))
      );

      const nextModels: Record<number, IndividualFishModel> = distributeMultiFish
        ? {}
        : { ...(currentConfig.individualModels || {}) };

      const assignCount = distributeMultiFish
        ? SCHOOL_FISH_COUNT
        : Math.min(loadedFiles.length, SCHOOL_FISH_COUNT);

      for (let i = 0; i < assignCount; i++) {
        const picked = loadedFiles[i % loadedFiles.length];
        nextModels[i] = {
          slotIndex: i,
          sourceType: 'file',
          fileName: picked.name,
          fileBuffer: picked.buffer.slice(0),
          scale: 1.0,
          offsetY: 0,
          rotationY: 0,
          lastUpdated: Date.now(),
        };
      }

      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        individualModels: nextModels,
      });
      soundManager.playCatchSuccess();
      showNotice(
        'success',
        distributeMultiFish
          ? `Assigned ${loadedFiles.length} 3D model(s) across all ${SCHOOL_FISH_COUNT} fishes!`
          : `Assigned ${assignCount} 3D model(s) to Fish #1–#${assignCount}!`
      );
    } catch {
      showNotice('error', 'Failed to batch upload fish 3D models.');
    } finally {
      setIsLoading(false);
    }
  };

  // Custom Fish Types Library handlers
  const handleAddFishTypesFromFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setIsLoading(true);
    try {
      const now = Date.now();
      const added: FishTypeEntry[] = await Promise.all(
        files.map(async (file, idx) => {
          const buffer = await file.arrayBuffer();
          const cleanName = file.name.replace(/\.(glb|gltf)$/i, '').replace(/[_-]+/g, ' ').trim() || `Fish Type ${idx + 1}`;
          return {
            id: `ft_${now}_${idx}_${Math.floor(Math.random() * 1000)}`,
            name: cleanName,
            sourceType: 'file',
            fileName: file.name,
            fileBuffer: buffer,
            scale: 1.0,
            offsetY: 0,
            rotationY: 0,
            lastUpdated: now,
          };
        })
      );

      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        fishTypes: [...(currentConfig.fishTypes || []), ...added],
      });
      soundManager.playCatchSuccess();
      showNotice('success', `Added ${added.length} new fish type(s) to your ocean school!`);
    } catch {
      showNotice('error', 'Failed to load .glb/.gltf fish type.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddFishTypeFromUrl = async () => {
    const url = fishTypeUrlInput.trim();
    if (!url) return;
    setIsLoading(true);
    try {
      const now = Date.now();
      const rawName = (url.split('/').pop() || 'Online Fish').replace(/\.(glb|gltf).*$/i, '').replace(/[_-]+/g, ' ');
      const newType: FishTypeEntry = {
        id: `ft_${now}_${Math.floor(Math.random() * 1000)}`,
        name: rawName || 'Online Fish',
        sourceType: 'url',
        url,
        fileName: url.split('/').pop() || 'fish.glb',
        scale: 1.0,
        offsetY: 0,
        rotationY: 0,
        lastUpdated: now,
      };
      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        fishTypes: [...(currentConfig.fishTypes || []), newType],
      });
      setFishTypeUrlInput('');
      soundManager.playCatchSuccess();
      showNotice('success', `Added "${newType.name}" fish type!`);
    } catch {
      showNotice('error', 'Failed to add fish type from URL.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddPresetAsFishType = async (presetId: 'clownfish' | 'blueTang' | 'goldenKoi') => {
    setIsLoading(true);
    try {
      const result = await generateFishGLBPreset(presetId);
      const now = Date.now();
      const newType: FishTypeEntry = {
        id: `ft_${presetId}_${now}_${Math.floor(Math.random() * 1000)}`,
        name: result.name,
        sourceType: 'file',
        fileName: result.fileName,
        fileBuffer: result.buffer,
        scale: result.scale,
        offsetY: 0,
        rotationY: result.rotationY,
        lastUpdated: now,
      };
      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        fishTypes: [...(currentConfig.fishTypes || []), newType],
      });
      soundManager.playCatchSuccess();
      showNotice('success', `Added "${result.name}" to your Fish Types!`);
    } catch {
      showNotice('error', 'Error adding baked fish preset.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateFishType = async (typeId: string, patch: Partial<FishTypeEntry>) => {
    const nextTypes = (currentConfig.fishTypes || []).map((ft) =>
      ft.id === typeId ? { ...ft, ...patch, lastUpdated: Date.now() } : ft
    );
    await onSaveModel({
      ...currentConfig,
      target: 'fish',
      fishTypes: nextTypes,
    });
  };

  const handleUploadFishTypeSkin = async (typeId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      await handleUpdateFishType(typeId, {
        skinFileName: file.name,
        skinBuffer: buffer,
        skinAssetUrl: undefined,
        skinBase64: undefined,
      });
      soundManager.playCatchSuccess();
      showNotice('success', `Applied "${file.name}" texture to fish type!`);
    } catch {
      showNotice('error', 'Error loading fish type texture.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveFishType = async (typeId: string) => {
    setIsLoading(true);
    try {
      const removedName = (currentConfig.fishTypes || []).find((ft) => ft.id === typeId)?.name || 'fish model';
      const nextTypes = (currentConfig.fishTypes || []).filter((ft) => ft.id !== typeId);
      const nextModels = { ...(currentConfig.individualModels || {}) };
      for (const [k, slot] of Object.entries(nextModels)) {
        if (slot?.sourceType === 'type' && slot.fishTypeId === typeId) {
          delete nextModels[Number(k)];
        }
      }
      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        fishTypes: nextTypes.length > 0 ? nextTypes : undefined,
        individualModels: Object.keys(nextModels).length > 0 ? nextModels : undefined,
      });
      setSelectedFishTypeIds((prev) => {
        if (!prev.has(typeId)) return prev;
        const copy = new Set(prev);
        copy.delete(typeId);
        return copy;
      });
      soundManager.playBubble();
      showNotice('success', `Deleted "${removedName}".`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteSelectedFishTypes = async () => {
    if (selectedFishTypeIds.size === 0) return;
    setIsLoading(true);
    try {
      const deleteCount = selectedFishTypeIds.size;
      const nextTypes = (currentConfig.fishTypes || []).filter((ft) => !selectedFishTypeIds.has(ft.id));
      const nextModels = { ...(currentConfig.individualModels || {}) };
      for (const [k, slot] of Object.entries(nextModels)) {
        if (slot?.sourceType === 'type' && slot.fishTypeId && selectedFishTypeIds.has(slot.fishTypeId)) {
          delete nextModels[Number(k)];
        }
      }
      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        fishTypes: nextTypes.length > 0 ? nextTypes : undefined,
        individualModels: Object.keys(nextModels).length > 0 ? nextModels : undefined,
      });
      setSelectedFishTypeIds(new Set());
      soundManager.playBubble();
      showNotice('success', `Deleted ${deleteCount} fish model type(s).`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearAllFishTypes = async () => {
    const existingTypes = currentConfig.fishTypes || [];
    if (existingTypes.length === 0) return;
    setIsLoading(true);
    try {
      const nextModels = { ...(currentConfig.individualModels || {}) };
      for (const [k, slot] of Object.entries(nextModels)) {
        if (slot?.sourceType === 'type') {
          delete nextModels[Number(k)];
        }
      }
      await onSaveModel({
        ...currentConfig,
        target: 'fish',
        fishTypes: undefined,
        individualModels: Object.keys(nextModels).length > 0 ? nextModels : undefined,
      });
      setSelectedFishTypeIds(new Set());
      setFishTypeSearch('');
      soundManager.playBubble();
      showNotice('success', `Deleted all ${existingTypes.length} fish types.`);
    } finally {
      setIsLoading(false);
    }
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
            { id: 'all' as const, label: '✨ All (18)' },
            { id: 'player' as const, label: '🤿 3rd Person Player' },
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
              const hasIndividual = !!(
                (models[tab.id]?.individualSkins && Object.keys(models[tab.id]!.individualSkins!).length > 0) ||
                (models[tab.id]?.individualModels && Object.keys(models[tab.id]!.individualModels!).length > 0) ||
                (models[tab.id]?.fishTypes && models[tab.id]!.fishTypes!.length > 0)
              );
              const hasSkin = !!models[tab.id]?.skinFileName || hasIndividual;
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
                    <span className="bg-emerald-950 text-emerald-400 border border-emerald-500/40 text-[10px] px-2 py-0.5 rounded-md font-medium flex items-center gap-1">
                      <span>3D Model: {currentConfig.fileName || 'URL Model'}</span>
                      <button
                        onClick={handleRemoveBaseModel}
                        disabled={isLoading}
                        className="hover:text-rose-300 text-slate-300 font-bold ml-1 cursor-pointer"
                        title="Delete custom 3D model (keeps textures and fish types)"
                      >
                        ✕
                      </button>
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
              {(currentConfig.sourceType !== 'default' ||
                currentConfig.skinFileName ||
                (currentConfig.individualSkins && Object.keys(currentConfig.individualSkins).length > 0) ||
                (currentConfig.individualModels && Object.keys(currentConfig.individualModels).length > 0) ||
                (currentConfig.fishTypes && currentConfig.fishTypes.length > 0)) && (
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

          {/* Universal Quick Model & Animal Resize Bar (All Whales, Marine Animals & Scenery) */}
          {!isSandFloor && selectedTarget !== 'fish' && (
            <div className="bg-slate-950/75 border border-sky-500/40 rounded-xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                    <Sliders size={14} />
                    <span>
                      Resize {activeTabMeta?.label || selectedTarget} (
                      <span className="font-mono text-amber-300">{(currentConfig.scale || 1.0).toFixed(2)}x</span>)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Works live on both procedural 3D {activeTabMeta?.category === 'whales' || activeTabMeta?.category === 'animals' ? 'animals' : 'models'} and uploaded .GLB files.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {[0.5, 1, 1.5, 2, 3, 5].map((presetScale) => {
                    const active = Math.abs((currentConfig.scale || 1.0) - presetScale) < 0.04;
                    return (
                      <button
                        key={presetScale}
                        onClick={() => {
                          soundManager.playClick();
                          handleScaleChange(presetScale);
                        }}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-sky-600 border-sky-300 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white hover:border-sky-500/60'
                        }`}
                      >
                        {presetScale}x
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    const next = Math.max(0.2, Math.round(((currentConfig.scale || 1.0) - 0.1) * 100) / 100);
                    handleScaleChange(next);
                  }}
                  className="px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-slate-200 cursor-pointer"
                  title="Decrease size by 0.1x"
                >
                  -
                </button>
                <span className="text-[10px] font-mono text-slate-400">0.2x</span>
                <input
                  type="range"
                  min="0.2"
                  max="6.0"
                  step="0.05"
                  value={currentConfig.scale || 1.0}
                  onChange={(e) => handleScaleChange(parseFloat(e.target.value))}
                  className="flex-1 accent-sky-400 h-2 bg-slate-700 rounded-lg cursor-pointer"
                  aria-label={`Resize ${activeTabMeta?.label || selectedTarget}`}
                />
                <span className="text-[10px] font-mono text-slate-400">6.0x</span>
                <button
                  onClick={() => {
                    soundManager.playClick();
                    const next = Math.min(6.0, Math.round(((currentConfig.scale || 1.0) + 0.1) * 100) / 100);
                    handleScaleChange(next);
                  }}
                  className="px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-slate-200 cursor-pointer"
                  title="Increase size by 0.1x"
                >
                  +
                </button>
                <button
                  onClick={() => {
                    soundManager.playClick();
                    handleScaleChange(1.0);
                  }}
                  className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-semibold text-sky-300 cursor-pointer"
                  title="Reset size to 1.0x"
                >
                  1x
                </button>
              </div>
            </div>
          )}

          {/* Third-Person Player Character Guide */}
          {selectedTarget === 'player' && (
            <div className="bg-slate-950/70 border border-cyan-500/40 rounded-xl p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                  <span>🤿</span>
                  <span>3rd Person Seafloor Player Model</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Upload any <code className="text-sky-300">.glb</code> / <code className="text-sky-300">.gltf</code> character or paste an online model URL below to replace the diver in <strong>3rd Person Explore Mode</strong>. Models automatically ground onto the seabed floor and play embedded Idle, Walk, Run, Swim, and Jump animations (or smooth stride/swim motion if static). Use <strong>Flip 180°</strong> above if your character faces backwards.
              </p>
            </div>
          )}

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
                  <div
                    key={preset.id}
                    className="flex flex-col justify-between p-2.5 rounded-xl bg-slate-900 border border-orange-500/30 hover:border-orange-400/70 transition-all text-left shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="text-lg">{preset.icon}</span>
                        <span className="text-[10px] font-bold text-orange-300 bg-orange-950/80 px-2 py-0.5 rounded-full border border-orange-600/30">
                          {preset.badge}
                        </span>
                      </div>
                      <div className="font-bold text-xs text-slate-100">
                        {preset.name}
                      </div>
                      <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                        {preset.desc}
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center gap-1.5">
                      <button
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
                            showNotice('success', `Loaded ${preset.name} as base fish!`);
                          } catch {
                            showNotice('error', 'Error baking fish GLB preset.');
                          } finally {
                            setIsLoading(false);
                          }
                        }}
                        disabled={isLoading}
                        className="flex-1 text-[10px] font-bold bg-orange-950/80 hover:bg-orange-900 border border-orange-500/40 text-orange-200 py-1 px-2 rounded-lg cursor-pointer transition-colors"
                      >
                        Set Base
                      </button>
                      <button
                        onClick={() => handleAddPresetAsFishType(preset.id)}
                        disabled={isLoading}
                        className="flex items-center justify-center gap-1 text-[10px] font-bold bg-emerald-700 hover:bg-emerald-600 text-white py-1 px-2.5 rounded-lg cursor-pointer transition-colors"
                        title="Add as an extra fish species swimming alongside your other fish"
                      >
                        <Plus size={11} />
                        <span>Add Type</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Global Schooling Fish Resizer */}
          {selectedTarget === 'fish' && (
            <div className="bg-slate-950/75 border border-sky-500/40 rounded-xl p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                    <Sliders size={14} />
                    <span>Global Schooling Fish Size ({(currentConfig.scale || 1.0).toFixed(1)}x)</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Resize all schooling fish together (scales small uploaded .GLB models, Fish Types, and default fish).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {[0.5, 1, 2, 3, 5, 8].map((presetScale) => {
                    const active = Math.abs((currentConfig.scale || 1.0) - presetScale) < 0.06;
                    return (
                      <button
                        key={presetScale}
                        onClick={() => {
                          soundManager.playClick();
                          handleScaleChange(presetScale);
                        }}
                        className={`px-2 py-1 rounded-md text-[10px] font-mono font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-sky-600 border-sky-300 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white hover:border-sky-500/60'
                        }`}
                      >
                        {presetScale}x
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[10px] font-mono text-slate-400">0.2x</span>
                <input
                  type="range"
                  min="0.2"
                  max="8.0"
                  step="0.1"
                  value={currentConfig.scale || 1.0}
                  onChange={(e) => handleScaleChange(parseFloat(e.target.value))}
                  className="flex-1 accent-sky-400 h-1.5 bg-slate-700 rounded-lg cursor-pointer"
                />
                <span className="text-[10px] font-mono text-slate-400">8.0x</span>
              </div>
            </div>
          )}

          {/* Custom Fish Types / Multi-Species Library */}
          {selectedTarget === 'fish' && (() => {
            const fishTypes = currentConfig.fishTypes || [];
            const query = fishTypeSearch.trim().toLowerCase();
            const filteredFishTypes = query
              ? fishTypes.filter(
                  (ft) =>
                    ft.name.toLowerCase().includes(query) ||
                    (ft.fileName || '').toLowerCase().includes(query) ||
                    (ft.url || '').toLowerCase().includes(query)
                )
              : fishTypes;
            const allFilteredSelected =
              filteredFishTypes.length > 0 &&
              filteredFishTypes.every((ft) => selectedFishTypeIds.has(ft.id));

            return (
              <div className="bg-slate-950/75 border border-emerald-500/40 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                      <span>🐠</span>
                      <span>Fish Types Library ({fishTypes.length} Custom Species)</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Add, resize, or bulk-delete <code>.glb</code> / <code>.gltf</code> fish models — active types swim together in your cove.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <label className="cursor-pointer flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-1.5 px-3 rounded-lg transition-colors shadow-sm">
                      <Plus size={14} />
                      <span>Add Fish Type (.GLB)</span>
                      <input
                        type="file"
                        multiple
                        accept=".glb,.gltf"
                        onChange={handleAddFishTypesFromFiles}
                        className="hidden"
                        disabled={isLoading}
                      />
                    </label>

                    {selectedFishTypeIds.size > 0 && (
                      <button
                        onClick={handleDeleteSelectedFishTypes}
                        disabled={isLoading}
                        className="flex items-center gap-1 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold py-1.5 px-2.5 rounded-lg transition-colors cursor-pointer shadow-sm"
                      >
                        <Trash2 size={13} />
                        <span>Delete Selected ({selectedFishTypeIds.size})</span>
                      </button>
                    )}

                    {fishTypes.length > 0 && (
                      <button
                        onClick={handleClearAllFishTypes}
                        disabled={isLoading}
                        className="flex items-center gap-1 bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-semibold py-1.5 px-2.5 rounded-lg transition-colors cursor-pointer"
                        title="Delete every fish model in the Fish Types Library"
                      >
                        <Trash2 size={13} />
                        <span>Delete All ({fishTypes.length})</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick URL add for a Fish Type */}
                <div className="flex gap-1.5">
                  <input
                    type="url"
                    placeholder="Or paste online fish .glb URL to add as a fish type..."
                    value={fishTypeUrlInput}
                    onChange={(e) => setFishTypeUrlInput(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-emerald-500"
                  />
                  <button
                    onClick={handleAddFishTypeFromUrl}
                    disabled={!fishTypeUrlInput.trim() || isLoading}
                    className="bg-emerald-700 hover:bg-emerald-600 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    + Add URL
                  </button>
                </div>

                {/* Search & Select-All bar when there are multiple fish types */}
                {fishTypes.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 bg-slate-900/70 border border-slate-800 rounded-lg px-2.5 py-1.5">
                    <input
                      type="text"
                      value={fishTypeSearch}
                      onChange={(e) => setFishTypeSearch(e.target.value)}
                      placeholder="Filter fish types by name or filename..."
                      className="flex-1 min-w-[160px] bg-slate-950 border border-slate-700 rounded-md px-2 py-1 text-[11px] text-white placeholder-slate-500 focus:outline-hidden focus:border-emerald-400"
                    />
                    <button
                      onClick={() => {
                        if (allFilteredSelected) {
                          setSelectedFishTypeIds((prev) => {
                            const next = new Set(prev);
                            filteredFishTypes.forEach((ft) => next.delete(ft.id));
                            return next;
                          });
                        } else {
                          setSelectedFishTypeIds((prev) => {
                            const next = new Set(prev);
                            filteredFishTypes.forEach((ft) => next.add(ft.id));
                            return next;
                          });
                        }
                      }}
                      className="text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 px-2.5 py-1 rounded-md cursor-pointer"
                    >
                      {allFilteredSelected ? 'Deselect All' : `Select All (${filteredFishTypes.length})`}
                    </button>
                  </div>
                )}

                {fishTypes.length === 0 ? (
                  <div className="text-[11px] text-slate-400 bg-slate-900/60 border border-slate-800 rounded-lg px-3 py-2.5 text-center">
                    No extra fish types added yet. Click <strong>+ Add Fish Type (.GLB)</strong> above (you can select multiple files at once!) or click <strong>+ Add Type</strong> on any preset above.
                  </div>
                ) : filteredFishTypes.length === 0 ? (
                  <div className="text-[11px] text-slate-400 bg-slate-900/60 border border-slate-800 rounded-lg px-3 py-2.5 text-center">
                    No fish types matched "{fishTypeSearch}".
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                    {filteredFishTypes.map((ft) => {
                      const skinPreview = ft.skinBase64
                        ? ft.skinBase64.startsWith('data:')
                          ? ft.skinBase64
                          : `data:image/png;base64,${ft.skinBase64}`
                        : ft.skinAssetUrl;
                      const isChecked = selectedFishTypeIds.has(ft.id);

                      return (
                        <div
                          key={ft.id}
                          className={`border rounded-xl p-2.5 space-y-2 transition-colors ${
                            isChecked
                              ? 'bg-rose-950/35 border-rose-500/60'
                              : 'bg-slate-900/90 border-emerald-500/35'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                setSelectedFishTypeIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(ft.id)) next.delete(ft.id);
                                  else next.add(ft.id);
                                  return next;
                                });
                              }}
                              className="accent-rose-500 w-4 h-4 cursor-pointer shrink-0"
                              title={`Select "${ft.name}" for bulk delete`}
                            />
                            <input
                              type="text"
                              value={ft.name}
                              onChange={(e) => handleUpdateFishType(ft.id, { name: e.target.value })}
                              className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-emerald-200 focus:outline-hidden focus:border-emerald-400"
                              placeholder="Fish type name..."
                            />
                            <button
                              onClick={() => handleRemoveFishType(ft.id)}
                              disabled={isLoading}
                              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-950/80 hover:bg-rose-800 border border-rose-500/40 text-rose-200 text-[10px] font-bold cursor-pointer shrink-0"
                              title={`Delete fish type "${ft.name}"`}
                            >
                              <Trash2 size={11} />
                              <span>Delete</span>
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                            <span className="truncate bg-slate-950 border border-slate-800 px-2 py-0.5 rounded-md text-sky-300">
                              📦 {ft.fileName || ft.url || 'Custom GLB'}
                            </span>

                            <div className="flex items-center gap-1 shrink-0">
                              {skinPreview && (
                                <img
                                  src={skinPreview}
                                  alt={`${ft.name} skin`}
                                  className="w-5 h-5 rounded object-cover border border-slate-700"
                                />
                              )}
                              <label className="cursor-pointer bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-500/40 text-indigo-200 px-2 py-0.5 rounded-md font-semibold">
                                <span>{ft.skinFileName ? 'Change Skin' : '+ Skin'}</span>
                                <input
                                  type="file"
                                  accept=".png,.jpg,.jpeg,.webp"
                                  onChange={(e) => handleUploadFishTypeSkin(ft.id, e)}
                                  className="hidden"
                                  disabled={isLoading}
                                />
                              </label>
                              {ft.skinFileName && (
                                <button
                                  onClick={() =>
                                    handleUpdateFishType(ft.id, {
                                      skinFileName: undefined,
                                      skinBuffer: undefined,
                                      skinBase64: undefined,
                                      skinAssetUrl: undefined,
                                    })
                                  }
                                  className="text-rose-300 hover:text-rose-200 px-1 cursor-pointer"
                                  title="Clear skin"
                                >
                                  ✕
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-300">
                              <span className="text-slate-400 shrink-0 font-mono">
                                Size: <strong className="text-emerald-300">{(ft.scale || 1).toFixed(1)}x</strong>
                              </span>
                              <div className="flex items-center gap-1">
                                {[1, 2, 4, 6].map((sz) => (
                                  <button
                                    key={sz}
                                    onClick={() => handleUpdateFishType(ft.id, { scale: sz })}
                                    className={`px-1.5 py-0.5 rounded border text-[9px] font-mono cursor-pointer ${
                                      Math.abs((ft.scale || 1) - sz) < 0.06
                                        ? 'bg-emerald-600 border-emerald-400 text-white font-bold'
                                        : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    {sz}x
                                  </button>
                                ))}
                                <button
                                  onClick={() => handleUpdateFishType(ft.id, { rotationY: ((ft.rotationY || 0) + 180) % 360 })}
                                  className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 px-1.5 py-0.5 rounded cursor-pointer shrink-0 ml-1"
                                  title="Flip 180°"
                                >
                                  🔄 {ft.rotationY || 0}°
                                </button>
                              </div>
                            </div>
                            <input
                              type="range"
                              min="0.2"
                              max="8.0"
                              step="0.1"
                              value={ft.scale || 1.0}
                              onChange={(e) => handleUpdateFishType(ft.id, { scale: parseFloat(e.target.value) })}
                              className="w-full accent-emerald-400 h-1.5 bg-slate-700 rounded-lg cursor-pointer"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Individual Per-Fish Models & Textures Section */}
          {selectedTarget === 'fish' && (() => {
            const slotsMap = currentConfig.individualSkins || {};
            const modelSlotsMap = currentConfig.individualModels || {};
            const fishTypes = currentConfig.fishTypes || [];
            const activeSlotCount = new Set([
              ...Object.keys(slotsMap),
              ...Object.keys(modelSlotsMap),
            ]).size;
            const slotModelCount = Object.keys(modelSlotsMap).length;
            const slotSkinCount = Object.keys(slotsMap).length;

            return (
              <div className="bg-slate-950/75 border border-cyan-500/40 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                      <span>🎨</span>
                      <span>Individual Fish Models, Sizes & Textures ({activeSlotCount}/{SCHOOL_FISH_COUNT} Customized)</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Customize, resize, or delete each individual fish slot's <code>.glb</code> 3D model, Fish Type, and texture.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-300 bg-slate-900 border border-slate-700 px-2.5 py-1.5 rounded-lg cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={distributeMultiFish}
                        onChange={(e) => setDistributeMultiFish(e.target.checked)}
                        className="accent-cyan-400"
                      />
                      <span>Repeat across {SCHOOL_FISH_COUNT}</span>
                    </label>

                    <label className="cursor-pointer flex items-center gap-1 bg-sky-700 hover:bg-sky-600 text-white text-[11px] font-bold py-1.5 px-2.5 rounded-lg transition-colors shadow-sm">
                      <Upload size={12} />
                      <span>Upload Multiple .GLB</span>
                      <input
                        type="file"
                        multiple
                        accept=".glb,.gltf"
                        onChange={handleBatchFishModelsUpload}
                        className="hidden"
                        disabled={isLoading}
                      />
                    </label>

                    <label className="cursor-pointer flex items-center gap-1 bg-cyan-700 hover:bg-cyan-600 text-white text-[11px] font-bold py-1.5 px-2.5 rounded-lg transition-colors shadow-sm">
                      <Upload size={12} />
                      <span>Upload Multiple Skins</span>
                      <input
                        type="file"
                        multiple
                        accept=".png,.jpg,.jpeg,.webp"
                        onChange={handleBatchFishSkinsUpload}
                        className="hidden"
                        disabled={isLoading}
                      />
                    </label>

                    {slotModelCount > 0 && (
                      <button
                        onClick={handleClearAllFishSlotModels}
                        disabled={isLoading}
                        className="text-[11px] text-rose-300 hover:text-rose-200 bg-rose-950/60 hover:bg-rose-950 border border-rose-500/30 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                        title="Delete custom 3D models from all 16 fish slots"
                      >
                        Clear Slot Models
                      </button>
                    )}

                    {slotSkinCount > 0 && (
                      <button
                        onClick={handleClearAllFishSlotSkins}
                        disabled={isLoading}
                        className="text-[11px] text-rose-300 hover:text-rose-200 bg-rose-950/60 hover:bg-rose-950 border border-rose-500/30 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                        title="Clear custom textures from all 16 fish slots"
                      >
                        Clear Skins
                      </button>
                    )}

                    {activeSlotCount > 0 && (
                      <button
                        onClick={handleClearAllIndividualFishSkins}
                        disabled={isLoading}
                        className="text-[11px] text-white bg-rose-700 hover:bg-rose-600 border border-rose-400/40 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer font-semibold"
                      >
                        Clear All Slots
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 max-h-80 overflow-y-auto pr-1">
                  {Array.from({ length: SCHOOL_FISH_COUNT }, (_, idx) => {
                    const slot = slotsMap[idx];
                    const mSlot = modelSlotsMap[idx];
                    const assignedTypeName =
                      mSlot?.sourceType === 'type' && mSlot.fishTypeId
                        ? fishTypes.find((ft) => ft.id === mSlot.fishTypeId)?.name
                        : undefined;
                    const previewSrc = slot?.skinBase64
                      ? slot.skinBase64.startsWith('data:')
                        ? slot.skinBase64
                        : `data:image/png;base64,${slot.skinBase64}`
                      : slot?.skinAssetUrl;
                    const slotScale = mSlot?.scale ?? 1.0;

                    return (
                      <div
                        key={idx}
                        className={`rounded-xl p-2 border flex flex-col justify-between gap-2 transition-colors ${
                          slot || mSlot
                            ? 'bg-cyan-950/35 border-cyan-500/45'
                            : 'bg-slate-900/70 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-slate-950 border border-slate-700/80 flex items-center justify-center overflow-hidden shrink-0">
                            {previewSrc ? (
                              <img
                                src={previewSrc}
                                alt={`Fish #${idx + 1} skin`}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-base opacity-60">🐟</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[11px] font-bold text-slate-200">Fish #{idx + 1}</span>
                              {Math.abs(slotScale - 1.0) > 0.05 && (
                                <span className="text-[9px] font-mono text-amber-300 bg-amber-950/60 border border-amber-600/30 px-1 rounded">
                                  {slotScale.toFixed(1)}x
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-sky-300/90 truncate" title={mSlot?.fileName || assignedTypeName || 'Auto / Base Model'}>
                              📦 {assignedTypeName ? `Type: ${assignedTypeName}` : mSlot?.fileName || (fishTypes.length > 0 ? 'Auto-Mix Types' : currentConfig.fileName || 'Default Mesh')}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate" title={slot?.skinFileName || 'Shared / Default'}>
                              🎨 {slot?.skinFileName || (currentConfig.skinFileName ? 'Base Skin' : 'Default Skin')}
                            </div>
                          </div>
                        </div>

                        {fishTypes.length > 0 && (
                          <select
                            value={mSlot?.sourceType === 'type' ? mSlot.fishTypeId || '' : ''}
                            onChange={(e) => handleAssignFishSlotType(idx, e.target.value)}
                            disabled={isLoading}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1 text-[10px] text-slate-200 focus:outline-hidden focus:border-emerald-400"
                          >
                            <option value="">Auto-Mix Fish Types</option>
                            {fishTypes.map((ft) => (
                              <option key={ft.id} value={ft.id}>
                                Use Type: {ft.name}
                              </option>
                            ))}
                          </select>
                        )}

                        {/* Per-Slot Fish Size Slider */}
                        <div className="bg-slate-950/70 border border-slate-800 rounded-lg px-2 py-1 space-y-0.5">
                          <div className="flex items-center justify-between text-[9px] font-mono text-slate-400">
                            <span>Size</span>
                            <span className="text-sky-300 font-bold">{slotScale.toFixed(1)}x</span>
                          </div>
                          <input
                            type="range"
                            min="0.2"
                            max="6.0"
                            step="0.1"
                            value={slotScale}
                            onChange={(e) => handleSingleFishSlotScaleChange(idx, parseFloat(e.target.value))}
                            className="w-full accent-sky-400 h-1 bg-slate-700 rounded-lg cursor-pointer"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center gap-1">
                            <label className="flex-1 cursor-pointer flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-semibold py-1 px-1.5 rounded-lg text-sky-300 transition-colors">
                              <Upload size={10} />
                              <span>{mSlot && mSlot.sourceType !== 'type' && mSlot.sourceType !== 'default' ? 'Change .GLB' : 'Model .GLB'}</span>
                              <input
                                type="file"
                                accept=".glb,.gltf"
                                onChange={(e) => handleSingleFishModelUpload(idx, e)}
                                className="hidden"
                                disabled={isLoading}
                              />
                            </label>
                            {mSlot && (
                              <button
                                onClick={() => handleRemoveSingleFishModel(idx)}
                                disabled={isLoading}
                                className="px-1.5 py-1 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-300 text-[10px] font-bold cursor-pointer"
                                title={`Delete model & reset Fish #${idx + 1}`}
                              >
                                <Trash2 size={11} />
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <label className="flex-1 cursor-pointer flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-semibold py-1 px-1.5 rounded-lg text-cyan-300 transition-colors">
                              <Upload size={10} />
                              <span>{slot ? 'Change Skin' : 'Texture'}</span>
                              <input
                                type="file"
                                accept=".png,.jpg,.jpeg,.webp"
                                onChange={(e) => handleSingleFishSkinUpload(idx, e)}
                                className="hidden"
                                disabled={isLoading}
                              />
                            </label>
                            {slot && (
                              <button
                                onClick={() => handleRemoveSingleFishSkin(idx)}
                                disabled={isLoading}
                                className="px-1.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-300 text-[10px] font-bold cursor-pointer"
                                title={`Remove texture from Fish #${idx + 1}`}
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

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
                  max={isSandFloor ? '30' : selectedTarget === 'fish' ? '8.0' : '6.0'}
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
