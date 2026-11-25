import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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
  CreatureRig,
} from './models';
import {
  buildRigFromCustomModel,
  createCustomHouseMesh,
  createCustomWorldMesh,
  createCustomFishMesh,
  loadGLTFUrl,
  parseGLTFBuffer,
  loadTextureFromBuffer,
  loadTextureFromBase64,
} from './customModelLoader';
import { CustomModelConfig, ModelTarget, base64ToArrayBuffer } from '../services/customModelStorage';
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
}

const DEFAULT_OCEAN_CURRENTS = { x: 0, y: 0, z: 0 };

export const OceanScene: React.FC<OceanSceneProps> = ({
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
    onWhaleSpeak,
    onCatchSlackingWorker,
    currents: currentsProp,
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
      onWhaleSpeak,
      onCatchSlackingWorker,
      currents: currentsProp,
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
    onWhaleSpeak,
    onCatchSlackingWorker,
    currentsProp,
  ]);

  const sceneActionsRef = useRef<{
    spawnWildCreature: (forcedType?: 'shark' | 'dolphin' | 'hammerhead' | 'manta' | 'humpback' | 'beluga' | 'blueWhale' | 'narwhal' | 'turtle') => void;
    rebuildRigs: () => void;
    syncHouses: () => void;
    syncWorldItems: () => void;
    syncFish: () => void;
    updateSandFloorMaterial: () => void;
  } | null>(null);

  const loadedModelSigs = useRef<Record<string, string>>({});
  const loadedSkinSigs = useRef<Record<string, string>>({});
  const pendingModelRefreshRef = useRef<boolean>(false);

  // Parse and cache any newly updated custom models and skin textures
  useEffect(() => {
    let cancelled = false;

    const syncCustomModels = async () => {
      const targets = Object.keys(customModels) as ModelTarget[];
      let changed = false;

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

        if (cancelled) return;

        // Check if transform configs (scale, offsetY, rotationY, skin, source) changed
        const prevSig = prevConfigSignatures.current[target];
        const curSig = `${config.sourceType}-${config.scale}-${config.offsetY}-${config.rotationY || 0}-${config.skinFileName || ''}-${config.fileName || ''}-${config.url || ''}-${config.assetUrl || ''}-${config.lastUpdated || 0}`;
        if (prevSig !== curSig) {
          changed = true;
        }
        prevConfigSignatures.current[target] = curSig;
      }

      if (changed && !cancelled) {
        propsRef.current.customModels = customModels;
        if (sceneActionsRef.current) {
          pendingModelRefreshRef.current = false;
          sceneActionsRef.current.rebuildRigs();
          sceneActionsRef.current.syncHouses();
          sceneActionsRef.current.syncWorldItems();
          sceneActionsRef.current.syncFish();
          sceneActionsRef.current.updateSandFloorMaterial();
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

    // 1. Scene & Renderer setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020f24);
    scene.fog = new THREE.FogExp2(0x020f24, 0.022);

    const camera = new THREE.PerspectiveCamera(
      55,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 5, 22);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    // Procedural Studio Environment for PBR reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 55;
    controls.minDistance = 3;
    controls.maxPolarAngle = Math.PI / 2 + 0.15;
    controls.target.set(0, 0, 0);

    // 2. Underwater Lighting
    const ambientLight = new THREE.AmbientLight(0x1e3a5f, 2.2);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x064e3b, 1.8);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xe0f2fe, 3.2);
    sunLight.position.set(12, 35, 15);
    sunLight.castShadow = !isSoftwareGl;
    if (sunLight.shadow) {
      sunLight.shadow.mapSize.width = 1024;
      sunLight.shadow.mapSize.height = 1024;
      sunLight.shadow.bias = -0.0005;
    }
    scene.add(sunLight);

    // Dedicated camera headlight, studio spotlight & fill light: ensures models and skins are always vibrantly illuminated
    const cameraHeadlight = new THREE.PointLight(0xffffff, 3.5, 35);
    cameraHeadlight.position.set(0, 0.4, -0.6); // in front of lens, pointing into scene
    camera.add(cameraHeadlight);

    const cameraSpotLight = new THREE.SpotLight(0xf0fdf4, 4.0, 30, Math.PI / 2.8, 0.4, 1.2);
    cameraSpotLight.position.set(0, 0.8, -0.2);
    cameraSpotLight.target.position.set(0, 0, -4.5);
    camera.add(cameraSpotLight);
    camera.add(cameraSpotLight.target);

    const cameraFillLight = new THREE.PointLight(0xffffff, 2.0, 25);
    cameraFillLight.position.set(0, -0.6, -0.6); // fill light from bottom front
    camera.add(cameraFillLight);
    scene.add(camera);

    // Rave party strobe light
    const strobeLight = new THREE.PointLight(0xff00ff, 0, 45);
    strobeLight.position.set(0, 6, 0);
    scene.add(strobeLight);

    // 3. Sandy Seabed & Coral Cove Environment with Realistic Ripple Sand Texture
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

    const floorMat = new THREE.MeshStandardMaterial({
      map: sandTexture,
      bumpMap: sandTexture,
      bumpScale: 0.22,
      roughness: 0.82,
      metalness: 0.05,
      color: 0xffffff,
    });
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

    const syncWorldItems = () => {
      while (worldObjectsGroup.children.length > 0) {
        worldObjectsGroup.remove(worldObjectsGroup.children[0]);
      }
      kelpClusters.length = 0;

      const items = propsRef.current.worldItems || [];
      items.forEach((item) => {
        const customConfig = propsRef.current.customModels?.[item.type];
        const cachedScene = parsedSceneCache.current[item.type];
        const cachedTexture = parsedTextureCache.current[item.type];

        let mesh: THREE.Group;

        if (customConfig && customConfig.sourceType !== 'default' && cachedScene) {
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
          } else if (item.type === 'fish') {
            const customFishConfig = propsRef.current.customModels?.['fish'];
            const cachedFishScene = parsedSceneCache.current['fish'];
            const cachedFishTexture = parsedTextureCache.current['fish'];
            if (customFishConfig && customFishConfig.sourceType !== 'default' && cachedFishScene) {
              mesh = createCustomFishMesh(cachedFishScene, customFishConfig, cachedFishTexture);
            } else {
              mesh = createFishMesh(cachedFishTexture);
            }
          } else {
            mesh = createShellHouseMesh(item.name, cachedTexture);
          }
        }

        const elevationY = item.worldY !== undefined ? item.worldY : -5.8;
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
    const fishCount = 16;
    const schoolingFishGroup = new THREE.Group();
    scene.add(schoolingFishGroup);

    const syncFish = () => {
      while (schoolingFishGroup.children.length > 0) {
        schoolingFishGroup.remove(schoolingFishGroup.children[0]);
      }
      fishList.length = 0;

      const fishConfig = propsRef.current.customModels?.['fish'];
      const cachedFishScene = parsedSceneCache.current['fish'];
      const cachedFishTexture = parsedTextureCache.current['fish'];

      for (let i = 0; i < fishCount; i++) {
        let fishMesh: THREE.Group;
        if (fishConfig && fishConfig.sourceType !== 'default' && cachedFishScene) {
          fishMesh = createCustomFishMesh(cachedFishScene, fishConfig, cachedFishTexture);
        } else {
          fishMesh = createFishMesh(cachedFishTexture);
        }

        fishMesh.visible = true;
        fishMesh.userData = { isFish: true };
        fishMesh.traverse((child) => {
          child.userData = { isFish: true };
        });

        const angle = (i / fishCount) * Math.PI * 2;
        const radius = 5.5 + (i % 4) * 1.8;
        const y = -0.8 + (i % 5) * 1.15;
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

    // 10. Companion Rig
    const createCompanionRigHelper = (type: string): CreatureRig => {
      const customConfig = propsRef.current.customModels[type as ModelTarget];
      const cachedScene = parsedSceneCache.current[type];
      const cachedTexture = parsedTextureCache.current[type];

      if (customConfig && customConfig.sourceType !== 'default' && cachedScene) {
        const displayName = type === 'orca' ? 'Oreo 🌟' : `Oreo (${type} Form)`;
        return buildRigFromCustomModel(
          cachedScene,
          type as ModelTarget,
          customConfig,
          displayName,
          'Custom Companion',
          cachedTexture
        );
      }

      const rotY = customConfig?.rotationY || 0;

      if (type === 'humpback') return createHumpbackRig('Oreo (Humpback Form)', cachedTexture, rotY);
      if (type === 'beluga') return createBelugaRig('Oreo (Beluga Form)', cachedTexture);
      if (type === 'blueWhale') return createBlueWhaleRig('Oreo (Blue Whale Form)', cachedTexture);
      if (type === 'narwhal') return createNarwhalRig('Oreo (Narwhal Form)', cachedTexture);
      if (type === 'turtle') return createTurtleRig('Oreo (Sea Turtle Form)', cachedTexture);
      if (type === 'dolphin') return createDolphinRig('Oreo (Dolphin Form)', cachedTexture);
      if (type === 'shark') return createSharkRig('shark', 'Oreo (Shark Form)', cachedTexture);
      if (type === 'hammerhead') return createSharkRig('hammerhead', 'Oreo (Hammerhead Form)', cachedTexture);
      if (type === 'manta') return createMantaRig('Oreo (Manta Form)', cachedTexture);
      return createOrcaRig('Oreo 🌟', cachedTexture, rotY);
    };

    let companionRig: CreatureRig = createCompanionRigHelper(propsRef.current.companionType);
    scene.add(companionRig.root);
    companionRig.root.userData = { isOreo: true };
    companionRig.root.add(heartSprite);
    companionRig.root.add(companionFillLight);

    const updateCompanionRig = (type: string) => {
      companionRig.root.remove(heartSprite);
      companionRig.root.remove(companionFillLight);
      scene.remove(companionRig.root);
      companionRig = createCompanionRigHelper(type);
      scene.add(companionRig.root);
      companionRig.root.userData = { isOreo: true };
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

      if (customConfig && customConfig.sourceType !== 'default' && cachedScene) {
        return buildRigFromCustomModel(
          cachedScene,
          type,
          customConfig,
          name,
          'Custom Wild Creature',
          cachedTexture
        );
      }

      const rotY = customConfig?.rotationY || 0;
      let rig: CreatureRig;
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
          rig.root.userData = { isWorker: true, creatureId: c.id };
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

      rig.root.userData = {
        isWild: true,
        creatureData,
      };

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

    sceneActionsRef.current = {
      spawnWildCreature,
      rebuildRigs: () => {
        updateCompanionRig(propsRef.current.companionType);
        for (const wild of wildCreatures) {
          const posCopy = wild.rig.root.position.clone();
          scene.remove(wild.rig.root);
          wild.rig = createWildRigHelper(wild.data.type, wild.data.name);
          wild.rig.root.position.copy(posCopy);
          wild.rig.root.userData = {
            isWild: true,
            creatureData: wild.data,
          };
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

    const handlePointerMove = (event: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      if (propsRef.current.isArchitectMode) {
        raycaster.setFromCamera(mouse, camera);
        const snapSurfaces = [floorMesh, ...floatingShapeMeshes];
        const hits = raycaster.intersectObjects(snapSurfaces, false);
        if (hits.length > 0) {
          const hit = hits[0];
          const isFloating = !!hit.object.userData.isFloatingShape;
          const targetElevation = isFloating ? (hit.object.userData.snapElevation ?? (hit.point.y + 0.2)) : -5.8;
          const pt = hit.point;
          const snapStep = propsRef.current.isArchitectSnapEnabled !== false ? 4 : 1;
          const snapX = Math.round(pt.x / snapStep) * snapStep;
          const snapZ = Math.round(pt.z / snapStep) * snapStep;
          ghostGroup.position.set(snapX, targetElevation, snapZ);
          ghostGroup.rotation.y = ((propsRef.current.architectRotationDeg || 0) * Math.PI) / 180;
          ghostGroup.visible = !propsRef.current.isArchitectRemoveMode;
        }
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
            const targetElevation = isFloating ? (hit.object.userData.snapElevation ?? (hit.point.y + 0.2)) : -5.8;
            const pt = hit.point;
            const snapStep = propsRef.current.isArchitectSnapEnabled !== false ? 4 : 1;
            const snapX = Math.round(pt.x / snapStep) * snapStep;
            const snapZ = Math.round(pt.z / snapStep) * snapStep;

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

      // Normal mode interaction
      const intersects = raycaster.intersectObjects(scene.children, true);

      if (intersects.length > 0) {
        let hitObj: THREE.Object3D | null = intersects[0].object;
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

    // Minecraft Controls State
    const keysPressed: Record<string, boolean> = {};
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed[e.code] = true;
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

      if (isMouseDown && propsRef.current.controlScheme === 'minecraft' && !propsRef.current.battleState?.active && !propsRef.current.isNintendogsMode) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        camYaw -= dx * 0.0045;
        camPitch = Math.max(-0.6, Math.min(0.65, camPitch - dy * 0.0045));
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
    let orcaOrbitAngle = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 70);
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

    const tick = () => {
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

      // Sync ocean currents vector field (default zero = calm still water)
      const activeCurrentsCfg = propsRef.current.currents || DEFAULT_OCEAN_CURRENTS;
      currents.set(activeCurrentsCfg.x, activeCurrentsCfg.y, activeCurrentsCfg.z);
      const hasCurrents = currents.lengthSq() > 0.00001;

      // Time-of-day dynamic lighting & tone adjustments
      if (tod === 'morning') {
        scene.background = new THREE.Color(0x064e3b);
        if (scene.fog) scene.fog.color.setHex(0x064e3b);
        ambientLight.color.setHex(0x10b981);
        sunLight.color.setHex(0xfde68a);
      } else if (tod === 'sunset') {
        scene.background = new THREE.Color(0x311308);
        if (scene.fog) scene.fog.color.setHex(0x311308);
        ambientLight.color.setHex(0x9a3412);
        sunLight.color.setHex(0xf97316);
      } else if (tod === 'night') {
        scene.background = new THREE.Color(0x020617);
        if (scene.fog) scene.fog.color.setHex(0x020617);
        ambientLight.color.setHex(0x0f172a);
        sunLight.color.setHex(0x818cf8);
      } else {
        scene.background = new THREE.Color(0x020f24);
        if (scene.fog) scene.fog.color.setHex(0x020f24);
        ambientLight.color.setHex(0x1e3a5f);
        sunLight.color.setHex(0xe0f2fe);
      }

      // Rave party strobe lighting effect (Rainbow Disco Club)
      if (isRave) {
        const strobeHue = (time * 4.0) % 1;
        strobeLight.color.setHSL(strobeHue, 1.0, 0.65);
        strobeLight.intensity = 24.0 + Math.sin(time * 35.0) * 14.0;

        // Rainbow flashing background & underwater fog
        const bgHue = (time * 2.0) % 1;
        scene.background = new THREE.Color().setHSL(bgHue, 0.85, 0.14);
        if (scene.fog) scene.fog.color.setHSL(bgHue, 0.85, 0.14);
        ambientLight.color.setHSL(strobeHue, 0.9, 0.45);
        sunLight.color.setHSL((strobeHue + 0.35) % 1, 1.0, 0.7);
      } else {
        strobeLight.intensity = 0;
      }

      if (companionRig.creatureType !== propsRef.current.companionType) {
        updateCompanionRig(propsRef.current.companionType);
      }

      // ============================================
      // 1. POKÉMON-STYLE 3D BATTLE ARENA STAGING
      // ============================================
      if (isBattling && bState && bState.enemy) {
        controls.enabled = false;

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

        // Move animations
        const pPos = pBase.clone();
        const oPos = oBase.clone();

        if (bState.animAction === 'player_attack') {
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

        // Position companion & opponent in Pokémon duel arena
        companionRig.root.position.copy(pPos);
        activeBattleRig.root.position.copy(oPos);

        // Update swimming/idle animations first so they cannot overwrite orientation
        companionRig.updateAnimation(time, 0.8);
        activeBattleRig.updateAnimation(time, 0.8);

        // 1. Orient companion so its face points directly at the opponent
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

        // Pokémon over-the-shoulder duel perspective camera
        const duelCamPos = new THREE.Vector3(-9.2, 3.4, 9.8);
        const duelLookTarget = new THREE.Vector3(0, 0.5, 0.5);
        camera.position.lerp(duelCamPos, 0.08);
        camera.lookAt(duelLookTarget);
      } else {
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

            const forward = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
            const right = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));
            const moveDir = new THREE.Vector3()
              .addScaledVector(forward, -kz)
              .addScaledVector(right, kx)
              .add(new THREE.Vector3(0, ky, 0));

            const isPlayerMoving = moveDir.lengthSq() > 0.001;
            if (isPlayerMoving) {
              moveDir.normalize();
            }

            // Update player (diver) coordinates in the cove (only apply drift when currents are non-zero)
            playerSwimPos.addScaledVector(moveDir, delta * 9.5 * curSpeed * sprintMultiplier);
            if (hasCurrents) {
              playerSwimPos.addScaledVector(currents, safeDelta * 0.55);
            }
            playerSwimPos.x = Math.max(-48, Math.min(48, playerSwimPos.x));
            playerSwimPos.z = Math.max(-48, Math.min(48, playerSwimPos.z));
            playerSwimPos.y = Math.max(-5.2, Math.min(10.5, playerSwimPos.y));

            camera.position.copy(playerSwimPos);
            camera.rotation.set(camPitch, camYaw, 0, 'YXZ');

            // 2. OREO COMPANION AI: Independent whale swimming alongside the player
            const companionLead = forward.clone().multiplyScalar(6.0).add(right.clone().multiplyScalar(2.6));
            companionLead.y = -0.6 + Math.sin(time * 1.1) * 0.5;
            const companionTarget = playerSwimPos.clone().add(companionLead);
            companionTarget.y = Math.max(-5.2, Math.min(8.5, companionTarget.y));

            companionSwimPos.lerp(companionTarget, delta * (isPlayerMoving ? 3.0 : 1.2));
            if (hasCurrents) {
              companionSwimPos.addScaledVector(currents, safeDelta);
            }
            companionSwimPos.x = Math.max(-48, Math.min(48, companionSwimPos.x));
            companionSwimPos.z = Math.max(-48, Math.min(48, companionSwimPos.z));
            companionSwimPos.y = Math.max(-5.2, Math.min(8.5, companionSwimPos.y));
            companionRig.root.position.copy(companionSwimPos);

            const toTarget = companionTarget.clone().sub(companionSwimPos);
            if (toTarget.lengthSq() > 0.08) {
              const swimAngle = Math.atan2(toTarget.x, toTarget.z);
              companionRig.root.rotation.y = THREE.MathUtils.lerp(companionRig.root.rotation.y, swimAngle, 0.12);
            } else {
              companionRig.root.rotation.y = THREE.MathUtils.lerp(companionRig.root.rotation.y, camYaw, 0.06);
            }

            companionRig.root.rotation.z = Math.sin(time * 3.0) * 0.06;
            companionRig.root.rotation.x = Math.sin(time * 2.0) * 0.04;
            companionRig.updateAnimation(time, curSpeed * (isPlayerMoving ? 1.6 : 0.8));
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

            companionSwimPos.set(targetX, targetY, targetZ);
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
              const followOffset = new THREE.Vector3(
                -Math.sin(orcaOrbitAngle) * -8,
                3.5,
                Math.cos(orcaOrbitAngle) * -8
              );
              const targetCamPos = companionRig.root.position.clone().add(followOffset);
              camera.position.lerp(targetCamPos, 0.06);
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
        if (isRave) {
          // RAVE CANDY PARTY: Work is paused! Whales dance & spin rapidly and erratically to Darude Sandstorm!
          worker.patrolAngle += delta * 3.6 * curSpeed;
          const raveRadius = 4.2 + Math.sin(time * 6.0 + worker.patrolAngle) * 2.5;
          const wx = worker.basePos.x + Math.cos(worker.patrolAngle) * raveRadius;
          const wz = worker.basePos.z + Math.sin(worker.patrolAngle) * raveRadius;
          const wy = worker.basePos.y + Math.sin(time * 12.0) * 1.6 + 1.2;

          worker.rig.root.position.set(wx, wy, wz);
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

      // ---------------------------------------------------------------------
      // Whale Dialogue Triggers: Gaze (5s), Hitbox Pass, & Whale-to-Whale Hitbox
      // ---------------------------------------------------------------------
      if (tickFrameCounter % 8 === 0 && propsRef.current.onWhaleSpeak) {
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

      // 4. Schooling Fish Animation
      fishList.forEach((f, idx) => {
        f.angle += delta * 0.45 * f.speed * curSpeed;
        const phaseAngle = f.angle + idx * 0.2;
        const fx = Math.cos(phaseAngle) * (f.radius + Math.sin(time + idx) * 0.65);
        const fz = f.centerZ + Math.sin(phaseAngle) * (f.radius + Math.cos(time + idx) * 0.65);
        const fy = f.y + Math.sin(time * 1.5 + idx) * 0.35;

        f.mesh.position.set(fx, fy, fz);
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

      renderer.render(scene, camera);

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
    };

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    if (resizeObserver && container) {
      resizeObserver.observe(container);
    }
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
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
