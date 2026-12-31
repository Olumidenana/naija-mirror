import React, { useEffect, useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { sound } from '../utils/sound';

export interface BallotResult {
  palliativeChoice: 'grab-and-vote-mind' | 'refused' | 'grab-and-obey';
  ballotChoiceId: 'd6p-c1' | 'd6p-c2' | 'd6p-c3' | 'd6p-c4' | 'd6p-c5';
}

interface MiniGameBallotDropProps {
  onComplete: (result: BallotResult) => void;
}

const BALLOT_OPTIONS: {
  id: BallotResult['ballotChoiceId'];
  emoji: string;
  title: string;
  sub: string;
  color: string;
}[] = [
  {
    id: 'd6p-c1',
    emoji: '📐',
    title: 'Systems Technocrat',
    sub: 'Data, institutions & long-term math',
    color: 'border-emerald-400/50 bg-emerald-500/15',
  },
  {
    id: 'd6p-c2',
    emoji: '🤲',
    title: 'Grassroots Relief',
    sub: 'Immediate subsidies & street cushion',
    color: 'border-amber-400/50 bg-amber-500/15',
  },
  {
    id: 'd6p-c3',
    emoji: '⚡',
    title: 'Anti-System Disruptor',
    sub: 'Break the old cartel, fresh blood',
    color: 'border-sky-400/50 bg-sky-500/15',
  },
  {
    id: 'd6p-c4',
    emoji: '🛡️',
    title: 'Security Stronghand',
    sub: 'Order, discipline & tough command',
    color: 'border-rose-400/50 bg-rose-500/15',
  },
];

export const MiniGameBallotDrop: React.FC<MiniGameBallotDropProps> = ({ onComplete }) => {
  const [stage, setStage] = useState<'palliative' | 'booth'>('palliative');
  const [palliativeChoice, setPalliativeChoice] =
    useState<BallotResult['palliativeChoice']>('refused');
  const [bagPos, setBagPos] = useState({ x: 20, y: 30 });
  const [selectedBallot, setSelectedBallot] = useState<BallotResult['ballotChoiceId'] | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const [holding, setHolding] = useState(false);

  // Make the ₦10k + Rice bag bounce playfully around the street
  useEffect(() => {
    if (stage !== 'palliative') return;
    const interval = setInterval(() => {
      setBagPos({
        x: 10 + Math.random() * 48,
        y: 12 + Math.random() * 48,
      });
    }, 950);
    return () => clearInterval(interval);
  }, [stage]);

  // Hold-to-stamp thumbprint mechanic
  useEffect(() => {
    if (!holding || !selectedBallot) return;
    const interval = setInterval(() => {
      setHoldProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          sound.playReveal();
          onComplete({ palliativeChoice, ballotChoiceId: selectedBallot });
          return 100;
        }
        return prev + 12;
      });
    }, 60);
    return () => clearInterval(interval);
  }, [holding, selectedBallot, palliativeChoice, onComplete]);

  if (stage === 'palliative') {
    return (
      <div className="h-full flex flex-col gap-3 animate-pop-in select-none">
        <div className="text-center space-y-1">
          <span className="px-3 py-0.5 rounded-full bg-[#FACC15] text-zinc-950 font-mono-hud text-[10px] font-extrabold uppercase tracking-widest">
            ELECTION MORNING • 8:15 AM
          </span>
          <h2 className="font-display text-xl font-extrabold text-white">
            Ward Agent Waves ₦10k + 5kg Rice!
          </h2>
          <p className="text-xs text-zinc-300">
            Catch the bouncing bag to pocket it — OR walk past untouched!
          </p>
        </div>

        {/* Interactive Bouncing Palliative Arena */}
        <div className="relative flex-1 min-h-[250px] rounded-3xl border-2 border-[#FACC15]/40 overflow-hidden bg-black/50">
          <img
            src="/art/scene-polling.jpg"
            alt="Polling Unit"
            className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none"
          />
          <button
            type="button"
            onClick={() => {
              sound.playMessage();
              setPalliativeChoice('grab-and-vote-mind');
              setStage('booth');
            }}
            style={{
              left: `${bagPos.x}%`,
              top: `${bagPos.y}%`,
              transition: 'all 0.65s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
            className="absolute z-20 px-4 py-3 rounded-2xl bg-[#FACC15] text-zinc-950 font-display font-extrabold text-xs shadow-[0_6px_0_#A16207] border-2 border-white active:scale-90 cursor-pointer"
          >
            🍚 GRAB ₦10K + RICE!
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              setPalliativeChoice('refused');
              setStage('booth');
            }}
            className="py-3.5 px-3 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border-2 border-emerald-400/60 text-emerald-200 font-display font-extrabold text-xs uppercase cursor-pointer"
          >
            ✋ Walk Past (Unbuyable)
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playAlert();
              setPalliativeChoice('grab-and-obey');
              setStage('booth');
            }}
            className="py-3.5 px-3 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border-2 border-amber-400/60 text-amber-200 font-display font-extrabold text-xs uppercase cursor-pointer"
          >
            🍚 Collect &amp; Vote Their Way
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-3 animate-pop-in select-none">
      <div className="text-center space-y-1">
        <span className="px-3 py-0.5 rounded-full bg-emerald-400 text-zinc-950 font-mono-hud text-[10px] font-extrabold uppercase tracking-widest">
          🗳️ INSIDE THE BALLOT BOOTH
        </span>
        <h2 className="font-display text-xl font-extrabold text-white">
          Tap a Profile — Then HOLD to Stamp!
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {BALLOT_OPTIONS.map((opt) => {
          const active = selectedBallot === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                sound.playTap();
                setSelectedBallot(opt.id);
                setHoldProgress(0);
              }}
              className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                active
                  ? 'border-[#FACC15] bg-[#FACC15]/20 scale-[1.02]'
                  : `${opt.color} hover:border-white/40`
              }`}
            >
              <span className="text-xl block mb-1">{opt.emoji}</span>
              <p className="font-display text-xs font-extrabold text-white leading-tight">
                {opt.title}
              </p>
              <p className="text-[10px] text-zinc-300 mt-0.5 leading-snug">{opt.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Hold-to-Stamp Thumbprint Pad */}
      <button
        type="button"
        disabled={!selectedBallot}
        onPointerDown={() => {
          if (!selectedBallot) return;
          sound.playTap();
          setHolding(true);
        }}
        onPointerUp={() => {
          setHolding(false);
          if (holdProgress < 100) setHoldProgress(0);
        }}
        onPointerLeave={() => {
          setHolding(false);
          if (holdProgress < 100) setHoldProgress(0);
        }}
        className="relative w-full py-4 rounded-2xl bg-emerald-500 disabled:bg-white/10 disabled:text-zinc-500 text-zinc-950 font-display font-extrabold text-sm uppercase tracking-wider overflow-hidden shadow-[0_5px_0_#065F46] disabled:shadow-none cursor-pointer disabled:cursor-not-allowed touch-none"
      >
        <div
          className="absolute inset-y-0 left-0 bg-[#FACC15] transition-all duration-75"
          style={{ width: `${holdProgress}%` }}
        />
        <span className="relative z-10 flex items-center justify-center gap-2">
          <Fingerprint className="w-5 h-5" />
          <span>
            {!selectedBallot
              ? 'Select a Leadership Style Above'
              : holding
              ? `INKING BALLOT... ${holdProgress}%`
              : 'HOLD THUMB TO STAMP BALLOT'}
          </span>
        </span>
      </button>

      {/* Explicit Sit Out / Boycott Option */}
      <button
        type="button"
        onClick={() => {
          sound.playAlert();
          onComplete({ palliativeChoice, ballotChoiceId: 'd6p-c5' });
        }}
        className="w-full py-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 font-mono-hud text-[11px] font-bold uppercase tracking-wider cursor-pointer"
      >
        🚷 Walk Out — Don’t Vote At All
      </button>
    </div>
  );
};
