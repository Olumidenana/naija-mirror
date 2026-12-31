import React, { useState } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { NIGERIA_ZONES, PLAYER_HUSTLES } from '../data/zones';
import { NigeriaZone, PlayerHustle } from '../types/game';
import { getUnlocks, readFriendChallenge } from '../utils/retention';
import { sound } from '../utils/sound';

interface LandingScreenProps {
  onStart: (playerName: string, zone: NigeriaZone, hustles: PlayerHustle[]) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

const CONTENDERS = [
  {
    key: 'tech',
    label: 'TECHNOCRAT',
    color: 'text-emerald-300 border-emerald-400/50 bg-emerald-500/20',
    quote: '“Na hard math & systems go fix Naija — no be cruise.”',
  },
  {
    key: 'grass',
    label: 'GRASSROOTS',
    color: 'text-amber-300 border-amber-400/50 bg-amber-500/20',
    quote: '“People must chop today before any 5-year theory!”',
  },
  {
    key: 'disrupt',
    label: 'DISRUPTOR',
    color: 'text-sky-300 border-sky-400/50 bg-sky-500/20',
    quote: '“Scatter the old cartel. Fresh blood or nothing.”',
  },
  {
    key: 'strong',
    label: 'STRONGHAND',
    color: 'text-rose-300 border-rose-400/50 bg-rose-500/20',
    quote: '“Order & security first — everything else follows.”',
  },
];

const TICKER_ITEMS = [
  '⚡ NEPA JUST BLINKED TWICE',
  '🚌 TRANSPORT FARE JUMPED 40%',
  '📲 UNCLE FEMI FORWARDED A 4-MIN VOICE NOTE',
  '🔥 X TIMELINE IS ON FIRE',
  '🗳️ WILL YOU ACTUALLY VOTE OR SIT OUT?',
  '💸 COUSIN CHIDI NEEDS ₦85K URGENTLY',
];

export const LandingScreen: React.FC<LandingScreenProps> = ({
  onStart,
  soundEnabled,
  onToggleSound,
}) => {
  const [name, setName] = useState('');
  const [zone, setZone] = useState<NigeriaZone>('nc');
  const [hustles, setHustles] = useState<PlayerHustle[]>([]);
  const [activeContender, setActiveContender] = useState(0);
  const unlocks = getUnlocks();
  const challenge = readFriendChallenge();

  const toggleHustle = (id: PlayerHustle) => {
    sound.playTap();
    setHustles((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart(name.trim() || 'Citizen', zone, hustles);
  };

  return (
    <div className="min-h-[100dvh] bg-lagos-stage flex items-center justify-center sm:py-5 sm:px-4">
      {/* Mobile-First Game Shell */}
      <div className="w-full max-w-[440px] min-h-[100dvh] sm:min-h-[820px] sm:rounded-[34px] bg-[#0B100D] sm:border-[3px] sm:border-white/15 shadow-[0_25px_90px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col relative">
        {/* Live Naija Street Gist Ticker */}
        <div className="bg-[#FACC15] text-zinc-950 py-1.5 overflow-hidden border-b-2 border-black shrink-0">
          <div className="animate-ticker font-mono-hud text-[10px] font-extrabold tracking-wider uppercase">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
              <span key={idx} className="mx-4 whitespace-nowrap">
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* Animated Hero Key Art Banner (Ken Burns Motion) */}
        <div className="relative h-48 sm:h-52 w-full overflow-hidden shrink-0">
          <img
            src="/art/hero-nigeria.jpg"
            alt="Nigeria Afro-Comic Twilight Skyline"
            className="w-full h-full object-cover object-center animate-ken-burns"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B100D] via-[#0B100D]/40 to-black/50" />

          {/* Floating Top Controls */}
          <div className="absolute top-3 inset-x-4 flex items-center justify-between">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-emerald-400/40">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono-hud text-[10px] font-bold tracking-widest uppercase text-emerald-300">
                NIGERIA • 36 STATES + FCT
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleSound}
              className="p-2 rounded-xl bg-black/70 backdrop-blur-md border border-white/15 text-zinc-200 transition cursor-pointer"
              aria-label="Toggle sound"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#FACC15]" />
              ) : (
                <VolumeX className="w-4 h-4 text-zinc-500" />
              )}
            </button>
          </div>

          {/* Game Title Lockup over Animated Art */}
          <div className="absolute bottom-2.5 inset-x-4 text-center">
            <p className="font-mono-hud text-[10px] font-extrabold tracking-[0.22em] text-[#FACC15] uppercase drop-shadow">
              NO FILTER • JUST NAIJA RECEIPTS
            </p>
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-white leading-none drop-shadow-[0_4px_14px_rgba(0,0,0,0.9)]">
              NAIJA <span className="text-emerald-400">MIRROR</span>
            </h1>
          </div>
        </div>

        {/* Main Body */}
        <div className="px-4 pt-2 pb-5 flex-1 flex flex-col justify-between gap-3">
          {/* Friend Dare Banner (when opened via a shared challenge link) */}
          {challenge && (
            <div className="rounded-2xl bg-amber-500/15 border border-[#FACC15]/50 px-3.5 py-2.5 text-center animate-pop-in">
              <p className="font-mono-hud text-[9.5px] font-extrabold uppercase tracking-wider text-[#FACC15]">
                🔥 FRIEND DARE FROM {challenge.name}
              </p>
              <p className="text-xs text-white mt-0.5">
                They got <strong>{challenge.archetype}</strong> ({challenge.shield}% Noise Shield).
                Think you can top that?
              </p>
            </div>
          )}

          {/* Collectible Archetype Dex Pill (for returning players) */}
          {unlocks.runs > 0 && (
            <div className="flex items-center justify-center gap-2 py-1 px-3 rounded-full bg-emerald-500/10 border border-emerald-400/30 self-center">
              <span className="font-mono-hud text-[10px] font-bold text-emerald-300">
                🏆 {unlocks.archetypes.length}/6 MINDSETS UNLOCKED • RUN #{unlocks.runs + 1}
              </span>
            </div>
          )}

          {/* Interactive Candidate Toons Showcase */}
          <div className="rounded-2xl bg-[#111915] border border-white/15 overflow-hidden shadow-lg">
            <div className="relative h-32 w-full overflow-hidden">
              <img
                src="/art/ballot-mirror.jpg"
                alt="Aso Rock and Nigerian Presidential Ballot Mirror"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111915] via-transparent to-transparent" />
              <span className="absolute top-2 left-2.5 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-sm border border-[#FACC15]/40 font-mono-hud text-[9px] font-extrabold tracking-widest uppercase text-[#FACC15]">
                4 LEADERSHIP STYLES • TAP TO PEEK
              </span>
            </div>

            {/* Interactive 4-Contender Tabs */}
            <div className="grid grid-cols-4 gap-1 px-2 pt-2 bg-[#0E1511] border-t border-white/10">
              {CONTENDERS.map((c, idx) => {
                const isSelected = idx === activeContender;
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      setActiveContender(idx);
                    }}
                    className={`py-1.5 rounded-lg font-mono-hud text-[8.5px] font-extrabold border transition cursor-pointer ${
                      isSelected
                        ? c.color
                        : 'border-transparent text-zinc-400 hover:text-white bg-white/[0.03]'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
            <p
              key={activeContender}
              className="animate-fade-up text-center text-[11px] text-zinc-200 italic px-3 py-2 bg-[#0E1511]"
            >
              {CONTENDERS[activeContender].quote}
            </p>
          </div>

          {/* Punchy Viral Hook */}
          <p className="text-center text-xs text-zinc-300 leading-relaxed px-1">
            No boring quiz. <strong className="text-white">Swipe fast Naija cards + play 3 live mini-games</strong>{' '}
            (dodge fake news, survive NEPA chaos, face the ₦10k palliative)—and let your{' '}
            <strong className="text-[#FACC15]">real instincts</strong> speak.
          </p>

          {/* Region Selector + Name + Play CTA */}
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <div className="space-y-1.5">
              <p className="font-mono-hud text-[10px] font-bold uppercase tracking-widest text-zinc-400 text-center">
                Pick Your Zone
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {NIGERIA_ZONES.map((z) => {
                  const active = z.id === zone;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setZone(z.id);
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                          : 'bg-white/[0.04] border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {z.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="font-mono-hud text-[10px] font-bold uppercase tracking-widest text-zinc-400 text-center">
                Your Hustle(s) — pick all that apply (optional)
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {PLAYER_HUSTLES.map((h) => {
                  const active = hustles.includes(h.id);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => toggleHustle(h.id)}
                      className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                        active
                          ? 'bg-amber-500/20 border-[#FACC15] text-[#FACC15]'
                          : 'bg-white/[0.04] border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      <span>{h.emoji}</span>
                      <span>{h.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <input
              type="text"
              maxLength={22}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Drop your nickname (optional)..."
              className="w-full px-4 py-3 rounded-2xl bg-black/65 border-2 border-white/10 text-white text-sm font-medium placeholder:text-zinc-500 focus:outline-none focus:border-[#FACC15] transition text-center"
            />

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2.5 py-4 px-6 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-base tracking-wide uppercase shadow-[0_5px_0_#A16207] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer"
            >
              <Play className="w-5 h-5 fill-zinc-950" />
              <span>Play Naija Mirror</span>
            </button>
          </form>

          <p className="font-mono-hud text-[9.5px] text-zinc-500 text-center">
            2 MINS • SWIPE CARDS + 3 LIVE MINI-GAMES • 6 UNLOCKABLE ENDINGS
          </p>
        </div>
      </div>
    </div>
  );
};
