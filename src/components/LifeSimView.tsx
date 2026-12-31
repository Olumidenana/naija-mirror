import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Briefcase,
  Compass,
  MessageCircle,
  Palette,
  Sparkles,
  Zap,
  Fingerprint,
} from 'lucide-react';
import { AvatarConfig, AvatarExpression } from '../types/avatar';
import {
  CivicAxes,
  DecisionRecord,
  MentalAxes,
  NigeriaZone,
  VisibleStats,
} from '../types/game';
import { getZoneProfile } from '../data/zones';
import { BALLOT_OPTIONS } from '../data/ballotOptions';
import { clamp, INITIAL_CIVIC, INITIAL_MENTAL } from '../engine/scoring';
import { animateAvatar, createAvatarMesh } from '../game3d/buildAvatar';
import { sound } from '../utils/sound';

type PhoneApp = 'places' | 'hustle' | 'chat' | 'ballot';
type PlaceId = 'apartment' | 'fuel' | 'suya' | 'palliative' | 'polling';

interface ChatThread {
  id: string;
  sender: string;
  badge: string;
  text: string;
  resolved: boolean;
  actions: {
    id: string;
    label: string;
    nairaDelta?: number;
    peaceDelta?: number;
    socialDelta?: number;
    mental: Partial<MentalAxes>;
    civic: Partial<CivicAxes>;
    expression: AvatarExpression;
    toast: string;
    tag?: DecisionRecord['tag'];
  }[];
}

interface LifeSimViewProps {
  playerName: string;
  zone: NigeriaZone;
  avatarConfig: AvatarConfig;
  onEditAvatar: () => void;
  onFinishLife: (
    visible: VisibleStats,
    mental: MentalAxes,
    civic: CivicAxes,
    records: DecisionRecord[]
  ) => void;
}

const PLACE_ART: Record<PlaceId, { title: string; img: string; emoji: string; desc: string }> = {
  apartment: {
    title: 'Your Apartment',
    img: '/art/scene-nepa.jpg',
    emoji: '🏠',
    desc: 'Rest to recharge Peace, or grind through the NEPA blackout.',
  },
  fuel: {
    title: 'Fuel Station Queue',
    img: '/art/hero-nigeria.jpg',
    emoji: '⛽',
    desc: 'Fuel is scarce—buy ₦8,000 for your generator or save your cash.',
  },
  suya: {
    title: 'Suya & Bukka Spot',
    img: '/art/hero-nigeria.jpg',
    emoji: '🍢',
    desc: 'Hot suya & gist with friends. Restores Hunger & Peace.',
  },
  palliative: {
    title: 'Palliative Canopy',
    img: '/art/scene-polling.jpg',
    emoji: '🍚',
    desc: 'Ward agent is sharing ₦10,000 + 5kg rice bags before Election Day.',
  },
  polling: {
    title: 'Polling Unit 014',
    img: '/art/ballot-mirror.jpg',
    emoji: '🗳️',
    desc: 'Election Day. Stamp your real choice—or walk out and sit it out.',
  },
};

export const LifeSimView: React.FC<LifeSimViewProps> = ({
  playerName,
  zone,
  avatarConfig,
  onEditAvatar,
  onFinishLife,
}) => {
  const zoneProfile = getZoneProfile(zone);

  // Real-time Life-Sim Needs & Economy (Sims-style!)
  const [day, setDay] = useState(1);
  const [hour, setHour] = useState(8);
  const [naira, setNaira] = useState(25000);
  const [hunger, setHunger] = useState(78);
  const [peace, setPeace] = useState(74);
  const [social, setSocial] = useState(65);
  const [nepaOff, setNepaOff] = useState(false);
  const [hasFuel, setHasFuel] = useState(false);
  const [hasPalliative, setHasPalliative] = useState(false);

  const [place, setPlace] = useState<PlaceId>('apartment');
  const [activeApp, setActiveApp] = useState<PhoneApp>('places');
  const [liveExpression, setLiveExpression] = useState<AvatarExpression>(
    avatarConfig.expression ?? 'smile'
  );
  const [toast, setToast] = useState<string>(
    `Welcome to ${zoneProfile.shortLabel}! Live your week—your phone & moves shape your Mirror.`
  );

  // Hidden Psychological & Civic Engine
  const [mental, setMental] = useState<MentalAxes>(INITIAL_MENTAL);
  const [civic, setCivic] = useState<CivicAxes>(INITIAL_CIVIC);
  const [records, setRecords] = useState<DecisionRecord[]>([]);
  const [actionsTaken, setActionsTaken] = useState(0);

  // Election Day Ballot Hold-to-Stamp
  const [selectedBallot, setSelectedBallot] = useState<
    'd6p-c1' | 'd6p-c2' | 'd6p-c3' | 'd6p-c4' | null
  >(null);
  const [holdPct, setHoldPct] = useState(0);
  const [holding, setHolding] = useState(false);

  // Live In-Game WhatsApp & X Threads
  const [threads, setThreads] = useState<ChatThread[]>([
    {
      id: 'chidi-blacktax',
      sender: 'Cousin Chidi',
      badge: 'WhatsApp DM',
      text: 'My boss! Abeg send ₦15,000 urgently for one quick deal. Na only you fit help me 🙏',
      resolved: false,
      actions: [
        {
          id: 'd3b-c2',
          label: 'Transfer ₦15k',
          nairaDelta: -15000,
          peaceDelta: -14,
          socialDelta: 14,
          mental: { boundaries: -18, mentalResilience: -10 },
          civic: {},
          expression: 'stressed',
          toast: '💸 Sent ₦15,000. Chidi hails you "Odogwu!", your wallet weeps.',
          tag: 'burnout-risk',
        },
        {
          id: 'd3b-c1',
          label: 'Send ₦5k Limit',
          nairaDelta: -5000,
          peaceDelta: 6,
          socialDelta: 4,
          mental: { boundaries: 16, mentalResilience: 8 },
          civic: { longTermism: 6 },
          expression: 'smile',
          toast: '🛡️ Compassion with boundaries. Wallet & peace intact.',
          tag: 'boundary-keeper',
        },
        {
          id: 'd3b-c3',
          label: 'Say No Kindly',
          peaceDelta: 8,
          socialDelta: -6,
          mental: { boundaries: 18, agency: 10 },
          civic: {},
          expression: 'serious',
          toast: '✋ Awkward for 5 mins, then deeply liberating.',
          tag: 'boundary-keeper',
        },
      ],
    },
    {
      id: 'uncle-rumor',
      sender: 'Uncle Femi (Family Group)',
      badge: 'Forwarded Many Times',
      text: 'BREAKING!! Abuja insider confirmed secret port deal!! Share to 10 groups before they delete it!!',
      resolved: false,
      actions: [
        {
          id: 'd1w-c1',
          label: 'Drop Fact-Check',
          peaceDelta: -4,
          socialDelta: -6,
          mental: { signalClarity: 18, boundaries: 12 },
          civic: { policyFocus: 14, civicGrit: 8 },
          expression: 'serious',
          toast: '🔎 Dead silence in group. Two cousins secretly DM "Thank you!"',
          tag: 'signal-seeker',
        },
        {
          id: 'd1w-c2',
          label: 'Forward to Friends',
          peaceDelta: -4,
          socialDelta: 8,
          mental: { signalClarity: -16 },
          civic: { policyFocus: -12 },
          expression: 'surprised',
          toast: '📲 Group chat catches fire! High gist, zero facts.',
          tag: 'noise-prone',
        },
        {
          id: 'd1w-c3',
          label: 'Mute Group',
          peaceDelta: 10,
          mental: { mentalResilience: 10, boundaries: 8 },
          civic: { civicGrit: -4 },
          expression: 'smile',
          toast: '🔕 Peace restored. Fake news keeps travelling unchecked.',
          tag: 'boundary-keeper',
        },
      ],
    },
    {
      id: 'x-manifesto',
      sender: 'X Timeline • Trending',
      badge: 'Noise vs Signal',
      text: 'Viral 15-sec rally roast (24K likes) vs. 14-part economic manifesto audit (312 likes).',
      resolved: false,
      actions: [
        {
          id: 'd2t-c1',
          label: 'Read Manifesto Audit',
          peaceDelta: 2,
          mental: { signalClarity: 18 },
          civic: { policyFocus: 18, longTermism: 14 },
          expression: 'serious',
          toast: '📊 Boring now, clarity later—two viral takes were backwards.',
          tag: 'signal-seeker',
        },
        {
          id: 'd2t-c2',
          label: 'Quote-Tweet Roast',
          peaceDelta: -10,
          socialDelta: 14,
          mental: { signalClarity: -14, mentalResilience: -8 },
          civic: { policyFocus: -14 },
          expression: 'smile',
          toast: '😂 400 likes! Then 1 hour arguing with angry strangers.',
          tag: 'noise-prone',
        },
      ],
    },
  ]);

  const avatarHostRef = useRef<HTMLDivElement | null>(null);

  // Live 3D Avatar Reacting Inside the Life-Sim Header!
  useEffect(() => {
    const host = avatarHostRef.current;
    if (!host) return;
    const w = host.clientWidth || 160;
    const h = host.clientHeight || 180;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 30);
    camera.position.set(0, 1.72, 2.35);
    camera.lookAt(0, 1.56, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight('#A7F3D0', '#18181B', nepaOff ? 0.45 : 1.15));
    const key = new THREE.DirectionalLight(nepaOff ? '#FACC15' : '#FEF3C7', nepaOff ? 1.1 : 1.5);
    key.position.set(2, 4, 3);
    scene.add(key);

    const char = createAvatarMesh({ ...avatarConfig, expression: liveExpression });
    scene.add(char.root);

    let rafId = 0;
    const clock = new THREE.Clock();
    const loop = () => {
      rafId = requestAnimationFrame(loop);
      const t = clock.getElapsedTime();
      char.root.rotation.y = Math.sin(t * 0.9) * 0.35;
      animateAvatar(char, 0, t);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.dispose();
    };
  }, [avatarConfig, liveExpression, nepaOff]);

  // Hold-to-Stamp Ballot Timer
  useEffect(() => {
    if (!holding || !selectedBallot) return;
    const t = setInterval(() => {
      setHoldPct((p) => {
        if (p >= 100) {
          clearInterval(t);
          sound.playReveal();
          commitFinalBallot(selectedBallot);
          return 100;
        }
        return p + 12;
      });
    }, 55);
    return () => clearInterval(t);
  }, [holding, selectedBallot]);

  const advanceClock = (hrs: number) => {
    let nextH = hour + hrs;
    let nextD = day;
    if (nextH >= 24) {
      nextH -= 24;
      nextD = Math.min(3, day + 1);
    }
    setHour(nextH);
    setDay(nextD);
    // Random NEPA blackout at night!
    if (nextH >= 19 && !hasFuel) {
      setNepaOff(true);
    } else if (nextH < 18) {
      setNepaOff(false);
    }
    setActionsTaken((a) => a + 1);
  };

  const applyMentalCivic = (
    m: Partial<MentalAxes>,
    c: Partial<CivicAxes>,
    rec?: DecisionRecord
  ) => {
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
  };

  const commitFinalBallot = (choiceId: 'd6p-c1' | 'd6p-c2' | 'd6p-c3' | 'd6p-c4' | 'd6p-c5') => {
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
        durationMs: 3800,
        tag: choiceId === 'd6p-c5' ? 'non-voter' : undefined,
      },
    ];
    onFinishLife(
      { energy: peace, naira: clamp(Math.round(naira / 500)), clout: social },
      mental,
      finalCivic,
      finalRecords
    );
  };

  const unreadCount = threads.filter((t) => !t.resolved).length;
  const placeInfo = PLACE_ART[place];
  const formattedTime = `${hour % 12 || 12}:00 ${hour >= 12 ? 'PM' : 'AM'}`;

  return (
    <div className="min-h-[100dvh] bg-lagos-stage flex items-center justify-center sm:py-4 sm:px-4">
      <div className="w-full max-w-[440px] min-h-[100dvh] sm:min-h-[820px] sm:rounded-[34px] bg-[#0B100D] sm:border-[3px] sm:border-white/15 shadow-[0_25px_90px_rgba(0,0,0,0.92)] overflow-hidden flex flex-col">
        {/* Top Status Bar: Day + Real ₦ Wallet + NEPA + Avatar */}
        <header className="px-4 py-2.5 bg-[#0E1612] border-b border-white/10 flex items-center justify-between gap-2">
          <div>
            <p className="font-mono-hud text-[10px] font-extrabold text-[#FACC15]">
              DAY {day}/3 • {formattedTime} • {zoneProfile.shortLabel}
            </p>
            <p className="font-display text-sm font-extrabold text-white">
              {playerName}{' '}
              <span className="text-emerald-400 font-mono-hud text-xs">
                ₦{naira.toLocaleString()}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {nepaOff && (
              <span className="px-2 py-1 rounded-lg bg-rose-500/20 border border-rose-400/40 font-mono-hud text-[9px] font-bold text-rose-300 flex items-center gap-1 animate-pulse">
                <Zap className="w-3 h-3" /> NEPA OFF
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onEditAvatar();
              }}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-emerald-300 cursor-pointer"
              title="Edit Avatar"
            >
              <Palette className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Live Visual Location Stage + Reacting 3D Avatar */}
        <div className="relative h-44 w-full overflow-hidden border-b border-white/10 shrink-0">
          <img
            src={placeInfo.img}
            alt={placeInfo.title}
            className={`w-full h-full object-cover animate-ken-burns transition-all duration-700 ${
              nepaOff ? 'brightness-50 contrast-125' : 'brightness-90'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B100D]/90 via-[#0B100D]/45 to-transparent" />

          {/* Live 3D Avatar Overlay (Left) */}
          <div
            ref={avatarHostRef}
            className="absolute left-1 bottom-0 w-36 h-44 pointer-events-none"
          />

          {/* Location Title + Live Toast Bubble (Right) */}
          <div className="absolute right-3 top-3 left-36 space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-black/75 border border-[#FACC15]/40 font-mono-hud text-[9.5px] font-extrabold text-[#FACC15]">
              {placeInfo.emoji} {placeInfo.title.toUpperCase()}
            </span>
            <p className="text-[11.5px] text-zinc-100 bg-black/70 backdrop-blur-md rounded-xl p-2.5 border border-white/10 leading-snug">
              {toast}
            </p>
          </div>
        </div>

        {/* Sims-Style Live Needs Bars */}
        <div className="grid grid-cols-3 gap-2 px-4 py-2.5 bg-[#0D1410] border-b border-white/10">
          {[
            { label: '🍲 Hunger', val: hunger, color: hunger < 35 ? 'bg-rose-500' : 'bg-amber-400' },
            { label: '🔋 Peace', val: peace, color: peace < 35 ? 'bg-rose-500' : 'bg-emerald-400' },
            { label: '💬 Social', val: social, color: 'bg-sky-400' },
          ].map((need) => (
            <div key={need.label} className="space-y-1">
              <div className="flex justify-between font-mono-hud text-[9.5px] font-bold">
                <span className="text-zinc-300">{need.label}</span>
                <span className="text-white">{need.val}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${need.color}`}
                  style={{ width: `${need.val}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Active In-Game Phone App Panel */}
        <main className="flex-1 p-4 overflow-y-auto space-y-3">
          {/* APP 1: GO / CITY PLACES */}
          {activeApp === 'places' && (
            <div className="space-y-2.5 animate-fade-up">
              <p className="font-mono-hud text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Live Your Day — Travel &amp; Act ({actionsTaken} moves logged)
              </p>

              {/* Contextual Action for Current Place */}
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/35 p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-white">
                  {placeInfo.emoji} At {placeInfo.title}:{' '}
                  <span className="font-normal text-zinc-300">{placeInfo.desc}</span>
                </p>

                {place === 'apartment' && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playMessage();
                        setPeace((p) => clamp(p + 20));
                        setHunger((h) => clamp(h - 8));
                        setLiveExpression('sleepy');
                        setToast('🛌 Deep sleep! Peace +20%. Nervous system reset.');
                        applyMentalCivic(
                          { mentalResilience: 12, boundaries: 10 },
                          {},
                          {
                            scenarioId: 'day2-nepa-burnout',
                            choiceId: 'd2n-c2',
                            choiceLabel: 'Slept & protected peace',
                            durationMs: 3000,
                            tag: 'boundary-keeper',
                          }
                        );
                        advanceClock(4);
                      }}
                      className="py-2.5 px-3 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs cursor-pointer"
                    >
                      🛌 Sleep (+20% Peace)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setNaira((n) => n + 14000);
                        setPeace((p) => clamp(p - 18));
                        setHunger((h) => clamp(h - 14));
                        setLiveExpression('stressed');
                        setToast('⚡ 4 AM hustle grind! +₦14,000 earned, Peace -18%.');
                        applyMentalCivic(
                          { mentalResilience: -12, boundaries: -8, agency: 8 },
                          {},
                          {
                            scenarioId: 'day2-nepa-burnout',
                            choiceId: 'd2n-c1',
                            choiceLabel: '4 AM hustle in NEPA blackout',
                            durationMs: 3000,
                            tag: 'burnout-risk',
                          }
                        );
                        advanceClock(5);
                      }}
                      className="py-2.5 px-3 rounded-xl bg-rose-500/25 border border-rose-400/50 text-rose-100 font-bold text-xs cursor-pointer"
                    >
                      ⚡ 4AM Grind (+₦14k)
                    </button>
                  </div>
                )}

                {place === 'fuel' && (
                  <button
                    type="button"
                    disabled={naira < 8000}
                    onClick={() => {
                      sound.playTap();
                      setNaira((n) => n - 8000);
                      setHasFuel(true);
                      setNepaOff(false);
                      setPeace((p) => clamp(p + 10));
                      setLiveExpression('smile');
                      setToast('⛽ Bought ₦8,000 fuel! Generator humming, NEPA defeated.');
                      applyMentalCivic({ agency: 10 }, { longTermism: 8 });
                      advanceClock(2);
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#FACC15] disabled:opacity-40 text-zinc-950 font-extrabold text-xs cursor-pointer"
                  >
                    ⛽ Buy Generator Fuel (-₦8,000)
                  </button>
                )}

                {place === 'suya' && (
                  <button
                    type="button"
                    disabled={naira < 3500}
                    onClick={() => {
                      sound.playMessage();
                      setNaira((n) => n - 3500);
                      setHunger((h) => clamp(h + 32));
                      setPeace((p) => clamp(p + 14));
                      setSocial((s) => clamp(s + 10));
                      setLiveExpression('smile');
                      setToast('🍢 Hot suya & cold drink! Hunger +32%, Peace +14%.');
                      applyMentalCivic({ mentalResilience: 8 }, {});
                      advanceClock(2);
                    }}
                    className="w-full py-2.5 rounded-xl bg-amber-400 disabled:opacity-40 text-zinc-950 font-extrabold text-xs cursor-pointer"
                  >
                    🍢 Eat Suya &amp; Chill (-₦3,500)
                  </button>
                )}

                {place === 'palliative' && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={hasPalliative}
                      onClick={() => {
                        sound.playMessage();
                        setHasPalliative(true);
                        setNaira((n) => n + 10000);
                        setHunger((h) => clamp(h + 25));
                        setLiveExpression('smile');
                        setToast('🍚 Collected ₦10,000 + 5kg rice! “Chop their money, use your head.”');
                        applyMentalCivic(
                          { agency: 6 },
                          { institutionalTrust: -8 },
                          {
                            scenarioId: 'day6-palliative-cash',
                            choiceId: 'd6c-c1',
                            choiceLabel: 'Collected palliative, kept own vote',
                            durationMs: 2800,
                            tag: 'populist-lean',
                          }
                        );
                        advanceClock(2);
                      }}
                      className="py-2.5 px-2 rounded-xl bg-[#FACC15] disabled:opacity-40 text-zinc-950 font-extrabold text-xs cursor-pointer"
                    >
                      🍚 Take ₦10k + Rice
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setPeace((p) => clamp(p + 8));
                        setLiveExpression('serious');
                        setToast('✋ Walked past untouched! “My next 4 years cost more.”');
                        applyMentalCivic(
                          { boundaries: 16, agency: 14 },
                          { policyFocus: 14, institutionalTrust: 12 },
                          {
                            scenarioId: 'day6-palliative-cash',
                            choiceId: 'd6c-c2',
                            choiceLabel: 'Refused palliative on principle',
                            durationMs: 2800,
                            tag: 'signal-seeker',
                          }
                        );
                        advanceClock(1);
                      }}
                      className="py-2.5 px-2 rounded-xl bg-emerald-500/25 border border-emerald-400/50 text-emerald-100 font-bold text-xs cursor-pointer"
                    >
                      ✋ Walk Past
                    </button>
                  </div>
                )}

                {place === 'polling' && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      setActiveApp('ballot');
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-400 text-zinc-950 font-extrabold text-xs uppercase cursor-pointer"
                  >
                    🗳️ Step Inside Ballot Booth →
                  </button>
                )}
              </div>

              {/* City Transit List (Travel via Danfo/Keke) */}
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(PLACE_ART) as PlaceId[]).map((pid) => {
                  const info = PLACE_ART[pid];
                  const active = place === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        if (pid !== place && naira >= 1000) {
                          setNaira((n) => n - 1000);
                          setHunger((h) => clamp(h - 6));
                        }
                        setPlace(pid);
                        setToast(`🚌 Took ${zoneProfile.transitName} (-₦1,000) to ${info.title}.`);
                      }}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-emerald-500/20 border-emerald-400'
                          : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <span className="text-lg block">{info.emoji}</span>
                      <p className="text-xs font-bold text-white mt-0.5">{info.title}</p>
                      <p className="font-mono-hud text-[9px] text-zinc-400">
                        {active ? 'YOU ARE HERE' : '🚌 -₦1,000'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* APP 2: HUSTLE / GIGS */}
          {activeApp === 'hustle' && (
            <div className="space-y-2.5 animate-fade-up">
              <p className="font-mono-hud text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Naija Hustle Board • Earn Real ₦
              </p>
              {[
                {
                  title: '💻 Remote Client Sprint',
                  pay: 18000,
                  peaceCost: 14,
                  hungerCost: 12,
                  hrs: 4,
                },
                {
                  title: '🏪 Quick Market Restock Flip',
                  pay: 12000,
                  peaceCost: 8,
                  hungerCost: 10,
                  hrs: 3,
                },
                {
                  title: '🤝 Community Civic Volunteering',
                  pay: 0,
                  peaceCost: -8,
                  hungerCost: 8,
                  hrs: 2,
                  civicBoost: true,
                },
              ].map((gig) => (
                <button
                  key={gig.title}
                  type="button"
                  onClick={() => {
                    sound.playMessage();
                    setNaira((n) => n + gig.pay);
                    setPeace((p) => clamp(p - gig.peaceCost));
                    setHunger((h) => clamp(h - gig.hungerCost));
                    setLiveExpression(gig.peaceCost > 10 ? 'stressed' : 'smile');
                    setToast(
                      gig.pay > 0
                        ? `💵 Completed ${gig.title}! +₦${gig.pay.toLocaleString()}`
                        : '🤝 Helped local community! Civic Grit +14, Peace +8%.'
                    );
                    if (gig.civicBoost) {
                      applyMentalCivic({ agency: 12 }, { civicGrit: 16, institutionalTrust: 10 });
                    } else {
                      applyMentalCivic({ agency: 6 }, {});
                    }
                    advanceClock(gig.hrs);
                  }}
                  className="w-full p-3.5 rounded-2xl bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 hover:border-[#FACC15] flex items-center justify-between text-left cursor-pointer transition"
                >
                  <div>
                    <p className="text-xs font-extrabold text-white">{gig.title}</p>
                    <p className="font-mono-hud text-[10px] text-zinc-400 mt-0.5">
                      {gig.hrs} hrs • Hunger -{gig.hungerCost}%
                    </p>
                  </div>
                  <span className="font-mono-hud text-xs font-extrabold text-[#FACC15]">
                    {gig.pay > 0 ? `+₦${gig.pay.toLocaleString()}` : '+CIVIC 🇳🇬'}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* APP 3: LIVE MESSAGES & X FEED */}
          {activeApp === 'chat' && (
            <div className="space-y-3 animate-fade-up">
              <p className="font-mono-hud text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                WhatsApp &amp; X Notifications
              </p>
              {threads.map((th) => (
                <div
                  key={th.id}
                  className={`rounded-2xl p-3.5 border space-y-2.5 ${
                    th.resolved
                      ? 'bg-white/[0.02] border-white/5 opacity-55'
                      : 'bg-[#121D18] border-emerald-400/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-emerald-300">{th.sender}</span>
                    <span className="font-mono-hud text-[9px] text-[#FACC15]">{th.badge}</span>
                  </div>
                  <p className="text-xs text-zinc-200 leading-relaxed">{th.text}</p>
                  {!th.resolved ? (
                    <div className="flex flex-wrap gap-1.5">
                      {th.actions.map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => {
                            sound.playTap();
                            if (act.nairaDelta) setNaira((n) => Math.max(0, n + act.nairaDelta!));
                            if (act.peaceDelta) setPeace((p) => clamp(p + act.peaceDelta!));
                            if (act.socialDelta) setSocial((s) => clamp(s + act.socialDelta!));
                            setLiveExpression(act.expression);
                            setToast(act.toast);
                            applyMentalCivic(act.mental, act.civic, {
                              scenarioId: th.id,
                              choiceId: act.id,
                              choiceLabel: act.label,
                              durationMs: 3200,
                              tag: act.tag,
                            });
                            setThreads((prev) =>
                              prev.map((item) =>
                                item.id === th.id ? { ...item, resolved: true } : item
                              )
                            );
                            advanceClock(2);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-[#FACC15] hover:text-zinc-950 text-[11px] font-bold text-white transition cursor-pointer"
                        >
                          {act.label}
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

          {/* APP 4: ELECTION DAY BALLOT & MIRROR UNLOCK */}
          {activeApp === 'ballot' && (
            <div className="space-y-3 animate-fade-up select-none">
              <div className="text-center">
                <p className="font-mono-hud text-[10px] font-extrabold text-[#FACC15] uppercase">
                  🗳️ POLLING UNIT 014 • FINAL DECISION
                </p>
                <p className="text-xs text-zinc-300 mt-0.5">
                  Stamp your real choice—or sit out—to unlock your full **Mirror Report**!
                </p>
              </div>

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
                    className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                      selectedBallot === opt.id
                        ? 'border-[#FACC15] bg-[#FACC15]/20'
                        : 'border-white/10 bg-[#15221C]'
                    }`}
                  >
                    <span className="text-xl block mb-1">{opt.emoji}</span>
                    <p className="font-display text-xs font-extrabold text-white">{opt.title}</p>
                    <p className="text-[10px] text-zinc-400 mt-0.5 leading-snug">{opt.sub}</p>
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
                className="relative w-full py-4 rounded-2xl bg-emerald-500 disabled:bg-white/10 disabled:text-zinc-500 text-zinc-950 font-display font-extrabold text-xs uppercase tracking-wider overflow-hidden cursor-pointer touch-none"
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
                  commitFinalBallot('d6p-c5');
                }}
                className="w-full py-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 font-mono-hud text-[11px] font-bold uppercase cursor-pointer"
              >
                🚷 Walk Out — Don’t Vote At All
              </button>
            </div>
          )}
        </main>

        {/* Bottom In-Game Phone Dock (4 Real Apps!) */}
        <nav className="grid grid-cols-4 gap-1 px-3 py-2.5 bg-[#090D0B] border-t border-white/10">
          {(
            [
              { id: 'places', label: 'City', icon: <Compass className="w-4 h-4" /> },
              { id: 'hustle', label: 'Hustle', icon: <Briefcase className="w-4 h-4" /> },
              {
                id: 'chat',
                label: 'Chat',
                icon: <MessageCircle className="w-4 h-4" />,
                badge: unreadCount,
              },
              { id: 'ballot', label: 'Vote / Mirror', icon: <Sparkles className="w-4 h-4" /> },
            ] as { id: PhoneApp; label: string; icon: React.ReactNode; badge?: number }[]
          ).map((item) => {
            const active = activeApp === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  sound.playTap();
                  setActiveApp(item.id);
                }}
                className={`relative flex flex-col items-center justify-center gap-1 py-2 rounded-2xl transition cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {item.icon}
                <span className="font-mono-hud text-[9px] font-bold">{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute top-1 right-3 w-4 h-4 rounded-full bg-rose-500 text-white font-mono-hud text-[9px] font-extrabold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
