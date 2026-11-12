import React, { useState, useEffect, useRef } from 'react';
import {
  GameSaveData,
  SAVE_SLOT_DEFS,
  getAllSlots,
  saveToSlot,
  loadFromSlot,
  deleteSlot,
  exportSaveFile,
  importSaveFile,
} from '../services/saveManager';
import {
  PlacedWorldItem,
  ShellHouse,
  Inventory,
  CaughtCreature,
  TimeOfDay,
} from '../types/game';
import { soundManager } from '../audio/soundManager';
import {
  Save,
  Download,
  Upload,
  Trash2,
  RotateCcw,
  Sparkles,
  Check,
  AlertTriangle,
  FolderOpen,
  X,
  Clock,
  Coins,
  ShieldCheck,
  FileCode,
} from 'lucide-react';

export interface SaveManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentWorldItems: PlacedWorldItem[];
  currentHouses: ShellHouse[];
  currentInventory: Inventory;
  currentRoster: CaughtCreature[];
  currentTimeOfDay: TimeOfDay;
  onApplySaveState: (state: GameSaveData) => void;
  onWipeBlankSlate: () => void;
  showToast: (msg: string) => void;
}

type ModalTab = 'slots' | 'files' | 'blank_slate';

export const SaveManagerModal: React.FC<SaveManagerModalProps> = ({
  isOpen,
  onClose,
  currentWorldItems,
  currentHouses,
  currentInventory,
  currentRoster,
  currentTimeOfDay,
  onApplySaveState,
  onWipeBlankSlate,
  showToast,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('slots');
  const [slots, setSlots] = useState<Record<string, GameSaveData | null>>({});
  const [namingSlotId, setNamingSlotId] = useState<string | null>(null);
  const [slotNameInput, setSlotNameInput] = useState<string>('');
  const [importedPreview, setImportedPreview] = useState<GameSaveData | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [showBlankSlateConfirm, setShowBlankSlateConfirm] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reload slots whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setSlots(getAllSlots());
      setImportedPreview(null);
      setImportError(null);
      setShowBlankSlateConfirm(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const refreshSlots = () => {
    setSlots(getAllSlots());
  };

  const handleSaveToSlot = (slotId: string) => {
    soundManager.playClick();
    const defaultMeta = SAVE_SLOT_DEFS.find((s) => s.id === slotId);
    const saveName = slotNameInput.trim() || defaultMeta?.defaultName || `Save Slot ${slotId}`;

    saveToSlot(slotId, saveName, {
      worldItems: currentWorldItems,
      houses: currentHouses,
      inventory: currentInventory,
      roster: currentRoster,
      timeOfDay: currentTimeOfDay,
    });

    setNamingSlotId(null);
    setSlotNameInput('');
    refreshSlots();
    soundManager.playFanfare();
    showToast(`💾 Saved game state to ${saveName}!`);
  };

  const handleLoadFromSlot = (slotId: string) => {
    const data = loadFromSlot(slotId);
    if (!data) {
      showToast('❌ Save slot is empty.');
      return;
    }
    soundManager.playFanfare();
    onApplySaveState(data);
    onClose();
    showToast(`⚡ Loaded save state "${data.name}" (${data.worldItems.length} items, ${data.roster.length} whales)!`);
  };

  const handleDeleteSlot = (slotId: string) => {
    soundManager.playClick();
    deleteSlot(slotId);
    refreshSlots();
    showToast(`🗑️ Cleared save slot.`);
  };

  const handleExportSlot = (data: GameSaveData) => {
    soundManager.playClick();
    exportSaveFile(data);
    showToast(`📤 Exported "${data.name}" as JSON save file!`);
  };

  const handleExportCurrent = () => {
    soundManager.playClick();
    const currentSave: GameSaveData = {
      version: 2,
      id: 'export_' + Date.now(),
      name: `Whale Cove Backup (${new Date().toLocaleDateString()})`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      metadata: {
        coins: currentInventory.playerCoins,
        rosterCount: currentRoster.length,
        placedWorldItemsCount: currentWorldItems.length,
        housesCount: currentHouses.length,
        summary: `${currentWorldItems.length} items • ${currentRoster.length} whales • 💰 ${currentInventory.playerCoins}`,
      },
      worldItems: currentWorldItems,
      houses: currentHouses,
      inventory: currentInventory,
      roster: currentRoster,
      timeOfDay: currentTimeOfDay,
    };
    exportSaveFile(currentSave);
    showToast('📤 Downloaded current game save file!');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImportError(null);
      const data = await importSaveFile(file);
      setImportedPreview(data);
      soundManager.playBubble();
      showToast(`📁 Save file "${file.name}" loaded for preview!`);
    } catch (err: any) {
      setImportError(err.message || 'Failed to read save file.');
      setImportedPreview(null);
    }
  };

  const handleApplyImported = () => {
    if (!importedPreview) return;
    soundManager.playFanfare();
    onApplySaveState(importedPreview);
    onClose();
    showToast(`⚡ Loaded imported save "${importedPreview.name}"!`);
  };

  const handleExecuteBlankSlate = () => {
    soundManager.playBubble();
    onWipeBlankSlate();
    setShowBlankSlateConfirm(false);
    onClose();
    showToast('🧹 Ocean floor wiped clean to a 100% blank slate! You have an empty seabed.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 select-none">
      <div className="relative w-full max-w-3xl bg-slate-900/95 border-2 border-sky-500/50 rounded-3xl p-5 sm:p-6 text-white shadow-2xl flex flex-col max-h-[92vh] h-[86vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/20 text-sky-300 border border-sky-400/30 flex items-center justify-center text-xl shadow-inner">
              💾
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-sky-200">
                  Save Files, Load States & Map Management
                </h2>
                <span className="text-[10px] bg-sky-950 text-sky-300 border border-sky-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
                  v2.0
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Backup your underwater metropolis, export & import save files, or wipe to a blank slate!
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Switcher (Scrollable, Taller & Bigger) */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2.5 mb-3.5 overflow-x-auto scrollbar-thin scrollbar-thumb-sky-500/30 shrink-0">
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('slots');
            }}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shrink-0 transition whitespace-nowrap border ${
              activeTab === 'slots'
                ? 'bg-sky-600 text-white border-sky-400 shadow-md ring-2 ring-sky-400/40'
                : 'bg-slate-950/70 text-slate-300 hover:text-white hover:bg-slate-800 border-slate-800'
            }`}
          >
            <FolderOpen size={16} />
            <span>📂 Local Save Slots (5)</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('files');
            }}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shrink-0 transition whitespace-nowrap border ${
              activeTab === 'files'
                ? 'bg-indigo-600 text-white border-indigo-400 shadow-md ring-2 ring-indigo-400/40'
                : 'bg-slate-950/70 text-slate-300 hover:text-white hover:bg-slate-800 border-slate-800'
            }`}
          >
            <FileCode size={16} />
            <span>📁 Import & Export Files (.json)</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('blank_slate');
            }}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shrink-0 transition whitespace-nowrap border ${
              activeTab === 'blank_slate'
                ? 'bg-rose-600 text-white border-rose-400 shadow-md ring-2 ring-rose-400/40'
                : 'bg-slate-950/70 text-rose-300 hover:text-white hover:bg-rose-950/50 border-slate-800'
            }`}
          >
            <Trash2 size={16} />
            <span>🧹 Total Blank Slate Map</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3.5 scrollbar-thin scrollbar-thumb-slate-700">
          {/* TAB 1: LOCAL SAVE SLOTS */}
          {activeTab === 'slots' && (
            <div className="space-y-3">
              {/* Quick Summary Banner */}
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-300">
                    <strong>Current Active State:</strong> {currentWorldItems.length} items placed • {currentHouses.length} houses • {currentRoster.length} sea animals
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-amber-300 bg-amber-950/70 border border-amber-600/40 px-2.5 py-0.5 rounded-lg">
                    💰 {currentInventory.playerCoins} Coins
                  </span>
                  <button
                    onClick={() => handleSaveToSlot('slot_quick')}
                    className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition cursor-pointer shadow-md"
                    title="Instantly save to Quick-Save Slot"
                  >
                    <span>⚡ Quick Save Now</span>
                  </button>
                </div>
              </div>

              {/* Slots List */}
              <div className="grid grid-cols-1 gap-2.5">
                {SAVE_SLOT_DEFS.map((def) => {
                  const slotData = slots[def.id];
                  const isRenaming = namingSlotId === def.id;

                  return (
                    <div
                      key={def.id}
                      className={`p-3.5 rounded-2xl border transition-all flex flex-wrap items-center justify-between gap-3 ${
                        slotData
                          ? 'bg-slate-950/80 border-slate-700 hover:border-sky-500/50 shadow-md'
                          : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700 border-dashed'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-2xl shrink-0">
                          {def.icon}
                        </div>

                        <div className="min-w-0">
                          {isRenaming ? (
                            <div className="flex items-center gap-2 mb-1">
                              <input
                                type="text"
                                value={slotNameInput}
                                onChange={(e) => setSlotNameInput(e.target.value)}
                                placeholder="Enter save slot name..."
                                className="bg-slate-900 border border-sky-400 rounded-lg px-2.5 py-1 text-xs text-white outline-none w-48 font-semibold"
                                autoFocus
                              />
                              <button
                                onClick={() => handleSaveToSlot(def.id)}
                                className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => setNamingSlotId(null)}
                                className="px-2 py-1 text-slate-400 hover:text-white text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-sm text-white truncate">
                                {slotData ? slotData.name : def.defaultName}
                              </h4>
                              {def.isQuickSlot && (
                                <span className="text-[10px] bg-amber-950 text-amber-300 border border-amber-600/40 px-2 py-0.2 rounded-full font-bold">
                                  Auto/Quick
                                </span>
                              )}
                            </div>
                          )}

                          {slotData ? (
                            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-400">
                              <span className="flex items-center gap-1 font-mono text-slate-400">
                                <Clock size={11} />
                                {new Date(slotData.updatedAt).toLocaleDateString()} {new Date(slotData.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              <span>•</span>
                              <span className="text-cyan-300 font-semibold">{slotData.worldItems.length} items placed</span>
                              <span>•</span>
                              <span className="text-emerald-300 font-semibold">{slotData.roster.length} whales</span>
                              <span>•</span>
                              <span className="text-amber-300 font-bold font-mono">💰 {slotData.inventory.playerCoins}</span>
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-500 mt-0.5">Empty slot • Ready to store your layout</p>
                          )}
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 shrink-0">
                        {slotData ? (
                          <>
                            <button
                              onClick={() => handleLoadFromSlot(def.id)}
                              className="flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-400 hover:to-sky-500 text-white font-bold text-xs transition cursor-pointer shadow-md"
                              title="Load this save state"
                            >
                              <span>⚡ Load</span>
                            </button>

                            <button
                              onClick={() => {
                                setNamingSlotId(def.id);
                                setSlotNameInput(slotData.name);
                              }}
                              className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition cursor-pointer border border-slate-700"
                              title="Overwrite with current state"
                            >
                              <span>Overwrite</span>
                            </button>

                            <button
                              onClick={() => handleExportSlot(slotData)}
                              className="h-9 w-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer border border-slate-700"
                              title="Export save file (.json)"
                            >
                              <Download size={14} />
                            </button>

                            <button
                              onClick={() => handleDeleteSlot(def.id)}
                              className="h-9 w-9 rounded-xl bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 flex items-center justify-center transition cursor-pointer border border-slate-700"
                              title="Delete this save slot"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => {
                              setNamingSlotId(def.id);
                              setSlotNameInput(def.defaultName);
                            }}
                            className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-slate-800 hover:bg-sky-600 text-slate-300 hover:text-white font-bold text-xs transition cursor-pointer border border-slate-700"
                          >
                            <Save size={14} />
                            <span>Save Current Here</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: EXPORT & IMPORT FILES */}
          {activeTab === 'files' && (
            <div className="space-y-4">
              {/* Export Card */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center text-2xl shrink-0">
                    📤
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">Export Current Game as Save File (.json)</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Download a portable backup file containing all your placed models, houses, inventory, whales, and progress.
                    </p>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-indigo-300 font-mono">
                      <span>{currentWorldItems.length} items</span>
                      <span>•</span>
                      <span>{currentRoster.length} whales</span>
                      <span>•</span>
                      <span>💰 {currentInventory.playerCoins} coins</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleExportCurrent}
                  className="flex items-center gap-2 h-10 px-5 rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white font-bold text-xs transition cursor-pointer shadow-lg hover:scale-105 active:scale-95"
                >
                  <Download size={15} />
                  <span>Download Save File</span>
                </button>
              </div>

              {/* Import Card */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center justify-center text-2xl shrink-0">
                    📥
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">Import Save File (.json)</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Upload any Whale Cove `.json` save file from your computer to restore or play on another browser.
                    </p>
                  </div>
                </div>

                {/* Dropzone / Upload button */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".json,application/json"
                  className="hidden"
                />

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-700 hover:border-emerald-500/50 rounded-2xl p-6 text-center cursor-pointer transition bg-slate-900/50 hover:bg-slate-900"
                >
                  <Upload className="mx-auto text-emerald-400 mb-2" size={24} />
                  <span className="text-xs font-bold text-slate-200">
                    Click to browse or drop a .json save file here
                  </span>
                  <p className="text-[10px] text-slate-500 mt-1">Supports all Whale Cove v1 & v2 save files</p>
                </div>

                {importError && (
                  <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/50 text-rose-300 text-xs flex items-center gap-2">
                    <AlertTriangle size={15} />
                    <span>{importError}</span>
                  </div>
                )}

                {/* Preview of Imported Save */}
                {importedPreview && (
                  <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
                    <div>
                      <div className="flex items-center gap-2">
                        <Check className="text-emerald-400" size={15} />
                        <h4 className="font-bold text-xs text-white">{importedPreview.name}</h4>
                        <span className="text-[10px] bg-emerald-950 text-emerald-300 px-2 py-0.2 rounded-full border border-emerald-600/40">
                          Verified Save
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-400 font-mono">
                        <span>{importedPreview.worldItems.length} items</span>
                        <span>•</span>
                        <span>{importedPreview.roster.length} whales</span>
                        <span>•</span>
                        <span className="text-amber-300">💰 {importedPreview.inventory.playerCoins} coins</span>
                      </div>
                    </div>

                    <button
                      onClick={handleApplyImported}
                      className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer shadow-md"
                    >
                      <Sparkles size={14} />
                      <span>Load This Save Now</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: BLANK SLATE MAP */}
          {activeTab === 'blank_slate' && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-rose-950/20 border-2 border-rose-500/40 flex flex-col gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center justify-center text-2xl shrink-0">
                    🧹
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-rose-300">Total Blank Slate (Clear All Map Items)</h3>
                      <span className="text-[10px] bg-rose-950 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded-full font-bold">
                        Full Clean
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      Completely remove all 3D models, scenery, kelp, coral, shrines, shipwrecks, and shell houses from the entire ocean floor.
                      Leaves a 100% pristine, flat underwater sand desert so you can build completely from scratch.
                    </p>
                  </div>
                </div>

                {/* Safety details */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                    <ShieldCheck size={16} />
                    <span>What stays safe:</span>
                  </div>
                  <ul className="list-disc list-inside text-slate-400 space-y-1 text-[11px] ml-1">
                    <li>Your player coin balance (💰 {currentInventory.playerCoins}) is kept untouched.</li>
                    <li>Your caught whale pod roster ({currentRoster.length} whales) remains in your care.</li>
                    <li>Your inventory resources (coral, driftwood, iron, gems) are preserved.</li>
                  </ul>
                </div>

                {/* Action card */}
                {showBlankSlateConfirm ? (
                  <div className="p-4 rounded-xl bg-rose-950/80 border border-rose-500 flex flex-col gap-3 animate-in zoom-in-95">
                    <div className="flex items-center gap-2 text-rose-200 text-xs font-bold">
                      <AlertTriangle size={18} className="text-rose-400 animate-bounce" />
                      <span>Are you absolutely sure? This will remove all {currentWorldItems.length} placed objects from the ocean.</span>
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Tip: You can use "Quick Save" or "Download Save File" first if you ever want to reload your current cove layout later.
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={handleExecuteBlankSlate}
                        className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition cursor-pointer shadow-lg"
                      >
                        Yes, Wipe to Blank Slate (0 Items)
                      </button>
                      <button
                        onClick={() => setShowBlankSlateConfirm(false)}
                        className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      onClick={() => handleSaveToSlot('slot_quick')}
                      className="flex items-center gap-2 h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer border border-slate-700"
                    >
                      <Save size={14} className="text-amber-400" />
                      <span>Quick-Save Backup First</span>
                    </button>

                    <button
                      onClick={() => {
                        soundManager.playClick();
                        setShowBlankSlateConfirm(true);
                      }}
                      className="flex items-center gap-2 h-10 px-6 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-xs transition cursor-pointer shadow-lg shadow-rose-950/50 hover:scale-105 active:scale-95"
                    >
                      <Trash2 size={15} />
                      <span>Wipe Map to Blank Slate</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400 shrink-0">
          <span>💡 Save states and files can be loaded anytime to restore your custom ocean layouts.</span>
          <button
            onClick={onClose}
            className="font-bold bg-sky-600 hover:bg-sky-500 text-white px-5 py-2 rounded-xl transition cursor-pointer shadow-md"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
