import React, { useEffect, useState } from 'react';
import { Shield, Flame } from 'lucide-react';
import { sound } from '../utils/sound';

interface StressPopup {
  id: number;
  text: string;
  x: number;
  y: number;
}

const STRESS_ALERTS = [
  '⚡ NEPA OFF (16 HRS)',
  '🔋 INVERTER BEEPING!',
  '⛽ FUEL QUEUE 3KM',
  '📱 URGENT 8AM DEADLINE',
  '💸 BLACK TAX ALERT',
  '🔥 X ARGUMENTS 2AM',
];

interface MiniGameChaosShieldProps {
  onComplete: (result: { hustledCount: number; shieldSeconds: number }) => void;
}

export const MiniGameChaosShield: React.FC<MiniGameChaosShieldProps> = ({ onComplete }) => {
  const [started, setStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(10);
  const [alerts, setAlerts] = useState<StressPopup[]>([]);
  const [hustledCount, setHustledCount] = useState(0);
  const [shielding, setShielding] = useState(false);
  const [shieldTicks, setShieldTicks] = useState(0);

  useEffect(() => {
    if (!started) return;
    if (timeLeft <= 0) {
      sound.playReveal();
      const t = setTimeout(
        () => onComplete({ hustledCount, shieldSeconds: Math.round(shieldTicks * 0.25) }),
        400
      );
      return () => clearTimeout(t);
    }
    const timer = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [started, timeLeft, hustledCount, shieldTicks, onComplete]);

  useEffect(() => {
    if (!started || timeLeft <= 0) return;
    let id = 1;
    const interval = setInterval(() => {
      if (shielding) {
        setShieldTicks((t) => t + 1);
        setAlerts((prev) => prev.slice(1));
        return;
      }
      const next: StressPopup = {
        id: id++,
        text: STRESS_ALERTS[Math.floor(Math.random() * STRESS_ALERTS.length)],
        x: 6 + Math.random() * 44,
        y: 8 + Math.random() * 58,
      };
      setAlerts((prev) => [...prev.slice(-4), next]);
    }, 550);
    return () => clearInterval(interval);
  }, [started, timeLeft, shielding]);

  const swatAlert = (id: number) => {
    sound.playTap();
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    setHustledCount((c) => c + 1);
  };

  if (!started) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center gap-4 py-6 animate-pop-in">
        <div className="w-16 h-16 rounded-3xl bg-rose-500/20 border-2 border-rose-400 flex items-center justify-center text-3xl animate-float">
          🕯️
        </div>
        <span className="px-3 py-1 rounded-full bg-rose-500 text-white font-mono-hud text-[10px] font-extrabold uppercase tracking-widest">
          MINI-GAME 2 • DAY 4
        </span>
        <h2 className="font-display text-2xl font-extrabold text-white leading-tight">
          NEPA Blackout:<br />Hustle or Protect Peace?
        </h2>
        <p className="text-xs text-zinc-300 max-w-xs leading-relaxed">
          Chaos is about to erupt for <strong className="text-[#FACC15]">10 seconds</strong>.{' '}
          <strong className="text-rose-300">TAP alerts</strong> to hustle through (Naira ++, Peace --)
          OR <strong className="text-emerald-300">HOLD the Zen Shield</strong> to protect your sanity!
        </p>
        <button
          type="button"
          onClick={() => {
            sound.playAlert();
            setStarted(true);
          }}
          className="w-full max-w-[260px] py-4 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-base uppercase tracking-wider shadow-[0_5px_0_#A16207] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer"
        >
          SURVIVE THE NIGHT 🕯️
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-3 select-none">
      {/* Top Status */}
      <div className="flex items-center justify-between px-3 py-2 rounded-2xl bg-black/60 border border-white/15">
        <span className="font-mono-hud text-sm font-extrabold text-rose-400 flex items-center gap-1.5">
          <Flame className="w-4 h-4 animate-pulse" /> {timeLeft}s
        </span>
        <div className="flex items-center gap-3 font-mono-hud text-xs font-bold">
          <span className="text-[#FACC15]">💵 Hustled: {hustledCount}</span>
          <span className="text-emerald-400">🛡️ Zen: {Math.round(shieldTicks * 0.5)}s</span>
        </div>
      </div>

      {/* NEPA Dark Room Arena */}
      <div
        className={`relative flex-1 min-h-[300px] rounded-3xl border-2 overflow-hidden transition-all ${
          shielding
            ? 'border-emerald-400 shadow-[inset_0_0_50px_rgba(16,185,129,0.35)]'
            : 'border-rose-500/50'
        }`}
      >
        <img
          src="/art/scene-nepa.jpg"
          alt="NEPA Blackout"
          className="absolute inset-0 w-full h-full object-cover opacity-45 pointer-events-none"
        />

        {shielding && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-emerald-950/55 backdrop-blur-[2px] pointer-events-none">
            <Shield className="w-14 h-14 text-emerald-300 animate-pulse mb-2" />
            <p className="font-display font-extrabold text-emerald-200 text-lg">
              PEACE SHIELD ACTIVE
            </p>
            <p className="text-[11px] text-emerald-100/80">Deflecting Lagos/Naija chaos...</p>
          </div>
        )}

        {!shielding &&
          alerts.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => swatAlert(a.id)}
              style={{ left: `${a.x}%`, top: `${a.y}%` }}
              className="absolute z-20 px-3 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-500 border-2 border-white/80 text-white font-mono-hud font-extrabold text-[11px] shadow-xl animate-pop-in active:scale-90 cursor-pointer whitespace-nowrap"
            >
              {a.text}
            </button>
          ))}
      </div>

      {/* Hold-to-Shield Tactile Button */}
      <button
        type="button"
        onPointerDown={() => {
          sound.playTap();
          setShielding(true);
        }}
        onPointerUp={() => setShielding(false)}
        onPointerLeave={() => setShielding(false)}
        onPointerCancel={() => setShielding(false)}
        className={`w-full py-4 rounded-2xl font-display font-extrabold text-sm uppercase tracking-wider border-2 transition-all cursor-pointer touch-none ${
          shielding
            ? 'bg-emerald-400 text-zinc-950 border-white scale-[0.98]'
            : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/60 hover:bg-emerald-500/30'
        }`}
      >
        {shielding ? '🛡️ BREATHING... KEEP HOLDING!' : '🛡️ HOLD TO PROTECT YOUR PEACE'}
      </button>
    </div>
  );
};
