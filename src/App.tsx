import { useState } from 'react';
import { AvatarConfig, DEFAULT_AVATAR } from './types/avatar';
import {
  CivicAxes,
  DecisionRecord,
  MentalAxes,
  MirrorReport,
  NigeriaZone,
  VisibleStats,
} from './types/game';
import { getZoneProfile } from './data/zones';
import { RealLocationCoords, ZONE_REAL_COORDS } from './game3d/osmTo3D';
import { clamp, generateMirrorReport, INITIAL_CIVIC, INITIAL_MENTAL } from './engine/scoring';
import { recordUnlock } from './utils/retention';
import { sound } from './utils/sound';
import { TitleScreen } from './components/TitleScreen';
import { AvatarCreator3D } from './components/AvatarCreator3D';
import { CutawayLifeView } from './components/CutawayLifeView';
import { World3DView } from './components/World3DView';
import { MirrorReportView } from './components/MirrorReportView';
import { NaijaPhoneOverlay, PhoneThread } from './components/NaijaPhoneOverlay';
import { MapWaypoint, NigeriaMapOverlay } from './components/NigeriaMapOverlay';

const INITIAL_THREADS: PhoneThread[] = [
  {
    id: 'chidi-dm',
    sender: 'Cousin Chidi',
    tag: 'WhatsApp DM',
    text: 'My boss! Abeg send ₦15,000 urgently tonight. Na only you fit help me 🙏',
    done: false,
    choices: [
      {
        id: 'd3b-c2',
        label: 'Send ₦15k',
        naira: -15000,
        peace: -14,
        mental: { boundaries: -18, mentalResilience: -10 },
        civic: {},
        toast: '💸 Sent ₦15,000. Chidi hails you, your wallet sighs.',
        choiceTag: 'burnout-risk',
      },
      {
        id: 'd3b-c1',
        label: 'Send ₦5k Cap',
        naira: -5000,
        peace: 6,
        mental: { boundaries: 16, mentalResilience: 8 },
        civic: { longTermism: 6 },
        toast: '🛡️ Compassion with clear limits. Peace intact!',
        choiceTag: 'boundary-keeper',
      },
      {
        id: 'd3b-c3',
        label: 'Say No Kindly',
        peace: 8,
        mental: { boundaries: 18, agency: 10 },
        civic: {},
        toast: '✋ Awkward for 5 mins, then deeply freeing.',
        choiceTag: 'boundary-keeper',
      },
    ],
  },
  {
    id: 'uncle-femi',
    sender: 'Uncle Femi (Family Group)',
    tag: 'Forwarded Many Times',
    text: 'BREAKING!! Insider confirmed secret Abuja port deal!! Share to 10 groups!!',
    done: false,
    choices: [
      {
        id: 'd1w-c1',
        label: 'Drop Fact-Check',
        peace: -4,
        mental: { signalClarity: 18, boundaries: 12 },
        civic: { policyFocus: 14, civicGrit: 8 },
        toast: '🔎 Dead silence in group. Two cousins secretly DM "Thank you!"',
        choiceTag: 'signal-seeker',
      },
      {
        id: 'd1w-c2',
        label: 'Forward It',
        peace: -4,
        mental: { signalClarity: -16 },
        civic: { policyFocus: -12 },
        toast: '📲 Friends’ group catches fire! High gist, zero facts.',
        choiceTag: 'noise-prone',
      },
      {
        id: 'd1w-c3',
        label: 'Mute Group',
        peace: 10,
        mental: { mentalResilience: 10, boundaries: 8 },
        civic: { civicGrit: -4 },
        toast: '🔕 Instant quiet. Fake news keeps travelling unchecked.',
        choiceTag: 'boundary-keeper',
      },
    ],
  },
  {
    id: 'campaign-propaganda',
    sender: 'Official Campaign Broadcast 📢',
    tag: 'Sponsored Propaganda',
    text: '“EVERYTHING IS FINE! Anyone questioning our manifesto is an enemy of Nigeria! Repost to show loyalty 🇳🇬🔥”',
    done: false,
    choices: [
      {
        id: 'd4x-c1',
        label: 'Question the Claim',
        peace: -4,
        mental: { signalClarity: 16, agency: 12 },
        civic: { policyFocus: 16, institutionalTrust: 6, civicGrit: 10 },
        toast: '🧠 You asked for receipts instead of clapping. Rare spine!',
        choiceTag: 'signal-seeker',
      },
      {
        id: 'd4x-c2',
        label: 'Repost for the Camp',
        peace: -6,
        mental: { signalClarity: -16, boundaries: -8 },
        civic: { policyFocus: -14, longTermism: -8 },
        toast: '🔥 Viral repost! Your timeline cheers while facts fade.',
        choiceTag: 'noise-prone',
      },
      {
        id: 'd5e-c2',
        label: 'Ignore & Log Off',
        peace: 12,
        mental: { mentalResilience: 14, boundaries: 10 },
        civic: { civicGrit: -12 },
        toast: '🧘‍♂️ Closed the app. Peace protected, election energy dipping.',
        choiceTag: 'non-voter',
      },
    ],
  },
];

export default function App() {
  const [screen, setScreen] = useState<'title' | 'creator' | 'home' | 'street' | 'report'>('title');
  const [playerName, setPlayerName] = useState('Citizen');
  const [zone, setZone] = useState<NigeriaZone>('sw');
  const [realCoords, setRealCoords] = useState<RealLocationCoords | null>(ZONE_REAL_COORDS.sw);
  const [avatar, setAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Unified Continuous Life-Sim State (Shared across Home, 3D OSM Street, Map, Phone & Mirror!)
  const [naira, setNaira] = useState(25000);
  const [peace, setPeace] = useState(76);
  const [hunger, setHunger] = useState(80);
  const [mental, setMental] = useState<MentalAxes>(INITIAL_MENTAL);
  const [civic, setCivic] = useState<CivicAxes>(INITIAL_CIVIC);
  const [records, setRecords] = useState<DecisionRecord[]>([]);
  const [completedSpots, setCompletedSpots] = useState<string[]>([]);
  const [threads, setThreads] = useState<PhoneThread[]>(INITIAL_THREADS);

  // Global Overlays accessible from BOTH Home & 3D Street!
  const [phoneOpen, setPhoneOpen] = useState<'home' | 'chat' | 'ballot' | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [customWaypoint, setCustomWaypoint] = useState<MapWaypoint | null>(null);
  const [travelBanner, setTravelBanner] = useState<{ mode: 'flight' | 'bus'; dest: string } | null>(
    null
  );

  const [report, setReport] = useState<MirrorReport | null>(null);
  const [pulseData, setPulseData] = useState<{
    live: boolean;
    totalRuns: number;
    avgVoteLikelihood: number;
    avgMentalIndex: number;
  } | null>(null);

  const zoneProfile = getZoneProfile(zone);
  const unreadCount = threads.filter((t) => !t.done).length;

  const handleToggleSound = () => {
    const next = !soundEnabled;
    sound.enabled = next;
    setSoundEnabled(next);
    if (next) sound.playTap();
  };

  const applyProgress = (
    deltas: { naira?: number; peace?: number; hunger?: number },
    m: Partial<MentalAxes>,
    c: Partial<CivicAxes>,
    rec?: DecisionRecord,
    spotId?: string
  ) => {
    if (deltas.naira) setNaira((n) => Math.max(0, n + deltas.naira!));
    if (deltas.peace) setPeace((p) => clamp(p + deltas.peace!));
    if (deltas.hunger) setHunger((h) => clamp(h + deltas.hunger!));

    setMental((prev) => ({
      signalClarity: clamp(prev.signalClarity + (m.signalClarity ?? 0)),
      mentalResilience: clamp(prev.mentalResilience + (m.mentalResilience ?? 0)),
      agency: clamp(prev.agency + (m.agency ?? 0)),
      boundaries: clamp(prev.boundaries + (m.boundaries ?? 0)),
    }));
    setCivic((prev) => ({
      policyFocus: clamp(prev.policyFocus + (c.policyFocus ?? 0)),
      longTermism: clamp(prev.longTermism + (c.longTermism ?? 0)),
      institutionalTrust: clamp(prev.institutionalTrust + (c.institutionalTrust ?? 0)),
      civicGrit: clamp(prev.civicGrit + (c.civicGrit ?? 0)),
    }));
    if (rec) setRecords((prev) => [...prev, rec]);
    if (spotId) {
      setCompletedSpots((prev) => (prev.includes(spotId) ? prev : [...prev, spotId]));

      // DYNAMIC REACTIVE PHONE MESSAGES: New live messages arrive based on what you just did!
      setThreads((prev) => {
        const has = (id: string) => prev.some((t) => t.id === id);
        const incoming: PhoneThread[] = [];

        if (spotId === 'bus-park' && !has('empathy-student')) {
          incoming.push({
            id: 'empathy-student',
            sender: 'Tunde (Junction Stranded) 🎒',
            tag: 'Live Street Reality',
            text: '“Bro abeg my phone died and transport just doubled. Can you spare ₦1,500 so I reach home? People keep calling me a scammer 😔”',
            done: false,
            choices: [
              {
                id: 'emp-help',
                label: 'Send ₦1,500',
                naira: -1500,
                peace: 6,
                mental: { mentalResilience: 8, agency: 8 },
                civic: { institutionalTrust: 8, longTermism: 8 },
                toast: '❤️ You kept your empathy alive despite hard times!',
                choiceTag: 'signal-seeker',
              },
              {
                id: 'emp-scam',
                label: 'Suspect Scam',
                peace: -2,
                mental: { boundaries: 8, mentalResilience: -6 },
                civic: { institutionalTrust: -12 },
                toast: '🤨 Hardened street skepticism — survival armor up.',
                choiceTag: 'disruptor-lean',
              },
              {
                id: 'emp-numb',
                label: 'Ignore (Too Tired)',
                peace: 4,
                mental: { boundaries: 6, mentalResilience: -10 },
                civic: { civicGrit: -8 },
                toast: '🫥 Emotional numbness: the environment drained your spare empathy.',
                choiceTag: 'non-voter',
              },
            ],
          });
        }

        if (spotId === 'police-checkpoint' && !has('police-followup')) {
          const settled = rec?.choiceId === 'pol-c2';
          incoming.push({
            id: 'police-followup',
            sender: 'Seyi (Best Friend) 💬',
            tag: 'WhatsApp DM',
            text: settled
              ? '“Omo I heard you dropped ₦2k at East Road checkpoint 😂 That’s why nothing ever changes in this country—or you just wanted peace?”'
              : '“Respect!! You actually stood your ground at East Road checkpoint without bribing! Most people would’ve paid ₦2k fast.”',
            done: false,
            choices: [
              {
                id: 'pol-f1',
                label: '“Country wears you down”',
                peace: 4,
                mental: { mentalResilience: 6 },
                civic: { institutionalTrust: -6 },
                toast: '💭 Honest reflection on how daily friction erodes trust.',
                choiceTag: 'boundary-keeper',
              },
              {
                id: 'pol-f2',
                label: '“We must fix the system”',
                peace: -2,
                mental: { agency: 10 },
                civic: { civicGrit: 12, policyFocus: 8 },
                toast: '🔥 Civic fire still burning!',
                choiceTag: 'institutional-lean',
              },
            ],
          });
        }

        if (spotId === 'palliative' && !has('election-eve-alert')) {
          incoming.push({
            id: 'election-eve-alert',
            sender: 'Estate Security Broadcast 🚨',
            tag: 'Election Eve Alert',
            text: '“Unverified rumor of tension near Polling Unit 014 tomorrow morning. Are you still coming out to vote at 8 AM?”',
            done: false,
            choices: [
              {
                id: 'd5e-c1',
                label: 'Yes — Going with Neighbours',
                peace: -4,
                mental: { agency: 12, signalClarity: 8 },
                civic: { civicGrit: 16, institutionalTrust: 8 },
                toast: '🗳️ Committed! Safety in numbers at Polling Unit 014.',
                choiceTag: 'institutional-lean',
              },
              {
                id: 'd5e-c2',
                label: 'Stay Indoors (Protect Peace)',
                peace: 10,
                mental: { boundaries: 10 },
                civic: { civicGrit: -18, institutionalTrust: -10 },
                toast: '🏠 Staying safe indoors — quiet skepticism winning.',
                choiceTag: 'non-voter',
              },
            ],
          });
        }

        if (incoming.length > 0) {
          sound.playMessage();
          return [...incoming, ...prev];
        }
        return prev;
      });
    }
  };

  const finishLife = (
    finalVisible: VisibleStats,
    finalMental: MentalAxes,
    finalCivic: CivicAxes,
    finalRecords: DecisionRecord[]
  ) => {
    const generated = generateMirrorReport(finalVisible, finalMental, finalCivic, finalRecords);
    setReport(generated);
    recordUnlock(generated.archetype.id);
    setPhoneOpen(null);
    setMapOpen(false);
    setScreen('report');

    fetch('/api/pulse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        archetypeId: generated.archetype.id,
        voterId: generated.voterAlignment.id,
        zone,
        hustle: avatar.outfit,
        voteLikelihood: generated.voterAlignment.voteLikelihood,
        mentalCapacityIndex: generated.mentalCapacityIndex,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.live && data.totalRuns > 0) setPulseData(data);
      })
      .catch(() => {});
  };

  const handleCommitBallot = (choiceId: 'd6p-c1' | 'd6p-c2' | 'd6p-c3' | 'd6p-c4' | 'd6p-c5') => {
    const finalCivic: CivicAxes = {
      policyFocus: clamp(
        civic.policyFocus + (choiceId === 'd6p-c1' ? 18 : choiceId === 'd6p-c4' ? -8 : 6)
      ),
      longTermism: clamp(
        civic.longTermism + (choiceId === 'd6p-c1' ? 18 : choiceId === 'd6p-c2' ? -16 : 6)
      ),
      institutionalTrust: clamp(
        civic.institutionalTrust +
          (choiceId === 'd6p-c1'
            ? 16
            : choiceId === 'd6p-c3' || choiceId === 'd6p-c5'
            ? -18
            : 4)
      ),
      civicGrit: clamp(civic.civicGrit + (choiceId === 'd6p-c5' ? -32 : 18)),
    };
    const finalRecords: DecisionRecord[] = [
      ...records,
      {
        scenarioId: 'day6-polling-unit',
        choiceId,
        choiceLabel: choiceId,
        durationMs: 3600,
        tag: choiceId === 'd6p-c5' ? 'non-voter' : undefined,
      },
    ];
    finishLife(
      { energy: peace, naira: clamp(Math.round(naira / 500)), clout: 65 },
      mental,
      finalCivic,
      finalRecords
    );
  };

  const resetRun = () => {
    setNaira(25000);
    setPeace(76);
    setHunger(80);
    setMental(INITIAL_MENTAL);
    setCivic(INITIAL_CIVIC);
    setRecords([]);
    setCompletedSpots([]);
    setThreads(INITIAL_THREADS.map((t) => ({ ...t, done: false })));
    setScreen('title');
  };

  if (screen === 'report' && report) {
    return (
      <MirrorReportView
        playerName={playerName}
        zoneLabel={zoneProfile.shortLabel}
        report={report}
        pulseData={pulseData}
        onReplay={resetRun}
      />
    );
  }

  return (
    <>
      {screen === 'title' && (
        <TitleScreen
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onStartNewLife={() => setScreen('creator')}
        />
      )}

      {screen === 'creator' && (
        <AvatarCreator3D
          initialAvatar={avatar}
          initialName={playerName === 'Citizen' ? '' : playerName}
          initialZone={zone}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onEnterWorld={(name, selectedZone, selectedAvatar, gpsCoords) => {
            setPlayerName(name);
            setZone(selectedZone);
            setRealCoords(gpsCoords ?? ZONE_REAL_COORDS[selectedZone]);
            setAvatar(selectedAvatar);
            setScreen('home');
          }}
        />
      )}

      {screen === 'home' && (
        <CutawayLifeView
          playerName={playerName}
          zone={zone}
          avatarConfig={avatar}
          naira={naira}
          peace={peace}
          hunger={hunger}
          unreadCount={unreadCount}
          onApplyAction={applyProgress}
          onOpenPhone={(tab) => setPhoneOpen(tab)}
          onOpenMap={() => setMapOpen(true)}
          onEditAvatar={() => setScreen('creator')}
          onGoOutside={() => setScreen('street')}
        />
      )}

      {screen === 'street' && (
        <World3DView
          playerName={playerName}
          zone={zone}
          realCoords={realCoords}
          avatarConfig={avatar}
          glbUrl={null}
          naira={naira}
          peace={peace}
          mental={mental}
          civic={civic}
          completedIds={completedSpots}
          unreadCount={unreadCount}
          customWaypoint={customWaypoint}
          onClearWaypoint={() => setCustomWaypoint(null)}
          onApplyAction={applyProgress}
          onOpenPhone={(tab) => setPhoneOpen(tab)}
          onOpenMap={() => setMapOpen(true)}
          onBackToAvatar={() => setScreen('home')}
          onCommitBallot={handleCommitBallot}
        />
      )}

      {/* Global Smartphone Overlay (works in BOTH Home & 3D Street!) */}
      {phoneOpen && (
        <NaijaPhoneOverlay
          initialScreen={phoneOpen}
          timeStr="12:15 PM"
          zoneLabel={realCoords?.label ?? zoneProfile.shortLabel}
          naira={naira}
          peace={peace}
          hunger={hunger}
          threads={threads}
          onResolveThread={(threadId, c) => {
            applyProgress(
              { naira: c.naira, peace: c.peace },
              c.mental,
              c.civic,
              {
                scenarioId: threadId,
                choiceId: c.id,
                choiceLabel: c.label,
                durationMs: 3000,
                tag: c.choiceTag,
              }
            );
            setThreads((prev) =>
              prev.map((it) => (it.id === threadId ? { ...it, done: true } : it))
            );
          }}
          onDoHustle={(title, pay, peaceCost, civicBoost) => {
            applyProgress(
              { naira: pay, peace: -peaceCost, hunger: -10 },
              civicBoost ? { agency: 12 } : { agency: 6 },
              civicBoost ? { civicGrit: 16 } : {},
              {
                scenarioId: 'hustle',
                choiceId: title,
                choiceLabel: title,
                durationMs: 2500,
              }
            );
          }}
          onOpenMap={() => {
            setPhoneOpen(null);
            setMapOpen(true);
          }}
          onCommitBallot={handleCommitBallot}
          onClose={() => setPhoneOpen(null)}
        />
      )}

      {/* Global Aerial Nigeria + Real GPS Map Overlay */}
      {mapOpen && (
        <NigeriaMapOverlay
          currentZone={zone}
          realCoords={realCoords}
          onSelectZone={(z, coords) => {
            setZone(z);
            setRealCoords(coords);
            setCustomWaypoint(null);
          }}
          onUseGpsCoords={(coords) => {
            setRealCoords(coords);
            setCustomWaypoint(null);
          }}
          onSetWaypoint={(wp) => setCustomWaypoint(wp)}
          onGoHome={() => {
            setMapOpen(false);
            setScreen('home');
          }}
          onGoToStreet={() => {
            const destLabel = realCoords?.label ?? zoneProfile.shortLabel;
            const isFlight = destLabel.includes('✈️');
            sound.playReveal();
            setMapOpen(false);
            setTravelBanner({ mode: isFlight ? 'flight' : 'bus', dest: destLabel });
            setScreen('street');
            setTimeout(() => setTravelBanner(null), 1900);
          }}
          onClose={() => setMapOpen(false)}
        />
      )}

      {/* Cinematic Interstate Bus / Domestic Flight Arrival Sequence */}
      {travelBanner && (
        <div className="fixed inset-0 z-[60] bg-[#07110D]/92 backdrop-blur-md flex items-center justify-center p-6 animate-fade-up pointer-events-none">
          <div className="max-w-sm w-full rounded-3xl bg-white text-slate-900 p-6 text-center space-y-3 shadow-2xl border-2 border-[#FACC15]">
            <span className="text-5xl block animate-bounce">
              {travelBanner.mode === 'flight' ? '✈️' : '🚌'}
            </span>
            <p className="font-mono-hud text-[10px] font-extrabold uppercase tracking-widest text-emerald-600">
              {travelBanner.mode === 'flight'
                ? 'DOMESTIC FLIGHT LANDING IN NIGERIA'
                : 'INTERSTATE EXPRESS ARRIVAL'}
            </p>
            <h2 className="font-display text-xl font-extrabold text-slate-900">
              Arriving at {travelBanner.dest}
            </h2>
            <p className="text-xs text-slate-500">
              Loading real OpenStreetMap streets, regional traffic &amp; live multiplayer citizens...
            </p>
            <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div className="h-full w-full bg-emerald-500 animate-pulse rounded-full" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
