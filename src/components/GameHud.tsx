import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { VisibleStats } from '../types/game';

interface GameHudProps {
  day: number;
  dayLabel: string;
  time: string;
  stepIndex: number;
  totalSteps: number;
  visible: VisibleStats;
  lastDelta: Partial<VisibleStats> | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const Meter: React.FC<{
  emoji: string;
  label: string;
  value: number;
  delta?: number;
  color: string;
}> = ({ emoji, label, value, delta, color }) => (
  <div className="flex-1 rounded-2xl bg-black/50 border border-white/10 px-2.5 py-2 relative overflow-hidden">
    <div className="flex items-center justify-between mb-1">
      <span className="text-[11px] font-bold text-zinc-300 flex items-center gap-1">
        <span>{emoji}</span>
        <span>{label}</span>
      </span>
      <div className="flex items-center gap-1">
        {delta !== undefined && delta !== 0 && (
          <span
            className={`font-mono-hud text-[10px] font-extrabold animate-pop-in ${
              delta > 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {delta > 0 ? `+${delta}` : delta}
          </span>
        )}
        <span className="font-mono-hud text-[11px] font-extrabold text-white">{value}</span>
      </div>
    </div>
    <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${value}%` }}
      />
    </div>
  </div>
);

export const GameHud: React.FC<GameHudProps> = ({
  day,
  dayLabel,
  time,
  stepIndex,
  totalSteps,
  visible,
  lastDelta,
  soundEnabled,
  onToggleSound,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#0B100D]/95 backdrop-blur-xl border-b border-white/10">
      {/* Segmented Story Progress Bars (Instagram/Game style) */}
      <div className="flex gap-1 px-3 pt-2.5">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div key={i} className="h-1 flex-1 rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                i < stepIndex
                  ? 'bg-emerald-400 w-full'
                  : i === stepIndex
                  ? 'bg-[#FACC15] w-full'
                  : 'w-0'
              }`}
            />
          </div>
        ))}
      </div>

      <div className="px-4 py-2.5 space-y-2">
        {/* Day + Time + Mute */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-lg bg-[#FACC15] text-zinc-950 font-mono-hud text-[10px] font-extrabold tracking-wider">
              DAY {day}/7
            </span>
            <span className="text-xs font-bold text-white">{dayLabel}</span>
            <span className="font-mono-hud text-[11px] text-zinc-400">{time}</span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 transition cursor-pointer"
            aria-label="Toggle sound"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[#FACC15]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
            )}
          </button>
        </div>

        {/* 3 Game Life Meters */}
        <div className="flex gap-2">
          <Meter
            emoji="🔋"
            label="Peace"
            value={visible.energy}
            delta={lastDelta?.energy}
            color={visible.energy < 35 ? 'bg-rose-500' : 'bg-emerald-400'}
          />
          <Meter
            emoji="💵"
            label="Naira"
            value={visible.naira}
            delta={lastDelta?.naira}
            color="bg-[#FACC15]"
          />
          <Meter
            emoji="🔥"
            label="Clout"
            value={visible.clout}
            delta={lastDelta?.clout}
            color="bg-sky-400"
          />
        </div>
      </div>
    </header>
  );
};
