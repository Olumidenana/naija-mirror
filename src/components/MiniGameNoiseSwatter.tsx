import React, { useEffect, useState } from 'react';
import { Sparkles, Zap } from 'lucide-react';
import { sound } from '../utils/sound';

interface BubbleItem {
  id: number;
  text: string;
  isSignal: boolean;
  x: number;
  y: number;
}

const SIGNALS = [
  '📊 Audited Manifesto',
  '✅ Verified PU Info',
  '🔎 Primary Fact-Check',
  '📈 Real Budget Math',
  '🏛️ Track Record Data',
];

const NOISES = [
  '🚨 Share to 10 groups!!',
  '💀 Viral Rally Roast',
  '🔥 Angry X Quote-Tweet',
  '🗣️ Unverified Voice Note',
  '🚫 Tribal Outrage Bait',
];

interface MiniGameNoiseSwatterProps {
  onComplete: (result: { signalCaught: number; noiseTapped: number }) => void;
}

export const MiniGameNoiseSwatter: React.FC<MiniGameNoiseSwatterProps> = ({ onComplete }) => {
  const [started, setStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(11);
  const [bubbles, setBubbles] = useState<BubbleItem[]>([]);
  const [signalCaught, setSignalCaught] = useState(0);
  const [noiseTapped, setNoiseTapped] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!started) return;
    if (timeLeft <= 0) {
      sound.playReveal();
      const t = setTimeout(() => onComplete({ signalCaught, noiseTapped }), 450);
      return () => clearTimeout(t);
    }
    const timer = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [started, timeLeft, signalCaught, noiseTapped, onComplete]);

  useEffect(() => {
    if (!started || timeLeft <= 0) return;
    let nextId = 1;
    const spawn = () => {
      const isSignal = Math.random() > 0.48;
      const pool = isSignal ? SIGNALS : NOISES;
      const item: BubbleItem = {
        id: nextId++,
        text: pool[Math.floor(Math.random() * pool.length)],
        isSignal,
        x: 8 + Math.random() * 52,
        y: 10 + Math.random() * 70,
      };
      setBubbles((prev) => [...prev.slice(-4), item]);
    };
    spawn();
    const interval = setInterval(spawn, 820);
    return () => clearInterval(interval);
  }, [started, timeLeft]);

  const handleTapBubble = (b: BubbleItem) => {
    setBubbles((prev) => prev.filter((item) => item.id !== b.id));
    if (b.isSignal) {
      sound.playMessage();
      setSignalCaught((c) => c + 1);
      setStreak((s) => s + 1);
      setFeedback('+SIGNAL! 🎯');
    } else {
      sound.playAlert();
      setNoiseTapped((c) => c + 1);
      setStreak(0);
      setFeedback('BAITED BY NOISE! 🚨');
    }
    setTimeout(() => setFeedback(null), 500);
  };

  if (!started) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center gap-4 py-6 animate-pop-in">
        <div className="w-16 h-16 rounded-3xl bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-3xl animate-float">
          📡
        </div>
        <span className="px-3 py-1 rounded-full bg-[#FACC15] text-zinc-950 font-mono-hud text-[10px] font-extrabold uppercase tracking-widest">
          MINI-GAME 1 • DAY 2
        </span>
        <h2 className="font-display text-2xl font-extrabold text-white leading-tight">
          Catch the Signal.<br />Dodge the Timeline Noise!
        </h2>
        <p className="text-xs text-zinc-300 max-w-xs leading-relaxed">
          You have <strong className="text-[#FACC15]">11 seconds</strong>. Tap the{' '}
          <strong className="text-emerald-300">GREEN Verified Facts</strong> and DO NOT tap the{' '}
          <strong className="text-rose-400">RED Fake Forwards &amp; Outrage</strong>!
        </p>
        <button
          type="button"
          onClick={() => {
            sound.playTap();
            setStarted(true);
          }}
          className="w-full max-w-[260px] py-4 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-base uppercase tracking-wider shadow-[0_5px_0_#A16207] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer"
        >
          GO! START STORM ⚡
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-3 select-none">
      {/* Arcade Top Bar */}
      <div className="flex items-center justify-between px-3 py-2 rounded-2xl bg-black/60 border border-white/15">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#FACC15]" />
          <span className="font-mono-hud text-sm font-extrabold text-white">{timeLeft}s</span>
        </div>
        <div className="flex items-center gap-3 font-mono-hud text-xs font-bold">
          <span className="text-emerald-400">✅ {signalCaught}</span>
          <span className="text-rose-400">🚨 {noiseTapped}</span>
          {streak >= 2 && (
            <span className="px-2 py-0.5 rounded-full bg-[#FACC15] text-zinc-950 text-[10px] font-extrabold animate-pop-in">
              {streak}x STREAK
            </span>
          )}
        </div>
      </div>

      {/* Live Arcade Arena */}
      <div className="relative flex-1 min-h-[380px] rounded-3xl bg-gradient-to-b from-[#0E1813] to-[#070B09] border-2 border-white/15 overflow-hidden">
        {feedback && (
          <div className="absolute top-3 inset-x-0 text-center z-30 pointer-events-none">
            <span className="inline-block px-3 py-1 rounded-full bg-black/85 border border-white/20 font-display font-extrabold text-xs text-[#FACC15] animate-pop-in">
              {feedback}
            </span>
          </div>
        )}

        {bubbles.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => handleTapBubble(b)}
            style={{ left: `${b.x}%`, top: `${b.y}%` }}
            className={`absolute z-20 px-3 py-2.5 rounded-2xl font-bold text-xs shadow-xl border-2 animate-pop-in active:scale-90 transition-transform cursor-pointer whitespace-nowrap ${
              b.isSignal
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 hover:bg-emerald-500/40'
                : 'bg-rose-500/25 border-rose-400 text-rose-100 hover:bg-rose-500/40'
            }`}
          >
            {b.text}
          </button>
        ))}

        <div className="absolute bottom-3 inset-x-0 text-center pointer-events-none">
          <span className="inline-flex items-center gap-1 font-mono-hud text-[10px] text-zinc-400">
            <Sparkles className="w-3 h-3 text-emerald-400" />
            TAP GREEN FACTS ONLY — IGNORE RED NOISE!
          </span>
        </div>
      </div>
    </div>
  );
};
