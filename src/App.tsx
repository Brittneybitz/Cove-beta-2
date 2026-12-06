import { useState, useEffect, useRef } from 'react';
import { OceanScene } from './three/OceanScene';
import { BattleModal } from './components/BattleModal';
import { RosterModal } from './components/RosterModal';
import { HudOverlay } from './components/HudOverlay';
import { ModelManagerModal } from './components/ModelManagerModal';
import { WhaleChatModal } from './components/WhaleChatModal';
import { HousingModal } from './components/HousingModal';
import { TherapyModal } from './components/TherapyModal';
import { CollegeModal } from './components/CollegeModal';
import { WhaleCourtModal, CourtCaseData, SAMPLE_WHALE_CRIMES } from './components/WhaleCourtModal';
import { WhaleJailModal } from './components/WhaleJailModal';
import { SpeciesCatalogModal } from './components/SpeciesCatalogModal';
import { PostCatchModal } from './components/PostCatchModal';
import { WhaleCryStudioModal } from './components/WhaleCryStudioModal';
import { WhaleCallResponseModal } from './components/WhaleCallResponseModal';
import { XboxTutorialModal } from './components/XboxTutorialModal';
import { WorldArchitectOverlay } from './components/WorldArchitectOverlay';
import {
  getRecommendedLayout,
  getHousesForWorldItems,
  RECOMMENDED_PRESETS_META,
} from './services/architectPresets';
import { ExpeditionModal, ExpeditionMission } from './components/ExpeditionModal';
import { CraftingShopModal } from './components/CraftingShopModal';
import { CustomSoundStudioModal } from './components/CustomSoundStudioModal';
import type { CustomSoundSlot } from './services/customSoundStorage';
import { ShellHouseInteriorModal } from './components/ShellHouseInteriorModal';
import { DramaNotificationModal, DramaEvent } from './components/DramaNotificationModal';
import { DailyQuestsModal } from './components/DailyQuestsModal';
import { StarterTutorialModal } from './components/StarterTutorialModal';
import { TitleScreen } from './components/TitleScreen';
import { TycoonCareerModal } from './components/TycoonCareerModal';
import { OverworldWorkerCard } from './components/OverworldWorkerCard';
import { SaveManagerModal } from './components/SaveManagerModal';
import { GameSaveData } from './services/saveManager';
import {
  TYCOON_PROFESSIONS,
  depositBasketIntoInventory,
  mergePayoutBasket,
  feedWorker,
  petWorker,
  promoteWorker,
} from './services/tycoonManager';
import {
  DailyQuest,
  loadSavedDailyQuests,
  saveDailyQuests,
  generateDailyQuests,
  QuestActionType,
} from './services/questManager';
import {
  WhaleSpeechBubbleData,
  generateWhaleDialogue,
  getWhaleDialect,
} from './services/whaleDialogueManager';
import {
  BattleState,
  CameraViewMode,
  CaughtCreature,
  CreatureType,
  Inventory,
  WildCreatureData,
  TimeOfDay,
  ShellHouse,
  ProfessionType,
  ControlScheme,
  PostCatchData,
  PlacedWorldItem,
  PlacedObjectType,
  ViewportRenderMode,
  GraphicsQualityPreset,
  ViewportStats,
} from './types/game';
import {
  CustomModelConfig,
  ModelTarget,
  getAllCustomModels,
  saveCustomModel,
  deleteCustomModel,
  ModelExportPreset,
} from './services/customModelStorage';
import { ensureCustomSoundsLoaded } from './services/customSoundStorage';
import { getAllCustomCries } from './services/customCryStorage';
import { soundManager } from './audio/soundManager';
import { whistleDetector } from './audio/whistleDetector';
import { organicAudioController } from './audio/organicAudioController';
import { gamepadService } from './services/gamepadService';

export type ScreenOrientationMode = 'auto' | 'landscape' | 'portrait';
export type UiScaleMode = 'auto' | 'compact' | 'standard';

const DEFAULT_MODELS_STATE: Record<ModelTarget, CustomModelConfig> = {
  // Whales
  orca: { target: 'orca', sourceType: 'default', scale: 1.0, offsetY: 0 },
  humpback: { target: 'humpback', sourceType: 'default', scale: 1.0, offsetY: 0 },
  beluga: { target: 'beluga', sourceType: 'default', scale: 1.0, offsetY: 0 },
  blueWhale: { target: 'blueWhale', sourceType: 'default', scale: 1.0, offsetY: 0 },
  narwhal: { target: 'narwhal', sourceType: 'default', scale: 1.0, offsetY: 0 },
  // Marine Animals
  shark: { target: 'shark', sourceType: 'default', scale: 1.0, offsetY: 0 },
  dolphin: { target: 'dolphin', sourceType: 'default', scale: 1.0, offsetY: 0 },
  hammerhead: { target: 'hammerhead', sourceType: 'default', scale: 1.0, offsetY: 0 },
  manta: { target: 'manta', sourceType: 'default', scale: 1.0, offsetY: 0 },
  turtle: { target: 'turtle', sourceType: 'default', scale: 1.0, offsetY: 0 },
  fish: { target: 'fish', sourceType: 'default', scale: 1.0, offsetY: 0 },
  // Third-Person Seafloor Player Character
  player: { target: 'player', sourceType: 'default', scale: 1.0, offsetY: 0 },
  // World & Sea Floor Scenery
  house: { target: 'house', sourceType: 'default', scale: 1.0, offsetY: 0 },
  kelp: { target: 'kelp', sourceType: 'default', scale: 1.0, offsetY: 0 },
  coral: { target: 'coral', sourceType: 'default', scale: 1.0, offsetY: 0 },
  memorial: { target: 'memorial', sourceType: 'default', scale: 1.0, offsetY: 0 },
  shipwreck: { target: 'shipwreck', sourceType: 'default', scale: 1.0, offsetY: 0 },
  gem: { target: 'gem', sourceType: 'default', scale: 1.0, offsetY: 0 },
  sandFloor: { target: 'sandFloor', sourceType: 'default', scale: 10.0, offsetY: 0 },
};

const DEFAULT_WORLD_ITEMS: PlacedWorldItem[] = [
  // Starter Houses
  { id: 'house-1', type: 'house', gridX: -2, gridZ: -1, worldX: -12, worldZ: -8, name: 'Nautilus Haven' },
  { id: 'house-2', type: 'house', gridX: -1, gridZ: -1, worldX: -5, worldZ: -8, name: 'Coral Cove Villa' },
  // Kelp Groves
  { id: 'kelp-1', type: 'kelp', gridX: -4, gridZ: -3, worldX: -18, worldZ: -12, name: 'Amber Kelp Grove' },
  { id: 'kelp-2', type: 'kelp', gridX: 4, gridZ: -4, worldX: 19, worldZ: -15, name: 'Eastern Kelp Canopy' },
  { id: 'kelp-3', type: 'kelp', gridX: -3, gridZ: 4, worldX: -14, worldZ: 16, name: 'Sunken Kelp Reef' },
  { id: 'kelp-4', type: 'kelp', gridX: 4, gridZ: 3, worldX: 17, worldZ: 14, name: 'Emerald Kelp Grove' },
  { id: 'kelp-5', type: 'kelp', gridX: 0, gridZ: -5, worldX: 0, worldZ: -22, name: 'Deep Abyss Kelp' },
  // Coral Reefs
  { id: 'coral-1', type: 'coral', gridX: 2, gridZ: -2, worldX: 10, worldZ: -9, name: 'Rainbow Coral Nursery' },
  { id: 'coral-2', type: 'coral', gridX: -5, gridZ: 2, worldX: -20, worldZ: 10, name: 'Staghorn Coral Reef' },
  // Memorial Shrine
  { id: 'memorial-1', type: 'memorial', gridX: -6, gridZ: -1, worldX: -24, worldZ: -4, name: 'The Memorial Shrine' },
  // Sunken Shipwreck
  { id: 'shipwreck-1', type: 'shipwreck', gridX: -2, gridZ: 5, worldX: -10, worldZ: 20, rotationY: 25, name: 'HMS Sea Queen Galleon' },
  // Gem Deposits
  { id: 'gem-1', type: 'gem', subType: 'topaz', gridX: -3, gridZ: 1, worldX: -11, worldZ: 6, name: 'Topaz Crystal Node' },
  { id: 'gem-2', type: 'gem', subType: 'quartz', gridX: 2, gridZ: -2, worldX: 9, worldZ: -8, name: 'Quartz Crystal Node' },
  { id: 'gem-3', type: 'gem', subType: 'ruby', gridX: 3, gridZ: 2, worldX: 14, worldZ: 8, name: 'Ruby Crystal Node' },
  { id: 'gem-4', type: 'gem', subType: 'sapphire', gridX: -2, gridZ: -3, worldX: -7, worldZ: -14, name: 'Sapphire Crystal Node' },
  { id: 'gem-5', type: 'gem', subType: 'amethyst', gridX: 1, gridZ: 3, worldX: 5, worldZ: 12, name: 'Amethyst Crystal Node' },
];

export default function App() {
  // GDD Full Inventory
  const [inventory, setInventory] = useState<Inventory>({
    fishTreats: 6,
    kelpSnacks: 6,
    driftwood: 25,
    coral: 20,
    stone: 15,
    iron: 10,
    sand: 30,
    topaz: 3,
    quartz: 4,
    ruby: 2,
    sapphire: 2,
    amethyst: 2,
    bloom: 2,
    seaAnemone: 2,
    standardFlutes: 1,
    silverFlutes: 0,
    goldenFlutes: 0,
    raveCandies: 1,
    whaleMeat: 0,
    sharkMeat: 0,
    playerCoins: 220,
    powerKelp: 2,
    ironShell: 2,
    swiftFin: 2,
    glowKelp: 4,
    fish: 4,
    minnow: 5,
    silverfish: 3,
    shrimp: 4,
    cake: 1,
    gift: 2,
    medicine: 3,
  });

  // Shell Houses
  const [houses, setHouses] = useState<ShellHouse[]>([
    { id: 'house-1', name: 'Nautilus Haven', gridX: 0, gridZ: 0, level: 1 },
    { id: 'house-2', name: 'Coral Cove Villa', gridX: 1, gridZ: 0, level: 1 },
  ]);

  // Caught whales
  const [roster, setRoster] = useState<CaughtCreature[]>([
    {
      id: 'oreo-starter',
      name: 'Oreo',
      type: 'orca',
      caughtAt: 'Day 1',
      level: 12,
      nickname: 'Oreo',
      rarity: 'mythic',
      personality: 'moderate',
      speciesName: 'Oreo the Primordial Whale',
      houseId: 'house-1',
      stats: { hp: 100, speed: 14, power: 22, defense: 18 },
      status: {
        hp: 100,
        maxHp: 100,
        mood: 95,
        hunger: 'well_fed',
        cleanliness: 'clean',
        sickness: 'healthy',
        honor: 100,
      },
      economy: {
        wallet: 45,
        debt: 0,
        rentBill: 5,
        electricBill: 2,
        utilityBill: 3,
        daysDelinquent: 0,
        isEvicted: false,
        isHomeless: false,
      },
      social: {
        bondPoints: 8,
      },
      career: {
        profession: 'doctor',
        level: 2,
      },
    },
    {
      id: 'barnaby-humpback',
      name: 'Barnaby',
      type: 'humpback',
      caughtAt: 'Day 2',
      level: 8,
      nickname: 'Barnaby',
      rarity: 'rare',
      personality: 'lavish',
      speciesName: 'Humpback Gambler',
      houseId: 'house-2',
      stats: { hp: 95, speed: 11, power: 20, defense: 16 },
      status: {
        hp: 95,
        maxHp: 95,
        mood: 85,
        hunger: 'well_fed',
        cleanliness: 'clean',
        sickness: 'healthy',
        honor: 70,
      },
      economy: {
        wallet: 65,
        debt: 0,
        rentBill: 6,
        electricBill: 3,
        utilityBill: 4,
        daysDelinquent: 0,
        isEvicted: false,
        isHomeless: false,
      },
      social: {
        marriedToId: 'pearl-beluga',
        bondPoints: 7,
      },
      career: {
        profession: 'miner',
        level: 2,
      },
    },
    {
      id: 'pearl-beluga',
      name: 'Pearl',
      type: 'beluga',
      caughtAt: 'Day 2',
      level: 7,
      nickname: 'Pearl',
      rarity: 'rare',
      personality: 'moderate',
      speciesName: 'Singing Arctic Beluga',
      houseId: 'house-2',
      stats: { hp: 75, speed: 12, power: 15, defense: 14 },
      status: {
        hp: 75,
        maxHp: 75,
        mood: 90,
        hunger: 'well_fed',
        cleanliness: 'clean',
        sickness: 'healthy',
        honor: 85,
      },
      economy: {
        wallet: 40,
        debt: 0,
        rentBill: 6,
        electricBill: 3,
        utilityBill: 4,
        daysDelinquent: 0,
        isEvicted: false,
        isHomeless: false,
      },
      social: {
        marriedToId: 'barnaby-humpback',
        bondPoints: 7,
      },
      career: {
        profession: 'shopkeeper',
        level: 2,
      },
    },
    {
      id: 'penny-narwhal',
      name: 'Penny',
      type: 'narwhal',
      caughtAt: 'Day 3',
      level: 9,
      nickname: 'Penny',
      rarity: 'rare',
      personality: 'frugal',
      speciesName: 'Penny-Pinching Narwhal',
      stats: { hp: 80, speed: 15, power: 18, defense: 12 },
      status: {
        hp: 80,
        maxHp: 80,
        mood: 80,
        hunger: 'well_fed',
        cleanliness: 'clean',
        sickness: 'healthy',
        honor: 95,
      },
      economy: {
        wallet: 95,
        debt: 0,
        rentBill: 4,
        electricBill: 2,
        utilityBill: 2,
        daysDelinquent: 0,
        isEvicted: false,
        isHomeless: false,
      },
      social: {
        bondPoints: 5,
      },
      career: {
        profession: 'banker',
        level: 3,
        stamina: 100,
        morale: 95,
        isWorking: true,
      },
    },
    {
      id: 'echo-dolphin',
      name: 'Echo',
      type: 'dolphin',
      caughtAt: 'Day 1',
      level: 6,
      nickname: 'Echo',
      rarity: 'uncommon',
      personality: 'moderate',
      speciesName: 'Bottlenose Kelp Harvester',
      stats: { hp: 70, speed: 22, power: 14, defense: 10 },
      status: {
        hp: 70,
        maxHp: 70,
        mood: 95,
        hunger: 'well_fed',
        cleanliness: 'clean',
        sickness: 'healthy',
        honor: 85,
      },
      economy: {
        wallet: 50,
        debt: 0,
        rentBill: 3,
        electricBill: 1,
        utilityBill: 1,
        daysDelinquent: 0,
        isEvicted: false,
        isHomeless: false,
      },
      social: {
        bondPoints: 6,
      },
      career: {
        profession: 'forager',
        level: 2,
        stamina: 90,
        morale: 100,
        isWorking: true,
      },
    },
    {
      id: 'shelly-turtle',
      name: 'Shelly',
      type: 'turtle',
      caughtAt: 'Day 2',
      level: 7,
      nickname: 'Shelly',
      rarity: 'rare',
      personality: 'frugal',
      speciesName: 'Deep-Sea Trawler Turtle',
      stats: { hp: 110, speed: 8, power: 12, defense: 25 },
      status: {
        hp: 110,
        maxHp: 110,
        mood: 90,
        hunger: 'well_fed',
        cleanliness: 'clean',
        sickness: 'healthy',
        honor: 90,
      },
      economy: {
        wallet: 70,
        debt: 0,
        rentBill: 3,
        electricBill: 1,
        utilityBill: 1,
        daysDelinquent: 0,
        isEvicted: false,
        isHomeless: false,
      },
      social: {
        bondPoints: 5,
      },
      career: {
        profession: 'fisherman',
        level: 2,
        stamina: 95,
        morale: 90,
        isWorking: true,
      },
    },
  ]);

  const [activeCompanion, setActiveCompanion] = useState<CreatureType>('orca');
  const [swimSpeed, setSwimSpeed] = useState<number>(0.5);
  const [cameraMode, setCameraMode] = useState<CameraViewMode>('free');

  // Pokémon-style Level & EXP System
  const [companionLevel, setCompanionLevel] = useState<number>(12);
  const [companionExp, setCompanionExp] = useState<number>(35);
  const [companionExpNext, setCompanionExpNext] = useState<number>(120);

  // Minecraft vs Orbit Control Scheme
  const [controlScheme, setControlScheme] = useState<ControlScheme>('minecraft');
  const [mobileMoveVector, setMobileMoveVector] = useState<{ x: number; y: number; z: number }>({ x: 0, y: 0, z: 0 });

  // Unreal Engine 5 Viewport Shading, Render Quality & Telemetry
  const [viewportRenderMode, setViewportRenderMode] = useState<ViewportRenderMode>('lit');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQualityPreset>(() => {
    try {
      const saved = localStorage.getItem('whale_cove_graphics_quality');
      if (saved === 'cinematic' || saved === 'high' || saved === 'performance') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'high';
  });
  const [viewportStats, setViewportStats] = useState<ViewportStats | null>(null);
  const [showViewportStats, setShowViewportStats] = useState<boolean>(false);

  // Shhh Mode: Mutes animals from talking/vocalizing and hides speech bubbles
  const [isShhhMode, setIsShhhMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('whale_cove_shhh_mode') === '1';
    } catch {
      return false;
    }
  });
  const isShhhModeRef = useRef<boolean>(isShhhMode);
  useEffect(() => {
    isShhhModeRef.current = isShhhMode;
    soundManager.setAnimalsMuted(isShhhMode);
  }, [isShhhMode]);

  // Third-Person Seafloor Explore Mode (walk/run/jump/swim & interact on foot)
  const [isExploreWalkMode, setIsExploreWalkMode] = useState<boolean>(false);
  const [isExplorerSprinting, setIsExplorerSprinting] = useState<boolean>(false);
  const [isExplorerSwimming, setIsExplorerSwimming] = useState<boolean>(false);
  // Walkies Mode (whale follows at a distance from behind when toggled ON; OFF by default)
  const [isWalkiesMode, setIsWalkiesMode] = useState<boolean>(false);
  const [explorerJumpTrigger, setExplorerJumpTrigger] = useState<number>(0);
  const [explorerInteractTrigger, setExplorerInteractTrigger] = useState<number>(0);
  const [nearbyInteractTarget, setNearbyInteractTarget] = useState<{ kind: string; label: string } | null>(null);

  const handleChangeGraphicsQuality = (preset: GraphicsQualityPreset) => {
    setGraphicsQuality(preset);
    try {
      localStorage.setItem('whale_cove_graphics_quality', preset);
    } catch {
      // ignore storage errors
    }
  };

  // Whistle Mic & Summon Reaction State
  const [isMicListening, setIsMicListening] = useState<boolean>(false);
  const [audioMicLevel, setAudioMicLevel] = useState<number>(0);
  const [summonTrigger, setSummonTrigger] = useState<number>(0);
  const [feedHeartTrigger, setFeedHeartTrigger] = useState<number>(0);

  // Post-Catch Inspection & Butcher Screen
  const [postCatchData, setPostCatchData] = useState<PostCatchData | null>(null);

  // Oreo speech bubble
  const [oreoBubble, setOreoBubble] = useState<{
    visible: boolean;
    x: number;
    y: number;
    text: string;
  } | null>(null);

  // Setup Whistle & Voice Detection Listener
  useEffect(() => {
    const removeListener = whistleDetector.addListener({
      onWhistle: ({ type }) => {
        // If Organic Controller is enabled in settings, emit the pitch-shifted organic cry from the user's controller!
        if (organicAudioController.getIsEnabled()) {
          organicAudioController.triggerCry('respond');
        } else {
          soundManager.playHappyWhaleCry();
        }
        setSummonTrigger((prev) => prev + 1);
        progressQuest('call_whale', 1);
        if (!isShhhModeRef.current) {
          setOreoBubble({
            visible: true,
            x: window.innerWidth / 2,
            y: Math.max(120, window.innerHeight / 2 - 120),
            text:
              type === 'whistle'
                ? '🎶 Oreo heard your whistle! *Happy chirp!* 💕🐳'
                : '🗣️ Oreo heard your voice! *Joyful chirp!* 💖',
          });
        }
        showToast(
          type === 'whistle'
            ? '🎶 Whistle heard! Oreo responded with joyful whale vocalization! 💕'
            : '🗣️ Voice heard! Oreo heard your speech and answered! 💕'
        );
      },
      onAudioLevel: (lvl) => {
        setAudioMicLevel(lvl);
      },
      onError: () => {
        setIsMicListening(false);
        organicAudioController.handleMicStateChange(false);
        showToast('Microphone access was denied or unavailable.');
      },
    });

    return () => {
      removeListener();
      whistleDetector.stop();
      organicAudioController.handleMicStateChange(false);
    };
  }, []);

  const handleToggleMic = async () => {
    if (isMicListening) {
      whistleDetector.stop();
      await organicAudioController.handleMicStateChange(false);
      setIsMicListening(false);
      setAudioMicLevel(0);
      showToast('🎤 Mic OFF');
    } else {
      const ok = await whistleDetector.start();
      if (ok) {
        setIsMicListening(true);
        await organicAudioController.handleMicStateChange(true);
        if (organicAudioController.getIsEnabled()) {
          organicAudioController.triggerCry('respond');
        } else {
          soundManager.playWhaleChirp();
        }
        showToast('🎤 Mic ON: Speak or whistle to trigger organic whale cries! 🐳');
      }
    }
  };

  // Time of Day & Environmental Events
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('midday');
  const [isRaveParty, setIsRaveParty] = useState<boolean>(false);
  const [raveSecondsLeft, setRaveSecondsLeft] = useState<number>(0);
  const [raveFrenzyCoinsEarned, setRaveFrenzyCoinsEarned] = useState<number>(0);
  const raveCountdownRef = useRef<number | null>(null);
  const raveFrenzyRef = useRef<number | null>(null);
  const [isSharkRaidActive, setIsSharkRaidActive] = useState<boolean>(false);

  // Custom 3D Models
  const [customModels, setCustomModels] = useState<Record<ModelTarget, CustomModelConfig>>(DEFAULT_MODELS_STATE);

  // Modals
  const [isModelManagerOpen, setIsModelManagerOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isRosterOpen, setIsRosterOpen] = useState(false);
  const [isHousingOpen, setIsHousingOpen] = useState(false);
  const [isCollegeOpen, setIsCollegeOpen] = useState(false);
  const [isTherapyOpen, setIsTherapyOpen] = useState(false);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [isCryStudioOpen, setIsCryStudioOpen] = useState(false);
  const [isCallResponseOpen, setIsCallResponseOpen] = useState(false);
  const [isNintendogsMode, setIsNintendogsMode] = useState(false);
  const [showNameplates, setShowNameplates] = useState(true);
  const [isXboxTutorialOpen, setIsXboxTutorialOpen] = useState(false);
  const [isExpeditionOpen, setIsExpeditionOpen] = useState(false);
  const [isSaveManagerOpen, setIsSaveManagerOpen] = useState(false);
  const [isCraftingShopOpen, setIsCraftingShopOpen] = useState(false);
  const [isCourtOpen, setIsCourtOpen] = useState(false);
  const [activeCourtCase, setActiveCourtCase] = useState<CourtCaseData | null>(null);
  const [isJailOpen, setIsJailOpen] = useState(false);
  const [isCustomSoundStudioOpen, setIsCustomSoundStudioOpen] = useState(false);
  const [customSoundInitialSlot, setCustomSoundInitialSlot] = useState<CustomSoundSlot | undefined>(undefined);
  const openCustomSoundStudio = (slot?: CustomSoundSlot) => {
    setCustomSoundInitialSlot(slot);
    setIsCustomSoundStudioOpen(true);
  };
  const [selectedHouseInteriorId, setSelectedHouseInteriorId] = useState<string | null>(null);
  const [threatLevelCap, setThreatLevelCap] = useState<number>(1);
  const [threatSurgeSeconds, setThreatSurgeSeconds] = useState<number>(300);

  // Socio-Economic Whale Speech Bubbles State
  const [whaleSpeechBubbles, setWhaleSpeechBubbles] = useState<WhaleSpeechBubbleData[]>([]);

  useEffect(() => {
    const bubbleTimer = setInterval(() => {
      const now = Date.now();
      setWhaleSpeechBubbles((prev) => {
        if (prev.length === 0) return prev;
        const next = prev.filter((b) => b.expiresAt > now);
        return next.length === prev.length ? prev : next;
      });
    }, 1000);
    return () => clearInterval(bubbleTimer);
  }, []);

  const handleWhaleSpeak = (bubble: WhaleSpeechBubbleData) => {
    if (isShhhModeRef.current) return;
    setWhaleSpeechBubbles((prev) => {
      const filtered = prev.filter((b) => b.whaleId !== bubble.whaleId);
      return [...filtered, bubble];
    });
  };

  const handleDismissWhaleBubble = (bubbleId: string) => {
    setWhaleSpeechBubbles((prev) => prev.filter((b) => b.id !== bubbleId));
  };

  const handleCatchSlackingWorker = (creatureId: string) => {
    setRoster((prev) => {
      const target = prev.find((c) => c.id === creatureId);
      if (!target || !target.career?.isSlacking) return prev;

      soundManager.playFanfare();
      showToast(`✨ Caught ya! ${target.nickname || target.name} blushed, halted their dance, and resumed working!`);

      const caughtText = generateWhaleDialogue(target, 'lavish_caught');
      handleWhaleSpeak({
        id: `caught-${Date.now()}`,
        whaleId: target.id,
        whaleName: target.nickname || target.name,
        dialect: getWhaleDialect(target),
        text: caughtText,
        screenPos: { x: window.innerWidth / 2, y: window.innerHeight / 2 - 50 },
        expiresAt: Date.now() + 6500,
      });

      return prev.map((c) => {
        if (c.id === creatureId) {
          return {
            ...c,
            career: {
              ...c.career,
              isSlacking: false,
            },
          };
        }
        return c;
      });
    });
  };

  // Title Screen (Fade-in splash with Whale Cove emblem & Start trigger)
  const [showTitleScreen, setShowTitleScreen] = useState(true);

  // Starter Tutorial & Guide (Auto opens on first visit with coin rewards)
  const [isStarterTutorialOpen, setIsStarterTutorialOpen] = useState(() => {
    return !localStorage.getItem('whale_cove_seen_starter_tutorial_v1');
  });

  // Ocean Tycoon Overworld Workers & Career System
  const [isTycoonOpen, setIsTycoonOpen] = useState(false);
  const [selectedWorkerForCard, setSelectedWorkerForCard] = useState<{
    creatureId: string;
    screenPos: { x: number; y: number };
  } | null>(null);
  const [workerCareTrigger, setWorkerCareTrigger] = useState<{
    creatureId: string;
    type: 'pet' | 'feed';
    timestamp: number;
  } | null>(null);

  // High-Stakes Gambling & Feud Drama State
  const [activeDramaEvent, setActiveDramaEvent] = useState<DramaEvent | null>(null);
  const [dramaFeed, setDramaFeed] = useState<DramaEvent[]>([]);

  // Daily Quests System
  const [isQuestsOpen, setIsQuestsOpen] = useState(false);
  const [dailyQuests, setDailyQuests] = useState<DailyQuest[]>(() => {
    return loadSavedDailyQuests().quests;
  });
  const [questBonusClaimed, setQuestBonusClaimed] = useState<boolean>(() => {
    return loadSavedDailyQuests().bonusClaimed;
  });

  // Save quests to storage whenever updated
  useEffect(() => {
    saveDailyQuests(dailyQuests, questBonusClaimed);
  }, [dailyQuests, questBonusClaimed]);

  const progressQuest = (actionType: QuestActionType, amount = 1) => {
    setDailyQuests((prevQuests) => {
      let anyJustCompleted = false;
      let completedQuestTitle = '';

      const updated = prevQuests.map((q) => {
        if (q.actionType === actionType && !q.completed) {
          const nextCount = q.currentCount + amount;
          const isDone = nextCount >= q.targetCount;
          if (isDone) {
            anyJustCompleted = true;
            completedQuestTitle = q.title;
          }
          return {
            ...q,
            currentCount: nextCount,
            completed: isDone,
          };
        }
        return q;
      });

      if (anyJustCompleted) {
        soundManager.playCatchSuccess();
        showToast(`🎯 Quest Complete: "${completedQuestTitle}"! Open Daily Quests to claim your coins!`);
      }

      return updated;
    });
  };

  const handleClaimQuest = (questId: string) => {
    const quest = dailyQuests.find((q) => q.id === questId);
    if (!quest || !quest.completed || quest.claimed) return;

    setInventory((prev) => ({
      ...prev,
      playerCoins: prev.playerCoins + quest.coinReward,
    }));

    setDailyQuests((prev) =>
      prev.map((q) => (q.id === questId ? { ...q, claimed: true } : q))
    );

    showToast(`🎉 Claimed +${quest.coinReward} Coins for completing "${quest.title}"!`);
  };

  const handleClaimQuestBonus = () => {
    if (questBonusClaimed) return;
    const allDone = dailyQuests.length > 0 && dailyQuests.every((q) => q.completed);
    if (!allDone) return;

    setInventory((prev) => ({
      ...prev,
      playerCoins: prev.playerCoins + 100,
      goldenFlutes: prev.goldenFlutes + 1,
    }));
    setQuestBonusClaimed(true);
    showToast(`🌟 GRAND BONUS CLAIMED! +100 Coins & +1 Golden Sea Flute! 🎁`);
  };

  const handleRefreshQuests = () => {
    const fresh = generateDailyQuests();
    setDailyQuests(fresh);
    setQuestBonusClaimed(false);
    showToast('🔄 Refreshed Daily Quests! New ocean objectives assigned!');
  };

  const handleCompleteExpedition = (loot: ExpeditionMission['lootTable'], whaleId: string) => {
    setInventory((prev) => ({
      ...prev,
      playerCoins: prev.playerCoins + loot.coins,
      driftwood: prev.driftwood + (loot.driftwood || 0),
      iron: prev.iron + (loot.iron || 0),
      topaz: loot.gemType === 'topaz' ? prev.topaz + (loot.gemCount || 0) : prev.topaz,
      quartz: loot.gemType === 'quartz' ? prev.quartz + (loot.gemCount || 0) : prev.quartz,
      ruby: loot.gemType === 'ruby' ? prev.ruby + (loot.gemCount || 0) : prev.ruby,
      sapphire: loot.gemType === 'sapphire' ? prev.sapphire + (loot.gemCount || 0) : prev.sapphire,
      amethyst: loot.gemType === 'amethyst' ? prev.amethyst + (loot.gemCount || 0) : prev.amethyst,
    }));
    const explorer = roster.find((w) => w.id === whaleId);
    showToast(`⚓ Expedition Complete! ${explorer?.nickname || 'Your whale'} salvaged ${loot.coins} coins & ocean artifacts!`);
  };

  // Seabed World Items & Snap-Placing State
  const [worldItems, setWorldItems] = useState<PlacedWorldItem[]>(() => {
    try {
      const saved = localStorage.getItem('whale_cove_world_items');
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_WORLD_ITEMS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('whale_cove_world_items', JSON.stringify(worldItems));
    } catch {}
  }, [worldItems]);

  const [isArchitectMode, setIsArchitectMode] = useState<boolean>(false);
  const [architectItemType, setArchitectItemType] = useState<PlacedObjectType>('house');
  const [architectGemType, setArchitectGemType] = useState<'topaz' | 'quartz' | 'ruby' | 'sapphire' | 'amethyst'>('topaz');
  const [architectRotationDeg, setArchitectRotationDeg] = useState<number>(0);
  const [isArchitectRemoveMode, setIsArchitectRemoveMode] = useState<boolean>(false);
  const [isArchitectSnapEnabled, setIsArchitectSnapEnabled] = useState<boolean>(true);

  // Keyboard shortcut listener for Architect mode: 'R' to rotate, 'G' to toggle snap, 'Esc' to exit
  useEffect(() => {
    if (!isArchitectMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'r' || e.key === 'R') {
        setArchitectRotationDeg((prev) => (prev + 45) % 360);
        soundManager.playClick();
      } else if (e.key === 'g' || e.key === 'G') {
        setIsArchitectSnapEnabled((prev) => !prev);
        soundManager.playClick();
      } else if (e.key === 'p' || e.key === 'P') {
        handleApplyRecommendedPlacement('sanctuary');
      } else if (e.key === 'Escape') {
        setIsArchitectMode(false);
        soundManager.playClick();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isArchitectMode]);

  const handlePlaceWorldItem = (item: PlacedWorldItem) => {
    setWorldItems((prev) => [...prev, item]);
    if (item.type === 'house') {
      const newHouse: ShellHouse = {
        id: item.id,
        name: item.name,
        gridX: item.gridX,
        gridZ: item.gridZ,
        level: 1,
      };
      setHouses((prev) => [...prev, newHouse]);
    }
    progressQuest('place_architect', 1);
    showToast(`🏗️ Placed ${item.name} at (${item.worldX}, ${item.worldZ})!`);
  };

  const handleRemoveWorldItem = (id: string) => {
    setWorldItems((prev) => prev.filter((i) => i.id !== id));
    setHouses((prev) => prev.filter((h) => h.id !== id));
    showToast('🗑️ Removed item from seabed.');
  };

  const handleApplyRecommendedPlacement = (presetId: 'sanctuary' | 'atlantis' | 'coral' = 'sanctuary') => {
    const recommendedItems = getRecommendedLayout(presetId);
    setWorldItems(recommendedItems);
    const derivedHouses = getHousesForWorldItems(recommendedItems);
    setHouses(derivedHouses);
    soundManager.playFanfare();
    setFeedHeartTrigger((prev) => prev + 1);
    const meta = RECOMMENDED_PRESETS_META.find((p) => p.id === presetId);
    showToast(`✨ Recommended layout "${meta?.name || 'Sanctuary Cove'}" applied! (${recommendedItems.length} objects & platforms arranged)`);
  };

  const handleResetDefaultLayout = () => {
    setWorldItems(DEFAULT_WORLD_ITEMS);
    setHouses([
      { id: 'house-1', name: 'Nautilus Haven', gridX: 0, gridZ: 0, level: 1 },
      { id: 'house-2', name: 'Coral Cove Villa', gridX: 1, gridZ: 0, level: 1 },
    ]);
    soundManager.playBubble();
    showToast('↺ Reset seabed cove to default starter layout.');
  };

  const handleClearAllWorldItems = () => {
    setWorldItems([]);
    setHouses([]);
    try {
      localStorage.setItem('whale_cove_world_items', JSON.stringify([]));
    } catch {}
    soundManager.playBubble();
    showToast('🧹 Cleared all seabed objects! Blank canvas ready to build fresh from scratch.');
  };

  const handleApplySaveState = (saveData: GameSaveData) => {
    if (Array.isArray(saveData.worldItems)) {
      setWorldItems(saveData.worldItems);
      try {
        localStorage.setItem('whale_cove_world_items', JSON.stringify(saveData.worldItems));
      } catch {}
    }
    if (Array.isArray(saveData.houses)) {
      setHouses(saveData.houses);
    }
    if (saveData.inventory) {
      setInventory(saveData.inventory);
    }
    if (Array.isArray(saveData.roster) && saveData.roster.length > 0) {
      setRoster(saveData.roster);
    }
    if (saveData.timeOfDay) {
      setTimeOfDay(saveData.timeOfDay);
    }
    if (saveData.customModels) {
      setCustomModels(saveData.customModels);
      for (const cfg of Object.values(saveData.customModels)) {
        saveCustomModel(cfg);
      }
    }
    soundManager.playFanfare();
    showToast(`⚡ Restored save state "${saveData.name}"!`);
  };

  const handleWipeBlankSlate = () => {
    setWorldItems([]);
    setHouses([]);
    try {
      localStorage.setItem('whale_cove_world_items', JSON.stringify([]));
    } catch {}
    soundManager.playBubble();
    showToast('🧹 Ocean floor wiped clean to a 100% blank slate! You have an empty seabed.');
  };

  // Keyboard shortcut listener for Save Manager (F5 or Alt+S)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'F5' || (e.altKey && (e.key === 's' || e.key === 'S'))) {
        e.preventDefault();
        soundManager.playClick();
        setIsSaveManagerOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Check for Xbox controller connection and offer beginner tutorial
  useEffect(() => {
    const checkTutorialOffer = () => {
      const state = gamepadService.getLiveState();
      if (state.connected) {
        try {
          const seen = localStorage.getItem('whale_cove_seen_xbox_tutorial');
          if (!seen) {
            setIsXboxTutorialOpen(true);
            localStorage.setItem('whale_cove_seen_xbox_tutorial', 'true');
          }
        } catch {}
      }
    };
    const timer = setTimeout(checkTutorialOffer, 1500);
    return () => clearTimeout(timer);
  }, []);

  const handlePetOreo = () => {
    soundManager.playCuteCry();
    setFeedHeartTrigger((prev) => prev + 1);
    progressQuest('pet_oreo', 1);
    setRoster((prev) =>
      prev.map((w) =>
        w.id === 'oreo-starter'
          ? {
              ...w,
              social: {
                ...w.social,
                bondPoints: (w.social.bondPoints || 0) + 1,
              },
              status: {
                ...w.status,
                mood: Math.min(100, (w.status.mood || 80) + 5),
              },
            }
          : w
      )
    );
    showToast('💖 You petted Oreo! *Happy purr & gentle clicks!* (+1 Bond)');
  };

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isResourcesHidden, setIsResourcesHidden] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('whale_cove_resources_hidden');
      if (saved !== null) return saved === 'true';
      return typeof window !== 'undefined' && window.innerWidth < 900;
    } catch {
      return false;
    }
  });

  // Custom Screen Orientation & Responsive UI Scale
  const [screenOrientation, setScreenOrientation] = useState<ScreenOrientationMode>(() => {
    try {
      const saved = localStorage.getItem('whale_cove_screen_orientation');
      if (saved === 'landscape' || saved === 'portrait' || saved === 'auto') return saved;
    } catch {}
    return 'auto';
  });

  const [uiScale, setUiScale] = useState<UiScaleMode>(() => {
    try {
      const saved = localStorage.getItem('whale_cove_ui_scale');
      if (saved === 'compact' || saved === 'standard' || saved === 'auto') return saved;
    } catch {}
    return 'auto';
  });

  const [viewportDims, setViewportDims] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  useEffect(() => {
    const updateDims = () => {
      setViewportDims({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', updateDims);
    window.addEventListener('orientationchange', updateDims);
    return () => {
      window.removeEventListener('resize', updateDims);
      window.removeEventListener('orientationchange', updateDims);
    };
  }, []);

  const handleChangeScreenOrientation = async (mode: ScreenOrientationMode) => {
    setScreenOrientation(mode);
    try {
      localStorage.setItem('whale_cove_screen_orientation', mode);
    } catch {}

    const orientationApi = (typeof screen !== 'undefined' ? screen.orientation : null) as
      | (ScreenOrientation & { lock?: (o: string) => Promise<void>; unlock?: () => void })
      | null;

    if (orientationApi) {
      try {
        if (mode === 'auto') {
          orientationApi.unlock?.();
        } else {
          await orientationApi.lock?.(mode);
        }
      } catch {
        // Browsers outside fullscreen or inside iframes block native OS lock;
        // container aspect-framing below handles visual orientation seamlessly.
      }
    }
    showToast(
      mode === 'auto'
        ? '📱 Screen Orientation: Auto (Responsive)'
        : mode === 'landscape'
        ? '📱 Screen Orientation: Landscape Frame'
        : '📱 Screen Orientation: Portrait Frame'
    );
  };

  const handleChangeUiScale = (mode: UiScaleMode) => {
    setUiScale(mode);
    try {
      localStorage.setItem('whale_cove_ui_scale', mode);
    } catch {}
    showToast(
      mode === 'auto'
        ? '📐 UI Scale: Auto (Mobile & Tablet Fit)'
        : mode === 'compact'
        ? '📐 UI Scale: Compact Mobile'
        : '📐 UI Scale: Standard Desktop'
    );
  };

  const handleToggleResources = () => {
    setIsResourcesHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('whale_cove_resources_hidden', String(next));
      } catch {}
      soundManager.playClick();
      return next;
    });
  };

  // Tab cycling via Xbox LB/RB or D-pad Left/Right
  const TAB_ORDER = [
    'quests',
    'callResponse',
    'housing',
    'college',
    'therapy',
    'catalog',
    'models',
    'roster',
    'cryStudio',
    'settings',
  ] as const;
  const [activeTabIdx, setActiveTabIdx] = useState<number>(0);

  const cycleTab = (dir: 1 | -1) => {
    const nextIdx = (activeTabIdx + dir + TAB_ORDER.length) % TAB_ORDER.length;
    setActiveTabIdx(nextIdx);
    const tabName = TAB_ORDER[nextIdx];

    setIsQuestsOpen(tabName === 'quests');
    setIsCallResponseOpen(tabName === 'callResponse');
    setIsHousingOpen(tabName === 'housing');
    setIsCollegeOpen(tabName === 'college');
    setIsTherapyOpen(tabName === 'therapy');
    setIsCatalogOpen(tabName === 'catalog');
    setIsModelManagerOpen(tabName === 'models');
    setIsRosterOpen(tabName === 'roster');
    setIsCryStudioOpen(tabName === 'cryStudio');
    setIsSettingsOpen(tabName === 'settings');

    soundManager.playBubble();
    const tabLabels: Record<string, string> = {
      quests: '🎯 Daily Pod Quests',
      callResponse: '🐋 Call & Response Listener',
      housing: '🏠 Housing & Bills',
      college: '🎓 College & Careers',
      therapy: '💖 Therapy & Drama',
      catalog: '📖 50 Species Dex',
      models: '📦 3D Model Manager',
      roster: '🏆 Pod Roster',
      cryStudio: '🎙️ Whale Cry Studio',
      settings: '⚙️ Settings & Xbox Mapping',
    };
    showToast(`🎮 Tab: ${tabLabels[tabName] || tabName} (LB/RB to switch, B to close)`);
  };

  const closeAllModals = () => {
    setIsQuestsOpen(false);
    setIsCallResponseOpen(false);
    setIsHousingOpen(false);
    setIsCollegeOpen(false);
    setIsTherapyOpen(false);
    setIsCatalogOpen(false);
    setIsModelManagerOpen(false);
    setIsRosterOpen(false);
    setIsCryStudioOpen(false);
    setIsChatOpen(false);
    setIsSettingsOpen(false);
    soundManager.playClick();
  };

  const handleCallWhaleFromController = () => {
    if (organicAudioController.getIsEnabled()) {
      organicAudioController.triggerCry('respond');
    } else {
      soundManager.playHappyWhaleCry();
    }
    setSummonTrigger((prev) => prev + 1);
    progressQuest('call_whale', 1);
    if (!isShhhModeRef.current) {
      setOreoBubble({
        visible: true,
        x: window.innerWidth / 2,
        y: Math.max(120, window.innerHeight / 2 - 120),
        text: '🎮 *Joyful chirp!* Oreo heard your Xbox controller call! 🐋💕',
      });
    }
    showToast('🎮 [RT] Whistled to Oreo with Xbox Controller! Oreo is swimming to you! 🌊');
  };

  // Xbox Controller Action Listeners
  useEffect(() => {
    const unsub = gamepadService.onAction((action) => {
      if (action === 'callWhale') {
        handleCallWhaleFromController();
      } else if (action === 'nextTab') {
        cycleTab(1);
      } else if (action === 'prevTab') {
        cycleTab(-1);
      } else if (action === 'backOrClose') {
        closeAllModals();
      } else if (action === 'screenCall') {
        setIsNintendogsMode((prev) => {
          const next = !prev;
          if (next) {
            soundManager.playHappyWhaleCry();
            showToast('🐾 [X] Oreo swam right up to the screen! (Nintendogs mode)');
          } else {
            soundManager.playBubble();
            showToast('🌊 Back to open swimming');
          }
          return next;
        });
      } else if (action === 'cryStudio') {
        setIsCryStudioOpen((prev) => !prev);
      } else if (action === 'toggleSettings') {
        setIsSettingsOpen((prev) => !prev);
      } else if (action === 'toggleResources') {
        handleToggleResources();
      } else if (action === 'interact') {
        if (isNintendogsMode) {
          handlePetOreo();
        }
      }
    });

    return () => unsub();
  }, [isNintendogsMode, activeTabIdx]);

  // Load saved models, custom MP3 sounds, and custom whale cries on startup
  useEffect(() => {
    getAllCustomModels()
      .then((stored) => {
        if (stored && Object.keys(stored).length > 0) {
          setCustomModels((prev) => ({
            ...prev,
            ...stored,
          }));
        }
      })
      .catch(() => {});

    ensureCustomSoundsLoaded().catch(() => {});
    getAllCustomCries().catch(() => {});
  }, []);

  const customModelCount = Object.values(customModels).filter(
    (m) =>
      m &&
      (m.sourceType !== 'default' ||
        !!m.skinFileName ||
        (m.individualSkins && Object.keys(m.individualSkins).length > 0) ||
        (m.individualModels && Object.keys(m.individualModels).length > 0) ||
        (m.fishTypes && m.fishTypes.length > 0))
  ).length;

  const [wildEncounterTrigger, setWildEncounterTrigger] = useState<number>(0);

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 2800);
  };

  // Toggle Third-Person Seafloor Explore Mode with [V] hotkey
  const toggleExploreWalkMode = () => {
    setIsExploreWalkMode((prev) => {
      const next = !prev;
      if (next) {
        soundManager.playBubble();
        showToast('🚶 Explore Mode ON — WASD Walk · Double-Space Swim · W Walk · E Interact');
      } else {
        setIsExplorerSprinting(false);
        setIsExplorerSwimming(false);
        setNearbyInteractTarget(null);
        soundManager.playBubble();
        showToast('🌊 Camera Swim Mode Restored');
      }
      return next;
    });
  };

  const handleToggleExplorerSwimming = () => {
    const next = !isExplorerSwimming;
    setIsExplorerSwimming(next);
    if (next) {
      soundManager.playBubble();
      showToast('🏊 3rd-Person Swim ON — Arrows Swim · Space Up · C Dive · W Walk Mode');
    } else {
      soundManager.playSplash();
      showToast('🚶 Returned to Walk Mode');
    }
  };

  const toggleWalkiesMode = () => {
    setIsWalkiesMode((prev) => {
      const next = !prev;
      if (next) {
        soundManager.playHappyWhaleCry();
        showToast('🐾 Walkies Mode ON — Whale will follow behind you at a distance');
      } else {
        soundManager.playBubble();
        showToast('🌊 Walkies Mode OFF — Whale is roaming freely in the cove');
      }
      return next;
    });
  };

  const toggleShhhMode = () => {
    setIsShhhMode((prev) => {
      const next = !prev;
      isShhhModeRef.current = next;
      soundManager.setAnimalsMuted(next);
      try {
        localStorage.setItem('whale_cove_shhh_mode', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      if (next) {
        setWhaleSpeechBubbles([]);
        setOreoBubble(null);
        showToast('🤫 Shhh ON — Animals muted & speech bubbles hidden');
      } else {
        soundManager.playBubble();
        showToast('🗣️ Shhh OFF — Animals can talk & show bubbles again');
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (showTitleScreen) return;
      if (e.code === 'KeyV') {
        toggleExploreWalkMode();
      } else if (e.code === 'KeyF') {
        toggleWalkiesMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showTitleScreen]);

  // Periodic Life Simulation Loop (Bills, Jobs, Health)
  useEffect(() => {
    const simTimer = setInterval(() => {
      setRoster((prevRoster) => {
        return prevRoster.map((whale) => {
          // Profession perks
          let addedWallet = 0;
          if (whale.career.profession === 'shopkeeper') {
            addedWallet += 5 * whale.career.level;
          } else if (whale.career.profession === 'banker') {
            addedWallet += Math.floor(whale.economy.wallet * 0.05) + 3;
          }

          // Rent, Compounding Escalating Interest & Bill Ledger
          const billsDue = whale.economy.rentBill + whale.economy.electricBill + whale.economy.utilityBill;
          let currentWallet = whale.economy.wallet + addedWallet;
          let currentDebt = whale.economy.debt;
          let daysDelinquent = whale.economy.daysDelinquent;
          let isEvicted = whale.economy.isEvicted;
          let accumulatedInterest = whale.economy.accumulatedInterest || 0;

          // Banker college route perk: Bankers have much slower compounding interest rate on home debts
          const isBanker = whale.career.profession === 'banker';
          const bankerLvl = isBanker ? (whale.career.level || 1) : 0;
          // Banker whale gets 1% - 3% interest (slower rate), pod gets 6% if pod has a banker, otherwise standard 18%
          const podHasBanker = roster.some((r) => r.career.profession === 'banker');
          const interestRate = isBanker
            ? Math.max(0.01, 0.04 - bankerLvl * 0.006)
            : podHasBanker
            ? 0.06
            : 0.18;

          // Lavish whales spend extravagantly on accessories
          if (whale.personality === 'lavish' && Math.random() < 0.3) {
            currentWallet = Math.max(0, currentWallet - 12);
          }

          if (currentWallet >= billsDue) {
            currentWallet -= billsDue;
            // Pay off some debt if surplus exists
            if (currentDebt > 0 && currentWallet > 0) {
              const debtPayment = Math.min(currentDebt, Math.floor(currentWallet * 0.5));
              currentDebt -= debtPayment;
              currentWallet -= debtPayment;
            }
            if (currentDebt === 0) {
              daysDelinquent = 0;
            }
          } else {
            const shortfall = billsDue - currentWallet;
            currentWallet = 0;
            currentDebt += shortfall;
            daysDelinquent += 1;

            // Compounding interest charged if unpaid within delinquent cycles
            if (daysDelinquent >= 2 && currentDebt > 0) {
              const interestCharge = Math.max(1, Math.ceil(currentDebt * interestRate));
              currentDebt += interestCharge;
              accumulatedInterest += interestCharge;
            }

            // Eviction to The Reef in 10 days of delinquent debt
            if (daysDelinquent >= 10 && !isEvicted) {
              isEvicted = true;
              soundManager.playAttackCrash();
              showToast(`⚠️ EVICTION: ${whale.name} has been evicted to The Reef due to 10 days of unpaid debt (${currentDebt}🪙 debt)!`);
            }
          }

          let isDeceased = whale.status.isDeceased || false;
          let causeOfDeath = whale.status.causeOfDeath;
          let currentHp = whale.status.hp;
          let currentMood = whale.status.mood;

          // 1. Hunger Progression & 10-Day Famished Death Countdown
          let hunger: 'well_fed' | 'little_hungry' | 'starving' | 'famished' = whale.status.hunger || 'well_fed';
          let famishedDaysLeft = whale.status.famishedDaysLeft !== undefined ? whale.status.famishedDaysLeft : 10;

          if (Math.random() < 0.35) {
            if (hunger === 'well_fed') hunger = 'little_hungry';
            else if (hunger === 'little_hungry') hunger = 'starving';
            else if (hunger === 'starving') hunger = 'famished';
          }

          if (hunger === 'famished' && !isDeceased) {
            famishedDaysLeft -= 1;
            currentHp = Math.max(5, currentHp - 8);
            currentMood = Math.max(0, currentMood - 15);
            if (famishedDaysLeft <= 0) {
              isDeceased = true;
              causeOfDeath = 'Passed away from starvation after 10 days famished';
              soundManager.playAttackCrash();
              showToast(`🕊️ IN MEMORIAM: ${whale.name} has gone to sleep with the fishes. They were left famished without eating for 10 days.`);
            } else if (famishedDaysLeft <= 3) {
              showToast(`🚨 FAMISHED DANGER: ${whale.name} will die in ${famishedDaysLeft} days if not fed!`);
            }
          } else if (hunger === 'starving') {
            currentHp = Math.max(10, currentHp - 4);
            currentMood = Math.max(10, currentMood - 10);
            famishedDaysLeft = 10;
          } else {
            famishedDaysLeft = 10;
          }

          // 2. Cleanliness States (clean, normal, dirty, neglected)
          let cleanliness: 'clean' | 'normal' | 'dirty' | 'neglected' = whale.status.cleanliness || 'clean';
          if (Math.random() < 0.30) {
            if (cleanliness === 'clean') cleanliness = 'normal';
            else if (cleanliness === 'normal') cleanliness = 'dirty';
            else if (cleanliness === 'dirty') cleanliness = 'neglected';
          }
          if (cleanliness === 'neglected') {
            currentMood = Math.max(5, currentMood - 10);
          }

          // 3. Sickness States (healthy, little_cold, sick, very_sick, terminal) & Infirmary Admissions
          let sickness = whale.status.sickness || 'healthy';
          let sickDaysCount = whale.status.sickDaysCount || 0;
          let inInfirmary = whale.status.inInfirmary || false;
          let infirmaryDaysLeft = whale.status.infirmaryDaysLeft !== undefined ? whale.status.infirmaryDaysLeft : 10;
          let sicknessDaysLeft = whale.status.sicknessDaysLeft !== undefined ? whale.status.sicknessDaysLeft : 10;

          // Sickness inception from being left without food or getting too dirty
          if (sickness === 'healthy' && !isDeceased) {
            const dirtRisk = cleanliness === 'neglected' ? 0.45 : cleanliness === 'dirty' ? 0.25 : 0.04;
            const hungerRisk = hunger === 'famished' ? 0.50 : hunger === 'starving' ? 0.25 : 0.04;
            if (Math.random() < Math.max(dirtRisk, hungerRisk)) {
              sickness = 'little_cold';
              sickDaysCount = 1;
              showToast(`🤧 SICKNESS ONSET: ${whale.name} caught a little cold from being ${cleanliness === 'neglected' ? 'neglected & dirty' : hunger === 'famished' ? 'famished' : 'unattended'}! Give them medicine before it worsens.`);
            }
          } else if (sickness !== 'healthy' && !isDeceased) {
            // Sickness worsens without medicine
            sickDaysCount += 1;
            if (sickness === 'little_cold' && sickDaysCount >= 2) {
              sickness = 'sick';
              currentHp = Math.max(10, currentHp - 5);
              showToast(`🤒 ${whale.name}'s cold worsened into sickness! Needs Ocean Medicine.`);
            } else if (sickness === 'sick' && sickDaysCount >= 4) {
              sickness = 'very_sick';
              currentHp = Math.max(5, currentHp - 10);
              showToast(`🤢 ${whale.name} is now VERY SICK without medicine!`);
            } else if (sickness === 'very_sick' && sickDaysCount >= 7) {
              sickness = 'terminal';
              sicknessDaysLeft = 10;
              currentHp = Math.max(5, currentHp - 15);
              showToast(`🚨 ${whale.name} entered TERMINAL condition! Will die in 10 days if not cured!`);
            }

            // Serious illness check: after 5 days, sent to infirmary
            const isSerious = sickness === 'sick' || sickness === 'very_sick' || sickness === 'terminal';
            if (sickDaysCount >= 5 && !inInfirmary && isSerious) {
              inInfirmary = true;
              infirmaryDaysLeft = 10;
              soundManager.playAttackCrash();
              showToast(`🏥 INFIRMARY TRANSFER: ${whale.name}'s illness lasted 5 days without medicine! Admitted to the Infirmary. You have 10 days to heal them, or they will die!`);
            }

            // Infirmary 10-day countdown before death
            if (inInfirmary) {
              infirmaryDaysLeft -= 1;
              if (infirmaryDaysLeft <= 0) {
                isDeceased = true;
                causeOfDeath = 'Passed away from untreated illness in the infirmary after 10 days';
                soundManager.playAttackCrash();
                showToast(`🕊️ IN MEMORIAM: ${whale.name} was not healed within 10 days in the infirmary and has gone to sleep with the fishes.`);
              } else if (infirmaryDaysLeft <= 3) {
                showToast(`⚠️ INFIRMARY CRITICAL: Only ${infirmaryDaysLeft} days left to heal ${whale.name} in the infirmary!`);
              }
            } else if (sickness === 'terminal') {
              sicknessDaysLeft -= 1;
              if (sicknessDaysLeft <= 0) {
                isDeceased = true;
                causeOfDeath = 'Passed away from untreated terminal illness after 10 days';
                soundManager.playAttackCrash();
                showToast(`🕊️ IN MEMORIAM: ${whale.name} succumbed to terminal illness after 10 days.`);
              }
            }
          }

          // 4. The Reef (Homelessness) & Drug Crisis (40% starting drugs chance on the reef)
          let isAlcoholic = whale.status.isAlcoholic || false;
          let isAddicted = whale.status.isAddicted || false;
          let daysOnStreet = whale.status.daysOnStreet || 0;

          if (isEvicted && !isDeceased) {
            // Whales left on the reef have 40% chance of starting drugs
            if ((!isAlcoholic && !isAddicted) && Math.random() < 0.40) {
              isAlcoholic = true;
              isAddicted = true;
              sickness = 'sick';
              daysOnStreet = 1;
              soundManager.playAttackCrash();
              showToast(`💔 REEF CRISIS: ${whale.name} started drugs while homeless on The Reef (40% risk)! They have 10 days to get cleaned up, rehabbed, and healed in the infirmary or they will sleep with the fishes!`);
            }

            if (isAlcoholic || isAddicted || sickness !== 'healthy') {
              daysOnStreet += 1;
              // 10-day threshold before "sleeping with the fishes" forever (The Memorial)
              if (daysOnStreet >= 10) {
                isDeceased = true;
                causeOfDeath = 'Slept with the fishes after 10 days of untreated drug crisis on the reef';
                soundManager.playAttackCrash();
                showToast(`🕊️ IN MEMORIAM: ${whale.name} has gone to sleep with the fishes. They were not cleaned up, rehabbed, and healed in time.`);
              } else if (daysOnStreet >= 7) {
                showToast(`⚠️ REEF URGENT: Only ${10 - daysOnStreet} days left to get ${whale.name} cleaned up, rehabbed, and healed in the infirmary!`);
              }
            }
          }

          // 5. Incarcerated Whales in Whale Jail & In-Jail Rehab Chance
          let inJail = whale.status.inJail || false;
          let jailDaysLeft = whale.status.jailDaysLeft ?? 5;
          let inRehabInJail = whale.status.inRehabInJail || false;
          let powerBonus = 0;
          let defBonus = 0;
          let spdBonus = 0;

          if (inJail && !isDeceased) {
            jailDaysLeft = Math.max(0, jailDaysLeft - 1);
            // In Whale Jail, whales have a chance of seeking rehab
            if (!inRehabInJail && Math.random() < 0.40) {
              inRehabInJail = true;
              isAlcoholic = false;
              isAddicted = false;
              powerBonus = 4;
              defBonus = 4;
              spdBonus = 4;
              currentMood = 95;
              soundManager.playLevelUpFanfare();
              showToast(`🌱 REHAB IN JAIL: ${whale.name} sought rehab while in Whale Jail! Alcoholism cleared & +4 Power, +4 Def, +4 Spd!`);
            }

            if (jailDaysLeft <= 0) {
              inJail = false;
              inRehabInJail = false;
              currentMood = 90;
              soundManager.playCatchSuccess();
              showToast(`🔓 SENTENCE COMPLETE: ${whale.name} served their term and stepped out of Whale Jail a reformed citizen!`);
            }
          }

          return {
            ...whale,
            stats: {
              ...whale.stats,
              power: whale.stats.power + powerBonus,
              defense: whale.stats.defense + defBonus,
              speed: whale.stats.speed + spdBonus,
            },
            status: {
              ...whale.status,
              hp: currentHp,
              mood: currentMood,
              hunger,
              famishedDaysLeft,
              cleanliness,
              sickness,
              sickDaysCount,
              sicknessDaysLeft,
              inInfirmary,
              infirmaryDaysLeft,
              isAlcoholic,
              isAddicted,
              isDepressed: isAlcoholic || (whale.status.isDepressed || false) || currentMood < 40,
              isAggressive: (isAlcoholic || (whale.status.isDepressed || false) || currentMood < 40) && isAddicted,
              inJail,
              jailDaysLeft,
              inRehabInJail,
              daysOnStreet,
              isDeceased,
              causeOfDeath,
              injuryState: currentHp < 20 ? 'dying' : currentHp < 50 ? 'injured' : 'healthy',
            },
            economy: {
              ...whale.economy,
              wallet: currentWallet,
              debt: currentDebt,
              daysDelinquent,
              isEvicted,
              isHomeless: isEvicted,
              accumulatedInterest,
              interestRate,
            },
          };
        });
      });

      // Whales ONLY become aggressive if they get depressed and start drugs!
      // Aggressive whales have a 30% chance of going to court and will be tried by a jury of your whales in a cutscene discussing their crimes.
      const aggressiveWhales = roster.filter(
        (w) =>
          !w.status.inJail &&
          !w.status.isDeceased &&
          (w.status.isAggressive ||
            ((w.status.isDepressed || w.status.isAlcoholic || (w.status.mood !== undefined && w.status.mood < 40)) &&
              w.status.isAddicted))
      );

      if (aggressiveWhales.length > 0 && Math.random() < 0.30 && !isCourtOpen) {
        const offender = aggressiveWhales[Math.floor(Math.random() * aggressiveWhales.length)];
        const crime = SAMPLE_WHALE_CRIMES[Math.floor(Math.random() * SAMPLE_WHALE_CRIMES.length)];
        setActiveCourtCase({
          offenderId: offender.id,
          offenderName: offender.nickname || offender.name,
          offenderType: offender.type,
          offenderSpecies: offender.speciesName,
          crimeTitle: crime.title,
          crimeDescription: crime.desc,
          severity: crime.severity,
          jailSentenceDays: crime.sentenceDays,
          bailAmount: crime.bailAmount,
        });
        setIsCourtOpen(true);
        soundManager.playAngryCry();
        showToast(`⚖️ WHALE COURT SUMMONS: ${offender.name} became aggressive from depression & drug use and has been taken to court (30% trial chance)!`);
      }

      // Doctor whales find healing items & medicine, and treat pod members!
      const doctors = roster.filter((r) => r.career.profession === 'doctor');
      if (doctors.length > 0) {
        if (Math.random() < 0.40) {
          setInventory((inv) => ({ ...inv, medicine: (inv.medicine || 0) + 1 }));
          showToast(`🩺 Marine Physician found/crafted +1 Ocean Medicine 💊 for the pod!`);
        }
        setRoster((prev) =>
          prev.map((w) => {
            if (w.status.sickness !== 'healthy' && Math.random() < 0.5) {
              const healedSickness: 'healthy' | 'little_cold' | 'sick' | 'very_sick' | 'terminal' =
                w.status.sickness === 'terminal' ? 'sick'
                : w.status.sickness === 'very_sick' ? 'little_cold'
                : 'healthy';
              const discharged = healedSickness === 'healthy';
              return {
                ...w,
                status: {
                  ...w.status,
                  sickness: healedSickness,
                  sickDaysCount: discharged ? 0 : w.status.sickDaysCount,
                  inInfirmary: discharged ? false : w.status.inInfirmary,
                  infirmaryDaysLeft: discharged ? undefined : w.status.infirmaryDaysLeft,
                  hp: Math.min(w.status.maxHp, w.status.hp + 25),
                },
              };
            }
            return w;
          })
        );
      }

      // Shopkeepers generate passive player coins
      const shopkeepers = roster.filter((r) => r.career.profession === 'shopkeeper');
      if (shopkeepers.length > 0) {
        setInventory((prev) => ({
          ...prev,
          playerCoins: prev.playerCoins + shopkeepers.length * 4,
        }));
      }

      // Autonomous Gambling simulation by personality:
      // Lavish whales are high-rollers and gamble frequently (~65% chance)
      // Frugal whales are hyper-cautious and gamble rarely (~5% chance)
      const lavishWhales = roster.filter((w) => w.personality === 'lavish' && w.economy.wallet > 0);
      const frugalWhales = roster.filter((w) => w.personality === 'frugal' && w.economy.wallet > 0);
      const moderateWhales = roster.filter((w) => w.personality === 'moderate' && w.economy.wallet > 0);

      if (lavishWhales.length > 0 && Math.random() < 0.65) {
        const gambler = lavishWhales[Math.floor(Math.random() * lavishWhales.length)];
        handleSimulateWhaleGamble(gambler.id);
      } else if (frugalWhales.length > 0 && Math.random() < 0.05) {
        const gambler = frugalWhales[Math.floor(Math.random() * frugalWhales.length)];
        handleSimulateWhaleGamble(gambler.id);
      } else if (moderateWhales.length > 0 && Math.random() < 0.15) {
        const gambler = moderateWhales[Math.floor(Math.random() * moderateWhales.length)];
        handleSimulateWhaleGamble(gambler.id);
      }
    }, 35000);

    return () => clearInterval(simTimer);
  }, [roster]);

  // Periodic Shark Raid Event (30% chance every 45 seconds targeting buddy & workers)
  useEffect(() => {
    const raidTimer = setInterval(() => {
      if (isSharkRaidActive) return;
      if (Math.random() >= 0.30) return;

      setIsSharkRaidActive(true);
      soundManager.playAttackCrash();

      const navyDefenders = roster.filter((w) => w.status.isMilitaryEnlisted);

      if (navyDefenders.length > 0) {
        // Enlisted Navy defenders intercept the raid!
        showToast(`⚠️ SHARK RAID ALERT! Marauding apex sharks attacked, but your ${navyDefenders.length} Navy Defenders mobilized to engage!`);
        setTimeout(() => {
          setIsSharkRaidActive(false);
          soundManager.playPokemonVictoryFanfare();
          // Defeat raid awards 10x Shark Meat + 2x Whale Meat + 65 Coins
          setInventory((prev) => ({
            ...prev,
            sharkMeat: prev.sharkMeat + 10,
            whaleMeat: prev.whaleMeat + 2,
            playerCoins: prev.playerCoins + 65,
          }));
          // Increase military kills for defenders
          setRoster((prev) =>
            prev.map((w) =>
              w.status.isMilitaryEnlisted
                ? {
                    ...w,
                    status: {
                      ...w.status,
                      militaryKills: (w.status.militaryKills || 0) + 1,
                      mood: Math.min(100, w.status.mood + 10),
                    },
                  }
                : w
            )
          );
          showToast('🛡️ WHALE NAVY VICTORY! Your enlisted naval whales defeated the shark raid! Secured +10x Shark Meat 🦈, +2x Whale Meat 🥩, and +65 Coins! 🎉');
        }, 8000);
      } else {
        // Cove is defenseless! Marauders deplete HP of workers and buddy!
        showToast('🚨 DEFENSELESS SHARK RAID BREACH! No whales are enlisted in the Whale Navy! Marauders are attacking your workers and buddy!');
        setTimeout(() => {
          setIsSharkRaidActive(false);
          // Deplete worker and buddy health
          setRoster((prev) =>
            prev.map((w) => {
              const dmg = Math.floor(15 + Math.random() * 10);
              const nextHp = Math.max(5, w.status.hp - dmg);
              return {
                ...w,
                status: {
                  ...w.status,
                  hp: nextHp,
                  mood: Math.max(10, w.status.mood - 25),
                  injuryState: nextHp < 25 ? 'dying' : 'injured',
                },
              };
            })
          );
          showToast('💔 Cove damaged! Workers suffered HP loss (-15 to -25 HP) and injuries. Enlist whales in the Navy tab to protect your pod!');
        }, 7000);
      }
    }, 45000);

    return () => clearInterval(raidTimer);
  }, [isSharkRaidActive, roster]);

  // 5-Minute Expedition Realm Threat Surge Timer (zero idle React re-renders when Expedition modal is closed)
  const nextThreatSurgeAtRef = useRef<number>(Date.now() + 300_000);
  useEffect(() => {
    const checkSurge = () => {
      const remaining = Math.ceil((nextThreatSurgeAtRef.current - Date.now()) / 1000);
      if (remaining <= 0) {
        nextThreatSurgeAtRef.current = Date.now() + 300_000;
        const navyWhales = roster.filter((w) => w.status.isMilitaryEnlisted);
        if (navyWhales.length > 0) {
          soundManager.playPokemonVictoryFanfare();
          const statItems: ('powerKelp' | 'ironShell' | 'swiftFin')[] = ['powerKelp', 'ironShell', 'swiftFin'];
          const droppedStatItem = statItems[Math.floor(Math.random() * statItems.length)];
          const bonusGems = ['topaz', 'quartz', 'ruby', 'sapphire', 'amethyst'] as const;
          const chosenGem = bonusGems[Math.floor(Math.random() * bonusGems.length)];

          setInventory((inv) => ({
            ...inv,
            sharkMeat: inv.sharkMeat + 10,
            whaleMeat: inv.whaleMeat + 3,
            playerCoins: inv.playerCoins + 80,
            [droppedStatItem]: (inv[droppedStatItem] || 0) + 1,
            [chosenGem]: (inv[chosenGem] || 0) + 1,
            gift: (inv.gift || 0) + 1,
          }));
          showToast(`🌊 5-MIN EXPEDITION SURGE! Enlisted naval whales vanquished an Apex Threat (Threat Lvl ${threatLevelCap})! Claimed 10x Shark Meat 🦈, +1 ${droppedStatItem}, +1 ${chosenGem.toUpperCase()}, +1 Gift 🎁 & +80 Coins!`);
        } else {
          showToast(`🌊 5-MIN EXPEDITION SURGE occurred! Enlist whales in the Navy to auto-attack and claim 10x Shark Meat & stat relics during surges!`);
        }
        if (isExpeditionOpen) setThreatSurgeSeconds(300);
      } else if (isExpeditionOpen) {
        setThreatSurgeSeconds(remaining);
      }
    };

    if (isExpeditionOpen) checkSurge();
    const surgeInterval = setInterval(checkSurge, isExpeditionOpen ? 1000 : 10000);
    return () => clearInterval(surgeInterval);
  }, [roster, threatLevelCap, isExpeditionOpen]);

  // Loose Whale Buddy Ambient Foraging Loop (Every 28s finds fish, minnow, silverfish, shrimp, glow kelp, gifts)
  useEffect(() => {
    const forageInterval = setInterval(() => {
      if (Math.random() < 0.6) {
        const finds = [
          { key: 'fish', label: 'Fresh Fish 🐟', qty: 1 },
          { key: 'minnow', label: 'Minnow 🐟', qty: 2 },
          { key: 'silverfish', label: 'Silverfish 🪱', qty: 1 },
          { key: 'shrimp', label: 'Shrimp 🦐', qty: 2 },
          { key: 'glowKelp', label: 'Glow Kelp 💡', qty: 1 },
          { key: 'gift', label: 'Mystery Gift 🎁', qty: 1 },
        ] as const;

        const picked = finds[Math.floor(Math.random() * finds.length)];
        setInventory((prev) => ({
          ...prev,
          [picked.key]: (prev[picked.key] || 0) + picked.qty,
        }));
        soundManager.playForage();

        if (!isShhhModeRef.current) {
          setOreoBubble({
            visible: true,
            x: window.innerWidth / 2,
            y: Math.max(120, window.innerHeight / 2 - 120),
            text: `🫧 Oreo was foraging while loose and fetched +${picked.qty} ${picked.label}! 💕`,
          });

          setTimeout(() => {
            setOreoBubble(null);
          }, 5000);
        }
      }
    }, 28000);

    return () => clearInterval(forageInterval);
  }, []);

  // Time of Day Cycler
  const handleCycleTimeOfDay = () => {
    const sequence: TimeOfDay[] = ['morning', 'midday', 'sunset', 'night'];
    const curIdx = sequence.indexOf(timeOfDay);
    const nextTod = sequence[(curIdx + 1) % sequence.length];
    setTimeOfDay(nextTod);
    showToast(`Time shifted to ${nextTod.toUpperCase()} 🌊`);
  };

  // Rave Candy Party (Darude - Sandstorm 2-minute dance party!)
  const handleTriggerRave = () => {
    if ((inventory.raveCandies || 0) <= 0) {
      showToast('❌ Need 1 Rave Candy 🍬! (Craft with 1 Bloom + 1 Sea Anemone)');
      return;
    }

    // Deduct 1 rave candy
    setInventory((prev) => ({ ...prev, raveCandies: Math.max(0, (prev.raveCandies || 0) - 1) }));
    setIsRaveParty(true);
    setRaveSecondsLeft(120);
    setRaveFrenzyCoinsEarned(0);

    // Start synthesized Darude - Sandstorm Web Audio synth
    soundManager.startSandstormRave();
    showToast('🎉 RAVE CANDY ACTIVATED! 🍬 DARUDE - SANDSTORM DISCO FRENZY! 🌈🕺💃');

    // Clean up any existing intervals
    if (raveCountdownRef.current) clearInterval(raveCountdownRef.current);
    if (raveFrenzyRef.current) clearInterval(raveFrenzyRef.current);

    // 1-second countdown interval
    let remaining = 120;
    raveCountdownRef.current = window.setInterval(() => {
      remaining -= 1;
      setRaveSecondsLeft(remaining);
      if (remaining <= 0) {
        if (raveCountdownRef.current) clearInterval(raveCountdownRef.current);
        if (raveFrenzyRef.current) clearInterval(raveFrenzyRef.current);
        raveCountdownRef.current = null;
        raveFrenzyRef.current = null;
        setIsRaveParty(false);
        soundManager.stopSandstormRave();
        showToast('✨ The Sandstorm rave party settled down. The whales rest after their coin frenzy!');
      }
    }, 1000);

    // 1.5-second coin frenzy interval: all whales shower bonus coins in a frenzy!
    raveFrenzyRef.current = window.setInterval(() => {
      const activeWorkerCount = roster.filter((w) => w.career?.isWorking).length || 1;
      const frenzyCoins = Math.floor(6 + Math.random() * 9 + Math.min(activeWorkerCount * 2, 10));

      setInventory((prev) => ({
        ...prev,
        playerCoins: (prev.playerCoins || 0) + frenzyCoins,
      }));
      setRaveFrenzyCoinsEarned((prev) => prev + frenzyCoins);
      soundManager.playCoinChime();
    }, 1500);
  };

  // Cleanup rave timers on unmount
  useEffect(() => {
    return () => {
      if (raveCountdownRef.current) clearInterval(raveCountdownRef.current);
      if (raveFrenzyRef.current) clearInterval(raveFrenzyRef.current);
      soundManager.stopSandstormRave();
    };
  }, []);

  // Gem & Stone mining on seabed
  const handleMineGem = (
    type: 'topaz' | 'quartz' | 'ruby' | 'sapphire' | 'amethyst'
  ) => {
    const hasMiner = roster.some((r) => r.career.profession === 'miner');
    // 10x HUGE production boost for Stone & Ore Miner activities
    const minerBoost = hasMiner ? 10 : 1;
    setInventory((prev) => ({
      ...prev,
      [type]: (prev[type] || 0) + minerBoost,
      stone: (prev.stone || 0) + (hasMiner ? 10 : 1),
      playerCoins: prev.playerCoins + (hasMiner ? 25 : 8),
    }));
    progressQuest('mine_gem', 1);
    showToast(
      hasMiner
        ? `⛏️ 10x STONE MINER PERK! Mined +${minerBoost} ${type.toUpperCase()}, +10 Stone 🪨 & +25 Coins!`
        : `💎 Mined +${minerBoost} ${type.toUpperCase()} & +8 Coins!`
    );
  };

  const modelSaveSeqRef = useRef<Record<string, number>>({});
  const modelSaveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // Custom Model Actions (instant state update + race-safe persistence for smooth live resizing)
  const handleSaveModel = async (config: CustomModelConfig) => {
    const stampedConfig: CustomModelConfig = {
      ...config,
      lastUpdated: Date.now(),
    };

    const targetKey = config.target;
    const seq = (modelSaveSeqRef.current[targetKey] || 0) + 1;
    modelSaveSeqRef.current[targetKey] = seq;

    // Synchronously update React state so sliders and 3D models resize immediately without snapping back
    const prevConfig = customModels[targetKey];
    setCustomModels((prev) => ({
      ...prev,
      [targetKey]: stampedConfig,
    }));

    const isTransformOnly =
      Boolean(prevConfig) &&
      prevConfig.sourceType === stampedConfig.sourceType &&
      prevConfig.fileName === stampedConfig.fileName &&
      prevConfig.url === stampedConfig.url &&
      prevConfig.skinFileName === stampedConfig.skinFileName &&
      prevConfig.fileBuffer === stampedConfig.fileBuffer &&
      prevConfig.skinBuffer === stampedConfig.skinBuffer &&
      prevConfig.individualModels === stampedConfig.individualModels &&
      prevConfig.individualSkins === stampedConfig.individualSkins &&
      prevConfig.fishTypes === stampedConfig.fishTypes;

    if (modelSaveTimersRef.current[targetKey]) {
      clearTimeout(modelSaveTimersRef.current[targetKey]);
      delete modelSaveTimersRef.current[targetKey];
    }

    const persistLatest = async () => {
      try {
        await saveCustomModel(stampedConfig);
        if (modelSaveSeqRef.current[targetKey] !== seq) return;
        if (!isTransformOnly) {
          const refreshed = await getAllCustomModels();
          if (modelSaveSeqRef.current[targetKey] === seq && refreshed && refreshed[targetKey]) {
            setCustomModels((prev) => ({
              ...prev,
              [targetKey]: refreshed[targetKey],
            }));
          }
        }
      } catch {
        // Keep optimistic state on transient storage failure
      }
    };

    if (isTransformOnly) {
      modelSaveTimersRef.current[targetKey] = setTimeout(() => {
        delete modelSaveTimersRef.current[targetKey];
        void persistLatest();
      }, 220);
    } else {
      await persistLatest();
      showToast(`Saved & synced 3D model for ${config.target}!`);
    }
  };

  const handleResetModel = async (target: ModelTarget) => {
    await deleteCustomModel(target);
    const resetConfig: CustomModelConfig = {
      target,
      sourceType: 'default',
      scale: 1.0,
      offsetY: 0,
    };
    setCustomModels((prev) => ({
      ...prev,
      [target]: resetConfig,
    }));
    showToast(`Reset ${target} to default procedural 3D model.`);
  };

  const handleImportConfig = async (jsonText: string): Promise<boolean> => {
    try {
      const parsed = JSON.parse(jsonText) as ModelExportPreset;
      if (!parsed || !parsed.models) return false;

      const updatedModels = { ...customModels };

      for (const [key, val] of Object.entries(parsed.models)) {
        const target = key as ModelTarget;
        if (val) {
          const newConfig: CustomModelConfig = {
            target,
            sourceType: val.url ? 'url' : val.base64Data ? 'file' : 'default',
            url: val.url,
            fileName: val.fileName || (val.url ? val.url.split('/').pop() : 'imported_model.glb'),
            base64Data: val.base64Data,
            skinFileName: val.skinFileName,
            skinBase64: val.skinBase64,
            individualSkins: val.individualSkins
              ? Object.fromEntries(
                  Object.entries(val.individualSkins).map(([k, s]) => [
                    Number(k),
                    {
                      slotIndex: s.slotIndex,
                      skinFileName: s.skinFileName,
                      skinBase64: s.skinBase64,
                    },
                  ])
                )
              : undefined,
            individualModels: val.individualModels
              ? Object.fromEntries(
                  Object.entries(val.individualModels).map(([k, mSlot]) => [
                    Number(k),
                    {
                      slotIndex: mSlot.slotIndex,
                      sourceType: mSlot.sourceType,
                      fishTypeId: mSlot.fishTypeId,
                      url: mSlot.url,
                      fileName: mSlot.fileName,
                      base64Data: mSlot.base64Data,
                      scale: mSlot.scale,
                      offsetY: mSlot.offsetY,
                      rotationY: mSlot.rotationY,
                    },
                  ])
                )
              : undefined,
            fishTypes: val.fishTypes?.map((ft) => ({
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
            })),
            scale: val.scale || 1.0,
            offsetY: val.offsetY || 0,
            rotationY: val.rotationY || 0,
          };
          await saveCustomModel(newConfig);
          updatedModels[target] = newConfig;
        }
      }

      setCustomModels(updatedModels);
      showToast('Imported and applied model configuration! 📦');
      return true;
    } catch {
      return false;
    }
  };


  // Battle State
  const [battleState, setBattleState] = useState<BattleState>({
    active: false,
    enemy: null,
    playerHp: 100,
    playerMaxHp: 100,
    status: 'player_turn',
    log: [],
  });
  const [playerBattleScreenPos, setPlayerBattleScreenPos] = useState<{ x: number; y: number } | null>(null);

  // Clicking Oreo
  const handleSelectOreo = (screenPos: { x: number; y: number }) => {
    const greetings = [
      'Hungry... 🐟',
      'Ready for adventure! 🌊',
      'The water is warm today! ☀️',
      'Splashing around! 💦',
      'Whale whistle! 🎵',
    ];
    const text = greetings[Math.floor(Math.random() * greetings.length)];
    setOreoBubble({
      visible: true,
      x: screenPos.x,
      y: screenPos.y,
      text,
    });
  };

  // Feeding Oreo
  const handleFeedFish = () => {
    if (inventory.fishTreats <= 0) return;
    setInventory((prev) => ({ ...prev, fishTreats: prev.fishTreats - 1 }));
    setFeedHeartTrigger((prev) => prev + 1);
    progressQuest('feed_companion', 1);
    soundManager.playHappyWhaleCry();
    if (!isShhhModeRef.current) {
      setOreoBubble({
        visible: true,
        x: window.innerWidth / 2,
        y: Math.max(120, window.innerHeight / 2 - 120),
        text: 'Yummy fish! Oreo loves you! 💖🐟',
      });
    }
    showToast('Fed Oreo 1 Fish Treat! +10 Friendship ✨ 💖');
  };

  const handleFeedKelp = () => {
    if (inventory.kelpSnacks <= 0) return;
    setInventory((prev) => ({ ...prev, kelpSnacks: prev.kelpSnacks - 1 }));
    setFeedHeartTrigger((prev) => prev + 1);
    progressQuest('feed_companion', 1);
    soundManager.playHappyWhaleCry();
    if (!isShhhModeRef.current) {
      setOreoBubble({
        visible: true,
        x: window.innerWidth / 2,
        y: Math.max(120, window.innerHeight / 2 - 120),
        text: 'Crunchy kelp! Oreo is energized! 💖🌿',
      });
    }
    showToast('Fed Oreo 1 Kelp Snack! +5 Stamina 🌿 💖');
  };

  // Foraging Fish & Kelp
  const handleHarvestFish = () => {
    const catchTypes = [
      { key: 'fish', label: 'Fresh Fish 🐟' },
      { key: 'minnow', label: 'Minnow 🐟' },
      { key: 'silverfish', label: 'Silverfish 🪱' },
      { key: 'shrimp', label: 'Shrimp 🦐' },
    ] as const;
    const caught = catchTypes[Math.floor(Math.random() * catchTypes.length)];

    setInventory((prev) => ({
      ...prev,
      fishTreats: prev.fishTreats + 1,
      [caught.key]: (prev[caught.key] || 0) + 1,
    }));
    progressQuest('harvest_fish', 1);
    soundManager.playCatchSuccess();
    showToast(`+1 ${caught.label} caught from the sanctuary! 🐟`);
  };

  const handleHarvestKelp = () => {
    const hasGlow = Math.random() < 0.4;
    setInventory((prev) => ({
      ...prev,
      kelpSnacks: prev.kelpSnacks + 1,
      glowKelp: hasGlow ? (prev.glowKelp || 0) + 1 : prev.glowKelp,
    }));
    progressQuest('forage_kelp', 1);
    soundManager.playForage();
    showToast(hasGlow ? '+1 Kelp Snack & +1 Glow Kelp 💡 foraged! 🌿' : '+1 Kelp Snack foraged! 🌿');
  };

  // Crafting Sea Flutes
  const handleCraftFlute = (type: 'standard' | 'silver' | 'golden') => {
    if (type === 'standard') {
      if (inventory.fishTreats < 3 || inventory.kelpSnacks < 3) {
        showToast('Need 3 Fish + 3 Kelp for Standard Flute!');
        return;
      }
      setInventory((prev) => ({
        ...prev,
        fishTreats: prev.fishTreats - 3,
        kelpSnacks: prev.kelpSnacks - 3,
        standardFlutes: prev.standardFlutes + 1,
      }));
      progressQuest('craft_flute', 1);
      showToast('🎵 Crafted 1 Standard Sea Flute (40% catch)!');
    } else if (type === 'silver') {
      if (inventory.fishTreats < 5 || inventory.kelpSnacks < 5 || inventory.quartz < 2) {
        showToast('Need 5 Fish + 5 Kelp + 2 Quartz for Silver Flute!');
        return;
      }
      setInventory((prev) => ({
        ...prev,
        fishTreats: prev.fishTreats - 5,
        kelpSnacks: prev.kelpSnacks - 5,
        quartz: prev.quartz - 2,
        silverFlutes: prev.silverFlutes + 1,
      }));
      progressQuest('craft_flute', 1);
      showToast('🥈 Crafted 1 Silver Sea Flute (50% catch)!');
    } else if (type === 'golden') {
      if (inventory.fishTreats < 8 || inventory.kelpSnacks < 8 || inventory.topaz < 2) {
        showToast('Need 8 Fish + 8 Kelp + 2 Topaz for Golden Flute!');
        return;
      }
      setInventory((prev) => ({
        ...prev,
        fishTreats: prev.fishTreats - 8,
        kelpSnacks: prev.kelpSnacks - 8,
        topaz: prev.topaz - 2,
        goldenFlutes: prev.goldenFlutes + 1,
      }));
      progressQuest('craft_flute', 1);
      showToast('🌟 Crafted 1 Golden Sea Flute (80% catch)!');
    }
  };

  // Start Wild Encounter with Dramatic Player Summon & Whale Presentation Intro
  const battleIntroTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearBattleIntroTimers = () => {
    battleIntroTimersRef.current.forEach((t) => clearTimeout(t));
    battleIntroTimersRef.current = [];
  };

  const handleSkipBattleIntro = () => {
    clearBattleIntroTimers();
    setBattleState((prev) => {
      if (!prev.active || prev.status !== 'intro') return prev;
      return {
        ...prev,
        status: 'player_turn',
        animAction: 'idle',
      };
    });
  };

  useEffect(() => {
    return () => clearBattleIntroTimers();
  }, []);

  const handleEncounterWild = (creature: WildCreatureData) => {
    clearBattleIntroTimers();
    progressQuest('wild_encounter', 1);
    const companionDisplay =
      activeCompanion === 'orca'
        ? 'Oreo'
        : `Oreo (${activeCompanion.charAt(0).toUpperCase() + activeCompanion.slice(1)})`;

    setBattleState({
      active: true,
      enemy: { ...creature },
      playerHp: 100,
      playerMaxHp: 100,
      status: 'intro',
      animAction: 'idle',
      log: [
        `⚔️ Dramatic Encounter! ${creature.name} (${creature.rarity}) challenged your pod!`,
        `🎬 Player & ${companionDisplay} enter the arena!`,
      ],
    });
    setOreoBubble(null);

    const cryTimer = setTimeout(() => {
      if (organicAudioController.getIsEnabled()) {
        organicAudioController.triggerCry('respond');
      } else {
        soundManager.playHappyWhaleCry();
      }
    }, 1050);

    const readyTimer = setTimeout(() => {
      setBattleState((prev) => {
        if (!prev.active || prev.status !== 'intro') return prev;
        return {
          ...prev,
          status: 'player_turn',
          animAction: 'idle',
          log: [
            ...prev.log,
            `${companionDisplay} presented itself! Personality: ${creature.personality}.`,
          ],
        };
      });
    }, 3100);

    battleIntroTimersRef.current = [cryTimer, readyTimer];
  };

  // Battle Actions with Flute tier selection
  const handleBattleAction = (
    action:
      | 'splash'
      | 'crash'
      | 'guard'
      | 'catch'
      | 'flee'
      | 'power_kelp'
      | 'iron_shell'
      | 'swift_fin'
      | 'cake'
      | 'fish',
    fluteType: 'standard' | 'silver' | 'golden' = 'standard'
  ) => {
    if (!battleState.enemy) return;

    if (action === 'flee') {
      setBattleState((prev) => ({
        ...prev,
        status: 'fled',
        animAction: 'idle',
        log: [...prev.log, 'Oreo dove deep into the reefs and safely escaped!'],
      }));
      return;
    }

    // EXP Leveling Helper
    const grantCompanionExp = (amount: number) => {
      let newExp = companionExp + amount;
      let newLvl = companionLevel;
      let newExpNext = companionExpNext;
      let didLvlUp = false;

      while (newExp >= newExpNext) {
        newExp -= newExpNext;
        newLvl += 1;
        newExpNext = newLvl * 45;
        didLvlUp = true;
      }

      setCompanionExp(newExp);
      setCompanionLevel(newLvl);
      setCompanionExpNext(newExpNext);

      if (didLvlUp) {
        soundManager.playLevelUpFanfare();
        showToast(`🌟 LEVEL UP! Oreo reached Level ${newLvl}! (+HP, +ATK, +DEF)`);
      }
      return { didLvlUp, amount };
    };

    if (action === 'catch') {
      const fluteCount =
        fluteType === 'golden'
          ? inventory.goldenFlutes
          : fluteType === 'silver'
          ? inventory.silverFlutes
          : inventory.standardFlutes;

      if (fluteCount <= 0) {
        showToast(`You have no ${fluteType} flutes!`);
        return;
      }

      setInventory((prev) => ({
        ...prev,
        [fluteType === 'golden'
          ? 'goldenFlutes'
          : fluteType === 'silver'
          ? 'silverFlutes'
          : 'standardFlutes']:
          prev[
            fluteType === 'golden'
              ? 'goldenFlutes'
              : fluteType === 'silver'
              ? 'silverFlutes'
              : 'standardFlutes'
          ] - 1,
      }));

      soundManager.playFluteCatchChime();

      setBattleState((prev) => ({
        ...prev,
        status: 'catching',
        animAction: 'idle',
        log: [...prev.log, `You played a harmonious tune on the ${fluteType} flute! 🎵`],
      }));

      const enemy = battleState.enemy;
      const hpRatio = enemy.hp / enemy.maxHp;
      const baseRate = fluteType === 'golden' ? 0.8 : fluteType === 'silver' ? 0.5 : 0.4;
      const catchRate = Math.min(0.98, baseRate + (1 - hpRatio) * 0.35);
      const roll = Math.random();

      setTimeout(() => {
        if (roll < catchRate) {
          soundManager.playPokemonVictoryFanfare();
          const { didLvlUp, amount } = grantCompanionExp(Math.floor(45 + Math.random() * 25));

          setBattleState((prev) => ({
            ...prev,
            status: 'victory',
            animAction: 'idle',
            expGained: amount,
            leveledUp: didLvlUp,
            log: [
              ...prev.log,
              `✨ Gotcha! Wild ${enemy.name} was successfully befriended!`,
              `Companion earned +${amount} EXP!`,
            ],
          }));

          // Open the Post-Catch inspect & butcher decision screen
          setPostCatchData({
            creature: enemy,
            defaultName: enemy.name,
          });
        } else {
          soundManager.playAttackCrash();
          setBattleState((prev) => ({
            ...prev,
            status: 'player_turn',
            animAction: 'idle',
            log: [
              ...prev.log,
              `Oh no! ${enemy.name} resisted the melody! Reduce its HP to increase catch chance.`,
            ],
          }));
        }
      }, 1400);
      return;
    }

    // Attacks, Items & Player Turn
    let damage = 0;
    let playerGuarded = false;
    let usedItemLog = '';

    if (action === 'splash') {
      damage = Math.floor(15 + Math.random() * 10);
      soundManager.playAttackSplash();
    } else if (action === 'crash') {
      damage = Math.floor(25 + Math.random() * 14);
      soundManager.playAttackCrash();
    } else if (action === 'guard') {
      playerGuarded = true;
      soundManager.playFeed();
    } else if (action === 'power_kelp') {
      if ((inventory.powerKelp || 0) <= 0) {
        showToast('You have no Power Kelp!');
        return;
      }
      setInventory((prev) => ({ ...prev, powerKelp: Math.max(0, (prev.powerKelp || 0) - 1) }));
      damage = Math.floor(38 + Math.random() * 16);
      soundManager.playAttackCrash();
      usedItemLog = '🌿 Power Kelp unleashed a surge of raw primordial power (+ATK)!';
    } else if (action === 'iron_shell') {
      if ((inventory.ironShell || 0) <= 0) {
        showToast('You have no Iron Shell!');
        return;
      }
      setInventory((prev) => ({ ...prev, ironShell: Math.max(0, (prev.ironShell || 0) - 1) }));
      playerGuarded = true;
      soundManager.playFeed();
      usedItemLog = '🛡️ Iron Shell formed an impervious metallic bastion (+DEF)!';
    } else if (action === 'swift_fin') {
      if ((inventory.swiftFin || 0) <= 0) {
        showToast('You have no Swift Fin!');
        return;
      }
      setInventory((prev) => ({ ...prev, swiftFin: Math.max(0, (prev.swiftFin || 0) - 1) }));
      damage = Math.floor(28 + Math.random() * 12);
      soundManager.playAttackSplash();
      usedItemLog = '⚡ Swift Fin granted lightning speed and an immediate priority strike (+SPD)!';
    } else if (action === 'cake') {
      if ((inventory.cake || 0) <= 0) {
        showToast('You have no Coral Cake!');
        return;
      }
      setInventory((prev) => ({ ...prev, cake: Math.max(0, (prev.cake || 0) - 1) }));
      soundManager.playFeed();
      setBattleState((prev) => ({
        ...prev,
        playerHp: Math.min(prev.playerMaxHp, prev.playerHp + 50),
        log: [...prev.log, '🎂 Oreo ate Ocean Coral Cake and restored +50 HP! 💕'],
      }));
      showToast('Ate Cake! Restored +50 HP! 🎂');
      return;
    } else if (action === 'fish') {
      if ((inventory.fish || 0) <= 0) {
        showToast('You have no Fresh Fish!');
        return;
      }
      setInventory((prev) => ({ ...prev, fish: Math.max(0, (prev.fish || 0) - 1) }));
      soundManager.playFeed();
      setBattleState((prev) => ({
        ...prev,
        playerHp: Math.min(prev.playerMaxHp, prev.playerHp + 25),
        log: [...prev.log, '🐟 Oreo ate Fresh Fish and restored +25 HP!'],
      }));
      showToast('Ate Fresh Fish! Restored +25 HP! 🐟');
      return;
    }

    const nextEnemyHp = Math.max(0, battleState.enemy.hp - damage);
    const victory = nextEnemyHp <= 0;

    let battleExpGained = 0;
    let levelUpOccurred = false;

    if (victory) {
      soundManager.playPokemonVictoryFanfare();
      const expRes = grantCompanionExp(Math.floor(35 + Math.random() * 20));
      battleExpGained = expRes.amount;
      levelUpOccurred = expRes.didLvlUp;

      // Defeating a shark drops 10x Shark Meat; defeating a wild whale drops 3x Whale Meat!
      const isShark = battleState.enemy.type === 'shark' || battleState.enemy.type === 'hammerhead';
      if (isShark) {
        setInventory((prev) => ({
          ...prev,
          sharkMeat: prev.sharkMeat + 10,
          playerCoins: prev.playerCoins + 25,
        }));
        showToast(`🦈 Apex Shark Defeated! Claimed 10x Shark Meat & +25 Coins!`);
      } else {
        setInventory((prev) => ({
          ...prev,
          whaleMeat: prev.whaleMeat + 3,
          playerCoins: prev.playerCoins + 20,
        }));
        showToast(`🌊 Wild Titan Defeated! Claimed 3x Whale Meat & +20 Coins!`);
      }
    }

    setBattleState((prev) => ({
      ...prev,
      enemy: prev.enemy ? { ...prev.enemy, hp: nextEnemyHp } : null,
      status: victory ? 'victory' : 'enemy_turn',
      animAction: playerGuarded ? 'player_guard' : 'player_attack',
      expGained: battleExpGained,
      leveledUp: levelUpOccurred,
      log: [
        ...prev.log,
        ...(usedItemLog ? [usedItemLog] : []),
        playerGuarded
          ? 'Oreo raised a shimmering Aqua Barrier!'
          : `Oreo lunged forward with a move dealing ${damage} damage to ${battleState.enemy?.name}!`,
        victory
          ? `🏆 Victory! ${battleState.enemy?.name} was defeated! Earned +${battleExpGained} EXP! ${battleState.enemy?.type === 'shark' || battleState.enemy?.type === 'hammerhead' ? '(+10x Shark Meat 🦈)' : '(+3x Whale Meat 🥩)'}`
          : `${battleState.enemy?.name} is readying a counter-attack!`,
      ],
    }));

    if (victory) {
      setTimeout(() => {
        setBattleState((prev) => ({ ...prev, animAction: 'idle' }));
      }, 700);
      return;
    }

    // Reset player attack animation after lunge
    setTimeout(() => {
      setBattleState((prev) => ({
        ...prev,
        animAction: playerGuarded ? 'player_guard' : 'idle',
      }));
    }, 450);

    // Enemy Turn after 1 second
    setTimeout(() => {
      const enemy = battleState.enemy;
      if (!enemy) return;

      let rawDamage = Math.floor(enemy.attackPower * (0.8 + Math.random() * 0.4));
      if (playerGuarded) {
        rawDamage = Math.max(1, Math.floor(rawDamage * 0.5));
      }

      soundManager.playAttackCrash();

      setBattleState((prev) => {
        const nextPlayerHp = Math.max(0, prev.playerHp - rawDamage);
        const defeated = nextPlayerHp <= 0;

        return {
          ...prev,
          playerHp: nextPlayerHp,
          status: defeated ? 'defeated' : 'player_turn',
          animAction: 'enemy_attack',
          log: [
            ...prev.log,
            `⚡ ${enemy.name} lunged with a counter-strike! Took ${rawDamage} damage!`,
            defeated ? 'Oreo fainted! Resting safely back in Whale Cove...' : 'Your turn!',
          ],
        };
      });

      setTimeout(() => {
        setBattleState((prev) => ({ ...prev, animAction: 'idle' }));
      }, 500);
    }, 1100);
  };

  // Post-Catch Actions (Keep vs Butcher)
  const handleKeepCaughtCreature = (creature: CaughtCreature) => {
    setRoster((prev) => [...prev, creature]);
    setPostCatchData(null);
    showToast(`🌟 Befriended ${creature.name}! Welcomed to Pod!`);
  };

  const handleButcherCreature = (creature: WildCreatureData) => {
    const isWhale = creature.type === 'orca';
    const meatKey = isWhale ? 'whaleMeat' : 'sharkMeat';
    const gems: ('ruby' | 'sapphire' | 'topaz' | 'amethyst' | 'quartz')[] = [
      'ruby',
      'sapphire',
      'topaz',
      'amethyst',
      'quartz',
    ];
    const g1 = gems[Math.floor(Math.random() * gems.length)];
    const g2 = gems[Math.floor(Math.random() * gems.length)];

    setInventory((prev) => ({
      ...prev,
      [meatKey]: prev[meatKey] + 3,
      playerCoins: prev.playerCoins + 50,
      [g1]: (prev[g1] || 0) + 1,
      [g2]: (prev[g2] || 0) + 1,
    }));

    setPostCatchData(null);
    showToast(`🥩 Butchered ${creature.name}: +3 ${isWhale ? 'Whale Meat' : 'Shark Meat'}, +50 Coins, +2 Gems!`);
  };

  // Housing Actions
  const handleBuildHouse = () => {
    if (inventory.playerCoins < 100) {
      showToast('Need 100 coins to construct a Nautilus Shell Cottage!');
      return;
    }
    const newHouse: ShellHouse = {
      id: 'house-' + Date.now(),
      name: `Shell Villa #${houses.length + 1}`,
      gridX: (houses.length % 5) - 2,
      gridZ: Math.floor(houses.length / 5),
      level: 1,
    };
    setHouses((prev) => [...prev, newHouse]);
    setInventory((prev) => ({ ...prev, playerCoins: prev.playerCoins - 100 }));
    soundManager.playCatchSuccess();
    showToast('Constructed a new Nautilus Shell Cottage! 🐚');
  };

  const handleAssignHouse = (creatureId: string, houseId: string) => {
    setRoster((prev) =>
      prev.map((c) => {
        if (c.id === creatureId) {
          return {
            ...c,
            houseId,
            economy: { ...c.economy, isEvicted: false, isHomeless: false },
          };
        }
        if (c.houseId === houseId) {
          return { ...c, houseId: undefined, economy: { ...c.economy, isHomeless: true } };
        }
        return c;
      })
    );
    showToast('Updated Shell House occupancy!');
  };

  const handlePardonDebt = (creatureId: string) => {
    setRoster((prev) =>
      prev.map((c) =>
        c.id === creatureId
          ? {
              ...c,
              economy: {
                ...c.economy,
                debt: 0,
                accumulatedInterest: 0,
                daysDelinquent: 0,
                isEvicted: false,
                isHomeless: false,
              },
              status: { ...c.status, mood: 100 },
            }
          : c
      )
    );
    soundManager.playCatchSuccess();
    showToast('Granted Debt Pardon! Whale rehabilitated from The Reef! 📜');
  };

  // Landlord Bailout (Pay delinquent debt with player coins)
  const handleBailoutWhale = (creatureId: string) => {
    const whale = roster.find((w) => w.id === creatureId);
    if (!whale) return;
    const debt = whale.economy.debt || 10;
    if (inventory.playerCoins < debt) {
      showToast(`Need ${debt} coins to bail out ${whale.nickname}!`);
      return;
    }

    setInventory((prev) => ({ ...prev, playerCoins: prev.playerCoins - debt }));
    setRoster((prev) =>
      prev.map((c) =>
        c.id === creatureId
          ? {
              ...c,
              economy: {
                ...c.economy,
                debt: 0,
                accumulatedInterest: 0,
                daysDelinquent: 0,
                isEvicted: false,
                isHomeless: false,
              },
              status: {
                ...c.status,
                mood: 100,
                daysOnStreet: 0,
              },
            }
          : c
      )
    );
    soundManager.playCatchSuccess();
    showToast(`💰 Paid ${debt} Coins Landlord Bailout! ${whale.nickname} was saved from The Reef!`);
  };

  // Send to Rehab & Infirmary (Clears addiction, sickness, and permanently boosts stats upon graduation)
  const handleSendToRehab = (creatureId: string) => {
    const whale = roster.find((w) => w.id === creatureId);
    if (!whale) return;

    setRoster((prev) =>
      prev.map((c) =>
        c.id === creatureId
          ? {
              ...c,
              status: {
                ...c.status,
                isAlcoholic: false,
                sickness: 'healthy',
                hp: c.status.maxHp,
                mood: 100,
                daysOnStreet: 0,
                injuryState: 'healthy',
              },
              economy: {
                ...c.economy,
                debt: 0,
                accumulatedInterest: 0,
                daysDelinquent: 0,
                isEvicted: false,
                isHomeless: false,
              },
              // Stat strengthening in rehab!
              stats: {
                ...c.stats,
                power: c.stats.power + 3,
                defense: c.stats.defense + 3,
                speed: c.stats.speed + 3,
              },
            }
          : c
      )
    );
    soundManager.playPokemonVictoryFanfare();
    showToast(`🏥 ${whale.nickname} was admitted to Rehab & Infirmary! Cleared addiction & permanently gained +3 Power, +3 Def, +3 Spd! 🌟`);
  };

  // Toggle Military Enlistment for Navy Shark Defense
  const handleToggleMilitary = (creatureId: string) => {
    setRoster((prev) =>
      prev.map((w) => {
        if (w.id === creatureId) {
          const nextEnlisted = !w.status.isMilitaryEnlisted;
          showToast(
            nextEnlisted
              ? `🛡️ Enlisted ${w.nickname} into the Whale Navy to defend against shark raids!`
              : `Discharged ${w.nickname} from the Navy to civilian cove duties.`
          );
          return {
            ...w,
            status: {
              ...w.status,
              isMilitaryEnlisted: nextEnlisted,
              militaryRole: nextEnlisted ? 'guardian' : undefined,
            },
          };
        }
        return w;
      })
    );
    soundManager.playClick();
  };

  // Feed Stat-Raising Items directly to whales
  const handleFeedStatItem = (
    whaleId: string,
    itemType: 'powerKelp' | 'ironShell' | 'swiftFin' | 'cake'
  ) => {
    const count = inventory[itemType] || 0;
    if (count <= 0) {
      showToast(`You have no ${itemType === 'powerKelp' ? 'Power Kelp' : itemType === 'ironShell' ? 'Iron Shell' : itemType === 'swiftFin' ? 'Swift Fin' : 'Coral Cake'}!`);
      return;
    }

    setInventory((prev) => ({
      ...prev,
      [itemType]: Math.max(0, (prev[itemType] || 0) - 1),
    }));

    setRoster((prev) =>
      prev.map((w) => {
        if (w.id === whaleId) {
          if (itemType === 'powerKelp') {
            soundManager.playAttackCrash();
            showToast(`🌿 Fed Power Kelp! ${w.nickname}'s Power stat leveled up (+3 Power)!`);
            return { ...w, stats: { ...w.stats, power: w.stats.power + 3 } };
          }
          if (itemType === 'ironShell') {
            soundManager.playFeed();
            showToast(`🛡️ Fed Iron Shell! ${w.nickname}'s Defense stat leveled up (+3 Defense)!`);
            return { ...w, stats: { ...w.stats, defense: w.stats.defense + 3 } };
          }
          if (itemType === 'swiftFin') {
            soundManager.playAttackSplash();
            showToast(`⚡ Fed Swift Fin! ${w.nickname}'s Speed stat leveled up (+3 Speed)!`);
            return { ...w, stats: { ...w.stats, speed: w.stats.speed + 3 } };
          }
          if (itemType === 'cake') {
            soundManager.playFeed();
            showToast(`🎂 Fed Ocean Coral Cake! ${w.nickname} restored full HP, max mood, & gained +2 Bond Points!`);
            return {
              ...w,
              status: { ...w.status, hp: w.status.maxHp, mood: 100, hunger: 'well_fed', famishedDaysLeft: 10 },
              social: { ...w.social, bondPoints: (w.social.bondPoints || 0) + 2 },
            };
          }
        }
        return w;
      })
    );
  };

  // Give Medicine to cure sickness, cold, very sick, terminal illness, and infirmary
  const handleGiveMedicine = (whaleId: string) => {
    const medCount = inventory.medicine || 0;
    if (medCount <= 0) {
      showToast('❌ You have no Ocean Medicine 💊! Craft it from marine flora or buy from the shop.');
      return;
    }

    const target = roster.find((w) => w.id === whaleId);
    if (!target) return;

    if (target.status.isDeceased) {
      showToast(`${target.name} is sleeping with the fishes and cannot be healed.`);
      return;
    }

    setInventory((prev) => ({
      ...prev,
      medicine: Math.max(0, (prev.medicine || 0) - 1),
    }));

    setRoster((prev) =>
      prev.map((w) => {
        if (w.id === whaleId) {
          const currentSickness = w.status.sickness || 'healthy';
          let newSickness: 'healthy' | 'little_cold' | 'sick' | 'very_sick' | 'terminal' = 'healthy';
          let inInfirmary = w.status.inInfirmary || false;
          let infirmaryDaysLeft = w.status.infirmaryDaysLeft;
          let sickDaysCount = 0;

          if (currentSickness === 'terminal') {
            newSickness = 'sick';
            sickDaysCount = 2;
          } else if (currentSickness === 'very_sick') {
            newSickness = 'little_cold';
            sickDaysCount = 1;
          } else if (currentSickness === 'sick') {
            newSickness = 'healthy';
            sickDaysCount = 0;
          } else if (currentSickness === 'little_cold') {
            newSickness = 'healthy';
            sickDaysCount = 0;
          } else {
            newSickness = 'healthy';
            sickDaysCount = 0;
          }

          if (newSickness === 'healthy') {
            inInfirmary = false;
            infirmaryDaysLeft = undefined;
          }

          const restoredHp = Math.min(w.status.maxHp, w.status.hp + 35);
          const restoredMood = Math.min(100, (w.status.mood || 50) + 25);

          soundManager.playLevelUpFanfare();
          if (newSickness === 'healthy') {
            showToast(`💖 FULL RECOVERY! ${w.name} is cured of illness & healthy! Discharged from infirmary.`);
          } else {
            showToast(`💊 Administered Ocean Medicine to ${w.name}! Condition improved to "${newSickness.replace('_', ' ')}"!`);
          }

          return {
            ...w,
            status: {
              ...w.status,
              sickness: newSickness,
              sickDaysCount,
              inInfirmary,
              infirmaryDaysLeft,
              sicknessDaysLeft: 10,
              hp: restoredHp,
              mood: restoredMood,
              injuryState: restoredHp >= 50 ? 'healthy' : 'injured',
              isDepressed: false,
            },
          };
        }
        return w;
      })
    );
  };

  // Wash & Sponge Whale to restore Cleanliness state to 'clean'
  const handleCleanWhale = (whaleId: string) => {
    const target = roster.find((w) => w.id === whaleId);
    if (!target) return;

    soundManager.playAttackSplash();
    setRoster((prev) =>
      prev.map((w) => {
        if (w.id === whaleId) {
          showToast(`🧼 Washed & groomed ${w.name}! Cleanliness restored to Clean ✨ (+25 Mood)!`);
          return {
            ...w,
            status: {
              ...w.status,
              cleanliness: 'clean',
              mood: Math.min(100, (w.status.mood || 50) + 25),
            },
          };
        }
        return w;
      })
    );
  };

  // Feed Whale to restore Hunger state to 'well_fed' and prevent famished death
  const handleFeedWhale = (whaleId: string, foodType?: 'fish' | 'minnow' | 'shrimp' | 'cake' | 'kelp') => {
    const target = roster.find((w) => w.id === whaleId);
    if (!target) return;

    let usedFood: string | null = null;
    if (foodType && (inventory as any)[foodType] > 0) {
      usedFood = foodType;
    } else if ((inventory.cake || 0) > 0) {
      usedFood = 'cake';
    } else if ((inventory.shrimp || 0) > 0) {
      usedFood = 'shrimp';
    } else if ((inventory.fish || 0) > 0) {
      usedFood = 'fish';
    } else if ((inventory.minnow || 0) > 0) {
      usedFood = 'minnow';
    } else if ((inventory.fishTreats || 0) > 0) {
      usedFood = 'fishTreats';
    } else if ((inventory.kelpSnacks || 0) > 0) {
      usedFood = 'kelpSnacks';
    }

    if (!usedFood) {
      showToast('❌ No marine food in your bag! Catch fish, gather kelp, or buy shrimp/cakes at the shop.');
      return;
    }

    setInventory((prev) => ({
      ...prev,
      [usedFood as any]: Math.max(0, ((prev as any)[usedFood as any] || 0) - 1),
    }));

    soundManager.playFeed();
    setRoster((prev) =>
      prev.map((w) => {
        if (w.id === whaleId) {
          const foodEmoji =
            usedFood === 'cake' ? '🎂 Coral Cake'
            : usedFood === 'shrimp' ? '🦐 Succulent Shrimp'
            : usedFood === 'fish' ? '🐟 Fresh Fish'
            : usedFood === 'minnow' ? '🐟 Minnow'
            : '🌿 Marine Treat';

          showToast(`🍖 Fed ${foodEmoji} to ${w.name}! Hunger state is now Well-Fed 🍖!`);
          return {
            ...w,
            status: {
              ...w.status,
              hunger: 'well_fed',
              famishedDaysLeft: 10,
              hp: Math.min(w.status.maxHp, w.status.hp + 20),
              mood: Math.min(100, (w.status.mood || 50) + 20),
            },
          };
        }
        return w;
      })
    );
  };

  // Whale Court & Jail Action Handlers
  const handleSendToJail = (
    offenderId: string,
    days: number,
    crime: string,
    severity: 'minor' | 'major',
    bail: number
  ) => {
    const target = roster.find((w) => w.id === offenderId);
    if (!target) return;

    soundManager.playAttackCrash();
    setRoster((prev) =>
      prev.map((w) => {
        if (w.id === offenderId) {
          return {
            ...w,
            status: {
              ...w.status,
              inJail: true,
              jailDaysLeft: days,
              jailCrime: crime,
              jailSeverity: severity,
              jailBailAmount: bail,
              mood: 45,
            },
          };
        }
        return w;
      })
    );
    showToast(`🔒 ${target.name} was sentenced to Whale Jail for ${days} days!`);
    setIsCourtOpen(false);
    setIsJailOpen(true);
  };

  const handleBailoutMan = (offenderId: string, bailAmount: number) => {
    const target = roster.find((w) => w.id === offenderId);
    if (!target) return;

    if (inventory.playerCoins < bailAmount) {
      showToast(`❌ Need ${bailAmount} coins for bail! Not enough coins in your purse.`);
      return;
    }

    setInventory((prev) => ({ ...prev, playerCoins: prev.playerCoins - bailAmount }));
    soundManager.playPokemonVictoryFanfare();

    setRoster((prev) =>
      prev.map((w) => {
        if (w.id === offenderId) {
          const wasInRehab = !!w.status.inRehabInJail;
          return {
            ...w,
            status: {
              ...w.status,
              inJail: false,
              jailDaysLeft: 0,
              jailCrime: undefined,
              inRehabInJail: false,
              isAlcoholic: wasInRehab ? false : w.status.isAlcoholic,
              isAddicted: wasInRehab ? false : w.status.isAddicted,
              isDepressed: wasInRehab ? false : w.status.isDepressed,
              mood: 95,
            },
          };
        }
        return w;
      })
    );

    showToast(`✊ FREE MY MAN! Paid ${bailAmount}🪙 bail! ${target.name} is walking free from Whale Jail!`);
  };

  const handleSeekJailRehab = (whaleId: string) => {
    const target = roster.find((w) => w.id === whaleId);
    if (!target) return;

    soundManager.playLevelUpFanfare();
    setRoster((prev) =>
      prev.map((w) => {
        if (w.id === whaleId) {
          return {
            ...w,
            stats: {
              ...w.stats,
              power: w.stats.power + 4,
              defense: w.stats.defense + 4,
              speed: w.stats.speed + 4,
            },
            status: {
              ...w.status,
              inRehabInJail: true,
              isAlcoholic: false,
              isAddicted: false,
              isDepressed: false,
              mood: 95,
              maxHp: w.status.maxHp + 40,
              hp: w.status.maxHp + 40,
            },
          };
        }
        return w;
      })
    );

    showToast(`🌱 PRISON REHAB SUCCESS! ${target.name} sought rehab in jail! Negative statuses cleared & +4 Power, +4 Def, +4 Spd gained!`);
  };

  const handleTriggerMockCourt = (whaleId: string) => {
    const offender = roster.find((w) => w.id === whaleId);
    if (!offender) return;

    const crime = SAMPLE_WHALE_CRIMES[Math.floor(Math.random() * SAMPLE_WHALE_CRIMES.length)];
    setActiveCourtCase({
      offenderId: offender.id,
      offenderName: offender.nickname || offender.name,
      offenderType: offender.type,
      offenderSpecies: offender.speciesName,
      crimeTitle: crime.title,
      crimeDescription: crime.desc,
      severity: crime.severity,
      jailSentenceDays: crime.sentenceDays,
      bailAmount: crime.bailAmount,
    });
    setIsCourtOpen(true);
    soundManager.playAngryCry();
    showToast(`⚖️ WHALE COURT CONVENED: ${offender.name} put on trial by jury!`);
  };

  // Marriage & Therapy Actions
  const handleMarryWhales = (idA: string, idB: string) => {
    setRoster((prev) =>
      prev.map((c) => {
        if (c.id === idA) {
          return { ...c, social: { ...c.social, marriedToId: idB, bondPoints: 7 } };
        }
        if (c.id === idB) {
          return { ...c, social: { ...c.social, marriedToId: idA, bondPoints: 7 } };
        }
        return c;
      })
    );
    soundManager.playCatchSuccess();
    showToast('💍 Officiated whale matrimony! Happy couple is swimming together!');
  };

  const handleDivorceWhales = (idA: string, idB: string) => {
    setRoster((prev) =>
      prev.map((c) => {
        if (c.id === idA || c.id === idB) {
          return {
            ...c,
            social: {
              ...c.social,
              marriedToId: undefined,
              bondPoints: 2,
              feudingWithId: undefined,
              feudReason: undefined,
            },
            status: {
              ...c.status,
              isDepressed: false,
              depressionReason: undefined,
            },
          };
        }
        return c;
      })
    );
    showToast('💔 Divorce finalized. Whales have parted ways.');
  };

  const handleMediateCouples = (idA: string, idB: string, outcome: 'reconcile' | 'divorce') => {
    if (outcome === 'reconcile') {
      setRoster((prev) =>
        prev.map((c) => {
          if (c.id === idA || c.id === idB) {
            return {
              ...c,
              status: {
                ...c.status,
                mood: 88,
                isDepressed: false,
                depressionReason: undefined,
              },
              social: {
                ...c.social,
                bondPoints: Math.min(10, (c.social.bondPoints || 5) + 4),
                isCheating: false,
                feudingWithId: undefined,
                feudReason: undefined,
              },
            };
          }
          return c;
        })
      );
      soundManager.playLevelUpFanfare();
      showToast('🌱 Couples Therapy Success! Feud forgiven, depression lifted & +4 Bond Points! 💕');
    } else {
      handleDivorceWhales(idA, idB);
    }
  };

  // 50/50 Whale Gambling Simulation with Personality Tendencies, Feuds & Depression
  const handleSimulateWhaleGamble = (whaleId: string) => {
    progressQuest('gamble_roll', 1);
    setRoster((prevRoster) => {
      const whale = prevRoster.find((w) => w.id === whaleId);
      if (!whale) return prevRoster;

      const personality = whale.personality || 'moderate';
      const currentWallet = whale.economy.wallet;

      // Calculate bet size according to personality
      let bet = 0;
      if (personality === 'lavish') {
        // Lavish whales bet 50% to 100% of wallet (high rollers)
        if (currentWallet <= 15) {
          bet = currentWallet; // All in!
        } else {
          bet = Math.max(10, Math.floor(currentWallet * (0.5 + Math.random() * 0.5)));
        }
      } else if (personality === 'frugal') {
        // Frugal whales only bet tiny loose change (1 to 5 coins)
        bet = Math.min(currentWallet, Math.max(1, Math.floor(1 + Math.random() * 4)));
      } else {
        // Moderate: ~25% of wallet
        bet = Math.min(currentWallet, Math.max(2, Math.floor(currentWallet * 0.25)));
      }

      if (bet <= 0) {
        showToast(`${whale.nickname || whale.name} has 0 coins left in their wallet!`);
        return prevRoster;
      }

      // Strictly 50/50 Win/Loss Rate as requested
      const didWin = Math.random() < 0.50;
      const spouseId = whale.social.marriedToId;
      const spouse = spouseId ? prevRoster.find((s) => s.id === spouseId) : undefined;
      const wName = whale.nickname || whale.name;
      const sName = spouse ? spouse.nickname || spouse.name : 'their spouse';

      let newDramaEvent: DramaEvent | null = null;
      let nextWallet = currentWallet;
      let nextMood = whale.status.mood;
      let nextIsDepressed = whale.status.isDepressed || false;
      let nextDepressionReason = whale.status.depressionReason;
      let nextFeudingWithId = whale.social.feudingWithId;
      let nextFeudReason = whale.social.feudReason;
      let nextBondPoints = whale.social.bondPoints || 5;

      let spouseUpdates: Partial<CaughtCreature> | null = null;

      if (didWin) {
        soundManager.playLevelUpFanfare();
        nextWallet = currentWallet + bet;
        nextMood = Math.min(100, nextMood + 18);
        nextIsDepressed = false;
        nextDepressionReason = undefined;

        if (personality === 'lavish') {
          newDramaEvent = {
            id: 'gamble-' + Date.now(),
            type: 'gamble_win',
            whaleName: wName,
            title: 'JACKPOT! LAVISH HIGH-ROLLER!',
            message: `${wName} went ALL IN at the Sunken Casino and DOUBLED their fortune! (+${bet} Coins)`,
            subtext: `Already ordering caviar plankton and 24-karat pearl collars for the whole pod! Wallet: ${nextWallet} coins.`,
            icon: '🎰',
            timestamp: Date.now(),
          };
        } else if (personality === 'frugal') {
          newDramaEvent = {
            id: 'gamble-' + Date.now(),
            type: 'frugal_gamble',
            whaleName: wName,
            title: 'FRUGAL HOARDER PROFIT!',
            message: `${wName} reluctantly bet ${bet} coin(s) in poker and WON +${bet} coins!`,
            subtext: `Immediately swallowed the coins for safekeeping and swore never to tempt the sea casino again.`,
            icon: '🪙',
            timestamp: Date.now(),
          };
        } else {
          newDramaEvent = {
            id: 'gamble-' + Date.now(),
            type: 'gamble_win',
            whaleName: wName,
            title: 'CASINO WINNER!',
            message: `${wName} hit red on the coral wheel and pocketed +${bet} coins!`,
            subtext: `Celebratory clicks and bubble rings echo through the reef!`,
            icon: '🎲',
            timestamp: Date.now(),
          };
        }
      } else {
        // Loss
        soundManager.playAttackCrash();
        nextWallet = Math.max(0, currentWallet - bet);

        if (personality === 'frugal') {
          // Frugal whale panic
          nextMood = Math.max(15, nextMood - 35);
          newDramaEvent = {
            id: 'gamble-' + Date.now(),
            type: 'frugal_gamble',
            whaleName: wName,
            title: 'FRUGAL TRAGEDY: LOST THE POCKET CHANGE!',
            message: `${wName} lost ${bet} coin(s) in poker and is hyperventilating into a sea sponge!`,
            subtext: `"I am financially ruined! That was lunch money for three whole migration cycles!"`,
            icon: '😱',
            timestamp: Date.now(),
          };
        } else if (nextWallet === 0) {
          // Lavish or broke whale lost all their money!
          if (spouse) {
            // Married: Domestic feud triggered! Both get depressed!
            nextIsDepressed = true;
            nextDepressionReason = `Bitter feud with ${sName}: Gambled away the entire family savings and lost the house!`;
            nextFeudingWithId = spouse.id;
            nextFeudReason = `Gambled away all ${currentWallet} coins and lost the family savings!`;
            nextMood = 6;
            nextBondPoints = Math.max(0, nextBondPoints - 6);

            spouseUpdates = {
              status: {
                ...spouse.status,
                mood: 8,
                isDepressed: true,
                depressionReason: `Depressed from feud: ${wName} lost the house and family savings at the casino!`,
              },
              social: {
                ...spouse.social,
                feudingWithId: whale.id,
                feudReason: `${wName} lost the house in poker and gambled away our entire shell savings!`,
                bondPoints: Math.max(0, (spouse.social.bondPoints || 5) - 6),
              },
            };

            newDramaEvent = {
              id: 'gamble-' + Date.now(),
              type: 'domestic_feud',
              whaleName: wName,
              hasSpouse: true,
              title: 'LOST THE HOUSE & DOMESTIC FEUD!',
              message: `${wName} lost the house! Went all in at poker and lost every single coin!`,
              subtext: `Wife ${sName} threw his luggage into the trench! Both whales are now feuding, depressed, and refusing to sleep in the same shell villa!`,
              icon: '💥',
              timestamp: Date.now(),
            };
          } else {
            // Single whale: lost the house, broke and depressed
            nextIsDepressed = true;
            nextDepressionReason = 'Wiped out at poker: Lost the house and completely broke.';
            nextMood = 10;

            newDramaEvent = {
              id: 'gamble-' + Date.now(),
              type: 'lost_house',
              whaleName: wName,
              hasSpouse: false,
              title: 'WENT ALL IN & LOST THE HOUSE!',
              message: `${wName} went all in at poker and LOST THE HOUSE!`,
              subtext: `Bet the deed to the Shell Villa on black 17 and lost everything! Currently floating in an empty trench contemplating life.`,
              icon: '💸',
              timestamp: Date.now(),
            };
          }
        } else {
          // Lost bet but not wiped out
          nextMood = Math.max(20, nextMood - 20);
          newDramaEvent = {
            id: 'gamble-' + Date.now(),
            type: 'gamble_loss',
            whaleName: wName,
            title: 'ROULETTE HEARTBREAK!',
            message: `${wName} lost ${bet} coins on a bad dice roll!`,
            subtext: `"The roulette wheel is rigged by hammerhead sharks!" swears ${wName}. Remaining wallet: ${nextWallet} coins.`,
            icon: '🎲',
            timestamp: Date.now(),
          };
        }
      }

      if (newDramaEvent) {
        setActiveDramaEvent(newDramaEvent);
        setDramaFeed((prev) => [newDramaEvent!, ...prev].slice(0, 30));
        showToast(`${newDramaEvent.icon} ${newDramaEvent.title}: ${newDramaEvent.message}`);
      }

      return prevRoster.map((item) => {
        if (item.id === whale.id) {
          return {
            ...item,
            status: {
              ...item.status,
              mood: nextMood,
              isDepressed: nextIsDepressed,
              depressionReason: nextDepressionReason,
            },
            economy: {
              ...item.economy,
              wallet: nextWallet,
              lastGambleResult: {
                won: didWin,
                amount: bet,
                message: newDramaEvent?.message || (didWin ? `Won ${bet} coins` : `Lost ${bet} coins`),
                timestamp: Date.now(),
              },
            },
            social: {
              ...item.social,
              bondPoints: nextBondPoints,
              feudingWithId: nextFeudingWithId,
              feudReason: nextFeudReason,
            },
          };
        }
        if (spouse && item.id === spouse.id && spouseUpdates) {
          return {
            ...item,
            ...spouseUpdates,
          };
        }
        return item;
      });
    });
  };

  // Higher Education & Whale College System (5 Levels, 1-day timer, tiered tuition)
  const getCollegeTuition = (profession: ProfessionType, currentLevel: number): number => {
    const baseMap: Record<ProfessionType, number> = {
      miner: 120, // 10x HUGE production boost (costs most)
      banker: 95, // Slower interest rate on debt & mortgage shelter
      doctor: 80, // Finds healing items & heals pod whales
      shopkeeper: 60, // Storewide shop discounts & bonus coins
      forager: 50,
      fisherman: 50,
      architect: 55,
      unemployed: 0,
    };
    const base = baseMap[profession] || 60;
    const targetLevel = Math.min(5, Math.max(1, currentLevel + 1));
    return Math.round(base * (1 + (targetLevel - 1) * 0.35));
  };

  const handleEnrollCollege = (whaleId: string, profession: ProfessionType) => {
    const target = roster.find((c) => c.id === whaleId);
    if (!target) return;

    if (target.career?.collegeEnrolled) {
      showToast(`⚠️ ${target.name} is currently in class! Wait for graduation or attend a study session.`);
      return;
    }

    const isSameProf = target.career?.profession === profession;
    const curLevel = isSameProf ? (target.career?.level || 0) : 0;
    if (isSameProf && curLevel >= 5) {
      showToast(`🌟 ${target.name} already achieved Ph.D / Master (Level 5/5) in ${profession.toUpperCase()}!`);
      return;
    }

    const tuition = getCollegeTuition(profession, curLevel);
    if (inventory.playerCoins < tuition) {
      showToast(`❌ Need ${tuition} coins for college tuition (Level ${curLevel + 1}/5)!`);
      return;
    }

    setInventory((prev) => ({ ...prev, playerCoins: prev.playerCoins - tuition }));
    setRoster((prev) =>
      prev.map((c) =>
        c.id === whaleId
          ? {
              ...c,
              career: {
                ...c.career,
                collegeEnrolled: true,
                collegeTimer: 60, // 60s active timer = 1 in-game academic day
                collegeTotalTime: 60,
                targetProfession: profession,
              },
            }
          : c
      )
    );
    soundManager.playCatchSuccess();
    showToast(
      `🎓 Enrolled ${target.name} in College Level ${curLevel + 1}/5 (${profession.toUpperCase()})! 1-Day academic semester started (60s timer).`
    );
  };

  const handleAccelerateCollege = (whaleId: string) => {
    const target = roster.find((w) => w.id === whaleId);
    if (!target || !target.career?.collegeEnrolled) return;

    soundManager.playClick();
    setRoster((prev) =>
      prev.map((w) => {
        if (w.id === whaleId && w.career?.collegeEnrolled) {
          const nextTimer = Math.max(0, (w.career.collegeTimer || 60) - 15);
          showToast(`⚡ ${w.name} attended an intensive study lecture! -15s fast-tracked!`);
          return {
            ...w,
            career: {
              ...w.career,
              collegeTimer: nextTimer,
            },
          };
        }
        return w;
      })
    );
  };

  // College Academic Class Timer Loop (Ticks down each second; graduates student upon completion)
  useEffect(() => {
    const academicInterval = setInterval(() => {
      setRoster((prevRoster) => {
        let anyTicked = false;
        const updated = prevRoster.map((creature) => {
          if (creature.career?.collegeEnrolled && (creature.career.collegeTimer || 0) > 0) {
            anyTicked = true;
            const nextTimer = Math.max(0, (creature.career.collegeTimer || 60) - 1);
            if (nextTimer === 0) {
              const targetProf = creature.career.targetProfession || creature.career.profession || 'miner';
              const isSameProf = creature.career.profession === targetProf;
              const nextLevel = Math.min(5, (isSameProf ? (creature.career.level || 0) : 0) + 1);

              soundManager.playPokemonVictoryFanfare();
              showToast(
                `🎉 DIPLOMA AWARDED! ${creature.name} graduated College Level ${nextLevel}/5 as a certified ${targetProf.toUpperCase()}!`
              );

              return {
                ...creature,
                career: {
                  ...creature.career,
                  profession: targetProf,
                  level: nextLevel,
                  collegeEnrolled: false,
                  collegeTimer: 0,
                  collegeTimeLeft: 0,
                  targetProfession: undefined,
                },
                social: {
                  ...creature.social,
                  bondPoints: Math.min(10, (creature.social?.bondPoints || 0) + 1),
                },
              };
            }

            return {
              ...creature,
              career: {
                ...creature.career,
                collegeTimer: nextTimer,
              },
            };
          }
          return creature;
        });

        return anyTicked ? updated : prevRoster;
      });
    }, 1000);

    return () => clearInterval(academicInterval);
  }, []);

  // Copy Standalone Code
  const handleCopyStandaloneCode = async () => {
    try {
      const res = await fetch('/standalone-index.html');
      const text = await res.text();
      await navigator.clipboard.writeText(text);
      soundManager.playCatchSuccess();
      showToast('Copied full index.html to clipboard! Paste into VS Code! 📋');
    } catch {
      showToast('Standalone file ready at standalone-index.html');
    }
  };

  // Ocean Tycoon Production Loop: Runs every 12 seconds for working sea animals
  useEffect(() => {
    const timer = setInterval(() => {
      setRoster((prevRoster) => {
        let anyShiftOccurred = false;
        const now = Date.now();

        const updated = prevRoster.map((creature) => {
          if (!creature.career || creature.career.profession === 'unemployed') {
            return creature;
          }
          if (creature.status?.inJail || creature.isDeceased) {
            return creature;
          }

          const career = creature.career;

          // Lavish Personality: chance to procrastinate, dance, spin around, and halt work!
          if (creature.personality === 'lavish' && !career.isSlacking && Math.random() < 0.35) {
            const slackingDialogue = generateWhaleDialogue(creature, 'lavish_slacking');
            showToast(`⚠️ ${creature.name} is slacking off! They're dancing lavishly instead of working! Chase after them and tap them!`);
            handleWhaleSpeak({
              id: `slacking-${Date.now()}-${creature.id}`,
              whaleId: creature.id,
              whaleName: creature.nickname || creature.name,
              dialect: getWhaleDialect(creature),
              text: slackingDialogue,
              screenPos: { x: window.innerWidth / 2, y: window.innerHeight / 2 - 40 },
              expiresAt: Date.now() + 7500,
            });
            return {
              ...creature,
              career: {
                ...career,
                isSlacking: true,
                slackingStartedAt: now,
              },
            };
          }

          // If slacking off, work is halted (no yield produced while dancing!)
          if (career.isSlacking) {
            return creature;
          }

          const stamina = career.stamina ?? 85;
          if (stamina <= 0) return creature; // Needs food/rest to resume working!

          anyShiftOccurred = true;
          const hasBoost = (career.workBoostTimer ?? 0) > now;
          const profDef = TYCOON_PROFESSIONS[career.profession];
          const shiftYield = profDef ? profDef.calculateShiftYield(career.level || 1, hasBoost) : {};

          const nextBasket = mergePayoutBasket(career.accumulatedPayout || {}, shiftYield);
          const nextShifts = (career.shiftsCompleted || 0) + 1;
          const nextExp = (career.workExp || 0) + 10;
          const nextStamina = Math.max(0, stamina - (hasBoost ? 1 : 2));

          // Check automatic level up
          const curLvl = career.level || 1;
          const rankMeta = profDef?.ranks[curLvl];
          let finalLvl = curLvl;
          let finalExp = nextExp;
          if (curLvl < 5 && rankMeta && nextExp >= rankMeta.expNeeded) {
            finalLvl += 1;
            finalExp = nextExp - rankMeta.expNeeded;
            showToast(`🌟 ${creature.name} leveled up in their Tycoon Career to Rank ${finalLvl}!`);
            soundManager.playFanfare();
          }

          return {
            ...creature,
            career: {
              ...career,
              accumulatedPayout: nextBasket,
              shiftsCompleted: nextShifts,
              workExp: finalExp,
              level: finalLvl,
              stamina: nextStamina,
            },
          };
        });

        return anyShiftOccurred ? updated : prevRoster;
      });
    }, 12000);

    return () => clearInterval(timer);
  }, []);

  const handlePetWorker = (creatureId: string) => {
    soundManager.playWhaleChirp();
    setRoster((prev) => {
      return prev.map((c) => {
        if (c.id === creatureId) {
          const { updatedCreature, leveledUp } = petWorker(c);
          if (leveledUp) {
            soundManager.playFanfare();
            showToast(`🌟 ${c.name} leveled up to Rank ${updatedCreature.career.level}!`);
          } else {
            showToast(`🐾 Petted ${c.name}! Morale restored & +20 Work EXP gained!`);
          }
          return updatedCreature;
        }
        return c;
      });
    });
    setWorkerCareTrigger({ creatureId, type: 'pet', timestamp: Date.now() });
    progressQuest('pet_oreo', 1);
  };

  const handleFeedWorker = (creatureId: string, feedType: 'fish' | 'kelp') => {
    if (feedType === 'fish' && inventory.fishTreats <= 0) {
      showToast('No Fish Treats left to feed worker!');
      return;
    }
    if (feedType === 'kelp' && inventory.kelpSnacks <= 0) {
      showToast('No Kelp Snacks left to feed worker!');
      return;
    }

    soundManager.playFeed();
    setInventory((prev) => ({
      ...prev,
      fishTreats: feedType === 'fish' ? prev.fishTreats - 1 : prev.fishTreats,
      kelpSnacks: feedType === 'kelp' ? prev.kelpSnacks - 1 : prev.kelpSnacks,
    }));

    setRoster((prev) => {
      return prev.map((c) => {
        if (c.id === creatureId) {
          const { updatedCreature } = feedWorker(c, feedType);
          showToast(`⚡ Fed ${c.name}! Full stamina & 45s Well-Fed 2x Rush activated!`);
          return updatedCreature;
        }
        return c;
      });
    });

    setWorkerCareTrigger({ creatureId, type: 'feed', timestamp: Date.now() });
    progressQuest('feed_companion', 1);
  };

  const handlePromoteWorker = (creatureId: string) => {
    const target = roster.find((c) => c.id === creatureId);
    if (!target) return;
    const result = promoteWorker(target, inventory.playerCoins);
    if (!result.success) {
      showToast(result.message);
      return;
    }
    soundManager.playFanfare();
    setInventory((prev) => ({ ...prev, playerCoins: prev.playerCoins - result.cost }));
    setRoster((prev) => prev.map((c) => (c.id === creatureId ? result.updatedCreature : c)));
    showToast(result.message);
  };

  const handleCollectWorkerBasket = (creatureId: string) => {
    const target = roster.find((c) => c.id === creatureId);
    if (!target || !target.career?.accumulatedPayout) return;

    soundManager.playFanfare();
    const { updatedInventory, totalItems } = depositBasketIntoInventory(
      inventory,
      target.career.accumulatedPayout
    );
    setInventory(updatedInventory);
    setRoster((prev) =>
      prev.map((c) => {
        if (c.id === creatureId) {
          return {
            ...c,
            career: {
              ...c.career,
              accumulatedPayout: {},
            },
          };
        }
        return c;
      })
    );
    showToast(`🎉 Collected ${totalItems} items from ${target.name}'s work basket!`);
  };

  const handleEarnCoins = (amount: number, reason: string) => {
    soundManager.playFanfare();
    setInventory((prev) => ({ ...prev, playerCoins: prev.playerCoins + amount }));
    showToast(`🪙 +${amount} Coins Earned! ${reason}`);
  };

  const isPhysicalLandscape = viewportDims.width >= viewportDims.height;
  const stageClass =
    screenOrientation === 'portrait' && isPhysicalLandscape
      ? 'relative h-full aspect-[9/16] max-w-full overflow-hidden bg-slate-950 border-x border-sky-500/30 shadow-2xl'
      : screenOrientation === 'landscape' && !isPhysicalLandscape
      ? 'relative w-full aspect-video max-h-full overflow-hidden bg-slate-950 border-y border-sky-500/30 shadow-2xl'
      : 'relative w-full h-full overflow-hidden bg-slate-950';

  const isCompactUi =
    uiScale === 'compact' ||
    (uiScale === 'auto' && (viewportDims.width < 900 || screenOrientation === 'portrait'));

  return (
    <div
      className={`relative w-screen h-[100dvh] overflow-hidden bg-slate-950 font-sans flex items-center justify-center ${
        isCompactUi ? 'ui-scale-compact' : 'ui-scale-standard'
      }`}
    >
      <div className={stageClass}>
      {/* 3D WebGL Ocean Canvas */}
      <OceanScene
        swimSpeed={swimSpeed}
        cameraMode={cameraMode}
        onSelectOreo={handleSelectOreo}
        onHarvestFish={handleHarvestFish}
        onHarvestKelp={handleHarvestKelp}
        onEncounterWild={handleEncounterWild}
        wildEncounterTrigger={wildEncounterTrigger}
        companionType={activeCompanion}
        customModels={customModels}
        timeOfDay={timeOfDay}
        isRaveParty={isRaveParty}
        houses={houses}
        onMineGem={handleMineGem}
        battleState={battleState}
        controlScheme={controlScheme}
        mobileMoveVector={mobileMoveVector}
        summonTrigger={summonTrigger}
        feedHeartTrigger={feedHeartTrigger}
        isNintendogsMode={isNintendogsMode}
        onExitNintendogsMode={() => setIsNintendogsMode(false)}
        onPetOreo={handlePetOreo}
        showNameplates={showNameplates}
        onPlayerBattleScreenPosChange={setPlayerBattleScreenPos}
        worldItems={worldItems}
        onPlaceWorldItem={handlePlaceWorldItem}
        onRemoveWorldItem={handleRemoveWorldItem}
        isArchitectMode={isArchitectMode}
        architectItemType={architectItemType}
        architectGemType={architectGemType}
        architectRotationDeg={architectRotationDeg}
        isArchitectRemoveMode={isArchitectRemoveMode}
        isArchitectSnapEnabled={isArchitectSnapEnabled}
        roster={roster}
        onSelectWorker={(creatureId, screenPos) => setSelectedWorkerForCard({ creatureId, screenPos })}
        workerCareTrigger={workerCareTrigger}
        onOpenHouseInterior={(houseId) => setSelectedHouseInteriorId(houseId)}
        onWhaleSpeak={handleWhaleSpeak}
        onCatchSlackingWorker={handleCatchSlackingWorker}
        viewportRenderMode={viewportRenderMode}
        graphicsQuality={graphicsQuality}
        onViewportStats={setViewportStats}
        showViewportStats={showViewportStats}
        isShhhMode={isShhhMode}
        isExploreWalkMode={isExploreWalkMode}
        isExplorerSprinting={isExplorerSprinting}
        isExplorerSwimming={isExplorerSwimming}
        isWalkiesMode={isWalkiesMode}
        onExplorerSwimmingChange={setIsExplorerSwimming}
        explorerJumpTrigger={explorerJumpTrigger}
        explorerInteractTrigger={explorerInteractTrigger}
        onNearbyInteractTarget={setNearbyInteractTarget}
      />

      {/* Seabed World Architect & Snapping Overlay */}
      <WorldArchitectOverlay
        isActive={isArchitectMode}
        activeItemType={architectItemType}
        onSelectItemType={setArchitectItemType}
        activeGemType={architectGemType}
        onSelectGemType={setArchitectGemType}
        isRemoveMode={isArchitectRemoveMode}
        onToggleRemoveMode={() => setIsArchitectRemoveMode((prev) => !prev)}
        currentRotationDeg={architectRotationDeg}
        onRotate={() => setArchitectRotationDeg((prev) => (prev + 45) % 360)}
        isSnapEnabled={isArchitectSnapEnabled}
        onToggleSnap={() => setIsArchitectSnapEnabled((prev) => !prev)}
        onResetDefaultLayout={handleResetDefaultLayout}
        onClearAll={handleClearAllWorldItems}
        onApplyRecommendedPlacement={handleApplyRecommendedPlacement}
        onOpenSaveManager={() => setIsSaveManagerOpen(true)}
        onClose={() => setIsArchitectMode(false)}
        placedCount={worldItems.length}
      />

      {/* Primary HUD Overlay with Universal Minimize Tab & Settings */}
      <HudOverlay
        inventory={inventory}
        rosterCount={roster.length}
        swimSpeed={swimSpeed}
        onSpeedChange={setSwimSpeed}
        cameraMode={cameraMode}
        onCameraModeChange={setCameraMode}
        onCraftFlute={handleCraftFlute}
        onOpenRoster={() => setIsRosterOpen(true)}
        onOpenModelManager={() => setIsModelManagerOpen(true)}
        onOpenChat={() => setIsChatOpen(true)}
        onCopyCode={handleCopyStandaloneCode}
        customModelCount={customModelCount}
        onSummonWild={() => setWildEncounterTrigger((prev) => prev + 1)}
        oreoBubble={oreoBubble}
        onFeedFish={handleFeedFish}
        onFeedKelp={handleFeedKelp}
        onCloseBubble={() => setOreoBubble(null)}
        toastMessage={toastMessage}
        timeOfDay={timeOfDay}
        onCycleTimeOfDay={handleCycleTimeOfDay}
        isRaveParty={isRaveParty}
        onTriggerRave={handleTriggerRave}
        raveSecondsLeft={raveSecondsLeft}
        raveFrenzyCoinsEarned={raveFrenzyCoinsEarned}
        onOpenHousing={() => setIsHousingOpen(true)}
        onOpenCollege={() => setIsCollegeOpen(true)}
        onOpenTherapy={() => setIsTherapyOpen(true)}
        onOpenCatalog={() => setIsCatalogOpen(true)}
        onOpenTycoon={() => setIsTycoonOpen(true)}
        onOpenStarterTutorial={() => setIsStarterTutorialOpen(true)}
        onOpenSaveManager={() => setIsSaveManagerOpen(true)}
        onOpenCraftingShop={() => setIsCraftingShopOpen(true)}
        onOpenAudioStudio={openCustomSoundStudio}
        onOpenJail={() => setIsJailOpen(true)}
        jailInmatesCount={roster.filter((c) => c.status?.inJail).length}
        whaleSpeechBubbles={whaleSpeechBubbles}
        onDismissWhaleBubble={handleDismissWhaleBubble}
        slackingAlert={
          (() => {
            const sw = roster.find((c) => c.career && c.career.isSlacking);
            return sw
              ? {
                  whaleId: sw.id,
                  whaleName: sw.nickname || sw.name,
                  personality: sw.personality,
                }
              : null;
          })()
        }
        onCatchSlackingWorker={handleCatchSlackingWorker}
        isSharkRaidActive={isSharkRaidActive}
        controlScheme={controlScheme}
        onToggleControlScheme={setControlScheme}
        onMobileMoveVectorChange={setMobileMoveVector}
        isMicListening={isMicListening}
        audioMicLevel={audioMicLevel}
        onToggleMic={handleToggleMic}
        isArchitectMode={isArchitectMode}
        onOpenArchitect={() => setIsArchitectMode((prev) => !prev)}
        onOpenExpedition={() => setIsExpeditionOpen(true)}
        isNintendogsMode={isNintendogsMode}
        onToggleNintendogsMode={() => {
          setIsNintendogsMode((prev) => {
            const next = !prev;
            if (next) {
              soundManager.playHappyWhaleCry();
              showToast('🐶 Screen Call active: Oreo swam right up to the screen! Tap or pet Oreo!');
            } else {
              soundManager.playBubble();
              showToast('🌊 Back to open swimming mode');
            }
            return next;
          });
        }}
        onOpenCryStudio={() => setIsCryStudioOpen(true)}
        onOpenCallResponse={() => setIsCallResponseOpen(true)}
        showNameplates={showNameplates}
        onToggleNameplates={() => setShowNameplates((prev) => !prev)}
        onTapGlass={() => {
          soundManager.playSplash();
          setFeedHeartTrigger((prev) => prev + 1);
          progressQuest('pet_oreo', 1);
          showToast('💧 Tap tap! Oreo tapped the screen back at you!');
        }}
        isSettingsOpen={isSettingsOpen}
        onToggleSettings={() => setIsSettingsOpen((prev) => !prev)}
        isResourcesHidden={isResourcesHidden}
        onToggleResources={handleToggleResources}
        onOpenXboxTutorial={() => setIsXboxTutorialOpen(true)}
        onOpenQuests={() => setIsQuestsOpen(true)}
        questsBadge={{
          completed: dailyQuests.filter((q) => q.completed).length,
          total: dailyQuests.length,
          hasClaimable: dailyQuests.some((q) => q.completed && !q.claimed),
        }}
        onCycleTab={cycleTab}
        screenOrientation={screenOrientation}
        onChangeScreenOrientation={handleChangeScreenOrientation}
        uiScale={uiScale}
        onChangeUiScale={handleChangeUiScale}
        isCompactViewport={isCompactUi}
        viewportRenderMode={viewportRenderMode}
        onChangeViewportRenderMode={setViewportRenderMode}
        graphicsQuality={graphicsQuality}
        onChangeGraphicsQuality={handleChangeGraphicsQuality}
        viewportStats={viewportStats}
        showViewportStats={showViewportStats}
        onToggleViewportStats={() => setShowViewportStats((prev) => !prev)}
        isExploreWalkMode={isExploreWalkMode}
        onToggleExploreWalkMode={toggleExploreWalkMode}
        isWalkiesMode={isWalkiesMode}
        onToggleWalkiesMode={toggleWalkiesMode}
        isShhhMode={isShhhMode}
        onToggleShhhMode={toggleShhhMode}
        isExplorerSprinting={isExplorerSprinting}
        onToggleExplorerSprint={() => setIsExplorerSprinting((prev) => !prev)}
        isExplorerSwimming={isExplorerSwimming}
        onToggleExplorerSwimming={handleToggleExplorerSwimming}
        onExplorerJump={() => setExplorerJumpTrigger((prev) => prev + 1)}
        nearbyInteractTarget={nearbyInteractTarget}
        onExplorerInteract={() => setExplorerInteractTrigger((prev) => prev + 1)}
      />

      {/* Modern Pokémon-style Battle & Capture Modal */}
      <BattleModal
        battleState={battleState}
        companionName="Oreo"
        companionLevel={companionLevel}
        companionExp={companionExp}
        companionExpNext={companionExpNext}
        standardFlutes={inventory.standardFlutes}
        silverFlutes={inventory.silverFlutes}
        goldenFlutes={inventory.goldenFlutes}
        playerScreenPos={playerBattleScreenPos}
        inventory={inventory}
        onAction={handleBattleAction}
        onSkipIntro={handleSkipBattleIntro}
        onClose={() => {
          clearBattleIntroTimers();
          setBattleState((prev) => ({ ...prev, active: false }));
        }}
      />

      {/* Post-Catch Pokémon-style Inspect & Butcher Screen */}
      <PostCatchModal
        postCatchData={postCatchData}
        onKeep={handleKeepCaughtCreature}
        onButcher={handleButcherCreature}
        onClose={() => setPostCatchData(null)}
      />

      {/* Roster Modal */}
      <RosterModal
        isOpen={isRosterOpen}
        onClose={() => setIsRosterOpen(false)}
        roster={roster}
        activeCompanion={activeCompanion}
        inventory={inventory}
        onFeedStatItem={handleFeedStatItem}
        onToggleMilitary={handleToggleMilitary}
        onGiveMedicine={handleGiveMedicine}
        onCleanWhale={handleCleanWhale}
        onFeedWhale={handleFeedWhale}
        onSelectCompanion={(type) => {
          setActiveCompanion(type);
          showToast(`Now swimming as ${type}! 🌊`);
        }}
      />

      {/* Custom 3D Model Manager Modal */}
      <ModelManagerModal
        isOpen={isModelManagerOpen}
        onClose={() => setIsModelManagerOpen(false)}
        models={customModels}
        onSaveModel={handleSaveModel}
        onResetModel={handleResetModel}
        onImportConfig={handleImportConfig}
        onLaunchArchitectMode={() => {
          setIsModelManagerOpen(false);
          setIsArchitectMode(true);
          showToast('🏗️ Seabed World Architect activated! Click anywhere on the seabed to snap-place objects.');
        }}
      />

      {/* Oreo AI Chat Modal */}
      <WhaleChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        inventory={inventory}
        onFeedFish={handleFeedFish}
        onFeedKelp={handleFeedKelp}
      />

      {/* GDD System Modals */}
      <HousingModal
        isOpen={isHousingOpen}
        onClose={() => setIsHousingOpen(false)}
        roster={roster}
        houses={houses}
        onBuildHouse={handleBuildHouse}
        onAssignHouse={handleAssignHouse}
        onPardonDebt={handlePardonDebt}
        onOpenHouseInterior={(houseId) => setSelectedHouseInteriorId(houseId)}
        onSendToRehab={handleSendToRehab}
        onBailoutWhale={handleBailoutWhale}
        playerCoins={inventory.playerCoins}
      />

      {/* 3D Shell House Interior Private Chamber Modal */}
      <ShellHouseInteriorModal
        isOpen={!!selectedHouseInteriorId}
        onClose={() => setSelectedHouseInteriorId(null)}
        house={houses.find((h) => h.id === selectedHouseInteriorId) || null}
        resident={roster.find((w) => w.houseId === selectedHouseInteriorId) || null}
        inventory={inventory}
        onUpdateResidentEconomy={(creatureId, updater) => {
          setRoster((prev) =>
            prev.map((w) =>
              w.id === creatureId ? { ...w, economy: updater(w.economy) } : w
            )
          );
        }}
        onUpdateInventory={(updater) => setInventory((prev) => updater(prev))}
        onFeedResident={(creatureId) => handleFeedStatItem(creatureId, 'cake')}
        onPetResident={(creatureId) => {
          setRoster((prev) =>
            prev.map((w) =>
              w.id === creatureId
                ? { ...w, status: { ...w.status, mood: Math.min(100, w.status.mood + 15) } }
                : w
            )
          );
          soundManager.playHappyWhaleCry();
          showToast('Petted resident in their private seashell chamber! 💕');
        }}
        showToast={showToast}
      />

      {/* Seabed Crafting, Ocean Shop, Trade & Stat Enhancers Modal */}
      <CraftingShopModal
        isOpen={isCraftingShopOpen}
        onClose={() => setIsCraftingShopOpen(false)}
        inventory={inventory}
        roster={roster}
        onUpdateInventory={(updater) => setInventory((prev) => updater(prev))}
        onUpdateRoster={(updater) => setRoster((prev) => updater(prev))}
        showToast={showToast}
        onTriggerRave={handleTriggerRave}
      />

      <TherapyModal
        isOpen={isTherapyOpen}
        onClose={() => setIsTherapyOpen(false)}
        roster={roster}
        onMarryWhales={handleMarryWhales}
        onDivorceWhales={handleDivorceWhales}
        onMediateCouples={handleMediateCouples}
        onSimulateGamble={handleSimulateWhaleGamble}
        dramaFeed={dramaFeed}
      />

      <CollegeModal
        isOpen={isCollegeOpen}
        onClose={() => setIsCollegeOpen(false)}
        roster={roster}
        onEnrollCollege={handleEnrollCollege}
        onAccelerateCollege={handleAccelerateCollege}
        playerCoins={inventory.playerCoins}
      />

      {/* High-Seas Whale Court Trial by Jury Modal */}
      <WhaleCourtModal
        isOpen={isCourtOpen}
        onClose={() => setIsCourtOpen(false)}
        caseData={activeCourtCase}
        roster={roster}
        playerCoins={inventory.playerCoins}
        onSendToJail={handleSendToJail}
        onBailoutMan={handleBailoutMan}
        onOpenJail={() => setIsJailOpen(true)}
      />

      {/* Whale Cove Correctional Facility (Whale Jail) Modal */}
      <WhaleJailModal
        isOpen={isJailOpen}
        onClose={() => setIsJailOpen(false)}
        roster={roster}
        playerCoins={inventory.playerCoins}
        onBailoutMan={handleBailoutMan}
        onSeekJailRehab={handleSeekJailRehab}
        onTriggerMockCourt={handleTriggerMockCourt}
        onOpenAudioStudio={openCustomSoundStudio}
      />

      <SpeciesCatalogModal
        isOpen={isCatalogOpen}
        onClose={() => setIsCatalogOpen(false)}
      />

      {/* Custom Audio & MP3 Sound Studio Modal */}
      <CustomSoundStudioModal
        isOpen={isCustomSoundStudioOpen}
        onClose={() => {
          setIsCustomSoundStudioOpen(false);
          setCustomSoundInitialSlot(undefined);
        }}
        showToast={showToast}
        initialSlot={customSoundInitialSlot}
      />

      {/* Whale Cry Studio Modal */}
      <WhaleCryStudioModal
        isOpen={isCryStudioOpen}
        onClose={() => setIsCryStudioOpen(false)}
      />

      {/* Whale Call & Response Controller Modal (Dedicated Chromebook-Friendly Interface) */}
      <WhaleCallResponseModal
        isOpen={isCallResponseOpen}
        onClose={() => setIsCallResponseOpen(false)}
        isMicListening={isMicListening}
        audioMicLevel={audioMicLevel}
        onToggleMic={handleToggleMic}
      />

      {/* Xbox One Controller Interactive Beginner's Tutorial Modal */}
      <XboxTutorialModal
        isOpen={isXboxTutorialOpen}
        onClose={() => setIsXboxTutorialOpen(false)}
        onCallWhale={handleCallWhaleFromController}
        onToggleScreenCall={() => setIsNintendogsMode((prev) => !prev)}
        onToggleResources={handleToggleResources}
        isNintendogsMode={isNintendogsMode}
      />

      {/* Shipwreck, Whale Navy & Threat Surge Expeditions Modal */}
      <ExpeditionModal
        isOpen={isExpeditionOpen}
        onClose={() => setIsExpeditionOpen(false)}
        roster={roster}
        onCompleteExpedition={handleCompleteExpedition}
        onToggleMilitary={handleToggleMilitary}
        threatLevelCap={threatLevelCap}
        threatSurgeSeconds={threatSurgeSeconds}
        onUpgradeThreatLevelCap={() => {
          if (inventory.playerCoins < 50) {
            showToast('Need 50 coins to upgrade Threat Level Cap!');
            return;
          }
          if (threatLevelCap >= 10) {
            showToast('Threat Level Cap is already at maximum (Level 10)!');
            return;
          }
          setInventory((prev) => ({ ...prev, playerCoins: prev.playerCoins - 50 }));
          setThreatLevelCap((prev) => prev + 1);
          soundManager.playCatchSuccess();
          showToast(`⚡ Threat Level Cap upgraded to Level ${threatLevelCap + 1}! Apex threats now yield richer loot!`);
        }}
      />

      {/* Daily Quests Modal */}
      <DailyQuestsModal
        isOpen={isQuestsOpen}
        onClose={() => setIsQuestsOpen(false)}
        quests={dailyQuests}
        onClaimQuest={handleClaimQuest}
        onClaimBonus={handleClaimQuestBonus}
        bonusClaimed={questBonusClaimed}
        onRefreshQuests={handleRefreshQuests}
        playerCoins={inventory.playerCoins}
      />

      {/* Humorous Pop-Up Drama Modal for Gambling, Feuds, and Lost Houses */}
      <DramaNotificationModal
        event={activeDramaEvent}
        onClose={() => setActiveDramaEvent(null)}
        onOpenTherapy={() => {
          setActiveDramaEvent(null);
          setIsTherapyOpen(true);
        }}
      />

      {/* Starter Interactive Onboarding Tutorial with Real Coin Rewards */}
      <StarterTutorialModal
        isOpen={!showTitleScreen && isStarterTutorialOpen}
        onClose={() => {
          setIsStarterTutorialOpen(false);
          localStorage.setItem('whale_cove_seen_starter_tutorial_v1', 'true');
        }}
        onEarnCoins={handleEarnCoins}
        onCallOreo={handleCallWhaleFromController}
        onPetOreo={handlePetOreo}
        onOpenQuests={() => setIsQuestsOpen(true)}
        playerCoins={inventory.playerCoins}
      />

      {/* Ocean Tycoon Careers & Overworld Workplaces Management Modal */}
      <TycoonCareerModal
        isOpen={isTycoonOpen}
        onClose={() => setIsTycoonOpen(false)}
        roster={roster}
        inventory={inventory}
        onUpdateRoster={setRoster}
        onUpdateInventory={setInventory}
        onFocusWorkerInOverworld={() => {
          setIsTycoonOpen(false);
          showToast('Swam camera towards overworld workstation! 🌊');
        }}
        showToast={showToast}
      />

      {/* Overworld 3D Worker Interactive Card (Pet, Feed, Promote, Collect Basket) */}
      {selectedWorkerForCard && (
        <OverworldWorkerCard
          creature={roster.find((c) => c.id === selectedWorkerForCard.creatureId) || null}
          screenPos={selectedWorkerForCard.screenPos}
          onClose={() => setSelectedWorkerForCard(null)}
          onPet={handlePetWorker}
          onFeed={handleFeedWorker}
          onPromote={handlePromoteWorker}
          onCollectBasket={handleCollectWorkerBasket}
          inventory={inventory}
        />
      )}

      {/* Save Files, Load States & Total Blank Slate Modal */}
      <SaveManagerModal
        isOpen={isSaveManagerOpen}
        onClose={() => setIsSaveManagerOpen(false)}
        currentWorldItems={worldItems}
        currentHouses={houses}
        currentInventory={inventory}
        currentRoster={roster}
        currentTimeOfDay={timeOfDay}
        onApplySaveState={handleApplySaveState}
        onWipeBlankSlate={handleWipeBlankSlate}
        showToast={showToast}
      />

      {showTitleScreen && (
        <TitleScreen
          onStart={() => setShowTitleScreen(false)}
          graphicsQuality={graphicsQuality}
          onChangeGraphicsQuality={handleChangeGraphicsQuality}
        />
      )}
      </div>
    </div>
  );
}
