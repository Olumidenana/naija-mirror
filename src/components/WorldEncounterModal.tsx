import React, { useState } from 'react';
import { X, Fingerprint } from 'lucide-react';
import { WorldHotspot } from '../game3d/buildWorld';
import { ChoiceImpact, ChoiceTag } from '../types/game';
import { MiniGameNoiseSwatter } from './MiniGameNoiseSwatter';
import { MiniGameChaosShield } from './MiniGameChaosShield';
import { BALLOT_OPTIONS } from '../data/ballotOptions';
import { sound } from '../utils/sound';

export interface EncounterOutcome {
  hotspotId: WorldHotspot['id'];
  scenarioId: string;
  choiceId: string;
  choiceLabel: string;
  toast: string;
  impact: ChoiceImpact;
  tag?: ChoiceTag;
  finishGame?: boolean;
}

interface WorldEncounterModalProps {
  hotspot: WorldHotspot;
  zoneLabel: string;
  arrivalVehicle?: 'danfo' | 'keke' | 'okada' | 'propaganda' | 'car' | null;
  onComplete: (outcome: EncounterOutcome) => void;
  onClose: () => void;
  onInterstateTravel?: () => void;
  onFlightTravel?: () => void;
  onStepInsideApartment?: () => void;
}

export const WorldEncounterModal: React.FC<WorldEncounterModalProps> = ({
  hotspot,
  zoneLabel,
  arrivalVehicle = null,
  onComplete,
  onClose,
  onInterstateTravel,
  onFlightTravel,
  onStepInsideApartment,
}) => {
  const [selectedBallot, setSelectedBallot] = useState<'d6p-c1' | 'd6p-c2' | 'd6p-c3' | 'd6p-c4' | null>(null);
  const [elevatorFloor, setElevatorFloor] = useState<1 | 2 | 3>(1);
  const [holdPct, setHoldPct] = useState(0);
  const [holding, setHolding] = useState(false);

  React.useEffect(() => {
    if (!holding || !selectedBallot) return;
    const t = setInterval(() => {
      setHoldPct((p) => {
        if (p >= 100) {
          clearInterval(t);
          sound.playReveal();
          onComplete({
            hotspotId: 'polling-unit',
            scenarioId: 'day6-polling-unit',
            choiceId: selectedBallot,
            choiceLabel: selectedBallot,
            toast: '🗳️ Ballot stamped! Unlocking your Mirror Report...',
            impact: {
              visible: { energy: 6 },
              mental: { signalClarity: selectedBallot === 'd6p-c1' ? 12 : 4 },
              civic: {
                policyFocus: selectedBallot === 'd6p-c1' ? 18 : selectedBallot === 'd6p-c4' ? -8 : 6,
                longTermism: selectedBallot === 'd6p-c1' ? 18 : selectedBallot === 'd6p-c2' ? -16 : 6,
                institutionalTrust:
                  selectedBallot === 'd6p-c1' ? 16 : selectedBallot === 'd6p-c3' ? -18 : 4,
                civicGrit: 18,
              },
            },
            finishGame: true,
          });
          return 100;
        }
        return p + 12;
      });
    }, 55);
    return () => clearInterval(t);
  }, [holding, selectedBallot, onComplete]);

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 pointer-events-none flex justify-center p-2.5 sm:p-4 animate-fade-up">
      {/* Sleek GTA / Lagos-Life Bottom Dialogue Dock — Top 65% of the live 3D Nigerian world stays 100% VISIBLE! */}
      <div className="pointer-events-auto w-full max-w-[520px] rounded-[24px] bg-[#0D1511]/92 backdrop-blur-md border-2 border-[#FACC15]/55 shadow-[0_-12px_50px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col max-h-[46dvh]">
        {/* Header */}
        <div className="px-4 py-3 bg-[#121F19] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">{hotspot.emoji}</span>
            <div>
              <p className="font-mono-hud text-[9.5px] font-extrabold uppercase tracking-widest text-[#FACC15]">
                {zoneLabel} • 3D ENCOUNTER
              </p>
              <h2 className="font-display text-base font-extrabold text-white leading-tight">
                {hotspot.label}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onClose();
            }}
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-zinc-300 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Encounter Body */}
        <div className="p-4 overflow-y-auto space-y-3">
          {/* 1. BUS PARK DEBATE */}
          {hotspot.id === 'bus-park' && (
            <>
              <p className="font-display text-base font-bold text-white leading-snug">
                “Fuel &amp; transport just jumped 40%! Until we scatter everything, Nigeria can never
                work!” — Another passenger replies: “Our own mindset matters too!”
              </p>
              <div className="space-y-2">
                {[
                  {
                    id: 'd1-c1',
                    emoji: '🧠',
                    label: 'Speak up: citizen mindset & accountability matter too.',
                    toast: 'Half the bus nods! Sharp mind, slight battery tax.',
                    impact: {
                      visible: { energy: -6, clout: 10 },
                      mental: { agency: 16, signalClarity: 10 },
                      civic: { policyFocus: 12, institutionalTrust: 10, civicGrit: 12 },
                    },
                    tag: 'institutional-lean' as ChoiceTag,
                  },
                  {
                    id: 'd1-c2',
                    emoji: '🔥',
                    label: 'Back the angry man — leadership broke it, scatter the old system!',
                    toast: 'The whole park shouts "True talk!!" Adrenaline high.',
                    impact: {
                      visible: { energy: -4, clout: 12 },
                      mental: { agency: -6 },
                      civic: { institutionalTrust: -16, longTermism: -8 },
                    },
                    tag: 'disruptor-lean' as ChoiceTag,
                  },
                  {
                    id: 'd1-c3',
                    emoji: '🎧',
                    label: 'Earphones in — protect your peace and dodge the shouting.',
                    toast: 'Afrobeats on. Blood pressure flat. Peace +10 🔋',
                    impact: {
                      visible: { energy: 10, clout: -4 },
                      mental: { mentalResilience: 14, boundaries: 12 },
                      civic: { civicGrit: -6 },
                    },
                    tag: 'boundary-keeper' as ChoiceTag,
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onComplete({
                        hotspotId: 'bus-park',
                        scenarioId: 'day1-commute',
                        choiceId: opt.id,
                        choiceLabel: opt.label,
                        toast: opt.toast,
                        impact: opt.impact,
                        tag: opt.tag,
                      });
                    }}
                    className="w-full text-left p-3.5 rounded-2xl bg-[#15221C] hover:bg-emerald-500/20 border border-white/10 hover:border-[#FACC15] flex items-center gap-3 cursor-pointer transition"
                  >
                    <span className="text-xl">{opt.emoji}</span>
                    <span className="text-xs sm:text-sm font-bold text-white">{opt.label}</span>
                  </button>
                ))}
              </div>

              {onInterstateTravel && (
                <div className="pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playHorn();
                      onInterstateTravel();
                    }}
                    className="w-full py-3.5 px-4 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-xs sm:text-sm uppercase tracking-wide flex items-center justify-center gap-2 shadow-[0_4px_0_#A16207] cursor-pointer transition"
                  >
                    <span>🚌</span>
                    <span>Board Interstate Bus (Travel to Another State • -₦12,000)</span>
                  </button>
                </div>
              )}
            </>
          )}

          {/* 2. APARTMENT — LIVE NEPA BLACKOUT SURVIVAL */}
          {hotspot.id === 'apartment' && (
            <div className="space-y-3">
              {onStepInsideApartment && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    onStepInsideApartment();
                  }}
                  className="w-full py-3 px-4 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-display font-extrabold text-xs sm:text-sm uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <span>🚪</span>
                  <span>Step Inside My 3D Apartment Room</span>
                </button>
              )}
              <MiniGameChaosShield
                onComplete={(res) => {
                  const chosePeace = res.shieldSeconds >= 2;
                  onComplete({
                    hotspotId: 'apartment',
                    scenarioId: 'day2-nepa-burnout',
                    choiceId: chosePeace ? 'd2n-c2' : 'd2n-c1',
                    choiceLabel: chosePeace
                      ? 'Protected Peace during NEPA blackout'
                      : `Hustled ${res.hustledCount} alerts in the dark`,
                    toast: chosePeace
                      ? '🛡️ Peace Shield held! Nervous system intact.'
                      : `⚡ Hustled ${res.hustledCount} alerts — Naira up, Peace burning!`,
                    impact: {
                      visible: {
                        energy: chosePeace ? 14 : -14,
                        naira: res.hustledCount * 3,
                      },
                      mental: {
                        mentalResilience: chosePeace ? 18 : -14,
                        boundaries: chosePeace ? 16 : -10,
                      },
                      civic: { longTermism: chosePeace ? 8 : 0 },
                    },
                    tag: chosePeace ? 'boundary-keeper' : 'burnout-risk',
                  });
                }}
              />
            </div>
          )}

          {/* 3. GIST SQUARE BILLBOARD — LIVE NOISE STORM */}
          {hotspot.id === 'gist-square' && (
            <MiniGameNoiseSwatter
              onComplete={(res) => {
                const net = res.signalCaught * 5 - res.noiseTapped * 7;
                const baited = res.noiseTapped > res.signalCaught;
                onComplete({
                  hotspotId: 'gist-square',
                  scenarioId: 'day2-timeline',
                  choiceId: baited ? 'd2t-c2' : 'd2t-c1',
                  choiceLabel: `Caught ${res.signalCaught} facts, ${res.noiseTapped} noise`,
                  toast: `📡 Caught ${res.signalCaught} verified facts • ${res.noiseTapped} fake forwards!`,
                  impact: {
                    visible: {
                      energy: res.noiseTapped > 2 ? -10 : 6,
                      clout: res.signalCaught * 2,
                    },
                    mental: { signalClarity: net },
                    civic: { policyFocus: baited ? -10 : 14 },
                  },
                  tag: baited ? 'noise-prone' : 'signal-seeker',
                });
              }}
            />
          )}

          {/* 4. PALLIATIVE CANOPY — ₦10K + 5KG RICE */}
          {hotspot.id === 'palliative' && (
            <>
              <p className="font-display text-base font-bold text-white leading-snug">
                Ward Agent grins: “Country hard o! Take this ₦10,000 + 5kg rice bag—just remember
                us inside Polling Unit 014!”
              </p>
              <div className="space-y-2">
                {[
                  {
                    id: 'd6c-c1',
                    emoji: '😏',
                    label: 'Collect the ₦10k & rice — still vote your conscience inside.',
                    toast: '💵 +18 Naira! “Chop their money, use your head.”',
                    impact: {
                      visible: { naira: 18, energy: 4, clout: 6 },
                      mental: { agency: 6, boundaries: 4 },
                      civic: { institutionalTrust: -6, policyFocus: 4 },
                    },
                    tag: 'populist-lean' as ChoiceTag,
                  },
                  {
                    id: 'd6c-c2',
                    emoji: '✋',
                    label: 'Walk past untouched — “My next 4 years cost more than ₦10k.”',
                    toast: '✋ Unbuyable! Spine made of pure steel.',
                    impact: {
                      visible: { energy: 8, naira: -4 },
                      mental: { boundaries: 18, agency: 16, signalClarity: 8 },
                      civic: { policyFocus: 14, institutionalTrust: 14, longTermism: 14 },
                    },
                    tag: 'signal-seeker' as ChoiceTag,
                  },
                  {
                    id: 'd6c-c3',
                    emoji: '🍚',
                    label: 'Take the palliative and vote their way — “Belle first, abeg.”',
                    toast: '🍚 Tonight’s pot of stew is guaranteed.',
                    impact: {
                      visible: { naira: 20, energy: -4, clout: 4 },
                      mental: { agency: -12, boundaries: -10 },
                      civic: { policyFocus: -16, longTermism: -16, institutionalTrust: -10 },
                    },
                    tag: 'noise-prone' as ChoiceTag,
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onComplete({
                        hotspotId: 'palliative',
                        scenarioId: 'day6-palliative-cash',
                        choiceId: opt.id,
                        choiceLabel: opt.label,
                        toast: opt.toast,
                        impact: opt.impact,
                        tag: opt.tag,
                      });
                    }}
                    className="w-full text-left p-3.5 rounded-2xl bg-[#15221C] hover:bg-amber-500/20 border border-white/10 hover:border-[#FACC15] flex items-center gap-3 cursor-pointer transition"
                  >
                    <span className="text-xl">{opt.emoji}</span>
                    <span className="text-xs sm:text-sm font-bold text-white">{opt.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* REAL OPENSTREETMAP FILLING STATION ENCOUNTER */}
          {hotspot.id === 'osm-fuel' && (
            <div className="space-y-2.5">
              <p className="font-display text-sm sm:text-base font-bold text-white leading-snug">
                ⛽ {hotspot.label}: Pump attendant shakes head — “Petrol is ₦1,250/L today! Queue
                is moving slowly, motorists are debating the economy.”
              </p>
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  onComplete({
                    hotspotId: 'osm-fuel',
                    scenarioId: 'real-osm-fuel',
                    choiceId: 'osm-fuel-chat',
                    choiceLabel: `Talked to motorists at ${hotspot.label}`,
                    toast: '⛽ Real street pulse heard! Signal Clarity +8.',
                    impact: {
                      visible: { energy: -4, naira: -6 },
                      mental: { signalClarity: 8, agency: 6 },
                      civic: { policyFocus: 10 },
                    },
                    tag: 'signal-seeker',
                  });
                }}
                className="w-full text-left p-3 rounded-2xl bg-[#15221C] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400 text-xs sm:text-sm font-bold text-white cursor-pointer"
              >
                🗣️ Buy fuel (-₦3,000) &amp; ask motorists what they really expect from leadership
              </button>
            </div>
          )}

          {/* REAL OPENSTREETMAP NEIGHBORHOOD MARKET / SHOP ENCOUNTER */}
          {hotspot.id === 'osm-market' && (
            <div className="space-y-2.5">
              <p className="font-display text-sm sm:text-base font-bold text-white leading-snug">
                🛒 {hotspot.label}: Local trader smiles — “Welcome! Foodstuffs &amp; transport went
                up again this week. Want to buy hot food or help a neighbour?”
              </p>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    onComplete({
                      hotspotId: 'osm-market',
                      scenarioId: 'real-osm-market',
                      choiceId: 'osm-market-buy',
                      choiceLabel: `Bought fresh meal at ${hotspot.label}`,
                      toast: '🍲 Hot local meal! Peace +12, -₦2,000.',
                      impact: {
                        visible: { energy: 12, naira: -4 },
                        mental: { mentalResilience: 8 },
                        civic: {},
                      },
                      tag: 'boundary-keeper',
                    });
                  }}
                  className="w-full text-left p-3 rounded-2xl bg-[#15221C] hover:bg-amber-500/20 border border-white/10 hover:border-[#FACC15] text-xs sm:text-sm font-bold text-white cursor-pointer"
                >
                  🍲 Buy hot street meal (-₦2,000 • +12 Peace) &amp; gist with traders
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playMessage();
                    onComplete({
                      hotspotId: 'osm-market',
                      scenarioId: 'real-osm-market-hustle',
                      choiceId: 'osm-market-hustle',
                      choiceLabel: `Helped vendor with quick delivery at ${hotspot.label}`,
                      toast: '💰 +₦5,000 quick neighborhood hustle!',
                      impact: {
                        visible: { energy: -6, naira: 10 },
                        mental: { agency: 10 },
                        civic: { civicGrit: 6 },
                      },
                      tag: 'signal-seeker',
                    });
                  }}
                  className="w-full text-left p-3 rounded-2xl bg-[#15221C] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400 text-xs sm:text-sm font-bold text-white cursor-pointer"
                >
                  📦 Run a quick local errand for the shop (+₦5,000 • -6 Peace)
                </button>
              </div>
            </div>
          )}

          {/* 7. NAIJA PLAZA TOWER — INTERACTIVE MULTI-FLOOR ELEVATOR */}
          {hotspot.id === 'plaza-tower' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-black/50 border border-sky-400/35 p-3">
                <p className="font-mono-hud text-[10px] font-extrabold uppercase text-sky-300 mb-2">
                  🛗 ELEVATOR PANEL — CURRENTLY ON FLOOR {elevatorFloor}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {([1, 2, 3] as const).map((fl) => (
                    <button
                      key={fl}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setElevatorFloor(fl);
                      }}
                      className={`py-2 rounded-xl font-mono-hud text-xs font-extrabold cursor-pointer border transition ${
                        elevatorFloor === fl
                          ? 'bg-[#FACC15] text-zinc-950 border-white'
                          : 'bg-white/5 text-zinc-300 border-white/15 hover:bg-white/15'
                      }`}
                    >
                      {fl === 1 ? '1F • Bank' : fl === 2 ? '2F • Tech' : '3F • Roof'}
                    </button>
                  ))}
                </div>
              </div>

              {elevatorFloor === 1 && (
                <div className="space-y-2">
                  <p className="text-sm font-bold text-white">
                    🏦 Floor 1 Banking Hall: “Network is down! POS outside is charging ₦400 per ₦10k,
                    and the queue hasn’t moved in 40 minutes.”
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onComplete({
                        hotspotId: 'plaza-tower',
                        scenarioId: 'plaza-bank-queue',
                        choiceId: 'plz-f1-calm',
                        choiceLabel: 'Waited calmly & used digital banking instead of raging',
                        toast: '🏦 Calm under Nigerian banking friction! Mental Resilience +12.',
                        impact: {
                          visible: { energy: 4 },
                          mental: { mentalResilience: 12, boundaries: 8 },
                          civic: { institutionalTrust: 6, longTermism: 8 },
                        },
                        tag: 'boundary-keeper',
                      });
                    }}
                    className="w-full text-left p-3.5 rounded-2xl bg-[#15221C] hover:bg-sky-500/20 border border-white/10 hover:border-sky-400 text-xs sm:text-sm font-bold text-white cursor-pointer"
                  >
                    🧘‍♂️ Keep cool, switch to mobile transfer &amp; protect your blood pressure
                  </button>
                </div>
              )}

              {elevatorFloor === 2 && (
                <div className="space-y-2">
                  <p className="text-sm font-bold text-white">
                    💻 Floor 2 Tech Hub: “Remote client pays ₦15,000 bonus right now, but coworkers
                    are arguing fiercely over election polls!”
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onComplete({
                        hotspotId: 'plaza-tower',
                        scenarioId: 'plaza-tech-hub',
                        choiceId: 'plz-f2-ship',
                        choiceLabel: 'Shipped work for +₦15,000 and ignored office political noise',
                        toast: '💰 +₦15,000 earned! High focus, zero timeline drama.',
                        impact: {
                          visible: { naira: 30, energy: -4 },
                          mental: { agency: 14, signalClarity: 10 },
                          civic: { policyFocus: 8 },
                        },
                        tag: 'signal-seeker',
                      });
                    }}
                    className="w-full text-left p-3.5 rounded-2xl bg-[#15221C] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400 text-xs sm:text-sm font-bold text-white cursor-pointer"
                  >
                    🚀 Ship the work (+₦15,000) &amp; skip the loud office debate
                  </button>
                </div>
              )}

              {elevatorFloor === 3 && (
                <div className="space-y-2">
                  <p className="text-sm font-bold text-white">
                    ⚡ Floor 3 Elevator NEPA Flicker: Lights blink out for 15 seconds while the
                    building switches to diesel inverter! Everyone panics inside the lift.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onComplete({
                        hotspotId: 'plaza-tower',
                        scenarioId: 'plaza-elevator-nepa',
                        choiceId: 'plz-f3',
                        choiceLabel: 'Stayed calm & reassured others during elevator NEPA flicker',
                        toast: '🧠 Inverter kicked in! Composure under pressure +16.',
                        impact: {
                          visible: { energy: 8, clout: 10 },
                          mental: { mentalResilience: 16, agency: 12 },
                          civic: { longTermism: 10, civicGrit: 8 },
                        },
                        tag: 'signal-seeker',
                      });
                    }}
                    className="w-full text-left p-3.5 rounded-2xl bg-[#15221C] hover:bg-amber-500/20 border border-white/10 hover:border-[#FACC15] text-xs sm:text-sm font-bold text-white cursor-pointer"
                  >
                    🔦 Turn on phone flashlight, breathe deep &amp; calm everyone down
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 8. NIGERIAN AIRPORT TERMINAL — DOMESTIC FLIGHTS & INTERNATIONAL JAPA GATE */}
          {hotspot.id === 'airport-terminal' && (
            <div className="space-y-3">
              <p className="font-display text-base font-bold text-white leading-snug">
                ✈️ Departure Lounge: Domestic flights are boarding to Abuja, Lagos, Kano, Port
                Harcourt &amp; Enugu — and Gate 4 is the International Japa Boarding Queue.
              </p>

              {onFlightTravel && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playReveal();
                    onFlightTravel();
                  }}
                  className="w-full py-3.5 px-4 rounded-2xl bg-sky-400 hover:bg-sky-300 text-zinc-950 font-display font-extrabold text-xs sm:text-sm uppercase tracking-wide flex items-center justify-center gap-2 shadow-[0_4px_0_#0369A1] cursor-pointer transition"
                >
                  <span>✈️</span>
                  <span>Fly Domestic Across Nigeria (Pick Airport)</span>
                </button>
              )}

              <div className="space-y-2 pt-1 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    onComplete({
                      hotspotId: 'airport-terminal',
                      scenarioId: 'airport-japa-gate',
                      choiceId: 'air-japa',
                      choiceLabel: 'Boarded International Japa Gate — checked out of Nigeria’s election',
                      toast: '🛂 Japa mindset logged! Peace +12, Civic Grit -18.',
                      impact: {
                        visible: { energy: 12 },
                        mental: { boundaries: 12, mentalResilience: 8 },
                        civic: { civicGrit: -18, institutionalTrust: -14 },
                      },
                      tag: 'non-voter',
                    });
                  }}
                  className="w-full text-left p-3.5 rounded-2xl bg-[#15221C] hover:bg-purple-500/20 border border-white/10 hover:border-purple-400 flex items-center gap-3 cursor-pointer"
                >
                  <span className="text-xl">🛂</span>
                  <span className="text-xs sm:text-sm font-bold text-white">
                    Japa Gate: “I’m tired — give me a one-way ticket out of this stress.”
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    onComplete({
                      hotspotId: 'airport-terminal',
                      scenarioId: 'airport-japa-gate',
                      choiceId: 'air-stay',
                      choiceLabel: 'Turned back from Departure Gate — staying to build & vote',
                      toast: '🇳🇬 Rooted & resilient! Agency +16, Civic Grit +18.',
                      impact: {
                        visible: { energy: 4, clout: 10 },
                        mental: { agency: 16, signalClarity: 8 },
                        civic: { civicGrit: 18, longTermism: 14 },
                      },
                      tag: 'institutional-lean',
                    });
                  }}
                  className="w-full text-left p-3.5 rounded-2xl bg-[#15221C] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400 flex items-center gap-3 cursor-pointer"
                >
                  <span className="text-xl">🇳🇬</span>
                  <span className="text-xs sm:text-sm font-bold text-white">
                    Stay Home: “Nigeria is home — I’ll build here and make my ballot count.”
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* 6. POLICE CHECKPOINT — CONTEXT-AWARE (FOOT vs OKADA vs CAR!) */}
          {hotspot.id === 'police-checkpoint' && (
            <>
              <p className="font-display text-base font-bold text-white leading-snug">
                {arrivalVehicle === 'car'
                  ? '🚨 Officer taps your window: “Oga, park well! Where your tinted permit, fire extinguisher & papers?! Or you get small thing for the boys?”'
                  : arrivalVehicle === 'okada'
                  ? '🚨 Officer grabs the handlebar: “Okada stop!! No bike on express! Where your helmet & rider card — or settle the boys?”'
                  : '🚨 Officer steps in front of you on the sidewalk: “Young man stop there! Unlock your phone, open your bank app & WhatsApp — let me check what you do for a living! Or settle the boys?”'}
              </p>
              <div className="space-y-2">
                {[
                  {
                    id: 'pol-c1',
                    emoji: '📄',
                    label:
                      arrivalVehicle === 'car'
                        ? 'Stand firm & show complete car papers — “I no dey settle, check everything.”'
                        : 'Know your rights & stand firm — “Officer, you need a warrant to search my phone!”',
                    toast: '📄 Delayed 12 mins, zero bribe paid! Spine intact.',
                    impact: {
                      visible: { energy: -8, clout: 8 },
                      mental: { agency: 16, boundaries: 14, signalClarity: 8 },
                      civic: { institutionalTrust: 12, policyFocus: 12, civicGrit: 14 },
                    },
                    tag: 'signal-seeker' as ChoiceTag,
                  },
                  {
                    id: 'pol-c2',
                    emoji: '💵',
                    label: 'Drop ₦2,000 settlement — “Officer, abeg buy pure water, I dey rush.”',
                    toast: '💵 -₦2,000. “Carry go my oga!” Fast exit, quiet cynicism.',
                    impact: {
                      visible: { naira: -4, energy: 6 },
                      mental: { agency: -10, boundaries: -8 },
                      civic: { institutionalTrust: -16, longTermism: -12, policyFocus: -8 },
                    },
                    tag: 'populist-lean' as ChoiceTag,
                  },
                  {
                    id: 'pol-c3',
                    emoji: '📱',
                    label: 'Start recording on phone — “Nigerians, see wetin dey happen for road!”',
                    toast: '📱 Officer backs off immediately! Heart pounding, crowd cheering.',
                    impact: {
                      visible: { energy: -10, clout: 16 },
                      mental: { signalClarity: 14, boundaries: 14, mentalResilience: -4 },
                      civic: { institutionalTrust: -12, civicGrit: 16 },
                    },
                    tag: 'disruptor-lean' as ChoiceTag,
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      sound.playTap();
                      onComplete({
                        hotspotId: 'police-checkpoint',
                        scenarioId: 'live-police-checkpoint',
                        choiceId: opt.id,
                        choiceLabel: opt.label,
                        toast: opt.toast,
                        impact: opt.impact,
                        tag: opt.tag,
                      });
                    }}
                    className="w-full text-left p-3.5 rounded-2xl bg-[#15221C] hover:bg-rose-500/20 border border-white/10 hover:border-rose-400 flex items-center gap-3 cursor-pointer transition"
                  >
                    <span className="text-xl">{opt.emoji}</span>
                    <span className="text-xs sm:text-sm font-bold text-white">{opt.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* 5. POLLING UNIT 014 — BALLOT STAMP OR WALK OUT */}
          {hotspot.id === 'polling-unit' && (
            <div className="space-y-3 select-none">
              <p className="text-xs text-zinc-300 text-center">
                Pick the leadership style your instincts actually trust — then{' '}
                <strong className="text-[#FACC15]">HOLD</strong> to stamp your ballot (or walk out!).
              </p>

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
                        : 'border-white/10 bg-[#15221C] hover:border-white/30'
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
                className="relative w-full py-4 rounded-2xl bg-emerald-500 disabled:bg-white/10 disabled:text-zinc-500 text-zinc-950 font-display font-extrabold text-xs uppercase tracking-wider overflow-hidden cursor-pointer disabled:cursor-not-allowed touch-none"
              >
                <div
                  className="absolute inset-y-0 left-0 bg-[#FACC15] transition-all duration-75"
                  style={{ width: `${holdPct}%` }}
                />
                <span className="relative z-10 flex items-center justify-center gap-2">
                  <Fingerprint className="w-5 h-5" />
                  <span>
                    {!selectedBallot
                      ? 'Tap a Leadership Style Above'
                      : holding
                      ? `INKING BALLOT... ${holdPct}%`
                      : 'HOLD THUMB TO STAMP & UNLOCK MIRROR'}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playAlert();
                  onComplete({
                    hotspotId: 'polling-unit',
                    scenarioId: 'day6-polling-unit',
                    choiceId: 'd6p-c5',
                    choiceLabel: 'Walked out — did not vote',
                    toast: '🚷 You walked out of Polling Unit 014. Unlocking Mirror...',
                    impact: {
                      visible: { energy: 8 },
                      mental: { boundaries: 6 },
                      civic: { civicGrit: -32, institutionalTrust: -18 },
                    },
                    tag: 'non-voter',
                    finishGame: true,
                  });
                }}
                className="w-full py-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 font-mono-hud text-[11px] font-bold uppercase tracking-wider cursor-pointer"
              >
                🚷 Walk Out — Don’t Vote At All
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
