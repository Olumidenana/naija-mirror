import React, { useEffect, useState } from 'react';
import {
  Compass,
  Home,
  MapPin,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import { CivicAxes, DecisionRecord, MentalAxes, NigeriaZone } from '../types/game';
import { getZoneProfile } from '../data/zones';
import { REGIONAL_LIVE_EVENTS } from '../data/regionalEvents';
import { RealLocationCoords } from '../game3d/osmTo3D';
import { WorldHotspot } from '../game3d/buildWorld';
import { EncounterOutcome, WorldEncounterModal } from './WorldEncounterModal';
import { sound } from '../utils/sound';

export type SceneId =
  | 'apartment'
  | 'street'
  | 'checkpoint'
  | 'plaza'
  | 'palliative'
  | 'airport'
  | 'polling';

interface ScenePin {
  id: string;
  label: string;
  emoji: string;
  x: number; // % from left
  y: number; // % from top
  action: () => void;
  highlight?: boolean;
}

interface SpiderVerseLifeViewProps {
  playerName: string;
  zone: NigeriaZone;
  realCoords: RealLocationCoords | null;
  naira: number;
  peace: number;
  dayCount: number;
  unreadCount: number;
  completedSpots: string[];
  onApplyAction: (
    deltas: { naira?: number; peace?: number; hunger?: number },
    m: Partial<MentalAxes>,
    c: Partial<CivicAxes>,
    rec?: DecisionRecord,
    spotId?: string
  ) => void;
  onOpenPhone: (tab: 'home' | 'chat' | 'ballot') => void;
  onOpenMap: () => void;
  onOpenLiveMirror: () => void;
  onCommitBallot: (choiceId: 'd6p-c1' | 'd6p-c2' | 'd6p-c3' | 'd6p-c4' | 'd6p-c5') => void;
}

export const SpiderVerseLifeView: React.FC<SpiderVerseLifeViewProps> = ({
  playerName,
  zone,
  realCoords,
  naira,
  peace,
  dayCount,
  unreadCount,
  completedSpots,
  onApplyAction,
  onOpenPhone,
  onOpenMap,
  onOpenLiveMirror,
  onCommitBallot,
}) => {
  const [scene, setScene] = useState<SceneId>('apartment');
  const [nepaOff, setNepaOff] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [toast, setToast] = useState<string | null>(
    'Welcome home! Tap glowing spots on the artwork to live your Nigerian day.'
  );
  const [activeEncounter, setActiveEncounter] = useState<WorldHotspot | null>(null);
  const [vehicleMode, setVehicleMode] = useState<'car' | 'okada' | null>(null);
  const [activeTask, setActiveTask] = useState<{
    emoji: string;
    label: string;
    secondsLeft: number;
    totalSeconds: number;
  } | null>(null);

  const zoneProfile = getZoneProfile(zone);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3400);
  };

  /** Lagos Life-style automatic character action & travel countdown! */
  const runTimedAction = (
    emoji: string,
    label: string,
    durationSec: number,
    onDone: () => void
  ) => {
    if (activeTask) return;
    sound.playTap();
    setActiveTask({ emoji, label, secondsLeft: durationSec, totalSeconds: durationSec });
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsedSec = (Date.now() - start) / 1000;
      const rem = Math.max(0, durationSec - elapsedSec);
      if (rem <= 0.05) {
        clearInterval(interval);
        setActiveTask(null);
        onDone();
      } else {
        setActiveTask({ emoji, label, secondsLeft: rem, totalSeconds: durationSec });
      }
    }, 60);
  };

  // Simultaneous State-by-State Regional Nigerian Happenings!
  useEffect(() => {
    const events = REGIONAL_LIVE_EVENTS[zone] ?? REGIONAL_LIVE_EVENTS.sw;
    let idx = 0;
    const timer = setInterval(() => {
      if (activeEncounter) return;
      const ev = events[idx % events.length];
      idx++;
      showToast(ev.msg);
      if (ev.effect === 'nepa-off') {
        setNepaOff(true);
        onApplyAction({ peace: -3 }, { mentalResilience: -2 }, {});
        sound.playAlert();
      } else if (ev.effect === 'nepa-on') {
        setNepaOff(false);
        onApplyAction({ peace: 2 }, {}, {});
        sound.playMessage();
      } else if (ev.effect === 'alert') {
        onApplyAction({ peace: -2 }, {}, { institutionalTrust: -2 });
        sound.playAlert();
      }
    }, 18000);
    return () => clearInterval(timer);
  }, [zone, activeEncounter]);

  const openModalSpot = (
    id: WorldHotspot['id'],
    label: string,
    emoji: string,
    subtitle: string
  ) => {
    sound.playTap();
    setActiveEncounter({
      id,
      label,
      emoji,
      subtitle,
      x: 0,
      z: 0,
      radius: 1,
      beacon: null as unknown as WorldHotspot['beacon'],
    });
  };

  const handleEncounterComplete = (outcome: EncounterOutcome) => {
    onApplyAction(
      {
        peace: outcome.impact.visible.energy ?? 0,
        naira: (outcome.impact.visible.naira ?? 0) * 500,
      },
      outcome.impact.mental,
      outcome.impact.civic,
      {
        scenarioId: outcome.scenarioId,
        choiceId: outcome.choiceId,
        choiceLabel: outcome.choiceLabel,
        durationMs: 4200,
        tag: outcome.tag,
      },
      outcome.hotspotId
    );
    setActiveEncounter(null);
    showToast(outcome.toast);
    if (outcome.finishGame) {
      setTimeout(() => {
        onCommitBallot(
          outcome.choiceId as 'd6p-c1' | 'd6p-c2' | 'd6p-c3' | 'd6p-c4' | 'd6p-c5'
        );
      }, 450);
    }
  };

  // Current Full-Bleed Spider-Verse / Afro-Comic Artwork per Location
  const sceneMeta: Record<SceneId, { img: string; title: string; subtitle: string }> = {
    apartment: {
      img: nepaOff ? '/art/scene-nepa.jpg' : '/art/sv-apartment.jpg',
      title: `${playerName}'s Apartment`,
      subtitle: nepaOff
        ? '⚡ NEPA just took light — protect your peace or hustle on inverter'
        : `☀️ Morning in ${realCoords?.label ?? zoneProfile.shortLabel}`,
    },
    street: {
      img: '/art/sv-street.jpg',
      title: `${realCoords?.label ?? zoneProfile.shortLabel} Avenue`,
      subtitle: vehicleMode === 'car'
        ? '🚗 Cruising in AC Rental Sedan — tap any destination!'
        : vehicleMode === 'okada'
        ? '🏍️ Weaving through traffic on Okada — tap any destination!'
        : 'Bustling Nigerian avenue — tap where you want to head next!',
    },
    checkpoint: {
      img: '/art/sv-checkpoint.jpg',
      title: 'East Road Police Checkpoint',
      subtitle: 'Flashing patrol van ahead — handle the officer your way',
    },
    plaza: {
      img: '/art/sv-plaza.jpg',
      title: 'Naija Commercial Plaza',
      subtitle: 'Banking queue, Tech Hub hustle & 3-Floor Elevator',
    },
    palliative: {
      img: '/art/sv-palliative.jpg',
      title: 'Election-Week Palliative Canopy',
      subtitle: 'Crowd gathering around ₦10,000 + 5kg rice sacks',
    },
    airport: {
      img: '/art/sv-airport.jpg',
      title: 'Nigerian International Airport',
      subtitle: 'Domestic flights across Nigeria & International Japa Gate',
    },
    polling: {
      img: '/art/scene-polling.jpg',
      title: 'Polling Unit 014',
      subtitle: 'Stamp your true Presidential Ballot — or walk out to boycott',
    },
  };

  // Interactive Glowing Hotspots pinned directly onto each Spider-Verse Scene!
  const pinsByScene: Record<SceneId, ScenePin[]> = {
    apartment: [
      {
        id: 'laptop',
        emoji: '💻',
        label: 'Hustle (+₦10k)',
        x: 24,
        y: 56,
        action: () =>
          runTimedAction('💻', 'Shipping remote hustle on laptop...', 3, () => {
            sound.playMessage();
            onApplyAction(
              { naira: 10000, peace: -8 },
              { agency: 8, mentalResilience: -4 },
              {},
              {
                scenarioId: 'home-hustle',
                choiceId: 'home-laptop',
                choiceLabel: 'Shipped remote hustle from apartment (+₦10k)',
                durationMs: 3000,
              }
            );
            showToast('💰 +₦10,000 landed! Slight mental battery drain (-8 Peace).');
          }),
      },
      {
        id: 'rest',
        emoji: '🛋️',
        label: 'Rest & Breathe (+14 Peace)',
        x: 56,
        y: 66,
        action: () =>
          runTimedAction('🛋️', 'Resting & decompressing...', 2.5, () => {
            sound.playMessage();
            onApplyAction({ peace: 14 }, { mentalResilience: 10, boundaries: 6 }, {});
            showToast('🧘‍♂️ Deep breath. Nervous system restored (+14 Peace).');
          }),
      },
      {
        id: 'nepa-survive',
        emoji: '⚡',
        label: nepaOff ? 'NEPA Survival Test' : 'Check Power Grid',
        x: 78,
        y: 36,
        action: () =>
          openModalSpot(
            'apartment',
            'NEPA Blackout Survival',
            '⚡',
            'Protect your nervous system or hustle in the dark'
          ),
      },
      {
        id: 'go-street',
        emoji: '🚪',
        label: 'Step Out to Street',
        x: 78,
        y: 68,
        highlight: true,
        action: () =>
          runTimedAction('🚪', 'Walking out your front door...', 1.5, () => {
            sound.playReveal();
            setScene('street');
            showToast(`🏙️ Stepped out onto ${realCoords?.label ?? zoneProfile.shortLabel}!`);
          }),
      },
    ],
    street: [
      {
        id: 'bus-park',
        emoji: '🚌',
        label: 'Danfo / Bus Park',
        x: 20,
        y: 64,
        highlight: !completedSpots.includes('bus-park'),
        action: () =>
          openModalSpot('bus-park', 'Bus Park Debate & Interstate Travel', '🚌', 'Morning street commute'),
      },
      {
        id: 'ride-toggle',
        emoji: vehicleMode === 'car' ? '🏍️' : '🚗',
        label: vehicleMode === 'car' ? 'Switch to Okada (-₦300)' : 'Hire Bolt Sedan (-₦8k)',
        x: 52,
        y: 72,
        action: () => {
          sound.playHorn();
          if (vehicleMode === 'car') {
            onApplyAction({ naira: -300 }, {}, {});
            setVehicleMode('okada');
            showToast('🏍️ Hopped on an Okada (-₦300)! Fast lane unlocked.');
          } else if (naira >= 8000) {
            onApplyAction({ naira: -8000, peace: 8 }, {}, {});
            setVehicleMode('car');
            showToast('🚗 Hired AC Silver Sedan (-₦8,000 • +8 Peace)!');
          } else {
            showToast('💸 Need ₦8,000 for Bolt Sedan — hustle on Phone or Laptop first!');
          }
        },
      },
      {
        id: 'checkpoint-go',
        emoji: '🚨',
        label: 'Police Checkpoint',
        x: 82,
        y: 56,
        highlight: completedSpots.includes('bus-park') && !completedSpots.includes('police-checkpoint'),
        action: () =>
          runTimedAction(
            vehicleMode === 'car' ? '🚗' : vehicleMode === 'okada' ? '🏍️' : '🚶',
            'Heading to East Road Checkpoint...',
            vehicleMode ? 1.8 : 2.6,
            () => {
              sound.playAlert();
              setScene('checkpoint');
              openModalSpot(
                'police-checkpoint',
                'Police Checkpoint',
                '🚨',
                'Handle the Nigerian roadblock your way'
              );
            }
          ),
      },
      {
        id: 'plaza-go',
        emoji: '🏢',
        label: 'Enter Naija Plaza',
        x: 74,
        y: 34,
        highlight: completedSpots.includes('police-checkpoint') && !completedSpots.includes('plaza-tower'),
        action: () =>
          runTimedAction(
            vehicleMode === 'car' ? '🚗' : vehicleMode === 'okada' ? '🏍️' : '🚶',
            'Traveling to Naija Plaza...',
            vehicleMode ? 1.8 : 2.6,
            () => {
              sound.playTap();
              setScene('plaza');
              openModalSpot(
                'plaza-tower',
                'Naija Plaza & Elevator',
                '🏢',
                '1F Bank Queue • 2F Tech Hustle (+₦15k) • 3F NEPA Elevator'
              );
            }
          ),
      },
      {
        id: 'gist-go',
        emoji: '📺',
        label: 'Gist Square (News)',
        x: 44,
        y: 36,
        action: () =>
          openModalSpot('gist-square', 'Gist Square Noise Storm', '📺', 'Catch verified facts, dodge fake news'),
      },
      {
        id: 'palliative-go',
        emoji: '🍚',
        label: 'Palliative Canopy',
        x: 24,
        y: 42,
        action: () =>
          runTimedAction('🚶', 'Walking through crowd to Palliative Canopy...', 2.2, () => {
            sound.playTap();
            setScene('palliative');
            openModalSpot('palliative', 'Palliative Canopy', '🍚', '₦10,000 + 5kg rice bag temptation');
          }),
      },
      {
        id: 'airport-go',
        emoji: '✈️',
        label: 'Airport & Japa Gate',
        x: 16,
        y: 26,
        action: () =>
          runTimedAction(
            vehicleMode === 'car' ? '🚗' : '🚕',
            'Heading to International Airport Terminal...',
            2.4,
            () => {
              sound.playReveal();
              setScene('airport');
              openModalSpot('airport-terminal', 'Nigerian Airport Terminal', '✈️', 'Fly interstate or face the Japa Gate');
            }
          ),
      },
      {
        id: 'polling-go',
        emoji: '🗳️',
        label: 'Polling Unit 014',
        x: 84,
        y: 74,
        highlight: completedSpots.length >= 3,
        action: () =>
          runTimedAction('🚶', 'Walking to Polling Unit 014 queue...', 2.2, () => {
            sound.playReveal();
            setScene('polling');
            openModalSpot('polling-unit', 'Polling Unit 014', '🗳️', 'Vote or Walk Out → Unlock Mirror');
          }),
      },
    ],
    checkpoint: [
      {
        id: 'talk-officer',
        emoji: '🚨',
        label: 'Respond to Officer',
        x: 52,
        y: 52,
        highlight: true,
        action: () =>
          openModalSpot('police-checkpoint', 'Police Checkpoint', '🚨', 'Papers or anything for the boys?'),
      },
      {
        id: 'back-street',
        emoji: '🏙️',
        label: 'Back to Main Avenue',
        x: 20,
        y: 72,
        action: () => {
          sound.playTap();
          setScene('street');
        },
      },
    ],
    plaza: [
      {
        id: 'ride-elevator',
        emoji: '🛗',
        label: 'Use 3-Floor Elevator',
        x: 50,
        y: 48,
        highlight: true,
        action: () =>
          openModalSpot('plaza-tower', 'Naija Plaza & Elevator', '🏢', '1F Bank • 2F Tech Hub • 3F Roof'),
      },
      {
        id: 'back-street',
        emoji: '🚪',
        label: 'Exit to Street',
        x: 20,
        y: 72,
        action: () => {
          sound.playTap();
          setScene('street');
        },
      },
    ],
    palliative: [
      {
        id: 'face-agent',
        emoji: '🍚',
        label: 'Talk to Ward Agent',
        x: 54,
        y: 54,
        highlight: true,
        action: () => openModalSpot('palliative', 'Palliative Canopy', '🍚', '₦10,000 + 5kg rice'),
      },
      {
        id: 'back-street',
        emoji: '🏙️',
        label: 'Walk Back to Avenue',
        x: 20,
        y: 72,
        action: () => {
          sound.playTap();
          setScene('street');
        },
      },
    ],
    airport: [
      {
        id: 'boarding-desk',
        emoji: '✈️',
        label: 'Flights & Japa Gate',
        x: 54,
        y: 50,
        highlight: true,
        action: () =>
          openModalSpot('airport-terminal', 'Nigerian Airport Terminal', '✈️', 'Domestic Flights or Japa Gate'),
      },
      {
        id: 'back-street',
        emoji: '🏙️',
        label: 'Exit Airport to City',
        x: 20,
        y: 72,
        action: () => {
          sound.playTap();
          setScene('street');
        },
      },
    ],
    polling: [
      {
        id: 'stamp-ballot',
        emoji: '🗳️',
        label: 'Step Up to Ballot Box',
        x: 52,
        y: 52,
        highlight: true,
        action: () =>
          openModalSpot('polling-unit', 'Polling Unit 014', '🗳️', 'Vote or Walk Out → Unlock Mirror'),
      },
      {
        id: 'back-street',
        emoji: '🏙️',
        label: 'Back to Street',
        x: 20,
        y: 72,
        action: () => {
          sound.playTap();
          setScene('street');
        },
      },
    ],
  };

  const currentMeta = sceneMeta[scene];
  const currentPins = pinsByScene[scene];

  return (
    <div
      onMouseMove={(e) => {
        const nx = (e.clientX / window.innerWidth - 0.5) * -18;
        const ny = (e.clientY / window.innerHeight - 0.5) * -12;
        setParallax({ x: nx, y: ny });
      }}
      className="relative w-screen h-[100dvh] overflow-hidden bg-[#0A0E0C] select-none"
    >
      {/* Full-Bleed Spider-Verse / Afro-Comic Panoramic Scene with Smooth 2.5D Parallax! */}
      <div
        style={{
          transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.06)`,
        }}
        className="absolute inset-0 transition-transform duration-300 ease-out"
      >
        <img
          src={currentMeta.img}
          alt={currentMeta.title}
          className={`w-full h-full object-cover transition-all duration-500 ${
            nepaOff && scene !== 'apartment' ? 'brightness-65 contrast-115' : 'brightness-95'
          }`}
        />
        {/* Subtle Spider-Verse Halftone Vignette for Readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/65" />
      </div>

      {/* CLEAN LAGOS LIFE MINIMAL SOFT-WHITE TOP BAR */}
      <header className="absolute top-3 inset-x-3 z-30 flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/94 text-slate-900 shadow-lg border border-white">
          <span className="font-display text-xs font-extrabold">Day {dayCount}</span>
          <span className="text-emerald-600 font-mono-hud text-[10.5px] font-bold">
            🔋 {peace}%
          </span>
        </div>

        <div className="pointer-events-auto hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/94 text-slate-900 shadow-lg border border-white">
          <MapPin className="w-3.5 h-3.5 text-emerald-600" />
          <span className="font-display text-xs font-extrabold">{currentMeta.title}</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              setNepaOff((n) => !n);
              showToast(!nepaOff ? '⚡ NEPA TOOK LIGHT!' : '💡 UP NEPA!!');
            }}
            className={`px-2.5 py-2 rounded-full shadow-lg border font-mono-hud text-[10px] font-extrabold cursor-pointer transition ${
              nepaOff
                ? 'bg-[#FACC15] text-slate-950 border-amber-400'
                : 'bg-white/94 text-slate-800 border-white'
            }`}
            title="Toggle NEPA Grid"
          >
            <Zap className="w-3.5 h-3.5 inline mr-0.5" />
            {nepaOff ? 'UP NEPA' : 'NEPA'}
          </button>

          <div className="px-3.5 py-2 rounded-full bg-white/94 text-slate-900 shadow-lg border border-white font-display text-xs font-extrabold">
            ₦{naira.toLocaleString()}
          </div>
        </div>
      </header>

      {/* Scene Subtitle Banner */}
      <div className="absolute top-[62px] inset-x-4 z-20 flex justify-center pointer-events-none">
        <div className="px-3.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white/95 text-center shadow">
          {currentMeta.subtitle}
        </div>
      </div>

      {/* Live Toast */}
      {toast && (
        <div className="absolute top-[98px] inset-x-4 z-30 flex justify-center pointer-events-none">
          <div className="animate-pop-in px-4 py-2 rounded-2xl bg-[#0D1511]/92 border-2 border-[#FACC15]/70 text-xs font-bold text-[#FACC15] shadow-2xl text-center max-w-md">
            {toast}
          </div>
        </div>
      )}

      {/* LAGOS LIFE LIVE ACTION & TRAVEL COUNTDOWN OVERLAY */}
      {activeTask && (
        <div className="absolute inset-0 z-40 flex items-center justify-center p-5 pointer-events-none">
          <div className="animate-pop-in w-full max-w-xs rounded-3xl bg-white/95 backdrop-blur-md border-2 border-white shadow-[0_18px_50px_rgba(0,0,0,0.45)] p-4 space-y-2.5 text-center">
            <div className="flex items-center justify-between">
              <span className="text-2xl animate-bounce">{activeTask.emoji}</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-mono-hud text-xs font-extrabold">
                {Math.ceil(activeTask.secondsLeft)}s
              </span>
            </div>
            <p className="font-display text-sm font-extrabold text-slate-900 text-left">
              {activeTask.label}
            </p>
            <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-75"
                style={{
                  width: `${Math.min(
                    100,
                    ((activeTask.totalSeconds - activeTask.secondsLeft) / activeTask.totalSeconds) * 100
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Interactive Glowing Hotspots Pinned Directly Onto the Spider-Verse Scene! */}
      {!activeEncounter && !activeTask &&
        currentPins.map((pin) => (
          <button
            key={pin.id}
            type="button"
            onClick={pin.action}
            style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 group flex items-center gap-1.5 px-3 py-2 rounded-full font-display text-xs font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.55)] border-2 transition-all hover:scale-105 active:scale-95 cursor-pointer ${
              pin.highlight
                ? 'bg-[#FACC15] text-slate-950 border-white animate-bounce'
                : 'bg-white/92 hover:bg-[#FACC15] text-slate-900 border-white'
            }`}
          >
            <span className="text-sm">{pin.emoji}</span>
            <span className="whitespace-nowrap">{pin.label}</span>
          </button>
        ))}

      {/* Low-Naira Hustle Reminder */}
      {naira < 1500 && !activeEncounter && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-30">
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onOpenPhone('home');
            }}
            className="animate-pop-in px-3.5 py-2 rounded-full bg-rose-500 text-white font-mono-hud text-[10px] font-extrabold uppercase border-2 border-white shadow-xl cursor-pointer"
          >
            💸 Low Naira! Open 📱 Phone → Hustles
          </button>
        </div>
      )}

      {/* CLEAN LAGOS LIFE BOTTOM DOCK (Home · Street · Map · Phone · Live Mirror!) */}
      <nav className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2 py-1.5 rounded-full bg-white/95 backdrop-blur-md shadow-[0_10px_35px_rgba(0,0,0,0.45)] border border-white max-w-[96vw]">
        <button
          type="button"
          onClick={() => {
            sound.playTap();
            setActiveEncounter(null);
            setScene('apartment');
          }}
          className={`flex items-center gap-1 px-3 py-2 rounded-full font-display text-xs font-extrabold cursor-pointer transition ${
            scene === 'apartment' ? 'bg-emerald-100 text-emerald-800' : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playTap();
            setActiveEncounter(null);
            setScene('street');
          }}
          className={`flex items-center gap-1 px-3 py-2 rounded-full font-display text-xs font-extrabold cursor-pointer transition ${
            scene !== 'apartment' ? 'bg-amber-100 text-amber-800' : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <span>🏙️</span>
          <span>Street</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playTap();
            onOpenMap();
          }}
          className="flex items-center gap-1 px-3 py-2 rounded-full text-slate-700 hover:bg-slate-100 font-display text-xs font-extrabold cursor-pointer transition"
        >
          <Compass className="w-4 h-4 text-sky-600" />
          <span>Map</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playTap();
            onOpenPhone('home');
          }}
          className="relative flex items-center gap-1 px-3 py-2 rounded-full bg-slate-900 text-white font-display text-xs font-extrabold cursor-pointer transition"
        >
          <Smartphone className="w-4 h-4 text-[#FACC15]" />
          <span className="hidden sm:inline">Phone</span>
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center font-bold">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playReveal();
            onOpenLiveMirror();
          }}
          className="flex items-center gap-1 px-3 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display text-xs font-extrabold cursor-pointer transition"
          title="View your Live Evolving Mirror anytime!"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Mirror</span>
        </button>
      </nav>

      {/* Sleek Bottom Dialogue Dock (Top 60%+ of the Spider-Verse Scene Stays 100% Visible!) */}
      {activeEncounter && (
        <WorldEncounterModal
          hotspot={activeEncounter}
          zoneLabel={zoneProfile.shortLabel}
          arrivalVehicle={vehicleMode}
          onComplete={handleEncounterComplete}
          onClose={() => setActiveEncounter(null)}
          onInterstateTravel={() => {
            setActiveEncounter(null);
            onOpenMap();
          }}
          onFlightTravel={() => {
            setActiveEncounter(null);
            onOpenMap();
          }}
          onStepInsideApartment={() => {
            setActiveEncounter(null);
            setScene('apartment');
          }}
        />
      )}
    </div>
  );
};
