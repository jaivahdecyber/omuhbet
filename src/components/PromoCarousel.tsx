import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Language, MainTab, PlatformSettings } from '../types/betting';
import {
  DEFAULT_PLATFORM_SETTINGS,
  formatTZS,
  HERO_STADIUM_IMAGE,
  PROMO_JACKPOT_IMAGE,
} from '../data/sportsData';

interface PromoCarouselProps {
  language: Language;
  settings?: PlatformSettings;
  onNavigateTab: (tab: MainTab) => void;
  onOpenPigaBonus: () => void;
  onSelectDerby: () => void;
}

export const PromoCarousel: React.FC<PromoCarouselProps> = ({
  language,
  settings = DEFAULT_PLATFORM_SETTINGS,
  onNavigateTab,
  onOpenPigaBonus,
  onSelectDerby,
}) => {
  const [index, setIndex] = useState(0);
  const [imgErr, setImgErr] = useState<Record<number, boolean>>({});

  const poolMillions = Math.round(settings.jackpotPrizePool / 1000000);
  const poolShort = poolMillions >= 1 ? `${poolMillions}M` : formatTZS(settings.jackpotPrizePool);

  const slides = [
    {
      id: 'cashback',
      highlight: `${settings.weeklyCashbackPercent}%`,
      badge: language === 'sw' ? 'KILA WIKI' : 'WEEKLY',
      headline:
        language === 'sw'
          ? `RUDISHIWA ${settings.weeklyCashbackPercent}% YA MICHEZO`
          : 'SPORTSBOOK CASHBACK',
      subtext:
        language === 'sw'
          ? `Pata Freebet ya ${settings.weeklyCashbackPercent}% Kila Wiki kwenye mikeka ya michezo`
          : `Get ${settings.weeklyCashbackPercent}% Sportsbook Freebet Every Week`,
      image: HERO_STADIUM_IMAGE,
      onClick: onOpenPigaBonus,
    },
    {
      id: 'derby',
      highlight: `${settings.pigaBonusMaxPercent}%`,
      badge: 'PIGABONUS',
      headline:
        language === 'sw'
          ? 'DABI YA KARIAKOO · SIMBA vs YANGA'
          : 'KARIAKOO DERBY · SIMBA vs YANGA',
      subtext:
        language === 'sw'
          ? `Odds zilizopandishwa na nyongeza hadi ${settings.pigaBonusMaxPercent}% kwa mechi nyingi`
          : `Boosted NBC Premier League odds & up to ${settings.pigaBonusMaxPercent}% multi bonus`,
      image: HERO_STADIUM_IMAGE,
      onClick: onSelectDerby,
    },
    {
      id: 'jackpot',
      highlight: poolShort,
      badge: 'TZS JACKPOT',
      headline:
        language === 'sw'
          ? `JACKPOT YA MECHI 13 · ${formatTZS(settings.jackpotTicketPrice)}`
          : `13-MATCH JACKPOT · ${formatTZS(settings.jackpotTicketPrice)} ENTRY`,
      subtext:
        language === 'sw'
          ? `Tabiri mechi 13 ushinde ${formatTZS(settings.jackpotPrizePool)}`
          : `Predict 13 fixtures and win up to ${formatTZS(settings.jackpotPrizePool)}`,
      image: PROMO_JACKPOT_IMAGE,
      onClick: () => onNavigateTab('jackpot'),
    },
  ];

  const active = slides[index];
  const prevIdx = (index - 1 + slides.length) % slides.length;
  const nextIdx = (index + 1) % slides.length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[72px_1fr_72px] gap-3 items-stretch">
      {/* Left Peek Slide */}
      <button
        type="button"
        onClick={() => setIndex(prevIdx)}
        aria-label="Previous promotion"
        className="hidden lg:flex items-center justify-center rounded-lg bg-[#0A224E] border border-[#1B4284] hover:border-[#F7C600] text-[#93B4E8] hover:text-[#F7C600] transition-colors"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {/* Center Featured Banner */}
      <button
        type="button"
        onClick={active.onClick}
        className="group relative overflow-hidden rounded-lg border border-[#1B4284] hover:border-[#F7C600] bg-gradient-to-r from-[#0B2A63] via-[#133C84] to-[#0A224E] text-left min-h-[146px] p-5 sm:px-7 flex items-center justify-between gap-4 transition-colors"
      >
        {!imgErr[index] && (
          <img
            src={active.image}
            alt={active.headline}
            referrerPolicy="no-referrer"
            onError={() => setImgErr((p) => ({ ...p, [index]: true }))}
            className="absolute inset-0 w-full h-full object-cover opacity-25 group-hover:opacity-35 transition-opacity"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#071A3C]/95 via-[#0B2657]/80 to-[#071A3C]/50"
        />

        <div className="relative z-10 flex items-center gap-4 sm:gap-6">
          <div className="font-display text-5xl sm:text-6xl font-extrabold italic text-[#F7C600] leading-none drop-shadow tabular-nums shrink-0">
            {active.highlight}
          </div>
          <div className="space-y-1">
            <p className="text-[11px] font-extrabold tracking-wider text-[#F7C600]">
              {active.badge}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight text-balance">
              {active.headline}
            </h2>
            <p className="text-xs sm:text-sm text-[#CBD5E1]">{active.subtext}</p>
          </div>
        </div>

        <div className="relative z-10 hidden sm:flex flex-col items-end gap-1.5 shrink-0">
          <span className="px-3 py-1.5 rounded bg-[#F7C600] text-[#061838] text-xs font-extrabold whitespace-nowrap">
            {active.badge}
          </span>
          <div className="flex items-center gap-1.5 pt-1">
            {slides.map((s, i) => (
              <span
                key={s.id}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-5 bg-[#F7C600]' : 'w-1.5 bg-white/30'
                }`}
              />
            ))}
          </div>
        </div>
      </button>

      {/* Right Peek Slide */}
      <button
        type="button"
        onClick={() => setIndex(nextIdx)}
        aria-label="Next promotion"
        className="hidden lg:flex items-center justify-center rounded-lg bg-[#0A224E] border border-[#1B4284] hover:border-[#F7C600] text-[#93B4E8] hover:text-[#F7C600] transition-colors"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
};
