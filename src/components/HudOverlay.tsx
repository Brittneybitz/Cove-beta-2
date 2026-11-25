import React, { useState, useEffect } from 'react';
import { CameraViewMode, Inventory, TimeOfDay, ControlScheme } from '../types/game';
import { soundManager } from '../audio/soundManager';
import {
  Volume2,
  VolumeX,
  Compass,
  Eye,
  EyeOff,
  Trophy,
  Sparkles,
  Home,
  GraduationCap,
  Heart,
  BookOpen,
  Sun,
  Flame,
  Settings,
  Music,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Minimize2,
  Utensils,
  Radio,
  Mic,
  MicOff,
  Terminal,
  Activity,
  Upload,
  Gamepad2,
  Smartphone,
} from 'lucide-react';
import { organicAudioController, ControllerLogEntry } from '../audio/organicAudioController';
import {
  gamepadService,
  GamepadLiveState,
  GamepadConfig,
  GamepadAction,
  XBOX_BUTTON_NAMES,
  ACTION_DESCRIPTIONS,
} from '../services/gamepadService';
import { WhaleSpeechBubbleData } from '../services/whaleDialogueManager';

interface HudOverlayProps {
  inventory: Inventory;
  rosterCount: number;
  swimSpeed: number;
  onSpeedChange: (speed: number) => void;
  cameraMode: CameraViewMode;
  onCameraModeChange: (mode: CameraViewMode) => void;
  onCraftFlute: (type: 'standard' | 'silver' | 'golden') => void;
  onOpenRoster: () => void;
  onOpenModelManager: () => void;
  onOpenChat: () => void;
  onCopyCode: () => void;
  customModelCount: number;
  onSummonWild: () => void;
  oreoBubble: {
    visible: boolean;
    x: number;
    y: number;
    text: string;
  } | null;
  onFeedFish: () => void;
  onFeedKelp: () => void;
  onCloseBubble: () => void;
  toastMessage: string | null;
  // GDD Features
  timeOfDay: TimeOfDay;
  onCycleTimeOfDay: () => void;
  isRaveParty: boolean;
  onTriggerRave: () => void;
  onOpenHousing: () => void;
  onOpenCollege: () => void;
  onOpenTherapy: () => void;
  onOpenCatalog: () => void;
  isSharkRaidActive?: boolean;
  // New Controls & Audio
  controlScheme: ControlScheme;
  onToggleControlScheme: (scheme: ControlScheme) => void;
  onMobileMoveVectorChange?: (vec: { x: number; y: number; z: number }) => void;
  // Microphone Whistle Summon
  isMicListening?: boolean;
  audioMicLevel?: number;
  onToggleMic?: () => void;
  // Nintendogs & Voice Studio
  isNintendogsMode?: boolean;
  onToggleNintendogsMode?: () => void;
  onOpenCryStudio?: () => void;
  onOpenCallResponse?: () => void;
  showNameplates?: boolean;
  onToggleNameplates?: () => void;
  onTapGlass?: () => void;
  // Settings & Hideable Resources
  isSettingsOpen?: boolean;
  onToggleSettings?: () => void;
  isResourcesHidden?: boolean;
  onToggleResources?: () => void;
  activeTabName?: string;
  onOpenXboxTutorial?: () => void;
  // Seabed World Architect
  isArchitectMode?: boolean;
  onOpenArchitect?: () => void;
  // Shipwreck Expeditions for Enlisted Whales
  onOpenExpedition?: () => void;
  // Daily Quests & HUD Cycle
  onOpenQuests?: () => void;
  questsBadge?: { completed: number; total: number; hasClaimable: boolean };
  onCycleTab?: (dir: 1 | -1) => void;
  // Starter Tutorial & Guide
  onOpenStarterTutorial?: () => void;
  // Ocean Tycoon Overworld Careers
  onOpenTycoon?: () => void;
  // Save Files & Load States
  onOpenSaveManager?: () => void;
  // Seabed Crafting & Ocean Shop
  onOpenCraftingShop?: () => void;
  // Whale Court & Whale Jail
  onOpenJail?: () => void;
  jailInmatesCount?: number;
  // Socio-Economic Whale Speech Bubbles
  whaleSpeechBubbles?: WhaleSpeechBubbleData[];
  onDismissWhaleBubble?: (bubbleId: string) => void;
  // Lavish Slacking Worker Alert
  slackingAlert?: { whaleId: string; whaleName: string; personality: string } | null;
  onCatchSlackingWorker?: (whaleId: string) => void;
  // Rave Candy Sandstorm Disco Party
  raveSecondsLeft?: number;
  raveFrenzyCoinsEarned?: number;
  // Custom Audio Studio
  onOpenAudioStudio?: (initialSlot?: 'ambient_bgm' | 'rave_music' | 'jail_siren' | 'court_gavel' | 'coin_chime') => void;
  // Mobile/Tablet Screen Orientation & Scale
  screenOrientation?: 'auto' | 'landscape' | 'portrait';
  onChangeScreenOrientation?: (mode: 'auto' | 'landscape' | 'portrait') => void;
  uiScale?: 'auto' | 'compact' | 'standard';
  onChangeUiScale?: (mode: 'auto' | 'compact' | 'standard') => void;
  isCompactViewport?: boolean;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  inventory,
  rosterCount,
  swimSpeed,
  onSpeedChange,
  cameraMode,
  onCameraModeChange,
  onCraftFlute,
  onOpenRoster,
  onOpenModelManager,
  onOpenChat,
  onCopyCode,
  customModelCount,
  onSummonWild,
  oreoBubble,
  onFeedFish,
  onFeedKelp,
  onCloseBubble,
  toastMessage,
  timeOfDay,
  onCycleTimeOfDay,
  isRaveParty,
  onTriggerRave,
  raveSecondsLeft,
  raveFrenzyCoinsEarned,
  onOpenHousing,
  onOpenCollege,
  onOpenTherapy,
  onOpenCatalog,
  onOpenTycoon,
  onOpenSaveManager,
  onOpenCraftingShop,
  onOpenAudioStudio,
  isSharkRaidActive = false,
  controlScheme,
  onToggleControlScheme,
  onMobileMoveVectorChange,
  isMicListening = false,
  isArchitectMode = false,
  onOpenArchitect,
  onOpenExpedition,
  onOpenQuests,
  questsBadge,
  onCycleTab,
  onOpenStarterTutorial,
  audioMicLevel = 0,
  onToggleMic,
  isNintendogsMode = false,
  onToggleNintendogsMode,
  onOpenCryStudio,
  onOpenCallResponse,
  showNameplates = true,
  onToggleNameplates,
  onTapGlass,
  isSettingsOpen: propsIsSettingsOpen,
  onToggleSettings,
  isResourcesHidden: propsIsResourcesHidden,
  onToggleResources,
  activeTabName,
  onOpenXboxTutorial,
  onOpenJail,
  jailInmatesCount = 0,
  whaleSpeechBubbles = [],
  onDismissWhaleBubble,
  slackingAlert,
  onCatchSlackingWorker,
  screenOrientation = 'auto',
  onChangeScreenOrientation,
  uiScale = 'auto',
  onChangeUiScale,
  isCompactViewport = false,
}) => {
  const [uiMinimized, setUiMinimized] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? !!document.fullscreenElement : false
  );

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    soundManager.playClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Fullscreen may be restricted by embed policy
    }
  };
  const [activeNavGroup, setActiveNavGroup] = useState<'society' | 'world' | 'voice' | 'cove' | null>(null);
  const toggleNavGroup = (group: 'society' | 'world' | 'voice' | 'cove') => {
    soundManager.playClick();
    setActiveNavGroup((prev) => (prev === group ? null : group));
  };
  const [internalSettingsOpen, setInternalSettingsOpen] = useState(false);
  const isSettingsOpen = propsIsSettingsOpen !== undefined ? propsIsSettingsOpen : internalSettingsOpen;

  const toggleSettings = () => {
    if (onToggleSettings) {
      onToggleSettings();
    } else {
      setInternalSettingsOpen((prev) => !prev);
    }
  };

  const closeSettings = () => {
    if (propsIsSettingsOpen !== undefined && onToggleSettings) {
      if (propsIsSettingsOpen) onToggleSettings();
    } else {
      setInternalSettingsOpen(false);
    }
  };

  const [internalResourcesHidden, setInternalResourcesHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('whale_cove_resources_hidden') === 'true';
    } catch {
      return false;
    }
  });

  const isResourcesHidden = propsIsResourcesHidden !== undefined ? propsIsResourcesHidden : internalResourcesHidden;

  const toggleResources = () => {
    if (onToggleResources) {
      onToggleResources();
    } else {
      setInternalResourcesHidden((prev) => {
        const next = !prev;
        try {
          localStorage.setItem('whale_cove_resources_hidden', String(next));
        } catch {}
        return next;
      });
    }
  };

  // Gamepad State & Live Tracking
  const [gamepadState, setGamepadState] = useState<GamepadLiveState>(gamepadService.getLiveState());
  const [gamepadConfig, setGamepadConfig] = useState<GamepadConfig>(gamepadService.getConfig());
  const [remappingAction, setRemappingAction] = useState<GamepadAction | null>(null);

  useEffect(() => {
    const unsub = gamepadService.subscribe((state) => {
      setGamepadState(state);
    });
    return () => unsub();
  }, []);

  const handleStartRemap = (action: GamepadAction) => {
    soundManager.playClick();
    setRemappingAction(action);
    gamepadService.startListeningForRemap(action, () => {
      setGamepadConfig(gamepadService.getConfig());
      setRemappingAction(null);
      soundManager.playCatchSuccess();
    });
  };

  const handleCancelRemap = () => {
    soundManager.playClick();
    gamepadService.cancelRemap();
    setRemappingAction(null);
  };

  const handleResetGamepadDefaults = () => {
    soundManager.playClick();
    gamepadService.resetToDefaults();
    setGamepadConfig(gamepadService.getConfig());
  };

  const [isMuted, setIsMuted] = useState(soundManager.getMuted());
  const [isMusicPlaying, setIsMusicPlaying] = useState(soundManager.isAmbientMusicPlaying());

  // Organic Whale Audio Controller State
  const [isOrganicEnabled, setIsOrganicEnabled] = useState(organicAudioController.getIsEnabled());
  const [organicFileName, setOrganicFileName] = useState<string | null>(organicAudioController.getLoadedFileName());
  const [aiState, setAiState] = useState<'idle' | 'busy' | 'off'>(organicAudioController.getAiState());
  const [organicLogs, setOrganicLogs] = useState<ControllerLogEntry[]>(organicAudioController.getLogs());
  const [showConsole, setShowConsole] = useState(false);

  useEffect(() => {
    const unsubState = organicAudioController.subscribeState(() => {
      setIsOrganicEnabled(organicAudioController.getIsEnabled());
      setOrganicFileName(organicAudioController.getLoadedFileName());
      setAiState(organicAudioController.getAiState());
    });
    const unsubLogs = organicAudioController.subscribeLogs((logs) => {
      setOrganicLogs(logs);
    });
    return () => {
      unsubState();
      unsubLogs();
    };
  }, []);

  // Mobile virtual joystick state
  const [mobileKeys, setMobileKeys] = useState<{
    forward: boolean;
    back: boolean;
    left: boolean;
    right: boolean;
    up: boolean;
    down: boolean;
  }>({
    forward: false,
    back: false,
    left: false,
    right: false,
    up: false,
    down: false,
  });

  useEffect(() => {
    if (onMobileMoveVectorChange) {
      let x = 0;
      let z = 0;
      let y = 0;
      if (mobileKeys.forward) z -= 1;
      if (mobileKeys.back) z += 1;
      if (mobileKeys.left) x -= 1;
      if (mobileKeys.right) x += 1;
      if (mobileKeys.up) y += 1;
      if (mobileKeys.down) y -= 1;
      onMobileMoveVectorChange({ x, y, z });
    }
  }, [mobileKeys, onMobileMoveVectorChange]);

  const toggleMute = () => {
    const next = !isMuted;
    soundManager.setMuted(next);
    setIsMuted(next);
  };

  const toggleAmbientMusic = () => {
    const playing = soundManager.toggleOceanAmbientMusic();
    setIsMusicPlaying(playing);
  };

  const canCraftStandard = inventory.fishTreats >= 3 && inventory.kelpSnacks >= 3;
  const canCraftSilver = inventory.fishTreats >= 5 && inventory.kelpSnacks >= 5 && inventory.quartz >= 2;
  const canCraftGolden = inventory.fishTreats >= 8 && inventory.kelpSnacks >= 8 && inventory.topaz >= 2;

  const timeIcons: Record<TimeOfDay, string> = {
    morning: '🌅 Morning',
    midday: '☀️ Midday',
    sunset: '🌇 Sunset',
    night: '🌙 Midnight',
  };

  // If UI is minimized, only display restore button
  if (uiMinimized) {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden font-sans select-none z-30">
        <div className="pointer-events-auto absolute top-4 right-4 flex items-center gap-2">
          <button
            onClick={() => {
              soundManager.playClick();
              setUiMinimized(false);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold bg-slate-900/90 border border-sky-400 text-sky-200 shadow-2xl backdrop-blur-md hover:bg-slate-800 transition transform hover:scale-105 active:scale-95"
          >
            <Eye size={16} />
            <span>Restore UI HUD</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden font-sans select-none z-10">
      {/* Top Banner / Shark Raid Alert */}
      {isSharkRaidActive && (
        <div className="pointer-events-auto absolute top-11 sm:top-12 left-1/2 -translate-x-1/2 bg-red-600/90 border-2 border-red-400 text-white px-3 sm:px-5 py-1.5 sm:py-2 rounded-full font-bold text-[10px] sm:text-xs uppercase tracking-wider animate-pulse flex items-center gap-1.5 sm:gap-2 shadow-2xl shadow-red-900 max-w-[94vw] truncate z-30">
          <Flame size={14} className="shrink-0" />
          <span className="truncate">⚠️ SHARK RAID! Defend the Pod!</span>
        </div>
      )}

      {/* Top Single-Tier Categorized Navigation Bar (Responsive & Non-Overlapping) */}
      <div className="pointer-events-auto absolute top-1.5 sm:top-2.5 inset-x-1.5 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 flex flex-col items-center gap-1 z-20">
        <div className="max-w-full overflow-x-auto no-scrollbar flex items-center gap-1 bg-slate-950/88 border border-slate-700/60 px-1.5 sm:px-2 py-0.5 rounded-full shadow-xl backdrop-blur-xl">
          {/* Quick HUD Tab Cycle Prev [LB] */}
          {onCycleTab && (
            <button
              onClick={() => {
                soundManager.playBubble();
                onCycleTab(-1);
              }}
              className="hidden sm:inline-flex items-center h-6.5 px-1.5 rounded-full text-[10px] font-mono font-bold bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition cursor-pointer shrink-0"
              title="Previous Tab [Xbox LB]"
            >
              ◀ LB
            </button>
          )}

          {/* Master Tutorial & Field Guide Button */}
          {onOpenStarterTutorial && (
            <button
              onClick={() => {
                soundManager.playBubble();
                setActiveNavGroup(null);
                onOpenStarterTutorial();
              }}
              className="h-6.5 px-2 rounded-full text-[11px] font-bold bg-gradient-to-r from-amber-500/20 to-yellow-500/10 text-amber-300 border border-amber-400/40 hover:from-amber-500/30 hover:to-yellow-500/20 shadow-xs flex items-center gap-1 transition cursor-pointer"
              title="Starter Tutorial & Guide (Earn +300 Coins)"
            >
              <span>📘</span>
              <span>Tutorial</span>
              <span className="text-[9px] font-mono text-amber-300 bg-amber-950/80 px-1 rounded-full">+300🪙</span>
            </button>
          )}

          {/* Daily Quests Highlight Pill */}
          <button
            onClick={() => {
              soundManager.playBubble();
              setActiveNavGroup(null);
              onOpenQuests?.();
            }}
            className={`h-6.5 px-2 rounded-full text-[11px] font-semibold transition cursor-pointer border flex items-center gap-1 ${
              questsBadge?.hasClaimable
                ? 'bg-amber-500/25 text-amber-200 border-amber-400 shadow-sm animate-pulse font-bold'
                : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
            }`}
            title="Daily Pod Quests & Coin Rewards"
          >
            <span>🎯</span>
            <span>Quests</span>
            {questsBadge && (
              <span
                className={`text-[9px] font-mono px-1 rounded-full ${
                  questsBadge.hasClaimable
                    ? 'bg-amber-400 text-slate-950 font-black'
                    : 'bg-slate-950 text-slate-400'
                }`}
              >
                {questsBadge.completed}/{questsBadge.total}
              </span>
            )}
          </button>

          {/* Tycoon Careers Pill */}
          {onOpenTycoon && (
            <button
              onClick={() => {
                soundManager.playBubble();
                setActiveNavGroup(null);
                onOpenTycoon();
              }}
              className="h-6.5 px-2 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition cursor-pointer flex items-center gap-1 shadow-xs"
              title="Tycoon Job Assignments & Resource Production"
            >
              <span>💼</span>
              <span>Tycoon</span>
            </button>
          )}

          {/* Quick Save & Load Manager Pill */}
          {onOpenSaveManager && (
            <button
              onClick={() => {
                soundManager.playBubble();
                setActiveNavGroup(null);
                onOpenSaveManager();
              }}
              className="h-6.5 px-2 rounded-full text-[11px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 transition cursor-pointer flex items-center gap-1 shadow-xs"
              title="Save Files, Load States & Blank Slate Map"
            >
              <span>💾</span>
              <span>Save/Load</span>
            </button>
          )}

          {/* Seabed Crafting & Shop Pill */}
          {onOpenCraftingShop && (
            <button
              onClick={() => {
                soundManager.playBubble();
                setActiveNavGroup(null);
                onOpenCraftingShop();
              }}
              className="h-6.5 px-2 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition cursor-pointer flex items-center gap-1 shadow-xs"
              title="Open Seabed Crafting, Ocean Shop, Trade & Stat Enhancers"
            >
              <span>🛍️</span>
              <span>Craft & Shop</span>
            </button>
          )}

          <div className="w-px h-3.5 bg-slate-800 mx-0.5" />

          {/* Category Dropdown Toggles */}
          <button
            onClick={() => toggleNavGroup('society')}
            className={`h-6.5 px-2 rounded-full text-[11px] font-semibold transition cursor-pointer border flex items-center gap-1 ${
              activeNavGroup === 'society'
                ? 'bg-sky-500/25 text-sky-200 border-sky-400/60 shadow-xs'
                : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-900/60'
            }`}
            title="Society & Pod Life"
          >
            <span>🏛️ Society</span>
            <span className="text-[8px] opacity-70">{activeNavGroup === 'society' ? '▲' : '▼'}</span>
          </button>

          <button
            onClick={() => toggleNavGroup('world')}
            className={`h-6.5 px-2 rounded-full text-[11px] font-semibold transition cursor-pointer border flex items-center gap-1 ${
              activeNavGroup === 'world'
                ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60 shadow-xs'
                : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-900/60'
            }`}
            title="World & Seabed Builder"
          >
            <span>🎨 World</span>
            <span className="text-[8px] opacity-70">{activeNavGroup === 'world' ? '▲' : '▼'}</span>
          </button>

          <button
            onClick={() => toggleNavGroup('voice')}
            className={`h-6.5 px-2 rounded-full text-[11px] font-semibold transition cursor-pointer border flex items-center gap-1 ${
              activeNavGroup === 'voice'
                ? 'bg-purple-500/25 text-purple-200 border-purple-400/60 shadow-xs'
                : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-900/60'
            }`}
            title="Whistle Mic & Marine Audio"
          >
            <span>🎙️ Voice</span>
            <span className="text-[8px] opacity-70">{activeNavGroup === 'voice' ? '▲' : '▼'}</span>
          </button>

          <button
            onClick={() => toggleNavGroup('cove')}
            className={`h-6.5 px-2 rounded-full text-[11px] font-semibold transition cursor-pointer border flex items-center gap-1 ${
              activeNavGroup === 'cove'
                ? 'bg-amber-500/25 text-amber-200 border-amber-400/60 shadow-xs'
                : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-900/60'
            }`}
            title="Cove Atmosphere & Activities"
          >
            <span>☀️ Cove</span>
            <span className="text-[8px] opacity-70">{activeNavGroup === 'cove' ? '▲' : '▼'}</span>
          </button>

          <div className="w-px h-3.5 bg-slate-800 mx-0.5" />

          {/* Quick Settings */}
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveNavGroup(null);
              toggleSettings();
            }}
            className={`min-w-[28px] h-7 px-1.5 rounded-full flex items-center justify-center transition cursor-pointer shrink-0 ${
              isSettingsOpen ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-900'
            }`}
            title="Game, Controls & Orientation Settings"
          >
            <Settings size={14} />
          </button>

          {/* Hide UI for Zen 3D View */}
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveNavGroup(null);
              setUiMinimized(true);
            }}
            className="min-w-[28px] h-7 px-1.5 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-900 transition cursor-pointer shrink-0"
            title="Hide UI (Zen 3D View)"
          >
            <EyeOff size={14} />
          </button>

          {/* Quick HUD Tab Cycle Next [RB] */}
          {onCycleTab && (
            <button
              onClick={() => {
                soundManager.playBubble();
                onCycleTab(1);
              }}
              className="hidden sm:inline-flex items-center h-6.5 px-1.5 rounded-full text-[10px] font-mono font-bold bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition cursor-pointer shrink-0"
              title="Next Tab [Xbox RB]"
            >
              RB ▶
            </button>
          )}
        </div>

        {/* Floating Category Dropdown Popover (Only opens on click, auto-dismisses on selection) */}
        {activeNavGroup && (
          <div className="flex flex-wrap justify-center items-center gap-1.5 max-w-[95vw] bg-slate-950/95 border border-slate-700/80 px-2.5 py-1.5 rounded-xl shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
            {activeNavGroup === 'society' && (
              <>
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveNavGroup(null);
                    onOpenHousing();
                  }}
                  className="h-6 px-2 rounded-lg text-[11px] font-medium text-cyan-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                >
                  <Home size={12} />
                  <span>Housing & Bills</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveNavGroup(null);
                    onOpenCollege();
                  }}
                  className="h-6 px-2 rounded-lg text-[11px] font-medium text-indigo-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                >
                  <GraduationCap size={12} />
                  <span>College</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveNavGroup(null);
                    onOpenTherapy();
                  }}
                  className="h-6 px-2 rounded-lg text-[11px] font-medium text-pink-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                >
                  <Heart size={12} />
                  <span>Therapy & Drama</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveNavGroup(null);
                    onOpenCatalog();
                  }}
                  className="h-6 px-2 rounded-lg text-[11px] font-medium text-amber-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                >
                  <BookOpen size={12} />
                  <span>50 Species Dex</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveNavGroup(null);
                    onOpenRoster();
                  }}
                  className="h-6 px-2 rounded-lg text-[11px] font-medium text-sky-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                >
                  <Trophy size={12} />
                  <span>Pod Roster ({rosterCount})</span>
                </button>

                {onOpenJail && (
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setActiveNavGroup(null);
                      onOpenJail();
                    }}
                    className="h-6 px-2 rounded-lg text-[11px] font-medium text-amber-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2 border border-amber-500/30"
                  >
                    <span>⚖️</span>
                    <span>Court & Jail {jailInmatesCount > 0 ? `(${jailInmatesCount})` : ''}</span>
                  </button>
                )}
              </>
            )}

            {activeNavGroup === 'world' && (
              <>
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveNavGroup(null);
                    onOpenModelManager();
                  }}
                  className="h-6 px-2 rounded-lg text-[11px] font-medium text-emerald-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                >
                  <span>📦</span>
                  <span>3D Models ({customModelCount}/17)</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveNavGroup(null);
                    onOpenArchitect?.();
                  }}
                  className={`h-6 px-2 rounded-lg text-[11px] font-medium transition cursor-pointer flex items-center gap-1.2 ${
                    isArchitectMode
                      ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                      : 'text-amber-300 hover:bg-slate-900'
                  }`}
                >
                  <span>🏗️</span>
                  <span>{isArchitectMode ? 'Exit Architect' : 'Seabed Snap-Placer'}</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveNavGroup(null);
                    onOpenExpedition?.();
                  }}
                  className="h-6 px-2 rounded-lg text-[11px] font-medium text-amber-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                >
                  <span>⚓</span>
                  <span>Expeditions & Navy</span>
                </button>

                {onOpenCraftingShop && (
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setActiveNavGroup(null);
                      onOpenCraftingShop();
                    }}
                    className="h-6 px-2 rounded-lg text-[11px] font-medium text-amber-200 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                  >
                    <span>🛍️</span>
                    <span>Craft & Ocean Shop</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveNavGroup(null);
                    onCopyCode();
                  }}
                  className="h-6 px-2 rounded-lg text-[11px] font-medium text-indigo-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                >
                  <span>📋</span>
                  <span>VS Code Sync</span>
                </button>

                {onOpenSaveManager && (
                  <>
                    <button
                      onClick={() => {
                        soundManager.playClick();
                        setActiveNavGroup(null);
                        onOpenSaveManager();
                      }}
                      className="h-6 px-2 rounded-lg text-[11px] font-medium text-sky-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                    >
                      <span>💾</span>
                      <span>Save / Load States</span>
                    </button>

                    <button
                      onClick={() => {
                        soundManager.playClick();
                        setActiveNavGroup(null);
                        onOpenSaveManager();
                      }}
                      className="h-6 px-2 rounded-lg text-[11px] font-medium text-rose-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                    >
                      <span>🧹</span>
                      <span>Blank Slate Map</span>
                    </button>
                  </>
                )}
              </>
            )}

            {activeNavGroup === 'voice' && (
              <>
                <button
                  onClick={() => {
                    soundManager.playClick();
                    onToggleMic?.();
                  }}
                  className={`h-6 px-2 rounded-lg text-[11px] font-medium transition cursor-pointer flex items-center gap-1.2 ${
                    isMicListening
                      ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40'
                      : 'text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  {isMicListening ? <Mic size={12} className="text-emerald-300 animate-pulse" /> : <MicOff size={12} />}
                  <span>{isMicListening ? 'Mic: ON' : 'Mic: OFF'}</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveNavGroup(null);
                    onOpenCryStudio?.();
                  }}
                  className="h-6 px-2 rounded-lg text-[11px] font-medium text-cyan-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                >
                  <Mic size={12} />
                  <span>Cry Studio</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveNavGroup(null);
                    onOpenCallResponse?.();
                  }}
                  className="h-6 px-2 rounded-lg text-[11px] font-medium text-purple-200 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                >
                  <span>🐋</span>
                  <span>Call & Response</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    toggleAmbientMusic();
                  }}
                  className={`h-6 px-2 rounded-lg text-[11px] font-medium transition cursor-pointer flex items-center gap-1.2 ${
                    isMusicPlaying
                      ? 'bg-sky-600/30 text-sky-200 border border-sky-400/30'
                      : 'text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  <Music size={12} />
                  <span>{isMusicPlaying ? 'Music 🎵' : 'Mute'}</span>
                </button>
              </>
            )}

            {activeNavGroup === 'cove' && (
              <>
                <button
                  onClick={() => {
                    soundManager.playClick();
                    onCycleTimeOfDay();
                  }}
                  className="h-6 px-2 rounded-lg text-[11px] font-medium text-sky-200 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                >
                  <Sun size={12} />
                  <span>{timeIcons[timeOfDay]}</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    onTriggerRave();
                  }}
                  className={`h-6 px-2 rounded-lg text-[11px] font-medium transition cursor-pointer flex items-center gap-1.2 ${
                    isRaveParty
                      ? 'bg-pink-600 text-white animate-pulse shadow-xs font-bold'
                      : 'text-purple-300 hover:bg-slate-900'
                  }`}
                >
                  <span>🍬</span>
                  <span>{isRaveParty ? `Rave (${raveSecondsLeft || 120}s)` : `Rave Candy (${inventory.raveCandies || 0})`}</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveNavGroup(null);
                    onToggleNintendogsMode?.();
                  }}
                  className={`h-6 px-2 rounded-lg text-[11px] font-medium transition cursor-pointer flex items-center gap-1.2 ${
                    isNintendogsMode
                      ? 'bg-pink-600 text-white shadow-xs'
                      : 'text-pink-300 hover:bg-slate-900'
                  }`}
                >
                  <span>🐾</span>
                  <span>{isNintendogsMode ? 'Oreo at Glass' : 'Screen Call'}</span>
                </button>

                {onOpenAudioStudio && (
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setActiveNavGroup(null);
                      onOpenAudioStudio();
                    }}
                    className="h-6 px-2 rounded-lg text-[11px] font-medium text-purple-300 hover:bg-slate-900 transition cursor-pointer flex items-center gap-1.2"
                    title="Upload Custom MP3 Audio"
                  >
                    <span>🎵</span>
                    <span>MP3 Studio</span>
                  </button>
                )}
              </>
            )}

            {/* Quick close button for dropdown */}
            <button
              onClick={() => setActiveNavGroup(null)}
              className="h-6 w-6 rounded-lg text-[10px] text-slate-400 hover:text-white hover:bg-slate-800 transition flex items-center justify-center cursor-pointer ml-1"
              title="Close menu"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Top Right: Economy & Resources Bar (Slim, Non-Overlapping on Phone & Tablet) */}
      {isResourcesHidden ? (
        <button
          onClick={() => {
            soundManager.playClick();
            toggleResources();
          }}
          className={`pointer-events-auto absolute ${
            isCompactViewport ? 'top-10 right-1.5 h-7 px-2 text-[10px]' : 'top-10 md:top-2.5 right-2 md:right-3.5 h-7.5 px-2.5 text-[11px]'
          } flex items-center gap-1.5 bg-slate-950/88 hover:bg-slate-900 border border-amber-500/40 rounded-full shadow-lg backdrop-blur-md font-semibold text-amber-300 transition active:scale-95 group cursor-pointer z-20`}
          title="Expand Resource Tab (or press View/Back on Xbox controller)"
        >
          <span className="flex items-center gap-1 font-bold">💰 {inventory.playerCoins}</span>
          <span className="text-slate-600">|</span>
          <span className="text-emerald-400 font-mono text-[10px]">🍖 {inventory.whaleMeat + inventory.sharkMeat}</span>
          <span className="text-slate-600">|</span>
          <span className="text-sky-300 flex items-center gap-1 text-[10px] group-hover:text-sky-200">
            <Eye size={11} className="text-sky-400" />
            <span>Dock ▼</span>
          </span>
        </button>
      ) : (
        <div className="pointer-events-auto absolute top-10 sm:top-10.5 right-1.5 sm:right-3.5 bg-slate-950/95 border border-slate-700/80 rounded-2xl p-2 sm:p-2.5 shadow-2xl backdrop-blur-xl w-64 sm:w-72 max-w-[92vw] max-h-[68dvh] overflow-y-auto flex flex-col gap-1.5 sm:gap-2 z-30 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
            <span className="text-xs font-bold text-amber-300 flex items-center gap-1">💰 {inventory.playerCoins} Coins</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-800/30">
                🍖 {inventory.whaleMeat + inventory.sharkMeat}
              </span>
              <button
                onClick={() => {
                  soundManager.playClick();
                  onSummonWild();
                }}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-xs transition cursor-pointer"
              >
                Summon ⚔️
              </button>
              <button
                onClick={() => {
                  soundManager.playClick();
                  toggleResources();
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                title="Hide Resource Tab"
              >
                <EyeOff size={13} />
              </button>
            </div>
          </div>

          {/* Core Building Resources */}
          <div className="grid grid-cols-4 gap-1 text-center text-[10px] font-mono">
            <div className="bg-slate-900/80 py-1 px-1 rounded-md border border-slate-800 text-slate-300">
              🪵 {inventory.driftwood}
            </div>
            <div className="bg-slate-900/80 py-1 px-1 rounded-md border border-slate-800 text-rose-300">
              🪸 {inventory.coral}
            </div>
            <div className="bg-slate-900/80 py-1 px-1 rounded-md border border-slate-800 text-amber-200">
              🪨 {inventory.stone}
            </div>
            <div className="bg-slate-900/80 py-1 px-1 rounded-md border border-slate-800 text-cyan-200">
              🔩 {inventory.iron}
            </div>
          </div>

          {/* Abyssal Gem Nodes */}
          <div className="grid grid-cols-5 gap-1 text-center font-mono text-[9px]">
            <div className="bg-amber-950/40 py-0.5 rounded border border-amber-800/30 text-amber-300">
              Topaz:{inventory.topaz}
            </div>
            <div className="bg-cyan-950/40 py-0.5 rounded border border-cyan-800/30 text-cyan-300">
              Qtz:{inventory.quartz}
            </div>
            <div className="bg-rose-950/40 py-0.5 rounded border border-rose-800/30 text-rose-300">
              Ruby:{inventory.ruby}
            </div>
            <div className="bg-blue-950/40 py-0.5 rounded border border-blue-800/30 text-blue-300">
              Saph:{inventory.sapphire}
            </div>
            <div className="bg-purple-950/40 py-0.5 rounded border border-purple-800/30 text-purple-300">
              Amth:{inventory.amethyst}
            </div>
          </div>

          {/* Stat-Raising Battle & Pod Items */}
          <div className="bg-slate-900/90 rounded-xl p-1.5 border border-sky-500/30">
            <div className="text-[9px] uppercase tracking-wider text-sky-300 font-bold mb-1 flex items-center justify-between">
              <span>⚔️ Stat Enhancers</span>
              <span className="text-[8px] text-slate-400 font-normal">Level up stats</span>
            </div>
            <div className="grid grid-cols-3 gap-1 text-center font-mono text-[9px]">
              <div className="bg-emerald-950/40 py-1 px-1 rounded border border-emerald-800/40 text-emerald-300">
                🌿 {inventory.powerKelp || 0} Pow
              </div>
              <div className="bg-slate-800/70 py-1 px-1 rounded border border-slate-700 text-slate-200">
                🛡️ {inventory.ironShell || 0} Def
              </div>
              <div className="bg-cyan-950/40 py-1 px-1 rounded border border-cyan-800/40 text-cyan-300">
                ⚡ {inventory.swiftFin || 0} Spd
              </div>
            </div>
          </div>

          {/* Marine Flora & Ocean Catch */}
          <div className="grid grid-cols-4 gap-1 text-center font-mono text-[9px]">
            <div className="bg-slate-900/80 py-0.5 rounded border border-slate-800 text-cyan-300" title="Fresh Fish">
              🐟 {inventory.fish || 0}
            </div>
            <div className="bg-slate-900/80 py-0.5 rounded border border-slate-800 text-sky-200" title="Minnow">
              🐟 {inventory.minnow || 0}
            </div>
            <div className="bg-slate-900/80 py-0.5 rounded border border-slate-800 text-slate-300" title="Silverfish">
              🪱 {inventory.silverfish || 0}
            </div>
            <div className="bg-slate-900/80 py-0.5 rounded border border-slate-800 text-rose-300" title="Shrimp">
              🦐 {inventory.shrimp || 0}
            </div>
          </div>

          {/* Special Foraged Flora & Gifts */}
          <div className="grid grid-cols-4 gap-1 text-center font-mono text-[9px]">
            <div className="bg-emerald-950/30 py-0.5 rounded border border-emerald-900/40 text-emerald-300" title="Glow Kelp">
              💡 {inventory.glowKelp || 0}
            </div>
            <div className="bg-pink-950/30 py-0.5 rounded border border-pink-900/40 text-pink-300" title="Ocean Bloom">
              🌸 {inventory.bloom || 0}
            </div>
            <div className="bg-amber-950/30 py-0.5 rounded border border-amber-900/40 text-amber-200" title="Ocean Coral Cake">
              🎂 {inventory.cake || 0}
            </div>
            <div className="bg-purple-950/30 py-0.5 rounded border border-purple-900/40 text-purple-200" title="Mystery Gift">
              🎁 {inventory.gift || 0}
            </div>
          </div>

          {/* Meats & Butchery */}
          <div className="grid grid-cols-2 gap-1 text-center font-mono text-[9px]">
            <div className="bg-rose-950/40 py-0.5 rounded border border-rose-900/40 text-rose-300">
              🥩 Whale Meat: {inventory.whaleMeat || 0}
            </div>
            <div className="bg-slate-900/90 py-0.5 rounded border border-cyan-800/40 text-cyan-300">
              🦈 Shark Meat: {inventory.sharkMeat || 0}
            </div>
          </div>

          {/* Quick Craft / Shop CTA Button */}
          {onOpenCraftingShop && (
            <button
              onClick={() => {
                soundManager.playBubble();
                onOpenCraftingShop();
              }}
              className="w-full py-1.5 px-2 rounded-xl text-[10px] font-bold bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>🛍️ Open Seabed Crafting & Ocean Shop →</span>
            </button>
          )}

          {/* Flute Counter & Quick Crafting */}
          <div className="flex items-center justify-between text-[10px] bg-slate-900/80 px-2 py-0.8 rounded-md border border-slate-800 font-mono">
            <span className="text-slate-400">🎵 Flutes:</span>
            <span className="text-cyan-300 font-bold">
              Std:{inventory.standardFlutes} | Silv:{inventory.silverFlutes} | Gold:{inventory.goldenFlutes}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 pt-0.5">
            <button
              onClick={() => onCraftFlute('standard')}
              disabled={!canCraftStandard}
              className={`py-1 rounded text-[10px] font-semibold text-center transition ${
                canCraftStandard ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer' : 'bg-slate-800 text-slate-500'
              }`}
            >
              +Std Flute
            </button>
            <button
              onClick={() => onCraftFlute('silver')}
              disabled={!canCraftSilver}
              className={`py-1 rounded text-[10px] font-semibold text-center transition ${
                canCraftSilver ? 'bg-slate-600 hover:bg-slate-500 text-white cursor-pointer' : 'bg-slate-800 text-slate-500'
              }`}
            >
              +Silv Flute
            </button>
            <button
              onClick={() => onCraftFlute('golden')}
              disabled={!canCraftGolden}
              className={`py-1 rounded text-[10px] font-semibold text-center transition ${
                canCraftGolden ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer' : 'bg-slate-800 text-slate-500'
              }`}
            >
              +Gold Flute
            </button>
          </div>
        </div>
      )}

      {/* Mobile Multi-Touch Virtual Controls Overlay (Bigger Touch Targets for Thumb Play) */}
      {controlScheme === 'minecraft' && (
        <div className="pointer-events-auto absolute bottom-3 left-2.5 sm:bottom-4 sm:left-4 flex items-end gap-2 sm:gap-2.5 select-none touch-none z-20">
          {/* Virtual D-Pad / Squircle Joystick */}
          <div className="bg-slate-950/75 border border-sky-400/30 p-1.5 rounded-2xl backdrop-blur-md shadow-xl grid grid-cols-3 gap-1 w-32 h-32 sm:w-36 sm:h-36">
            <div />
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                setMobileKeys((k) => ({ ...k, forward: true }));
              }}
              onPointerUp={() => setMobileKeys((k) => ({ ...k, forward: false }))}
              onPointerCancel={() => setMobileKeys((k) => ({ ...k, forward: false }))}
              onPointerLeave={() => setMobileKeys((k) => ({ ...k, forward: false }))}
              className="bg-slate-900/95 active:bg-sky-500 border border-slate-700/70 text-white rounded-xl flex items-center justify-center font-bold shadow transition cursor-pointer touch-none"
              aria-label="Swim Forward"
            >
              <ArrowUp size={18} />
            </button>
            <div />

            <button
              onPointerDown={(e) => {
                e.preventDefault();
                setMobileKeys((k) => ({ ...k, left: true }));
              }}
              onPointerUp={() => setMobileKeys((k) => ({ ...k, left: false }))}
              onPointerCancel={() => setMobileKeys((k) => ({ ...k, left: false }))}
              onPointerLeave={() => setMobileKeys((k) => ({ ...k, left: false }))}
              className="bg-slate-900/95 active:bg-sky-500 border border-slate-700/70 text-white rounded-xl flex items-center justify-center font-bold shadow transition cursor-pointer touch-none"
              aria-label="Swim Left"
            >
              <ArrowLeft size={18} />
            </button>

            <div className="rounded-lg bg-sky-950/50 border border-sky-500/20 text-[9px] font-mono text-sky-300 font-bold flex items-center justify-center">
              SWIM
            </div>

            <button
              onPointerDown={(e) => {
                e.preventDefault();
                setMobileKeys((k) => ({ ...k, right: true }));
              }}
              onPointerUp={() => setMobileKeys((k) => ({ ...k, right: false }))}
              onPointerCancel={() => setMobileKeys((k) => ({ ...k, right: false }))}
              onPointerLeave={() => setMobileKeys((k) => ({ ...k, right: false }))}
              className="bg-slate-900/95 active:bg-sky-500 border border-slate-700/70 text-white rounded-xl flex items-center justify-center font-bold shadow transition cursor-pointer touch-none"
              aria-label="Swim Right"
            >
              <ArrowRight size={18} />
            </button>

            <div />
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                setMobileKeys((k) => ({ ...k, back: true }));
              }}
              onPointerUp={() => setMobileKeys((k) => ({ ...k, back: false }))}
              onPointerCancel={() => setMobileKeys((k) => ({ ...k, back: false }))}
              onPointerLeave={() => setMobileKeys((k) => ({ ...k, back: false }))}
              className="bg-slate-900/95 active:bg-sky-500 border border-slate-700/70 text-white rounded-xl flex items-center justify-center font-bold shadow transition cursor-pointer touch-none"
              aria-label="Swim Backward"
            >
              <ArrowDown size={18} />
            </button>
            <div />
          </div>

          {/* Up & Down Float Pillar */}
          <div className="w-12 sm:w-14 h-32 sm:h-36 bg-slate-950/75 border border-sky-400/30 rounded-2xl p-1 flex flex-col justify-between gap-1.5 backdrop-blur-md shadow-xl">
            <button
              onPointerDown={(e) => {
                e.preventDefault();
                setMobileKeys((k) => ({ ...k, up: true }));
              }}
              onPointerUp={() => setMobileKeys((k) => ({ ...k, up: false }))}
              onPointerCancel={() => setMobileKeys((k) => ({ ...k, up: false }))}
              onPointerLeave={() => setMobileKeys((k) => ({ ...k, up: false }))}
              className="flex-1 w-full bg-sky-600/85 active:bg-sky-400 border border-sky-400 text-white rounded-xl flex flex-col items-center justify-center font-black text-[10px] shadow transition cursor-pointer touch-none"
              aria-label="Float Up"
            >
              <ArrowUp size={16} />
              <span>UP</span>
            </button>

            <button
              onPointerDown={(e) => {
                e.preventDefault();
                setMobileKeys((k) => ({ ...k, down: true }));
              }}
              onPointerUp={() => setMobileKeys((k) => ({ ...k, down: false }))}
              onPointerCancel={() => setMobileKeys((k) => ({ ...k, down: false }))}
              onPointerLeave={() => setMobileKeys((k) => ({ ...k, down: false }))}
              className="flex-1 w-full bg-indigo-600/85 active:bg-indigo-400 border border-indigo-400 text-white rounded-xl flex flex-col items-center justify-center font-black text-[10px] shadow transition cursor-pointer touch-none"
              aria-label="Dive Down"
            >
              <ArrowDown size={16} />
              <span>DN</span>
            </button>
          </div>
        </div>
      )}


      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="pointer-events-auto absolute top-18 sm:top-20 left-1/2 -translate-x-1/2 bg-sky-950/95 border border-sky-400 text-sky-200 text-[11px] sm:text-xs font-semibold py-1.5 sm:py-2 px-3 sm:px-4 rounded-full shadow-2xl flex items-center gap-1.5 sm:gap-2 animate-bounce max-w-[92vw] truncate z-40">
          <Sparkles size={13} className="text-sky-300 shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      {/* Oreo Speech Bubble */}
      {oreoBubble && oreoBubble.visible && (
        <div
          key={oreoBubble.text}
          className="pointer-events-auto absolute -translate-x-1/2 -translate-y-full bg-slate-900/95 border-2 border-sky-400 text-white rounded-2xl p-2.5 sm:p-3.5 shadow-2xl shadow-sky-950/80 w-52 sm:w-56 text-center flex flex-col gap-2 animate-pop-bubble z-30 after:content-[''] after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-8 after:border-transparent after:border-t-sky-400"
          style={{
            left: `${Math.max(110, Math.min(window.innerWidth - 110, oreoBubble.x))}px`,
            top: `${Math.max(120, Math.min(window.innerHeight - 80, oreoBubble.y - 20))}px`,
          }}
        >
          <div className="flex justify-between items-start gap-1">
            <span className="text-[11px] sm:text-xs font-bold text-sky-300">{oreoBubble.text}</span>
            <button onClick={onCloseBubble} className="text-slate-400 hover:text-white text-sm px-1.5 py-0.5 rounded-md hover:bg-slate-800 cursor-pointer">
              ✕
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => {
                soundManager.playWhaleChirp();
                onOpenChat();
              }}
              className="w-full min-h-[38px] bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs py-2 px-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <span>💬 Chat with Oreo!</span>
            </button>

            <button
              onClick={() => {
                soundManager.playFeed();
                onFeedFish();
              }}
              disabled={inventory.fishTreats <= 0}
              className="w-full min-h-[36px] bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-xs py-2 px-2.5 rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>Feed Fish 🐟</span>
              <span className="text-[10px] opacity-80">({inventory.fishTreats})</span>
            </button>

            <button
              onClick={() => {
                soundManager.playFeed();
                onFeedKelp();
              }}
              disabled={inventory.kelpSnacks <= 0}
              className="w-full min-h-[36px] bg-emerald-700 hover:bg-emerald-600 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-xs py-2 px-2.5 rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>Feed Kelp 🌿</span>
              <span className="text-[10px] opacity-80">({inventory.kelpSnacks})</span>
            </button>
          </div>
        </div>
      )}

      {/* Lavish Whale Slacking Off Alert Banner */}
      {slackingAlert && (
        <div className="pointer-events-auto absolute top-18 sm:top-14 left-1/2 -translate-x-1/2 z-40 bg-gradient-to-r from-amber-950/95 via-purple-950/95 to-amber-950/95 border-2 border-amber-400 text-white rounded-2xl px-3 sm:px-4 py-2 shadow-2xl shadow-amber-950/90 flex items-center gap-2 sm:gap-3 animate-bounce max-w-[94vw]">
          <span className="text-xl sm:text-2xl animate-spin shrink-0">💃</span>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] sm:text-xs font-black text-amber-300 uppercase tracking-wide">
                ⚠️ Slacking Off!
              </span>
              <span className="text-[9px] bg-amber-500/20 text-amber-200 px-1.5 py-0.5 rounded-full border border-amber-400/40">
                Lavish
              </span>
            </div>
            <p className="text-[10px] sm:text-xs text-amber-100 font-medium max-w-xs sm:max-w-sm leading-snug">
              <strong className="text-white">{slackingAlert.whaleName}</strong> is dancing & slacking off! Chase & tap them!
            </p>
          </div>
          {onCatchSlackingWorker && (
            <button
              onClick={() => {
                soundManager.playFanfare();
                onCatchSlackingWorker(slackingAlert.whaleId);
              }}
              className="ml-1 px-3 py-2 min-h-[38px] bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs rounded-xl shadow-md transition cursor-pointer shrink-0 flex items-center gap-1"
            >
              <span>🏃‍♂️ Catch!</span>
            </button>
          )}
        </div>
      )}

      {/* Rave Candy Party Sandstorm Frenzy Banner */}
      {isRaveParty && (
        <div className="pointer-events-auto absolute top-18 sm:top-14 left-1/2 -translate-x-1/2 z-40 bg-gradient-to-r from-pink-900/95 via-purple-900/95 to-amber-900/95 border-2 border-pink-400 text-white rounded-2xl px-3 sm:px-5 py-2 shadow-2xl shadow-pink-950/90 flex items-center gap-2 sm:gap-3.5 max-w-[94vw] ring-2 ring-pink-400/50">
          <span className="text-2xl sm:text-3xl animate-spin shrink-0">🍬</span>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] sm:text-xs font-black text-pink-300 uppercase tracking-wider flex items-center gap-1">
                <span>🌈</span>
                <span>RAVE CANDY FRENZY!</span>
              </span>
              {typeof raveSecondsLeft === 'number' && (
                <span className="text-[10px] bg-amber-500/30 text-amber-200 px-2 py-0.5 rounded-full border border-amber-400/50 font-mono font-bold">
                  ⏱️ {Math.floor(raveSecondsLeft / 60)}:{(raveSecondsLeft % 60).toString().padStart(2, '0')}
                </span>
              )}
            </div>
            <p className="text-[10px] sm:text-xs text-pink-100 font-medium leading-snug">
              Disco strobes active!
              {typeof raveFrenzyCoinsEarned === 'number' && raveFrenzyCoinsEarned > 0 && (
                <span className="text-amber-300 font-bold ml-1.5 font-mono">
                  🪙 +{raveFrenzyCoinsEarned} Coins!
                </span>
              )}
            </p>
          </div>
          {onOpenAudioStudio && (
            <button
              onClick={() => onOpenAudioStudio('rave_music')}
              className="px-2.5 py-1.5 rounded-xl bg-amber-500/25 hover:bg-amber-500/40 border border-amber-300/60 text-amber-100 text-[10px] sm:text-xs font-bold transition shrink-0 cursor-pointer"
              title="Set or replace your custom Rave Candy MP3 song"
            >
              🎵 Rave MP3
            </button>
          )}
        </div>
      )}

      {/* Dynamic 3D Socio-Economic Whale Speech Bubbles */}
      {whaleSpeechBubbles && whaleSpeechBubbles.map((bubble) => {
        const clampedX = Math.max(115, Math.min(window.innerWidth - 115, bubble.screenPos.x));
        const clampedY = Math.max(120, Math.min(window.innerHeight - 90, bubble.screenPos.y - 35));

        const isSlang = bubble.dialect === 'slang';
        const isUppity = bubble.dialect === 'uppity';

        const bubbleBorder = isSlang
          ? 'border-amber-400 text-amber-100 shadow-amber-950/80 after:border-t-amber-400'
          : isUppity
          ? 'border-purple-400 text-amber-50 shadow-purple-950/80 after:border-t-purple-400'
          : 'border-cyan-400 text-cyan-100 shadow-cyan-950/80 after:border-t-cyan-400';

        const bubbleBg = isUppity ? 'bg-purple-950/95' : 'bg-slate-950/95';

        const tagText = isSlang
          ? '🔥 Street Slang / AAVE'
          : isUppity
          ? '👑 High Society / Ph.D'
          : '🌊 Ocean Citizen';

        const tagColor = isSlang
          ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
          : isUppity
          ? 'bg-purple-500/30 text-purple-200 border-purple-400/40'
          : 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40';

        return (
          <div
            key={bubble.id}
            className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-full ${bubbleBg} border-2 ${bubbleBorder} rounded-2xl p-2.5 sm:p-3 shadow-2xl w-52 sm:w-64 text-left flex flex-col gap-1 animate-pop-bubble z-30 after:content-[''] after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-8 after:border-transparent`}
            style={{
              left: `${clampedX}px`,
              top: `${clampedY}px`,
            }}
          >
            <div className="flex justify-between items-center gap-1">
              <div className="flex items-center gap-1.5 truncate">
                <span className="text-[11px] sm:text-xs font-bold text-white truncate">
                  🐋 {bubble.whaleName}
                </span>
                {bubble.targetName && (
                  <span className="text-[9px] sm:text-[10px] text-slate-400 truncate">
                    💬 to {bubble.targetName}
                  </span>
                )}
              </div>
              <button
                onClick={() => onDismissWhaleBubble?.(bubble.id)}
                className="text-slate-400 hover:text-white text-xs px-1.5 py-0.5 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <span className={`self-start text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${tagColor}`}>
              {tagText}
            </span>

            <p className="text-[10px] sm:text-[11px] leading-relaxed italic">
              "{bubble.text}"
            </p>
          </div>
        );
      })}

      {/* Bottom Hint Banner (Desktop Only - hidden on mobile/tablet so D-Pad stays roomy) */}
      {!gamepadState.connected && (
        <div className="pointer-events-none hidden md:flex absolute bottom-2.5 left-1/2 -translate-x-1/2 bg-slate-950/75 border border-slate-800/80 text-slate-400 text-[10px] px-3 py-0.5 rounded-full shadow-lg backdrop-blur-xs items-center gap-1.5 max-w-[80vw] truncate z-10">
          <span>💡</span>
          <span className="truncate">
            <strong className="text-sky-300">{controlScheme === 'minecraft' ? 'WASD Swim:' : 'Orbit Camera:'}</strong>{' '}
            {controlScheme === 'minecraft'
              ? 'WASD to swim, Space float up, Shift dive down, click animals to pet/feed!'
              : 'Click & drag to orbit cove, scroll to zoom, click animals to interact.'}
          </span>
        </div>
      )}

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-slate-900/95 border-2 border-sky-400 rounded-3xl p-4 sm:p-6 text-white shadow-2xl shadow-sky-950/80 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3 mb-3.5">
              <div className="flex items-center gap-2">
                <Settings className="text-sky-400" size={20} />
                <h3 className="font-bold text-base sm:text-lg text-sky-200">Game & Control Settings</h3>
              </div>
              <button
                onClick={closeSettings}
                className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center text-sm cursor-pointer transition"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5">
              {/* Custom Screen Orientation & Mobile Layout Card */}
              <div className="bg-slate-950/80 border border-sky-500/40 rounded-2xl p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Smartphone size={16} className="text-sky-400" />
                    <div>
                      <span className="text-xs font-bold text-sky-200 block">
                        Screen Orientation & Mobile Layout
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Lock landscape/portrait framing & adjust UI size
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={handleToggleFullscreen}
                    className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-sky-200 flex items-center gap-1 cursor-pointer shrink-0 min-h-[34px]"
                    title="Fullscreen helps Android/tablet browsers lock screen orientation"
                  >
                    {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                    <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
                  </button>
                </div>

                {/* Orientation Modes */}
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
                    Custom Screen Orientation
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 text-xs">
                    {([
                      { id: 'auto', label: 'Auto Fit', icon: '🔄' },
                      { id: 'landscape', label: 'Landscape', icon: '📺' },
                      { id: 'portrait', label: 'Portrait', icon: '📱' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => {
                          soundManager.playClick();
                          onChangeScreenOrientation?.(opt.id);
                        }}
                        className={`min-h-[42px] py-2 px-2 rounded-xl border text-center transition font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          screenOrientation === opt.id
                            ? 'bg-sky-600 border-sky-300 text-white shadow'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <span>{opt.icon}</span>
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* UI Size Mode */}
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
                    HUD & UI Sizing
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 text-xs">
                    {([
                      { id: 'auto', label: 'Auto Fit' },
                      { id: 'compact', label: 'Compact Phone' },
                      { id: 'standard', label: 'Standard' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => {
                          soundManager.playClick();
                          onChangeUiScale?.(opt.id);
                        }}
                        className={`min-h-[38px] py-1.5 px-2 rounded-xl border text-center transition font-bold cursor-pointer ${
                          uiScale === opt.id
                            ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Swim Speed Slider */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3.5 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <span>⚡</span> 3D Swimming & Cruise Speed
                  </span>
                  <span className="font-mono text-cyan-300 font-bold bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/40">
                    {swimSpeed.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="2.5"
                  step="0.1"
                  value={swimSpeed}
                  onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>0.2x (Tranquil)</span>
                  <span>1.0x (Standard)</span>
                  <span>2.5x (Speedboat)</span>
                </div>
              </div>

              {/* Camera View Mode */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3.5 space-y-2">
                <label className="block text-xs font-semibold text-slate-200">
                  📷 Camera View Mode:
                </label>
                <div className="grid grid-cols-3 gap-1.5 text-xs">
                  <button
                    onClick={() => onCameraModeChange('free')}
                    className={`py-2 px-1 rounded-xl border text-center transition font-semibold ${
                      cameraMode === 'free'
                        ? 'bg-sky-600/40 border-sky-400 text-white shadow'
                        : 'bg-slate-850 border-slate-800 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    Free Swim
                  </button>
                  <button
                    onClick={() => onCameraModeChange('follow')}
                    className={`py-2 px-1 rounded-xl border text-center transition font-semibold ${
                      cameraMode === 'follow'
                        ? 'bg-sky-600/40 border-sky-400 text-white shadow'
                        : 'bg-slate-850 border-slate-800 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    Follow Companion
                  </button>
                  <button
                    onClick={() => onCameraModeChange('panoramic')}
                    className={`py-2 px-1 rounded-xl border text-center transition font-semibold ${
                      cameraMode === 'panoramic'
                        ? 'bg-sky-600/40 border-sky-400 text-white shadow'
                        : 'bg-slate-850 border-slate-800 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    Panoramic
                  </button>
                </div>
              </div>

              {/* Control Scheme Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Control Scheme Mode:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onToggleControlScheme('minecraft')}
                    className={`p-3 rounded-xl border text-left transition ${
                      controlScheme === 'minecraft'
                        ? 'bg-sky-600/40 border-sky-400 text-white font-bold'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <span>🕹️</span>
                      <span className="text-sm">Minecraft Swim</span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-normal">
                      WASD + Space/Shift on PC. Multi-touch D-pad + Touch Look on Mobile.
                    </p>
                  </button>

                  <button
                    onClick={() => onToggleControlScheme('orbit')}
                    className={`p-3 rounded-xl border text-left transition ${
                      controlScheme === 'orbit'
                        ? 'bg-sky-600/40 border-sky-400 text-white font-bold'
                        : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <span>🔄</span>
                      <span className="text-sm">Orbit Camera</span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-normal">
                      Drag to orbit around cove, automatic natural whale swimming.
                    </p>
                  </button>
                </div>
              </div>

              {/* Xbox One Controller Settings & Custom Mapping */}
              <div className="border-t border-slate-800 pt-3.5 space-y-3">
                <div className="bg-slate-950/90 border border-emerald-500/40 rounded-2xl p-3.5 space-y-3 shadow-xl">
                  {/* Header & Mode Switch */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-sm">
                        <Gamepad2 size={16} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-emerald-300">Xbox One & Gamepad Mode</span>
                          <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.5 rounded-md font-mono">
                            Chromebook Ready
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          Plug Xbox One controller into Chromebook USB or Bluetooth.
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        soundManager.playClick();
                        const next = !gamepadConfig.controllerMode;
                        gamepadService.setControllerMode(next);
                        setGamepadConfig(gamepadService.getConfig());
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shadow-md ${
                        gamepadConfig.controllerMode
                          ? 'bg-emerald-600 text-white shadow-emerald-950'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {gamepadConfig.controllerMode ? 'CONTROLLER ON' : 'OFF'}
                    </button>
                  </div>

                  {/* Connection Status Banner */}
                  <div className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-xl p-2.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          gamepadState.connected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
                        }`}
                      />
                      <div>
                        <span className="text-xs font-semibold text-slate-200">
                          {gamepadState.connected
                            ? `${gamepadState.isXbox ? 'Xbox One Controller' : 'Gamepad'} Connected`
                            : 'No Gamepad Detected'}
                        </span>
                        <p className="text-[10px] text-slate-400 truncate max-w-[240px]">
                          {gamepadState.connected
                            ? gamepadState.gamepadId
                            : 'Plug in via USB or pair via Bluetooth to your Chromebook'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {onOpenXboxTutorial && (
                        <button
                          onClick={() => {
                            soundManager.playClick();
                            onOpenXboxTutorial();
                          }}
                          className="text-[10px] font-bold text-emerald-300 hover:text-emerald-200 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/50 px-2.5 py-1 rounded-lg transition flex items-center gap-1 shadow-sm"
                          title="Open step-by-step beginner tutorial for Xbox One controller"
                        >
                          <span>🎮 Tutorial</span>
                        </button>
                      )}
                      <button
                        onClick={handleResetGamepadDefaults}
                        className="text-[10px] font-semibold text-slate-400 hover:text-sky-300 bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded-lg border border-slate-700 transition"
                        title="Reset all bindings to standard Xbox One defaults"
                      >
                        Reset Defaults
                      </button>
                    </div>
                  </div>

                  {/* Live Controller Buttons Monitor */}
                  {gamepadState.connected && (
                    <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                        <span>LIVE XBOX INPUT TESTER</span>
                        <span className="text-emerald-400">Press buttons to test</span>
                      </div>
                      <div className="flex flex-wrap gap-1 font-mono text-[9px]">
                        {[
                          { id: 7, label: 'RT (Whistle)' },
                          { id: 6, label: 'LT (Dive)' },
                          { id: 4, label: 'LB (Tab)' },
                          { id: 5, label: 'RB (Tab)' },
                          { id: 0, label: 'A (Up/Pet)' },
                          { id: 1, label: 'B (Back)' },
                          { id: 2, label: 'X (Screen)' },
                          { id: 3, label: 'Y (Cry)' },
                          { id: 8, label: 'View (Res)' },
                          { id: 9, label: 'Menu' },
                          { id: 10, label: 'L3 (Sprint)' },
                          { id: 11, label: 'R3 (Reset)' },
                          { id: 12, label: '▲' },
                          { id: 13, label: '▼' },
                          { id: 14, label: '◄' },
                          { id: 15, label: '►' },
                        ].map((btn) => {
                          const isPressed = gamepadState.buttonsDown[btn.id] || false;
                          return (
                            <span
                              key={btn.id}
                              className={`px-1.5 py-0.5 rounded border transition-all ${
                                isPressed
                                  ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-300 scale-105 shadow-sm shadow-emerald-400'
                                  : 'bg-slate-950/80 text-slate-400 border-slate-800'
                              }`}
                            >
                              {btn.label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Tuning Sliders (Sensitivity, Deadzone, Invert Y) */}
                  <div className="grid grid-cols-2 gap-2 bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 text-xs">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-300">Look Sensitivity</span>
                        <span className="font-mono text-emerald-400 font-bold">
                          {gamepadConfig.lookSensitivity.toFixed(1)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.2"
                        max="3.0"
                        step="0.1"
                        value={gamepadConfig.lookSensitivity}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          gamepadService.setLookSensitivity(val);
                          setGamepadConfig(gamepadService.getConfig());
                        }}
                        className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-300">Stick Deadzone</span>
                        <span className="font-mono text-emerald-400 font-bold">
                          {Math.round(gamepadConfig.deadzone * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.05"
                        max="0.30"
                        step="0.01"
                        value={gamepadConfig.deadzone}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          gamepadService.setDeadzone(val);
                          setGamepadConfig(gamepadService.getConfig());
                        }}
                        className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                      />
                    </div>

                    <div className="col-span-2 flex items-center justify-between pt-1 border-t border-slate-800/80">
                      <div>
                        <span className="text-[11px] font-semibold text-slate-300">Invert Vertical Look (Pitch)</span>
                        <p className="text-[9px] text-slate-500">Flight-simulator style Y-axis inversion</p>
                      </div>
                      <button
                        onClick={() => {
                          soundManager.playClick();
                          const next = !gamepadConfig.invertY;
                          gamepadService.setInvertY(next);
                          setGamepadConfig(gamepadService.getConfig());
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition ${
                          gamepadConfig.invertY ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {gamepadConfig.invertY ? 'INVERTED' : 'STANDARD'}
                      </button>
                    </div>
                  </div>

                  {/* Custom Action Mapping List */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-300 font-bold">
                      <span>🎮 Custom Xbox Button Mapping</span>
                      {remappingAction && (
                        <span className="text-amber-400 animate-pulse text-[10px] font-mono">
                          Listening for button press...
                        </span>
                      )}
                    </div>

                    <div className="bg-slate-900/90 border border-slate-800 rounded-xl divide-y divide-slate-800/60 max-h-56 overflow-y-auto">
                      {(Object.keys(ACTION_DESCRIPTIONS) as GamepadAction[]).map((actionKey) => {
                        const meta = ACTION_DESCRIPTIONS[actionKey];
                        const btnIndex = gamepadConfig.mapping[actionKey];
                        const btnName = XBOX_BUTTON_NAMES[btnIndex] || `Button ${btnIndex}`;
                        const isRemappingThis = remappingAction === actionKey;

                        return (
                          <div
                            key={actionKey}
                            className={`flex items-center justify-between p-2 text-xs transition ${
                              isRemappingThis ? 'bg-amber-950/40 border-l-2 border-amber-400' : ''
                            }`}
                          >
                            <div className="pr-2">
                              <span className="font-semibold text-slate-200 text-[11px]">{meta.label}</span>
                              <p className="text-[9px] text-slate-400">{meta.desc}</p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-mono border ${
                                  actionKey === 'callWhale'
                                    ? 'bg-emerald-950 border-emerald-500/60 text-emerald-300 font-bold'
                                    : 'bg-slate-950 border-slate-700 text-sky-300'
                                }`}
                              >
                                {btnName}
                              </span>

                              {isRemappingThis ? (
                                <button
                                  onClick={handleCancelRemap}
                                  className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500 text-slate-950 animate-pulse"
                                >
                                  Cancel
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleStartRemap(actionKey)}
                                  className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
                                  title="Press any button on Xbox controller to map"
                                >
                                  Remap
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Audio Settings */}
              <div className="border-t border-slate-800 pt-3 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Music size={16} className="text-sky-400" />
                    <div>
                      <span className="text-xs font-semibold text-slate-200">Ambient Ocean Music</span>
                      <p className="text-[10px] text-slate-400">Atmospheric oceanic synth soundscape</p>
                    </div>
                  </div>
                  <button
                    onClick={toggleAmbientMusic}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      isMusicPlaying ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isMusicPlaying ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {isMuted ? <VolumeX size={16} className="text-rose-400" /> : <Volume2 size={16} className="text-emerald-400" />}
                    <div>
                      <span className="text-xs font-semibold text-slate-200">Sound Effects</span>
                      <p className="text-[10px] text-slate-400">Flute chimes, victory fanfare, splashes</p>
                    </div>
                  </div>
                  <button
                    onClick={toggleMute}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      !isMuted ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {!isMuted ? 'UNMUTED' : 'MUTED'}
                  </button>
                </div>

                {/* Custom MP3 Audio Studio & BGM Uploader */}
                <div className="bg-gradient-to-r from-purple-950/70 via-slate-900 to-indigo-950/70 border border-purple-500/50 rounded-2xl p-3.5 space-y-2 shadow-md">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center text-lg border border-purple-500/30 shrink-0">
                        🎵
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-purple-200">Custom MP3 Audio Studio</span>
                          <span className="text-[9px] bg-purple-950 text-purple-300 border border-purple-500/40 px-1.5 py-0.2 rounded font-mono font-bold">
                            MP3 Uploader
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          Upload custom MP3 tracks for Background Music, Rave Candy, Jail Siren & Court Gavel!
                        </p>
                      </div>
                    </div>

                    {onOpenAudioStudio && (
                      <button
                        onClick={() => {
                          closeSettings();
                          onOpenAudioStudio();
                        }}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white transition cursor-pointer shadow flex items-center gap-1 shrink-0"
                      >
                        <span>Open Studio</span>
                        <span>➔</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Compass size={16} className="text-sky-400" />
                    <div>
                      <span className="text-xs font-semibold text-slate-200">Overhead 3D Nameplates</span>
                      <p className="text-[10px] text-slate-400">Display floating tags above pod whales</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      onToggleNameplates?.();
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      showNameplates ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {showNameplates ? 'SHOWN' : 'HIDDEN'}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {isMicListening ? <Mic size={16} className="text-emerald-400" /> : <MicOff size={16} className="text-slate-400" />}
                    <div>
                      <span className="text-xs font-semibold text-slate-200">Whistle Mic Summon</span>
                      <p className="text-[10px] text-slate-400">Whistle into microphone to summon whale</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      onToggleMic?.();
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      isMicListening ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isMicListening ? 'ACTIVE' : 'OFF'}
                  </button>
                </div>

                {/* Whale Call & Response Controller Quick Link Card */}
                <div className="bg-slate-950/90 border border-purple-500/40 rounded-2xl p-3.5 flex items-center justify-between shadow-lg">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center font-bold text-sm">
                      🐋
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-purple-200">Whale Call & Response</span>
                        <span className="text-[9px] bg-purple-950 text-purple-300 border border-purple-500/40 px-1.5 py-0.2 rounded font-mono">
                          Dedicated Interface
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Moved to its own interface for fast, easy access on Chromebooks!
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      closeSettings();
                      onOpenCallResponse?.();
                    }}
                    className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold transition shadow whitespace-nowrap active:scale-95 cursor-pointer"
                  >
                    Open Tab 🐋
                  </button>
                </div>

                {/* Save Files, Load States & Blank Slate Map Card */}
                {onOpenSaveManager && (
                  <div className="bg-slate-950/90 border border-sky-500/40 rounded-2xl p-3.5 flex items-center justify-between shadow-lg">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center font-bold text-sm">
                        💾
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-sky-200">Save States & Blank Slate</span>
                          <span className="text-[9px] bg-sky-950 text-sky-300 border border-sky-500/40 px-1.5 py-0.2 rounded font-mono">
                            5 Slots & JSON
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          Store 5 save slots, export/import JSON files, or wipe map to an empty seabed.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        soundManager.playClick();
                        closeSettings();
                        onOpenSaveManager();
                      }}
                      className="px-3 py-1.5 bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 text-white rounded-xl text-xs font-bold transition shadow whitespace-nowrap active:scale-95 cursor-pointer"
                    >
                      Open Saves 💾
                    </button>
                  </div>
                )}
              </div>

              {/* Close Button */}
              <button
                onClick={closeSettings}
                className="w-full mt-2 py-3 min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 font-bold text-sm text-white shadow-lg transition cursor-pointer"
              >
                Save & Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Nintendogs Close-Up Interactive Screen Dock */}
      {isNintendogsMode && (
        <div className="pointer-events-auto absolute bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 bg-slate-900/95 border-2 border-pink-400 rounded-2xl sm:rounded-3xl p-2.5 sm:p-3 shadow-2xl flex flex-col items-center gap-2 max-w-[94vw] backdrop-blur-md animate-in slide-in-from-bottom-6 z-40">
          <div className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-pink-200 text-center">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-400 animate-ping shrink-0" />
            <span>🐾 Oreo at the Glass — Stroke screen or feed treats! 💕</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-center">
            <button
              onClick={() => {
                soundManager.playHappyWhaleCry();
                onFeedFish();
              }}
              className="flex items-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow transition cursor-pointer"
              title="Feed 1 Fish Treat directly at the glass"
            >
              <span>🐟</span>
              <span>Feed Fish ({inventory.fishTreats})</span>
            </button>

            <button
              onClick={() => {
                soundManager.playHappyWhaleCry();
                onFeedKelp();
              }}
              className="flex items-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-500 text-white shadow transition cursor-pointer"
              title="Feed 1 Kelp Snack directly at the glass"
            >
              <span>🌿</span>
              <span>Feed Kelp ({inventory.kelpSnacks})</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                soundManager.playCuteCry();
                onTapGlass?.();
              }}
              className="flex items-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-xl text-xs font-bold bg-cyan-700 hover:bg-cyan-600 text-white shadow transition cursor-pointer"
              title="Tap the glass to get Oreo's attention!"
            >
              <span>🖐️</span>
              <span>Tap Glass</span>
            </button>

            <button
              onClick={() => {
                soundManager.playEmotionCry('cute');
              }}
              className="flex items-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-xl text-xs font-bold bg-purple-700 hover:bg-purple-600 text-white shadow transition cursor-pointer"
              title="Playful chirp vocalization"
            >
              <span>💖</span>
              <span>Pet / Chirp</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                onOpenCryStudio?.();
              }}
              className="flex items-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/50 shadow transition cursor-pointer"
              title="Open Whale Cry Studio"
            >
              <Mic size={13} />
              <span>Cry Studio 🎙️</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                onToggleNintendogsMode?.();
              }}
              className="flex items-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 shadow transition cursor-pointer"
              title="Let Oreo swim back into the cove"
            >
              <span>🌊</span>
              <span>Let Oreo Swim Freely</span>
            </button>
          </div>
        </div>
      )}

      {/* Xbox Controller Bar: Only show full prompts if controller is actually connected! */}
      {gamepadConfig.controllerMode && (
        gamepadState.connected ? (
          <div
            className="pointer-events-auto absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1 rounded-full shadow-2xl backdrop-blur-md text-[10px] font-mono z-30 select-none bg-slate-950/90 border border-emerald-500/50 text-slate-200 ring-1 ring-emerald-500/20"
          >
            <span className="flex items-center gap-1 font-bold text-emerald-400 whitespace-nowrap">
              <Gamepad2 size={12} />
              <span>Xbox</span>
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-300">LS Move</span>
            <span className="text-slate-600">•</span>
            <span className="text-slate-300">RS Look</span>
            <span className="text-slate-600">•</span>
            <span className="text-emerald-300 font-bold">RT Call 🐋</span>
            <span className="text-slate-600">•</span>
            <span className="text-green-300">A Up/Pet</span>
            <span className="text-slate-600">•</span>
            <span className="text-pink-300">X Call</span>
            <span className="text-slate-600">•</span>
            <span className="text-indigo-300">LB/RB Tabs</span>
            <span className="text-slate-600">•</span>
            <span className="text-rose-300">B Back</span>
          </div>
        ) : (
          /* Subtle mini chip in bottom-right so it never clutters or overlaps touch controls */
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenXboxTutorial?.();
            }}
            className="pointer-events-auto absolute bottom-2.5 right-3.5 flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-950/65 hover:bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-400 hover:text-emerald-300 transition cursor-pointer backdrop-blur-xs z-20"
            title="Xbox Controller Guide & Setup"
          >
            <Gamepad2 size={11} className="text-emerald-400" />
            <span>Xbox Guide</span>
          </button>
        )
      )}
    </div>
  );
};
