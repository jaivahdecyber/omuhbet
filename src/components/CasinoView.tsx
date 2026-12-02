import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Coins,
  Dice5,
  Gift,
  LayoutGrid,
  Rocket,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Ticket,
  Trophy,
  Tv,
  X,
} from 'lucide-react';
import {
  CasinoCategory,
  CasinoGame,
  Language,
  SlotLobbyFilter,
  UserAccount,
} from '../types/betting';
import { TRANSLATIONS } from '../data/i18n';
import {
  CASINO_GAMES,
  CASINO_PROVIDERS,
  formatTZS,
} from '../data/sportsData';
import { SlotPosterArt } from './SlotPosterArt';

interface CasinoViewProps {
  language: Language;
  user: UserAccount | null;
  initialCategory?: CasinoCategory;
  onCasinoWager: (stake: number, payout: number, gameName: string) => void;
  onOpenAuth: () => void;
  onOpenDeposit: () => void;
}

const INITIAL_DEMO_CREDITS = 100000;

function mapInitialCategoryToLobbyFilter(cat: CasinoCategory): SlotLobbyFilter {
  if (cat === 'crash') return 'crash';
  if (cat === 'live') return 'live';
  if (cat === 'table') return 'table';
  return 'all';
}

export const CasinoView: React.FC<CasinoViewProps> = ({
  language,
  user,
  initialCategory = 'all',
  onCasinoWager,
  onOpenAuth,
  onOpenDeposit,
}) => {
  const t = TRANSLATIONS[language].casino;

  const [lobbyFilter, setLobbyFilter] = useState<SlotLobbyFilter>(() =>
    mapInitialCategoryToLobbyFilter(initialCategory)
  );
  const [selectedProvider, setSelectedProvider] = useState<string>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [tappedCardId, setTappedCardId] = useState<string | null>(null);

  const [activeGame, setActiveGame] = useState<CasinoGame | null>(null);
  const [playMode, setPlayMode] = useState<'real' | 'demo'>('real');
  const [demoBalance, setDemoBalance] = useState<number>(INITIAL_DEMO_CREDITS);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const providerScrollRef = useRef<HTMLDivElement | null>(null);

  // Crash Game State
  const [crashStake, setCrashStake] = useState(2000);
  const [crashPhase, setCrashPhase] = useState<
    'idle' | 'flying' | 'crashed' | 'cashed'
  >('idle');
  const [multiplier, setMultiplier] = useState(1.0);
  const [crashHistory, setCrashHistory] = useState<number[]>([
    2.41, 1.38, 6.82, 1.94, 4.15,
  ]);
  const [lastCrashMsg, setLastCrashMsg] = useState('');
  const crashTargetRef = useRef(2.0);
  const rafRef = useRef<number | null>(null);

  // Slots State
  const [slotStake, setSlotStake] = useState(1000);
  const [reels, setReels] = useState<string[]>(['7', '7', '7']);
  const [slotSpinning, setSlotSpinning] = useState(false);
  const [slotMessage, setSlotMessage] = useState('');

  // Roulette / Table State
  const [rouletteStake, setRouletteStake] = useState(2000);
  const [rouletteChoice, setRouletteChoice] = useState<'RED' | 'BLACK' | 'ZERO'>(
    'RED'
  );
  const [rouletteResult, setRouletteResult] = useState<{
    num: number;
    color: string;
    won: number;
  } | null>(null);

  useEffect(() => {
    setLobbyFilter(mapInitialCategoryToLobbyFilter(initialCategory));
  }, [initialCategory]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CASINO_GAMES.filter((g) => {
      if (selectedProvider !== 'all' && g.providerId !== selectedProvider) {
        return false;
      }
      if (lobbyFilter !== 'all' && !g.tags.includes(lobbyFilter)) {
        return false;
      }
      if (q) {
        const matchesText =
          g.title.toLowerCase().includes(q) ||
          g.provider.toLowerCase().includes(q);
        if (!matchesText) return false;
      }
      return true;
    });
  }, [selectedProvider, lobbyFilter, searchQuery]);

  const scrollProviders = (dir: -1 | 1) => {
    if (!providerScrollRef.current) return;
    providerScrollRef.current.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  const launchGame = (game: CasinoGame, mode: 'real' | 'demo') => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setCrashPhase('idle');
    setSlotMessage('');
    setRouletteResult(null);
    setLastCrashMsg('');
    if (mode === 'real' && !user) {
      onOpenAuth();
      return;
    }
    setPlayMode(mode);
    setActiveGame(game);
    setTappedCardId(null);
  };

  const ensureCanPlay = (stake: number): boolean => {
    if (playMode === 'demo') {
      if (demoBalance < stake) {
        setDemoBalance(INITIAL_DEMO_CREDITS);
      }
      return true;
    }
    if (!user) {
      onOpenAuth();
      return false;
    }
    if (user.suspended) {
      return false;
    }
    if (user.balance < stake) {
      onOpenDeposit();
      return false;
    }
    return true;
  };

  const recordOutcome = (stake: number, payout: number, title: string) => {
    if (playMode === 'demo') {
      setDemoBalance((prev) => Math.max(0, prev + (payout - stake)));
      return;
    }
    onCasinoWager(stake, payout, title);
  };

  // Crash Engine (Aviator / KiliJet Crash / Mines)
  const startCrashRound = () => {
    if (!ensureCanPlay(crashStake)) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const r = Math.random();
    const target =
      r < 0.12
        ? 1.05 + Math.random() * 0.25
        : r < 0.65
        ? 1.4 + Math.random() * 1.9
        : 3.3 + Math.random() * 6.0;
    crashTargetRef.current = Number(target.toFixed(2));

    setMultiplier(1.0);
    setCrashPhase('flying');
    setLastCrashMsg('');
    const startTime = performance.now();
    const title = activeGame?.title ?? 'Aviator';

    const tick = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      const current = Number(Math.exp(0.28 * elapsedSec).toFixed(2));
      if (current >= crashTargetRef.current) {
        setMultiplier(crashTargetRef.current);
        setCrashPhase('crashed');
        setCrashHistory((prev) => [crashTargetRef.current, ...prev.slice(0, 7)]);
        setLastCrashMsg(`Flew away at ${crashTargetRef.current.toFixed(2)}x`);
        recordOutcome(crashStake, 0, title);
        return;
      }
      setMultiplier(current);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const cashoutCrashRound = () => {
    if (crashPhase !== 'flying') return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const winAmount = Math.round(crashStake * multiplier);
    setCrashPhase('cashed');
    setCrashHistory((prev) => [crashTargetRef.current, ...prev.slice(0, 7)]);
    setLastCrashMsg(
      `Cashed out at ${multiplier.toFixed(2)}x · Won ${formatTZS(winAmount)}`
    );
    recordOutcome(crashStake, winAmount, activeGame?.title ?? 'Aviator');
  };

  // Slots Engine
  const spinSlots = () => {
    if (slotSpinning || !ensureCanPlay(slotStake)) return;
    const symbols = ['7', 'CROWN', 'CLOVER', 'STAR', 'BAR'];
    setSlotSpinning(true);
    setSlotMessage('');
    setTimeout(() => {
      const pick = () => symbols[Math.floor(Math.random() * symbols.length)];
      const r1 = pick();
      const r2 = pick();
      const r3 = Math.random() < 0.3 ? r1 : pick();
      setReels([r1, r2, r3]);

      let payout = 0;
      if (r1 === r2 && r2 === r3) {
        payout = r1 === '7' ? slotStake * 12 : slotStake * 6;
        setSlotMessage(`Jackpot Line! Won ${formatTZS(payout)}`);
      } else if (r1 === r2 || r2 === r3 || r1 === r3) {
        payout = Math.round(slotStake * 1.8);
        setSlotMessage(`Pair Match! Won ${formatTZS(payout)}`);
      } else {
        setSlotMessage('No match — spin again');
      }
      recordOutcome(slotStake, payout, activeGame?.title ?? '40 Super Fruits');
      setSlotSpinning(false);
    }, 420);
  };

  // Roulette / Table Engine
  const spinRoulette = () => {
    if (!ensureCanPlay(rouletteStake)) return;
    const num = Math.floor(Math.random() * 37);
    const color: 'ZERO' | 'RED' | 'BLACK' =
      num === 0 ? 'ZERO' : num % 2 === 1 ? 'RED' : 'BLACK';
    let won = 0;
    if (color === rouletteChoice) {
      won = rouletteChoice === 'ZERO' ? rouletteStake * 35 : rouletteStake * 2;
    }
    setRouletteResult({ num, color, won });
    recordOutcome(
      rouletteStake,
      won,
      activeGame?.title ?? 'Dar VIP Lightning Roulette'
    );
  };

  const categoryButtons: {
    id: SlotLobbyFilter;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'all',
      label: language === 'sw' ? 'Michezo Yote' : 'All Slots',
      icon: LayoutGrid,
    },
    { id: 'new', label: language === 'sw' ? 'Mipya' : 'New', icon: Sparkles },
    {
      id: 'table',
      label: language === 'sw' ? 'Michezo ya Meza' : 'Table Games',
      icon: Dice5,
    },
    {
      id: 'buy-bonus',
      label: language === 'sw' ? 'Nunua Bonasi' : 'Buy Bonus',
      icon: Gift,
    },
    {
      id: 'crash',
      label: language === 'sw' ? 'Michezo ya Crash' : 'Crash Games',
      icon: Rocket,
    },
    {
      id: 'lottery',
      label: language === 'sw' ? 'Bahati Nasibu' : 'Lottery Games',
      icon: Ticket,
    },
    {
      id: 'jackpots',
      label: 'Jackpots',
      icon: Trophy,
    },
    {
      id: 'drops-wins',
      label: 'Drops & Wins Slots',
      icon: Coins,
    },
    {
      id: 'live',
      label: language === 'sw' ? 'Kasino Mubashara' : 'Live Casino',
      icon: Tv,
    },
  ];

  return (
    <div className="space-y-3">
      {/* Row 1: Search + Providers Strip (inspired by Pigabet Slots Lobby) */}
      <div className="bg-[#0A224E] border border-[#143774] rounded-md px-2 py-1.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          aria-label="Search slot games"
          className={`h-8 w-8 rounded flex items-center justify-center shrink-0 transition-colors ${
            searchOpen || searchQuery
              ? 'bg-[#F7C600] text-[#061838]'
              : 'bg-[#071A3C] border border-[#1B4284] text-[#CBD5E1] hover:text-white'
          }`}
        >
          <Search className="w-4 h-4" />
        </button>

        {searchOpen && (
          <div className="relative w-44 sm:w-56 shrink-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                language === 'sw' ? 'Tafuta mchezo...' : 'Search games...'
              }
              className="w-full h-8 pl-2.5 pr-7 rounded bg-[#071A3C] border border-[#F7C600]/70 text-xs text-white placeholder:text-[#7FA1D6] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#93B4E8] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setSelectedProvider('all')}
          className={`h-8 px-3 rounded inline-flex items-center gap-2 text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
            selectedProvider === 'all'
              ? 'bg-[#0E2B5C] border-[#F7C600]/70 text-white'
              : 'bg-[#071A3C] border-[#1B4284] text-[#CBD5E1] hover:text-white'
          }`}
        >
          <span>{language === 'sw' ? 'Watoa Huduma' : 'Providers'}</span>
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#F7C600]" />
        </button>

        <button
          type="button"
          onClick={() => scrollProviders(-1)}
          aria-label="Scroll providers left"
          className="h-8 w-7 rounded bg-[#0E2B5C] border border-[#1B4284] hover:border-[#F7C600] text-[#CBD5E1] hover:text-white flex items-center justify-center shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={providerScrollRef}
          className="min-w-0 flex-1 flex items-center gap-2 overflow-x-auto py-0.5"
        >
          {CASINO_PROVIDERS.map((prov) => {
            const active = selectedProvider === prov.id;
            return (
              <button
                key={prov.id}
                type="button"
                onClick={() =>
                  setSelectedProvider((prev) =>
                    prev === prov.id ? 'all' : prov.id
                  )
                }
                className={`h-8 px-3 rounded text-[11px] font-extrabold tracking-wide whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'bg-[#143975] border-[#F7C600] text-white'
                    : 'bg-[#071A3C]/80 border-[#143774] hover:border-[#25529E] text-[#E2E8F0]'
                }`}
                style={active ? { color: prov.accent } : undefined}
              >
                <span style={{ color: prov.accent }}>{prov.name}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollProviders(1)}
          aria-label="Scroll providers right"
          className="h-8 w-7 rounded bg-[#0E2B5C] border border-[#1B4284] hover:border-[#F7C600] text-[#CBD5E1] hover:text-white flex items-center justify-center shrink-0"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Row 2: Category Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categoryButtons.map((btn) => {
          const Icon = btn.icon;
          const active = lobbyFilter === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setLobbyFilter(btn.id)}
              className={`h-9 px-3.5 rounded-md border inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#143975] border-[#F7C600] text-[#F7C600]'
                  : 'bg-[#0A224E] border-[#143774] text-[#E2E8F0] hover:border-[#2A58A8] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{btn.label}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Game Workspace when Play or Demo is launched */}
      {activeGame && (
        <section className="bg-[#0A224E] border border-[#F7C600]/60 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#143774] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-2xl font-bold text-white">
                  {activeGame.title}
                </h2>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                    playMode === 'demo'
                      ? 'bg-[#F7C600] text-[#061838]'
                      : 'bg-[#1EA84C] text-white'
                  }`}
                >
                  {playMode === 'demo' ? 'DEMO MODE' : 'REAL TZS'}
                </span>
              </div>
              <p className="text-xs text-[#93B4E8]">
                {activeGame.provider} · {t.rtpLabel} {activeGame.rtp} ·{' '}
                {playMode === 'demo'
                  ? `Demo Credits: ${formatTZS(demoBalance)}`
                  : user
                  ? `Wallet: ${formatTZS(user.balance)}`
                  : ''}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {playMode === 'demo' ? (
                <button
                  type="button"
                  onClick={() => launchGame(activeGame, 'real')}
                  className="px-3 py-1.5 rounded bg-[#1EA84C] hover:bg-[#16A34A] text-white text-xs font-extrabold whitespace-nowrap"
                >
                  Switch to Real Play
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => launchGame(activeGame, 'demo')}
                  className="px-3 py-1.5 rounded bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-xs font-extrabold whitespace-nowrap"
                >
                  Switch to Demo
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (rafRef.current) cancelAnimationFrame(rafRef.current);
                  setCrashPhase('idle');
                  setActiveGame(null);
                }}
                aria-label="Close game"
                className="p-2 rounded bg-[#071A3C] border border-[#1B4284] text-[#93B4E8] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {activeGame.interactiveType === 'crash' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-5 items-stretch">
              <div className="relative rounded-lg bg-[#061838] border border-[#143774] p-6 min-h-[220px] flex flex-col justify-between overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
                  {crashHistory.map((h, i) => (
                    <span
                      key={i}
                      className={
                        h >= 2 ? 'text-[#4ADE80] font-bold' : 'text-[#F87171]'
                      }
                    >
                      {h.toFixed(2)}x
                    </span>
                  ))}
                </div>

                <div className="text-center py-5 space-y-2">
                  <p
                    className={`font-mono tabular-nums text-5xl sm:text-6xl font-extrabold ${
                      crashPhase === 'crashed'
                        ? 'text-[#EF4444]'
                        : crashPhase === 'cashed'
                        ? 'text-[#22C55E]'
                        : 'text-[#F7C600]'
                    }`}
                  >
                    {multiplier.toFixed(2)}x
                  </p>
                  <p className="text-xs text-[#93B4E8]">
                    {lastCrashMsg ||
                      (crashPhase === 'flying'
                        ? 'Ascending — cash out before crash'
                        : 'Set stake and launch round')}
                  </p>
                </div>

                <div className="h-1.5 w-full rounded bg-[#0E2B5C] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-75 ${
                      crashPhase === 'crashed' ? 'bg-[#EF4444]' : 'bg-[#F7C600]'
                    }`}
                    style={{ width: `${Math.min(100, (multiplier - 1) * 18)}%` }}
                  />
                </div>
              </div>

              <div className="bg-[#061838] border border-[#143774] rounded-lg p-4 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-[#93B4E8]">
                    Stake (TZS)
                  </label>
                  <input
                    type="number"
                    min={200}
                    step={500}
                    disabled={crashPhase === 'flying'}
                    value={crashStake}
                    onChange={(e) =>
                      setCrashStake(Math.max(200, Number(e.target.value)))
                    }
                    className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono tabular-nums text-sm font-bold text-white"
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    {[500, 2000, 10000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        disabled={crashPhase === 'flying'}
                        onClick={() => setCrashStake(v)}
                        className="py-1.5 rounded border border-[#1B4284] bg-[#0A224E] text-xs font-mono text-[#CBD5E1] hover:text-white"
                      >
                        {v.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                {crashPhase === 'flying' ? (
                  <button
                    type="button"
                    onClick={cashoutCrashRound}
                    className="w-full py-3 rounded-md bg-[#1EA84C] hover:bg-[#16A34A] text-white text-sm font-extrabold tabular-nums transition-colors"
                  >
                    Cashout {formatTZS(crashStake * multiplier)}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startCrashRound}
                    className="w-full py-3 rounded-md bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-sm font-extrabold transition-colors"
                  >
                    Launch ({formatTZS(crashStake)})
                  </button>
                )}
              </div>
            </div>
          )}

          {activeGame.interactiveType === 'slots' && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-5 items-center">
              <div className="bg-[#061838] border border-[#143774] rounded-lg p-6 text-center space-y-5">
                <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
                  {reels.map((symbol, idx) => (
                    <div
                      key={idx}
                      className="h-24 rounded-lg bg-[#0A224E] border border-[#1B4284] flex items-center justify-center font-display text-2xl sm:text-3xl font-extrabold text-[#F7C600]"
                    >
                      {slotSpinning ? '...' : symbol}
                    </div>
                  ))}
                </div>
                <p className="text-sm font-semibold text-[#CBD5E1] min-h-[20px]">
                  {slotMessage || 'Match 3 symbols for up to 12x payout'}
                </p>
              </div>

              <div className="bg-[#061838] border border-[#143774] rounded-lg p-4 space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#93B4E8]">
                    Spin Stake (TZS)
                  </label>
                  <input
                    type="number"
                    min={500}
                    step={500}
                    value={slotStake}
                    onChange={(e) =>
                      setSlotStake(Math.max(500, Number(e.target.value)))
                    }
                    className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono tabular-nums text-sm font-bold text-white"
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    {[500, 1000, 5000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setSlotStake(v)}
                        className="py-1.5 rounded border border-[#1B4284] bg-[#0A224E] text-xs font-mono text-[#CBD5E1] hover:text-white"
                      >
                        {v.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={slotSpinning}
                  onClick={spinSlots}
                  className="w-full py-3 rounded-md bg-[#1EA84C] hover:bg-[#16A34A] disabled:opacity-50 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Spin Reels ({formatTZS(slotStake)})</span>
                </button>
              </div>
            </div>
          )}

          {(activeGame.interactiveType === 'roulette' ||
            activeGame.interactiveType === 'demo') && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-5 items-center">
              <div className="bg-[#061838] border border-[#143774] rounded-lg p-6 text-center space-y-4">
                <div className="inline-flex items-center justify-center w-24 h-24 rounded-full border-4 border-[#F7C600]/70 bg-[#0A224E] font-mono tabular-nums text-3xl font-bold text-white">
                  {rouletteResult ? rouletteResult.num : '00'}
                </div>
                <p className="text-sm text-[#CBD5E1]">
                  {rouletteResult
                    ? rouletteResult.won > 0
                      ? `Result: ${rouletteResult.num} (${rouletteResult.color}) · Won ${formatTZS(rouletteResult.won)}`
                      : `Result: ${rouletteResult.num} (${rouletteResult.color}) · Try again`
                    : 'Choose Red (2x), Black (2x), or Zero (35x)'}
                </p>
                <div className="flex justify-center gap-2">
                  {(['RED', 'BLACK', 'ZERO'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setRouletteChoice(c)}
                      className={`px-4 py-2 rounded text-xs font-bold border transition-colors ${
                        rouletteChoice === c
                          ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                          : 'bg-[#0A224E] border-[#1B4284] text-white'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#061838] border border-[#143774] rounded-lg p-4 space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#93B4E8]">
                    Chip Stake (TZS)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    value={rouletteStake}
                    onChange={(e) =>
                      setRouletteStake(Math.max(1000, Number(e.target.value)))
                    }
                    className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono tabular-nums text-sm font-bold text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={spinRoulette}
                  className="w-full py-3 rounded-md bg-[#1EA84C] hover:bg-[#16A34A] text-white text-sm font-extrabold"
                >
                  Deal / Spin ({formatTZS(rouletteStake)})
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Main Portrait Poster Grid (Dense Slots Shelf inspired by reference) */}
      {filteredGames.length === 0 ? (
        <div className="bg-[#0A224E] border border-[#143774] rounded-lg p-10 text-center space-y-3">
          <Award className="w-8 h-8 text-[#F7C600] mx-auto" />
          <p className="text-sm font-bold text-white">
            {language === 'sw'
              ? 'Hakuna mchezo uliopatikana kwa kichujio hiki.'
              : 'No games found for the selected provider or category.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedProvider('all');
              setLobbyFilter('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded bg-[#F7C600] text-[#061838] text-xs font-extrabold"
          >
            {language === 'sw' ? 'Onyesha Michezo Yote' : 'Show All Games'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8 gap-2.5">
          {filteredGames.map((game) => {
            const isTapped = tappedCardId === game.id;
            return (
              <div
                key={game.id}
                onClick={() =>
                  setTappedCardId((prev) => (prev === game.id ? null : game.id))
                }
                className="group relative aspect-[3/4] rounded-lg overflow-hidden bg-[#0A224E] border border-[#143774] hover:border-[#F7C600] focus-within:border-[#F7C600] transition-colors cursor-pointer"
              >
                {game.image && !imgErrors[game.id] ? (
                  <>
                    <img
                      src={game.image}
                      alt={game.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImgErrors((prev) => ({ ...prev, [game.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent"
                    />
                    <div className="absolute bottom-2 inset-x-2 text-center pointer-events-none">
                      <p className="font-display text-sm font-black uppercase text-[#FEF08A] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] line-clamp-2">
                        {game.title}
                      </p>
                    </div>
                  </>
                ) : (
                  <SlotPosterArt game={game} />
                )}

                {/* Hover / Focus / Tap Play + Demo Action Overlay */}
                <div
                  className={`absolute inset-0 bg-gradient-to-t from-[#040E24]/95 via-[#040E24]/55 to-transparent flex flex-col justify-end p-2 gap-1.5 transition-opacity duration-150 ${
                    isTapped
                      ? 'opacity-100 pointer-events-auto'
                      : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto'
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      launchGame(game, 'real');
                    }}
                    className="w-full py-2 rounded bg-[#1EA84C] hover:bg-[#16A34A] text-white text-xs font-extrabold shadow transition-colors"
                  >
                    {language === 'sw' ? 'Cheza' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      launchGame(game, 'demo');
                    }}
                    className="w-full py-2 rounded bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-xs font-extrabold shadow transition-colors"
                  >
                    Demo
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
