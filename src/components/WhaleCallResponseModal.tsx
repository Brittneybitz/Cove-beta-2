import React, { useState, useEffect } from 'react';
import {
  Mic,
  MicOff,
  Radio,
  Sparkles,
  Upload,
  Volume2,
  Terminal,
  Play,
  RotateCcw,
  CheckCircle2,
  X,
  Activity,
  Layers,
  Heart,
  Music,
} from 'lucide-react';
import { organicAudioController, ControllerLogEntry } from '../audio/organicAudioController';
import { soundManager } from '../audio/soundManager';

interface WhaleCallResponseModalProps {
  isOpen: boolean;
  onClose: () => void;
  isMicListening?: boolean;
  audioMicLevel?: number;
  onToggleMic?: () => void;
}

export const WhaleCallResponseModal: React.FC<WhaleCallResponseModalProps> = ({
  isOpen,
  onClose,
  isMicListening = false,
  audioMicLevel = 0,
  onToggleMic,
}) => {
  const [isOrganicEnabled, setIsOrganicEnabled] = useState<boolean>(() =>
    organicAudioController.getIsEnabled()
  );
  const [aiState, setAiState] = useState<'idle' | 'busy' | 'off'>('idle');
  const [organicFileName, setOrganicFileName] = useState<string | null>(null);
  const [logs, setLogs] = useState<ControllerLogEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'controls' | 'sample' | 'diagnostics'>('controls');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((c) => (c === msg ? null : c));
    }, 2800);
  };

  useEffect(() => {
    const unsub = organicAudioController.addListener((state) => {
      setIsOrganicEnabled(state.enabled);
      setAiState(state.aiState);
      setOrganicFileName(state.fileName);
      setLogs(state.logs);
    });
    return () => unsub();
  }, []);

  if (!isOpen) return null;

  const handleToggleController = async () => {
    soundManager.playClick();
    const next = !isOrganicEnabled;
    await organicAudioController.setEnabled(next);
    showToast(next ? '🐋 Call & Response Engine: ACTIVE' : 'Controller Turned OFF');
  };

  const handleTriggerCry = (emotion: 'respond' | 'idle' | 'battle') => {
    soundManager.playWhaleChirp();
    organicAudioController.triggerCry(emotion);
    const labels = {
      respond: '🗣️ Responded with high joyful whistle! (2.0x - 2.8x pitch)',
      idle: '🌊 Emitted ambient pod chirp! (1.5x - 2.0x pitch)',
      battle: '⚡ Emitted echoing battle whistle! (1.2x - 1.5x pitch)',
    };
    showToast(labels[emotion]);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const ok = await organicAudioController.loadAudioFile(file);
      if (ok) {
        soundManager.playCatchSuccess();
        showToast(`Loaded organic sound sample: ${file.name}!`);
      } else {
        showToast('Failed to decode audio. Please try an .MP3 or .WAV file.');
      }
    }
  };

  const handleResetToDefault = async () => {
    soundManager.playClick();
    await organicAudioController.resetToDefaultSample();
    showToast('Reset to baked orca cry (whale_cry_snippet.mp3)! 🎵');
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-slate-900/95 border-2 border-purple-400/80 rounded-3xl shadow-2xl shadow-purple-950/80 flex flex-col max-h-[92vh] overflow-hidden text-white">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-purple-500/30 bg-slate-950/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-lg shadow-purple-950">
              🐋
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base text-purple-200">Whale Call & Response</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-500/40 font-bold">
                  v1.2 Chromebook
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Listens to your microphone & whistles back in organic whale pitch
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
            title="Close Call & Response Modal (ESC)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Buttons (Scrollable & Bigger) */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-800 bg-slate-950/50 shrink-0 overflow-x-auto scrollbar-thin scrollbar-thumb-purple-500/30">
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('controls');
            }}
            className={`flex-1 min-w-[130px] h-10 px-4 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 shrink-0 border ${
              activeTab === 'controls'
                ? 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-950 ring-2 ring-purple-400/40'
                : 'bg-slate-800/80 text-slate-300 border-slate-700/60 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Radio size={16} />
            <span>Listener & Calls</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('sample');
            }}
            className={`flex-1 min-w-[130px] h-10 px-4 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 shrink-0 border ${
              activeTab === 'sample'
                ? 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-950 ring-2 ring-purple-400/40'
                : 'bg-slate-800/80 text-slate-300 border-slate-700/60 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Music size={16} />
            <span>Audio Sample</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setActiveTab('diagnostics');
            }}
            className={`flex-1 min-w-[130px] h-10 px-4 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 shrink-0 border ${
              activeTab === 'diagnostics'
                ? 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-950 ring-2 ring-purple-400/40'
                : 'bg-slate-800/80 text-slate-300 border-slate-700/60 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Terminal size={16} />
            <span>Engine Log</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {activeTab === 'controls' && (
            <>
              {/* Giant Master Toggle Switch */}
              <div className="bg-slate-950/80 border-2 border-purple-500/50 rounded-2xl p-4 shadow-xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center text-xl transition-all ${
                      isOrganicEnabled
                        ? 'bg-gradient-to-tr from-purple-600 to-emerald-500 shadow-lg shadow-purple-500/40 animate-pulse text-white'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {isOrganicEnabled ? '⚡' : '💤'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-purple-200">
                        Organic Call & Response Engine
                      </span>
                      <span
                        className={`text-[9px] font-mono px-2 py-0.5 rounded-full font-black ${
                          isOrganicEnabled
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/50'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {isOrganicEnabled ? 'RUNNING' : 'OFF'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                      {isOrganicEnabled
                        ? 'Active! Whistle or speak into mic to hear Oreo answer with high pitch vocalizations.'
                        : 'Currently inactive. Turn on to activate whistle detection and pitch-shifting.'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleToggleController}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-black transition transform active:scale-95 cursor-pointer whitespace-nowrap shadow-lg ${
                    isOrganicEnabled
                      ? 'bg-gradient-to-r from-purple-600 to-emerald-600 hover:from-purple-500 hover:to-emerald-500 text-white shadow-purple-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                  }`}
                >
                  {isOrganicEnabled ? 'TURN OFF' : 'ACTIVATE (ON)'}
                </button>
              </div>

              {/* Microphone Whistle Listener Card */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                        isMicListening
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isMicListening ? <Mic size={17} className="animate-pulse" /> : <MicOff size={17} />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-200">Microphone Input Listener</span>
                        {isMicListening && (
                          <span className="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-500/40 px-2 py-0.2 rounded-full font-bold">
                            Listening 🎶
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Chromebook Mic detects whistles (1200Hz - 3600Hz) and voice calls
                      </p>
                    </div>
                  </div>

                  {onToggleMic && (
                    <button
                      onClick={() => {
                        soundManager.playClick();
                        onToggleMic();
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shadow ${
                        isMicListening
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                      }`}
                    >
                      {isMicListening ? 'MIC ACTIVE' : 'TURN MIC ON'}
                    </button>
                  )}
                </div>

                {/* Animated Audio VU Level Meter */}
                <div className="space-y-1 bg-slate-900/90 border border-slate-800/80 rounded-xl p-2.5">
                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
                    <span>LIVE MIC VOLUME / FREQUENCY METER</span>
                    <span className="text-emerald-400 font-bold">{Math.round(audioMicLevel || 0)}%</span>
                  </div>
                  <div className="w-full bg-slate-950 rounded-full h-3 overflow-hidden border border-slate-800 p-0.5">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 rounded-full transition-all duration-75"
                      style={{ width: `${Math.min(100, Math.max(isMicListening ? 4 : 0, (audioMicLevel || 0) * 1.5))}%` }}
                    />
                  </div>
                  <p className="text-[9px] text-slate-500 text-center pt-0.5">
                    💡 Tip: Whistle loudly or speak <em>"Hey Oreo!"</em> to trigger the organic call response!
                  </p>
                </div>
              </div>

              {/* Instant Sound & Cry Trigger Deck */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-200">Instant Whale Cry Test Deck</span>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
                    <Activity size={12} className={aiState === 'busy' ? 'text-amber-400 animate-spin' : 'text-sky-400'} />
                    <span>Status: {aiState.toUpperCase()}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    onClick={() => handleTriggerCry('respond')}
                    className="p-3 bg-gradient-to-br from-purple-900/80 to-purple-800/90 hover:from-purple-800 hover:to-purple-700 border border-purple-500/50 rounded-xl text-left transition active:scale-95 shadow-md flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm">🗣️</span>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 bg-purple-950 text-purple-200 rounded">
                          2.0x - 2.8x
                        </span>
                      </div>
                      <span className="font-bold text-xs text-purple-200 block">Whistle Answer</span>
                    </div>
                    <span className="text-[10px] text-purple-300/80 mt-1">High excited chirp & happy purr</span>
                  </button>

                  <button
                    onClick={() => handleTriggerCry('idle')}
                    className="p-3 bg-gradient-to-br from-sky-900/80 to-sky-800/90 hover:from-sky-800 hover:to-sky-700 border border-sky-500/50 rounded-xl text-left transition active:scale-95 shadow-md flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm">🌊</span>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 bg-sky-950 text-sky-200 rounded">
                          1.5x - 2.0x
                        </span>
                      </div>
                      <span className="font-bold text-xs text-sky-200 block">Ambient Pod Call</span>
                    </div>
                    <span className="text-[10px] text-sky-300/80 mt-1">Curious clicks & playful whistle</span>
                  </button>

                  <button
                    onClick={() => handleTriggerCry('battle')}
                    className="p-3 bg-gradient-to-br from-rose-900/80 to-rose-800/90 hover:from-rose-800 hover:to-rose-700 border border-rose-500/50 rounded-xl text-left transition active:scale-95 shadow-md flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm">⚔️</span>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 bg-rose-950 text-rose-200 rounded">
                          1.2x - 1.5x
                        </span>
                      </div>
                      <span className="font-bold text-xs text-rose-200 block">Duel Battle Cry</span>
                    </div>
                    <span className="text-[10px] text-rose-300/80 mt-1">Deeper resonant defensive call</span>
                  </button>
                </div>
              </div>
            </>
          )}

          {activeTab === 'sample' && (
            <div className="space-y-4">
              {/* Active Audio Sample Info Card */}
              <div className="bg-slate-950/80 border border-purple-500/40 rounded-2xl p-4 space-y-3 shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Music size={18} className="text-purple-400" />
                    <span className="font-bold text-sm text-purple-200">Active Audio Sample File</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/40">
                    Ready to Slice
                  </span>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white block">
                      {organicFileName || 'whale_cry_snippet.mp3 (Baked Orca Cry)'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Highpass filter applied (600Hz cutoff to eliminate low hums)
                    </span>
                  </div>
                  <button
                    onClick={handleResetToDefault}
                    className="text-[10px] font-semibold text-slate-400 hover:text-sky-300 bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 rounded-lg border border-slate-700 transition flex items-center gap-1"
                    title="Restore baked whale_cry_snippet.mp3 default"
                  >
                    <RotateCcw size={11} />
                    <span>Reset Default</span>
                  </button>
                </div>

                {/* Upload New Custom Audio File */}
                <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold text-slate-200 block">Upload Custom Whale Audio</span>
                    <span className="text-[10px] text-slate-400">Supports .MP3, .WAV, or mobile audio files</span>
                  </div>

                  <label className="cursor-pointer bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs py-2 px-3.5 rounded-xl transition flex items-center gap-1.5 shadow-md active:scale-95">
                    <Upload size={14} />
                    <span>Upload Audio</span>
                    <input
                      type="file"
                      accept="audio/*,.mp3,.wav,.ogg"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </label>
                </div>
              </div>

              {/* Instructions for Chromebook Users */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 text-xs text-slate-300 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-sky-300 text-xs">
                  <CheckCircle2 size={14} />
                  <span>Chromebook Offline & Storage Notes</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Your uploaded custom audio file is saved in your browser&apos;s IndexedDB database. It remains intact even when you refresh the page or restart your Chromebook!
                </p>
              </div>
            </div>
          )}

          {activeTab === 'diagnostics' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="font-bold flex items-center gap-1.5">
                  <Terminal size={14} className="text-purple-400" />
                  <span>Live Slicing & Pitch-Shift Log</span>
                </span>
                <button
                  onClick={() => setLogs([])}
                  className="text-[10px] text-slate-400 hover:text-white bg-slate-800 px-2 py-0.5 rounded border border-slate-700"
                >
                  Clear Log
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[10px] h-64 overflow-y-auto space-y-1">
                {logs.length === 0 ? (
                  <p className="text-slate-600 italic">No audio activity logged yet. Whistle or press a test button!</p>
                ) : (
                  logs.map((log) => (
                    <div key={log.id} className="flex items-start gap-1.5 leading-tight">
                      <span className="text-slate-500 shrink-0">[{log.timestamp}]</span>
                      <span
                        className={
                          log.type === 'audio'
                            ? 'text-purple-300 font-semibold'
                            : log.type === 'mic'
                            ? 'text-emerald-300'
                            : log.type === 'warn'
                            ? 'text-amber-300'
                            : 'text-slate-300'
                        }
                      >
                        {log.message}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer info & Toast */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span>💡 Xbox One Controller: Press <strong>[Y]</strong> anytime to trigger whale cry!</span>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2 bg-purple-950 border border-purple-400 text-purple-200 text-xs font-bold py-2 px-4 rounded-full shadow-2xl flex items-center gap-2 animate-bounce">
          <Sparkles size={14} className="text-purple-300" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
