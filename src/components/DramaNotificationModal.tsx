import React from 'react';
import { Sparkles, X, Heart, AlertTriangle } from 'lucide-react';

export interface DramaEvent {
  id: string;
  type: 'gamble_win' | 'gamble_loss' | 'lost_house' | 'domestic_feud' | 'frugal_gamble';
  whaleName: string;
  title: string;
  message: string;
  subtext?: string;
  icon: string;
  timestamp: number;
  hasSpouse?: boolean;
}

interface DramaNotificationModalProps {
  event: DramaEvent | null;
  onClose: () => void;
  onOpenTherapy?: () => void;
}

export const DramaNotificationModal: React.FC<DramaNotificationModalProps> = ({
  event,
  onClose,
  onOpenTherapy,
}) => {
  if (!event) return null;

  const isFeud = event.type === 'domestic_feud';
  const isLoss = event.type === 'lost_house' || event.type === 'gamble_loss';
  const isFrugal = event.type === 'frugal_gamble';

  const borderColor = isFeud
    ? 'border-rose-500/80 shadow-rose-950/80'
    : isLoss
    ? 'border-amber-500/80 shadow-amber-950/80'
    : isFrugal
    ? 'border-cyan-500/80 shadow-cyan-950/80'
    : 'border-emerald-500/80 shadow-emerald-950/80';

  const badgeColor = isFeud
    ? 'bg-rose-950 text-rose-300 border-rose-500/50'
    : isLoss
    ? 'bg-amber-950 text-amber-300 border-amber-500/50'
    : isFrugal
    ? 'bg-cyan-950 text-cyan-300 border-cyan-500/50'
    : 'bg-emerald-950 text-emerald-300 border-emerald-500/50';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200 select-none">
      <div
        className={`relative w-full max-w-md bg-slate-900 border-2 rounded-3xl p-5 sm:p-6 text-white shadow-2xl ${borderColor} flex flex-col gap-3.5 transform animate-in zoom-in-95 duration-200`}
      >
        {/* Top Header Badge */}
        <div className="flex items-center justify-between">
          <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${badgeColor} flex items-center gap-1.5 uppercase tracking-wide`}>
            <span>{event.icon}</span>
            <span>{event.title}</span>
          </span>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Big Animated Icon & Main Message */}
        <div className="flex items-start gap-3.5 pt-1">
          <div className="w-14 h-14 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-3xl shrink-0 shadow-inner">
            {event.icon}
          </div>
          <div className="flex-1 space-y-1">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-100 leading-snug">
              {event.message}
            </h3>
            {event.subtext && (
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                {event.subtext}
              </p>
            )}
          </div>
        </div>

        {/* Feud / Marriage Warning Callout */}
        {isFeud && (
          <div className="bg-rose-950/40 border border-rose-500/30 rounded-2xl p-3 flex items-center gap-2.5 text-xs text-rose-200">
            <AlertTriangle size={18} className="text-rose-400 shrink-0" />
            <p className="leading-tight">
              Domestic feud active! Both whales are suffering from depression and refusing to share the shell villa.
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 pt-2">
          {isFeud && onOpenTherapy && (
            <button
              onClick={() => {
                onClose();
                onOpenTherapy();
              }}
              className="flex-1 flex items-center justify-center gap-1.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-bold text-xs py-2.5 px-3.5 rounded-xl transition shadow-lg shadow-pink-950/50 cursor-pointer"
            >
              <Heart size={14} />
              <span>Enter Couples Therapy</span>
            </button>
          )}

          <button
            onClick={onClose}
            className={`py-2.5 px-4 rounded-xl text-xs font-bold transition cursor-pointer ${
              isFeud
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                : 'w-full bg-sky-600 hover:bg-sky-500 text-white shadow-lg shadow-sky-950/50'
            }`}
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
