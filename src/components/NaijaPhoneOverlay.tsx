import React, { useState } from 'react';
import {
  Briefcase,
  ChevronLeft,
  Compass,
  Fingerprint,
  Flame,
  MessageCircle,
  Sparkles,
  Vote,
  Wallet,
  X,
} from 'lucide-react';
import { BALLOT_OPTIONS } from '../data/ballotOptions';
import { CivicAxes, DecisionRecord, MentalAxes } from '../types/game';
import { sound } from '../utils/sound';

export interface PhoneThread {
  id: string;
  sender: string;
  tag: string;
  text: string;
  done: boolean;
  choices: {
    id: string;
    label: string;
    naira?: number;
    peace?: number;
    mental: Partial<MentalAxes>;
    civic: Partial<CivicAxes>;
    toast: string;
    choiceTag?: DecisionRecord['tag'];
  }[];
}

interface NaijaPhoneOverlayProps {
  initialScreen?: 'home' | 'chat' | 'hustle' | 'gist' | 'wallet' | 'ballot';
  timeStr: string;
  zoneLabel: string;
  naira: number;
  peace: number;
  hunger: number;
  threads: PhoneThread[];
  onResolveThread: (
    threadId: string,
    choice: PhoneThread['choices'][number]
  ) => void;
  onDoHustle: (title: string, pay: number, peaceCost: number, civicBoost?: boolean) => void;
  onOpenMap: () => void;
  onCommitBallot: (choiceId: 'd6p-c1' | 'd6p-c2' | 'd6p-c3' | 'd6p-c4' | 'd6p-c5') => void;
  onClose: () => void;
}

export const NaijaPhoneOverlay: React.FC<NaijaPhoneOverlayProps> = ({
  initialScreen = 'home',
  timeStr,
  zoneLabel,
  naira,
  peace,
  hunger,
  threads,
  onResolveThread,
  onDoHustle,
  onOpenMap,
  onCommitBallot,
  onClose,
}) => {
  const [screen, setScreen] = useState<'home' | 'chat' | 'hustle' | 'gist' | 'wallet' | 'ballot'>(
    initialScreen
  );
  const [selectedBallot, setSelectedBallot] = useState<
    'd6p-c1' | 'd6p-c2' | 'd6p-c3' | 'd6p-c4' | null
  >(null);
  const [holdPct, setHoldPct] = useState(0);
  const [holding, setHolding] = useState(false);

  React.useEffect(() => {
    if (!holding || !selectedBallot) return;
    const t = setInterval(() => {
      setHoldPct((p) => {
        if (p >= 100) {
          clearInterval(t);
          sound.playReveal();
          onCommitBallot(selectedBallot);
          return 100;
        }
        return p + 12;
      });
    }, 55);
    return () => clearInterval(t);
  }, [holding, selectedBallot, onCommitBallot]);

  const unread = threads.filter((t) => !t.done).length;

  const APPS = [
    {
      id: 'chat' as const,
      label: 'Messages',
      icon: <MessageCircle className="w-6 h-6" />,
      bg: 'from-emerald-500 to-teal-600',
      badge: unread,
    },
    {
      id: 'gist' as const,
      label: 'Gist / X',
      icon: <Flame className="w-6 h-6" />,
      bg: 'from-sky-500 to-indigo-600',
    },
    {
      id: 'hustle' as const,
      label: 'Hustles',
      icon: <Briefcase className="w-6 h-6" />,
      bg: 'from-amber-400 to-orange-500',
    },
    {
      id: 'wallet' as const,
      label: 'Naira Bank',
      icon: <Wallet className="w-6 h-6" />,
      bg: 'from-lime-500 to-emerald-600',
    },
    {
      id: 'map' as const,
      label: 'Naija Map',
      icon: <Compass className="w-6 h-6" />,
      bg: 'from-violet-500 to-purple-600',
    },
    {
      id: 'ballot' as const,
      label: 'Vote / Mirror',
      icon: <Vote className="w-6 h-6" />,
      bg: 'from-emerald-400 to-yellow-400',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 animate-fade-up">
      {/* Smartphone Frame with Dynamic Island */}
      <div className="w-full max-w-[385px] h-[84dvh] max-h-[720px] rounded-[40px] bg-gradient-to-b from-[#0E1814] via-[#0B120F] to-[#080C0A] border-[4px] border-white/20 shadow-[0_30px_90px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col relative">
        {/* Dynamic Island + Status Bar */}
        <div className="px-6 pt-3 pb-2 flex items-center justify-between">
          <span className="font-mono-hud text-[10px] font-bold text-zinc-300">{timeStr}</span>
          <div className="w-24 h-5 rounded-full bg-black border border-white/10 flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-zinc-200 cursor-pointer"
            aria-label="Close Phone"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Sub-screen Back Bar */}
        {screen !== 'home' && (
          <div className="px-4 py-2 border-b border-white/10 flex items-center justify-between bg-black/30">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setScreen('home');
              }}
              className="flex items-center gap-1 text-xs font-bold text-emerald-300 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Apps</span>
            </button>
            <span className="font-display text-xs font-bold text-white uppercase tracking-wider">
              {screen === 'chat'
                ? 'WhatsApp & DMs'
                : screen === 'hustle'
                ? 'Naija Hustles'
                : screen === 'gist'
                ? 'Gist / X Trends'
                : screen === 'wallet'
                ? 'Naira Wallet'
                : 'Polling Unit 014'}
            </span>
            <span className="w-10" />
          </div>
        )}

        {/* Phone Body */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {/* HOME WIDGET + APP ICON GRID */}
          {screen === 'home' && (
            <>
              <div className="text-center pt-1">
                <p className="font-display text-4xl font-bold text-white tracking-tight">
                  {timeStr.replace(/ (AM|PM)/, '')}
                </p>
                <p className="font-mono-hud text-[10px] text-emerald-300 uppercase tracking-widest mt-0.5">
                  ELECTION WEEK • {zoneLabel}
                </p>
              </div>

              {/* YOUR NEXT STEP Card (Vatar-inspired!) */}
              <div className="rounded-2xl bg-gradient-to-r from-emerald-500/20 to-[#FACC15]/15 border border-emerald-400/35 p-3.5 space-y-1.5">
                <p className="font-mono-hud text-[9.5px] font-extrabold text-[#FACC15] uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> YOUR NEXT STEP
                </p>
                <p className="text-xs font-bold text-white leading-snug">
                  {unread > 0
                    ? `You have ${unread} unread family & election messages in Messages.`
                    : 'Open Naija Map to visit Polling Unit 014 and unlock your Mirror Report!'}
                </p>
              </div>

              {/* 6-App Launcher Grid */}
              <div className="grid grid-cols-3 gap-3 pt-1">
                {APPS.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      if (app.id === 'map') {
                        onOpenMap();
                      } else {
                        setScreen(app.id);
                      }
                    }}
                    className="flex flex-col items-center gap-1.5 group cursor-pointer"
                  >
                    <div
                      className={`relative w-14 h-14 rounded-2xl bg-gradient-to-br ${app.bg} text-zinc-950 flex items-center justify-center shadow-lg group-hover:scale-105 active:scale-95 transition`}
                    >
                      {app.icon}
                      {app.badge !== undefined && app.badge > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white font-mono-hud text-[10px] font-extrabold flex items-center justify-center border-2 border-[#0B120F]">
                          {app.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-zinc-200">{app.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* MESSAGES APP */}
          {screen === 'chat' && (
            <div className="space-y-3">
              {threads.map((th) => (
                <div
                  key={th.id}
                  className={`rounded-2xl p-3.5 border space-y-2 ${
                    th.done
                      ? 'bg-white/[0.02] border-white/5 opacity-55'
                      : 'bg-[#13221C] border-emerald-400/30'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-emerald-300">{th.sender}</span>
                    <span className="font-mono-hud text-[9px] text-[#FACC15]">{th.tag}</span>
                  </div>
                  <p className="text-xs text-zinc-200 leading-relaxed">{th.text}</p>
                  {!th.done ? (
                    <div className="flex flex-wrap gap-1.5">
                      {th.choices.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            sound.playTap();
                            onResolveThread(th.id, c);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-[#FACC15] hover:text-zinc-950 text-[11px] font-bold text-white cursor-pointer transition"
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="font-mono-hud text-[9.5px] text-emerald-400">✓ Handled</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* HUSTLES APP */}
          {screen === 'hustle' && (
            <div className="space-y-2.5">
              {[
                { title: '💻 Remote Dev / Design Sprint', pay: 18000, peaceCost: 14 },
                { title: '🏪 Market Restock Quick Flip', pay: 12000, peaceCost: 8 },
                { title: '🤝 Local Community Volunteering', pay: 0, peaceCost: -10, civic: true },
              ].map((g) => (
                <button
                  key={g.title}
                  type="button"
                  onClick={() => {
                    sound.playMessage();
                    onDoHustle(g.title, g.pay, g.peaceCost, g.civic);
                    onClose();
                  }}
                  className="w-full p-3.5 rounded-2xl bg-white/[0.04] hover:bg-emerald-500/20 border border-white/10 flex items-center justify-between text-left cursor-pointer transition"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{g.title}</p>
                    <p className="font-mono-hud text-[9.5px] text-zinc-400 mt-0.5">
                      Peace {g.peaceCost > 0 ? `-${g.peaceCost}%` : `+${Math.abs(g.peaceCost)}%`}
                    </p>
                  </div>
                  <span className="font-mono-hud text-xs font-extrabold text-[#FACC15]">
                    {g.pay > 0 ? `+₦${g.pay.toLocaleString()}` : '+CIVIC'}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* GIST / X APP */}
          {screen === 'gist' && (
            <div className="space-y-2.5">
              {[
                {
                  handle: '@NaijaCivicData',
                  text: '📊 THREAD: Only 1 in 4 viral election clips on X actually quote a real manifesto number. Check primary sources before reposting!',
                },
                {
                  handle: '@StreetPulseNG',
                  text: '⛽ Fuel queues spotted in 5 zones today while palliative rice trucks roll into wards ahead of Saturday.',
                },
                {
                  handle: '@MentalHealthNG',
                  text: '🧠 Reminder: Doomscrolling election arguments at 2 AM raises cortisol without changing a single polling unit tally.',
                },
              ].map((p) => (
                <div key={p.handle} className="rounded-2xl bg-black/50 border border-white/10 p-3.5 space-y-1">
                  <p className="font-mono-hud text-[10px] font-bold text-sky-400">{p.handle}</p>
                  <p className="text-xs text-zinc-200 leading-relaxed">{p.text}</p>
                </div>
              ))}
            </div>
          )}

          {/* WALLET APP */}
          {screen === 'wallet' && (
            <div className="space-y-3">
              <div className="rounded-3xl bg-gradient-to-br from-emerald-600/30 to-black border border-emerald-400/40 p-5 text-center">
                <p className="font-mono-hud text-[10px] text-emerald-300 uppercase">AVAILABLE BALANCE</p>
                <p className="font-display text-4xl font-bold text-white mt-1">
                  ₦{naira.toLocaleString()}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
                  <p className="font-mono-hud text-[9.5px] text-zinc-400">PEACE / ENERGY</p>
                  <p className="font-display text-xl font-bold text-emerald-400">{peace}%</p>
                </div>
                <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
                  <p className="font-mono-hud text-[9.5px] text-zinc-400">HUNGER</p>
                  <p className="font-display text-xl font-bold text-[#FACC15]">{hunger}%</p>
                </div>
              </div>
            </div>
          )}

          {/* BALLOT / MIRROR APP */}
          {screen === 'ballot' && (
            <div className="space-y-3 select-none">
              <div className="grid grid-cols-2 gap-2">
                {BALLOT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      setSelectedBallot(opt.id);
                      setHoldPct(0);
                    }}
                    className={`p-3 rounded-2xl border-2 text-left cursor-pointer ${
                      selectedBallot === opt.id
                        ? 'border-[#FACC15] bg-[#FACC15]/20'
                        : 'border-white/10 bg-[#15221C]'
                    }`}
                  >
                    <span className="text-xl block mb-1">{opt.emoji}</span>
                    <p className="font-display text-xs font-bold text-white">{opt.title}</p>
                    <p className="text-[10px] text-zinc-400 mt-0.5">{opt.sub}</p>
                  </button>
                ))}
              </div>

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
                  if (holdPct < 100) setHoldPct(0);
                }}
                onPointerLeave={() => {
                  setHolding(false);
                  if (holdPct < 100) setHoldPct(0);
                }}
                className="relative w-full py-4 rounded-2xl bg-emerald-500 disabled:bg-white/10 disabled:text-zinc-500 text-zinc-950 font-display font-bold text-xs uppercase overflow-hidden cursor-pointer touch-none"
              >
                <div
                  className="absolute inset-y-0 left-0 bg-[#FACC15] transition-all duration-75"
                  style={{ width: `${holdPct}%` }}
                />
                <span className="relative z-10 flex items-center justify-center gap-2">
                  <Fingerprint className="w-5 h-5" />
                  <span>
                    {!selectedBallot
                      ? 'Pick a Leadership Style Above'
                      : holding
                      ? `INKING BALLOT... ${holdPct}%`
                      : 'HOLD THUMB TO STAMP & SEE MIRROR'}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playAlert();
                  onCommitBallot('d6p-c5');
                }}
                className="w-full py-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 font-mono-hud text-[11px] font-bold uppercase cursor-pointer"
              >
                🚷 Walk Out — Don’t Vote At All
              </button>
            </div>
          )}
        </div>

        {/* Home Indicator Bar */}
        <div className="py-2.5 flex justify-center">
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              if (screen === 'home') onClose();
              else setScreen('home');
            }}
            className="w-28 h-1.5 rounded-full bg-white/30 hover:bg-white/60 transition cursor-pointer"
            aria-label="Home bar"
          />
        </div>
      </div>
    </div>
  );
};
