import React from 'react';
import { AvatarConfig } from '../types/avatar';

interface SpiderVerseActorProps {
  config: AvatarConfig;
  name?: string;
  roleBadge?: string;
  walking?: boolean;
  facingLeft?: boolean;
  speech?: string | null;
  scale?: number;
}

/**
 * Crisp Spider-Verse / Afro-Comic animated Nigerian character sprite!
 * Renders bold comic ink outlines, halftone sheen, your exact Afro / Fila / Zanna / Red Cap / Bucket Hat,
 * Skin Tone, Outfit, Facial Expression, animated walking stride, and floating comic speech bubbles!
 */
export const SpiderVerseActor: React.FC<SpiderVerseActorProps> = ({
  config,
  name,
  roleBadge,
  walking = false,
  facingLeft = false,
  speech,
  scale = 1,
}) => {
  const skin = config.skinTone || '#5C3422';
  const outfit = config.outfitColor || '#10B981';
  const expr = config.expression ?? 'smile';

  return (
    <div
      style={{ transform: `scale(${scale})` }}
      className="relative flex flex-col items-center pointer-events-none select-none"
    >
      {/* Live Comic Speech Bubble */}
      {speech && (
        <div className="mb-1.5 max-w-[190px] px-2.5 py-1.5 rounded-2xl bg-white text-slate-950 border-2 border-slate-950 shadow-[3px_3px_0_#09090B] text-[10px] font-extrabold leading-snug text-center animate-pop-in">
          {speech}
        </div>
      )}

      {/* Name & Role Tag (Lagos Life Multiplayer style) */}
      {(name || roleBadge) && (
        <div className="mb-0.5 flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/85 border border-white/25 shadow">
          {name && <span className="font-display text-[9.5px] font-extrabold text-white">{name}</span>}
          {roleBadge && (
            <span className="font-mono-hud text-[8px] font-bold text-[#FACC15] uppercase">
              {roleBadge}
            </span>
          )}
        </div>
      )}

      {/* Animated Spider-Verse Character SVG */}
      <svg
        viewBox="0 0 90 140"
        className={`w-16 h-24 sm:w-20 sm:h-28 drop-shadow-[0_8px_10px_rgba(0,0,0,0.55)] transition-transform duration-150 ${
          facingLeft ? '-scale-x-100' : ''
        } ${walking ? 'animate-bounce' : ''}`}
      >
        {/* Ground Contact Shadow */}
        <ellipse cx="45" cy="133" rx="22" ry="5.5" fill="rgba(0,0,0,0.45)" />

        {/* Legs & Stylish High-Top Sneakers */}
        <g>
          <rect
            x={walking ? '28' : '31'}
            y="88"
            width="11"
            height="34"
            rx="5"
            fill="#18181B"
            stroke="#09090B"
            strokeWidth="3"
          />
          <rect
            x={walking ? '50' : '48'}
            y={walking ? '84' : '88'}
            width="11"
            height="34"
            rx="5"
            fill="#18181B"
            stroke="#09090B"
            strokeWidth="3"
          />
          {/* Sneakers with Spider-Verse White Soles */}
          <rect x={walking ? '25' : '28'} y="118" width="17" height="10" rx="4" fill="#F8FAFC" stroke="#09090B" strokeWidth="3" />
          <rect x={walking ? '48' : '46'} y={walking ? '114' : '118'} width="17" height="10" rx="4" fill="#F8FAFC" stroke="#09090B" strokeWidth="3" />
          <rect x={walking ? '27' : '30'} y="118" width="12" height="4" rx="2" fill="#EF4444" />
          <rect x={walking ? '50' : '48'} y={walking ? '114' : '118'} width="12" height="4" rx="2" fill="#EF4444" />
        </g>

        {/* Torso / Nigerian Outfit (Bold Spider-Verse Ink Outline) */}
        <path
          d="M25,54 Q45,48 65,54 L61,94 Q45,98 29,94 Z"
          fill={config.outfit === 'nysc' ? '#4D7C0F' : outfit}
          stroke="#09090B"
          strokeWidth="3.5"
        />
        {/* Outfit Collar / Native Embroidery Accent */}
        {config.outfit === 'native' ? (
          <path d="M39,54 L45,76 L51,54" fill="none" stroke="#FACC15" strokeWidth="3.2" strokeLinecap="round" />
        ) : (
          <path d="M37,54 Q45,62 53,54" fill="none" stroke="#F8FAFC" strokeWidth="2.8" strokeLinecap="round" />
        )}

        {/* Arms */}
        <rect
          x="15"
          y={walking ? '56' : '58'}
          width="11"
          height="32"
          rx="5.5"
          fill={config.outfit === 'nysc' ? '#4D7C0F' : outfit}
          stroke="#09090B"
          strokeWidth="3"
        />
        <circle cx="20.5" cy={walking ? '90' : '92'} r="5" fill={skin} stroke="#09090B" strokeWidth="2.5" />
        <rect
          x="64"
          y={walking ? '60' : '58'}
          width="11"
          height="32"
          rx="5.5"
          fill={config.outfit === 'nysc' ? '#4D7C0F' : outfit}
          stroke="#09090B"
          strokeWidth="3"
        />
        <circle cx="69.5" cy={walking ? '94' : '92'} r="5" fill={skin} stroke="#09090B" strokeWidth="2.5" />

        {/* Neck */}
        <rect x="39" y="42" width="12" height="12" rx="4" fill={skin} stroke="#09090B" strokeWidth="2.5" />

        {/* Afro / Braids Back Hair Layer */}
        {config.headwear === 'afro' && (
          <g fill="#111111" stroke="#09090B" strokeWidth="3">
            <circle cx="45" cy="22" r="22" />
            <circle cx="27" cy="26" r="11" />
            <circle cx="63" cy="26" r="11" />
            <circle cx="34" cy="11" r="10" />
            <circle cx="56" cy="11" r="10" />
          </g>
        )}
        {config.headwear === 'braids' && (
          <g fill="#111111" stroke="#09090B" strokeWidth="2.8">
            <ellipse cx="45" cy="20" rx="20" ry="15" />
            <rect x="20" y="24" width="7" height="36" rx="3.5" />
            <rect x="27" y="28" width="7" height="34" rx="3.5" />
            <rect x="56" y="28" width="7" height="34" rx="3.5" />
            <rect x="63" y="24" width="7" height="36" rx="3.5" />
          </g>
        )}
        {config.headwear === 'gele' && (
          <g>
            <path
              d="M21,24 Q45,-4 69,24 L62,14 Q45,4 28,14 Z"
              fill="#F59E0B"
              stroke="#09090B"
              strokeWidth="3.2"
            />
            <ellipse cx="45" cy="14" rx="22" ry="9" fill="#D97706" stroke="#09090B" strokeWidth="3" />
          </g>
        )}

        {/* Expressive Spider-Verse Head */}
        <ellipse cx="45" cy="31" rx="16.5" ry="18" fill={skin} stroke="#09090B" strokeWidth="3.2" />

        {/* Ears */}
        <circle cx="28" cy="32" r="4" fill={skin} stroke="#09090B" strokeWidth="2.5" />
        <circle cx="62" cy="32" r="4" fill={skin} stroke="#09090B" strokeWidth="2.5" />

        {/* Expressive Cartoon Eyes with Bright White Sparkle Catchlights! */}
        <ellipse cx="38.5" cy="30" rx="3.4" ry={expr === 'sleepy' ? '1.3' : '3.6'} fill="#FFFFFF" stroke="#09090B" strokeWidth="1.4" />
        <ellipse cx="51.5" cy="30" rx="3.4" ry={expr === 'sleepy' ? '1.3' : '3.6'} fill="#FFFFFF" stroke="#09090B" strokeWidth="1.4" />
        <circle cx="39.2" cy="30.2" r="1.8" fill="#09090B" />
        <circle cx="52.2" cy="30.2" r="1.8" fill="#09090B" />
        <circle cx="38.3" cy="29.1" r="0.8" fill="#FFFFFF" />
        <circle cx="51.3" cy="29.1" r="0.8" fill="#FFFFFF" />

        {/* Eyebrows */}
        <line
          x1="34"
          y1={expr === 'stressed' ? '23.5' : '24.5'}
          x2="42.5"
          y2={expr === 'stressed' ? '25.8' : '24.2'}
          stroke="#09090B"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <line
          x1="47.5"
          y1={expr === 'stressed' ? '25.8' : '24.2'}
          x2="56"
          y2={expr === 'stressed' ? '23.5' : '24.5'}
          stroke="#09090B"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Expression-driven Mouth */}
        {expr === 'smile' ? (
          <path d="M39,39 Q45,45 51,39" fill="none" stroke="#1E100A" strokeWidth="2.4" strokeLinecap="round" />
        ) : expr === 'surprised' ? (
          <circle cx="45" cy="40" r="3" fill="#1E100A" />
        ) : (
          <line x1="40" y1="40.5" x2="50" y2="40.5" stroke="#1E100A" strokeWidth="2.4" strokeLinecap="round" />
        )}

        {/* Nigerian Headwear & Hair Styles */}
        {config.headwear === 'lowcut' && (
          <path d="M29,24 Q45,10 61,24 Q45,18 29,24 Z" fill="#111111" stroke="#09090B" strokeWidth="2.5" />
        )}
        {config.headwear === 'fila' && (
          <path d="M30,19 L60,15 L57,5 L32,8 Z" fill="#FACC15" stroke="#09090B" strokeWidth="3" />
        )}
        {config.headwear === 'zanna' && (
          <g>
            <rect x="30" y="7" width="30" height="14" rx="4" fill="#10B981" stroke="#09090B" strokeWidth="3" />
            <line x1="30" y1="16" x2="60" y2="16" stroke="#FACC15" strokeWidth="3" />
          </g>
        )}
        {config.headwear === 'redcap' && (
          <rect x="31" y="7" width="28" height="13" rx="5" fill="#DC2626" stroke="#09090B" strokeWidth="3" />
        )}
        {config.headwear === 'bucket' && (
          <g>
            <path d="M23,20 Q45,15 67,20 L60,12 L30,12 Z" fill="#0F172A" stroke="#09090B" strokeWidth="2.8" />
            <rect x="31" y="6" width="28" height="10" rx="4" fill="#0F172A" stroke="#09090B" strokeWidth="2.8" />
          </g>
        )}
      </svg>
    </div>
  );
};
