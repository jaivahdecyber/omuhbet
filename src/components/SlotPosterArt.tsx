import React from 'react';
import { CasinoGame, SlotPosterTheme } from '../types/betting';

interface ThemeStyle {
  bg: string;
  accent: string;
  titleColor: string;
  subtitle?: string;
}

const THEME_STYLES: Record<SlotPosterTheme, ThemeStyle> = {
  medusa: {
    bg: 'from-[#064E3B] via-[#0B3B49] to-[#081A2E]',
    accent: '#34D399',
    titleColor: '#FDE047',
  },
  fruits: {
    bg: 'from-[#5B0E42] via-[#7F1D1D] to-[#2B081B]',
    accent: '#FACC15',
    titleColor: '#FDE047',
  },
  'crown-pot': {
    bg: 'from-[#450A0A] via-[#7C2D12] to-[#1F0704]',
    accent: '#F59E0B',
    titleColor: '#FDE68A',
  },
  buffalo: {
    bg: 'from-[#78350F] via-[#B45309] to-[#291303]',
    accent: '#FBBF24',
    titleColor: '#FEF08A',
  },
  clover: {
    bg: 'from-[#064E3B] via-[#15803D] to-[#052E16]',
    accent: '#4ADE80',
    titleColor: '#DCFCE7',
  },
  'fiery-777': {
    bg: 'from-[#311042] via-[#7E122B] to-[#160824]',
    accent: '#FB7185',
    titleColor: '#FEF08A',
  },
  'super-hot': {
    bg: 'from-[#7F1D1D] via-[#991B1B] to-[#3B0808]',
    accent: '#FACC15',
    titleColor: '#FEF08A',
  },
  'fortune-surge': {
    bg: 'from-[#1E1B4B] via-[#4338CA] to-[#0F172A]',
    accent: '#FACC15',
    titleColor: '#FDE047',
  },
  'rapid-boost': {
    bg: 'from-[#0C4A6E] via-[#1D4ED8] to-[#091538]',
    accent: '#38BDF8',
    titleColor: '#FFFFFF',
  },
  aviator: {
    bg: 'from-[#1F242B] via-[#2B303A] to-[#111418]',
    accent: '#E11D48',
    titleColor: '#F43F5E',
  },
  royal: {
    bg: 'from-[#1E293B] via-[#3B2654] to-[#0F172A]',
    accent: '#F59E0B',
    titleColor: '#FDE68A',
  },
  'shining-crown': {
    bg: 'from-[#450A0A] via-[#881337] to-[#2A0510]',
    accent: '#F7C600',
    titleColor: '#FEF08A',
  },
  joker: {
    bg: 'from-[#1E1B4B] via-[#581C87] to-[#090D24]',
    accent: '#E879F9',
    titleColor: '#FFFFFF',
  },
  eruption: {
    bg: 'from-[#431407] via-[#B91C1C] to-[#1A0505]',
    accent: '#FB923C',
    titleColor: '#FEF08A',
  },
  sultan: {
    bg: 'from-[#064E3B] via-[#0F766E] to-[#082433]',
    accent: '#F7C600',
    titleColor: '#FFFFFF',
  },
  dazzling: {
    bg: 'from-[#581C87] via-[#9D174D] to-[#23062C]',
    accent: '#FACC15',
    titleColor: '#FDE047',
  },
  keno: {
    bg: 'from-[#0F172A] via-[#0E7490] to-[#061838]',
    accent: '#22D3EE',
    titleColor: '#FDE047',
  },
  mines: {
    bg: 'from-[#064E3B] via-[#065F46] to-[#042F2E]',
    accent: '#FACC15',
    titleColor: '#FFFFFF',
  },
  blackjack: {
    bg: 'from-[#052E16] via-[#064E3B] to-[#03160D]',
    accent: '#F59E0B',
    titleColor: '#FDE68A',
  },
  holdem: {
    bg: 'from-[#0F172A] via-[#1E3A8A] to-[#061838]',
    accent: '#F7C600',
    titleColor: '#FFFFFF',
  },
  book: {
    bg: 'from-[#451A03] via-[#92400E] to-[#1C0A02]',
    accent: '#FBBF24',
    titleColor: '#FEF3C7',
  },
  dice: {
    bg: 'from-[#0F172A] via-[#1E293B] to-[#020617]',
    accent: '#38BDF8',
    titleColor: '#FDE047',
  },
  roulette: {
    bg: 'from-[#064E3B] via-[#7F1D1D] to-[#090D24]',
    accent: '#F7C600',
    titleColor: '#FEF08A',
  },
};

function renderPosterIllustration(theme: SlotPosterTheme) {
  switch (theme) {
    case 'aviator':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <path
            d="M15 98 Q 65 82 136 28"
            fill="none"
            stroke="#F43F5E"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.7"
          />
          <g transform="translate(52 38) rotate(-18)">
            <ellipse cx="38" cy="24" rx="34" ry="12" fill="#E11D48" />
            <path d="M8 20 L-6 8 L6 24 L-6 34 Z" fill="#BE123C" />
            <rect x="26" y="4" width="20" height="8" rx="3" fill="#FDA4AF" />
            <circle cx="72" cy="24" r="6" fill="#FDE047" />
            <rect x="74" y="10" width="3" height="28" rx="1.5" fill="#F8FAFC" opacity="0.85" />
          </g>
        </svg>
      );
    case 'clover':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <circle cx="66" cy="48" r="24" fill="#22C55E" stroke="#BBF7D0" strokeWidth="2.5" />
          <circle cx="96" cy="48" r="24" fill="#16A34A" stroke="#BBF7D0" strokeWidth="2.5" />
          <circle cx="66" cy="78" r="24" fill="#16A34A" stroke="#BBF7D0" strokeWidth="2.5" />
          <circle cx="96" cy="78" r="24" fill="#22C55E" stroke="#BBF7D0" strokeWidth="2.5" />
          <path d="M81 80 Q84 115 72 132" stroke="#4ADE80" strokeWidth="7" strokeLinecap="round" fill="none" />
          <text x="80" y="75" textAnchor="middle" fill="#FEF08A" fontSize="34" fontWeight="900">
            7
          </text>
        </svg>
      );
    case 'fruits':
    case 'super-hot':
    case 'dazzling':
    case 'fiery-777':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <circle cx="42" cy="86" r="22" fill="#16A34A" />
          <path d="M24 86 A18 18 0 0 0 60 86 Z" fill="#EF4444" />
          <circle cx="122" cy="82" r="15" fill="#4338CA" />
          <circle cx="110" cy="96" r="14" fill="#6366F1" />
          <polygon points="44,32 50,48 67,48 53,58 58,74 44,64 30,74 35,58 21,48 38,48" fill="#FACC15" />
          <text
            x="92"
            y="102"
            textAnchor="middle"
            fill="#EF4444"
            stroke="#FACC15"
            strokeWidth="4"
            fontSize="94"
            fontWeight="900"
            fontStyle="italic"
          >
            7
          </text>
        </svg>
      );
    case 'crown-pot':
    case 'shining-crown':
    case 'royal':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <path
            d="M28 96 L22 44 L54 66 L80 30 L106 66 L138 44 L132 96 Z"
            fill="#FACC15"
            stroke="#FEF08A"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect x="28" y="96" width="104" height="16" rx="5" fill="#B45309" stroke="#FDE047" strokeWidth="2" />
          <circle cx="80" cy="70" r="9" fill="#EF4444" />
          <circle cx="48" cy="76" r="7" fill="#38BDF8" />
          <circle cx="112" cy="76" r="7" fill="#22C55E" />
        </svg>
      );
    case 'buffalo':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <path d="M24 38 Q12 18 36 22 Q44 36 52 46" fill="none" stroke="#FEF3C7" strokeWidth="9" strokeLinecap="round" />
          <path d="M136 38 Q148 18 124 22 Q116 36 108 46" fill="none" stroke="#FEF3C7" strokeWidth="9" strokeLinecap="round" />
          <ellipse cx="80" cy="72" rx="44" ry="38" fill="#78350F" stroke="#F59E0B" strokeWidth="3" />
          <circle cx="62" cy="64" r="5" fill="#FDE047" />
          <circle cx="98" cy="64" r="5" fill="#FDE047" />
          <ellipse cx="80" cy="92" rx="22" ry="14" fill="#451A03" />
          <circle cx="80" cy="104" r="7" fill="none" stroke="#FACC15" strokeWidth="3" />
        </svg>
      );
    case 'fortune-surge':
    case 'rapid-boost':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <circle cx="80" cy="70" r="46" fill="#F59E0B" stroke="#FEF08A" strokeWidth="5" />
          <circle cx="80" cy="70" r="36" fill="#1D4ED8" />
          <polygon points="88,28 58,76 80,76 70,114 106,64 82,64" fill="#FDE047" />
        </svg>
      );
    case 'joker':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <path d="M36 56 Q20 20 58 34 L80 18 L102 34 Q140 20 124 56 Z" fill="#A855F7" stroke="#FDE047" strokeWidth="3" />
          <circle cx="32" cy="30" r="6" fill="#FDE047" />
          <circle cx="80" cy="16" r="6" fill="#FDE047" />
          <circle cx="128" cy="30" r="6" fill="#FDE047" />
          <circle cx="80" cy="82" r="34" fill="#F8FAFC" stroke="#E879F9" strokeWidth="3" />
          <circle cx="68" cy="76" r="5" fill="#311042" />
          <circle cx="92" cy="76" r="5" fill="#311042" />
          <path d="M62 94 Q80 110 98 94" fill="none" stroke="#E11D48" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    case 'medusa':
    case 'sultan':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <circle cx="80" cy="68" r="44" fill="#0F766E" stroke="#F7C600" strokeWidth="3" />
          <circle cx="80" cy="72" r="28" fill="#FDE68A" />
          <path d="M46 56 Q80 18 114 56 Z" fill="#F7C600" />
          <circle cx="70" cy="68" r="4" fill="#061838" />
          <circle cx="90" cy="68" r="4" fill="#061838" />
          <path d="M68 84 Q80 92 92 84" fill="none" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'blackjack':
    case 'holdem':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <g transform="translate(26 24) rotate(-10)">
            <rect width="58" height="82" rx="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
            <text x="29" y="54" textAnchor="middle" fill="#0F172A" fontSize="34" fontWeight="800">
              ♠
            </text>
          </g>
          <g transform="translate(72 28) rotate(10)">
            <rect width="58" height="82" rx="7" fill="#FFFFFF" stroke="#F7C600" strokeWidth="2.5" />
            <text x="29" y="54" textAnchor="middle" fill="#DC2626" fontSize="34" fontWeight="800">
              ♥
            </text>
          </g>
        </svg>
      );
    case 'keno':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <circle cx="52" cy="54" r="24" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="106" cy="62" r="26" fill="#FACC15" stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="76" cy="96" r="22" fill="#EC4899" stroke="#FFFFFF" strokeWidth="3" />
          <text x="52" y="62" textAnchor="middle" fill="#061838" fontSize="20" fontWeight="900">
            7
          </text>
          <text x="106" y="70" textAnchor="middle" fill="#061838" fontSize="20" fontWeight="900">
            21
          </text>
          <text x="76" y="103" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="900">
            77
          </text>
        </svg>
      );
    case 'mines':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <polygon points="80,22 122,56 80,116 38,56" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="3" />
          <polygon points="80,22 104,56 80,116 56,56" fill="#0284C7" opacity="0.65" />
        </svg>
      );
    case 'dice':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <g transform="translate(28 24) rotate(-8)">
            <rect width="58" height="58" rx="12" fill="#F8FAFC" stroke="#38BDF8" strokeWidth="3" />
            <circle cx="18" cy="18" r="5" fill="#061838" />
            <circle cx="40" cy="40" r="5" fill="#061838" />
            <circle cx="29" cy="29" r="5" fill="#EF4444" />
          </g>
          <g transform="translate(76 46) rotate(10)">
            <rect width="58" height="58" rx="12" fill="#F7C600" stroke="#FEF08A" strokeWidth="3" />
            <circle cx="17" cy="17" r="4.5" fill="#061838" />
            <circle cx="41" cy="17" r="4.5" fill="#061838" />
            <circle cx="17" cy="41" r="4.5" fill="#061838" />
            <circle cx="41" cy="41" r="4.5" fill="#061838" />
          </g>
        </svg>
      );
    case 'roulette':
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <circle cx="80" cy="70" r="46" fill="#78350F" stroke="#F7C600" strokeWidth="4" />
          <circle cx="80" cy="70" r="36" fill="#B91C1C" stroke="#FDE047" strokeWidth="2" />
          <circle cx="80" cy="70" r="24" fill="#111827" stroke="#F7C600" strokeWidth="2" />
          <circle cx="80" cy="70" r="9" fill="#F7C600" />
          <circle cx="102" cy="48" r="4.5" fill="#FFFFFF" />
        </svg>
      );
    case 'eruption':
    case 'book':
    default:
      return (
        <svg viewBox="0 0 160 140" className="w-4/5 h-auto drop-shadow-lg" aria-hidden="true">
          <rect x="34" y="24" width="92" height="92" rx="10" fill="#B45309" stroke="#FDE047" strokeWidth="3" />
          <rect x="44" y="34" width="72" height="72" rx="6" fill="#78350F" />
          <polygon points="80,44 90,64 112,67 96,82 100,104 80,93 60,104 64,82 48,67 70,64" fill="#FDE047" />
        </svg>
      );
  }
}

export const SlotPosterArt: React.FC<{ game: CasinoGame }> = ({ game }) => {
  const style = THEME_STYLES[game.posterTheme];

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-b ${style.bg} flex flex-col justify-between p-2.5 select-none overflow-hidden`}
    >
      {/* Radial glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-40"
        style={{
          background: `radial-gradient(circle at 50% 40%, ${style.accent}55, transparent 70%)`,
        }}
      />

      {/* Optional corner tag */}
      <div className="relative z-10 flex items-center justify-between min-h-[18px]">
        <span className="text-[9px] font-extrabold tracking-wider uppercase text-white/75 truncate">
          {game.provider.split(' ')[0]}
        </span>
        {game.badgeText && (
          <span className="px-1.5 py-0.5 rounded bg-[#F7C600] text-[#061838] text-[9px] font-extrabold leading-none">
            {game.badgeText}
          </span>
        )}
      </div>

      {/* Central Artwork */}
      <div className="relative z-10 flex-1 flex items-center justify-center my-1">
        {renderPosterIllustration(game.posterTheme)}
      </div>

      {/* Bold Game Title Overlay */}
      <div className="relative z-10 pt-2 text-center">
        <p
          className="font-display text-sm sm:text-[15px] font-black uppercase leading-tight tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] line-clamp-2"
          style={{ color: style.titleColor }}
        >
          {game.title}
        </p>
      </div>
    </div>
  );
};
