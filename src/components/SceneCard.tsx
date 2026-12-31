import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Radio,
  MessageCircle,
  Mic,
  Forward,
  Heart,
  Repeat2,
  MessageSquare,
  CheckCircle2,
  ArrowRight,
  Flame,
} from 'lucide-react';
import { Choice, Scenario, SceneVisual } from '../types/game';
import { sound } from '../utils/sound';

interface SceneCardProps {
  scenario: Scenario;
  selectedChoice: Choice | null;
  onSelectChoice: (choice: Choice) => void;
  onNext: () => void;
  isLastScenario: boolean;
}

const SceneVisualBanner: React.FC<{ visual: SceneVisual; badge: string; location: string }> = ({
  visual,
  badge,
  location,
}) => {
  const artworkMap: Partial<Record<SceneVisual, string>> = {
    danfo: '/art/hero-nigeria.jpg',
    nepa: '/art/scene-nepa.jpg',
    polling: '/art/scene-polling.jpg',
    breaking: '/art/ballot-mirror.jpg',
    japa: '/art/hero-nigeria.jpg',
    flood: '/art/scene-nepa.jpg',
    sunset: '/art/hero-nigeria.jpg',
  };

  const styles: Record<SceneVisual, { gradient: string; icon: string }> = {
    danfo: { gradient: 'from-yellow-500/30 via-amber-900/30 to-[#111915]', icon: '🚌' },
    whatsapp: { gradient: 'from-emerald-600/35 via-teal-950/50 to-[#111915]', icon: '💬' },
    timeline: { gradient: 'from-sky-500/25 via-slate-900/50 to-[#111915]', icon: '📱' },
    nepa: { gradient: 'from-rose-600/30 via-zinc-950/80 to-[#111915]', icon: '🕯️' },
    japa: { gradient: 'from-indigo-500/30 via-slate-900/50 to-[#111915]', icon: '✈️' },
    breaking: { gradient: 'from-rose-600/40 via-red-950/60 to-[#111915]', icon: '📺' },
    flood: { gradient: 'from-cyan-500/30 via-slate-900/50 to-[#111915]', icon: '🌧️' },
    polling: { gradient: 'from-emerald-500/35 via-emerald-950/60 to-[#111915]', icon: '🗳️' },
    sunset: { gradient: 'from-amber-500/30 via-rose-950/40 to-[#111915]', icon: '🌇' },
  };

  const cfg = styles[visual];
  const imgSrc = artworkMap[visual];

  if (imgSrc) {
    return (
      <div className="relative h-36 sm:h-40 w-full overflow-hidden border-b border-white/10">
        <img
          src={imgSrc}
          alt={badge}
          className="w-full h-full object-cover object-center animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111915] via-[#111915]/35 to-black/35" />
        <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between">
          <span className="px-2.5 py-0.5 rounded-full bg-black/75 backdrop-blur-md border border-[#FACC15]/40 font-mono-hud text-[10px] font-extrabold tracking-widest uppercase text-[#FACC15]">
            {cfg.icon} {badge}
          </span>
          {visual === 'polling' && <span className="text-lg drop-shadow">🇳🇬</span>}
        </div>
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-1.5 text-xs font-medium text-zinc-100 drop-shadow">
          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">{location}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-gradient-to-br ${cfg.gradient} px-4 pt-3.5 pb-3 border-b border-white/10`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl leading-none">{cfg.icon}</span>
          <div className="min-w-0">
            <span className="font-mono-hud text-[10px] font-extrabold tracking-widest uppercase text-[#FACC15] block">
              {badge}
            </span>
            <p className="text-[11px] text-zinc-300 flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">{location}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SceneCard: React.FC<SceneCardProps> = ({
  scenario,
  selectedChoice,
  onSelectChoice,
  onNext,
  isLastScenario,
}) => {
  // Staggered live WhatsApp message reveal for authentic phone feel
  const totalMsgs = scenario.messages?.length ?? 0;
  const [visibleMsgCount, setVisibleMsgCount] = useState(scenario.format === 'whatsapp' ? 1 : totalMsgs);

  // Subtle 15-second instinct tension bar (never locks you out, just adds thrill!)
  const [pressurePct, setPressurePct] = useState(100);

  useEffect(() => {
    setVisibleMsgCount(scenario.format === 'whatsapp' ? 1 : totalMsgs);
    setPressurePct(100);
  }, [scenario.id, scenario.format, totalMsgs]);

  useEffect(() => {
    if (scenario.format !== 'whatsapp' || visibleMsgCount >= totalMsgs) return;
    const timer = setTimeout(() => {
      sound.playMessage();
      setVisibleMsgCount((c) => c + 1);
    }, 650);
    return () => clearTimeout(timer);
  }, [scenario.format, visibleMsgCount, totalMsgs]);

  useEffect(() => {
    if (selectedChoice) return;
    const interval = setInterval(() => {
      setPressurePct((prev) => (prev <= 4 ? 4 : prev - 2));
    }, 300);
    return () => clearInterval(interval);
  }, [scenario.id, selectedChoice]);

  const isHeavyHit =
    selectedChoice &&
    ((selectedChoice.impact.visible.energy ?? 0) <= -12 ||
      (selectedChoice.impact.visible.naira ?? 0) <= -15);

  return (
    <div key={scenario.id} className={`animate-fade-up space-y-4 ${isHeavyHit ? 'animate-shake' : ''}`}>
      {/* Interactive Scene Card */}
      <section className="rounded-3xl bg-[#111915] border-2 border-white/10 overflow-hidden shadow-2xl">
        <SceneVisualBanner
          visual={scenario.visual}
          badge={scenario.badge}
          location={scenario.location}
        />

        <div className="p-4 sm:p-5 space-y-3.5">
          <h2 className="font-display text-xl font-extrabold text-white leading-tight">
            {scenario.title}
          </h2>
          <p className="text-[13.5px] text-zinc-200 leading-relaxed">{scenario.narrative}</p>

          {/* Live WhatsApp Phone Simulation with Typing Indicator */}
          {scenario.format === 'whatsapp' && scenario.messages && (
            <div className="rounded-2xl bg-[#0A1411] border border-emerald-500/25 overflow-hidden">
              <div className="bg-[#0F2C23] px-3.5 py-2.5 flex items-center gap-2.5 border-b border-emerald-500/20">
                <div className="w-7 h-7 rounded-full bg-emerald-500/25 flex items-center justify-center text-emerald-300">
                  <MessageCircle className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{scenario.chatGroupName}</p>
                  <p className="text-[10px] text-emerald-300 truncate">
                    {visibleMsgCount < totalMsgs ? 'typing...' : scenario.chatMembers}
                  </p>
                </div>
              </div>
              <div className="p-3 space-y-2">
                {scenario.messages.slice(0, visibleMsgCount).map((msg, idx) => (
                  <div
                    key={idx}
                    className="animate-pop-in rounded-2xl rounded-tl-sm bg-[#162722] border border-emerald-400/10 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-emerald-300">
                        {msg.sender}
                        {msg.role && <span className="font-normal text-zinc-400 ml-1">({msg.role})</span>}
                      </span>
                      <span className="font-mono-hud text-[9px] text-zinc-400">{msg.time}</span>
                    </div>
                    {msg.isForwarded && (
                      <div className="inline-flex items-center gap-1 text-[10px] italic text-[#FACC15]">
                        <Forward className="w-3 h-3" />
                        <span>Forwarded many times</span>
                      </div>
                    )}
                    {msg.isVoiceNote ? (
                      <div className="flex items-center gap-2 bg-black/35 rounded-xl px-2.5 py-2">
                        <div className="w-6 h-6 rounded-full bg-emerald-500/25 flex items-center justify-center text-emerald-300 shrink-0">
                          <Mic className="w-3 h-3" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1 mb-1">
                            {[3, 6, 4, 8, 5, 8, 4, 7, 3, 6].map((h, i) => (
                              <span
                                key={i}
                                className="w-1 rounded-full bg-emerald-400"
                                style={{ height: `${h * 2}px` }}
                              />
                            ))}
                            <span className="ml-auto font-mono-hud text-[9px] text-zinc-400">
                              {msg.voiceDuration}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-zinc-200 leading-snug">{msg.text}</p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-100 leading-relaxed">{msg.text}</p>
                    )}
                  </div>
                ))}
                {visibleMsgCount < totalMsgs && (
                  <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#162722] text-[10px] text-emerald-300 font-mono-hud">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:240ms]" />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* X / Twitter Feed Simulation */}
          {scenario.format === 'timeline' && scenario.posts && (
            <div className="space-y-2.5">
              {scenario.posts.map((post, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-black/60 border border-white/15 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-bold text-white truncate">{post.author}</span>
                      {post.verified && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 fill-sky-400/20 shrink-0" />
                      )}
                      <span className="text-[11px] text-zinc-500 truncate">{post.handle}</span>
                    </div>
                    <span className="text-[10px] text-zinc-500 shrink-0">{post.timestamp}</span>
                  </div>
                  <p className="text-xs text-zinc-100 leading-relaxed">{post.content}</p>
                  <div className="flex items-center gap-4 text-[10px] text-zinc-400 font-mono-hud">
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" /> {post.replies}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Repeat2 className="w-3.5 h-3.5 text-emerald-400" /> {post.reposts}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3 h-3 text-rose-400" /> {post.likes}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Breaking News Chyron */}
          {scenario.format === 'breaking' && scenario.breakingHeadline && (
            <div className="rounded-2xl bg-rose-950/45 border-2 border-rose-500/40 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-rose-300 font-mono-hud text-[10px] font-bold">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                <span>LIVE NATIONAL DESK</span>
              </div>
              <p className="font-display text-sm font-extrabold text-white">
                {scenario.breakingHeadline}
              </p>
              <p className="text-xs text-zinc-200 leading-relaxed">{scenario.breakingSubtext}</p>
            </div>
          )}
        </div>
      </section>

      {/* Action Deck OR Instant Consequence Card */}
      {!selectedChoice ? (
        <div className="space-y-2.5">
          {/* Instinct Tension Bar */}
          <div className="flex items-center justify-between px-1">
            <span className="font-mono-hud text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-1">
              <Flame className={`w-3 h-3 ${pressurePct < 35 ? 'text-rose-400 animate-pulse' : 'text-[#FACC15]'}`} />
              <span>{pressurePct < 35 ? 'Trust your gut — make the call' : 'Make your move'}</span>
            </span>
            <div className="w-20 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  pressurePct < 35 ? 'bg-rose-500' : 'bg-[#FACC15]'
                }`}
                style={{ width: `${pressurePct}%` }}
              />
            </div>
          </div>

          {scenario.choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => onSelectChoice(choice)}
              className="w-full text-left group p-3.5 rounded-2xl bg-[#151F1A] hover:bg-emerald-500/15 border-2 border-white/10 hover:border-[#FACC15] shadow-[0_4px_0_rgba(0,0,0,0.65)] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <span className="text-xl leading-none mt-0.5 shrink-0">{choice.emoji}</span>
                <div className="space-y-0.5">
                  <p className="text-[13.5px] font-bold text-white group-hover:text-[#FACC15] transition leading-snug">
                    {choice.label}
                  </p>
                  {choice.sublabel && (
                    <p className="text-[11.5px] text-zinc-400 leading-snug">{choice.sublabel}</p>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div
          className={`animate-pop-in rounded-3xl border-2 p-4 sm:p-5 space-y-3.5 ${
            isHeavyHit
              ? 'bg-rose-950/45 border-rose-400/60'
              : 'bg-emerald-950/50 border-emerald-400/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-hud text-[10px] font-extrabold uppercase tracking-widest text-[#FACC15]">
              {isHeavyHit ? '💥 E CHOKE — HEAVY HIT' : '⚡ WHAT HAPPENED'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {selectedChoice.impact.visible.energy !== undefined &&
                selectedChoice.impact.visible.energy !== 0 && (
                  <span
                    className={`font-mono-hud text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      selectedChoice.impact.visible.energy > 0
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    🔋 {selectedChoice.impact.visible.energy > 0 ? '+' : ''}
                    {selectedChoice.impact.visible.energy}
                  </span>
                )}
              {selectedChoice.impact.visible.naira !== undefined &&
                selectedChoice.impact.visible.naira !== 0 && (
                  <span
                    className={`font-mono-hud text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      selectedChoice.impact.visible.naira > 0
                        ? 'bg-yellow-500/20 text-[#FACC15]'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    💵 {selectedChoice.impact.visible.naira > 0 ? '+' : ''}
                    {selectedChoice.impact.visible.naira}
                  </span>
                )}
              {selectedChoice.impact.visible.clout !== undefined &&
                selectedChoice.impact.visible.clout !== 0 && (
                  <span
                    className={`font-mono-hud text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      selectedChoice.impact.visible.clout > 0
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-zinc-500/20 text-zinc-300'
                    }`}
                  >
                    🔥 {selectedChoice.impact.visible.clout > 0 ? '+' : ''}
                    {selectedChoice.impact.visible.clout}
                  </span>
                )}
            </div>
          </div>

          <p className="text-sm text-zinc-100 leading-relaxed">{selectedChoice.consequence}</p>

          <button
            type="button"
            onClick={onNext}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#FACC15] hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-sm uppercase tracking-wide shadow-[0_4px_0_#A16207] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
          >
            <span>{isLastScenario ? 'Unlock My Mirror 🪞' : 'Next Moment'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
