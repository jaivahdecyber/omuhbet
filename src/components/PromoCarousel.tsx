import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import {
  BetSlipSelection,
  Language,
  MainTab,
  MarketOutcome,
  Match,
  PlatformSettings,
  TimeFilter,
} from '../types/betting';
import {
  CASINO_CRASH_IMAGE,
  CASINO_ROULETTE_IMAGE,
  DEFAULT_PLATFORM_SETTINGS,
  HERO_STADIUM_IMAGE,
  PROMO_JACKPOT_IMAGE,
  formatTZS,
} from '../data/sportsData';
import { hasMatchStartedOrFinished } from '../utils/betSettlement';

type CarouselSlide =
  | {
      kind: 'match';
      id: string;
      match: Match;
      image: string;
    }
  | {
      kind: 'promo';
      id: string;
      highlight: string;
      highlightSub: string;
      badge: string;
      ctaLabel: string;
      headline: string;
      subtext: string;
      image: string;
      accent: 'gold' | 'cyan';
      onClick: () => void;
    };

interface PromoCarouselProps {
  language: Language;
  settings?: PlatformSettings;
  matches: Match[];
  activeTimeFilter?: TimeFilter;
  nowMs?: number;
  selections: BetSlipSelection[];
  onToggleSelection: (sel: BetSlipSelection) => void;
  onNavigateTab: (tab: MainTab) => void;
  onSelectFeaturedMatch: (match: Match) => void;
}

function scoreMatchHotness(m: Match): number {
  let score = 0;
  if (m.isLive || m.gameStatus === 'live') score += 1000;
  if (m.boosted) score += 200;
  if (m.timeBucket === 'today') score += 150;
  else if (m.timeBucket === 'tomorrow') score += 80;
  else score += 30;

  if (m.sport === 'football') score += 60;
  else if (m.sport === 'basketball' || m.sport === 'tennis') score += 35;
  else if (m.sport === 'mma' || m.sport === 'formula1') score += 25;

  const main = m.markets.main || [];
  if (main.length >= 2) {
    const oddsA = main[0]?.odds ?? 2;
    const oddsB = main[main.length - 1]?.odds ?? 2;
    const spread = Math.abs(oddsA - oddsB);
    score += Math.max(0, 30 - spread * 6);
  }
  return score;
}

function formatCompactKickoff(match: Match, language: Language): {
  primary: string;
  secondary: string;
} {
  if (match.isLive || match.gameStatus === 'live') {
    if (
      typeof match.homeScore === 'number' &&
      typeof match.awayScore === 'number'
    ) {
      return {
        primary: `${match.homeScore}:${match.awayScore}`,
        secondary: match.liveMinute || 'LIVE',
      };
    }
    return {
      primary: 'LIVE',
      secondary: match.liveMinute || (language === 'sw' ? 'MUBASHARA' : 'IN PLAY'),
    };
  }

  const timeMatch = match.kickoff.match(/\b\d{1,2}:\d{2}\s*(?:am|pm)?/i);
  if (timeMatch) {
    const timePart = timeMatch[0].toUpperCase();
    const bucketLabel =
      match.timeBucket === 'today'
        ? language === 'sw'
          ? 'LEO'
          : 'TODAY'
        : match.timeBucket === 'tomorrow'
        ? language === 'sw'
          ? 'KESHO'
          : 'TOMORROW'
        : match.matchDate || (language === 'sw' ? 'IJAYO' : 'UPCOMING');
    return { primary: timePart, secondary: bucketLabel };
  }

  return {
    primary:
      match.timeBucket === 'today'
        ? language === 'sw'
          ? 'LEO'
          : 'TODAY'
        : match.timeBucket === 'tomorrow'
        ? language === 'sw'
          ? 'KESHO'
          : 'TOMORROW'
        : 'HOT',
    secondary: match.kickoff,
  };
}

export const PromoCarousel: React.FC<PromoCarouselProps> = ({
  language,
  settings = DEFAULT_PLATFORM_SETTINGS,
  matches,
  activeTimeFilter = 'today',
  nowMs = Date.now(),
  selections,
  onToggleSelection,
  onNavigateTab,
  onSelectFeaturedMatch,
}) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [imgErr, setImgErr] = useState<Record<string, boolean>>({});

  const poolMillions = Math.round(settings.jackpotPrizePool / 1000000);
  const poolShort =
    poolMillions >= 1 ? `${poolMillions}M` : formatTZS(settings.jackpotPrizePool);

  const hotMatches = useMemo(() => {
    const scopeFiltered = matches.filter((m) => {
      if (m.gameStatus === 'completed') return false;
      if (activeTimeFilter === 'live') {
        return m.isLive || m.gameStatus === 'live';
      }
      if (activeTimeFilter === 'today' || activeTimeFilter === 'upcoming') {
        return !hasMatchStartedOrFinished(m, nowMs);
      }
      return true;
    });

    const playable = scopeFiltered.filter(
      (m) => !m.primarySuspended && m.markets.main.length > 0
    );
    const pool = playable.length > 0 ? playable : scopeFiltered;

    if (pool.length === 0) return [];

    const sorted = [...pool].sort((a, b) => {
      const diff = scoreMatchHotness(b) - scoreMatchHotness(a);
      if (diff !== 0) return diff;
      return (a.startTimeIso || '').localeCompare(b.startTimeIso || '');
    });

    const picked: Match[] = [];
    const seenLeagues = new Set<string>();

    for (const m of sorted) {
      if (picked.length >= 5) break;
      if (!seenLeagues.has(m.leagueId)) {
        picked.push(m);
        seenLeagues.add(m.leagueId);
      }
    }

    if (picked.length < 5) {
      for (const m of sorted) {
        if (picked.length >= 5) break;
        if (!picked.some((p) => p.id === m.id)) {
          picked.push(m);
        }
      }
    }

    return picked;
  }, [matches, activeTimeFilter, nowMs]);

  const slides = useMemo<CarouselSlide[]>(() => {
    const matchSlides: CarouselSlide[] = hotMatches.map((m) => ({
      kind: 'match',
      id: `hot-match-${m.id}`,
      match: m,
      image: HERO_STADIUM_IMAGE,
    }));

    const jackpotPromo: CarouselSlide = {
      kind: 'promo',
      id: 'jackpot',
      highlight: poolShort,
      highlightSub: 'TZS',
      badge: language === 'sw' ? 'JACKPOT YA WIKI' : 'TZS JACKPOT',
      ctaLabel: language === 'sw' ? 'CHEZA JACKPOT' : 'PLAY JACKPOT',
      headline:
        language === 'sw'
          ? `JACKPOT YA MECHI 13 · ${formatTZS(settings.jackpotTicketPrice)}`
          : `13-MATCH JACKPOT · ${formatTZS(settings.jackpotTicketPrice)} ENTRY`,
      subtext:
        language === 'sw'
          ? `Tabiri mechi 13 za wiki ushinde hadi ${formatTZS(settings.jackpotPrizePool)}`
          : `Predict 13 fixtures and win up to ${formatTZS(settings.jackpotPrizePool)}`,
      image: PROMO_JACKPOT_IMAGE,
      accent: 'gold',
      onClick: () => onNavigateTab('jackpot'),
    };

    const slotsPromo: CarouselSlide = {
      kind: 'promo',
      id: 'slots-aviator',
      highlight: '24+',
      highlightSub: 'SLOTS',
      badge: language === 'sw' ? 'SLOTS & AVIATOR' : 'SLOTS & CRASH',
      ctaLabel: language === 'sw' ? 'CHEZA SASA' : 'PLAY SLOTS',
      headline:
        language === 'sw'
          ? 'AVIATOR, SHINING CROWN & DEMO BURE'
          : 'AVIATOR, JACKPOT SLOTS & DEMO PLAY',
      subtext:
        language === 'sw'
          ? 'Cheza kwa TZS halisi au jaribu bure na salio la Demo la TZS 100,000'
          : 'Play for real TZS or test strategies with 100,000 TZS Demo credits',
      image: CASINO_CRASH_IMAGE,
      accent: 'cyan',
      onClick: () => onNavigateTab('slots'),
    };

    const liveCasinoPromo: CarouselSlide = {
      kind: 'promo',
      id: 'live-casino',
      highlight: 'LIVE',
      highlightSub: 'TABLES',
      badge: language === 'sw' ? 'KASINO MUBASHARA' : 'LIVE CASINO',
      ctaLabel: language === 'sw' ? 'INGIA MEZANI' : 'JOIN TABLES',
      headline:
        language === 'sw'
          ? 'VIP ROULETTE, BLACKJACK & HOLD’EM'
          : 'VIP LIGHTNING ROULETTE, BLACKJACK & POKER',
      subtext:
        language === 'sw'
          ? 'Malipo ya papo hapo moja kwa moja kwenye pochi yako ya OMUHBET'
          : 'Instant TZS table payouts credited directly to your OMUHBET wallet',
      image: CASINO_ROULETTE_IMAGE,
      accent: 'gold',
      onClick: () => onNavigateTab('live-casino'),
    };

    if (matchSlides.length > 0) {
      return [...matchSlides, jackpotPromo, slotsPromo];
    }

    return [jackpotPromo, slotsPromo, liveCasinoPromo];
  }, [
    hotMatches,
    language,
    onNavigateTab,
    poolShort,
    settings.jackpotPrizePool,
    settings.jackpotTicketPrice,
  ]);

  const safeIndex = index < slides.length ? index : 0;

  useEffect(() => {
    if (index >= slides.length) {
      setIndex(0);
    }
  }, [index, slides.length]);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const active = slides[safeIndex];
  const prevIdx = (safeIndex - 1 + slides.length) % slides.length;
  const nextIdx = (safeIndex + 1) % slides.length;

  const isOutcomeSelected = (outcomeId: string) =>
    selections.some((s) => s.outcomeId === outcomeId);

  const handleQuickBetPick = (match: Match, outcome: MarketOutcome) => {
    if (
      outcome.suspended ||
      match.primarySuspended ||
      match.gameStatus === 'completed'
    ) {
      return;
    }
    onToggleSelection({
      matchId: match.id,
      outcomeId: outcome.id,
      matchLabel: `${match.homeTeam} vs ${match.awayTeam}`,
      leagueName: match.leagueName,
      marketName: '1X2',
      selectionLabel:
        outcome.label === '1'
          ? `1 (${match.homeTeam})`
          : outcome.label === '2'
          ? `2 (${match.awayTeam})`
          : outcome.label,
      odds: outcome.odds,
      isLive: match.isLive,
    });
  };

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="grid grid-cols-1 lg:grid-cols-[72px_1fr_72px] gap-3 items-stretch"
    >
      {/* Left Peek Slide */}
      <button
        type="button"
        onClick={() => setIndex(prevIdx)}
        aria-label="Previous featured card"
        className="hidden lg:flex items-center justify-center rounded-lg bg-[#0A224E] border border-[#1B4284] hover:border-[#F7C600] text-[#93B4E8] hover:text-[#F7C600] transition-colors"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {/* Center Featured Card */}
      <div className="relative overflow-hidden rounded-lg border border-[#1B4284] hover:border-[#F7C600]/80 bg-gradient-to-r from-[#0B2A63] via-[#133C84] to-[#0A224E] min-h-[154px] transition-colors">
        {!imgErr[active.id] && (
          <img
            src={active.image}
            alt={
              active.kind === 'match'
                ? `${active.match.homeTeam} vs ${active.match.awayTeam}`
                : active.headline
            }
            referrerPolicy="no-referrer"
            onError={() => setImgErr((p) => ({ ...p, [active.id]: true }))}
            className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#071A3C]/95 via-[#0B2657]/82 to-[#071A3C]/65 pointer-events-none"
        />

        {active.kind === 'match' ? (
          <div className="relative z-10 min-h-[154px] p-5 sm:px-7 pb-10 sm:pb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Clickable Match Identity & Kickoff/Score */}
            <button
              type="button"
              onClick={() => onSelectFeaturedMatch(active.match)}
              className="group flex items-center gap-4 sm:gap-5 min-w-0 flex-1 text-left"
            >
              {(() => {
                const { primary, secondary } = formatCompactKickoff(
                  active.match,
                  language
                );
                const isLiveNow =
                  active.match.isLive || active.match.gameStatus === 'live';
                return (
                  <div className="shrink-0 min-w-[74px] text-center px-2.5 py-2 rounded-lg bg-[#061838]/75 border border-[#1B4284] group-hover:border-[#F7C600]/70 transition-colors">
                    <div
                      className={`font-display text-2xl sm:text-3xl font-extrabold italic leading-none tabular-nums ${
                        isLiveNow ? 'text-[#22C55E]' : 'text-[#F7C600]'
                      }`}
                    >
                      {primary}
                    </div>
                    <div className="mt-1 text-[9px] font-extrabold tracking-wider text-[#93B4E8] uppercase truncate max-w-[82px]">
                      {secondary}
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#F7C600]">
                  {active.match.isLive || active.match.gameStatus === 'live' ? (
                    <span className="inline-flex items-center gap-1 text-[#22C55E]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                      {language === 'sw' ? 'MUBASHARA' : 'HOT LIVE'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#F7C600]">
                      <Flame className="w-3.5 h-3.5 text-[#F7C600]" />
                      {language === 'sw' ? 'MECHI MOTO' : 'HOT GAME'}
                    </span>
                  )}
                  <span className="text-[#7FA1D6]">·</span>
                  <span className="truncate text-[#CBD5E1]">
                    {active.match.countryFlag} {active.match.leagueName}
                  </span>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white group-hover:text-[#F7C600] leading-tight transition-colors truncate">
                  {active.match.homeTeam}{' '}
                  <span className="text-[#93B4E8] font-bold text-base">vs</span>{' '}
                  {active.match.awayTeam}
                </h2>

                <p className="text-[11px] sm:text-xs text-[#93B4E8] truncate">
                  {active.match.isLive || active.match.gameStatus === 'live'
                    ? `${active.match.liveMinute || 'LIVE'} · ${
                        language === 'sw'
                          ? 'Bofya odds kuongeza kwenye mkeka'
                          : 'Tap odds to add directly to your betslip'
                      }`
                    : `${active.match.kickoff}${
                        active.match.matchDate ? ` · ${active.match.matchDate}` : ''
                      } · ${
                        language === 'sw'
                          ? 'Bofya mechi kuona masoko yote'
                          : 'Tap match for all markets'
                      }`}
                </p>
              </div>
            </button>

            {/* Real 1X2 Quick-Bet Odds Buttons */}
            <div className="flex items-center gap-1.5 shrink-0">
              {active.match.markets.main.map((outcome) => {
                const selected = isOutcomeSelected(outcome.id);
                const disabled =
                  Boolean(outcome.suspended) ||
                  Boolean(active.match.primarySuspended) ||
                  active.match.gameStatus === 'completed';
                return (
                  <button
                    key={outcome.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleQuickBetPick(active.match, outcome)}
                    className={`min-w-[60px] sm:min-w-[68px] px-2.5 py-2 rounded-md border text-center transition-colors ${
                      disabled
                        ? 'bg-[#081C3E]/60 border-[#173D7E] text-[#64748B] cursor-not-allowed'
                        : selected
                        ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                        : 'bg-[#071A3C]/90 border-[#1B4284] hover:border-[#F7C600] text-white'
                    }`}
                  >
                    <div
                      className={`text-[10px] font-extrabold leading-none ${
                        selected ? 'text-[#061838]/80' : 'text-[#93B4E8]'
                      }`}
                    >
                      {outcome.label}
                    </div>
                    <div className="mt-1 font-mono tabular-nums text-xs sm:text-sm font-extrabold leading-none">
                      {outcome.odds.toFixed(2)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={active.onClick}
            className="group relative z-10 w-full min-h-[154px] text-left p-5 sm:px-7 pb-10 sm:pb-8 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4 sm:gap-6 min-w-0 pr-2">
              <div className="shrink-0 text-center">
                <div
                  className={`font-display text-4xl sm:text-5xl font-extrabold italic leading-none drop-shadow tabular-nums ${
                    active.accent === 'cyan'
                      ? 'text-[#38BDF8]'
                      : 'text-[#F7C600]'
                  }`}
                >
                  {active.highlight}
                </div>
                <div className="mt-1 text-[9px] font-extrabold tracking-widest text-[#93B4E8] uppercase">
                  {active.highlightSub}
                </div>
              </div>

              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-extrabold tracking-wider text-[#F7C600] truncate">
                  {active.badge}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-tight text-balance truncate sm:whitespace-normal">
                  {active.headline}
                </h2>
                <p className="text-xs sm:text-sm text-[#CBD5E1] line-clamp-2">
                  {active.subtext}
                </p>
              </div>
            </div>

            <div className="hidden sm:flex flex-col items-end justify-center shrink-0">
              <span className="px-3.5 py-1.5 rounded bg-[#F7C600] group-hover:bg-[#FFD733] text-[#061838] text-xs font-extrabold whitespace-nowrap transition-colors">
                {active.ctaLabel}
              </span>
            </div>
          </button>
        )}

        {/* Interactive Slide Dots & Mobile Prev/Next */}
        <div className="absolute bottom-2.5 right-4 left-4 sm:left-auto z-20 flex items-center justify-between sm:justify-end gap-2">
          <div className="flex lg:hidden items-center gap-1">
            <button
              type="button"
              onClick={() => setIndex(prevIdx)}
              aria-label="Previous featured card"
              className="w-6 h-6 rounded bg-[#071A3C]/85 border border-[#1B4284] text-[#93B4E8] hover:text-[#F7C600] flex items-center justify-center"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIndex(nextIdx)}
              aria-label="Next featured card"
              className="w-6 h-6 rounded bg-[#071A3C]/85 border border-[#1B4284] text-[#93B4E8] hover:text-[#F7C600] flex items-center justify-center"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={
                  s.kind === 'match'
                    ? `Slide ${i + 1}: ${s.match.homeTeam} vs ${s.match.awayTeam}`
                    : `Slide ${i + 1}: ${s.headline}`
                }
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === safeIndex
                    ? 'w-5 bg-[#F7C600]'
                    : 'w-2 bg-white/30 hover:bg-white/60'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Right Peek Slide */}
      <button
        type="button"
        onClick={() => setIndex(nextIdx)}
        aria-label="Next featured card"
        className="hidden lg:flex items-center justify-center rounded-lg bg-[#0A224E] border border-[#1B4284] hover:border-[#F7C600] text-[#93B4E8] hover:text-[#F7C600] transition-colors"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
};
