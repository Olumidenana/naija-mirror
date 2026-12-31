import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  RotateCcw,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { MirrorReport } from '../types/game';
import { buildChallengeUrl, getUnlocks } from '../utils/retention';
import { downloadMirrorCard } from '../utils/shareCard';
import { sound } from '../utils/sound';

interface MirrorReportViewProps {
  playerName: string;
  zoneLabel: string;
  report: MirrorReport;
  pulseData?: {
    live: boolean;
    totalRuns: number;
    avgVoteLikelihood: number;
    avgMentalIndex: number;
  } | null;
  onContinueLiving?: () => void;
  onReplay: () => void;
}

const RadarChart: React.FC<{ report: MirrorReport }> = ({ report }) => {
  const axes = [
    { label: 'Signal', value: report.mental.signalClarity },
    { label: 'Calm', value: report.mental.mentalResilience },
    { label: 'Agency', value: report.mental.agency },
    { label: 'Bounds', value: report.mental.boundaries },
  ];

  const cx = 125;
  const cy = 115;
  const maxR = 74;

  const getPoint = (index: number, pct: number) => {
    const angle = (Math.PI / 2) * index - Math.PI / 2;
    const r = (pct / 100) * maxR;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };

  const dataPoints = axes.map((a, i) => getPoint(i, a.value));
  const polygon = dataPoints.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <svg viewBox="0 0 250 230" className="w-full max-w-[235px] mx-auto overflow-visible">
      {[25, 50, 75, 100].map((ring) => (
        <polygon
          key={ring}
          points={axes
            .map((_, i) => {
              const p = getPoint(i, ring);
              return `${p.x},${p.y}`;
            })
            .join(' ')}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="1"
        />
      ))}
      {axes.map((_, i) => {
        const p = getPoint(i, 100);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={p.x}
            y2={p.y}
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1"
          />
        );
      })}
      <polygon
        points={polygon}
        fill="rgba(16, 185, 129, 0.28)"
        stroke="#34D399"
        strokeWidth="2.5"
      />
      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="4.5" fill="#FACC15" stroke="#0B100D" strokeWidth="2" />
      ))}
      <text x={cx} y={24} textAnchor="middle" fill="#E4E4E7" fontSize="11" fontWeight="700">
        Signal {axes[0].value}%
      </text>
      <text x={224} y={cy + 4} textAnchor="middle" fill="#E4E4E7" fontSize="11" fontWeight="700">
        Calm {axes[1].value}%
      </text>
      <text x={cx} y={216} textAnchor="middle" fill="#E4E4E7" fontSize="11" fontWeight="700">
        Agency {axes[2].value}%
      </text>
      <text x={26} y={cy + 4} textAnchor="middle" fill="#E4E4E7" fontSize="11" fontWeight="700">
        Bounds {axes[3].value}%
      </text>
    </svg>
  );
};

const TOTAL_SLIDES = 5;

export const MirrorReportView: React.FC<MirrorReportViewProps> = ({
  playerName,
  zoneLabel,
  report,
  pulseData,
  onContinueLiving,
  onReplay,
}) => {
  const [slide, setSlide] = useState(0);
  const [copied, setCopied] = useState(false);
  const unlocks = getUnlocks();

  const goNext = () => {
    sound.playTap();
    setSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1));
  };

  const goPrev = () => {
    sound.playTap();
    setSlide((s) => Math.max(0, s - 1));
  };

  const handleCopyShare = async () => {
    sound.playTap();
    const dareUrl = buildChallengeUrl(
      playerName,
      report.archetype.title,
      report.noiseImmunityScore
    );
    const text = [
      `🇳🇬 I just played NAIJA MIRROR (${zoneLabel}).`,
      `${report.archetype.emoji} My Archetype: ${report.archetype.title}`,
      `🧠 Mental Index: ${report.mentalCapacityIndex}/100 | Noise Shield: ${report.noiseImmunityScore}/100`,
      `🗳️ Will I Vote? ${report.voterAlignment.voteLikelihood}% (${report.voterAlignment.voterStatus})`,
      `🎯 Real Alignment: ${report.voterAlignment.candidateProfileTitle}`,
      `🧾 Receipt: ${report.receipts[0]?.headline ?? ''}`,
      dareUrl ? `🔥 Beat my score: ${dareUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failure gracefully
    }
  };

  return (
    <div className="min-h-screen bg-lagos-stage flex items-center justify-center sm:py-6 sm:px-4">
      <div className="w-full max-w-[440px] min-h-screen sm:min-h-[780px] sm:rounded-[34px] bg-[#0B100D] sm:border-[3px] sm:border-white/15 shadow-[0_25px_90px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col">
        {/* Top Danfo Strip */}
        <div className="h-2 w-full danfo-stripes shrink-0" />

        {/* Story Slide Progress Bars */}
        <div className="px-4 pt-3 pb-2 space-y-2 border-b border-white/10">
          <div className="flex gap-1.5">
            {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  sound.playTap();
                  setSlide(idx);
                }}
                className="h-1.5 flex-1 rounded-full bg-white/15 overflow-hidden cursor-pointer"
                aria-label={`Slide ${idx + 1}`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    idx < slide
                      ? 'bg-emerald-400 w-full'
                      : idx === slide
                      ? 'bg-[#FACC15] w-full'
                      : 'w-0'
                  }`}
                />
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <span className="font-mono-hud text-[10px] font-bold tracking-widest uppercase text-emerald-400">
              {playerName} • {zoneLabel}
            </span>
            <span className="font-mono-hud text-[10px] text-zinc-400">
              {slide + 1} / {TOTAL_SLIDES}
            </span>
          </div>
        </div>

        {/* Slide Content Area */}
        <div key={slide} className="flex-1 p-5 overflow-y-auto animate-fade-up flex flex-col justify-between">
          {/* SLIDE 1: WHO YOU REALLY ARE */}
          {slide === 0 && (
            <div className="space-y-4">
              <div className="text-center rounded-3xl bg-gradient-to-b from-emerald-500/20 via-[#121D17] to-[#0E1511] border-2 border-emerald-400/35 p-6 space-y-3">
                <span className="text-5xl block animate-float">{report.archetype.emoji}</span>
                <p className="font-mono-hud text-[10px] font-bold tracking-widest uppercase text-[#FACC15]">
                  THE VERDICT • WHO YOU ACTUALLY ARE
                </p>
                <h1 className="font-display text-3xl font-extrabold text-white leading-tight">
                  {report.archetype.title}
                </h1>
                <p className="text-xs sm:text-sm text-emerald-200 font-medium">
                  “{report.archetype.tagline}”
                </p>
              </div>

              <p className="text-[13.5px] text-zinc-200 leading-relaxed">
                {report.archetype.summary}
              </p>

              <div className="space-y-2.5">
                <div className="rounded-2xl bg-emerald-950/50 border border-emerald-500/25 p-3.5">
                  <p className="font-mono-hud text-[10px] font-bold uppercase text-emerald-300 mb-1">
                    💎 Hidden Superpower
                  </p>
                  <p className="text-xs text-zinc-200 leading-relaxed">
                    {report.archetype.hiddenStrength}
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-950/40 border border-rose-500/25 p-3.5">
                  <p className="font-mono-hud text-[10px] font-bold uppercase text-rose-300 mb-1">
                    ⚠️ Quiet Blind Spot
                  </p>
                  <p className="text-xs text-zinc-200 leading-relaxed">
                    {report.archetype.blindSpot}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 2: DESPITE WHAT YOU SAY — THE RECEIPTS */}
          {slide === 1 && (
            <div className="space-y-4">
              <div>
                <p className="font-mono-hud text-[10px] font-extrabold tracking-widest uppercase text-[#FACC15] mb-1">
                  🧾 HOW YOU ACTUALLY MOVE
                </p>
                <h2 className="font-display text-2xl font-extrabold text-white leading-tight">
                  The Mirror Caught These Patterns
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  No judgment — just the unfiltered instincts your choices revealed:
                </p>
              </div>

              <div className="space-y-3">
                {report.receipts.map((r, i) => (
                  <div
                    key={i}
                    className={`rounded-2xl p-4 border-2 space-y-1.5 ${
                      r.tone === 'contradiction'
                        ? 'bg-amber-950/35 border-[#FACC15]/40'
                        : r.tone === 'strength'
                        ? 'bg-emerald-950/40 border-emerald-400/35'
                        : 'bg-rose-950/35 border-rose-400/35'
                    }`}
                  >
                    <span
                      className={`font-mono-hud text-[10px] font-extrabold uppercase tracking-wider ${
                        r.tone === 'contradiction'
                          ? 'text-[#FACC15]'
                          : r.tone === 'strength'
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {r.kicker}
                    </span>
                    <h3 className="font-display text-base font-bold text-white leading-snug">
                      {r.headline}
                    </h3>
                    <p className="text-xs text-zinc-200 leading-relaxed">{r.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 3: ELECTION TRUTH — WILL YOU VOTE & WHO YOU ALIGN WITH */}
          {slide === 2 && (
            <div className="space-y-4">
              <div>
                <p className="font-mono-hud text-[10px] font-extrabold tracking-widest uppercase text-[#FACC15] mb-1">
                  🗳️ BEYOND THE SOCIAL MEDIA NOISE
                </p>
                <h2 className="font-display text-2xl font-extrabold text-white leading-tight">
                  Your Real Presidential Ballot Truth
                </h2>
              </div>

              {/* Turnout Gauge */}
              <div className="rounded-2xl bg-black/50 border-2 border-white/10 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-300">Will You Actually Vote?</span>
                  <span
                    className={`font-mono-hud text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                      report.voterAlignment.voteLikelihood < 40
                        ? 'bg-rose-500/20 text-rose-300'
                        : report.voterAlignment.voteLikelihood < 65
                        ? 'bg-amber-500/20 text-[#FACC15]'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {report.voterAlignment.voteLikelihood}% • {report.voterAlignment.voterStatus}
                  </span>
                </div>
                <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      report.voterAlignment.voteLikelihood < 40
                        ? 'bg-rose-400'
                        : report.voterAlignment.voteLikelihood < 65
                        ? 'bg-[#FACC15]'
                        : 'bg-emerald-400'
                    }`}
                    style={{ width: `${report.voterAlignment.voteLikelihood}%` }}
                  />
                </div>
              </div>

              {/* Matched Candidate Profile */}
              <div className="rounded-3xl bg-gradient-to-br from-amber-500/15 via-[#131A16] to-[#0E1511] border-2 border-[#FACC15]/35 overflow-hidden">
                <div className="relative h-28 w-full overflow-hidden">
                  <img
                    src="/art/ballot-mirror.jpg"
                    alt="Nigerian Presidential Ballot Mirror"
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#131A16] via-transparent to-transparent" />
                </div>
                <div className="p-4 pt-2 space-y-2">
                  <p className="font-mono-hud text-[10px] text-zinc-400 uppercase">
                    Most Likely To Align With:
                  </p>
                  <h3 className="font-display text-xl font-extrabold text-white">
                    {report.voterAlignment.candidateProfileTitle}
                  </h3>
                  <p className="text-xs text-[#FACC15]/90">{report.voterAlignment.subtitle}</p>
                  <p className="text-xs text-zinc-200 leading-relaxed pt-1">
                    {report.voterAlignment.socialMediaVsReality}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 space-y-2">
                <p className="font-mono-hud text-[10px] font-bold uppercase text-zinc-400">
                  What Your Instincts Actually Prioritized
                </p>
                <ul className="space-y-1.5">
                  {report.voterAlignment.whatYouActuallyPrioritize.map((item, i) => (
                    <li key={i} className="text-xs text-zinc-200 flex items-start gap-2">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* SLIDE 4: MENTAL X-RAY */}
          {slide === 3 && (
            <div className="space-y-4">
              <div>
                <p className="font-mono-hud text-[10px] font-extrabold tracking-widest uppercase text-emerald-400 mb-1">
                  🧠 MENTAL AWARENESS & CAPACITY
                </p>
                <h2 className="font-display text-2xl font-extrabold text-white leading-tight">
                  Your Mind Under Nigerian Pressure
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-emerald-950/40 border border-emerald-400/30 p-3.5 text-center">
                  <p className="font-mono-hud text-[10px] text-zinc-400 uppercase">Mental Index</p>
                  <p className="font-display text-3xl font-extrabold text-emerald-400">
                    {report.mentalCapacityIndex}
                    <span className="text-xs text-zinc-500">/100</span>
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-950/35 border border-[#FACC15]/30 p-3.5 text-center">
                  <p className="font-mono-hud text-[10px] text-zinc-400 uppercase">Noise Shield</p>
                  <p className="font-display text-3xl font-extrabold text-[#FACC15]">
                    {report.noiseImmunityScore}
                    <span className="text-xs text-zinc-500">/100</span>
                  </p>
                </div>
              </div>

              <div className="rounded-3xl bg-black/40 border border-white/10 p-3">
                <RadarChart report={report} />
              </div>

              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-sky-500/20 flex items-center justify-center text-sky-300 shrink-0">
                  <Timer className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    {report.instinctStyle.label}{' '}
                    <span className="font-mono-hud text-sky-300 font-normal">
                      ({report.instinctStyle.avgSeconds}s avg)
                    </span>
                  </p>
                  <p className="text-[11.5px] text-zinc-300 leading-relaxed mt-0.5">
                    {report.instinctStyle.insight}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 5: WHAT TO WORK ON + SHARE CARD */}
          {slide === 4 && (
            <div className="space-y-4">
              <div>
                <p className="font-mono-hud text-[10px] font-extrabold tracking-widest uppercase text-emerald-300 mb-1">
                  🚀 OPTIONAL POWER-UPS
                </p>
                <h2 className="font-display text-2xl font-extrabold text-white leading-tight">
                  Your Next-Level Unlocks
                </h2>
              </div>

              <div className="space-y-2.5">
                {report.growthAreas.map((area, idx) => (
                  <div
                    key={area.axis}
                    className="rounded-2xl bg-black/45 border border-white/10 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-white">
                        0{idx + 1}. {area.title}
                      </h3>
                      <span className="font-mono-hud text-[10px] text-rose-300 shrink-0">
                        {area.score}%
                      </span>
                    </div>
                    <p className="text-[11.5px] text-zinc-300 leading-snug">{area.diagnosis}</p>
                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-2 flex items-start gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <p className="text-[11px] text-emerald-100 leading-snug">{area.habit}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Live Nationwide Pulse Banner (when deployed on Cloudflare Workers KV) */}
              {pulseData && pulseData.live && pulseData.totalRuns > 0 && (
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/30 p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono-hud text-[9.5px] font-bold uppercase text-emerald-300">
                      🌍 LIVE NIGERIA PULSE ({pulseData.totalRuns.toLocaleString()} PLAYERS)
                    </p>
                    <p className="text-[11px] text-zinc-200 mt-0.5">
                      National Avg Turnout: <strong className="text-[#FACC15]">{pulseData.avgVoteLikelihood}%</strong> • Avg Mental Index: <strong className="text-emerald-300">{pulseData.avgMentalIndex}/100</strong>
                    </p>
                  </div>
                </div>
              )}

              {/* Archetype Collection Progress */}
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5 flex items-center justify-between">
                <span className="font-mono-hud text-[10px] font-bold text-[#FACC15]">
                  🏆 COLLECTION: {unlocks.archetypes.length}/6 ARCHETYPES UNLOCKED
                </span>
                <span className="text-[10px] text-zinc-400">Try another zone!</span>
              </div>

              {/* Share & Download Actions */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    downloadMirrorCard(playerName, zoneLabel, report);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-sm uppercase tracking-wide shadow-[0_4px_0_#A16207] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Mirror Card (PNG)</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyShare}
                    className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Dare a Friend</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onContinueLiving ?? onReplay}
                    className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-semibold text-xs transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{onContinueLiving ? 'Keep Living →' : 'Play Again'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Slide Navigation Bar */}
        <div className="px-5 py-3.5 border-t border-white/10 bg-[#090D0B] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goPrev}
            disabled={slide === 0}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-30 text-xs font-bold text-zinc-200 transition cursor-pointer disabled:cursor-not-allowed"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          {slide < TOTAL_SLIDES - 1 ? (
            <button
              type="button"
              onClick={goNext}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-display font-extrabold text-xs uppercase tracking-wider shadow-[0_3px_0_#065F46] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
            >
              <span>
                {slide === 0
                  ? 'See My Receipts 🧾'
                  : slide === 1
                  ? 'See Ballot Truth 🗳️'
                  : slide === 2
                  ? 'See Mental X-Ray 🧠'
                  : 'Power-Ups & Share 🚀'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onReplay}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>New Run</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
