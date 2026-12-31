import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SwipeCardData, SwipeOption } from '../data/swipeDeck';
import { SceneVisual } from '../types/game';

interface SwipeCardStageProps {
  card: SwipeCardData;
  onCommit: (side: 'left' | 'right', option: SwipeOption) => void;
}

const ART_MAP: Record<SceneVisual, string> = {
  danfo: '/art/hero-nigeria.jpg',
  whatsapp: '/art/scene-nepa.jpg',
  timeline: '/art/hero-nigeria.jpg',
  nepa: '/art/scene-nepa.jpg',
  japa: '/art/hero-nigeria.jpg',
  breaking: '/art/ballot-mirror.jpg',
  flood: '/art/scene-nepa.jpg',
  polling: '/art/scene-polling.jpg',
  sunset: '/art/hero-nigeria.jpg',
};

export const SwipeCardStage: React.FC<SwipeCardStageProps> = ({ card, onCommit }) => {
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [flyingOut, setFlyingOut] = useState<'left' | 'right' | null>(null);
  const startXRef = useRef<number | null>(null);

  const triggerCommit = (side: 'left' | 'right') => {
    if (flyingOut) return;
    setFlyingOut(side);
    setTimeout(() => {
      onCommit(side, side === 'left' ? card.left : card.right);
      setFlyingOut(null);
      setDragX(0);
    }, 240);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (flyingOut) return;
    startXRef.current = e.clientX;
    setIsDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || startXRef.current === null) return;
    const dx = e.clientX - startXRef.current;
    setDragX(Math.max(-160, Math.min(160, dx)));
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    startXRef.current = null;
    if (dragX < -65) {
      triggerCommit('left');
    } else if (dragX > 65) {
      triggerCommit('right');
    } else {
      setDragX(0);
    }
  };

  const effectiveX = flyingOut === 'left' ? -360 : flyingOut === 'right' ? 360 : dragX;
  const rotation = effectiveX * 0.08;
  const leftOpacity = Math.min(1, Math.max(0, -dragX / 70));
  const rightOpacity = Math.min(1, Math.max(0, dragX / 70));

  return (
    <div key={card.id} className="flex flex-col justify-between h-full gap-4 animate-pop-in select-none">
      {/* Swipe Instruction Pill */}
      <div className="flex items-center justify-between px-1">
        <span className="font-mono-hud text-[10px] font-bold uppercase tracking-widest text-rose-300/80">
          ← SWIPE LEFT
        </span>
        <span className="font-mono-hud text-[10px] font-extrabold uppercase tracking-widest text-[#FACC15]">
          DRAG CARD OR TAP
        </span>
        <span className="font-mono-hud text-[10px] font-bold uppercase tracking-widest text-emerald-300/80">
          SWIPE RIGHT →
        </span>
      </div>

      {/* Draggable Physics Card */}
      <div className="relative flex-1 flex items-center justify-center py-1">
        {/* Stacked Card Shadow Behind */}
        <div className="absolute inset-x-3 top-4 bottom-0 rounded-[28px] bg-white/[0.04] border border-white/10 scale-[0.95] pointer-events-none" />

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            transform: `translateX(${effectiveX}px) rotate(${rotation}deg)`,
            transition: isDragging ? 'none' : 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
            touchAction: 'none',
          }}
          className="relative w-full rounded-[28px] bg-[#121B16] border-2 border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden cursor-grab active:cursor-grabbing"
        >
          {/* Dynamic Swipe Stamps */}
          {leftOpacity > 0.08 && (
            <div
              style={{ opacity: leftOpacity }}
              className="absolute top-6 right-4 z-20 px-3 py-1.5 rounded-xl bg-rose-500 text-white font-display font-extrabold text-sm tracking-wider rotate-6 border-2 border-white shadow-xl pointer-events-none"
            >
              {card.left.stamp}
            </div>
          )}
          {rightOpacity > 0.08 && (
            <div
              style={{ opacity: rightOpacity }}
              className="absolute top-6 left-4 z-20 px-3 py-1.5 rounded-xl bg-emerald-400 text-zinc-950 font-display font-extrabold text-sm tracking-wider -rotate-6 border-2 border-white shadow-xl pointer-events-none"
            >
              {card.right.stamp}
            </div>
          )}

          {/* Animated Artwork Top */}
          <div className="relative h-48 sm:h-52 w-full overflow-hidden">
            <img
              src={ART_MAP[card.visual]}
              alt={card.badge}
              draggable={false}
              className="w-full h-full object-cover object-center animate-ken-burns pointer-events-none"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121B16] via-[#121B16]/25 to-black/40" />
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md border border-[#FACC15]/40 font-mono-hud text-[10px] font-extrabold tracking-widest uppercase text-[#FACC15]">
              {card.badge}
            </span>
            <span className="absolute bottom-2.5 left-3.5 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md text-xs font-bold text-emerald-300">
              {card.speaker}
            </span>
          </div>

          {/* Punchy 1-Line Dialogue */}
          <div className="p-5 text-center space-y-2">
            <p className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
              {card.prompt}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Tap Left / Right Arcade Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => triggerCommit('left')}
          className="p-3.5 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border-2 border-rose-400/40 text-left shadow-[0_4px_0_rgba(0,0,0,0.6)] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
        >
          <div className="flex items-center gap-1 text-rose-300 font-mono-hud text-[10px] font-extrabold uppercase mb-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{card.left.stamp}</span>
          </div>
          <p className="text-xs font-bold text-white leading-snug">{card.left.label}</p>
        </button>

        <button
          type="button"
          onClick={() => triggerCommit('right')}
          className="p-3.5 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border-2 border-emerald-400/40 text-left shadow-[0_4px_0_rgba(0,0,0,0.6)] active:translate-y-[3px] active:shadow-none transition-all cursor-pointer"
        >
          <div className="flex items-center justify-end gap-1 text-emerald-300 font-mono-hud text-[10px] font-extrabold uppercase mb-1">
            <span>{card.right.stamp}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <p className="text-xs font-bold text-white leading-snug text-right">{card.right.label}</p>
        </button>
      </div>
    </div>
  );
};
