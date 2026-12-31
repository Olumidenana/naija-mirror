import React from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { getUnlocks, readFriendChallenge } from '../utils/retention';
import { sound } from '../utils/sound';

interface TitleScreenProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onStartNewLife: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  soundEnabled,
  onToggleSound,
  onStartNewLife,
}) => {
  const unlocks = getUnlocks();
  const challenge = readFriendChallenge();

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#0A0E0C] flex flex-col justify-between select-none">
      {/* Full-Bleed Animated Afro-Comic Nigeria Background */}
      <img
        src="/art/hero-nigeria.jpg"
        alt="Nigeria Twilight Skyline"
        className="absolute inset-0 w-full h-full object-cover object-center animate-ken-burns opacity-75"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#070B09] via-[#070B09]/55 to-black/50" />

      {/* Top Wordmark + Sound */}
      <header className="relative z-10 max-w-xl w-full mx-auto px-6 pt-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-[#FACC15] flex items-center justify-center font-display font-extrabold text-zinc-950 text-lg shadow-lg">
            N
          </div>
          <span className="font-display text-lg font-bold tracking-wider text-white">
            NAIJA<span className="text-emerald-400">MIRROR</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className="p-2.5 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md border border-white/15 text-zinc-200 cursor-pointer"
          aria-label="Toggle sound"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-[#FACC15]" />
          ) : (
            <VolumeX className="w-4 h-4 text-zinc-500" />
          )}
        </button>
      </header>

      {/* Bottom-Anchored Cinematic Hero (Vatar Title Screen Aesthetic) */}
      <main className="relative z-10 max-w-xl w-full mx-auto px-6 pb-10 space-y-5 animate-fade-up">
        {challenge && (
          <div className="inline-block px-3.5 py-2 rounded-2xl bg-amber-500/20 backdrop-blur-md border border-[#FACC15]/50 text-xs text-white">
            🔥 <strong>{challenge.name}</strong> got{' '}
            <strong className="text-[#FACC15]">{challenge.archetype}</strong> ({challenge.shield}%
            Noise Shield) — your turn!
          </div>
        )}

        <div className="space-y-2.5">
          <p className="font-mono-hud text-[10px] font-extrabold tracking-[0.26em] uppercase text-[#FACC15]">
            🇳🇬 36 STATES + FCT • 3D LIFE &amp; ELECTION SIM
          </p>
          <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-white leading-[1.05]">
            Live your{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-[#FACC15]">
              Naija
            </span>{' '}
            story.
          </h1>
          <p className="text-sm sm:text-base text-zinc-200/90 leading-relaxed max-w-md">
            Step into a living Nigerian street through daily hustle, NEPA blackouts, and election
            propaganda—and discover what your real moves reveal about your{' '}
            <strong className="text-white">mind</strong> and your{' '}
            <strong className="text-[#FACC15]">vote</strong>.
          </p>
        </div>

        {/* Chamfered Signature CTA Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              sound.playReveal();
              onStartNewLife();
            }}
            className="flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-base tracking-wide shadow-[6px_6px_0_#10B981] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
          >
            <Play className="w-5 h-5 fill-zinc-950" />
            <span>Start a new life</span>
          </button>

          {unlocks.runs > 0 && (
            <span className="font-mono-hud text-[11px] font-bold text-emerald-300 text-center sm:text-left px-2">
              🏆 {unlocks.archetypes.length}/6 Mindsets Unlocked
            </span>
          )}
        </div>

        <p className="font-mono-hud text-[10px] text-zinc-400 pt-1">
          3D Cutaway Home • Real OpenStreetMap Nigeria Streets • Unfiltered Mirror Report
        </p>
      </main>
    </div>
  );
};
