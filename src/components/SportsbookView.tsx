import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart2,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  Minus,
  Plus,
  Search,
  Star,
  Trophy,
} from 'lucide-react';
import {
  BetSlipSelection,
  CountryNode,
  Language,
  MainTab,
  MarketOutcome,
  Match,
  PlatformSettings,
  SportKey,
  TimeFilter,
  UpcomingWindow,
} from '../types/betting';
import { TRANSLATIONS } from '../data/i18n';
import { SPORTS_STRIP } from '../data/sportsData';
import { hasMatchStartedOrFinished } from '../utils/betSettlement';
import { PromoCarousel } from './PromoCarousel';

interface SportsbookViewProps {
  language: Language;
  settings?: PlatformSettings;
  matches: Match[];
  selectedSport: SportKey;
  onSelectSport: (sport: SportKey) => void;
  selectedCountry: string | null;
  onSelectCountry: (countryId: string | null) => void;
  selectedLeague: string | null;
  onSelectLeague: (leagueId: string | null) => void;
  selections: BetSlipSelection[];
  onToggleSelection: (sel: BetSlipSelection) => void;
  onNavigateTab: (tab: MainTab) => void;
  onOpenPigaBonus: () => void;
}

export const SportsbookView: React.FC<SportsbookViewProps> = ({
  language,
  settings,
  matches,
  selectedSport,
  onSelectSport,
  selectedCountry,
  onSelectCountry,
  selectedLeague,
  onSelectLeague,
  selections,
  onToggleSelection,
  onNavigateTab,
  onOpenPigaBonus,
}) => {
  const tSidebar = TRANSLATIONS[language].sidebar;
  const tFilters = TRANSLATIONS[language].filters;

  const [sidebarMode, setSidebarMode] = useState<'leagues' | 'sports'>('leagues');
  const [regionQuery, setRegionQuery] = useState('');
  const [expandedCountries, setExpandedCountries] = useState<Record<string, boolean>>({});
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('today');
  const [upcomingWindow, setUpcomingWindow] = useState<UpcomingWindow>('all');
  const [upcomingMenuOpen, setUpcomingMenuOpen] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<Record<string, boolean>>({});
  const [expandedMatchIds, setExpandedMatchIds] = useState<Record<string, boolean>>({});
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const toggleCountryAccordion = (id: string) => {
    setExpandedCountries((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleFavorite = (matchId: string) => {
    setFavoriteIds((prev) => ({ ...prev, [matchId]: !prev[matchId] }));
  };

  const toggleExpandMatch = (matchId: string) => {
    setExpandedMatchIds((prev) => ({ ...prev, [matchId]: !prev[matchId] }));
  };

  const isSelected = (outcomeId: string) =>
    selections.some((s) => s.outcomeId === outcomeId);

  const handlePickOutcome = (
    match: Match,
    marketName: string,
    outcome: MarketOutcome
  ) => {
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
      marketName,
      selectionLabel:
        outcome.label === '1'
          ? `1 (${match.homeTeam})`
          : outcome.label === '2'
          ? `2 (${match.awayTeam})`
          : outcome.line
          ? `${outcome.label} ${outcome.line}`
          : outcome.label,
      odds: outcome.odds,
      isLive: match.isLive,
    });
  };

  // Build countries & leagues sidebar dynamically from published real matches
  const dynamicCountriesTree = useMemo<CountryNode[]>(() => {
    const countryMap = new Map<
      string,
      {
        id: string;
        name: string;
        flag: string;
        leagues: Map<string, { id: string; name: string; count: number }>;
      }
    >();

    matches.forEach((m) => {
      let c = countryMap.get(m.countryId);
      if (!c) {
        c = {
          id: m.countryId,
          name: m.countryName,
          flag: m.countryFlag,
          leagues: new Map(),
        };
        countryMap.set(m.countryId, c);
      }
      const existingLg = c.leagues.get(m.leagueId);
      if (existingLg) {
        existingLg.count += 1;
      } else {
        c.leagues.set(m.leagueId, {
          id: m.leagueId,
          name: m.leagueName,
          count: 1,
        });
      }
    });

    return Array.from(countryMap.values())
      .map((c) => ({
        id: c.id,
        name: c.name,
        flag: c.flag,
        leagues: Array.from(c.leagues.values()).sort((a, b) => b.count - a.count),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [matches]);

  // Filter countries tree by region search
  const filteredCountries = dynamicCountriesTree.filter((c) => {
    if (!regionQuery.trim()) return true;
    const q = regionQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.leagues.some((l) => l.name.toLowerCase().includes(q))
    );
  });

  // Filter matches
  const filteredMatches = matches.filter((m) => {
    if (selectedSport !== 'all' && m.sport !== selectedSport) return false;
    if (selectedCountry && m.countryId !== selectedCountry) return false;
    if (selectedLeague && m.leagueId !== selectedLeague) return false;

    const isLiveNow = m.gameStatus === 'live' || m.isLive;
    const startedOrFinished = hasMatchStartedOrFinished(m, nowMs);

    if (timeFilter === 'live' && !isLiveNow) return false;
    if (timeFilter === 'today') {
      if (startedOrFinished || m.timeBucket !== 'today') {
        return false;
      }
    }
    if (timeFilter === 'upcoming') {
      if (startedOrFinished) return false;
      if (upcomingWindow === 'tomorrow' && m.timeBucket !== 'tomorrow') return false;
      if (upcomingWindow === 'weekend' && m.timeBucket !== 'weekend') return false;
    }
    if (timeFilter === 'favorite' && !favoriteIds[m.id]) return false;

    return true;
  });

  // Group filtered matches by league
  const groupedByLeague = filteredMatches.reduce<
    Record<
      string,
      {
        leagueId: string;
        leagueName: string;
        countryFlag: string;
        twoWayOnly: boolean;
        matches: Match[];
      }
    >
  >((acc, m) => {
    if (!acc[m.leagueId]) {
      acc[m.leagueId] = {
        leagueId: m.leagueId,
        leagueName: m.leagueName,
        countryFlag: m.countryFlag,
        twoWayOnly: !!m.twoWayOnly,
        matches: [],
      };
    }
    acc[m.leagueId].matches.push(m);
    return acc;
  }, {});

  const favoriteCount = Object.values(favoriteIds).filter(Boolean).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[225px_1fr] gap-4 items-start">
      {/* Left Sidebar: Leagues / Sports + Search Any Region + COUNTRIES */}
      <aside className="bg-[#071A3C] border border-[#12336B] rounded-lg p-3 space-y-3">
        {/* Segmented Toggle: Leagues | Sports */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setSidebarMode('leagues')}
            className={`py-2 rounded text-xs font-extrabold transition-colors ${
              sidebarMode === 'leagues'
                ? 'bg-[#F7C600] text-[#061838]'
                : 'bg-[#0E2B5C] text-white hover:bg-[#153B7D]'
            }`}
          >
            {tSidebar.leagues}
          </button>
          <button
            type="button"
            onClick={() => setSidebarMode('sports')}
            className={`py-2 rounded text-xs font-extrabold transition-colors ${
              sidebarMode === 'sports'
                ? 'bg-[#F7C600] text-[#061838]'
                : 'bg-[#0E2B5C] text-white hover:bg-[#153B7D]'
            }`}
          >
            {tSidebar.sports}
          </button>
        </div>

        {/* Search Any Region */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#7FA1D6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={regionQuery}
            onChange={(e) => setRegionQuery(e.target.value)}
            placeholder={tSidebar.searchRegion}
            className="w-full pl-8 pr-3 py-2 rounded bg-[#0B234D] border border-[#173D7E] text-xs text-white placeholder:text-[#7FA1D6] focus:outline-none focus:border-[#F7C600]"
          />
        </div>

        {/* Active Region Reset */}
        {(selectedCountry || selectedLeague || selectedSport !== 'all') && (
          <button
            type="button"
            onClick={() => {
              onSelectCountry(null);
              onSelectLeague(null);
              onSelectSport('all');
            }}
            className="w-full py-1.5 px-2.5 rounded bg-[#0E2B5C] border border-[#F7C600]/40 text-[11px] font-semibold text-[#F7C600] hover:bg-[#153B7D] text-left"
          >
            {tSidebar.allRegions}
          </button>
        )}

        {sidebarMode === 'leagues' ? (
          <div className="space-y-1.5">
            <p className="px-1 pt-1 text-[11px] font-extrabold tracking-wider text-[#93B4E8]">
              {tSidebar.countries}
            </p>
            <div className="space-y-1.5">
              {filteredCountries.map((country) => {
                const isOpen = !!expandedCountries[country.id];
                const isActiveCountry = selectedCountry === country.id;
                return (
                  <div key={country.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleCountryAccordion(country.id)}
                      className={`w-full px-3 py-2.5 rounded flex items-center justify-between text-xs font-semibold transition-colors ${
                        isActiveCountry
                          ? 'bg-[#173D7E] text-[#F7C600]'
                          : 'bg-[#0B234D] hover:bg-[#12336B] text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span aria-hidden="true">{country.flag}</span>
                        <span className="truncate">{country.name}</span>
                      </span>
                      {isOpen ? (
                        <Minus className="w-3.5 h-3.5 text-[#93B4E8] shrink-0" />
                      ) : (
                        <Plus className="w-3.5 h-3.5 text-[#93B4E8] shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="pl-3 space-y-1">
                        {country.leagues.map((lg) => {
                          const activeLg = selectedLeague === lg.id;
                          return (
                            <button
                              key={lg.id}
                              type="button"
                              onClick={() => {
                                onSelectLeague(activeLg ? null : lg.id);
                                onSelectCountry(activeLg ? null : country.id);
                                onSelectSport('all');
                              }}
                              className={`w-full px-2.5 py-1.5 rounded flex items-center justify-between text-[11px] transition-colors ${
                                activeLg
                                  ? 'bg-[#F7C600] text-[#061838] font-bold'
                                  : 'bg-[#081C3E] text-[#CBD5E1] hover:text-white'
                              }`}
                            >
                              <span className="truncate pr-2">{lg.name}</span>
                              <span className="font-mono tabular-nums opacity-75">
                                {lg.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <p className="px-1 pt-1 text-[11px] font-extrabold tracking-wider text-[#93B4E8]">
              {tSidebar.allSportsTitle}
            </p>
            <div className="space-y-1">
              {SPORTS_STRIP.filter((sp) =>
                !regionQuery.trim()
                  ? true
                  : sp.labelEn.toLowerCase().includes(regionQuery.toLowerCase()) ||
                    sp.labelSw.toLowerCase().includes(regionQuery.toLowerCase())
              ).map((sp) => {
                const count = matches.filter((m) => m.sport === sp.key).length;
                const active = selectedSport === sp.key;
                return (
                  <button
                    key={sp.key}
                    type="button"
                    onClick={() => {
                      onSelectSport(active ? 'all' : sp.key);
                      onSelectCountry(null);
                      onSelectLeague(null);
                    }}
                    className={`w-full px-3 py-2.5 rounded flex items-center justify-between text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#F7C600] text-[#061838] font-bold'
                        : 'bg-[#0B234D] hover:bg-[#12336B] text-white'
                    }`}
                  >
                    <span>{language === 'sw' ? sp.labelSw : sp.labelEn}</span>
                    <span className="font-mono tabular-nums text-[11px] opacity-80">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </aside>

      {/* Center Column */}
      <div className="space-y-3 min-w-0">
        {/* Promo Carousel - Hot Games from Available Matches */}
        <PromoCarousel
          language={language}
          settings={settings}
          matches={matches}
          activeTimeFilter={timeFilter}
          nowMs={nowMs}
          selections={selections}
          onToggleSelection={onToggleSelection}
          onNavigateTab={onNavigateTab}
          onSelectFeaturedMatch={(m) => {
            onSelectSport(m.sport);
            onSelectCountry(m.countryId);
            onSelectLeague(m.leagueId);
            if (m.isLive || m.gameStatus === 'live') {
              setTimeFilter('live');
            } else if (m.timeBucket === 'today') {
              setTimeFilter('today');
            } else {
              setTimeFilter('upcoming');
              setUpcomingWindow('all');
            }
          }}
        />

        {/* Sport Category Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            aria-label="All sports"
            onClick={() => {
              onSelectSport('all');
              onSelectCountry(null);
              onSelectLeague(null);
            }}
            className={`h-9 w-10 rounded flex items-center justify-center border shrink-0 transition-colors ${
              selectedSport === 'all' && !selectedLeague
                ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                : 'bg-[#0A224E] border-[#1B4284] text-[#93B4E8] hover:text-white'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>

          {SPORTS_STRIP.map((sp) => {
            const active = selectedSport === sp.key;
            return (
              <button
                key={sp.key}
                type="button"
                onClick={() => {
                  onSelectSport(active ? 'all' : sp.key);
                  onSelectCountry(null);
                  onSelectLeague(null);
                }}
                className={`h-9 px-3.5 rounded border text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                    : 'bg-[#0A224E] border-[#1B4284] text-white hover:border-[#F7C600]/60'
                }`}
              >
                {language === 'sw' ? sp.labelSw : sp.labelEn}
              </button>
            );
          })}
        </div>

        {/* Time & Filter Tabs: Live | Today | Upcoming v | Favorite | Outright */}
        <div className="relative grid grid-cols-2 sm:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => {
              setTimeFilter('live');
              setUpcomingMenuOpen(false);
            }}
            className={`h-9 px-3 rounded border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              timeFilter === 'live'
                ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                : 'bg-[#0A224E] border-[#1B4284] text-white hover:border-[#F7C600]/50'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                timeFilter === 'live' ? 'bg-[#061838]' : 'bg-[#22C55E]'
              }`}
            />
            <span>{tFilters.live}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTimeFilter('today');
              setUpcomingMenuOpen(false);
            }}
            className={`h-9 px-3 rounded border text-xs font-bold flex items-center justify-center whitespace-nowrap transition-colors ${
              timeFilter === 'today'
                ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                : 'bg-[#0A224E] border-[#1B4284] text-white hover:border-[#F7C600]/50'
            }`}
          >
            {tFilters.today}
          </button>

          {/* Upcoming with Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setTimeFilter('upcoming');
                setUpcomingMenuOpen((o) => !o);
              }}
              className={`w-full h-9 px-3 rounded border text-xs font-bold flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                timeFilter === 'upcoming'
                  ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                  : 'bg-[#0A224E] border-[#1B4284] text-white hover:border-[#F7C600]/50'
              }`}
            >
              <span>
                {timeFilter === 'upcoming' && upcomingWindow !== 'all'
                  ? upcomingWindow === 'tomorrow'
                    ? tFilters.tomorrow
                    : tFilters.weekend
                  : tFilters.upcoming}
              </span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {upcomingMenuOpen && (
              <div className="absolute left-0 right-0 top-10 z-30 rounded bg-[#0A224E] border border-[#1B4284] shadow-xl py-1">
                {(
                  [
                    { id: 'all', label: tFilters.allUpcoming },
                    { id: 'tomorrow', label: tFilters.tomorrow },
                    { id: 'weekend', label: tFilters.weekend },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setUpcomingWindow(opt.id);
                      setTimeFilter('upcoming');
                      setUpcomingMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs font-semibold hover:bg-[#153B7D] ${
                      upcomingWindow === opt.id
                        ? 'text-[#F7C600]'
                        : 'text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setTimeFilter('favorite');
              setUpcomingMenuOpen(false);
            }}
            className={`h-9 px-3 rounded border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              timeFilter === 'favorite'
                ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                : 'bg-[#0A224E] border-[#1B4284] text-white hover:border-[#F7C600]/50'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>
              {tFilters.favorite} ({favoriteCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTimeFilter('outright');
              setUpcomingMenuOpen(false);
            }}
            className={`h-9 px-3 rounded border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              timeFilter === 'outright'
                ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                : 'bg-[#0A224E] border-[#1B4284] text-white hover:border-[#F7C600]/50'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>{tFilters.outright}</span>
          </button>
        </div>

        {/* Main White Match Cards or Empty States */}
        {timeFilter === 'outright' ? (
          <div className="rounded-lg border border-[#1B4284] bg-[#0A224E] p-10 text-center space-y-3">
            <Trophy className="w-8 h-8 text-[#F7C600] mx-auto" />
            <p className="text-sm font-semibold text-white">
              {language === 'sw'
                ? 'Hakuna masoko ya Mshindi Mkuu yaliyochapishwa kwa sasa.'
                : 'No outright tournament markets are published right now.'}
            </p>
            <button
              type="button"
              onClick={() => setTimeFilter('today')}
              className="px-4 py-2 rounded bg-[#F7C600] text-[#061838] text-xs font-extrabold"
            >
              {tFilters.today}
            </button>
          </div>
        ) : Object.keys(groupedByLeague).length === 0 ? (
          <div className="rounded-lg border border-[#1B4284] bg-[#0A224E] p-10 text-center space-y-3">
            <p className="text-sm text-[#CBD5E1]">
              {matches.length === 0
                ? language === 'sw'
                  ? 'Hakuna mechi zilizochapishwa bado. Mechi halisi zinapopata odds na idhini ya Admin zitaonekana hapa.'
                  : 'No published matches yet. Real live fixtures will appear here once approved with odds by the Admin.'
                : timeFilter === 'today'
                ? language === 'sw'
                  ? 'Hakuna mechi za leo ambazo hazijaanza. Mechi zinazoendelea zinapatikana kwenye Live au Historia ya Mikeka (My Bets) kama uliweka mkeka.'
                  : 'No unstarted matches remaining for today. Live games are shown under Live, and any match you bet on stays in My Bets.'
                : tFilters.noMatches}
            </p>
            {matches.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {timeFilter === 'today' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setTimeFilter('live')}
                      className="px-4 py-2 rounded bg-[#16A34A] text-white text-xs font-extrabold"
                    >
                      {tFilters.live}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimeFilter('upcoming');
                        setUpcomingWindow('all');
                      }}
                      className="px-4 py-2 rounded bg-[#F7C600] text-[#061838] text-xs font-extrabold"
                    >
                      {tFilters.upcoming}
                    </button>
                  </>
                )}
                {(selectedSport !== 'all' ||
                  selectedCountry ||
                  selectedLeague ||
                  timeFilter !== 'today') && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSport('all');
                      onSelectCountry(null);
                      onSelectLeague(null);
                      setTimeFilter('today');
                    }}
                    className="px-4 py-2 rounded bg-[#0E2B5C] border border-[#1B4284] text-white text-xs font-extrabold"
                  >
                    {tFilters.resetFilters}
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {Object.values(groupedByLeague).map((group) => {
              const showThreeWay = !group.twoWayOnly;
              return (
                <div
                  key={group.leagueId}
                  className="rounded-lg overflow-hidden border border-[#1B4284] bg-white text-[#0F172A] shadow-sm"
                >
                  {/* Navy League Column Header */}
                  <div className="bg-[#0E2B5C] text-white px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-bold">
                    <div className="flex items-center gap-2 min-w-0">
                      <span aria-hidden="true">{group.countryFlag}</span>
                      <span className="truncate">{group.leagueName}</span>
                    </div>

                    <div className="hidden md:flex items-center gap-4 shrink-0 text-[11px] font-bold text-[#CBD5E1]">
                      <div
                        className={`grid gap-1.5 text-center ${
                          showThreeWay ? 'grid-cols-3 w-[156px]' : 'grid-cols-2 w-[104px]'
                        }`}
                      >
                        <span>1</span>
                        {showThreeWay && <span>X</span>}
                        <span>2</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 w-[104px] text-center">
                        <span>OVER</span>
                        <span>UNDER</span>
                      </div>
                      <div className="hidden xl:grid grid-cols-2 gap-1.5 w-[104px] text-center">
                        <span>OVER</span>
                        <span>UNDER</span>
                      </div>
                      <div className="w-6" />
                    </div>
                  </div>

                  {/* White Match Rows */}
                  <div className="divide-y divide-[#E2E8F0]">
                    {group.matches.map((match) => {
                      const isFav = !!favoriteIds[match.id];
                      const isExpanded = !!expandedMatchIds[match.id];
                      const isCompleted = match.gameStatus === 'completed';
                      const isMarketLocked = Boolean(match.primarySuspended) || isCompleted;
                      return (
                        <div key={match.id} className="px-4 py-3">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                            {/* Teams & Time */}
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-2 text-[11px] font-semibold text-[#475569]">
                                {match.isLive ? (
                                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#15803D] font-bold">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                                    LIVE {match.liveMinute || ''}
                                  </span>
                                ) : isCompleted ? (
                                  <span className="px-1.5 py-0.5 rounded bg-[#E2E8F0] font-mono tabular-nums text-[#475569] font-bold">
                                    FT · Completed
                                  </span>
                                ) : (
                                  <span>{match.kickoff}</span>
                                )}
                                {(match.isLive || isCompleted) &&
                                  typeof match.homeScore === 'number' &&
                                  typeof match.awayScore === 'number' && (
                                    <span className="font-mono tabular-nums font-bold text-[#09214A]">
                                      ({match.homeScore}:{match.awayScore})
                                    </span>
                                  )}
                                <button
                                  type="button"
                                  onClick={() => toggleFavorite(match.id)}
                                  aria-label={`Favorite ${match.homeTeam} vs ${match.awayTeam}`}
                                  className="ml-1 text-[#94A3B8] hover:text-[#F59E0B]"
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${
                                      isFav
                                        ? 'fill-[#F7C600] text-[#F7C600]'
                                        : ''
                                    }`}
                                  />
                                </button>
                              </div>

                              <div className="space-y-0.5">
                                <p className="text-xs font-bold text-[#0F172A] truncate">
                                  {match.homeTeam}
                                </p>
                                <p className="text-xs font-bold text-[#334155] truncate">
                                  {match.awayTeam}
                                </p>
                              </div>
                            </div>

                            {/* Odds Columns */}
                            <div className="flex flex-wrap items-end gap-4 shrink-0">
                              {/* 1 (X) 2 */}
                              {isMarketLocked ? (
                                <div
                                  className={`h-10 rounded bg-[#E2E8F0] text-[#64748B] text-xs font-bold flex items-center justify-center ${
                                    showThreeWay ? 'w-[156px]' : 'w-[104px]'
                                  }`}
                                >
                                  {isCompleted
                                    ? language === 'sw'
                                      ? 'Imeisha (FT)'
                                      : 'Completed (FT)'
                                    : tFilters.suspended}
                                </div>
                              ) : (
                                <div
                                  className={`grid gap-1.5 ${
                                    showThreeWay
                                      ? 'grid-cols-3 w-[156px]'
                                      : 'grid-cols-2 w-[104px]'
                                  }`}
                                >
                                  {match.markets.main.map((o) => {
                                    const active = isSelected(o.id);
                                    return (
                                      <button
                                        key={o.id}
                                        type="button"
                                        onClick={() =>
                                          handlePickOutcome(match, '1X2', o)
                                        }
                                        className={`h-10 rounded font-mono tabular-nums text-xs font-bold transition-colors ${
                                          active
                                            ? 'bg-[#F7C600] text-[#061838]'
                                            : 'bg-[#09214A] hover:bg-[#113675] text-white'
                                        }`}
                                      >
                                        {o.odds.toFixed(2)}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Over/Under 1 */}
                              {match.markets.ou1 ? (
                                <div className="grid grid-cols-2 gap-1.5 w-[104px]">
                                  {[match.markets.ou1.over, match.markets.ou1.under].map(
                                    (o) => {
                                      const active = isSelected(o.id);
                                      return (
                                        <div key={o.id} className="text-center">
                                          <p className="text-[10px] font-mono tabular-nums font-bold text-[#64748B] mb-0.5">
                                            {match.markets.ou1?.line}
                                          </p>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handlePickOutcome(
                                                match,
                                                `Over/Under ${match.markets.ou1?.line}`,
                                                o
                                              )
                                            }
                                            className={`w-full h-10 rounded font-mono tabular-nums text-xs font-bold transition-colors ${
                                              active
                                                ? 'bg-[#F7C600] text-[#061838]'
                                                : 'bg-[#09214A] hover:bg-[#113675] text-white'
                                            }`}
                                          >
                                            {o.odds.toFixed(2)}
                                          </button>
                                        </div>
                                      );
                                    }
                                  )}
                                </div>
                              ) : (
                                <div className="hidden md:block w-[104px]" />
                              )}

                              {/* Over/Under 2 */}
                              {match.markets.ou2 ? (
                                <div className="hidden xl:grid grid-cols-2 gap-1.5 w-[104px]">
                                  {[match.markets.ou2.over, match.markets.ou2.under].map(
                                    (o) => {
                                      const active = isSelected(o.id);
                                      return (
                                        <div key={o.id} className="text-center">
                                          <p className="text-[10px] font-mono tabular-nums font-bold text-[#64748B] mb-0.5">
                                            {match.markets.ou2?.line}
                                          </p>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handlePickOutcome(
                                                match,
                                                `Over/Under ${match.markets.ou2?.line}`,
                                                o
                                              )
                                            }
                                            className={`w-full h-10 rounded font-mono tabular-nums text-xs font-bold transition-colors ${
                                              active
                                                ? 'bg-[#F7C600] text-[#061838]'
                                                : 'bg-[#09214A] hover:bg-[#113675] text-white'
                                            }`}
                                          >
                                            {o.odds.toFixed(2)}
                                          </button>
                                        </div>
                                      );
                                    }
                                  )}
                                </div>
                              ) : (
                                <div className="hidden xl:block w-[104px]" />
                              )}

                              {/* Expand / Stats Button */}
                              <button
                                type="button"
                                onClick={() => toggleExpandMatch(match.id)}
                                aria-label="More markets and stats"
                                aria-expanded={isExpanded}
                                className="h-10 w-6 flex flex-col items-center justify-center text-[#09214A] hover:text-[#1D4ED8] transition-colors"
                              >
                                <ChevronRight
                                  className={`w-3.5 h-3.5 transition-transform ${
                                    isExpanded ? 'rotate-90' : ''
                                  }`}
                                />
                                <BarChart2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Expanded Extra Markets & Quick Stats */}
                          {isExpanded && (
                            <div className="mt-3 pt-3 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                              {match.markets.doubleChance && (
                                <div className="space-y-1.5">
                                  <p className="font-bold text-[#475569]">
                                    Double Chance
                                  </p>
                                  <div className="grid grid-cols-3 gap-1.5">
                                    {match.markets.doubleChance.map((o) => {
                                      const active = isSelected(o.id);
                                      return (
                                        <button
                                          key={o.id}
                                          type="button"
                                          onClick={() =>
                                            handlePickOutcome(
                                              match,
                                              'Double Chance',
                                              o
                                            )
                                          }
                                          className={`py-2 px-2 rounded font-bold flex items-center justify-between ${
                                            active
                                              ? 'bg-[#F7C600] text-[#061838]'
                                              : 'bg-[#09214A] text-white hover:bg-[#113675]'
                                          }`}
                                        >
                                          <span className="opacity-75">
                                            {o.label}
                                          </span>
                                          <span className="font-mono tabular-nums">
                                            {o.odds.toFixed(2)}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {match.markets.btts && (
                                <div className="space-y-1.5">
                                  <p className="font-bold text-[#475569]">
                                    Both Teams To Score
                                  </p>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    {match.markets.btts.map((o) => {
                                      const active = isSelected(o.id);
                                      return (
                                        <button
                                          key={o.id}
                                          type="button"
                                          onClick={() =>
                                            handlePickOutcome(
                                              match,
                                              'Both Teams Score',
                                              o
                                            )
                                          }
                                          className={`py-2 px-2.5 rounded font-bold flex items-center justify-between ${
                                            active
                                              ? 'bg-[#F7C600] text-[#061838]'
                                              : 'bg-[#09214A] text-white hover:bg-[#113675]'
                                          }`}
                                        >
                                          <span className="opacity-75">
                                            {o.label}
                                          </span>
                                          <span className="font-mono tabular-nums">
                                            {o.odds.toFixed(2)}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {!match.markets.doubleChance && !match.markets.btts && (
                                <div className="sm:col-span-2 flex items-center justify-between text-[#475569]">
                                  <span>
                                    {match.homeTeam} vs {match.awayTeam} · {match.kickoff}
                                  </span>
                                  <span className="font-mono text-[11px]">
                                    {match.countryName} · {match.leagueName}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
