import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  createOrcaRig,
  createSharkRig,
  createDolphinRig,
  createMantaRig,
  createHumpbackRig,
  createBelugaRig,
  createBlueWhaleRig,
  createNarwhalRig,
  createTurtleRig,
  createFishMesh,
  createKelpCluster,
  createGemNode,
  createShellHouseMesh,
  createMemorialShrine,
  createCoralReefMesh,
  createShipwreckMesh,
  createNameplate,
  createExplorerDiverRig,
  CreatureRig,
  ExplorerDiverRig,
} from './models';
import {
  buildCustomExplorerRig,
  buildRigFromCustomModel,
  createCustomHouseMesh,
  createCustomWorldMesh,
  createCustomFishMesh,
  loadGLTFUrl,
  parseGLTFBuffer,
  loadTextureFromBuffer,
  loadTextureFromBase64,
} from './customModelLoader';
import {
  CustomModelConfig,
  ModelTarget,
  SCHOOL_FISH_COUNT,
  base64ToArrayBuffer,
} from '../services/customModelStorage';
import {
  CameraViewMode,
  WildCreatureData,
  TimeOfDay,
  ShellHouse,
  RarityTier,
  PersonalityType,
  BattleState,
  ControlScheme,
  PlacedWorldItem,
  PlacedObjectType,
  CaughtCreature,
  ViewportRenderMode,
  GraphicsQualityPreset,
  ViewportStats,
} from '../types/game';
import { TYCOON_PROFESSIONS } from '../services/tycoonManager';
import { soundManager } from '../audio/soundManager';
import { gamepadService } from '../services/gamepadService';
import sandFloorTextureUrl from '../assets/images/ocean_sand_floor_1792785960422.jpg';
import {
  WhaleSpeechBubbleData,
  generateWhaleDialogue,
  getWhaleDialect,
} from '../services/whaleDialogueManager';

interface OceanSceneProps {
  swimSpeed: number;
  cameraMode: CameraViewMode;
  onSelectOreo: (screenPos: { x: number; y: number }) => void;
  onHarvestFish: (screenPos: { x: number; y: number }) => void;
  onHarvestKelp: (screenPos: { x: number; y: number }) => void;
  onEncounterWild: (creature: WildCreatureData) => void;
  wildEncounterTrigger: number;
  companionType: string;
  customModels: Record<ModelTarget, CustomModelConfig>;
  timeOfDay?: TimeOfDay;
  isRaveParty?: boolean;
  houses?: ShellHouse[];
  onMineGem?: (type: 'topaz' | 'quartz' | 'ruby' | 'sapphire' | 'amethyst', screenPos: { x: number; y: number }) => void;
  battleState?: BattleState;
  controlScheme?: ControlScheme;
  mobileMoveVector?: { x: number; y: number; z: number };
  summonTrigger?: number;
  feedHeartTrigger?: number;
  isNintendogsMode?: boolean;
  onExitNintendogsMode?: () => void;
  onPetOreo?: () => void;
  showNameplates?: boolean;
  onPlayerBattleScreenPosChange?: (pos: { x: number; y: number } | null) => void;
  // World Architect & Seabed Snap-Placing Props
  worldItems?: PlacedWorldItem[];
  onPlaceWorldItem?: (item: PlacedWorldItem) => void;
  onRemoveWorldItem?: (id: string) => void;
  isArchitectMode?: boolean;
  architectItemType?: PlacedObjectType;
  architectGemType?: 'topaz' | 'quartz' | 'ruby' | 'sapphire' | 'amethyst';
  architectRotationDeg?: number;
  isArchitectRemoveMode?: boolean;
  isArchitectSnapEnabled?: boolean;
  // Tycoon Overworld Workers
  roster?: CaughtCreature[];
  onSelectWorker?: (creatureId: string, screenPos: { x: number; y: number }) => void;
  workerCareTrigger?: { creatureId: string; type: 'pet' | 'feed'; timestamp: number } | null;
  // Shell House 3D Interior Room
  onOpenHouseInterior?: (houseId: string) => void;
  // Socio-Economic Whale Dialogue & Lavish Slacking
  onWhaleSpeak?: (bubble: WhaleSpeechBubbleData) => void;
  onCatchSlackingWorker?: (creatureId: string) => void;
  // Ocean Current Force Vector (subtle constant drift applied to Orca & wild creatures)
  currents?: { x: number; y: number; z: number };
  // Unreal Engine Viewport Render Mode, Quality Preset & Live Telemetry
  viewportRenderMode?: ViewportRenderMode;
  graphicsQuality?: GraphicsQualityPreset;
  onViewportStats?: (stats: ViewportStats) => void;
  showViewportStats?: boolean;
  isShhhMode?: boolean;
  // Third-person Seafloor Explore Mode (walk/run/jump/swim & interact on foot)
  isExploreWalkMode?: boolean;
  isExplorerSprinting?: boolean;
  isExplorerSwimming?: boolean;
  isWalkiesMode?: boolean;
  onExplorerSwimmingChange?: (swimming: boolean) => void;
  explorerJumpTrigger?: number;
  explorerInteractTrigger?: number;
  onNearbyInteractTarget?: (target: { kind: string; label: string } | null) => void;
}

const DEFAULT_OCEAN_CURRENTS = { x: 0, y: 0, z: 0 };

const OceanSceneBase: React.FC<OceanSceneProps> = ({
  swimSpeed,
  cameraMode,
  onSelectOreo,
  onHarvestFish,
  onHarvestKelp,
  onEncounterWild,
  wildEncounterTrigger,
  companionType,
  customModels,
  timeOfDay = 'midday',
  isRaveParty = false,
  houses = [],
  onMineGem,
  battleState,
  controlScheme = 'minecraft',
  mobileMoveVector = { x: 0, y: 0, z: 0 },
  summonTrigger = 0,
  feedHeartTrigger = 0,
  isNintendogsMode = false,
  onExitNintendogsMode,
  onPetOreo,
  showNameplates = true,
  onPlayerBattleScreenPosChange,
  worldItems = [],
  onPlaceWorldItem,
  onRemoveWorldItem,
  isArchitectMode = false,
  architectItemType = 'house',
  architectGemType = 'topaz',
  architectRotationDeg = 0,
  isArchitectRemoveMode = false,
  isArchitectSnapEnabled = true,
  roster = [],
  onSelectWorker,
  workerCareTrigger = null,
  onOpenHouseInterior,
  onWhaleSpeak,
  onCatchSlackingWorker,
  currents: currentsProp = DEFAULT_OCEAN_CURRENTS,
  viewportRenderMode = 'lit',
  graphicsQuality = 'high',
  onViewportStats,
  showViewportStats = false,
  isShhhMode = false,
  isExploreWalkMode = false,
  isExplorerSprinting = false,
  isExplorerSwimming = false,
  isWalkiesMode = false,
  onExplorerSwimmingChange,
  explorerJumpTrigger = 0,
  explorerInteractTrigger = 0,
  onNearbyInteractTarget,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const parsedSceneCache = useRef<Record<string, THREE.Group>>({});
  const parsedTextureCache = useRef<Record<string, THREE.Texture>>({});
  const prevConfigSignatures = useRef<Record<string, string>>({});

  const propsRef = useRef({
    swimSpeed,
    cameraMode,
    onSelectOreo,
    onHarvestFish,
    onHarvestKelp,
    onEncounterWild,
    companionType,
    customModels,
    timeOfDay,
    isRaveParty,
    houses,
    onMineGem,
    battleState,
    controlScheme,
    mobileMoveVector,
    summonTrigger,
    feedHeartTrigger,
    isNintendogsMode,
    onExitNintendogsMode,
    onPetOreo,
    showNameplates,
    onPlayerBattleScreenPosChange,
    worldItems,
    onPlaceWorldItem,
    onRemoveWorldItem,
    isArchitectMode,
    architectItemType,
    architectGemType,
    architectRotationDeg,
    isArchitectRemoveMode,
    isArchitectSnapEnabled,
    roster,
    onSelectWorker,
    workerCareTrigger,
    onOpenHouseInterior,
    onWhaleSpeak,
    onCatchSlackingWorker,
    currents: currentsProp,
    viewportRenderMode,
    graphicsQuality,
    onViewportStats,
    showViewportStats,
    isShhhMode,
    isExploreWalkMode,
    isExplorerSprinting,
    isExplorerSwimming,
    isWalkiesMode,
    onExplorerSwimmingChange,
    explorerJumpTrigger,
    explorerInteractTrigger,
    onNearbyInteractTarget,
  });

  useEffect(() => {
    propsRef.current = {
      swimSpeed,
      cameraMode,
      onSelectOreo,
      onHarvestFish,
      onHarvestKelp,
      onEncounterWild,
      companionType,
      customModels,
      timeOfDay,
      isRaveParty,
      houses,
      onMineGem,
      battleState,
      controlScheme,
      mobileMoveVector,
      summonTrigger,
      feedHeartTrigger,
      isNintendogsMode,
      onExitNintendogsMode,
      onPetOreo,
      showNameplates,
      onPlayerBattleScreenPosChange,
      worldItems,
      onPlaceWorldItem,
      onRemoveWorldItem,
      isArchitectMode,
      architectItemType,
      architectGemType,
      architectRotationDeg,
      isArchitectRemoveMode,
      isArchitectSnapEnabled,
      roster,
      onSelectWorker,
      workerCareTrigger,
      onOpenHouseInterior,
      onWhaleSpeak,
      onCatchSlackingWorker,
      currents: currentsProp,
      viewportRenderMode,
      graphicsQuality,
      onViewportStats,
      showViewportStats,
      isShhhMode,
      isExploreWalkMode,
      isExplorerSprinting,
      isExplorerSwimming,
      isWalkiesMode,
      onExplorerSwimmingChange,
      explorerJumpTrigger,
      explorerInteractTrigger,
      onNearbyInteractTarget,
    };
  }, [
    swimSpeed,
    cameraMode,
    onSelectOreo,
    onHarvestFish,
    onHarvestKelp,
    onEncounterWild,
    companionType,
    customModels,
    timeOfDay,
    isRaveParty,
    houses,
    onMineGem,
    battleState,
    controlScheme,
    mobileMoveVector,
    summonTrigger,
    feedHeartTrigger,
    isNintendogsMode,
    onExitNintendogsMode,
    onPetOreo,
    showNameplates,
    onPlayerBattleScreenPosChange,
    worldItems,
    onPlaceWorldItem,
    onRemoveWorldItem,
    isArchitectMode,
    architectItemType,
    architectGemType,
    architectRotationDeg,
    isArchitectRemoveMode,
    isArchitectSnapEnabled,
    roster,
    onSelectWorker,
    workerCareTrigger,
    onOpenHouseInterior,
    onWhaleSpeak,
    onCatchSlackingWorker,
    currentsProp,
    viewportRenderMode,
    graphicsQuality,
    onViewportStats,
    showViewportStats,
    isShhhMode,
    isExploreWalkMode,
    isExplorerSprinting,
    isExplorerSwimming,
    isWalkiesMode,
    onExplorerSwimmingChange,
    explorerJumpTrigger,
    explorerInteractTrigger,
    onNearbyInteractTarget,
  ]);

  const sceneActionsRef = useRef<{
    spawnWildCreature: (forcedType?: 'shark' | 'dolphin' | 'hammerhead' | 'manta' | 'humpback' | 'beluga' | 'blueWhale' | 'narwhal' | 'turtle') => void;
    rebuildRigs: () => void;
    applyLiveTransforms: (changedTargets: ModelTarget[]) => void;
    syncHouses: () => void;
    syncWorldItems: () => void;
    syncFish: () => void;
    updateSandFloorMaterial: () => void;
  } | null>(null);

  const loadedModelSigs = useRef<Record<string, string>>({});
  const loadedSkinSigs = useRef<Record<string, string>>({});
  const prevAssetStructSigs = useRef<Record<string, string>>({});
  const prevTransformSigs = useRef<Record<string, string>>({});
  const parsedFishSlotTextures = useRef<Record<number, THREE.Texture>>({});
  const loadedFishSlotSigs = useRef<Record<number, string>>({});
  const parsedFishSlotScenes = useRef<Record<number, THREE.Group>>({});
  const loadedFishSlotModelSigs = useRef<Record<number, string>>({});
  const parsedFishTypeScenes = useRef<Record<string, THREE.Group>>({});
  const loadedFishTypeModelSigs = useRef<Record<string, string>>({});
  const parsedFishTypeTextures = useRef<Record<string, THREE.Texture>>({});
  const loadedFishTypeSkinSigs = useRef<Record<string, string>>({});
  const pendingModelRefreshRef = useRef<boolean>(false);

  // Parse and cache any newly updated custom models and skin textures
  useEffect(() => {
    let cancelled = false;

    const syncCustomModels = async () => {
      const targets = Object.keys(customModels) as ModelTarget[];
      let changed = false;
      let needsFullRebuild = false;
      const transformChangedTargets = new Set<ModelTarget>();

      for (const target of targets) {
        if (cancelled) return;
        const config = customModels[target];
        if (!config) continue;

        // 1. Process custom skin textures if provided (Buffer -> Base64 -> Project Asset URL)
        const skinSig = `${config.skinFileName || ''}|${config.skinAssetUrl || ''}|${config.skinBase64 ? config.skinBase64.length : 0}|${config.skinBuffer ? config.skinBuffer.byteLength : 0}`;
        if (loadedSkinSigs.current[target] !== skinSig) {
          try {
            let loadedTexture: THREE.Texture | null = null;
            if (config.skinBuffer && config.skinBuffer.byteLength > 0) {
              loadedTexture = await loadTextureFromBuffer(config.skinBuffer.slice(0));
            } else if (config.skinBase64) {
              loadedTexture = await loadTextureFromBase64(config.skinBase64);
            } else if (config.skinAssetUrl) {
              const loader = new THREE.TextureLoader();
              loadedTexture = await new Promise<THREE.Texture>((res, rej) => {
                loader.load(config.skinAssetUrl!, (t) => res(t), undefined, rej);
              });
              loadedTexture.colorSpace = THREE.SRGBColorSpace;
              loadedTexture.wrapS = THREE.RepeatWrapping;
              loadedTexture.wrapT = THREE.RepeatWrapping;
              loadedTexture.needsUpdate = true;
            }

            if (cancelled) return;

            if (loadedTexture) {
              parsedTextureCache.current[target] = loadedTexture;
              loadedSkinSigs.current[target] = skinSig;
              changed = true;
            } else {
              if (parsedTextureCache.current[target]) {
                delete parsedTextureCache.current[target];
                changed = true;
              }
              loadedSkinSigs.current[target] = skinSig;
            }
          } catch {
            // texture loading error fallback (do not poison signature on transient failure)
          }
        }

        // 2. Process custom 3D models
        const modelSig = `${config.sourceType}|${config.fileName || ''}|${config.url || ''}|${config.assetUrl || ''}|${config.base64Data ? config.base64Data.length : 0}|${config.fileBuffer ? config.fileBuffer.byteLength : 0}`;

        if (config.sourceType === 'default') {
          if (parsedSceneCache.current[target]) {
            delete parsedSceneCache.current[target];
            changed = true;
          }
          loadedModelSigs.current[target] = modelSig;
        } else {
          const isImageFile = !!(
            (config.fileName && /\.(png|jpe?g|webp|gif)$/i.test(config.fileName)) ||
            (config.assetUrl && /\.(png|jpe?g|webp|gif)$/i.test(config.assetUrl)) ||
            (config.url && /\.(png|jpe?g|webp)$/i.test(config.url))
          );
          const hasCachedAsset = isImageFile
            ? Boolean(parsedTextureCache.current[target])
            : Boolean(parsedSceneCache.current[target]);

          if (loadedModelSigs.current[target] !== modelSig || !hasCachedAsset) {
            try {
              let parsedScene: THREE.Group | null = null;
              let parsedImageTexture: THREE.Texture | null = null;

              if (config.sourceType === 'file') {
                let effectiveBuffer = config.fileBuffer;
                if ((!effectiveBuffer || effectiveBuffer.byteLength === 0) && config.base64Data) {
                  try {
                    effectiveBuffer = base64ToArrayBuffer(config.base64Data);
                  } catch {}
                }

                const isImage = !!(config.fileName && /\.(png|jpe?g|webp|gif)$/i.test(config.fileName));
                if (effectiveBuffer && effectiveBuffer.byteLength > 0) {
                  if (isImage) {
                    parsedImageTexture = await loadTextureFromBuffer(effectiveBuffer.slice(0));
                  } else {
                    try {
                      parsedScene = await parseGLTFBuffer(effectiveBuffer.slice(0));
                    } catch (bufErr) {
                      if (config.assetUrl) {
                        parsedScene = await loadGLTFUrl(config.assetUrl);
                      } else {
                        throw bufErr;
                      }
                    }
                  }
                } else if (config.assetUrl) {
                  if (/\.(png|jpe?g|webp|gif)$/i.test(config.assetUrl)) {
                    const loader = new THREE.TextureLoader();
                    parsedImageTexture = await new Promise<THREE.Texture>((res, rej) => {
                      loader.load(config.assetUrl!, (t) => res(t), undefined, rej);
                    });
                    parsedImageTexture.colorSpace = THREE.SRGBColorSpace;
                  } else {
                    parsedScene = await loadGLTFUrl(config.assetUrl);
                  }
                }
              } else if (config.sourceType === 'url' && config.url) {
                if (/\.(png|jpe?g|webp)$/i.test(config.url)) {
                  const loader = new THREE.TextureLoader();
                  parsedImageTexture = await new Promise<THREE.Texture>((res, rej) => {
                    loader.load(config.url!, (t) => res(t), undefined, rej);
                  });
                  parsedImageTexture.colorSpace = THREE.SRGBColorSpace;
                } else {
                  parsedScene = await loadGLTFUrl(config.url);
                }
              }

              if (cancelled) return;

              if (parsedImageTexture) {
                parsedTextureCache.current[target] = parsedImageTexture;
                loadedModelSigs.current[target] = modelSig;
                changed = true;
              } else if (parsedScene) {
                parsedSceneCache.current[target] = parsedScene;
                loadedModelSigs.current[target] = modelSig;
                changed = true;
              }
            } catch (err) {
              console.warn(`[OceanScene] Failed loading custom model for ${target}:`, err);
            }
          }
        }

        // 3. Process per-fish individual skin textures, individual 3D models & custom Fish Types
        let individualSig = '';
        let individualAssetSig = '';
        let individualTransformSig = '';
        if (target === 'fish') {
          const slots = config.individualSkins || {};
          for (let slotIdx = 0; slotIdx < SCHOOL_FISH_COUNT; slotIdx++) {
            const slot = slots[slotIdx];
            const slotSig = slot
              ? `${slot.skinFileName || ''}|${slot.skinAssetUrl || ''}|${slot.skinBase64 ? slot.skinBase64.length : 0}|${slot.skinBuffer ? slot.skinBuffer.byteLength : 0}`
              : '';
            if (slotSig) {
              individualSig += `s${slotIdx}:${slotSig};`;
              individualAssetSig += `s${slotIdx}:${slotSig};`;
            }

            if (loadedFishSlotSigs.current[slotIdx] !== slotSig || (slotSig && !parsedFishSlotTextures.current[slotIdx])) {
              if (!slot) {
                if (parsedFishSlotTextures.current[slotIdx]) {
                  delete parsedFishSlotTextures.current[slotIdx];
                  changed = true;
                }
                loadedFishSlotSigs.current[slotIdx] = '';
              } else {
                try {
                  let slotTex: THREE.Texture | null = null;
                  if (slot.skinBuffer && slot.skinBuffer.byteLength > 0) {
                    slotTex = await loadTextureFromBuffer(slot.skinBuffer.slice(0));
                  } else if (slot.skinBase64) {
                    slotTex = await loadTextureFromBase64(slot.skinBase64);
                  } else if (slot.skinAssetUrl) {
                    const loader = new THREE.TextureLoader();
                    slotTex = await new Promise<THREE.Texture>((res, rej) => {
                      loader.load(slot.skinAssetUrl!, (t) => res(t), undefined, rej);
                    });
                    slotTex.colorSpace = THREE.SRGBColorSpace;
                    slotTex.wrapS = THREE.RepeatWrapping;
                    slotTex.wrapT = THREE.RepeatWrapping;
                    slotTex.needsUpdate = true;
                  }

                  if (cancelled) return;

                  if (slotTex) {
                    parsedFishSlotTextures.current[slotIdx] = slotTex;
                    loadedFishSlotSigs.current[slotIdx] = slotSig;
                    changed = true;
                  }
                } catch {
                  // Ignore transient per-fish texture load error without poisoning signature
                }
              }
            }
          }

          // 3b. Process per-fish individual 3D models (Fish #1 .. Fish #16)
          const modelSlots = config.individualModels || {};
          for (let slotIdx = 0; slotIdx < SCHOOL_FISH_COUNT; slotIdx++) {
            const mSlot = modelSlots[slotIdx];
            const mSlotAssetSig = mSlot
              ? `${mSlot.sourceType}|${mSlot.fishTypeId || ''}|${mSlot.fileName || ''}|${mSlot.url || ''}|${mSlot.assetUrl || ''}|${mSlot.base64Data ? mSlot.base64Data.length : 0}|${mSlot.fileBuffer ? mSlot.fileBuffer.byteLength : 0}`
              : '';
            const mSlotTransformSig = mSlot
              ? `${mSlot.scale ?? 1}|${mSlot.offsetY ?? 0}|${mSlot.rotationY ?? 0}`
              : '';
            const mSlotSig = mSlot ? `${mSlotAssetSig}|${mSlotTransformSig}` : '';
            if (mSlotSig) {
              individualSig += `m${slotIdx}:${mSlotSig};`;
              individualAssetSig += `m${slotIdx}:${mSlotAssetSig};`;
              individualTransformSig += `m${slotIdx}:${mSlotTransformSig};`;
            }

            if (!mSlot || mSlot.sourceType === 'type' || mSlot.sourceType === 'default') {
              if (parsedFishSlotScenes.current[slotIdx]) {
                delete parsedFishSlotScenes.current[slotIdx];
                changed = true;
              }
              loadedFishSlotModelSigs.current[slotIdx] = mSlotSig;
            } else if (
              loadedFishSlotModelSigs.current[slotIdx] !== mSlotSig ||
              !parsedFishSlotScenes.current[slotIdx]
            ) {
              try {
                let slotScene: THREE.Group | null = null;
                if (mSlot.sourceType === 'file') {
                  let buf = mSlot.fileBuffer;
                  if ((!buf || buf.byteLength === 0) && mSlot.base64Data) {
                    try {
                      buf = base64ToArrayBuffer(mSlot.base64Data);
                    } catch {}
                  }
                  if (buf && buf.byteLength > 0) {
                    try {
                      slotScene = await parseGLTFBuffer(buf.slice(0));
                    } catch (err) {
                      if (mSlot.assetUrl) slotScene = await loadGLTFUrl(mSlot.assetUrl);
                      else throw err;
                    }
                  } else if (mSlot.assetUrl) {
                    slotScene = await loadGLTFUrl(mSlot.assetUrl);
                  }
                } else if (mSlot.sourceType === 'url' && mSlot.url) {
                  slotScene = await loadGLTFUrl(mSlot.url);
                }

                if (cancelled) return;

                if (slotScene) {
                  parsedFishSlotScenes.current[slotIdx] = slotScene;
                  loadedFishSlotModelSigs.current[slotIdx] = mSlotSig;
                  changed = true;
                }
              } catch (err) {
                console.warn(`[OceanScene] Failed loading individual fish model #${slotIdx + 1}:`, err);
              }
            }
          }

          // 3c. Process custom Fish Types library
          const fishTypes = config.fishTypes || [];
          const activeTypeIds = new Set(fishTypes.map((ft) => ft.id));
          for (const oldId of Object.keys(parsedFishTypeScenes.current)) {
            if (!activeTypeIds.has(oldId)) {
              delete parsedFishTypeScenes.current[oldId];
              delete loadedFishTypeModelSigs.current[oldId];
              changed = true;
            }
          }
          for (const oldId of Object.keys(parsedFishTypeTextures.current)) {
            if (!activeTypeIds.has(oldId)) {
              delete parsedFishTypeTextures.current[oldId];
              delete loadedFishTypeSkinSigs.current[oldId];
              changed = true;
            }
          }

          for (const ft of fishTypes) {
            if (cancelled) return;
            const ftSkinSig = `${ft.skinFileName || ''}|${ft.skinAssetUrl || ''}|${ft.skinBase64 ? ft.skinBase64.length : 0}|${ft.skinBuffer ? ft.skinBuffer.byteLength : 0}`;
            const ftModelSig = `${ft.sourceType}|${ft.fileName || ''}|${ft.url || ''}|${ft.assetUrl || ''}|${ft.base64Data ? ft.base64Data.length : 0}|${ft.fileBuffer ? ft.fileBuffer.byteLength : 0}`;
            individualSig += `ft:${ft.id}:${ftModelSig}:${ftSkinSig}:${ft.scale}:${ft.offsetY}:${ft.rotationY || 0};`;
            individualAssetSig += `ft:${ft.id}:${ftModelSig}:${ftSkinSig};`;
            individualTransformSig += `ft:${ft.id}:${ft.scale}:${ft.offsetY}:${ft.rotationY || 0};`;

            if (
              loadedFishTypeSkinSigs.current[ft.id] !== ftSkinSig ||
              (ftSkinSig !== '|||0|0' && !parsedFishTypeTextures.current[ft.id] && (ft.skinBuffer || ft.skinBase64 || ft.skinAssetUrl))
            ) {
              try {
                let ftTex: THREE.Texture | null = null;
                if (ft.skinBuffer && ft.skinBuffer.byteLength > 0) {
                  ftTex = await loadTextureFromBuffer(ft.skinBuffer.slice(0));
                } else if (ft.skinBase64) {
                  ftTex = await loadTextureFromBase64(ft.skinBase64);
                } else if (ft.skinAssetUrl) {
                  const loader = new THREE.TextureLoader();
                  ftTex = await new Promise<THREE.Texture>((res, rej) => {
                    loader.load(ft.skinAssetUrl!, (t) => res(t), undefined, rej);
                  });
                  ftTex.colorSpace = THREE.SRGBColorSpace;
                  ftTex.wrapS = THREE.RepeatWrapping;
                  ftTex.wrapT = THREE.RepeatWrapping;
                  ftTex.needsUpdate = true;
                }
                if (cancelled) return;
                if (ftTex) {
                  parsedFishTypeTextures.current[ft.id] = ftTex;
                  changed = true;
                } else if (parsedFishTypeTextures.current[ft.id]) {
                  delete parsedFishTypeTextures.current[ft.id];
                  changed = true;
                }
                loadedFishTypeSkinSigs.current[ft.id] = ftSkinSig;
              } catch {}
            }

            if (ft.sourceType === 'default') {
              if (parsedFishTypeScenes.current[ft.id]) {
                delete parsedFishTypeScenes.current[ft.id];
                changed = true;
              }
              loadedFishTypeModelSigs.current[ft.id] = ftModelSig;
            } else if (loadedFishTypeModelSigs.current[ft.id] !== ftModelSig || !parsedFishTypeScenes.current[ft.id]) {
              try {
                let ftScene: THREE.Group | null = null;
                if (ft.sourceType === 'file') {
                  let buf = ft.fileBuffer;
                  if ((!buf || buf.byteLength === 0) && ft.base64Data) {
                    try {
                      buf = base64ToArrayBuffer(ft.base64Data);
                    } catch {}
                  }
                  if (buf && buf.byteLength > 0) {
                    try {
                      ftScene = await parseGLTFBuffer(buf.slice(0));
                    } catch (err) {
                      if (ft.assetUrl) ftScene = await loadGLTFUrl(ft.assetUrl);
                      else throw err;
                    }
                  } else if (ft.assetUrl) {
                    ftScene = await loadGLTFUrl(ft.assetUrl);
                  }
                } else if (ft.sourceType === 'url' && ft.url) {
                  ftScene = await loadGLTFUrl(ft.url);
                }
                if (cancelled) return;
                if (ftScene) {
                  parsedFishTypeScenes.current[ft.id] = ftScene;
                  loadedFishTypeModelSigs.current[ft.id] = ftModelSig;
                  changed = true;
                }
              } catch (err) {
                console.warn(`[OceanScene] Failed loading fish type "${ft.name}":`, err);
              }
            }
          }
        }

        if (cancelled) return;

        // Distinguish structural model/skin updates from fast transform-only slider drags
        const curAssetSig = `${config.sourceType}-${config.skinFileName || ''}-${config.fileName || ''}-${config.url || ''}-${config.assetUrl || ''}-${individualAssetSig}`;
        const curTransformSig = `${config.scale}-${config.offsetY}-${config.rotationY || 0}-${individualTransformSig}`;

        if (prevAssetStructSigs.current[target] !== undefined && prevAssetStructSigs.current[target] !== curAssetSig) {
          needsFullRebuild = true;
        }
        if (
          prevTransformSigs.current[target] !== undefined &&
          prevTransformSigs.current[target] !== curTransformSig
        ) {
          transformChangedTargets.add(target);
        } else if (
          prevTransformSigs.current[target] === undefined &&
          (config.scale !== 1 || config.offsetY !== 0 || (config.rotationY || 0) !== 0 || individualTransformSig)
        ) {
          transformChangedTargets.add(target);
        }

        const prevSig = prevConfigSignatures.current[target];
        const curSig = `${config.sourceType}-${config.scale}-${config.offsetY}-${config.rotationY || 0}-${config.skinFileName || ''}-${config.fileName || ''}-${config.url || ''}-${config.assetUrl || ''}-${individualSig}-${config.lastUpdated || 0}`;
        if (prevSig !== curSig && prevAssetStructSigs.current[target] !== curAssetSig) {
          needsFullRebuild = true;
        }

        prevAssetStructSigs.current[target] = curAssetSig;
        prevTransformSigs.current[target] = curTransformSig;
        prevConfigSignatures.current[target] = curSig;
      }

      if (changed) {
        needsFullRebuild = true;
      }

      if ((needsFullRebuild || transformChangedTargets.size > 0) && !cancelled) {
        propsRef.current.customModels = customModels;
        if (sceneActionsRef.current) {
          pendingModelRefreshRef.current = false;
          if (needsFullRebuild) {
            sceneActionsRef.current.rebuildRigs();
            sceneActionsRef.current.syncHouses();
            sceneActionsRef.current.syncWorldItems();
            sceneActionsRef.current.syncFish();
            sceneActionsRef.current.updateSandFloorMaterial();
          } else {
            sceneActionsRef.current.applyLiveTransforms(Array.from(transformChangedTargets));
          }
        } else {
          pendingModelRefreshRef.current = true;
        }
      }
    };

    syncCustomModels();

    return () => {
      cancelled = true;
    };
  }, [customModels]);

  // Sync houses when list updates
  useEffect(() => {
    if (sceneActionsRef.current) {
      sceneActionsRef.current.syncHouses();
    }
  }, [houses]);

  // Sync world items when list updates
  useEffect(() => {
    if (sceneActionsRef.current) {
      sceneActionsRef.current.syncWorldItems();
    }
  }, [worldItems]);

  // Trigger manual spawn when wildEncounterTrigger changes
  useEffect(() => {
    if (wildEncounterTrigger > 0 && sceneActionsRef.current) {
      sceneActionsRef.current.spawnWildCreature();
    }
  }, [wildEncounterTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 1. Scene & Crystal-Clear Unreal Engine Filmic Renderer Setup (No Fog)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x041428);
    scene.fog = null;

    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(
      55,
      initW / initH,
      0.1,
      1000
    );
    camera.position.set(0, 5, 22);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(initW, initH);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    container.appendChild(renderer.domElement);

    // Procedural Studio Environment for PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Unreal Engine 5 Post-Processing Pipeline (GPU Only; bypassed on software WebGL)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let cinematicPass: ShaderPass | null = null;

    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      const renderPass = new RenderPass(scene, camera);
      composer.addPass(renderPass);

      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(initW, initH),
        0.18,
        0.4,
        0.92
      );
      composer.addPass(bloomPass);

      const UECinematicShader = {
        uniforms: {
          tDiffuse: { value: null },
          uVignette: { value: 0.14 },
          uContrast: { value: 1.04 },
          uSaturation: { value: 1.08 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform float uVignette;
          uniform float uContrast;
          uniform float uSaturation;
          varying vec2 vUv;
          void main() {
            vec4 tex = texture2D(tDiffuse, vUv);
            vec3 col = tex.rgb;
            // Subtle filmic contrast & vibrancy calibration
            col = (col - 0.5) * uContrast + 0.5;
            float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
            col = mix(vec3(luma), col, uSaturation);
            // Smooth optical lens vignette
            vec2 centered = vUv - 0.5;
            float dist = dot(centered, centered);
            float vig = smoothstep(0.55, 0.12, dist);
            col *= mix(1.0 - uVignette, 1.0, vig);
            gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
          }
        `,
      };
      cinematicPass = new ShaderPass(UECinematicShader);
      composer.addPass(cinematicPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);
    }

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 55;
    controls.minDistance = 3;
    controls.maxPolarAngle = Math.PI / 2 + 0.15;
    controls.target.set(0, 0, 0);

    // 2. Unreal 3-Point + Rim Underwater Lighting Rig
    const ambientLight = new THREE.AmbientLight(0x1b3a5e, 1.55);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x56ccf2, 0x052e2b, 1.5);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xe0f2fe, 3.0);
    sunLight.position.set(16, 42, 18);
    sunLight.castShadow = !isSoftwareGl;
    if (sunLight.shadow) {
      sunLight.shadow.mapSize.width = 1024;
      sunLight.shadow.mapSize.height = 1024;
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 110;
      sunLight.shadow.camera.left = -42;
      sunLight.shadow.camera.right = 42;
      sunLight.shadow.camera.top = 42;
      sunLight.shadow.camera.bottom = -42;
      sunLight.shadow.bias = -0.0004;
      sunLight.shadow.normalBias = 0.03;
    }
    scene.add(sunLight);

    // Rim backlight sculpts silhouette edges of whales, coral & wrecks
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rimLight.position.set(-22, 14, -28);
    scene.add(rimLight);

    // Dedicated camera headlight, studio spotlight & fill light
    const cameraHeadlight = new THREE.PointLight(0xffffff, 2.8, 35);
    cameraHeadlight.position.set(0, 0.4, -0.6);
    camera.add(cameraHeadlight);

    const cameraSpotLight = new THREE.SpotLight(0xf0fdf4, 3.0, 30, Math.PI / 2.8, 0.4, 1.2);
    cameraSpotLight.position.set(0, 0.8, -0.2);
    cameraSpotLight.target.position.set(0, 0, -4.5);
    camera.add(cameraSpotLight);
    camera.add(cameraSpotLight.target);

    const cameraFillLight = new THREE.PointLight(0xffffff, 1.6, 25);
    cameraFillLight.position.set(0, -0.6, -0.6);
    camera.add(cameraFillLight);
    scene.add(camera);

    // Atmospheric Abyssal Sky Dome (UE5 gradient atmosphere)
    const skyUniforms = {
      uTopColor: { value: new THREE.Color(0x0c4a6e) },
      uHorizonColor: { value: new THREE.Color(0x041b33) },
      uBottomColor: { value: new THREE.Color(0x020916) },
    };
    const skyDomeGeo = new THREE.SphereGeometry(220, 32, 20);
    const skyDomeMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, -1.0, 1.0);
          vec3 col = h >= 0.0
            ? mix(uHorizonColor, uTopColor, pow(h, 0.65))
            : mix(uHorizonColor, uBottomColor, pow(-h, 0.75));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDomeMesh = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    scene.add(skyDomeMesh);

    // Volumetric Sunbeam God-Ray Shafts (Stationary serene underwater rays)
    const godRayCanvas = document.createElement('canvas');
    godRayCanvas.width = 64;
    godRayCanvas.height = 256;
    const grCtx = godRayCanvas.getContext('2d')!;
    const grGrad = grCtx.createLinearGradient(0, 0, 0, 256);
    grGrad.addColorStop(0.0, 'rgba(224, 247, 255, 0.0)');
    grGrad.addColorStop(0.22, 'rgba(186, 230, 253, 0.55)');
    grGrad.addColorStop(0.75, 'rgba(56, 189, 248, 0.16)');
    grGrad.addColorStop(1.0, 'rgba(14, 165, 233, 0.0)');
    grCtx.fillStyle = grGrad;
    grCtx.fillRect(0, 0, 64, 256);
    const godRayTex = new THREE.CanvasTexture(godRayCanvas);
    godRayTex.colorSpace = THREE.SRGBColorSpace;

    const godRayMat = new THREE.MeshBasicMaterial({
      map: godRayTex,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.09,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const godRayGeo = new THREE.CylinderGeometry(1.8, 6.2, 22, 16, 1, true);
    const godRayShaftPositions: [number, number, number, number][] = [
      [-14, 3.5, -10, 0.12],
      [2, 4.0, -4, -0.08],
      [15, 3.5, -12, 0.1],
      [-9, 3.5, 13, -0.11],
      [12, 3.5, 11, 0.09],
    ];
    const godRaysGroup = new THREE.Group();
    godRayShaftPositions.forEach(([gx, gy, gz, tilt]) => {
      const shaft = new THREE.Mesh(godRayGeo, godRayMat);
      shaft.position.set(gx, gy, gz);
      shaft.rotation.z = tilt;
      shaft.rotation.x = tilt * 0.5;
      godRaysGroup.add(shaft);
    });
    scene.add(godRaysGroup);

    // Rave party strobe light
    const strobeLight = new THREE.PointLight(0xff00ff, 0, 45);
    strobeLight.position.set(0, 6, 0);
    scene.add(strobeLight);

    // 3. Sandy Seabed & Coral Cove Environment with PBR Caustics Shader
    const getSeabedHeight = (x: number, z: number) =>
      -6.0 + Math.sin(x * 0.12) * Math.cos(z * 0.12) * 0.75 + Math.sin(x * 0.05) * 0.35;

    const floorGeo = new THREE.PlaneGeometry(140, 140, 48, 48);
    const pos = floorGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const wave = Math.sin(vx * 0.12) * Math.cos(vy * 0.12) * 0.75 + Math.sin(vx * 0.05) * 0.35;
      pos.setZ(i, wave);
    }
    floorGeo.computeVertexNormals();

    const sandLoader = new THREE.TextureLoader();
    const sandTexture = sandLoader.load(sandFloorTextureUrl);
    sandTexture.wrapS = THREE.RepeatWrapping;
    sandTexture.wrapT = THREE.RepeatWrapping;
    sandTexture.repeat.set(10, 10);
    sandTexture.colorSpace = THREE.SRGBColorSpace;
    sandTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const causticUniforms = {
      uCausticPhase: { value: 0.0 },
      uCausticStrength: { value: 0.22 },
      uCausticColor: { value: new THREE.Color(0x7dd3fc) },
    };

    const floorMat = new THREE.MeshStandardMaterial({
      map: sandTexture,
      bumpMap: sandTexture,
      bumpScale: 0.24,
      roughness: 0.78,
      metalness: 0.06,
      color: 0xffffff,
    });
    floorMat.onBeforeCompile = (shader) => {
      shader.uniforms.uCausticPhase = causticUniforms.uCausticPhase;
      shader.uniforms.uCausticStrength = causticUniforms.uCausticStrength;
      shader.uniforms.uCausticColor = causticUniforms.uCausticColor;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vWorldSandPos;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
           vWorldSandPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uCausticPhase;
           uniform float uCausticStrength;
           uniform vec3 uCausticColor;
           varying vec3 vWorldSandPos;`
        )
        .replace(
          '#include <dithering_fragment>',
          `vec2 cUv = vWorldSandPos.xz * 0.22;
           float c1 = sin(cUv.x * 2.4 + uCausticPhase + sin(cUv.y * 1.9));
           float c2 = cos(cUv.y * 2.7 - uCausticPhase * 0.7 + cos(cUv.x * 2.1));
           float caustic = pow(clamp(0.5 + 0.5 * (c1 * c2), 0.0, 1.0), 4.0);
           float distFade = exp(-length(vWorldSandPos.xz) * 0.015);
           gl_FragColor.rgb += uCausticColor * caustic * uCausticStrength * distFade;
           #include <dithering_fragment>`
        );
    };

    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -6.0;
    floorMesh.receiveShadow = !isSoftwareGl;
    floorMesh.userData = { isFloor: true };
    scene.add(floorMesh);

    const updateSandFloorMaterial = () => {
      const sandConfig = propsRef.current.customModels?.['sandFloor'];
      const customSandTexture = parsedTextureCache.current['sandFloor'];

      if (customSandTexture) {
        floorMat.map = customSandTexture;
        floorMat.bumpMap = customSandTexture;
        customSandTexture.wrapS = THREE.RepeatWrapping;
        customSandTexture.wrapT = THREE.RepeatWrapping;
        const rep = sandConfig?.scale || 10;
        customSandTexture.repeat.set(rep, rep);
        customSandTexture.colorSpace = THREE.SRGBColorSpace;
        floorMat.color.setHex(0xffffff);
        floorMat.needsUpdate = true;
      } else {
        floorMat.map = sandTexture;
        floorMat.bumpMap = sandTexture;
        const rep = sandConfig?.scale || 10;
        sandTexture.repeat.set(rep, rep);
        const presetIdx = sandConfig?.rotationY || 0;
        if (presetIdx === 1) floorMat.color.setHex(0x334155);
        else if (presetIdx === 2) floorMat.color.setHex(0x38bdf8);
        else if (presetIdx === 3) floorMat.color.setHex(0xf472b6);
        else floorMat.color.setHex(0xffffff);
        floorMat.needsUpdate = true;
      }
    };
    updateSandFloorMaterial();

    // Seabed Snap Grid Helper (shown in World Architect mode)
    const seabedGrid = new THREE.GridHelper(130, 32, 0x38bdf8, 0x0284c7);
    seabedGrid.position.y = -5.92;
    seabedGrid.visible = false;
    scene.add(seabedGrid);

    // Holographic Ghost Placement Preview Group
    const ghostGroup = new THREE.Group();
    const ghostRing = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 1.45, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ghostRing.rotation.x = -Math.PI / 2;
    ghostRing.position.y = 0.05;
    ghostGroup.add(ghostRing);

    const ghostBox = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 2.0, 2.4),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.35,
        wireframe: true,
      })
    );
    ghostBox.position.y = 1.0;
    ghostGroup.add(ghostBox);
    ghostGroup.visible = false;
    scene.add(ghostGroup);

    // Water Surface Ceiling
    const surfaceGeo = new THREE.PlaneGeometry(130, 130);
    const surfaceMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35,
      roughness: 0.1,
      metalness: 0.8,
      side: THREE.DoubleSide,
    });
    const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
    surfaceMesh.rotation.x = Math.PI / 2;
    surfaceMesh.position.y = 12.0;
    scene.add(surfaceMesh);

    // Floating Preset Shapes (for mid-depth snapping from UI tabs)
    const floatingShapesGroup = new THREE.Group();
    scene.add(floatingShapesGroup);

    interface FloatingShapeDef {
      id: string;
      name: string;
      x: number;
      y: number;
      z: number;
      radius: number;
      color: number;
      emissive: number;
      snapElevation: number;
    }

    const FLOATING_PRESET_SHAPES: FloatingShapeDef[] = [
      {
        id: 'floating-coral-atoll',
        name: 'Azure Coral Platform',
        x: -14,
        y: 1.2,
        z: -6,
        radius: 3.5,
        color: 0x0284c7,
        emissive: 0x0369a1,
        snapElevation: 1.5,
      },
      {
        id: 'floating-crystal-shelf',
        name: 'Luminescent Crystal Shelf',
        x: 14,
        y: 2.2,
        z: -10,
        radius: 3.8,
        color: 0x8b5cf6,
        emissive: 0x6d28d9,
        snapElevation: 2.5,
      },
      {
        id: 'floating-shipwreck-lookout',
        name: 'Sunken Galleon Lookout Platform',
        x: -6,
        y: 2.8,
        z: 14,
        radius: 4.0,
        color: 0xd97706,
        emissive: 0xb45309,
        snapElevation: 3.1,
      },
    ];

    const floatingShapeMeshes: THREE.Mesh[] = [];

    FLOATING_PRESET_SHAPES.forEach((shape) => {
      const platformGroup = new THREE.Group();
      platformGroup.position.set(shape.x, shape.y, shape.z);

      // Glowing disc platform
      const discGeo = new THREE.CylinderGeometry(shape.radius, shape.radius * 0.9, 0.4, 24);
      const discMat = new THREE.MeshStandardMaterial({
        color: shape.color,
        emissive: shape.emissive,
        emissiveIntensity: 0.5,
        roughness: 0.3,
        metalness: 0.2,
        transparent: true,
        opacity: 0.85,
      });
      const discMesh = new THREE.Mesh(discGeo, discMat);
      discMesh.userData = {
        isFloatingShape: true,
        shapeId: shape.id,
        shapeName: shape.name,
        snapElevation: shape.snapElevation,
      };
      platformGroup.add(discMesh);
      floatingShapeMeshes.push(discMesh);

      // Glowing border ring
      const ringGeo = new THREE.RingGeometry(shape.radius - 0.2, shape.radius + 0.15, 32);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.21;
      platformGroup.add(ringMesh);

      // Hanging anchor tether chain down to seabed
      const chainGeo = new THREE.CylinderGeometry(0.06, 0.06, shape.y + 5.8, 8);
      const chainMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.4 });
      const chainMesh = new THREE.Mesh(chainGeo, chainMat);
      chainMesh.position.y = -(shape.y + 5.8) / 2;
      platformGroup.add(chainMesh);

      floatingShapesGroup.add(platformGroup);
    });

    // 4. Unified Seabed World Items Group (Houses, Kelp, Coral, Memorial, Shipwreck, Gems)
    const worldObjectsGroup = new THREE.Group();
    scene.add(worldObjectsGroup);

    const kelpClusters: {
      group: THREE.Group;
      stalks: { mesh: THREE.Mesh; initialRotation: number }[];
    }[] = [];

    const sharedProxyBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    sharedProxyBoxGeo.computeBoundingBox();
    const sharedProxyBoxMat = new THREE.MeshBasicMaterial({ visible: false });
    const _proxyCenter = new THREE.Vector3();
    const _proxySize = new THREE.Vector3();
    const _proxyBox = new THREE.Box3();
    const _proxyQuat = new THREE.Quaternion();

    const countGeometryTriangles = (geo: THREE.BufferGeometry | undefined): number => {
      if (!geo) return 0;
      if (geo.index) return Math.floor(geo.index.count / 3);
      const posAttr = geo.attributes.position;
      return posAttr ? Math.floor(posAttr.count / 3) : 0;
    };

    interface StaticSolidCollider {
      root: THREE.Object3D;
      meshes: THREE.Mesh[];
      box: THREE.Box3;
      minY: number;
      maxY: number;
      kind: string;
    }
    const staticColliders: StaticSolidCollider[] = [];

    const rebuildStaticColliders = () => {
      staticColliders.length = 0;

      // 1. Floating platforms (solid walkable decks)
      floatingShapesGroup.updateMatrixWorld(true);
      for (const discMesh of floatingShapeMeshes) {
        const box = new THREE.Box3().setFromObject(discMesh);
        if (!box.isEmpty()) {
          staticColliders.push({
            root: discMesh,
            meshes: [discMesh],
            box,
            minY: box.min.y,
            maxY: box.max.y,
            kind: 'platform',
          });
        }
      }

      // 2. Placed World Items (Houses, Shipwrecks, Coral, Memorials, Gems, and custom GLB models)
      worldObjectsGroup.updateMatrixWorld(true);
      for (const obj of worldObjectsGroup.children) {
        if (obj.userData.isFish) continue;
        // Skip procedural swaying kelp fronds so they remain soft foliage; collide with custom kelp GLBs if provided
        if (obj.userData.isKelp) {
          const kelpCfg = propsRef.current.customModels?.['kelp'];
          if (!kelpCfg || kelpCfg.sourceType === 'default') continue;
        }

        const rawMeshes: THREE.Mesh[] = [];
        const box = new THREE.Box3();
        let totalTris = 0;
        obj.traverse((child) => {
          if ((child as THREE.Mesh).isMesh && child.visible) {
            const m = child as THREE.Mesh;
            rawMeshes.push(m);
            box.expandByObject(m);
            totalTris += countGeometryTriangles(m.geometry);
          }
        });
        if (rawMeshes.length > 0 && !box.isEmpty()) {
          // Use fast 12-triangle box part-proxies for heavy custom GLBs (>500 tris) to avoid per-frame raycast lag
          let raycastMeshes: THREE.Mesh[] = rawMeshes;
          if (totalTris > 500) {
            const proxies: THREE.Mesh[] = [];
            for (const m of rawMeshes) {
              _proxyBox.setFromObject(m);
              if (_proxyBox.isEmpty()) continue;
              _proxyBox.getCenter(_proxyCenter);
              _proxyBox.getSize(_proxySize);
              const pm = new THREE.Mesh(sharedProxyBoxGeo, sharedProxyBoxMat);
              pm.position.copy(_proxyCenter);
              pm.scale.set(
                Math.max(0.1, _proxySize.x),
                Math.max(0.1, _proxySize.y),
                Math.max(0.1, _proxySize.z)
              );
              pm.updateMatrix();
              pm.matrixWorld.copy(pm.matrix);
              proxies.push(pm);
            }
            if (proxies.length > 0) raycastMeshes = proxies;
          }

          staticColliders.push({
            root: obj,
            meshes: raycastMeshes,
            box,
            minY: box.min.y,
            maxY: box.max.y,
            kind: obj.userData.worldItemData?.type || 'worldItem',
          });
        }
      }
    };

    const syncWorldItems = () => {
      while (worldObjectsGroup.children.length > 0) {
        worldObjectsGroup.remove(worldObjectsGroup.children[0]);
      }
      kelpClusters.length = 0;

      const items = propsRef.current.worldItems || [];
      let placedFishIdx = 0;
      const fishSlotTexPool = Object.values(parsedFishSlotTextures.current);
      items.forEach((item) => {
        const customConfig = propsRef.current.customModels?.[item.type];
        const cachedScene = parsedSceneCache.current[item.type];
        const cachedTexture = parsedTextureCache.current[item.type];

        let mesh: THREE.Group;

        if (item.type === 'fish') {
          const customFishConfig = propsRef.current.customModels?.['fish'];
          const fishTypesList = customFishConfig?.fishTypes || [];
          const cachedFishScene = parsedSceneCache.current['fish'];
          const baseFishTex = parsedTextureCache.current['fish'];
          const slotModel = customFishConfig?.individualModels?.[placedFishIdx % SCHOOL_FISH_COUNT];
          const globalFishScale = customFishConfig?.scale ?? 1.0;
          const globalFishOffsetY = customFishConfig?.offsetY ?? 0;
          const globalFishRotY = customFishConfig?.rotationY ?? 0;

          let chosenScene: THREE.Group | undefined;
          let chosenTransform: { scale?: number; offsetY?: number; rotationY?: number } = {
            scale: (slotModel?.scale ?? 1.0) * globalFishScale,
            offsetY: (slotModel?.offsetY ?? 0) + globalFishOffsetY,
            rotationY: (slotModel?.rotationY ?? 0) + globalFishRotY,
          };
          let chosenTex = fishSlotTexPool.length > 0 ? fishSlotTexPool[placedFishIdx % fishSlotTexPool.length] : baseFishTex;

          if (slotModel && slotModel.sourceType !== 'type' && slotModel.sourceType !== 'default' && parsedFishSlotScenes.current[slotModel.slotIndex]) {
            chosenScene = parsedFishSlotScenes.current[slotModel.slotIndex];
            chosenTransform = {
              scale: (slotModel.scale ?? 1.0) * globalFishScale,
              offsetY: (slotModel.offsetY ?? 0) + globalFishOffsetY,
              rotationY: (slotModel.rotationY ?? 0) + globalFishRotY,
            };
          } else if (fishTypesList.length > 0) {
            const ft =
              (slotModel?.sourceType === 'type' && slotModel.fishTypeId
                ? fishTypesList.find((x) => x.id === slotModel.fishTypeId)
                : undefined) || fishTypesList[placedFishIdx % fishTypesList.length];
            if (ft) {
              chosenScene = ft.sourceType !== 'default' ? parsedFishTypeScenes.current[ft.id] : undefined;
              chosenTransform = {
                scale: (slotModel?.scale ?? 1.0) * (ft.scale ?? 1.0) * globalFishScale,
                offsetY: (slotModel?.offsetY ?? 0) + (ft.offsetY ?? 0) + globalFishOffsetY,
                rotationY: (slotModel?.rotationY ?? 0) + (ft.rotationY ?? 0) + globalFishRotY,
              };
              chosenTex = parsedFishSlotTextures.current[placedFishIdx % SCHOOL_FISH_COUNT] || parsedFishTypeTextures.current[ft.id] || baseFishTex;
            }
          } else if (customFishConfig && customFishConfig.sourceType !== 'default' && cachedFishScene) {
            chosenScene = cachedFishScene;
          }

          placedFishIdx++;
          if (chosenScene) {
            mesh = createCustomFishMesh(chosenScene, chosenTransform, chosenTex);
          } else {
            mesh = createFishMesh(chosenTex);
            const effScale = Math.max(0.05, Math.min(12.0, chosenTransform.scale ?? 1.0));
            if (Math.abs(effScale - 1.0) > 0.001) {
              mesh.scale.setScalar(effScale);
            }
          }
        } else if (customConfig && customConfig.sourceType !== 'default' && cachedScene) {
          mesh = createCustomWorldMesh(
            cachedScene,
            item.type,
            customConfig,
            item.name,
            item.type === 'house' ? 'Whale Residence' : '',
            cachedTexture
          );
        } else {
          // Procedural fallback with custom skin texture if uploaded
          if (item.type === 'house') {
            mesh = createShellHouseMesh(item.name, cachedTexture);
          } else if (item.type === 'kelp') {
            const cluster = createKelpCluster(0, 0, 8);
            mesh = cluster.group;
            kelpClusters.push({
              group: mesh,
              stalks: cluster.stalks,
            });
          } else if (item.type === 'coral') {
            mesh = createCoralReefMesh(item.name, cachedTexture);
          } else if (item.type === 'memorial') {
            mesh = createMemorialShrine();
          } else if (item.type === 'shipwreck') {
            mesh = createShipwreckMesh(item.name, cachedTexture);
          } else if (item.type === 'gem') {
            mesh = createGemNode(item.subType || 'topaz');
          } else {
            mesh = createShellHouseMesh(item.name, cachedTexture);
          }
        }

        const floorAtItem = getSeabedHeight(item.worldX, item.worldZ);
        const elevationY = item.worldY !== undefined ? Math.max(item.worldY, floorAtItem) : floorAtItem;
        mesh.position.set(item.worldX, elevationY, item.worldZ);
        if (item.rotationY) {
          mesh.rotation.y = (item.rotationY * Math.PI) / 180;
        }
        mesh.userData = {
          isWorldItem: true,
          worldItemData: item,
          isHouse: item.type === 'house',
          isKelp: item.type === 'kelp',
          isCoral: item.type === 'coral',
          isMemorial: item.type === 'memorial',
          isShipwreck: item.type === 'shipwreck',
          isGem: item.type === 'gem',
          isFish: item.type === 'fish',
          gemType: item.subType,
        };
        worldObjectsGroup.add(mesh);
      });
      rebuildStaticColliders();
    };
    syncWorldItems();

    const syncHouses = () => {
      syncWorldItems();
    };

    // 8. Schooling Fish
    interface SchoolFish {
      mesh: THREE.Group;
      angle: number;
      speed: number;
      radius: number;
      y: number;
      centerZ: number;
    }
    const fishList: SchoolFish[] = [];
    const fishCount = SCHOOL_FISH_COUNT;
    const schoolingFishGroup = new THREE.Group();
    scene.add(schoolingFishGroup);

    const syncFish = () => {
      while (schoolingFishGroup.children.length > 0) {
        schoolingFishGroup.remove(schoolingFishGroup.children[0]);
      }
      fishList.length = 0;

      const fishConfig = propsRef.current.customModels?.['fish'];
      const cachedFishScene = parsedSceneCache.current['fish'];
      const baseFishTexture = parsedTextureCache.current['fish'];
      const fishTypesList = fishConfig?.fishTypes || [];
      const hasBaseCustom = !!(fishConfig && fishConfig.sourceType !== 'default' && cachedFishScene);

      // Build rotation pool across base model (if custom) + all added custom Fish Types
      type PoolEntry =
        | { kind: 'base' }
        | { kind: 'type'; id: string; transform: { scale?: number; offsetY?: number; rotationY?: number }; hasScene: boolean };
      const fishPool: PoolEntry[] = [];
      if (hasBaseCustom && fishTypesList.length > 0) {
        fishPool.push({ kind: 'base' });
      }
      for (const ft of fishTypesList) {
        fishPool.push({
          kind: 'type',
          id: ft.id,
          transform: ft,
          hasScene: ft.sourceType !== 'default' && Boolean(parsedFishTypeScenes.current[ft.id]),
        });
      }

      const activeFishCount = Math.min(32, Math.max(fishCount, fishTypesList.length * 2));
      const globalFishScale = fishConfig?.scale ?? 1.0;
      const globalFishOffsetY = fishConfig?.offsetY ?? 0;
      const globalFishRotY = fishConfig?.rotationY ?? 0;

      for (let i = 0; i < activeFishCount; i++) {
        const slotModel = fishConfig?.individualModels?.[i];
        const slotTex = parsedFishSlotTextures.current[i];
        const slotScaleMult = slotModel?.scale ?? 1.0;
        const slotOffsetAdd = slotModel?.offsetY ?? 0;
        const slotRotAdd = slotModel?.rotationY ?? 0;

        let fishMesh: THREE.Group;
        let effectiveOffsetY = globalFishOffsetY + slotOffsetAdd;

        if (slotModel && slotModel.sourceType !== 'type' && slotModel.sourceType !== 'default' && parsedFishSlotScenes.current[i]) {
          // 1. Direct per-fish 3D model override
          fishMesh = createCustomFishMesh(
            parsedFishSlotScenes.current[i],
            {
              scale: slotScaleMult * globalFishScale,
              offsetY: effectiveOffsetY,
              rotationY: slotRotAdd + globalFishRotY,
            },
            slotTex || baseFishTexture
          );
        } else if (slotModel?.sourceType === 'type' && slotModel.fishTypeId) {
          // 2. Slot explicitly assigned to a specific Fish Type
          const assignedType = fishTypesList.find((ft) => ft.id === slotModel.fishTypeId);
          const typeScene = assignedType ? parsedFishTypeScenes.current[assignedType.id] : undefined;
          const typeTex = assignedType ? parsedFishTypeTextures.current[assignedType.id] : undefined;
          const finalTex = slotTex || typeTex || baseFishTexture;
          const combinedScale = slotScaleMult * (assignedType?.scale ?? 1.0) * globalFishScale;
          effectiveOffsetY = (assignedType?.offsetY ?? 0) + slotOffsetAdd + globalFishOffsetY;
          const combinedRotY = (assignedType?.rotationY ?? 0) + slotRotAdd + globalFishRotY;

          if (assignedType && assignedType.sourceType !== 'default' && typeScene) {
            fishMesh = createCustomFishMesh(
              typeScene,
              { scale: combinedScale, offsetY: effectiveOffsetY, rotationY: combinedRotY },
              finalTex
            );
          } else {
            fishMesh = createFishMesh(finalTex);
            fishMesh.scale.setScalar(Math.max(0.05, Math.min(12.0, combinedScale)));
          }
        } else if (fishPool.length > 0) {
          // 3. Cycle through added Fish Types (+ base custom model if present)
          const picked = fishPool[i % fishPool.length];
          if (picked.kind === 'base' && cachedFishScene && fishConfig) {
            fishMesh = createCustomFishMesh(
              cachedFishScene,
              {
                scale: slotScaleMult * globalFishScale,
                offsetY: effectiveOffsetY,
                rotationY: slotRotAdd + globalFishRotY,
              },
              slotTex || baseFishTexture
            );
          } else if (picked.kind === 'type') {
            const typeScene = parsedFishTypeScenes.current[picked.id];
            const typeTex = parsedFishTypeTextures.current[picked.id];
            const finalTex = slotTex || typeTex || baseFishTexture;
            const combinedScale = slotScaleMult * (picked.transform.scale ?? 1.0) * globalFishScale;
            effectiveOffsetY = (picked.transform.offsetY ?? 0) + slotOffsetAdd + globalFishOffsetY;
            const combinedRotY = (picked.transform.rotationY ?? 0) + slotRotAdd + globalFishRotY;

            if (picked.hasScene && typeScene) {
              fishMesh = createCustomFishMesh(
                typeScene,
                { scale: combinedScale, offsetY: effectiveOffsetY, rotationY: combinedRotY },
                finalTex
              );
            } else {
              fishMesh = createFishMesh(finalTex);
              fishMesh.scale.setScalar(Math.max(0.05, Math.min(12.0, combinedScale)));
            }
          } else {
            fishMesh = createFishMesh(slotTex || baseFishTexture);
            fishMesh.scale.setScalar(Math.max(0.05, Math.min(12.0, slotScaleMult * globalFishScale)));
          }
        } else if (hasBaseCustom && cachedFishScene && fishConfig) {
          // 4. Shared base custom fish model
          fishMesh = createCustomFishMesh(
            cachedFishScene,
            {
              scale: slotScaleMult * globalFishScale,
              offsetY: effectiveOffsetY,
              rotationY: slotRotAdd + globalFishRotY,
            },
            slotTex || baseFishTexture
          );
        } else {
          // 5. Procedural fish with per-fish or base skin texture
          fishMesh = createFishMesh(slotTex || baseFishTexture);
          fishMesh.scale.setScalar(Math.max(0.05, Math.min(12.0, slotScaleMult * globalFishScale)));
        }

        fishMesh.visible = true;
        fishMesh.userData = { isFish: true };
        fishMesh.traverse((child) => {
          child.userData = { isFish: true };
        });

        const angle = (i / activeFishCount) * Math.PI * 2;
        const radius = 5.5 + (i % 4) * 1.8;
        const y = -0.8 + (i % 5) * 1.15 + effectiveOffsetY;
        const centerZ = 4.5;

        fishMesh.position.set(Math.cos(angle) * radius, y, centerZ + Math.sin(angle) * radius);
        schoolingFishGroup.add(fishMesh);
        fishList.push({
          mesh: fishMesh,
          angle,
          speed: 0.65 + (i % 4) * 0.2,
          radius,
          y,
          centerZ,
        });
      }
    };
    syncFish();

    // 9. Rising Bubbles
    const bubbleCount = 70;
    const bubbleGeo = new THREE.BufferGeometry();
    const bubblePositions = new Float32Array(bubbleCount * 3);
    const bubbleSpeeds = new Float32Array(bubbleCount);

    for (let b = 0; b < bubbleCount; b++) {
      bubblePositions[b * 3] = (Math.random() - 0.5) * 55;
      bubblePositions[b * 3 + 1] = -6 + Math.random() * 18;
      bubblePositions[b * 3 + 2] = (Math.random() - 0.5) * 55;
      bubbleSpeeds[b] = 1.0 + Math.random() * 2.0;
    }

    bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePositions, 3));

    const bubbleCanvas = document.createElement('canvas');
    bubbleCanvas.width = 64;
    bubbleCanvas.height = 64;
    const bCtx = bubbleCanvas.getContext('2d')!;
    const grad = bCtx.createRadialGradient(32, 32, 4, 32, 32, 28);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.6)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    bCtx.fillStyle = grad;
    bCtx.beginPath();
    bCtx.arc(32, 32, 28, 0, Math.PI * 2);
    bCtx.fill();

    const bubbleTexture = new THREE.CanvasTexture(bubbleCanvas);
    const bubbleMat = new THREE.PointsMaterial({
      map: bubbleTexture,
      size: 0.6,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bubbleParticles = new THREE.Points(bubbleGeo, bubbleMat);
    bubbleParticles.visible = false;
    scene.add(bubbleParticles);

    // Heart Emote Sprite Helper
    const createHeartSprite = (): THREE.Sprite => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d')!;

      const halo = ctx.createRadialGradient(128, 128, 15, 128, 128, 115);
      halo.addColorStop(0, 'rgba(255, 105, 180, 0.95)');
      halo.addColorStop(0.5, 'rgba(236, 72, 153, 0.55)');
      halo.addColorStop(1, 'rgba(236, 72, 153, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(128, 128, 115, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '130px system-ui, Apple Color Emoji, Segoe UI Emoji, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💖', 128, 134);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const spriteMat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: false,
        opacity: 0,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.scale.set(2.6, 2.6, 1);
      sprite.position.set(0, 3.2, 0);
      sprite.visible = false;
      return sprite;
    };

    const heartSprite = createHeartSprite();

    // Companion soft ocean fill light (neutral pure white so black materials remain true black)
    const companionFillLight = new THREE.PointLight(0xffffff, 1.2, 14);
    companionFillLight.position.set(0, 1.4, 2.0);

    // Helper to apply user scale / vertical offset / Y rotation to any procedural or custom animal rig
    const applyAnimalTransform = (rig: CreatureRig, targetType: ModelTarget) => {
      const customConfig = propsRef.current.customModels?.[targetType];
      const targetScale = THREE.MathUtils.clamp(customConfig?.scale ?? 1.0, 0.05, 12.0);
      const targetOffsetY = customConfig?.offsetY ?? 0;
      const targetRotY = customConfig?.rotationY ?? 0;

      rig.root.userData.userScale = targetScale;

      if (rig.isCustomModel) {
        const bakedScale = Math.max(0.01, Number(rig.root.userData.bakedUserScale) || 1.0);
        const bakedOffsetY = Number(rig.root.userData.bakedOffsetY) || 0;
        rig.root.scale.setScalar(targetScale / bakedScale);
        if (rig.modelWrapper && rig.modelWrapper !== rig.root) {
          rig.modelWrapper.position.y = targetOffsetY - bakedOffsetY;
        }
        rig.setRotationYOffset?.(targetRotY);
      } else {
        rig.root.scale.setScalar(targetScale);
        if (rig.modelWrapper && rig.modelWrapper !== rig.root) {
          rig.modelWrapper.position.y = targetOffsetY;
        }
        rig.setRotationYOffset?.(targetRotY);
      }
    };

    // 10. Companion Rig
    const createCompanionRigHelper = (type: string): CreatureRig => {
      const customConfig = propsRef.current.customModels[type as ModelTarget];
      const cachedScene = parsedSceneCache.current[type];
      const cachedTexture = parsedTextureCache.current[type];

      let rig: CreatureRig;
      if (customConfig && customConfig.sourceType !== 'default' && cachedScene) {
        const displayName = type === 'orca' ? 'Oreo 🌟' : `Oreo (${type} Form)`;
        rig = buildRigFromCustomModel(
          cachedScene,
          type as ModelTarget,
          customConfig,
          displayName,
          'Custom Companion',
          cachedTexture
        );
      } else {
        const rotY = customConfig?.rotationY || 0;
        if (type === 'humpback') rig = createHumpbackRig('Oreo (Humpback Form)', cachedTexture, rotY);
        else if (type === 'beluga') rig = createBelugaRig('Oreo (Beluga Form)', cachedTexture);
        else if (type === 'blueWhale') rig = createBlueWhaleRig('Oreo (Blue Whale Form)', cachedTexture);
        else if (type === 'narwhal') rig = createNarwhalRig('Oreo (Narwhal Form)', cachedTexture);
        else if (type === 'turtle') rig = createTurtleRig('Oreo (Sea Turtle Form)', cachedTexture);
        else if (type === 'dolphin') rig = createDolphinRig('Oreo (Dolphin Form)', cachedTexture);
        else if (type === 'shark') rig = createSharkRig('shark', 'Oreo (Shark Form)', cachedTexture);
        else if (type === 'hammerhead') rig = createSharkRig('hammerhead', 'Oreo (Hammerhead Form)', cachedTexture);
        else if (type === 'manta') rig = createMantaRig('Oreo (Manta Form)', cachedTexture);
        else rig = createOrcaRig('Oreo 🌟', cachedTexture, rotY);
      }

      applyAnimalTransform(rig, type as ModelTarget);
      return rig;
    };

    let companionRig: CreatureRig = createCompanionRigHelper(propsRef.current.companionType);
    scene.add(companionRig.root);
    Object.assign(companionRig.root.userData, { isOreo: true });
    companionRig.root.add(heartSprite);
    companionRig.root.add(companionFillLight);

    const updateCompanionRig = (type: string) => {
      companionRig.root.remove(heartSprite);
      companionRig.root.remove(companionFillLight);
      scene.remove(companionRig.root);
      companionRig = createCompanionRigHelper(type);
      scene.add(companionRig.root);
      Object.assign(companionRig.root.userData, { isOreo: true });
      companionRig.root.add(heartSprite);
      companionRig.root.add(companionFillLight);
    };

    // 11. Wild Creatures System
    interface ActiveWild {
      rig: CreatureRig;
      data: WildCreatureData;
      angle: number;
      speed: number;
      radius: number;
      y: number;
      driftOffset: THREE.Vector3;
      sparkles?: THREE.Points;
    }
    const wildCreatures: ActiveWild[] = [];

    const wildTemplates: Omit<WildCreatureData, 'id' | 'rarity' | 'personality' | 'speciesName' | 'defense' | 'speed'>[] = [
      {
        name: 'Great White Shark',
        type: 'shark',
        maxHp: 65,
        hp: 65,
        attackPower: 18,
        catchDifficulty: 1.2,
        color: 0x334155,
        accentColor: 0xf43f5e,
        description: 'A swift, curious predator patrolling the cove perimeter.',
      },
      {
        name: 'Bottlenose Dolphin',
        type: 'dolphin',
        maxHp: 50,
        hp: 50,
        attackPower: 13,
        catchDifficulty: 0.9,
        color: 0x64748b,
        accentColor: 0x38bdf8,
        description: 'An agile, playful dolphin known for leaping waves.',
      },
      {
        name: 'Titan Hammerhead',
        type: 'hammerhead',
        maxHp: 80,
        hp: 80,
        attackPower: 22,
        catchDifficulty: 1.5,
        color: 0x475569,
        accentColor: 0xeab308,
        description: 'A colossal hammerhead with heightened electro-sensory vision.',
      },
      {
        name: 'Azure Manta Ray',
        type: 'manta',
        maxHp: 60,
        hp: 60,
        attackPower: 15,
        catchDifficulty: 1.1,
        color: 0x1e293b,
        accentColor: 0x8b5cf6,
        description: 'A majestic cove glider with sweeping wing currents.',
      },
      {
        name: 'Humpback Whale',
        type: 'humpback',
        maxHp: 95,
        hp: 95,
        attackPower: 24,
        catchDifficulty: 1.4,
        color: 0x1e293b,
        accentColor: 0x38bdf8,
        description: 'A colossal gentle giant singing underwater whale songs.',
      },
      {
        name: 'Arctic Beluga',
        type: 'beluga',
        maxHp: 70,
        hp: 70,
        attackPower: 16,
        catchDifficulty: 1.0,
        color: 0xf8fafc,
        accentColor: 0x38bdf8,
        description: 'A playful arctic singing white whale.',
      },
      {
        name: 'Ancient Sea Turtle',
        type: 'turtle',
        maxHp: 85,
        hp: 85,
        attackPower: 14,
        catchDifficulty: 1.2,
        color: 0x065f46,
        accentColor: 0x10b981,
        description: 'A peaceful ancient voyager gliding across coral reefs.',
      },
    ];

    const createWildRigHelper = (type: ModelTarget, name: string): CreatureRig => {
      const customConfig = propsRef.current.customModels[type];
      const cachedScene = parsedSceneCache.current[type];
      const cachedTexture = parsedTextureCache.current[type];

      let rig: CreatureRig;
      if (customConfig && customConfig.sourceType !== 'default' && cachedScene) {
        rig = buildRigFromCustomModel(
          cachedScene,
          type,
          customConfig,
          name,
          'Custom Wild Creature',
          cachedTexture
        );
      } else {
        const rotY = customConfig?.rotationY || 0;
        if (type === 'orca') rig = createOrcaRig(name, cachedTexture, rotY);
        else if (type === 'humpback') rig = createHumpbackRig(name, cachedTexture, rotY);
        else if (type === 'beluga') rig = createBelugaRig(name, cachedTexture);
        else if (type === 'blueWhale') rig = createBlueWhaleRig(name, cachedTexture);
        else if (type === 'narwhal') rig = createNarwhalRig(name, cachedTexture);
        else if (type === 'turtle') rig = createTurtleRig(name, cachedTexture);
        else if (type === 'dolphin') rig = createDolphinRig(name, cachedTexture);
        else if (type === 'hammerhead') rig = createSharkRig('hammerhead', name, cachedTexture);
        else if (type === 'manta') rig = createMantaRig(name, cachedTexture);
        else rig = createSharkRig('shark', name, cachedTexture);

        if (rotY && rig.setRotationYOffset) {
          rig.setRotationYOffset(rotY);
        }
      }

      applyAnimalTransform(rig, type);
      return rig;
    };

    // -------------------------------------------------------------
    // Overworld Tycoon Workers System
    // -------------------------------------------------------------
    const workersGroup = new THREE.Group();
    scene.add(workersGroup);

    interface ActiveWorkerEntry {
      creatureId: string;
      rig: CreatureRig;
      basePos: THREE.Vector3;
      patrolAngle: number;
      profession: string;
      level: number;
      heartEffectEndTime: number;
      isSlacking?: boolean;
      personality?: PersonalityType;
      creature?: CaughtCreature;
    }

    const activeWorkersMap = new Map<string, ActiveWorkerEntry>();

    // Procedural heart emoji texture for worker petting & feeding bursts
    const heartCanvas = document.createElement('canvas');
    heartCanvas.width = 128;
    heartCanvas.height = 128;
    const hCtx = heartCanvas.getContext('2d')!;
    hCtx.font = '96px sans-serif';
    hCtx.textAlign = 'center';
    hCtx.textBaseline = 'middle';
    hCtx.fillText('💖', 64, 64);
    const heartParticleTexture = new THREE.CanvasTexture(heartCanvas);

    const spawnWorkerHeartBurst = (pos: THREE.Vector3) => {
      const spriteMat = new THREE.SpriteMaterial({
        map: heartParticleTexture,
        transparent: true,
        opacity: 1,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.copy(pos).add(new THREE.Vector3(0, 2.8, 0));
      sprite.scale.set(2.2, 2.2, 1);
      scene.add(sprite);

      let step = 0;
      const animateSprite = () => {
        step += 0.035;
        sprite.position.y += 0.06;
        spriteMat.opacity = Math.max(0, 1 - step);
        if (step < 1) {
          requestAnimationFrame(animateSprite);
        } else {
          scene.remove(sprite);
          spriteMat.dispose();
        }
      };
      animateSprite();
    };

    let lastWorkerCareTimestamp = 0;

    const syncOverworldWorkers = () => {
      const roster = propsRef.current.roster || [];
      const currentWorkerIds = new Set<string>();

      roster.forEach((c) => {
        if (!c.career || c.career.profession === 'unemployed') return;
        currentWorkerIds.add(c.id);

        const profDef = TYCOON_PROFESSIONS[c.career.profession];
        if (!profDef) return;

        const existing = activeWorkersMap.get(c.id);
        const stationPos = profDef.stationWorldPos;
        const isSlacking = !!c.career?.isSlacking;

        if (existing) {
          const wasSlacking = existing.isSlacking;
          existing.isSlacking = isSlacking;
          existing.personality = c.personality;
          existing.creature = c;

          if (
            existing.profession !== c.career.profession ||
            existing.level !== c.career.level ||
            wasSlacking !== isSlacking
          ) {
            existing.profession = c.career.profession;
            existing.level = c.career.level || 1;
            const rankMeta = profDef.ranks[existing.level] || profDef.ranks[1];
            if (existing.rig.nameSprite) {
              existing.rig.root.remove(existing.rig.nameSprite);
            }
            const subtitle = isSlacking
              ? `💃 SLACKING OFF! (Tap to Catch)`
              : `${profDef.icon} Lvl ${existing.level} ${rankMeta?.title || profDef.displayName}`;
            const newNameSprite = createNameplate(c.nickname || c.name, subtitle);
            newNameSprite.position.set(0, 3.2, 0);
            existing.rig.root.add(newNameSprite);
            existing.rig.nameSprite = newNameSprite;
            existing.basePos.set(stationPos.x, stationPos.y, stationPos.z);
          }
        } else {
          const rig = createWildRigHelper(c.type as ModelTarget, c.name);
          Object.assign(rig.root.userData, { isWorker: true, creatureId: c.id });
          rig.root.traverse((child) => {
            child.userData.isWorker = true;
            child.userData.creatureId = c.id;
          });

          const rankMeta = profDef.ranks[c.career.level || 1] || profDef.ranks[1];
          if (rig.nameSprite) {
            rig.root.remove(rig.nameSprite);
          }
          const subtitle = isSlacking
            ? `💃 SLACKING OFF! (Tap to Catch)`
            : `${profDef.icon} Lvl ${c.career.level || 1} ${rankMeta?.title || profDef.displayName}`;
          const nameSprite = createNameplate(c.nickname || c.name, subtitle);
          nameSprite.position.set(0, 3.2, 0);
          rig.root.add(nameSprite);
          rig.nameSprite = nameSprite;

          const basePos = new THREE.Vector3(stationPos.x, stationPos.y, stationPos.z);
          rig.root.position.copy(basePos);
          workersGroup.add(rig.root);

          activeWorkersMap.set(c.id, {
            creatureId: c.id,
            rig,
            basePos,
            patrolAngle: Math.random() * Math.PI * 2,
            profession: c.career.profession,
            level: c.career.level || 1,
            heartEffectEndTime: 0,
            isSlacking,
            personality: c.personality,
            creature: c,
          });
        }
      });

      for (const [id, entry] of activeWorkersMap.entries()) {
        if (!currentWorkerIds.has(id)) {
          workersGroup.remove(entry.rig.root);
          activeWorkersMap.delete(id);
        }
      }
    };

    // Helper to generate sparkle points for Rare / Legendary whales
    const createSparklePoints = (isLegendary: boolean) => {
      const spCount = isLegendary ? 40 : 20;
      const spGeo = new THREE.BufferGeometry();
      const spPos = new Float32Array(spCount * 3);
      for (let s = 0; s < spCount; s++) {
        spPos[s * 3] = (Math.random() - 0.5) * 4;
        spPos[s * 3 + 1] = (Math.random() - 0.5) * 3;
        spPos[s * 3 + 2] = (Math.random() - 0.5) * 4;
      }
      spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
      const spMat = new THREE.PointsMaterial({
        color: isLegendary ? 0xfacc15 : 0x38bdf8,
        size: isLegendary ? 0.55 : 0.4,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
      });
      return new THREE.Points(spGeo, spMat);
    };

    const spawnWildCreature = (
      forcedType?:
        | 'shark'
        | 'dolphin'
        | 'hammerhead'
        | 'manta'
        | 'humpback'
        | 'beluga'
        | 'blueWhale'
        | 'narwhal'
        | 'turtle'
    ) => {
      if (wildCreatures.length >= 4) {
        const oldest = wildCreatures.shift();
        if (oldest) {
          scene.remove(oldest.rig.root);
        }
      }

      const template = forcedType
        ? wildTemplates.find((t) => t.type === forcedType) || wildTemplates[0]
        : wildTemplates[Math.floor(Math.random() * wildTemplates.length)];

      // Roll Rarity
      const roll = Math.random();
      let rarity: RarityTier = 'common';
      if (roll < 0.20) rarity = 'legendary';
      else if (roll < 0.45) rarity = 'rare';
      else if (roll < 0.75) rarity = 'uncommon';

      const personalities: PersonalityType[] = ['frugal', 'moderate', 'lavish'];
      const personality = personalities[Math.floor(Math.random() * personalities.length)];

      const isSparkling = rarity === 'rare' || rarity === 'legendary';
      const creatureData: WildCreatureData = {
        id: 'wild-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        ...template,
        name: rarity === 'legendary' ? `🌟 Golden ${template.name}` : rarity === 'rare' ? `✨ Shimmering ${template.name}` : `Wild ${template.name}`,
        speciesName: template.name,
        rarity,
        personality,
        defense: Math.floor(8 + Math.random() * 8),
        speed: Math.floor(10 + Math.random() * 8),
        isSparkling,
      };

      const rig = createWildRigHelper(creatureData.type, creatureData.name);
      scene.add(rig.root);

      Object.assign(rig.root.userData, {
        isWild: true,
        creatureData,
      });

      let sparkles: THREE.Points | undefined;
      if (isSparkling) {
        sparkles = createSparklePoints(rarity === 'legendary');
        rig.root.add(sparkles);
      }

      const angle = Math.random() * Math.PI * 2;
      const radius = 13 + Math.random() * 7;
      const y = -3 + Math.random() * 7;
      const speed = 0.65 + Math.random() * 0.45;

      wildCreatures.push({
        rig,
        data: creatureData,
        angle,
        speed,
        radius,
        y,
        driftOffset: new THREE.Vector3(),
        sparkles,
      });

      soundManager.playWildEncounterAlert();
    };

    spawnWildCreature('dolphin');
    spawnWildCreature('shark');

    const spawnTimer = setInterval(() => {
      if (Math.random() < 0.5) {
        spawnWildCreature();
      }
    }, 18000);

    // Battle Opponent Rig Container
    const battleOpponentGroup = new THREE.Group();
    scene.add(battleOpponentGroup);
    let activeBattleRig: CreatureRig | null = null;
    let lastBattleEnemyId: string | null = null;

    // Dramatic Battle Summon Aura Ring (cyan glow pulsing under companion spawn point)
    const battleSummonRingGeo = new THREE.RingGeometry(0.95, 1.55, 48);
    const battleSummonRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const battleSummonRing = new THREE.Mesh(battleSummonRingGeo, battleSummonRingMat);
    battleSummonRing.rotation.x = -Math.PI / 2;
    battleSummonRing.visible = false;
    scene.add(battleSummonRing);

    // Third-Person Seafloor Explorer Rig (declared before sceneActionsRef so rebuildRigs can safely refresh it)
    const createExplorerRigHelper = (): ExplorerDiverRig => {
      const playerConfig = propsRef.current.customModels?.['player'];
      const cachedScene = parsedSceneCache.current['player'];
      const cachedTexture = parsedTextureCache.current['player'];
      const rig =
        playerConfig && playerConfig.sourceType !== 'default' && cachedScene
          ? buildCustomExplorerRig(cachedScene, playerConfig, cachedTexture)
          : createExplorerDiverRig(cachedTexture, playerConfig);
      rig.root.userData.bakedPlayerScale = THREE.MathUtils.clamp(playerConfig?.scale ?? 1.0, 0.2, 6.0);
      rig.root.userData.bakedPlayerOffsetY = playerConfig?.offsetY ?? 0;
      rig.root.userData.bakedPlayerRotationY = playerConfig?.rotationY ?? 0;
      return rig;
    };

    let explorerRig: ExplorerDiverRig = createExplorerRigHelper();
    explorerRig.root.visible = false;
    scene.add(explorerRig.root);

    const rebuildExplorerRig = () => {
      const wasVisible = explorerRig.root.visible;
      const posCopy = explorerRig.root.position.clone();
      const rotY = explorerRig.root.rotation.y;
      scene.remove(explorerRig.root);
      explorerRig = createExplorerRigHelper();
      explorerRig.root.visible = wasVisible;
      explorerRig.root.position.copy(posCopy);
      explorerRig.root.rotation.y = rotY;
      scene.add(explorerRig.root);
    };

    const animalTargets: ModelTarget[] = [
      'orca',
      'humpback',
      'beluga',
      'blueWhale',
      'narwhal',
      'shark',
      'dolphin',
      'hammerhead',
      'manta',
      'turtle',
    ];
    const worldItemTargets: ModelTarget[] = ['house', 'kelp', 'coral', 'memorial', 'shipwreck', 'gem'];

    sceneActionsRef.current = {
      spawnWildCreature,
      applyLiveTransforms: (changedTargets: ModelTarget[]) => {
        const targetSet = new Set<ModelTarget>(changedTargets);
        const compTarget = propsRef.current.companionType as ModelTarget;
        if (targetSet.size === 0 || targetSet.has(compTarget)) {
          applyAnimalTransform(companionRig, compTarget);
        }

        for (const wild of wildCreatures) {
          if (targetSet.size === 0 || targetSet.has(wild.data.type)) {
            applyAnimalTransform(wild.rig, wild.data.type);
          }
        }

        for (const w of activeWorkersMap.values()) {
          const wType = (w.creature?.type || 'orca') as ModelTarget;
          if (targetSet.size === 0 || targetSet.has(wType)) {
            applyAnimalTransform(w.rig, wType);
          }
        }

        const curEnemyType = propsRef.current.battleState?.enemy?.type;
        if (activeBattleRig && curEnemyType && (targetSet.size === 0 || targetSet.has(curEnemyType))) {
          applyAnimalTransform(activeBattleRig, curEnemyType);
        }

        if (targetSet.size === 0 || targetSet.has('player')) {
          const playerConfig = propsRef.current.customModels?.['player'];
          const nextScale = THREE.MathUtils.clamp(playerConfig?.scale ?? 1.0, 0.2, 6.0);
          const nextOffsetY = playerConfig?.offsetY ?? 0;
          const nextRotY = playerConfig?.rotationY ?? 0;
          const bakedScale = Math.max(0.01, Number(explorerRig.root.userData.bakedPlayerScale) || 1.0);
          const bakedOffsetY = Number(explorerRig.root.userData.bakedPlayerOffsetY) || 0;
          const bakedRotY = Number(explorerRig.root.userData.bakedPlayerRotationY) || 0;
          if (Math.abs(nextOffsetY - bakedOffsetY) > 0.001 || Math.abs(nextRotY - bakedRotY) > 0.01) {
            rebuildExplorerRig();
          } else {
            explorerRig.root.scale.setScalar(nextScale / bakedScale);
          }
        }

        if (targetSet.size === 0 || targetSet.has('fish')) {
          syncFish();
          if ((propsRef.current.worldItems || []).some((it) => it.type === 'fish')) {
            syncWorldItems();
          }
        }

        if (targetSet.size === 0 || worldItemTargets.some((wt) => targetSet.has(wt))) {
          syncHouses();
          syncWorldItems();
        } else if (animalTargets.every((at) => !targetSet.has(at)) && !targetSet.has('player') && !targetSet.has('fish')) {
          updateSandFloorMaterial();
        }

        if (targetSet.has('sandFloor')) {
          updateSandFloorMaterial();
        }
      },
      rebuildRigs: () => {
        updateCompanionRig(propsRef.current.companionType);
        for (const wild of wildCreatures) {
          const posCopy = wild.rig.root.position.clone();
          scene.remove(wild.rig.root);
          wild.rig = createWildRigHelper(wild.data.type, wild.data.name);
          wild.rig.root.position.copy(posCopy);
          Object.assign(wild.rig.root.userData, {
            isWild: true,
            creatureData: wild.data,
          });
          if (wild.data.isSparkling) {
            const sp = createSparklePoints(wild.data.rarity === 'legendary');
            wild.rig.root.add(sp);
          }
          scene.add(wild.rig.root);
        }

        // Rebuild all active Overworld Tycoon worker whales so custom models/skins reflect immediately
        const workerSnapshot = Array.from(activeWorkersMap.values());
        for (const w of workerSnapshot) {
          workersGroup.remove(w.rig.root);
        }
        activeWorkersMap.clear();
        syncOverworldWorkers();

        // Force battle rig refresh if battle is currently active
        lastBattleEnemyId = null;

        rebuildExplorerRig();
        syncWorldItems();
        syncFish();
        updateSandFloorMaterial();
      },
      syncHouses,
      syncWorldItems,
      syncFish,
      updateSandFloorMaterial,
    };

    if (pendingModelRefreshRef.current) {
      pendingModelRefreshRef.current = false;
      sceneActionsRef.current.rebuildRigs();
    }

    // 12. Raycasting & Interaction
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    let lastArchPointerMoveMs = 0;
    const handlePointerMove = (event: MouseEvent) => {
      if (!propsRef.current.isArchitectMode) return;
      const nowMs = performance.now();
      if (nowMs - lastArchPointerMoveMs < 32) return;
      lastArchPointerMoveMs = nowMs;

      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const snapSurfaces = [floorMesh, ...floatingShapeMeshes];
      const hits = raycaster.intersectObjects(snapSurfaces, false);
        if (hits.length > 0) {
          const hit = hits[0];
          const isFloating = !!hit.object.userData.isFloatingShape;
          const pt = hit.point;
          const snapStep = propsRef.current.isArchitectSnapEnabled !== false ? 4 : 1;
          const snapX = Math.round(pt.x / snapStep) * snapStep;
          const snapZ = Math.round(pt.z / snapStep) * snapStep;
          const targetElevation = isFloating
            ? (hit.object.userData.snapElevation ?? (hit.point.y + 0.2))
            : getSeabedHeight(snapX, snapZ);
          ghostGroup.position.set(snapX, targetElevation, snapZ);
          ghostGroup.rotation.y = ((propsRef.current.architectRotationDeg || 0) * Math.PI) / 180;
          ghostGroup.visible = !propsRef.current.isArchitectRemoveMode;
        }
    };

    const handlePointerDown = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);

      // World Architect Mode: Snap Placement & Removal
      if (propsRef.current.isArchitectMode) {
        if (propsRef.current.isArchitectRemoveMode || event.button === 2) {
          // Remove clicked world item
          const hits = raycaster.intersectObjects(worldObjectsGroup.children, true);
          if (hits.length > 0) {
            let hit: THREE.Object3D | null = hits[0].object;
            while (hit && !hit.userData.worldItemData && hit.parent) {
              if (hit === worldObjectsGroup) break;
              hit = hit.parent;
            }
            if (hit && hit.userData.worldItemData) {
              propsRef.current.onRemoveWorldItem?.(hit.userData.worldItemData.id);
              soundManager.playBubble();
              return;
            }
          }
        } else if (event.button === 0) {
          // Left-click: snap place active item on seabed or floating preset shape
          const snapSurfaces = [floorMesh, ...floatingShapeMeshes];
          const hits = raycaster.intersectObjects(snapSurfaces, false);
          if (hits.length > 0) {
            const hit = hits[0];
            const isFloating = !!hit.object.userData.isFloatingShape;
            const pt = hit.point;
            const snapStep = propsRef.current.isArchitectSnapEnabled !== false ? 4 : 1;
            const snapX = Math.round(pt.x / snapStep) * snapStep;
            const snapZ = Math.round(pt.z / snapStep) * snapStep;
            const targetElevation = isFloating
              ? (hit.object.userData.snapElevation ?? (hit.point.y + 0.2))
              : getSeabedHeight(snapX, snapZ);

            const itemType = propsRef.current.architectItemType || 'house';
            const itemNames: Record<string, string> = {
              house: 'Whale Villa',
              kelp: 'Kelp Canopy',
              coral: 'Coral Reef Nursery',
              memorial: 'Memorial Shrine',
              shipwreck: 'Sunken Galleon',
              gem: `${(propsRef.current.architectGemType || 'topaz').toUpperCase()} Gem Node`,
              fish: 'Tropical Fish School',
            };

            const newItem: PlacedWorldItem = {
              id: `${itemType}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              type: itemType,
              gridX: Math.round(snapX / 4),
              gridZ: Math.round(snapZ / 4),
              worldX: snapX,
              worldY: targetElevation,
              worldZ: snapZ,
              rotationY: propsRef.current.architectRotationDeg || 0,
              subType: itemType === 'gem' ? propsRef.current.architectGemType || 'topaz' : undefined,
              name: itemNames[itemType] || 'Seabed Item',
              floatingShapeId: isFloating ? hit.object.userData.shapeId : undefined,
            };

            propsRef.current.onPlaceWorldItem?.(newItem);
            soundManager.playCatchSuccess();
            return;
          }
        }
        return;
      }

      // Normal mode interaction (skip player explorer rig so clicks reach animals cleanly)
      const intersects = raycaster.intersectObjects(scene.children, true);

      const validHit = intersects.find((hit) => {
        let cur: THREE.Object3D | null = hit.object;
        while (cur && cur !== scene) {
          if (cur.userData.isPlayerExplorer) return false;
          cur = cur.parent;
        }
        return true;
      });

      if (validHit) {
        let hitObj: THREE.Object3D | null = validHit.object;
        while (
          hitObj &&
          !hitObj.userData.isWorker &&
          !hitObj.userData.isOreo &&
          !hitObj.userData.isWild &&
          !hitObj.userData.isFish &&
          !hitObj.userData.isKelp &&
          !hitObj.userData.isGem &&
          !hitObj.userData.isHouse &&
          !hitObj.userData.isCoral &&
          !hitObj.userData.isShipwreck &&
          hitObj.parent
        ) {
          if (hitObj === scene) break;
          hitObj = hitObj.parent;
        }

        if (hitObj) {
          const screenPos = { x: event.clientX, y: event.clientY };

          if (hitObj.userData.isWorker && hitObj.userData.creatureId) {
            const worker = activeWorkersMap.get(hitObj.userData.creatureId);
            if (worker && worker.isSlacking && propsRef.current.onCatchSlackingWorker) {
              soundManager.playFanfare();
              propsRef.current.onCatchSlackingWorker(hitObj.userData.creatureId);
              return;
            }
            if (propsRef.current.onSelectWorker) {
              soundManager.playWhaleChirp();
              propsRef.current.onSelectWorker(hitObj.userData.creatureId, screenPos);
              return;
            }
          }

          if (hitObj.userData.isOreo) {
            soundManager.playOreoClick();
            propsRef.current.onSelectOreo(screenPos);
            return;
          }

          if (hitObj.userData.isWild && hitObj.userData.creatureData) {
            soundManager.playWildEncounterAlert();
            propsRef.current.onEncounterWild(hitObj.userData.creatureData);
            return;
          }

          if (hitObj.userData.isFish) {
            soundManager.playForage();
            propsRef.current.onHarvestFish(screenPos);
            hitObj.position.y += 0.8;
            return;
          }

          if (hitObj.userData.isKelp) {
            soundManager.playForage();
            propsRef.current.onHarvestKelp(screenPos);
            return;
          }

          if (hitObj.userData.isGem && propsRef.current.onMineGem) {
            soundManager.playForage();
            propsRef.current.onMineGem(hitObj.userData.gemType, screenPos);
            hitObj.scale.set(1.4, 1.4, 1.4);
            setTimeout(() => {
              hitObj?.scale.set(1, 1, 1);
            }, 300);
            return;
          }

          if (hitObj.userData.isHouse) {
            soundManager.playBubble();
            const houseId = hitObj.userData.worldItemData?.id || 'house-1';
            onOpenHouseInterior?.(houseId);
            return;
          }

          if (hitObj.userData.isCoral || hitObj.userData.isShipwreck) {
            soundManager.playClick();
            return;
          }
        }
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointermove', handlePointerMove);
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    domEl.addEventListener('contextmenu', handleContextMenu);
    domEl.addEventListener('click', handlePointerDown);

    // Battle Shield Dome
    const shieldGeo = new THREE.SphereGeometry(3.5, 24, 24);
    const shieldMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      roughness: 0.1,
      metalness: 0.9,
      side: THREE.DoubleSide,
    });
    const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    shieldMesh.visible = false;
    scene.add(shieldMesh);

    // Third-Person Seafloor Explorer Walk/Run/Jump/Swim Physics
    const explorerPos = new THREE.Vector3(0, getSeabedHeight(0, 14), 14);
    let explorerVelY = 0;
    let explorerYaw = 0;
    let isExplorerGrounded = true;
    let explorerWalkPhase = 0;
    let wasExploreWalkMode = false;
    let explorerSwimming = !!propsRef.current.isExplorerSwimming;
    let lastPropExplorerSwimming = explorerSwimming;
    let prevSpaceHeld = false;
    let lastJumpPressMs = 0;
    let lastExplorerJumpTrigger = 0;
    let lastExplorerInteractTrigger = 0;
    let prevMobileJumpHeld = false;
    let prevGamepadJumpHeld = false;
    let lastNearbyTargetKey: string | null = null;
    let lastStandingCreature: THREE.Object3D | null = null;
    const lastStandingCreaturePos = new THREE.Vector3();

    const setExplorerSwimmingState = (next: boolean) => {
      if (explorerSwimming === next) return;
      explorerSwimming = next;
      lastPropExplorerSwimming = next;
      propsRef.current.onExplorerSwimmingChange?.(next);
    };

    type NearbyTarget =
      | { key: string; kind: 'oreo'; label: string; worldPos: THREE.Vector3 }
      | { key: string; kind: 'worker'; label: string; creatureId: string; isSlacking: boolean; worldPos: THREE.Vector3 }
      | { key: string; kind: 'wild'; label: string; data: WildCreatureData; worldPos: THREE.Vector3 }
      | { key: string; kind: 'house'; label: string; houseId: string; worldPos: THREE.Vector3 }
      | { key: string; kind: 'gem'; label: string; gemType: 'topaz' | 'quartz' | 'ruby' | 'sapphire' | 'amethyst'; obj: THREE.Object3D; worldPos: THREE.Vector3 }
      | { key: string; kind: 'kelp'; label: string; worldPos: THREE.Vector3 }
      | { key: string; kind: 'fish'; label: string; worldPos: THREE.Vector3 };

    const findNearestInteractable = (): NearbyTarget | null => {
      let best: NearbyTarget | null = null;
      let bestDist = Infinity;

      const consider = (dist: number, candidate: NearbyTarget) => {
        if (dist < bestDist) {
          bestDist = dist;
          best = candidate;
        }
      };

      const oreoDist = explorerPos.distanceTo(companionRig.root.position);
      if (oreoDist < 8.5) {
        consider(oreoDist, {
          key: 'oreo',
          kind: 'oreo',
          label: 'Oreo',
          worldPos: companionRig.root.position.clone(),
        });
      }

      activeWorkersMap.forEach((w) => {
        const d = explorerPos.distanceTo(w.rig.root.position);
        if (d < 8.0) {
          const label = w.creature?.nickname || w.creature?.name || 'Worker';
          consider(d, {
            key: `worker-${w.creatureId}`,
            kind: 'worker',
            label: w.isSlacking ? `Catch ${label}` : label,
            creatureId: w.creatureId,
            isSlacking: !!w.isSlacking,
            worldPos: w.rig.root.position.clone(),
          });
        }
      });

      wildCreatures.forEach((wild) => {
        const d = explorerPos.distanceTo(wild.rig.root.position);
        if (d < 8.5) {
          consider(d, {
            key: `wild-${wild.data.id}`,
            kind: 'wild',
            label: wild.data.name,
            data: wild.data,
            worldPos: wild.rig.root.position.clone(),
          });
        }
      });

      worldObjectsGroup.children.forEach((obj) => {
        const wp = new THREE.Vector3();
        obj.getWorldPosition(wp);
        const dx = wp.x - explorerPos.x;
        const dz = wp.z - explorerPos.z;
        const horizDist = Math.hypot(dx, dz);
        if (horizDist > 6.5) return;

        if (obj.userData.isHouse) {
          const houseId = obj.userData.worldItemData?.id || 'house-1';
          consider(horizDist + 1.2, {
            key: `house-${houseId}`,
            kind: 'house',
            label: obj.userData.worldItemData?.name || 'Whale Villa',
            houseId,
            worldPos: wp,
          });
        } else if (obj.userData.isGem && obj.userData.gemType) {
          consider(horizDist, {
            key: `gem-${obj.id}`,
            kind: 'gem',
            label: `${String(obj.userData.gemType).toUpperCase()} Ore`,
            gemType: obj.userData.gemType,
            obj,
            worldPos: wp,
          });
        } else if (obj.userData.isKelp) {
          consider(horizDist + 0.5, {
            key: `kelp-${obj.id}`,
            kind: 'kelp',
            label: 'Kelp Forest',
            worldPos: wp,
          });
        } else if (obj.userData.isFish) {
          consider(horizDist + 0.5, {
            key: `fish-${obj.id}`,
            kind: 'fish',
            label: 'Schooling Fish',
            worldPos: wp,
          });
        }
      });

      return best;
    };

    const triggerNearbyInteraction = (target: NearbyTarget | null) => {
      if (!target) return;
      const proj = target.worldPos.clone().project(camera);
      const cw = container ? container.clientWidth : window.innerWidth;
      const ch = container ? container.clientHeight : window.innerHeight;
      const screenPos = {
        x: Math.round((proj.x * 0.5 + 0.5) * cw),
        y: Math.round((-proj.y * 0.5 + 0.5) * ch),
      };

      if (target.kind === 'oreo') {
        soundManager.playOreoClick();
        propsRef.current.onSelectOreo(screenPos);
      } else if (target.kind === 'worker') {
        if (target.isSlacking && propsRef.current.onCatchSlackingWorker) {
          soundManager.playFanfare();
          propsRef.current.onCatchSlackingWorker(target.creatureId);
        } else if (propsRef.current.onSelectWorker) {
          soundManager.playWhaleChirp();
          propsRef.current.onSelectWorker(target.creatureId, screenPos);
        }
      } else if (target.kind === 'wild') {
        soundManager.playWildEncounterAlert();
        propsRef.current.onEncounterWild(target.data);
      } else if (target.kind === 'house') {
        soundManager.playBubble();
        propsRef.current.onOpenHouseInterior?.(target.houseId);
      } else if (target.kind === 'gem') {
        soundManager.playForage();
        propsRef.current.onMineGem?.(target.gemType, screenPos);
        target.obj.scale.set(1.4, 1.4, 1.4);
        setTimeout(() => target.obj.scale.set(1, 1, 1), 300);
      } else if (target.kind === 'kelp') {
        soundManager.playForage();
        propsRef.current.onHarvestKelp(screenPos);
      } else if (target.kind === 'fish') {
        soundManager.playForage();
        propsRef.current.onHarvestFish(screenPos);
      }
    };

    // Controls State
    const keysPressed: Record<string, boolean> = {};
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed[e.code] = true;
      const inTextInput =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable);
      if (inTextInput) return;

      if (e.code === 'KeyE' && !e.repeat && propsRef.current.isExploreWalkMode) {
        triggerNearbyInteraction(findNearestInteractable());
      }
      // Pressing W while swimming in 3rd-person mode switches back to Walk Mode
      if (
        e.code === 'KeyW' &&
        !e.repeat &&
        propsRef.current.isExploreWalkMode &&
        explorerSwimming
      ) {
        setExplorerSwimmingState(false);
        soundManager.playSplash();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed[e.code] = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    let isMouseDown = false;
    let lastMouseX = 0;
    let lastMouseY = 0;
    let camYaw = 0;
    let camPitch = 0.08;
    const playerSwimPos = new THREE.Vector3(0, 3.2, 16);
    const companionSwimPos = new THREE.Vector3(0, 2.0, 8);
    // Reusable Walkies & cove roam vectors (zero-GC inside animation tick)
    const _walkiesBack = new THREE.Vector3();
    const _walkiesSide = new THREE.Vector3();
    const _walkiesTarget = new THREE.Vector3();
    const _walkiesToTarget = new THREE.Vector3();
    const lerpAngle = (current: number, target: number, alpha: number): number => {
      let diff = target - current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return current + diff * alpha;
    };

    // Solid Object & Solid Surface Collision Helpers (zero-GC pre-allocated scratch vars)
    const solidRaycaster = new THREE.Raycaster();
    const _solidOrigin = new THREE.Vector3();
    const _solidDown = new THREE.Vector3(0, -1, 0);
    const _solidUp = new THREE.Vector3(0, 1, 0);
    const _solidTmpBox = new THREE.Box3();
    const _solidCandidateMeshes: THREE.Mesh[] = [];
    const _solidRadialDirs: THREE.Vector3[] = Array.from(
      { length: 8 },
      (_, i) => new THREE.Vector3(Math.cos((i / 8) * Math.PI * 2), 0, Math.sin((i / 8) * Math.PI * 2))
    );
    const _solidFootOffsets: [number, number][] = [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    const _invRootMatrix = new THREE.Matrix4();
    const _localMeshBox = new THREE.Box3();
    const getSolidMeshes = (root: THREE.Object3D): THREE.Mesh[] => {
      if (Array.isArray(root.userData?.solidMeshes)) {
        const cached = root.userData.solidMeshes as THREE.Mesh[];
        if (root.userData?.isProxySolid) {
          for (const pm of cached) {
            pm.matrixWorld.multiplyMatrices(root.matrixWorld, pm.matrix);
          }
        }
        return cached;
      }
      const rawMeshes: THREE.Mesh[] = [];
      let totalTris = 0;
      root.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          rawMeshes.push(m);
          totalTris += countGeometryTriangles(m.geometry);
        }
      });

      let resultMeshes = rawMeshes;
      let isProxy = false;
      if (totalTris > 500 && rawMeshes.length > 0) {
        root.updateMatrixWorld(true);
        _invRootMatrix.copy(root.matrixWorld).invert();
        _proxyBox.makeEmpty();
        for (const m of rawMeshes) {
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
          if (m.geometry.boundingBox) {
            _localMeshBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(_invRootMatrix);
            _proxyBox.union(_localMeshBox);
          }
        }
        if (!_proxyBox.isEmpty()) {
          _proxyBox.getCenter(_proxyCenter);
          _proxyBox.getSize(_proxySize);
          const pm = new THREE.Mesh(sharedProxyBoxGeo, sharedProxyBoxMat);
          pm.matrix.compose(
            _proxyCenter,
            _proxyQuat,
            _proxySize.set(
              Math.max(0.25, _proxySize.x),
              Math.max(0.25, _proxySize.y),
              Math.max(0.25, _proxySize.z)
            )
          );
          pm.matrixWorld.multiplyMatrices(root.matrixWorld, pm.matrix);
          resultMeshes = [pm];
          isProxy = true;
        }
      }

      if (root.userData) {
        root.userData.solidMeshes = resultMeshes;
        root.userData.isProxySolid = isProxy;
      }
      return resultMeshes;
    };

    const getDynamicCreatureRoots = (): THREE.Object3D[] => {
      const roots: THREE.Object3D[] = [companionRig.root];
      for (const wild of wildCreatures) roots.push(wild.rig.root);
      activeWorkersMap.forEach((w) => roots.push(w.rig.root));
      return roots;
    };

    // Sample highest solid surface under (x, z) at or below maxFootY (seabed + solid models + solid creatures)
    const sampleSolidSupport = (
      x: number,
      z: number,
      maxFootY: number,
      actorRadius: number,
      includeCreatures: boolean = true
    ): { supportY: number; supportCreature: THREE.Object3D | null } => {
      let bestY = getSeabedHeight(x, z);
      let supportCreature: THREE.Object3D | null = null;

      _solidCandidateMeshes.length = 0;
      for (const col of staticColliders) {
        if (
          x >= col.box.min.x - actorRadius &&
          x <= col.box.max.x + actorRadius &&
          z >= col.box.min.z - actorRadius &&
          z <= col.box.max.z + actorRadius &&
          col.minY <= maxFootY
        ) {
          for (const m of col.meshes) _solidCandidateMeshes.push(m);
        }
      }

      if (_solidCandidateMeshes.length > 0) {
        solidRaycaster.near = 0;
        solidRaycaster.far = Math.max(2.0, maxFootY - bestY + 2.0);
        for (const [ox, oz] of _solidFootOffsets) {
          const sx = x + ox * actorRadius * 0.52;
          const sz = z + oz * actorRadius * 0.52;
          _solidOrigin.set(sx, maxFootY, sz);
          solidRaycaster.set(_solidOrigin, _solidDown);
          const hits = solidRaycaster.intersectObjects(_solidCandidateMeshes, false);
          for (const h of hits) {
            if (h.point.y <= maxFootY + 0.03 && h.point.y > bestY) {
              bestY = h.point.y;
            }
          }
        }
      }

      if (includeCreatures) {
        const creatureRoots = getDynamicCreatureRoots();
        for (const cRoot of creatureRoots) {
          if (!cRoot.visible) continue;
          const cScale = Number(cRoot.userData?.userScale) || 1.0;
          const dx = x - cRoot.position.x;
          const dz = z - cRoot.position.z;
          const quickR = 4.5 * cScale + actorRadius;
          if (dx * dx + dz * dz > quickR * quickR) continue;

          if (cRoot.userData._solidMatrixFrame !== tickFrameCounter) {
            cRoot.updateMatrixWorld(true);
            cRoot.userData._solidMatrixFrame = tickFrameCounter;
          }
          const meshes = getSolidMeshes(cRoot);
          if (meshes.length === 0) continue;

          _solidTmpBox.makeEmpty();
          for (const m of meshes) _solidTmpBox.expandByObject(m);
          if (
            x < _solidTmpBox.min.x - actorRadius ||
            x > _solidTmpBox.max.x + actorRadius ||
            z < _solidTmpBox.min.z - actorRadius ||
            z > _solidTmpBox.max.z + actorRadius ||
            _solidTmpBox.min.y > maxFootY
          ) {
            continue;
          }

          const castY = Math.min(maxFootY, _solidTmpBox.max.y + 0.35);
          if (castY <= bestY) continue;
          solidRaycaster.near = 0;
          solidRaycaster.far = Math.max(1.5, castY - bestY + 1.5);
          for (const [ox, oz] of _solidFootOffsets) {
            const sx = x + ox * actorRadius * 0.45;
            const sz = z + oz * actorRadius * 0.45;
            _solidOrigin.set(sx, castY, sz);
            solidRaycaster.set(_solidOrigin, _solidDown);
            const hits = solidRaycaster.intersectObjects(meshes, false);
            for (const h of hits) {
              if (h.point.y <= maxFootY + 0.03 && h.point.y > bestY) {
                bestY = h.point.y;
                supportCreature = cRoot;
              }
            }
          }
        }
      }

      return { supportY: bestY, supportCreature };
    };

    // Push horizontal capsule out of solid static models & solid creature bodies, plus ceiling clearance
    const resolveExplorerSolidCollisions = (
      pos: THREE.Vector3,
      refFootY: number,
      scaleFactor: number,
      isSwimming: boolean,
      curVelY: number
    ): number => {
      const radius = 0.52 * scaleFactor;
      const stepUpH = Math.max(0.75, 0.72 * scaleFactor);
      const headY = pos.y + 1.82 * scaleFactor;
      let nextVelY = curVelY;

      _solidCandidateMeshes.length = 0;

      for (const col of staticColliders) {
        if (
          pos.x + radius > col.box.min.x &&
          pos.x - radius < col.box.max.x &&
          pos.z + radius > col.box.min.z &&
          pos.z - radius < col.box.max.z &&
          col.maxY > refFootY + stepUpH * 0.9 &&
          col.minY < headY
        ) {
          for (const m of col.meshes) _solidCandidateMeshes.push(m);
        }
      }

      const creatureRoots = getDynamicCreatureRoots();
      for (const cRoot of creatureRoots) {
        if (!cRoot.visible) continue;
        const cScale = Number(cRoot.userData?.userScale) || 1.0;
        const dx = pos.x - cRoot.position.x;
        const dz = pos.z - cRoot.position.z;
        const quickR = 4.5 * cScale + radius;
        if (dx * dx + dz * dz > quickR * quickR) continue;

        if (cRoot.userData._solidMatrixFrame !== tickFrameCounter) {
          cRoot.updateMatrixWorld(true);
          cRoot.userData._solidMatrixFrame = tickFrameCounter;
        }
        const meshes = getSolidMeshes(cRoot);
        if (meshes.length === 0) continue;

        _solidTmpBox.makeEmpty();
        for (const m of meshes) _solidTmpBox.expandByObject(m);
        if (
          pos.x + radius > _solidTmpBox.min.x &&
          pos.x - radius < _solidTmpBox.max.x &&
          pos.z + radius > _solidTmpBox.min.z &&
          pos.z - radius < _solidTmpBox.max.z &&
          pos.y < _solidTmpBox.max.y - 0.35 &&
          headY > _solidTmpBox.min.y + 0.15
        ) {
          for (const m of meshes) _solidCandidateMeshes.push(m);
        }
      }

      if (_solidCandidateMeshes.length > 0) {
        const h1 = refFootY + stepUpH + 0.12;
        const h2 = refFootY + 1.32 * scaleFactor;
        solidRaycaster.near = 0;
        solidRaycaster.far = radius + 0.08;

        for (let pass = 0; pass < 2; pass++) {
          let pushed = false;
          for (const checkY of [h1, h2]) {
            if (checkY > headY) continue;
            for (const dir of _solidRadialDirs) {
              _solidOrigin.set(pos.x, checkY, pos.z);
              solidRaycaster.set(_solidOrigin, dir);
              const hits = solidRaycaster.intersectObjects(_solidCandidateMeshes, false);
              if (hits.length > 0 && hits[0].distance < radius) {
                const pushDist = radius - hits[0].distance + 0.012;
                pos.x -= dir.x * pushDist;
                pos.z -= dir.z * pushDist;
                pushed = true;
              }
            }
          }
          if (!pushed) break;
        }
      }

      // Ceiling / underside clearance so jumping or swimming upward stops at undersides of platforms/roofs
      if (nextVelY > 0 || isSwimming) {
        _solidCandidateMeshes.length = 0;
        for (const col of staticColliders) {
          if (
            pos.x + radius * 0.7 > col.box.min.x &&
            pos.x - radius * 0.7 < col.box.max.x &&
            pos.z + radius * 0.7 > col.box.min.z &&
            pos.z - radius * 0.7 < col.box.max.z &&
            col.maxY > pos.y + 0.6 * scaleFactor &&
            col.minY < pos.y + 2.0 * scaleFactor
          ) {
            for (const m of col.meshes) _solidCandidateMeshes.push(m);
          }
        }
        if (_solidCandidateMeshes.length > 0) {
          _solidOrigin.set(pos.x, pos.y + 0.55 * scaleFactor, pos.z);
          solidRaycaster.near = 0;
          solidRaycaster.far = 1.42 * scaleFactor;
          solidRaycaster.set(_solidOrigin, _solidUp);
          const ceilHits = solidRaycaster.intersectObjects(_solidCandidateMeshes, false);
          if (ceilHits.length > 0) {
            const maxPosY = ceilHits[0].point.y - 1.88 * scaleFactor;
            if (pos.y > maxPosY) {
              pos.y = maxPosY;
              if (nextVelY > 0) nextVelY = 0;
            }
          }
        }
      }

      return nextVelY;
    };

    // Enforce solid seabed + solid obstacle bounds for swimming whales, wild creatures, workers, fish & swim camera
    const resolveModelSolidBounds = (
      pos: THREE.Vector3,
      radius: number,
      halfHeight: number,
      allowTopRide: boolean = true
    ) => {
      pos.x = THREE.MathUtils.clamp(pos.x, -48, 48);
      pos.z = THREE.MathUtils.clamp(pos.z, -48, 48);
      const floorY = getSeabedHeight(pos.x, pos.z);
      if (pos.y < floorY + halfHeight + 0.2) {
        pos.y = floorY + halfHeight + 0.2;
      }

      for (const col of staticColliders) {
        if (
          pos.x + radius <= col.box.min.x ||
          pos.x - radius >= col.box.max.x ||
          pos.z + radius <= col.box.min.z ||
          pos.z - radius >= col.box.max.z
        ) {
          continue;
        }
        if (pos.y + halfHeight <= col.minY || pos.y - halfHeight >= col.maxY) {
          continue;
        }

        if (allowTopRide && pos.y >= col.maxY - halfHeight * 0.45) {
          pos.y = Math.max(pos.y, col.maxY + halfHeight + 0.22);
        } else {
          // Push out of the closest horizontal face of the solid object's box
          const clampedX = THREE.MathUtils.clamp(pos.x, col.box.min.x, col.box.max.x);
          const clampedZ = THREE.MathUtils.clamp(pos.z, col.box.min.z, col.box.max.z);
          const dx = pos.x - clampedX;
          const dz = pos.z - clampedZ;
          const distSq = dx * dx + dz * dz;
          if (distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            if (dist < radius) {
              const push = (radius - dist + 0.02) / dist;
              pos.x += dx * push;
              pos.z += dz * push;
            }
          } else {
            const dLeft = Math.abs(pos.x - col.box.min.x);
            const dRight = Math.abs(col.box.max.x - pos.x);
            const dBack = Math.abs(pos.z - col.box.min.z);
            const dFront = Math.abs(col.box.max.z - pos.z);
            const minD = Math.min(dLeft, dRight, dBack, dFront);
            if (minD === dLeft) pos.x = col.box.min.x - radius - 0.02;
            else if (minD === dRight) pos.x = col.box.max.x + radius + 0.02;
            else if (minD === dBack) pos.z = col.box.min.z - radius - 0.02;
            else pos.z = col.box.max.z + radius + 0.02;
          }
        }
      }
    };

    const _sepCreatures: { root: THREE.Object3D; pos: THREE.Vector3; radius: number; halfH: number; isCompanion?: boolean }[] = [];
    const separateDynamicCreatures = () => {
      _sepCreatures.length = 0;
      const compScale = Number(companionRig.root.userData?.userScale) || 1.0;
      _sepCreatures.push({
        root: companionRig.root,
        pos: companionSwimPos,
        radius: 1.75 * compScale,
        halfH: 0.9 * compScale,
        isCompanion: true,
      });

      for (const wild of wildCreatures) {
        const wScale = Number(wild.rig.root.userData?.userScale) || 1.0;
        _sepCreatures.push({
          root: wild.rig.root,
          pos: wild.rig.root.position,
          radius: 1.65 * wScale,
          halfH: 0.85 * wScale,
        });
      }

      activeWorkersMap.forEach((worker) => {
        const wkScale = Number(worker.rig.root.userData?.userScale) || 1.0;
        _sepCreatures.push({
          root: worker.rig.root,
          pos: worker.rig.root.position,
          radius: 1.65 * wkScale,
          halfH: 0.85 * wkScale,
        });
      });

      for (let i = 0; i < _sepCreatures.length; i++) {
        for (let j = i + 1; j < _sepCreatures.length; j++) {
          const a = _sepCreatures[i];
          const b = _sepCreatures[j];
          if (Math.abs(a.pos.y - b.pos.y) >= a.halfH + b.halfH + 0.25) continue;
          const dx = b.pos.x - a.pos.x;
          const dz = b.pos.z - a.pos.z;
          const minSep = a.radius + b.radius;
          const distSq = dx * dx + dz * dz;
          if (distSq < minSep * minSep) {
            const dist = Math.sqrt(distSq) || 0.001;
            const overlap = (minSep - dist) * 0.5;
            const nx = dx / dist;
            const nz = dz / dist;
            a.pos.x -= nx * overlap;
            a.pos.z -= nz * overlap;
            b.pos.x += nx * overlap;
            b.pos.z += nz * overlap;
            a.root.position.copy(a.pos);
            b.root.position.copy(b.pos);
          }
        }
      }
    };
    // Ocean currents field: subtle constant force vector simulating oceanic drift
    const currents = new THREE.Vector3(
      DEFAULT_OCEAN_CURRENTS.x,
      DEFAULT_OCEAN_CURRENTS.y,
      DEFAULT_OCEAN_CURRENTS.z
    );
    const orcaCurrentOffset = new THREE.Vector3();
    const _zeroVec3 = new THREE.Vector3(0, 0, 0);
    const normMousePos = { x: 0, y: 0 };
    let lastPetTime = 0;

    // Gamepad action listener for camera reset
    const unsubGamepadActions = gamepadService.onAction((action) => {
      if (action === 'resetCamera') {
        camPitch = 0.08;
      }
    });

    // Whistle summon and heart emote animation state
    let summonUntil = 0;
    let heartAnimUntil = 0;
    let heartAnimStart = 0;
    let lastSummonTrigger = 0;
    let lastFeedTrigger = 0;

    // Multi-touch camera look tracking on right side of screen
    let touchLookId: number | null = null;
    let lastTouchLookX = 0;
    let lastTouchLookY = 0;

    const updateNormMouse = (clientX: number, clientY: number) => {
      const rect = domEl.getBoundingClientRect();
      const w = rect.width || window.innerWidth;
      const h = rect.height || window.innerHeight;
      normMousePos.x = ((clientX - rect.left) / w) * 2 - 1;
      normMousePos.y = -((clientY - rect.top) / h) * 2 + 1;
    };

    const handleTouchStart = (e: TouchEvent) => {
      const rect = domEl.getBoundingClientRect();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        updateNormMouse(t.clientX, t.clientY);
        if (t.clientX - rect.left > rect.width * 0.35 && touchLookId === null) {
          touchLookId = t.identifier;
          lastTouchLookX = t.clientX;
          lastTouchLookY = t.clientY;
        }
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        updateNormMouse(t.clientX, t.clientY);

        // Petting detection in Nintendogs mode
        if (propsRef.current.isNintendogsMode || performance.now() < summonUntil * 1000) {
          const now = performance.now();
          if (now - lastPetTime > 900) {
            lastPetTime = now;
            propsRef.current.onPetOreo?.();
            soundManager.playCuteCry();
            heartAnimStart = clock.getElapsedTime();
            heartAnimUntil = heartAnimStart + 3.0;
          }
        }

        if (t.identifier === touchLookId) {
          const dx = t.clientX - lastTouchLookX;
          const dy = t.clientY - lastTouchLookY;
          lastTouchLookX = t.clientX;
          lastTouchLookY = t.clientY;
          camYaw -= dx * 0.0055;
          camPitch = Math.max(-0.6, Math.min(0.65, camPitch - dy * 0.0055));
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === touchLookId) {
          touchLookId = null;
        }
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0 || e.button === 2) {
        isMouseDown = true;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        updateNormMouse(e.clientX, e.clientY);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      updateNormMouse(e.clientX, e.clientY);

      // Petting detection on mouse drag in Nintendogs mode
      if (isMouseDown && (propsRef.current.isNintendogsMode || performance.now() < summonUntil * 1000)) {
        const now = performance.now();
        if (now - lastPetTime > 850) {
          lastPetTime = now;
          propsRef.current.onPetOreo?.();
          soundManager.playCuteCry();
          heartAnimStart = clock.getElapsedTime();
          heartAnimUntil = heartAnimStart + 3.0;
        }
      }

      if (
        isMouseDown &&
        (propsRef.current.controlScheme === 'minecraft' || propsRef.current.isExploreWalkMode) &&
        !propsRef.current.battleState?.active &&
        !propsRef.current.isNintendogsMode
      ) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        camYaw -= dx * 0.0045;
        camPitch = Math.max(-0.55, Math.min(0.75, camPitch - dy * 0.0045));
      }
    };

    const handleMouseUp = () => {
      isMouseDown = false;
    };

    domEl.addEventListener('touchstart', handleTouchStart, { passive: true });
    domEl.addEventListener('touchmove', handleTouchMove, { passive: true });
    domEl.addEventListener('touchend', handleTouchEnd);
    domEl.addEventListener('touchcancel', handleTouchEnd);
    domEl.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    // 13. Animation & Render Loop
    let clock = new THREE.Clock();
    let frameId = 0;
    let isDisposed = false;
    let orcaOrbitAngle = 0;

    function afterDraw(cb: () => void) {
      if (isDisposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext | null;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(() => {
          if (!isDisposed) cb();
        }, 70);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(() => {
          if (!isDisposed) cb();
        }, 70);
        return;
      }
      gl.flush();
      const poll = () => {
        if (isDisposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(() => {
            if (!isDisposed) cb();
          }, 70);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    // Socio-economic dialogue triggers state
    let currentGazeCreatureId: string | null = null;
    let gazeAccumulatedSeconds = 0;
    let lastGazeSpeechTimestamp = 0;
    const lastHitboxPassMap = new Map<string, number>();
    const lastWhaleCollisionMap = new Map<string, number>();
    const centerScreenCoords = new THREE.Vector2(0, 0);
    const centerRaycaster = new THREE.Raycaster();
    let tickFrameCounter = 0;

    let lastAppliedRenderMode: ViewportRenderMode = 'lit';
    let lastAppliedQualityPreset: GraphicsQualityPreset | null = null;
    const wireframeToggledMaterials = new Set<THREE.Material & { wireframe?: boolean }>();
    let statsTimerAccum = 0;
    let statsFramesAccum = 0;
    let wasBattling = false;
    let battleStartTime = -1;
    let wasBattleStatusIntro = false;
    const _bgColor = new THREE.Color(0x041428);
    const _moveForward = new THREE.Vector3();
    const _moveRight = new THREE.Vector3();
    const _moveVec = new THREE.Vector3();
    const _camTarget = new THREE.Vector3();
    const _followOffset = new THREE.Vector3();
    scene.background = _bgColor;

    const tick = () => {
      if (isDisposed) return;
      const delta = clock.getDelta();
      const safeDelta = Math.min(delta, 0.1);
      const time = clock.getElapsedTime();
      tickFrameCounter++;
      const curSpeed = propsRef.current.swimSpeed;
      const isRave = propsRef.current.isRaveParty;
      const tod = propsRef.current.timeOfDay || 'midday';
      const bState = propsRef.current.battleState;
      const isBattling = !!(bState && bState.active && bState.enemy);
      const scheme = propsRef.current.controlScheme || 'minecraft';
      const renderMode = propsRef.current.viewportRenderMode || 'lit';
      const qualityPreset = propsRef.current.graphicsQuality || 'high';

      if (qualityPreset !== lastAppliedQualityPreset) {
        lastAppliedQualityPreset = qualityPreset;
        const targetDpr = isSoftwareGl
          ? 1
          : qualityPreset === 'performance'
          ? 1
          : qualityPreset === 'high'
          ? Math.min(window.devicePixelRatio, 1.25)
          : Math.min(window.devicePixelRatio, 1.5);
        renderer.setPixelRatio(targetDpr);
        if (composer) {
          composer.setPixelRatio(targetDpr);
        }
        const cw = container ? container.clientWidth || window.innerWidth : window.innerWidth;
        const ch = container ? container.clientHeight || window.innerHeight : window.innerHeight;
        renderer.setSize(cw, ch);
        if (composer) composer.setSize(cw, ch);
        sunLight.castShadow = !isSoftwareGl && qualityPreset !== 'performance';
      }

      // Sync ocean currents vector field (default zero = calm still water)
      const activeCurrentsCfg = propsRef.current.currents || DEFAULT_OCEAN_CURRENTS;
      currents.set(activeCurrentsCfg.x, activeCurrentsCfg.y, activeCurrentsCfg.z);
      const hasCurrents = currents.lengthSq() > 0.00001;

      // Update caustic pattern gently only if currents active; calm static pattern otherwise
      if (hasCurrents) {
        causticUniforms.uCausticPhase.value = time * 1.1;
      }

      // Time-of-day dynamic atmospheric lighting & sky dome (zero-GC _bgColor update)
      if (tod === 'morning') {
        _bgColor.setHex(0x064e3b);
        skyUniforms.uTopColor.value.setHex(0x10b981);
        skyUniforms.uHorizonColor.value.setHex(0x064e3b);
        skyUniforms.uBottomColor.value.setHex(0x022c22);
        ambientLight.color.setHex(0x10b981);
        sunLight.color.setHex(0xfde68a);
        rimLight.color.setHex(0x6ee7b7);
        godRayMat.color.setHex(0xfef08a);
        godRayMat.opacity = 0.05;
        causticUniforms.uCausticColor.value.setHex(0xa7f3d0);
        causticUniforms.uCausticStrength.value = 0.24;
      } else if (tod === 'sunset') {
        _bgColor.setHex(0x311308);
        skyUniforms.uTopColor.value.setHex(0x9a3412);
        skyUniforms.uHorizonColor.value.setHex(0x311308);
        skyUniforms.uBottomColor.value.setHex(0x140804);
        ambientLight.color.setHex(0x9a3412);
        sunLight.color.setHex(0xf97316);
        rimLight.color.setHex(0xfdba74);
        godRayMat.color.setHex(0xfb923c);
        godRayMat.opacity = 0.04;
        causticUniforms.uCausticColor.value.setHex(0xfdba74);
        causticUniforms.uCausticStrength.value = 0.20;
      } else if (tod === 'night') {
        _bgColor.setHex(0x020617);
        skyUniforms.uTopColor.value.setHex(0x0f172a);
        skyUniforms.uHorizonColor.value.setHex(0x020617);
        skyUniforms.uBottomColor.value.setHex(0x01030a);
        ambientLight.color.setHex(0x0f172a);
        sunLight.color.setHex(0x818cf8);
        rimLight.color.setHex(0x6366f1);
        godRayMat.color.setHex(0x818cf8);
        godRayMat.opacity = 0.02;
        causticUniforms.uCausticColor.value.setHex(0x6366f1);
        causticUniforms.uCausticStrength.value = 0.08;
      } else {
        _bgColor.setHex(0x041428);
        skyUniforms.uTopColor.value.setHex(0x0c4a6e);
        skyUniforms.uHorizonColor.value.setHex(0x041b33);
        skyUniforms.uBottomColor.value.setHex(0x020916);
        ambientLight.color.setHex(0x1b3a5e);
        sunLight.color.setHex(0xe0f2fe);
        rimLight.color.setHex(0x38bdf8);
        godRayMat.color.setHex(0xbae6fd);
        godRayMat.opacity = 0.04;
        causticUniforms.uCausticColor.value.setHex(0x7dd3fc);
        causticUniforms.uCausticStrength.value = 0.22;
      }

      // UE5 Viewport Shading Modes (Lit / Unlit / Wireframe)
      if (renderMode === 'unlit') {
        ambientLight.intensity = 3.6;
        hemiLight.intensity = 2.0;
        sunLight.intensity = 0.35;
        rimLight.intensity = 0.2;
      } else {
        ambientLight.intensity = 1.75;
        hemiLight.intensity = 1.65;
        sunLight.intensity = 3.0;
        rimLight.intensity = 1.15;
      }

      if (renderMode === 'wireframe' || lastAppliedRenderMode === 'wireframe') {
        if (renderMode === 'wireframe') {
          scene.traverse((obj) => {
            if (obj === skyDomeMesh || obj === godRaysGroup || obj.parent === godRaysGroup) return;
            if ((obj as THREE.Mesh).isMesh) {
              const m = (obj as THREE.Mesh).material;
              const mats = Array.isArray(m) ? m : [m];
              mats.forEach((mat: any) => {
                if (mat && typeof mat.wireframe === 'boolean' && !mat.wireframe) {
                  mat.wireframe = true;
                  wireframeToggledMaterials.add(mat);
                }
              });
            }
          });
        } else if (wireframeToggledMaterials.size > 0) {
          wireframeToggledMaterials.forEach((mat: any) => {
            mat.wireframe = false;
          });
          wireframeToggledMaterials.clear();
        }
        lastAppliedRenderMode = renderMode;
      }

      // Rave party strobe lighting effect (Rainbow Disco Club)
      if (isRave) {
        const strobeHue = (time * 4.0) % 1;
        strobeLight.color.setHSL(strobeHue, 1.0, 0.65);
        strobeLight.intensity = 24.0 + Math.sin(time * 35.0) * 14.0;

        // Rainbow flashing background
        const bgHue = (time * 2.0) % 1;
        _bgColor.setHSL(bgHue, 0.85, 0.14);
        skyUniforms.uTopColor.value.setHSL(bgHue, 0.85, 0.22);
        skyUniforms.uHorizonColor.value.setHSL(bgHue, 0.85, 0.12);
        ambientLight.color.setHSL(strobeHue, 0.9, 0.45);
        sunLight.color.setHSL((strobeHue + 0.35) % 1, 1.0, 0.7);
        if (bloomPass) bloomPass.strength = 0.42;
      } else {
        strobeLight.intensity = 0;
        if (bloomPass) bloomPass.strength = 0.18;
      }

      godRaysGroup.visible = renderMode !== 'wireframe' && qualityPreset !== 'performance';

      if (companionRig.creatureType !== propsRef.current.companionType) {
        updateCompanionRig(propsRef.current.companionType);
      }

      // ============================================
      // 1. POKÉMON-STYLE 3D BATTLE ARENA STAGING
      // ============================================
      if (isBattling && bState && bState.enemy) {
        controls.enabled = false;

        // Detect new battle start or re-entering dramatic intro
        if (!wasBattling || (bState.status === 'intro' && !wasBattleStatusIntro)) {
          battleStartTime = time;
        }
        wasBattling = true;
        wasBattleStatusIntro = bState.status === 'intro';

        const introT = battleStartTime >= 0 ? Math.max(0, time - battleStartTime) : 99;
        const isIntroActive = bState.status === 'intro' && introT < 3.4;

        // Ensure opponent rig matches battle enemy
        if (!activeBattleRig || lastBattleEnemyId !== bState.enemy.id) {
          while (battleOpponentGroup.children.length > 0) {
            battleOpponentGroup.remove(battleOpponentGroup.children[0]);
          }
          activeBattleRig = createWildRigHelper(bState.enemy.type, bState.enemy.name);
          battleOpponentGroup.add(activeBattleRig.root);
          lastBattleEnemyId = bState.enemy.id;
        }

        // Fixed opposing coordinates (Pokémon duel arena)
        const pBase = new THREE.Vector3(-4.5, 0.1, 3.5);
        const oBase = new THREE.Vector3(4.5, 0.5, -2.5);
        const playerCmdPos = new THREE.Vector3(-6.8, 0.35, 4.8);

        // Preserve user's configured scale on companion whale
        const compTargetType = propsRef.current.companionType as ModelTarget;
        const compUserScale =
          Number(companionRig.root.userData.userScale) ||
          THREE.MathUtils.clamp(propsRef.current.customModels?.[compTargetType]?.scale ?? 1.0, 0.05, 12.0);
        const compBaseRootScale = companionRig.isCustomModel
          ? compUserScale / Math.max(0.01, Number(companionRig.root.userData.bakedUserScale) || 1.0)
          : compUserScale;

        // Dramatic Player Commander Entry & Summon Pose Sequence
        explorerRig.root.visible = true;
        const playerStartPos = new THREE.Vector3(-10.8, 1.8, 9.4);
        const curPlayerPos = playerCmdPos.clone();
        let playerCue: 'none' | 'summon' | 'command' | 'cheer' = 'command';

        if (isIntroActive) {
          const entryEase = 1 - Math.pow(1 - Math.min(1, introT / 1.1), 3);
          curPlayerPos.lerpVectors(playerStartPos, playerCmdPos, entryEase);
          curPlayerPos.y += Math.sin(introT * 3.8) * 0.1;
          playerCue = introT < 0.32 ? 'command' : introT < 2.75 ? 'summon' : 'command';
        } else {
          curPlayerPos.y += Math.sin(time * 2.2) * 0.08;
          if (bState.status === 'victory') {
            playerCue = 'cheer';
          } else if (bState.animAction === 'player_attack') {
            playerCue = 'summon';
          } else {
            playerCue = 'command';
          }
        }

        explorerRig.root.position.copy(curPlayerPos);
        explorerRig.root.rotation.y = Math.atan2(oBase.x - curPlayerPos.x, oBase.z - curPlayerPos.z);
        explorerRig.updatePose(time * 2.4, 0, false, false, 0, time, false, playerCue);

        // Summon Aura Ring around companion during dramatic presentation
        if (isIntroActive && introT >= 0.3 && introT <= 2.65) {
          const ringNorm = THREE.MathUtils.clamp((introT - 0.3) / 2.35, 0, 1);
          battleSummonRing.visible = true;
          battleSummonRing.position.set(pBase.x, pBase.y - 1.15, pBase.z);
          const ringScale = 0.65 + Math.sin(ringNorm * Math.PI) * 2.1;
          battleSummonRing.scale.setScalar(ringScale);
          battleSummonRing.rotation.z = time * 2.8;
          battleSummonRingMat.opacity = Math.sin(ringNorm * Math.PI) * 0.88;
        } else {
          battleSummonRing.visible = false;
        }

        // Move & presentation animations for Companion + Wild Opponent
        const pPos = pBase.clone();
        const oPos = oBase.clone();
        let whaleSpeedMult = 0.8;
        let whaleRoll = 0;
        let whalePitch = 0;
        let whaleScaleMult = 1.0;

        if (isIntroActive) {
          // Wild opponent sweeps into the opposite duel slot
          const enemyEase = 1 - Math.pow(1 - Math.min(1, introT / 1.8), 3);
          oPos.lerpVectors(new THREE.Vector3(8.4, 1.8, -6.8), oBase, enemyEase);

          if (introT < 0.8) {
            // Whale surges upward from the depths as player summons
            const emergeT = Math.pow(introT / 0.8, 2);
            pPos.lerpVectors(new THREE.Vector3(pBase.x - 0.6, pBase.y - 3.0, pBase.z + 1.4), pBase, emergeT);
            whaleScaleMult = 0.55 + 0.45 * emergeT;
            whaleSpeedMult = 1.8;
          } else {
            // Grand Whale Presentation: parabolic breach arc + 360° barrel-roll + proud chest pitch-up
            const presT = THREE.MathUtils.clamp((introT - 0.8) / 1.95, 0, 1);
            const breachArc = Math.sin(presT * Math.PI);
            pPos.y += breachArc * 2.65;
            whaleRoll = presT * Math.PI * 2;
            whalePitch = -breachArc * 0.34;
            whaleScaleMult = 1 + breachArc * 0.16;
            whaleSpeedMult = 2.6;
          }
        } else if (bState.animAction === 'player_attack') {
          // Lunge towards opponent
          pPos.addScaledVector(oBase.clone().sub(pBase), 0.38);
        } else if (bState.animAction === 'enemy_attack') {
          // Lunge towards player
          oPos.addScaledVector(pBase.clone().sub(oBase), 0.38);
        }

        // Aqua Barrier guard dome
        if (bState.animAction === 'player_guard') {
          shieldMesh.visible = true;
          shieldMesh.position.copy(pPos);
          (shieldMesh.material as THREE.MeshStandardMaterial).opacity = 0.55 + Math.sin(time * 12) * 0.15;
        } else {
          shieldMesh.visible = false;
        }

        // Position companion & opponent in Pokémon duel arena and preserve user scale
        companionRig.root.position.copy(pPos);
        companionRig.root.scale.setScalar(compBaseRootScale * whaleScaleMult);
        activeBattleRig.root.position.copy(oPos);

        // Update swimming/idle animations first so they cannot overwrite orientation
        companionRig.updateAnimation(time, whaleSpeedMult);
        activeBattleRig.updateAnimation(time, 0.8);

        // 1. Orient companion so its face points directly at the opponent (+ presentation roll/pitch)
        if (companionRig.isCustomModel || companionRig.innerMesh) {
          companionRig.root.lookAt(oPos);
          const companionConfig = propsRef.current.customModels[propsRef.current.companionType as ModelTarget];
          if (companionRig.isCustomModel) {
            companionRig.setRotationYOffset?.(0);
          }
          const rotOffset = companionConfig?.rotationY !== undefined && companionConfig.rotationY !== 0
            ? (companionConfig.rotationY * Math.PI) / 180
            : Math.PI / 2;
          if (companionRig.innerMesh) {
            companionRig.innerMesh.rotation.y = rotOffset;
          }
        } else {
          companionRig.root.lookAt(oPos);
          companionRig.root.rotateY(Math.PI);
        }

        if (whalePitch !== 0) {
          companionRig.root.rotateX(whalePitch);
        }
        if (whaleRoll !== 0) {
          companionRig.root.rotateZ(whaleRoll);
        }

        // 2. Orient opponent so its face points directly at the companion
        if (activeBattleRig.isCustomModel || activeBattleRig.innerMesh) {
          activeBattleRig.root.lookAt(pPos);
          const enemyConfig = propsRef.current.customModels[bState.enemy.type as ModelTarget];
          if (activeBattleRig.isCustomModel) {
            activeBattleRig.setRotationYOffset?.(0);
          }
          const enemyRotOffset = enemyConfig?.rotationY !== undefined && enemyConfig.rotationY !== 0
            ? (enemyConfig.rotationY * Math.PI) / 180
            : Math.PI / 2;
          if (activeBattleRig.innerMesh) {
            activeBattleRig.innerMesh.rotation.y = enemyRotOffset;
          }
        } else {
          activeBattleRig.root.lookAt(pPos);
          activeBattleRig.root.rotateY(Math.PI);
        }

        // Hide companion and opponent 3D generic nameplates during battle so HP UI replaces it
        if (companionRig.nameSprite) {
          companionRig.nameSprite.visible = false;
        }
        if (activeBattleRig && activeBattleRig.nameSprite) {
          activeBattleRig.nameSprite.visible = false;
        }

        // Project player companion's 3D position (above the Orca) to 2D screen coordinates
        const playerAnchor3D = pPos.clone().add(new THREE.Vector3(0, 2.7, 0));
        const projected = playerAnchor3D.project(camera);
        if (projected.z < 1) {
          const w = container ? container.clientWidth : window.innerWidth;
          const h = container ? container.clientHeight : window.innerHeight;
          const sx = (projected.x * 0.5 + 0.5) * w;
          const sy = (-projected.y * 0.5 + 0.5) * h;
          if (propsRef.current.onPlayerBattleScreenPosChange) {
            propsRef.current.onPlayerBattleScreenPosChange({ x: Math.round(sx), y: Math.round(sy) });
          }
        }

        // Cinematic 2-beat intro camera sweep -> Pokémon over-the-shoulder duel perspective camera
        const duelCamPos = new THREE.Vector3(-11.6, 2.7, 12.2);
        const duelLookTarget = new THREE.Vector3(-0.6, 0.4, 0.6);

        if (isIntroActive && introT < 1.15) {
          const stage1Cam = new THREE.Vector3(-10.2, 1.5, 8.8);
          const stage1Look = curPlayerPos.clone().add(new THREE.Vector3(0.6, 0.9, -0.8));
          camera.position.lerp(stage1Cam, 0.14);
          camera.lookAt(stage1Look);
        } else if (isIntroActive && introT < 2.65) {
          const stage2Cam = new THREE.Vector3(-10.4, 2.1, 10.6);
          const stage2Look = pPos.clone().lerp(curPlayerPos, 0.25).add(new THREE.Vector3(0.4, 0.6, -0.4));
          camera.position.lerp(stage2Cam, 0.12);
          camera.lookAt(stage2Look);
        } else {
          camera.position.lerp(duelCamPos, 0.08);
          camera.lookAt(duelLookTarget);
        }
      } else {
        if (wasBattling) {
          applyAnimalTransform(companionRig, propsRef.current.companionType as ModelTarget);
        }
        wasBattling = false;
        wasBattleStatusIntro = false;
        battleSummonRing.visible = false;

        if (propsRef.current.onPlayerBattleScreenPosChange) {
          propsRef.current.onPlayerBattleScreenPosChange(null);
        }

        // Clean up battle opponent if battle ended
        if (activeBattleRig) {
          while (battleOpponentGroup.children.length > 0) {
            battleOpponentGroup.remove(battleOpponentGroup.children[0]);
          }
          activeBattleRig = null;
          lastBattleEnemyId = null;
        }
        shieldMesh.visible = false;

        // ============================================
        // 2. EXPLORATION SWIMMING (MINECRAFT vs ORBIT)
        // ============================================

        const isNintendogsActive = propsRef.current.isNintendogsMode || (time < summonUntil);

        // Check Whistle Summon & Feeding Heart triggers
        if (propsRef.current.summonTrigger && propsRef.current.summonTrigger !== lastSummonTrigger) {
          lastSummonTrigger = propsRef.current.summonTrigger;
          summonUntil = time + 14.0;
          heartAnimStart = time;
          heartAnimUntil = time + 6.0;
        }

        if (propsRef.current.feedHeartTrigger && propsRef.current.feedHeartTrigger !== lastFeedTrigger) {
          lastFeedTrigger = propsRef.current.feedHeartTrigger;
          heartAnimStart = time;
          heartAnimUntil = time + 4.5;
        }

        // Animate floating heart emote above the whale
        if (time < heartAnimUntil) {
          const hElapsed = time - heartAnimStart;
          const hDur = Math.max(0.1, heartAnimUntil - heartAnimStart);
          const hProg = Math.min(1, hElapsed / hDur);
          const pop = Math.min(1, hElapsed * 4.0);
          const bounce = pop * (1 + 0.25 * Math.sin(time * 9));
          heartSprite.position.set(0, 3.2 + hElapsed * 0.45, 0);
          heartSprite.scale.set(2.8 * bounce, 2.8 * bounce, 1);
          (heartSprite.material as THREE.SpriteMaterial).opacity = hProg > 0.75 ? (1 - hProg) / 0.25 : 1.0;
          heartSprite.visible = true;
        } else {
          heartSprite.visible = false;
        }

        // ============================================
        // 2. NINTENDOGS CLOSE-UP SCREEN MODE vs NORMAL
        // ============================================
        if (isNintendogsActive) {
          // Dynamic studio lighting boost for vibrant close-up illumination
          cameraHeadlight.intensity = 5.0;
          cameraSpotLight.intensity = 5.5;
          cameraFillLight.intensity = 3.5;
          companionFillLight.intensity = 3.0;

          // In Nintendogs screen mode: HIDE the nameplate so Oreo's face is unobstructed!
          if (companionRig.nameSprite) {
            companionRig.nameSprite.visible = false;
          }

          // Target is centered right in front of the camera, ~3.3 units away
          const camDir = new THREE.Vector3();
          camera.getWorldDirection(camDir);
          const targetFront = camera.position.clone().addScaledVector(camDir, 3.3);
          targetFront.y = Math.max(-4.5, Math.min(9.5, targetFront.y));

          companionSwimPos.lerp(targetFront, delta * 4.2);
          companionRig.root.position.copy(companionSwimPos);

          // 1. Make the main object point directly at the camera
          companionRig.root.lookAt(camera.position);

          // 2. Align the inner mesh so the companion faces the screen cleanly
          const innerMesh = companionRig.innerMesh || companionRig.modelWrapper?.children[0];
          if (innerMesh) {
            const customConfig = propsRef.current.customModels[propsRef.current.companionType as ModelTarget];
            if (companionRig.isCustomModel) {
              companionRig.setRotationYOffset?.(0);
            }
            const rotOffset = customConfig?.rotationY !== undefined && customConfig.rotationY !== 0
              ? (customConfig.rotationY * Math.PI) / 180
              : Math.PI / 2;
            innerMesh.rotation.y = rotOffset;
          }

          // Head tilt towards mouse / touch position (Nintendogs cursor-following)
          const gp = gamepadService.getLiveState();
          if (gp.connected) {
            normMousePos.x = THREE.MathUtils.clamp(normMousePos.x - gp.lookYaw * delta * 0.4, -1, 1);
            normMousePos.y = THREE.MathUtils.clamp(normMousePos.y + gp.lookPitch * delta * 0.4, -1, 1);
          }

          const tiltX = (normMousePos.y * 0.22) + Math.sin(time * 3.5) * 0.06;
          const tiltZ = (-normMousePos.x * 0.22) + Math.sin(time * 2.0) * 0.06;
          companionRig.root.rotation.x = THREE.MathUtils.lerp(companionRig.root.rotation.x, tiltX, 0.12);
          companionRig.root.rotation.z = THREE.MathUtils.lerp(companionRig.root.rotation.z, tiltZ, 0.12);

          // Gentle bobbing and playful flipper motion
          companionRig.updateAnimation(time, 1.2);
        } else {
          // Normal mode exploration lighting
          cameraHeadlight.intensity = 2.8;
          cameraSpotLight.intensity = 2.5;
          cameraFillLight.intensity = 1.8;
          companionFillLight.intensity = 2.0;

          // Restore normal swimming inner mesh heading (without double-rotating custom rigs)
          const customConfig = propsRef.current.customModels[propsRef.current.companionType as ModelTarget];
          if (companionRig.isCustomModel) {
            if (companionRig.innerMesh) {
              companionRig.innerMesh.rotation.y = 0;
            }
            companionRig.setRotationYOffset?.(customConfig?.rotationY || 0);
          } else {
            const innerMesh = companionRig.innerMesh || companionRig.modelWrapper?.children[0];
            if (innerMesh) {
              innerMesh.rotation.y = ((customConfig?.rotationY || 0) * Math.PI) / 180;
            }
          }

          // Normal mode: Respect user's showNameplates setting
          if (companionRig.nameSprite) {
            companionRig.nameSprite.visible = propsRef.current.showNameplates !== false;
          }

          const isExploreMode = !!propsRef.current.isExploreWalkMode;
          if (isExploreMode) {
            // Transition into Third-Person Seafloor Explore Mode near current camera XZ
            if (!wasExploreWalkMode) {
              wasExploreWalkMode = true;
              explorerPos.x = THREE.MathUtils.clamp(camera.position.x, -44, 44);
              explorerPos.z = THREE.MathUtils.clamp(camera.position.z, -44, 44);
              const entryScale = THREE.MathUtils.clamp(
                propsRef.current.customModels?.['player']?.scale ?? 1.0,
                0.2,
                6.0
              );
              explorerPos.y = sampleSolidSupport(
                explorerPos.x,
                explorerPos.z,
                20,
                0.48 * entryScale,
                false
              ).supportY;
              explorerVelY = 0;
              isExplorerGrounded = true;
              lastStandingCreature = null;
              prevSpaceHeld = !!keysPressed['Space'];
              lastJumpPressMs = 0;
              lastPropExplorerSwimming = !!propsRef.current.isExplorerSwimming;
              explorerSwimming = lastPropExplorerSwimming;
              camPitch = Math.max(0.08, Math.min(0.45, camPitch));
            }
            controls.enabled = false;
            explorerRig.root.visible = true;

            // Sync external React HUD toggle for 3rd-person Swim Mode
            const propSwimming = !!propsRef.current.isExplorerSwimming;
            if (propSwimming !== lastPropExplorerSwimming) {
              lastPropExplorerSwimming = propSwimming;
              explorerSwimming = propSwimming;
              if (explorerSwimming) {
                const curSupport = sampleSolidSupport(
                  explorerPos.x,
                  explorerPos.z,
                  explorerPos.y + 0.85,
                  0.48,
                  true
                );
                explorerPos.y = Math.max(explorerPos.y, curSupport.supportY + 0.65);
                explorerVelY = Math.max(explorerVelY, 4.4);
                isExplorerGrounded = false;
                lastStandingCreature = null;
                soundManager.playBubble();
              } else {
                soundManager.playSplash();
              }
            }

            // Movement inputs (WASD, Arrows, Mobile D-Pad, Xbox Left Stick)
            let kx = 0;
            let kz = 0;
            if (keysPressed['KeyW'] || keysPressed['ArrowUp']) kz -= 1;
            if (keysPressed['KeyS'] || keysPressed['ArrowDown']) kz += 1;
            if (keysPressed['KeyA'] || keysPressed['ArrowLeft']) kx -= 1;
            if (keysPressed['KeyD'] || keysPressed['ArrowRight']) kx += 1;

            const mVec = propsRef.current.mobileMoveVector || { x: 0, y: 0, z: 0 };
            kx += mVec.x;
            kz += mVec.z;

            const gp = gamepadService.getLiveState();
            if (gp.connected) {
              kx += gp.moveX;
              kz += gp.moveZ;
              camYaw += gp.lookYaw * safeDelta;
              camPitch = Math.max(-0.35, Math.min(0.75, camPitch + gp.lookPitch * safeDelta));
            }

            const isSprinting = !!(
              keysPressed['ShiftLeft'] ||
              keysPressed['ShiftRight'] ||
              propsRef.current.isExplorerSprinting ||
              gp.sprint
            );

            _moveForward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
            _moveRight.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
            _moveVec
              .set(0, 0, 0)
              .addScaledVector(_moveForward, -kz)
              .addScaledVector(_moveRight, kx);

            const playerScaleFactor = THREE.MathUtils.clamp(
              propsRef.current.customModels?.['player']?.scale ?? 1.0,
              0.2,
              6.0
            );
            const playerFootRadius = 0.48 * playerScaleFactor;

            // Carry explorer smoothly when standing atop a moving solid whale/creature
            if (lastStandingCreature && lastStandingCreature.parent && !explorerSwimming && isExplorerGrounded) {
              explorerPos.x += lastStandingCreature.position.x - lastStandingCreaturePos.x;
              explorerPos.z += lastStandingCreature.position.z - lastStandingCreaturePos.z;
            } else if (lastStandingCreature && !lastStandingCreature.parent) {
              lastStandingCreature = null;
            }

            const prevFootY = explorerPos.y;
            const speedMult = Math.max(0.55, curSpeed * 1.15);
            const moveMag = Math.min(1, _moveVec.length());
            if (moveMag > 0.01) {
              _moveVec.normalize();
              const baseHorizSpeed = explorerSwimming
                ? isSprinting
                  ? 13.6
                  : 7.8
                : isSprinting
                ? 12.2
                : 6.0;
              explorerPos.x += _moveVec.x * baseHorizSpeed * speedMult * safeDelta;
              explorerPos.z += _moveVec.z * baseHorizSpeed * speedMult * safeDelta;
              explorerPos.x = THREE.MathUtils.clamp(explorerPos.x, -48, 48);
              explorerPos.z = THREE.MathUtils.clamp(explorerPos.z, -48, 48);

              // Smoothly turn explorer character to face movement vector
              const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
              let diff = targetYaw - explorerYaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              explorerYaw += diff * Math.min(1, safeDelta * 12);
            }

            // Solid Horizontal Wall/Body Push-Out (keeps explorer from clipping inside houses, ships, rocks, or whales)
            explorerVelY = resolveExplorerSolidCollisions(
              explorerPos,
              prevFootY,
              playerScaleFactor,
              explorerSwimming,
              explorerVelY
            );

            // Rising-edge jump inputs (Space, Mobile Jump, Xbox A, HUD jump trigger)
            const spaceHeld = !!keysPressed['Space'];
            const spaceJustPressed = spaceHeld && !prevSpaceHeld;
            prevSpaceHeld = spaceHeld;

            const mobileJumpHeld = mVec.y > 0.4;
            const gamepadJumpHeld = !!(gp.connected && gp.buttonsDown[0]);
            const triggerJumpProp =
              propsRef.current.explorerJumpTrigger !== undefined &&
              propsRef.current.explorerJumpTrigger !== lastExplorerJumpTrigger;
            if (propsRef.current.explorerJumpTrigger !== undefined) {
              lastExplorerJumpTrigger = propsRef.current.explorerJumpTrigger;
            }

            const wantJumpEdge =
              spaceJustPressed ||
              (mobileJumpHeld && !prevMobileJumpHeld) ||
              (gamepadJumpHeld && !prevGamepadJumpHeld) ||
              triggerJumpProp;
            prevMobileJumpHeld = mobileJumpHeld;
            prevGamepadJumpHeld = gamepadJumpHeld;

            const nowMs = performance.now();
            if (wantJumpEdge && !explorerSwimming) {
              const isDoubleJump = !isExplorerGrounded || nowMs - lastJumpPressMs < 450;
              lastJumpPressMs = nowMs;
              if (isDoubleJump) {
                setExplorerSwimmingState(true);
                const curSupport = sampleSolidSupport(
                  explorerPos.x,
                  explorerPos.z,
                  explorerPos.y + 0.85 * playerScaleFactor,
                  playerFootRadius
                );
                explorerPos.y = Math.max(explorerPos.y, curSupport.supportY + 0.65);
                explorerVelY = Math.max(explorerVelY, 5.2);
                isExplorerGrounded = false;
                lastStandingCreature = null;
                soundManager.playBubble();
              } else if (isExplorerGrounded) {
                explorerVelY = 10.6;
                isExplorerGrounded = false;
                lastStandingCreature = null;
                soundManager.playBubble();
              }
            }

            if (explorerSwimming) {
              // 3D Underwater Swimming Buoyancy Physics (Space/Up ascend, C/Ctrl/Down dive)
              let swimVerticalInput = 0;
              if (spaceHeld || mVec.y > 0.25 || gamepadJumpHeld) swimVerticalInput += 1;
              if (
                keysPressed['KeyC'] ||
                keysPressed['ControlLeft'] ||
                keysPressed['ControlRight'] ||
                mVec.y < -0.25 ||
                !!(gp.connected && gp.buttonsDown[1])
              ) {
                swimVerticalInput -= 1;
              }
              const targetSwimVelY = swimVerticalInput * (isSprinting ? 7.8 : 5.4) * speedMult;
              explorerVelY = THREE.MathUtils.lerp(explorerVelY, targetSwimVelY, Math.min(1, safeDelta * 6.5));
              explorerPos.y += explorerVelY * safeDelta;

              // Ceiling & floor solid surfaces while swimming
              explorerVelY = resolveExplorerSolidCollisions(
                explorerPos,
                explorerPos.y,
                playerScaleFactor,
                true,
                explorerVelY
              );

              const { supportY } = sampleSolidSupport(
                explorerPos.x,
                explorerPos.z,
                explorerPos.y + 0.55 * playerScaleFactor,
                playerFootRadius
              );
              const minSwimY = supportY + 0.5;
              if (explorerPos.y < minSwimY) {
                explorerPos.y = minSwimY;
                explorerVelY = Math.max(0, explorerVelY);
              } else if (explorerPos.y > 10.5) {
                explorerPos.y = 10.5;
                explorerVelY = Math.min(0, explorerVelY);
              }
              isExplorerGrounded = false;
              lastStandingCreature = null;
            } else {
              // Underwater Gravity & Solid Surface / Seabed Collision (walk on platforms, roofs, shipwrecks, rocks & whales)
              const prevBeforeFallY = explorerPos.y;
              explorerVelY -= 21.5 * safeDelta;
              explorerPos.y += explorerVelY * safeDelta;

              // Ceiling clearance when jumping upward under overhangs
              if (explorerVelY > 0) {
                explorerVelY = resolveExplorerSolidCollisions(
                  explorerPos,
                  prevBeforeFallY,
                  playerScaleFactor,
                  false,
                  explorerVelY
                );
              }

              const stepUpLimit = Math.max(0.8, 0.78 * playerScaleFactor);
              const castStartFootY = Math.max(prevBeforeFallY, explorerPos.y) + stepUpLimit;
              const { supportY, supportCreature } = sampleSolidSupport(
                explorerPos.x,
                explorerPos.z,
                castStartFootY,
                playerFootRadius,
                true
              );

              if (explorerPos.y <= supportY + (isExplorerGrounded ? 0.25 : 0.04) && explorerVelY <= 0.1) {
                explorerPos.y = supportY;
                explorerVelY = 0;
                isExplorerGrounded = true;
                lastStandingCreature = supportCreature;
                if (supportCreature) {
                  lastStandingCreaturePos.copy(supportCreature.position);
                }
              } else if (explorerPos.y <= supportY) {
                explorerPos.y = supportY;
                explorerVelY = Math.max(0, explorerVelY);
                isExplorerGrounded = true;
                lastStandingCreature = supportCreature;
                if (supportCreature) {
                  lastStandingCreaturePos.copy(supportCreature.position);
                }
              } else {
                isExplorerGrounded = false;
                lastStandingCreature = null;
              }
            }

            // Update Explorer 3D Transform & Pose Animation
            explorerRig.root.position.copy(explorerPos);
            explorerRig.root.rotation.y = explorerYaw;
            if (!explorerSwimming && moveMag > 0.05 && isExplorerGrounded) {
              explorerWalkPhase += safeDelta * (isSprinting ? 14.5 : 9.2) * moveMag;
            }
            explorerRig.updatePose(
              explorerWalkPhase,
              moveMag,
              isSprinting,
              isExplorerGrounded,
              explorerVelY,
              time,
              explorerSwimming
            );

            // Third-Person Over-the-Shoulder Camera Orbiting Explorer
            const camDist = 6.8 * Math.max(1.0, Math.sqrt(playerScaleFactor));
            const horizDist = camDist * Math.cos(camPitch);
            const camOffsetX = Math.sin(camYaw) * horizDist;
            const camOffsetZ = Math.cos(camYaw) * horizDist;
            const camX = THREE.MathUtils.clamp(explorerPos.x + camOffsetX, -56, 56);
            const camZ = THREE.MathUtils.clamp(explorerPos.z + camOffsetZ, -56, 56);
            const camGroundY = getSeabedHeight(camX, camZ);
            const camY = Math.max(
              camGroundY + 0.8,
              explorerPos.y + 2.3 * Math.max(1.0, playerScaleFactor * 0.85) + Math.sin(camPitch) * 5.2
            );
            _camTarget.set(camX, camY, camZ);
            camera.position.lerp(_camTarget, Math.min(1, safeDelta * 12));
            const lookAtHeight = (explorerSwimming ? 1.15 : 1.65) * playerScaleFactor;
            camera.lookAt(explorerPos.x, explorerPos.y + lookAtHeight, explorerPos.z);

            // Oreo Companion behavior: Follow at a distance from behind ONLY in Walkies Mode; otherwise roam cove freely
            if (propsRef.current.isWalkiesMode) {
              _walkiesBack.set(-Math.sin(explorerYaw), 0, -Math.cos(explorerYaw));
              _walkiesSide.set(Math.cos(explorerYaw), 0, -Math.sin(explorerYaw));
              _walkiesTarget
                .copy(explorerPos)
                .addScaledVector(_walkiesBack, 10.5)
                .addScaledVector(_walkiesSide, 2.8);
              _walkiesTarget.x = THREE.MathUtils.clamp(_walkiesTarget.x, -48, 48);
              _walkiesTarget.z = THREE.MathUtils.clamp(_walkiesTarget.z, -48, 48);
              const compFloorY = getSeabedHeight(_walkiesTarget.x, _walkiesTarget.z);
              _walkiesTarget.y = Math.max(compFloorY + 2.0, explorerPos.y + 2.4 + Math.sin(time * 1.3) * 0.45);

              const compScale = Number(companionRig.root.userData?.userScale) || 1.0;
              companionSwimPos.lerp(_walkiesTarget, Math.min(1, safeDelta * (moveMag > 0.05 ? 2.4 : 1.5)));
              resolveModelSolidBounds(companionSwimPos, 1.75 * compScale, 0.9 * compScale, true);
              companionRig.root.position.copy(companionSwimPos);

              _walkiesToTarget.subVectors(_walkiesTarget, companionSwimPos);
              if (_walkiesToTarget.lengthSq() > 0.6) {
                companionRig.root.rotation.y = lerpAngle(
                  companionRig.root.rotation.y,
                  Math.atan2(_walkiesToTarget.x, _walkiesToTarget.z),
                  Math.min(1, safeDelta * 5.0)
                );
              } else {
                _walkiesToTarget.subVectors(explorerPos, companionSwimPos);
                companionRig.root.rotation.y = lerpAngle(
                  companionRig.root.rotation.y,
                  Math.atan2(_walkiesToTarget.x, _walkiesToTarget.z),
                  Math.min(1, safeDelta * 3.0)
                );
              }
              companionRig.root.rotation.z = Math.sin(time * 2.8) * 0.05;
              companionRig.root.rotation.x = Math.sin(time * 1.8) * 0.03;
              companionRig.updateAnimation(time, curSpeed * (moveMag > 0.05 ? 1.35 : 0.85));
            } else {
              // Default: Free cove roaming (no longer crowds in front of the player)
              orcaOrbitAngle += safeDelta * 0.4 * curSpeed;
              const roamRadius = 8.5;
              _walkiesTarget.set(
                Math.cos(orcaOrbitAngle) * roamRadius,
                0,
                Math.sin(orcaOrbitAngle) * roamRadius
              );
              const roamFloorY = getSeabedHeight(_walkiesTarget.x, _walkiesTarget.z);
              _walkiesTarget.y = Math.max(roamFloorY + 2.4, Math.sin(time * 0.8 * curSpeed) * 1.2 + 0.6);

              const compScale = Number(companionRig.root.userData?.userScale) || 1.0;
              companionSwimPos.lerp(_walkiesTarget, Math.min(1, safeDelta * 1.8));
              resolveModelSolidBounds(companionSwimPos, 1.75 * compScale, 0.9 * compScale, true);
              companionRig.root.position.copy(companionSwimPos);
              const lookTangentX = -Math.sin(orcaOrbitAngle);
              const lookTangentZ = Math.cos(orcaOrbitAngle);
              companionRig.root.rotation.y = lerpAngle(
                companionRig.root.rotation.y,
                Math.atan2(lookTangentX, lookTangentZ),
                Math.min(1, safeDelta * 4.5)
              );
              companionRig.root.rotation.z = Math.sin(time * 2.4) * 0.04;
              companionRig.root.rotation.x = Math.sin(time * 1.6) * 0.025;
              companionRig.updateAnimation(time, curSpeed);
            }

            // Proximity interaction detection (~6Hz) & UI Interact trigger
            if (
              propsRef.current.explorerInteractTrigger !== undefined &&
              propsRef.current.explorerInteractTrigger !== lastExplorerInteractTrigger
            ) {
              lastExplorerInteractTrigger = propsRef.current.explorerInteractTrigger;
              triggerNearbyInteraction(findNearestInteractable());
            }
            if (tickFrameCounter % 10 === 0 && propsRef.current.onNearbyInteractTarget) {
              const nearest = findNearestInteractable();
              const nextKey = nearest ? nearest.key : null;
              if (nextKey !== lastNearbyTargetKey) {
                lastNearbyTargetKey = nextKey;
                propsRef.current.onNearbyInteractTarget(
                  nearest ? { kind: nearest.kind, label: nearest.label } : null
                );
              }
            }
          } else {
            explorerRig.root.visible = false;
            if (wasExploreWalkMode) {
              wasExploreWalkMode = false;
              if (explorerSwimming) {
                setExplorerSwimmingState(false);
              }
              playerSwimPos.set(explorerPos.x, Math.max(-4.5, explorerPos.y + 2.2), explorerPos.z);
              if (lastNearbyTargetKey !== null) {
                lastNearbyTargetKey = null;
                propsRef.current.onNearbyInteractTarget?.(null);
              }
            }

            if (scheme === 'minecraft') {
            controls.enabled = false;

            // 1. Move the PLAYER (DIVER) with keyboard, virtual joystick & Xbox controller
            let kx = 0;
            let kz = 0;
            let ky = 0;
            if (keysPressed['KeyW']) kz -= 1;
            if (keysPressed['KeyS']) kz += 1;
            if (keysPressed['KeyA']) kx -= 1;
            if (keysPressed['KeyD']) kx += 1;
            if (keysPressed['Space']) ky += 1;
            if (keysPressed['ShiftLeft'] || keysPressed['ShiftRight'] || keysPressed['KeyC']) ky -= 1;

            const mVec = propsRef.current.mobileMoveVector || { x: 0, y: 0, z: 0 };
            kx += mVec.x;
            kz += mVec.z;
            ky += mVec.y;

            // Xbox / Gamepad controller input
            const gp = gamepadService.getLiveState();
            let sprintMultiplier = 1.0;
            if (gp.connected) {
              kx += gp.moveX;
              kz += gp.moveZ;
              ky += gp.moveY;
              if (gp.sprint) sprintMultiplier = 1.75;

              // Gamepad Right Stick Look (Pitch & Yaw)
              camYaw += gp.lookYaw * delta;
              camPitch = Math.max(-0.6, Math.min(0.65, camPitch + gp.lookPitch * delta));
            }

            _moveForward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
            _moveRight.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
            _moveVec
              .set(0, ky, 0)
              .addScaledVector(_moveForward, -kz)
              .addScaledVector(_moveRight, kx);

            const isPlayerMoving = _moveVec.lengthSq() > 0.001;
            if (isPlayerMoving) {
              _moveVec.normalize();
            }

            // Update player (diver) coordinates in the cove with solid surface & model collision
            playerSwimPos.addScaledVector(_moveVec, delta * 9.5 * curSpeed * sprintMultiplier);
            if (hasCurrents) {
              playerSwimPos.addScaledVector(currents, safeDelta * 0.55);
            }
            resolveModelSolidBounds(playerSwimPos, 0.75, 0.65, true);
            playerSwimPos.y = Math.min(10.5, playerSwimPos.y);

            camera.position.copy(playerSwimPos);
            camera.rotation.set(camPitch, camYaw, 0, 'YXZ');

            // 2. OREO COMPANION AI: Follow behind at a distance in Walkies Mode; roam cove freely by default
            const compScaleSwim = Number(companionRig.root.userData?.userScale) || 1.0;
            if (propsRef.current.isWalkiesMode) {
              _walkiesTarget
                .copy(playerSwimPos)
                .addScaledVector(_moveForward, -10.5)
                .addScaledVector(_moveRight, 2.6);
              _walkiesTarget.y = Math.max(-5.0, Math.min(8.5, playerSwimPos.y + 1.1 + Math.sin(time * 1.1) * 0.45));

              companionSwimPos.lerp(_walkiesTarget, Math.min(1, safeDelta * (isPlayerMoving ? 2.5 : 1.3)));
              if (hasCurrents) {
                companionSwimPos.addScaledVector(currents, safeDelta);
              }
              resolveModelSolidBounds(companionSwimPos, 1.75 * compScaleSwim, 0.9 * compScaleSwim, true);
              companionSwimPos.y = Math.min(9.5, companionSwimPos.y);
              companionRig.root.position.copy(companionSwimPos);

              _walkiesToTarget.subVectors(_walkiesTarget, companionSwimPos);
              if (_walkiesToTarget.lengthSq() > 0.5) {
                companionRig.root.rotation.y = lerpAngle(
                  companionRig.root.rotation.y,
                  Math.atan2(_walkiesToTarget.x, _walkiesToTarget.z),
                  Math.min(1, safeDelta * 5.0)
                );
              } else {
                _walkiesToTarget.subVectors(playerSwimPos, companionSwimPos);
                companionRig.root.rotation.y = lerpAngle(
                  companionRig.root.rotation.y,
                  Math.atan2(_walkiesToTarget.x, _walkiesToTarget.z),
                  Math.min(1, safeDelta * 3.0)
                );
              }

              companionRig.root.rotation.z = Math.sin(time * 3.0) * 0.06;
              companionRig.root.rotation.x = Math.sin(time * 2.0) * 0.04;
              companionRig.updateAnimation(time, curSpeed * (isPlayerMoving ? 1.5 : 0.85));
            } else {
              // Default: Cruise independently around the sanctuary cove instead of swimming in front of the player
              orcaOrbitAngle += safeDelta * 0.42 * curSpeed;
              const roamRadius = isRave ? 5.5 : 8.5;
              _walkiesTarget.set(
                Math.cos(orcaOrbitAngle) * roamRadius + (hasCurrents ? orcaCurrentOffset.x : 0),
                THREE.MathUtils.clamp(Math.sin(time * 0.8 * curSpeed) * 1.2 + 0.4, -5.2, 8.5),
                Math.sin(orcaOrbitAngle) * roamRadius + (hasCurrents ? orcaCurrentOffset.z : 0)
              );

              companionSwimPos.lerp(_walkiesTarget, Math.min(1, safeDelta * 1.8));
              resolveModelSolidBounds(companionSwimPos, 1.75 * compScaleSwim, 0.9 * compScaleSwim, true);
              companionRig.root.position.copy(companionSwimPos);
              const lookTangentX = -Math.sin(orcaOrbitAngle);
              const lookTangentZ = Math.cos(orcaOrbitAngle);
              companionRig.root.rotation.y = lerpAngle(
                companionRig.root.rotation.y,
                Math.atan2(lookTangentX, lookTangentZ),
                Math.min(1, safeDelta * 4.5)
              );
              companionRig.root.rotation.z = Math.sin(time * 2.4) * 0.04;
              companionRig.root.rotation.x = Math.sin(time * 1.6) * 0.025;
              companionRig.updateAnimation(time, curSpeed);
            }
          } else {
            // Classic Orbit Controls mode
            controls.enabled = true;
            const partySpeedMultiplier = isRave ? 2.5 : 1.0;
            orcaOrbitAngle += delta * 0.45 * curSpeed * partySpeedMultiplier;
            if (hasCurrents) {
              orcaCurrentOffset.addScaledVector(currents, safeDelta);
              if (
                Math.abs(orcaCurrentOffset.x) > 12 ||
                Math.abs(orcaCurrentOffset.z) > 12 ||
                Math.abs(orcaCurrentOffset.y) > 2.2
              ) {
                orcaCurrentOffset.lerp(_zeroVec3, safeDelta * 0.35);
              }
              orcaCurrentOffset.x = THREE.MathUtils.clamp(orcaCurrentOffset.x, -16, 16);
              orcaCurrentOffset.y = THREE.MathUtils.clamp(orcaCurrentOffset.y, -2.5, 2.5);
              orcaCurrentOffset.z = THREE.MathUtils.clamp(orcaCurrentOffset.z, -16, 16);
            } else {
              orcaCurrentOffset.copy(_zeroVec3);
            }

            const orcaRadius = isRave ? 5.5 : 7.5;
            const targetX = Math.cos(orcaOrbitAngle) * orcaRadius + orcaCurrentOffset.x;
            const targetZ = Math.sin(orcaOrbitAngle) * orcaRadius + orcaCurrentOffset.z;
            const targetY = THREE.MathUtils.clamp(
              Math.sin(time * 0.8 * curSpeed) * 1.2 + orcaCurrentOffset.y,
              -5.2,
              8.5
            );

            const compScaleOrbit = Number(companionRig.root.userData?.userScale) || 1.0;
            companionSwimPos.set(targetX, targetY, targetZ);
            resolveModelSolidBounds(companionSwimPos, 1.75 * compScaleOrbit, 0.9 * compScaleOrbit, true);
            companionRig.root.position.copy(companionSwimPos);
            const lookTangentX = -Math.sin(orcaOrbitAngle);
            const lookTangentZ = Math.cos(orcaOrbitAngle);
            companionRig.root.rotation.y = Math.atan2(lookTangentX, lookTangentZ);

            if (isRave) {
              // Rapid erratic spinning & dancing to Darude Sandstorm!
              companionRig.root.rotation.y += delta * 16.0;
              companionRig.root.rotation.z = Math.sin(time * 24.0) * 1.25;
              companionRig.root.rotation.x = Math.cos(time * 19.0) * 0.95;
              companionRig.updateAnimation(time * 3.8, 3.2 * curSpeed);
            } else {
              companionRig.root.rotation.z = 0;
              companionRig.root.rotation.x = 0;
              companionRig.updateAnimation(time, curSpeed * partySpeedMultiplier);
            }

            const mode = propsRef.current.cameraMode;
            if (mode === 'follow') {
              _followOffset.set(
                -Math.sin(orcaOrbitAngle) * -8,
                3.5,
                Math.cos(orcaOrbitAngle) * -8
              );
              _camTarget.copy(companionRig.root.position).add(_followOffset);
              camera.position.lerp(_camTarget, 0.06);
              controls.target.lerp(companionRig.root.position, 0.08);
              controls.update();
            } else if (mode === 'panoramic') {
              const panoAngle = time * 0.08;
              camera.position.set(Math.cos(panoAngle) * 32, 10, Math.sin(panoAngle) * 32);
              controls.target.set(0, 0, 0);
              controls.update();
            } else {
              controls.update();
            }
          }
          }
        }
      }

      // 3. Wild Creatures Animation (with ocean current drift)
      wildCreatures.forEach((wild) => {
        const wildSpeedMult = isRave ? 2.5 : 1.0;
        wild.angle += delta * 0.28 * wild.speed * curSpeed * wildSpeedMult;

        if (!isBattling && hasCurrents) {
          wild.driftOffset.addScaledVector(currents, safeDelta);
          wild.driftOffset.y = THREE.MathUtils.clamp(wild.driftOffset.y, -2.2, 2.2);
        } else if (!hasCurrents) {
          wild.driftOffset.copy(_zeroVec3);
        }

        let wx = Math.cos(wild.angle) * wild.radius + wild.driftOffset.x;
        let wz = Math.sin(wild.angle) * wild.radius + wild.driftOffset.z;
        if (wx > 34) {
          wild.driftOffset.x -= 68;
          wx -= 68;
        } else if (wx < -34) {
          wild.driftOffset.x += 68;
          wx += 68;
        }
        if (wz > 34) {
          wild.driftOffset.z -= 68;
          wz -= 68;
        } else if (wz < -34) {
          wild.driftOffset.z += 68;
          wz += 68;
        }

        const wy = THREE.MathUtils.clamp(
          wild.y + Math.sin(time * 0.7 + wild.radius) * 0.8 + wild.driftOffset.y,
          -4.8,
          8.5
        );

        wild.rig.root.position.set(wx, wy, wz);
        const wildScale = Number(wild.rig.root.userData?.userScale) || 1.0;
        resolveModelSolidBounds(wild.rig.root.position, 1.55 * wildScale, 0.8 * wildScale, true);
        const wildTanX = -Math.sin(wild.angle);
        const wildTanZ = Math.cos(wild.angle);
        wild.rig.root.rotation.y = Math.atan2(wildTanX, wildTanZ);

        if (isRave) {
          wild.rig.root.rotation.y += delta * 14.0;
          wild.rig.root.rotation.z = Math.sin(time * 22.0) * 0.95;
        }

        wild.rig.updateAnimation(time * (isRave ? 3.0 : 1.0), curSpeed);

        if (wild.sparkles) {
          wild.sparkles.rotation.y += delta * 1.5;
        }
      });

      // 3.5 Overworld Tycoon Workers Animation & Care Trigger
      if (Math.floor(time * 3) !== Math.floor((time - delta) * 3)) {
        syncOverworldWorkers();
      }

      // Check worker care trigger (petting / feeding)
      if (
        propsRef.current.workerCareTrigger &&
        propsRef.current.workerCareTrigger.timestamp > lastWorkerCareTimestamp
      ) {
        lastWorkerCareTimestamp = propsRef.current.workerCareTrigger.timestamp;
        const targetWorker = activeWorkersMap.get(propsRef.current.workerCareTrigger.creatureId);
        if (targetWorker) {
          targetWorker.heartEffectEndTime = Date.now() + 1800;
          spawnWorkerHeartBurst(targetWorker.rig.root.position);
        }
      }

      activeWorkersMap.forEach((worker) => {
        const wkScale = Number(worker.rig.root.userData?.userScale) || 1.0;
        if (isRave) {
          // RAVE CANDY PARTY: Work is paused! Whales dance & spin rapidly and erratically to Darude Sandstorm!
          worker.patrolAngle += delta * 3.6 * curSpeed;
          const raveRadius = 4.2 + Math.sin(time * 6.0 + worker.patrolAngle) * 2.5;
          const wx = worker.basePos.x + Math.cos(worker.patrolAngle) * raveRadius;
          const wz = worker.basePos.z + Math.sin(worker.patrolAngle) * raveRadius;
          const wy = worker.basePos.y + Math.sin(time * 12.0) * 1.6 + 1.2;

          worker.rig.root.position.set(wx, wy, wz);
          resolveModelSolidBounds(worker.rig.root.position, 1.55 * wkScale, 0.8 * wkScale, true);
          // Rapid erratic spinning across multiple axes!
          worker.rig.root.rotation.y += delta * 18.0;
          worker.rig.root.rotation.z = Math.sin(time * 26.0) * 1.35;
          worker.rig.root.rotation.x = Math.cos(time * 20.0) * 1.05;
          worker.rig.updateAnimation(time * 4.0, 3.5 * curSpeed);
        } else if (worker.isSlacking) {
          // Lavish procrastination: wild dances, pirouettes, and spinning around in circles!
          worker.patrolAngle += delta * 1.15 * curSpeed;
          const lavishRadius = 6.8 + Math.sin(time * 2.2) * 2.6;
          const wx = worker.basePos.x + Math.cos(worker.patrolAngle) * lavishRadius;
          const wz = worker.basePos.z + Math.sin(worker.patrolAngle) * lavishRadius;
          const wy = worker.basePos.y + Math.sin(time * 3.4) * 1.6 + 1.2;

          worker.rig.root.position.set(wx, wy, wz);
          resolveModelSolidBounds(worker.rig.root.position, 1.55 * wkScale, 0.8 * wkScale, true);
          // Spin rapidly around Y (procrastinating dance & spin!)
          worker.rig.root.rotation.y += delta * 5.2;
          // Lavish dance tilt and roll pirouette!
          worker.rig.root.rotation.z = Math.sin(time * 8.5) * 0.75;
          worker.rig.root.rotation.x = Math.cos(time * 6.5) * 0.55;
          worker.rig.updateAnimation(time * 1.8, 1.6 * curSpeed);

          // Chase proximity: if companion whale swims right up to the slacking whale, tap them back to work!
          const distToCompanion = companionRig.root.position.distanceTo(worker.rig.root.position);
          if (distToCompanion < 4.2 && propsRef.current.onCatchSlackingWorker) {
            propsRef.current.onCatchSlackingWorker(worker.creatureId);
          }
        } else {
          worker.patrolAngle += delta * 0.35 * curSpeed;
          const radius = 2.8;
          const wx = worker.basePos.x + Math.cos(worker.patrolAngle) * radius;
          const wz = worker.basePos.z + Math.sin(worker.patrolAngle) * radius;
          const wy = worker.basePos.y + Math.sin(time * 1.5 + worker.patrolAngle) * 0.4;

          worker.rig.root.position.set(wx, wy, wz);
          resolveModelSolidBounds(worker.rig.root.position, 1.55 * wkScale, 0.8 * wkScale, true);
          const tanX = -Math.sin(worker.patrolAngle);
          const tanZ = Math.cos(worker.patrolAngle);
          worker.rig.root.rotation.y = Math.atan2(tanX, tanZ);

          if (worker.heartEffectEndTime > Date.now()) {
            worker.rig.root.rotation.z = Math.sin(time * 12) * 0.4;
          } else {
            worker.rig.root.rotation.z = 0;
          }

          worker.rig.updateAnimation(time, 0.75 * curSpeed);
        }

        if (worker.rig.nameSprite) {
          worker.rig.nameSprite.visible = propsRef.current.showNameplates !== false;
        }
      });

      // Solid separation between swimming whales/creatures so models do not pass through one another
      if (!isBattling && !propsRef.current.isNintendogsMode && time >= summonUntil) {
        separateDynamicCreatures();
      }

      // ---------------------------------------------------------------------
      // Whale Dialogue Triggers: Gaze (5s), Hitbox Pass, & Whale-to-Whale Hitbox
      // ---------------------------------------------------------------------
      if (!propsRef.current.isShhhMode && tickFrameCounter % 12 === 0 && propsRef.current.onWhaleSpeak) {
        const roster = propsRef.current.roster || [];

        // 1. Gaze 5-Second Trigger (Look directly at a whale for 5 seconds)
        centerRaycaster.setFromCamera(centerScreenCoords, camera);
        const gazeHits = centerRaycaster.intersectObjects(workersGroup.children, true);
        let hitWhaleId: string | null = null;
        let hitWhaleObj: THREE.Object3D | null = null;

        if (gazeHits.length > 0) {
          let cur: THREE.Object3D | null = gazeHits[0].object;
          while (cur && !cur.userData.creatureId && cur.parent && cur !== scene) {
            cur = cur.parent;
          }
          if (cur && cur.userData.creatureId) {
            hitWhaleId = cur.userData.creatureId;
            hitWhaleObj = cur;
          }
        }

        if (hitWhaleId) {
          if (currentGazeCreatureId === hitWhaleId) {
            gazeAccumulatedSeconds += delta * 8; // Accumulated gaze duration
            if (gazeAccumulatedSeconds >= 5.0 && Date.now() - lastGazeSpeechTimestamp > 14000) {
              lastGazeSpeechTimestamp = Date.now();
              gazeAccumulatedSeconds = 0;
              const targetWhale = roster.find((c) => c.id === hitWhaleId);
              if (targetWhale && hitWhaleObj) {
                const dialogueText = generateWhaleDialogue(targetWhale, 'look_5s');
                const proj = hitWhaleObj.position.clone().project(camera);
                const cw = container ? container.clientWidth : window.innerWidth;
                const ch = container ? container.clientHeight : window.innerHeight;
                const sx = (proj.x * 0.5 + 0.5) * cw;
                const sy = (-(proj.y * 0.5) + 0.5) * ch;
                propsRef.current.onWhaleSpeak({
                  id: `gaze-${Date.now()}`,
                  whaleId: targetWhale.id,
                  whaleName: targetWhale.nickname || targetWhale.name,
                  dialect: getWhaleDialect(targetWhale),
                  text: dialogueText,
                  screenPos: { x: sx, y: sy },
                  expiresAt: Date.now() + 6500,
                });
              }
            }
          } else {
            currentGazeCreatureId = hitWhaleId;
            gazeAccumulatedSeconds = 0;
          }
        } else {
          currentGazeCreatureId = null;
          gazeAccumulatedSeconds = 0;
        }

        // 2. Player Hitbox Pass (Swims within close proximity of a worker whale)
        activeWorkersMap.forEach((w) => {
          const dist = companionRig.root.position.distanceTo(w.rig.root.position);
          if (dist < 4.8) {
            const lastPass = lastHitboxPassMap.get(w.creatureId) || 0;
            if (Date.now() - lastPass > 20000) {
              lastHitboxPassMap.set(w.creatureId, Date.now());
              const targetWhale = w.creature || roster.find((c) => c.id === w.creatureId);
              if (targetWhale) {
                const dialogueText = generateWhaleDialogue(targetWhale, 'hitbox_pass');
                const proj = w.rig.root.position.clone().project(camera);
                const cw = container ? container.clientWidth : window.innerWidth;
                const ch = container ? container.clientHeight : window.innerHeight;
                const sx = (proj.x * 0.5 + 0.5) * cw;
                const sy = (-(proj.y * 0.5) + 0.5) * ch;
                propsRef.current.onWhaleSpeak?.({
                  id: `pass-${Date.now()}-${w.creatureId}`,
                  whaleId: targetWhale.id,
                  whaleName: targetWhale.nickname || targetWhale.name,
                  dialect: getWhaleDialect(targetWhale),
                  text: dialogueText,
                  screenPos: { x: sx, y: sy },
                  expiresAt: Date.now() + 6000,
                });
              }
            }
          }
        });

        // 3. Whale-to-Whale Hitbox Contact (Two worker whales touch/brush hitboxes)
        const workerEntries = Array.from(activeWorkersMap.values());
        for (let i = 0; i < workerEntries.length; i++) {
          for (let j = i + 1; j < workerEntries.length; j++) {
            const wA = workerEntries[i];
            const wB = workerEntries[j];
            const dist = wA.rig.root.position.distanceTo(wB.rig.root.position);
            if (dist < 4.5) {
              const pairKey = [wA.creatureId, wB.creatureId].sort().join('-');
              const lastCol = lastWhaleCollisionMap.get(pairKey) || 0;
              if (Date.now() - lastCol > 25000) {
                lastWhaleCollisionMap.set(pairKey, Date.now());
                const whaleA = wA.creature || roster.find((c) => c.id === wA.creatureId);
                const whaleB = wB.creature || roster.find((c) => c.id === wB.creatureId);
                if (whaleA && whaleB) {
                  const dialogueText = generateWhaleDialogue(whaleA, 'whale_to_whale', whaleB);
                  const proj = wA.rig.root.position.clone().project(camera);
                  const cw = container ? container.clientWidth : window.innerWidth;
                  const ch = container ? container.clientHeight : window.innerHeight;
                  const sx = (proj.x * 0.5 + 0.5) * cw;
                  const sy = (-(proj.y * 0.5) + 0.5) * ch;
                  propsRef.current.onWhaleSpeak?.({
                    id: `w2w-${Date.now()}-${pairKey}`,
                    whaleId: whaleA.id,
                    whaleName: whaleA.nickname || whaleA.name,
                    dialect: getWhaleDialect(whaleA),
                    text: dialogueText,
                    screenPos: { x: sx, y: sy },
                    targetName: whaleB.nickname || whaleB.name,
                    expiresAt: Date.now() + 7000,
                  });
                }
              }
            }
          }
        }
      }

      // 4. Schooling Fish Animation (keep clear of seabed & solid obstacles)
      fishList.forEach((f, idx) => {
        f.angle += delta * 0.45 * f.speed * curSpeed;
        const phaseAngle = f.angle + idx * 0.2;
        const fx = Math.cos(phaseAngle) * (f.radius + Math.sin(time + idx) * 0.65);
        const fz = f.centerZ + Math.sin(phaseAngle) * (f.radius + Math.cos(time + idx) * 0.65);
        const fy = f.y + Math.sin(time * 1.5 + idx) * 0.35;

        f.mesh.position.set(fx, fy, fz);
        resolveModelSolidBounds(f.mesh.position, 0.45, 0.3, true);
        f.mesh.rotation.y = Math.atan2(-Math.sin(phaseAngle), Math.cos(phaseAngle));
        f.mesh.rotation.z = Math.sin(time * 6 + idx) * 0.16;
      });

      // 5. Kelp Stalks (still in calm water; sway only if currents are active)
      kelpClusters.forEach((cluster, cIdx) => {
        cluster.stalks.forEach((stalk, sIdx) => {
          if (hasCurrents) {
            const sway = Math.sin(time * 1.4 + cIdx * 0.8 + sIdx * 0.5) * 0.12;
            stalk.mesh.rotation.z = sway;
            stalk.mesh.rotation.x = Math.cos(time * 1.1 + sIdx) * 0.08;
          } else {
            stalk.mesh.rotation.set(0, stalk.initialRotation, 0);
          }
        });
      });

      // 6. Floating Water Particles (hidden when water is still so there are no drifting effects)
      bubbleParticles.visible = hasCurrents;
      if (hasCurrents) {
        const bPos = bubbleParticles.geometry.attributes.position;
        const bArray = bPos.array as Float32Array;
        for (let b = 0; b < bubbleCount; b++) {
          bArray[b * 3 + 1] += bubbleSpeeds[b] * delta * 1.5;
          bArray[b * 3] += Math.sin(time + b) * 0.015 + currents.x * safeDelta * 0.85;
          bArray[b * 3 + 2] += currents.z * safeDelta * 0.85;
          if (bArray[b * 3] > 27.5) bArray[b * 3] -= 55;
          else if (bArray[b * 3] < -27.5) bArray[b * 3] += 55;
          if (bArray[b * 3 + 2] > 27.5) bArray[b * 3 + 2] -= 55;
          else if (bArray[b * 3 + 2] < -27.5) bArray[b * 3 + 2] += 55;
          if (bArray[b * 3 + 1] > 11.5) {
            bArray[b * 3 + 1] = -5.8;
            bArray[b * 3] = (Math.random() - 0.5) * 55;
            bArray[b * 3 + 2] = (Math.random() - 0.5) * 55;
          }
        }
        bPos.needsUpdate = true;
      }

      // 7. World Architect Mode Helpers Visibility
      if (propsRef.current.isArchitectMode) {
        seabedGrid.visible = true;
      } else {
        seabedGrid.visible = false;
        ghostGroup.visible = false;
      }

      if (composer && !isSoftwareGl && qualityPreset === 'cinematic') {
        if (cinematicPass) {
          cinematicPass.enabled = true;
        }
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // Throttled live UE5 viewport telemetry (only emitted when Stat FPS is visible)
      if (propsRef.current.showViewportStats && propsRef.current.onViewportStats) {
        statsTimerAccum += delta;
        statsFramesAccum += 1;
        if (statsTimerAccum >= 0.75) {
          const fps = Math.max(1, Math.round(statsFramesAccum / statsTimerAccum));
          const frameMs = Math.round((statsTimerAccum / statsFramesAccum) * 10000) / 10;
          propsRef.current.onViewportStats({
            fps,
            frameMs,
            drawCalls: renderer.info.render.calls,
            triangles: renderer.info.render.triangles,
            actorCount: 1 + wildCreatures.length + activeWorkersMap.size + fishList.length + worldObjectsGroup.children.length,
            cameraPos: {
              x: Math.round(camera.position.x * 10) / 10,
              y: Math.round(camera.position.y * 10) / 10,
              z: Math.round(camera.position.z * 10) / 10,
            },
            isSoftwareGl,
          });
          statsTimerAccum = 0;
          statsFramesAccum = 0;
        }
      } else {
        statsTimerAccum = 0;
        statsFramesAccum = 0;
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) {
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.resolution.set(w, h);
      }
    };

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    if (resizeObserver && container) {
      resizeObserver.observe(container);
    }
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      isDisposed = true;
      sceneActionsRef.current = null;
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      domEl.removeEventListener('click', handlePointerDown);
      domEl.removeEventListener('pointermove', handlePointerMove);
      domEl.removeEventListener('contextmenu', handleContextMenu);
      domEl.removeEventListener('touchstart', handleTouchStart);
      domEl.removeEventListener('touchmove', handleTouchMove);
      domEl.removeEventListener('touchend', handleTouchEnd);
      domEl.removeEventListener('touchcancel', handleTouchEnd);
      domEl.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      unsubGamepadActions();
      clearInterval(spawnTimer);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      skyDomeGeo.dispose();
      skyDomeMat.dispose();
      godRayGeo.dispose();
      godRayMat.dispose();
      godRayTex.dispose();
      if (composer) {
        composer.dispose();
      }
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="w-full h-full absolute inset-0 overflow-hidden cursor-grab active:cursor-grabbing select-none"
    />
  );
};

export const OceanScene = React.memo(OceanSceneBase);
