import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bomb,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Diamond,
  Dice5,
  Gift,
  LayoutGrid,
  Rocket,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Tv,
  Volume2,
  VolumeX,
  X,
  Zap,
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
import {
  isSoundMuted,
  playSoundFx,
  setSoundMuted,
} from '../utils/soundFx';

interface CasinoViewProps {
  language: Language;
  user: UserAccount | null;
  initialCategory?: CasinoCategory;
  comingSoonFlags?: {
    slots?: boolean;
    liveCasino?: boolean;
    skillGames?: boolean;
    poker?: boolean;
  };
  onCasinoWager: (stake: number, payout: number, gameName: string) => void;
  onOpenAuth: () => void;
  onOpenDeposit: () => void;
}

const INITIAL_DEMO_CREDITS = 100000;

function mapInitialCategoryToLobbyFilter(cat: CasinoCategory): SlotLobbyFilter {
  if (cat === 'crash') return 'crash';
  if (cat === 'live') return 'live';
  if (cat === 'table') return 'table';
  if (cat === 'slots') return 'slots';
  return 'all';
}

// ---------- Card Deck Helpers (Blackjack & Hold'em) ----------
interface PlayingCard {
  rank: string;
  suit: '♠' | '♥' | '♦' | '♣';
  value: number;
  rankVal: number;
}

const CARD_RANKS: { rank: string; value: number; rankVal: number }[] = [
  { rank: '2', value: 2, rankVal: 2 },
  { rank: '3', value: 3, rankVal: 3 },
  { rank: '4', value: 4, rankVal: 4 },
  { rank: '5', value: 5, rankVal: 5 },
  { rank: '6', value: 6, rankVal: 6 },
  { rank: '7', value: 7, rankVal: 7 },
  { rank: '8', value: 8, rankVal: 8 },
  { rank: '9', value: 9, rankVal: 9 },
  { rank: '10', value: 10, rankVal: 10 },
  { rank: 'J', value: 10, rankVal: 11 },
  { rank: 'Q', value: 10, rankVal: 12 },
  { rank: 'K', value: 10, rankVal: 13 },
  { rank: 'A', value: 11, rankVal: 14 },
];
const CARD_SUITS: ('♠' | '♥' | '♦' | '♣')[] = ['♠', '♥', '♦', '♣'];

function buildShuffledDeck(): PlayingCard[] {
  const deck: PlayingCard[] = [];
  for (const s of CARD_SUITS) {
    for (const r of CARD_RANKS) {
      deck.push({ rank: r.rank, suit: s, value: r.value, rankVal: r.rankVal });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function scoreBlackjackHand(cards: PlayingCard[]): number {
  let total = cards.reduce((sum, c) => sum + c.value, 0);
  let aces = cards.filter((c) => c.rank === 'A').length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

function evaluateHoldemStrength(cards: PlayingCard[]): {
  tier: number;
  label: string;
  tiebreaker: number;
} {
  const ranks = cards.map((c) => c.rankVal).sort((a, b) => b - a);
  const rankCounts: Record<number, number> = {};
  const suitCounts: Record<string, PlayingCard[]> = {};
  for (const c of cards) {
    rankCounts[c.rankVal] = (rankCounts[c.rankVal] || 0) + 1;
    suitCounts[c.suit] = suitCounts[c.suit] || [];
    suitCounts[c.suit].push(c);
  }
  const counts = Object.entries(rankCounts)
    .map(([r, cnt]) => ({ r: Number(r), cnt }))
    .sort((a, b) => b.cnt - a.cnt || b.r - a.r);

  const uniqueRanks = Array.from(new Set(ranks));
  if (uniqueRanks.includes(14)) uniqueRanks.push(1);
  let straightHigh = 0;
  for (let i = 0; i <= uniqueRanks.length - 5; i++) {
    if (uniqueRanks[i] - uniqueRanks[i + 4] === 4) {
      straightHigh = uniqueRanks[i];
      break;
    }
  }

  const flushSuit = Object.values(suitCounts).find((arr) => arr.length >= 5);
  const flushHigh = flushSuit
    ? Math.max(...flushSuit.map((c) => c.rankVal))
    : 0;

  if (flushSuit && straightHigh >= 10) {
    return { tier: 8, label: 'Straight Flush', tiebreaker: straightHigh };
  }
  if (counts[0]?.cnt === 4) {
    return { tier: 7, label: 'Four of a Kind', tiebreaker: counts[0].r };
  }
  if (counts[0]?.cnt === 3 && counts[1]?.cnt >= 2) {
    return {
      tier: 6,
      label: 'Full House',
      tiebreaker: counts[0].r * 15 + counts[1].r,
    };
  }
  if (flushSuit) {
    return { tier: 5, label: 'Flush', tiebreaker: flushHigh };
  }
  if (straightHigh > 0) {
    return { tier: 4, label: 'Straight', tiebreaker: straightHigh };
  }
  if (counts[0]?.cnt === 3) {
    return { tier: 3, label: 'Three of a Kind', tiebreaker: counts[0].r };
  }
  if (counts[0]?.cnt === 2 && counts[1]?.cnt === 2) {
    return {
      tier: 2,
      label: 'Two Pair',
      tiebreaker: counts[0].r * 15 + counts[1].r,
    };
  }
  if (counts[0]?.cnt === 2) {
    return { tier: 1, label: 'One Pair', tiebreaker: counts[0].r };
  }
  return { tier: 0, label: 'High Card', tiebreaker: ranks[0] || 0 };
}

const CardFace: React.FC<{ card?: PlayingCard; hidden?: boolean }> = ({
  card,
  hidden = false,
}) => {
  if (hidden || !card) {
    return (
      <div className="w-14 h-20 sm:w-16 sm:h-24 rounded-lg bg-gradient-to-br from-[#0F2C66] to-[#071A3C] border-2 border-[#F7C600]/60 flex items-center justify-center shadow-lg">
        <div className="w-9 h-14 rounded border border-[#F7C600]/30 bg-[#143975]/50 flex items-center justify-center">
          <Crown className="w-4 h-4 text-[#F7C600]" />
        </div>
      </div>
    );
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <div className="w-14 h-20 sm:w-16 sm:h-24 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] shadow-lg p-1.5 flex flex-col justify-between select-none">
      <div
        className={`text-xs font-extrabold leading-none ${
          isRed ? 'text-[#DC2626]' : 'text-[#0F172A]'
        }`}
      >
        <div>{card.rank}</div>
        <div>{card.suit}</div>
      </div>
      <div
        className={`text-center text-xl leading-none ${
          isRed ? 'text-[#DC2626]' : 'text-[#0F172A]'
        }`}
      >
        {card.suit}
      </div>
      <div
        className={`text-xs font-extrabold leading-none text-right rotate-180 ${
          isRed ? 'text-[#DC2626]' : 'text-[#0F172A]'
        }`}
      >
        <div>{card.rank}</div>
      </div>
    </div>
  );
};

// ---------- European Roulette Constants ----------
const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

type RouletteBetKey =
  | 'RED'
  | 'BLACK'
  | 'EVEN'
  | 'ODD'
  | 'LOW'
  | 'HIGH'
  | 'DOZ1'
  | 'DOZ2'
  | 'DOZ3'
  | `N_${number}`;

// ---------- Slot Symbol Metadata ----------
interface SlotSymbolMeta {
  id: string;
  label: string;
  glyph: string;
  mult3: number;
  bgClass: string;
}

const SLOT_SYMBOLS: SlotSymbolMeta[] = [
  { id: '777', label: '777', glyph: '777', mult3: 15, bgClass: 'text-[#EF4444]' },
  { id: 'CROWN', label: 'Crown', glyph: '👑', mult3: 10, bgClass: 'text-[#F7C600]' },
  { id: 'GEM', label: 'Diamond', glyph: '💎', mult3: 8, bgClass: 'text-[#38BDF8]' },
  { id: 'BUFFALO', label: 'Wild', glyph: '🦬', mult3: 6, bgClass: 'text-[#F59E0B]' },
  { id: 'BELL', label: 'Bell', glyph: '🔔', mult3: 4, bgClass: 'text-[#FACC15]' },
  { id: 'CLOVER', label: 'Clover', glyph: '🍀', mult3: 3, bgClass: 'text-[#4ADE80]' },
];

function calcMinesMultiplier(revealed: number, bombs: number): number {
  if (revealed <= 0) return 1.0;
  let prob = 1;
  for (let i = 0; i < revealed; i++) {
    prob *= (25 - bombs - i) / (25 - i);
  }
  if (prob <= 0) return 1.0;
  return Number((0.97 / prob).toFixed(2));
}

export const CasinoView: React.FC<CasinoViewProps> = ({
  language,
  user,
  initialCategory = 'all',
  comingSoonFlags,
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
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());

  const [activeGame, setActiveGame] = useState<CasinoGame | null>(null);
  const [playMode, setPlayMode] = useState<'real' | 'demo'>('real');
  const [demoBalance, setDemoBalance] = useState<number>(INITIAL_DEMO_CREDITS);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const providerScrollRef = useRef<HTMLDivElement | null>(null);

  // ---------- 1. Aviator Continuous Round State ----------
  interface AviatorBetEntry {
    stake: number;
    autoCashout: boolean;
    autoTarget: number;
    cashedAt?: number;
    wonAmount?: number;
  }

  const [crashStake, setCrashStake] = useState(1000);
  const [crashAutoCashoutOn, setCrashAutoCashoutOn] = useState(false);
  const [crashAutoTarget, setCrashAutoTarget] = useState(2.0);
  const [crashPhase, setCrashPhase] = useState<
    'betting' | 'flying' | 'crashed'
  >('betting');
  const [bettingCountdown, setBettingCountdown] = useState(5.0);
  const [aviatorRoundNum, setAviatorRoundNum] = useState(101);
  const [multiplier, setMultiplier] = useState(1.0);
  const [crashHistory, setCrashHistory] = useState<number[]>([
    2.41, 1.38, 6.82, 1.94, 4.15, 1.12,
  ]);
  const [queuedAviatorBet, setQueuedAviatorBet] =
    useState<AviatorBetEntry | null>(null);
  const [activeAviatorBet, setActiveAviatorBet] =
    useState<AviatorBetEntry | null>(null);
  const [lastCrashMsg, setLastCrashMsg] = useState('');

  const crashTargetRef = useRef(2.0);
  const multiplierRef = useRef(1.0);
  const crashPhaseRef = useRef<'betting' | 'flying' | 'crashed'>('betting');
  const queuedBetRef = useRef<AviatorBetEntry | null>(null);
  const activeBetRef = useRef<AviatorBetEntry | null>(null);
  const rafRef = useRef<number | null>(null);

  // ---------- 2. Serengeti Mines State ----------
  const [minesStake, setMinesStake] = useState(1000);
  const [minesCount, setMinesCount] = useState<number>(3);
  const [minesActive, setMinesActive] = useState(false);
  const [minesFinished, setMinesFinished] = useState<'won' | 'lost' | null>(null);
  const [minesGrid, setMinesGrid] = useState<('hidden' | 'gem' | 'bomb')[]>(
    () => Array(25).fill('hidden')
  );
  const [minesBombsSet, setMinesBombsSet] = useState<Set<number>>(new Set());
  const [minesRevealedCount, setMinesRevealedCount] = useState(0);
  const [minesStatusMsg, setMinesStatusMsg] = useState('');

  // ---------- 3. KiliJet Dice Hi-Lo State ----------
  const [diceStake, setDiceStake] = useState(1000);
  const [diceTarget, setDiceTarget] = useState(50);
  const [diceMode, setDiceMode] = useState<'over' | 'under'>('over');
  const [diceLastRoll, setDiceLastRoll] = useState<{
    roll: number;
    won: boolean;
    payout: number;
  } | null>(null);
  const [diceHistory, setDiceHistory] = useState<{ roll: number; won: boolean }[]>([]);

  // ---------- 4. 3x3 Casino Slots Cabinet State ----------
  const [slotStake, setSlotStake] = useState(500);
  const [slotGrid, setSlotGrid] = useState<SlotSymbolMeta[][]>(() => [
    [SLOT_SYMBOLS[0], SLOT_SYMBOLS[1], SLOT_SYMBOLS[2]],
    [SLOT_SYMBOLS[0], SLOT_SYMBOLS[0], SLOT_SYMBOLS[0]],
    [SLOT_SYMBOLS[3], SLOT_SYMBOLS[4], SLOT_SYMBOLS[5]],
  ]);
  const [slotSpinning, setSlotSpinning] = useState(false);
  const [slotWinningRows, setSlotWinningRows] = useState<number[]>([]);
  const [slotMessage, setSlotMessage] = useState('');
  const [slotFreeSpins, setSlotFreeSpins] = useState(0);

  // ---------- 5. Dar VIP Lightning Roulette State ----------
  const [rouletteChip, setRouletteChip] = useState(1000);
  const [rouletteBets, setRouletteBets] = useState<
    Partial<Record<RouletteBetKey, number>>
  >({});
  const [rouletteSpinning, setRouletteSpinning] = useState(false);
  const [rouletteWheelAngle, setRouletteWheelAngle] = useState(0);
  const [lightningNumbers, setLightningNumbers] = useState<
    Record<number, number>
  >({ 7: 100, 17: 250, 29: 500 });
  const [rouletteResult, setRouletteResult] = useState<{
    num: number;
    color: 'GREEN' | 'RED' | 'BLACK';
    won: number;
    totalBet: number;
    lightningHit?: number;
  } | null>(null);

  // ---------- 6. Le Grande Blackjack State ----------
  const [bjStake, setBjStake] = useState(1000);
  const [bjActiveStake, setBjActiveStake] = useState(1000);
  const [bjDeck, setBjDeck] = useState<PlayingCard[]>([]);
  const [bjPlayer, setBjPlayer] = useState<PlayingCard[]>([]);
  const [bjDealer, setBjDealer] = useState<PlayingCard[]>([]);
  const [bjPhase, setBjPhase] = useState<'idle' | 'player' | 'settled'>('idle');
  const [bjMessage, setBjMessage] = useState('');

  // ---------- 7. Casino Hold'em Poker State ----------
  const [pokerAnte, setPokerAnte] = useState(1000);
  const [pokerDeck, setPokerDeck] = useState<PlayingCard[]>([]);
  const [pokerPlayer, setPokerPlayer] = useState<PlayingCard[]>([]);
  const [pokerDealer, setPokerDealer] = useState<PlayingCard[]>([]);
  const [pokerBoard, setPokerBoard] = useState<PlayingCard[]>([]);
  const [pokerPhase, setPokerPhase] = useState<'idle' | 'flop' | 'showdown'>(
    'idle'
  );
  const [pokerMessage, setPokerMessage] = useState('');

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
      if (lobbyFilter === 'slots') {
        if (g.category !== 'slots') return false;
      } else if (lobbyFilter !== 'all' && !g.tags.includes(lobbyFilter)) {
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

  const toggleSoundMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const isGameComingSoon = (game: CasinoGame): boolean => {
    if (game.category === 'slots') return Boolean(comingSoonFlags?.slots);
    if (game.category === 'live') return Boolean(comingSoonFlags?.liveCasino);
    if (game.category === 'crash') return Boolean(comingSoonFlags?.skillGames);
    if (game.category === 'table') return Boolean(comingSoonFlags?.poker);
    return false;
  };

  const launchGame = (game: CasinoGame, mode: 'real' | 'demo') => {
    if (isGameComingSoon(game)) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    queuedBetRef.current = null;
    activeBetRef.current = null;
    setQueuedAviatorBet(null);
    setActiveAviatorBet(null);
    setCrashPhase('betting');
    crashPhaseRef.current = 'betting';
    setMultiplier(1.0);
    multiplierRef.current = 1.0;
    setBettingCountdown(5.0);
    setMinesActive(false);
    setMinesFinished(null);
    setMinesGrid(Array(25).fill('hidden'));
    setMinesRevealedCount(0);
    setMinesStatusMsg('');
    setSlotMessage('');
    setSlotWinningRows([]);
    setSlotFreeSpins(0);
    setRouletteResult(null);
    setBjPhase('idle');
    setBjMessage('');
    setPokerPhase('idle');
    setPokerMessage('');
    setLastCrashMsg('');
    if (mode === 'real' && !user) {
      onOpenAuth();
      return;
    }
    setPlayMode(mode);
    setActiveGame(game);
    setTappedCardId(null);
    playSoundFx('deal');
  };

  const availableBalance =
    playMode === 'demo' ? demoBalance : user ? user.balance : 0;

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
    if (user.suspended) return false;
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

  const recordOutcomeRef = useRef(recordOutcome);
  recordOutcomeRef.current = recordOutcome;
  const availableBalanceRef = useRef(availableBalance);
  availableBalanceRef.current = availableBalance;
  const playModeRef = useRef(playMode);
  playModeRef.current = playMode;

  // ==================== 1. CONTINUOUS AVIATOR CRASH ENGINE ====================
  const isAviatorOpen = activeGame?.interactiveType === 'aviator';
  const aviatorTitle = activeGame?.title ?? 'Aviator';
  const aviatorTitleRef = useRef(aviatorTitle);
  aviatorTitleRef.current = aviatorTitle;

  useEffect(() => {
    if (!isAviatorOpen) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    let cancelled = false;
    const BETTING_MS = 5000;
    const CRASH_PAUSE_MS = 2600;

    const pickCrashPoint = () => {
      const r = Math.random();
      const raw =
        r < 0.14
          ? 1.04 + Math.random() * 0.25
          : r < 0.68
          ? 1.35 + Math.random() * 2.15
          : 3.5 + Math.random() * 8.0;
      return Number(raw.toFixed(2));
    };

    let phase: 'betting' | 'flying' | 'crashed' = 'betting';
    let phaseStart = performance.now();
    crashPhaseRef.current = 'betting';
    setCrashPhase('betting');
    setMultiplier(1.0);
    multiplierRef.current = 1.0;
    setBettingCountdown(5.0);
    setLastCrashMsg('');

    const loop = (now: number) => {
      if (cancelled) return;

      if (phase === 'betting') {
        const remainingMs = Math.max(0, BETTING_MS - (now - phaseStart));
        setBettingCountdown(Number((remainingMs / 1000).toFixed(1)));

        if (remainingMs <= 0) {
          // Takeoff! Promote queued bet if valid & funded
          const pending = queuedBetRef.current;
          queuedBetRef.current = null;
          setQueuedAviatorBet(null);

          if (pending) {
            const hasFunds =
              playModeRef.current === 'demo' ||
              availableBalanceRef.current >= pending.stake;
            if (hasFunds) {
              const launched: AviatorBetEntry = { ...pending };
              activeBetRef.current = launched;
              setActiveAviatorBet(launched);
              playSoundFx('spin');
            } else {
              activeBetRef.current = null;
              setActiveAviatorBet(null);
            }
          } else {
            activeBetRef.current = null;
            setActiveAviatorBet(null);
          }

          crashTargetRef.current = pickCrashPoint();
          phase = 'flying';
          phaseStart = now;
          crashPhaseRef.current = 'flying';
          setCrashPhase('flying');
          setMultiplier(1.0);
          multiplierRef.current = 1.0;
          setLastCrashMsg('');
        }
      } else if (phase === 'flying') {
        const elapsedSec = (now - phaseStart) / 1000;
        const current = Number(Math.exp(0.24 * elapsedSec).toFixed(2));
        multiplierRef.current = current;
        setMultiplier(current);

        // Check Auto-Cashout if player has an active uncashed bet
        const curActive = activeBetRef.current;
        if (
          curActive &&
          curActive.cashedAt === undefined &&
          curActive.autoCashout &&
          curActive.autoTarget >= 1.1 &&
          current >= curActive.autoTarget &&
          curActive.autoTarget < crashTargetRef.current
        ) {
          const hitMult = curActive.autoTarget;
          const winAmount = Math.round(curActive.stake * hitMult);
          const settled: AviatorBetEntry = {
            ...curActive,
            cashedAt: hitMult,
            wonAmount: winAmount,
          };
          activeBetRef.current = settled;
          setActiveAviatorBet(settled);
          setLastCrashMsg(
            `Auto-cashed at ${hitMult.toFixed(2)}x · Won ${formatTZS(winAmount)}`
          );
          playSoundFx('cashout');
          recordOutcomeRef.current(
            curActive.stake,
            winAmount,
            aviatorTitleRef.current
          );
        }

        // Check Plane Fly-Away (Crash Point)
        if (current >= crashTargetRef.current) {
          const finalPoint = crashTargetRef.current;
          multiplierRef.current = finalPoint;
          setMultiplier(finalPoint);
          phase = 'crashed';
          phaseStart = now;
          crashPhaseRef.current = 'crashed';
          setCrashPhase('crashed');
          setCrashHistory((prev) => [finalPoint, ...prev.slice(0, 7)]);

          const unsettledBet = activeBetRef.current;
          if (unsettledBet && unsettledBet.cashedAt === undefined) {
            setLastCrashMsg(
              `Flew away at ${finalPoint.toFixed(2)}x · Lost ${formatTZS(
                unsettledBet.stake
              )}`
            );
            playSoundFx('boom');
            recordOutcomeRef.current(
              unsettledBet.stake,
              0,
              aviatorTitleRef.current
            );
          } else if (unsettledBet && unsettledBet.cashedAt !== undefined) {
            setLastCrashMsg(
              `Plane flew away at ${finalPoint.toFixed(2)}x · You won ${formatTZS(
                unsettledBet.wonAmount || 0
              )}!`
            );
          } else {
            setLastCrashMsg(`Flew away at ${finalPoint.toFixed(2)}x`);
          }
        }
      } else if (phase === 'crashed') {
        if (now - phaseStart >= CRASH_PAUSE_MS) {
          activeBetRef.current = null;
          setActiveAviatorBet(null);
          phase = 'betting';
          phaseStart = now;
          crashPhaseRef.current = 'betting';
          setCrashPhase('betting');
          setMultiplier(1.0);
          multiplierRef.current = 1.0;
          setBettingCountdown(5.0);
          setAviatorRoundNum((r) => r + 1);
          setLastCrashMsg('');
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      // Settle uncashed in-flight bet if user closes Aviator mid-flight
      const lingering = activeBetRef.current;
      if (
        crashPhaseRef.current === 'flying' &&
        lingering &&
        lingering.cashedAt === undefined
      ) {
        activeBetRef.current = null;
        recordOutcomeRef.current(lingering.stake, 0, aviatorTitleRef.current);
      }
    };
  }, [isAviatorOpen, playMode]);

  const queueAviatorBet = () => {
    if (!ensureCanPlay(crashStake)) return;
    const entry: AviatorBetEntry = {
      stake: crashStake,
      autoCashout: crashAutoCashoutOn,
      autoTarget: crashAutoTarget,
    };
    queuedBetRef.current = entry;
    setQueuedAviatorBet(entry);
    playSoundFx('deal');
  };

  const cancelQueuedAviatorBet = () => {
    queuedBetRef.current = null;
    setQueuedAviatorBet(null);
  };

  const cashoutCrashRound = () => {
    if (crashPhaseRef.current !== 'flying') return;
    const curActive = activeBetRef.current;
    if (!curActive || curActive.cashedAt !== undefined) return;
    const hitMult = multiplierRef.current;
    const winAmount = Math.round(curActive.stake * hitMult);
    const settled: AviatorBetEntry = {
      ...curActive,
      cashedAt: hitMult,
      wonAmount: winAmount,
    };
    activeBetRef.current = settled;
    setActiveAviatorBet(settled);
    setLastCrashMsg(
      `Cashed out at ${hitMult.toFixed(2)}x · Won ${formatTZS(winAmount)}`
    );
    playSoundFx('cashout');
    recordOutcome(curActive.stake, winAmount, aviatorTitle);
  };

  // ==================== 2. SERENGETI MINES ENGINE ====================
  const startMinesRound = () => {
    if (!ensureCanPlay(minesStake)) return;
    const bombs = new Set<number>();
    while (bombs.size < minesCount) {
      bombs.add(Math.floor(Math.random() * 25));
    }
    setMinesBombsSet(bombs);
    setMinesGrid(Array(25).fill('hidden'));
    setMinesRevealedCount(0);
    setMinesFinished(null);
    setMinesActive(true);
    setMinesStatusMsg(
      `Find glowing diamonds — ${minesCount} bomb${minesCount > 1 ? 's' : ''} hidden.`
    );
    playSoundFx('deal');
  };

  const clickMineTile = (idx: number) => {
    if (!minesActive || minesGrid[idx] !== 'hidden') return;
    if (minesBombsSet.has(idx)) {
      const revealedGrid: ('hidden' | 'gem' | 'bomb')[] = minesGrid.map((cell, i) =>
        minesBombsSet.has(i) ? 'bomb' : cell === 'gem' ? 'gem' : 'hidden'
      );
      setMinesGrid(revealedGrid);
      setMinesActive(false);
      setMinesFinished('lost');
      setMinesStatusMsg('BOOM! You hit a hidden mine.');
      playSoundFx('boom');
      recordOutcome(minesStake, 0, activeGame?.title ?? 'Serengeti Mines');
      return;
    }

    const nextGrid = [...minesGrid];
    nextGrid[idx] = 'gem';
    const nextRevealed = minesRevealedCount + 1;
    setMinesGrid(nextGrid);
    setMinesRevealedCount(nextRevealed);
    playSoundFx('diamond');

    const safeTilesRemaining = 25 - minesCount - nextRevealed;
    const mult = calcMinesMultiplier(nextRevealed, minesCount);
    if (safeTilesRemaining === 0) {
      const payout = Math.round(minesStake * mult);
      setMinesActive(false);
      setMinesFinished('won');
      setMinesStatusMsg(`Board Cleared (${mult}x)! Won ${formatTZS(payout)}`);
      playSoundFx('win');
      recordOutcome(minesStake, payout, activeGame?.title ?? 'Serengeti Mines');
    } else {
      setMinesStatusMsg(
        `${nextRevealed} Diamond${nextRevealed > 1 ? 's' : ''} · Live Payout ${formatTZS(
          minesStake * mult
        )} (${mult}x)`
      );
    }
  };

  const cashoutMines = () => {
    if (!minesActive || minesRevealedCount === 0) return;
    const mult = calcMinesMultiplier(minesRevealedCount, minesCount);
    const payout = Math.round(minesStake * mult);
    const revealedGrid: ('hidden' | 'gem' | 'bomb')[] = minesGrid.map((cell, i) =>
      minesBombsSet.has(i) ? 'bomb' : cell
    );
    setMinesGrid(revealedGrid);
    setMinesActive(false);
    setMinesFinished('won');
    setMinesStatusMsg(`Cashed out at ${mult}x · Won ${formatTZS(payout)}`);
    playSoundFx('cashout');
    recordOutcome(minesStake, payout, activeGame?.title ?? 'Serengeti Mines');
  };

  // ==================== 3. KILIJET DICE HI-LO ENGINE ====================
  const diceWinChance =
    diceMode === 'over' ? 100 - diceTarget : diceTarget;
  const diceMultiplier = Number((98 / Math.max(2, diceWinChance)).toFixed(2));

  const rollDice = () => {
    if (!ensureCanPlay(diceStake)) return;
    playSoundFx('spin');
    const roll = Number((Math.random() * 100).toFixed(2));
    const won = diceMode === 'over' ? roll > diceTarget : roll < diceTarget;
    const payout = won ? Math.round(diceStake * diceMultiplier) : 0;
    setDiceLastRoll({ roll, won, payout });
    setDiceHistory((prev) => [{ roll, won }, ...prev.slice(0, 9)]);
    if (won) playSoundFx('win');
    recordOutcome(diceStake, payout, activeGame?.title ?? 'KiliJet Dice Hi-Lo');
  };

  // ==================== 4. 3x3 CASINO SLOTS ENGINE ====================
  const runSlotSpin = (isBonusSpin = false) => {
    if (slotSpinning) return;
    const cost = isBonusSpin ? 0 : slotStake;
    if (cost > 0 && !ensureCanPlay(cost)) return;

    setSlotSpinning(true);
    setSlotWinningRows([]);
    setSlotMessage(
      isBonusSpin ? 'FREE BONUS SPIN ACTIVE (2x BOOST)...' : 'Spinning reels...'
    );
    playSoundFx('spin');

    setTimeout(() => {
      const pick = () =>
        SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
      const nextGrid: SlotSymbolMeta[][] = [0, 1, 2].map(() => {
        const a = pick();
        const b = Math.random() < 0.25 ? a : pick();
        const c = Math.random() < 0.34 ? a : pick();
        return [a, b, c];
      });
      setSlotGrid(nextGrid);

      let totalMult = 0;
      const winRows: number[] = [];
      for (let r = 0; r < 3; r++) {
        const [s1, s2, s3] = nextGrid[r];
        if (s1.id === s2.id && s2.id === s3.id) {
          totalMult += s1.mult3;
          winRows.push(r);
        } else if (s1.id === s2.id || s2.id === s3.id) {
          totalMult += 0.9;
          winRows.push(r);
        }
      }
      // Center diagonal check
      if (
        nextGrid[0][0].id === nextGrid[1][1].id &&
        nextGrid[1][1].id === nextGrid[2][2].id
      ) {
        totalMult += nextGrid[1][1].mult3 * 0.5;
      }

      const boost = isBonusSpin ? 2 : 1;
      const payout = Math.round(slotStake * totalMult * boost);
      setSlotWinningRows(winRows);

      if (payout > 0) {
        playSoundFx('win');
        setSlotMessage(
          `PAYLINE HIT (${winRows.length} line${winRows.length > 1 ? 's' : ''}) · Won ${formatTZS(payout)}!`
        );
      } else {
        setSlotMessage('No winning payline — spin again!');
      }

      recordOutcome(cost, payout, activeGame?.title ?? 'Safari Gold 777');
      if (isBonusSpin) {
        setSlotFreeSpins((prev) => Math.max(0, prev - 1));
      }
      setSlotSpinning(false);
    }, 520);
  };

  const buySlotBonus = () => {
    if (slotSpinning || slotFreeSpins > 0) return;
    const bonusCost = slotStake * 10;
    if (!ensureCanPlay(bonusCost)) return;
    recordOutcome(bonusCost, 0, `${activeGame?.title ?? 'Slots'} Buy Bonus`);
    setSlotFreeSpins(3);
    setSlotMessage('3 Free Bonus Spins unlocked with 2x Multiplier!');
    playSoundFx('cashout');
  };

  // ==================== 5. DAR VIP LIGHTNING ROULETTE ENGINE ====================
  const totalRouletteStake = Object.values(rouletteBets).reduce<number>(
    (sum, v) => sum + (v || 0),
    0
  );

  const toggleRouletteBet = (key: RouletteBetKey) => {
    if (rouletteSpinning) return;
    playSoundFx('deal');
    setRouletteBets((prev) => {
      const cur = prev[key] || 0;
      return { ...prev, [key]: cur + rouletteChip };
    });
  };

  const spinRouletteWheel = () => {
    if (rouletteSpinning) return;
    if (totalRouletteStake <= 0) {
      setRouletteBets({ RED: rouletteChip });
      return;
    }
    if (!ensureCanPlay(totalRouletteStake)) return;

    setRouletteSpinning(true);
    playSoundFx('spin');

    // Generate 3 random Lightning multipliers for this spin
    const nextLightning: Record<number, number> = {};
    const multChoices = [50, 100, 250, 500];
    while (Object.keys(nextLightning).length < 3) {
      const n = Math.floor(Math.random() * 37);
      nextLightning[n] =
        multChoices[Math.floor(Math.random() * multChoices.length)];
    }
    setLightningNumbers(nextLightning);
    setRouletteWheelAngle((prev) => prev + 720 + Math.floor(Math.random() * 360));

    setTimeout(() => {
      const num = Math.floor(Math.random() * 37);
      const color: 'GREEN' | 'RED' | 'BLACK' =
        num === 0 ? 'GREEN' : RED_NUMBERS.has(num) ? 'RED' : 'BLACK';

      let won = 0;
      let lightningHit: number | undefined;

      for (const [k, amt] of Object.entries(rouletteBets)) {
        if (!amt || amt <= 0) continue;
        if (k === `N_${num}`) {
          const boost = nextLightning[num];
          if (boost) {
            lightningHit = boost;
            won += amt * boost;
          } else {
            won += amt * 36;
          }
        } else if (k === 'RED' && color === 'RED') won += amt * 2;
        else if (k === 'BLACK' && color === 'BLACK') won += amt * 2;
        else if (k === 'EVEN' && num > 0 && num % 2 === 0) won += amt * 2;
        else if (k === 'ODD' && num % 2 === 1) won += amt * 2;
        else if (k === 'LOW' && num >= 1 && num <= 18) won += amt * 2;
        else if (k === 'HIGH' && num >= 19 && num <= 36) won += amt * 2;
        else if (k === 'DOZ1' && num >= 1 && num <= 12) won += amt * 3;
        else if (k === 'DOZ2' && num >= 13 && num <= 24) won += amt * 3;
        else if (k === 'DOZ3' && num >= 25 && num <= 36) won += amt * 3;
      }

      if (won > 0) playSoundFx('win');
      setRouletteResult({
        num,
        color,
        won,
        totalBet: totalRouletteStake,
        lightningHit,
      });
      recordOutcome(
        totalRouletteStake,
        won,
        activeGame?.title ?? 'Dar VIP Lightning Roulette'
      );
      setRouletteSpinning(false);
    }, 780);
  };

  // ==================== 6. LE GRANDE BLACKJACK ENGINE ====================
  const settleBlackjack = (
    pHand: PlayingCard[],
    dHand: PlayingCard[],
    remainingDeck: PlayingCard[],
    wager: number
  ) => {
    const pScore = scoreBlackjackHand(pHand);
    const workingDealer = [...dHand];
    const deckCopy = [...remainingDeck];

    if (pScore <= 21) {
      while (scoreBlackjackHand(workingDealer) < 17 && deckCopy.length > 0) {
        const nextCard = deckCopy.pop();
        if (nextCard) workingDealer.push(nextCard);
      }
    }

    const dScore = scoreBlackjackHand(workingDealer);
    setBjDealer(workingDealer);
    setBjDeck(deckCopy);
    setBjPhase('settled');

    let payout = 0;
    if (pScore > 21) {
      setBjMessage(`Bust (${pScore}) — Dealer wins`);
      playSoundFx('boom');
    } else if (pScore === 21 && pHand.length === 2 && !(dScore === 21 && workingDealer.length === 2)) {
      payout = Math.round(wager * 2.5);
      setBjMessage(`BLACKJACK! Won ${formatTZS(payout)}`);
      playSoundFx('win');
    } else if (dScore > 21 || pScore > dScore) {
      payout = wager * 2;
      setBjMessage(`You Win (${pScore} vs ${dScore}) · ${formatTZS(payout)}`);
      playSoundFx('win');
    } else if (pScore === dScore) {
      payout = wager;
      setBjMessage(`Push (${pScore}) — Stake returned`);
      playSoundFx('cashout');
    } else {
      setBjMessage(`Dealer Wins (${dScore} vs ${pScore})`);
    }
    recordOutcome(wager, payout, activeGame?.title ?? 'Le Grande Blackjack');
  };

  const dealBlackjack = () => {
    if (!ensureCanPlay(bjStake)) return;
    const deck = buildShuffledDeck();
    const p = [deck.pop()!, deck.pop()!];
    const d = [deck.pop()!, deck.pop()!];
    setBjActiveStake(bjStake);
    setBjDeck(deck);
    setBjPlayer(p);
    setBjDealer(d);
    playSoundFx('deal');

    if (scoreBlackjackHand(p) === 21) {
      settleBlackjack(p, d, deck, bjStake);
    } else {
      setBjPhase('player');
      setBjMessage('Hit, Stand, or Double Down');
    }
  };

  const hitBlackjack = () => {
    if (bjPhase !== 'player') return;
    const deckCopy = [...bjDeck];
    const card = deckCopy.pop();
    if (!card) return;
    const nextP = [...bjPlayer, card];
    setBjPlayer(nextP);
    setBjDeck(deckCopy);
    playSoundFx('deal');
    if (scoreBlackjackHand(nextP) >= 21) {
      settleBlackjack(nextP, bjDealer, deckCopy, bjActiveStake);
    }
  };

  const standBlackjack = () => {
    if (bjPhase !== 'player') return;
    settleBlackjack(bjPlayer, bjDealer, bjDeck, bjActiveStake);
  };

  const doubleBlackjack = () => {
    if (bjPhase !== 'player' || bjPlayer.length !== 2) return;
    if (!ensureCanPlay(bjActiveStake * 2)) return;
    const deckCopy = [...bjDeck];
    const card = deckCopy.pop();
    if (!card) return;
    const nextP = [...bjPlayer, card];
    const doubledStake = bjActiveStake * 2;
    setBjActiveStake(doubledStake);
    setBjPlayer(nextP);
    setBjDeck(deckCopy);
    playSoundFx('deal');
    settleBlackjack(nextP, bjDealer, deckCopy, doubledStake);
  };

  // ==================== 7. CASINO HOLD'EM POKER ENGINE ====================
  const dealHoldem = () => {
    if (!ensureCanPlay(pokerAnte * 3)) return; // Ensure player can cover Ante + Call if desired
    const deck = buildShuffledDeck();
    const p = [deck.pop()!, deck.pop()!];
    const d = [deck.pop()!, deck.pop()!];
    const flop = [deck.pop()!, deck.pop()!, deck.pop()!];
    setPokerDeck(deck);
    setPokerPlayer(p);
    setPokerDealer(d);
    setPokerBoard(flop);
    setPokerPhase('flop');
    setPokerMessage('Flop dealt — Call (2x Ante) or Fold');
    playSoundFx('deal');
  };

  const foldHoldem = () => {
    if (pokerPhase !== 'flop') return;
    setPokerPhase('showdown');
    setPokerMessage(`Folded — Ante ${formatTZS(pokerAnte)} forfeited`);
    recordOutcome(pokerAnte, 0, activeGame?.title ?? "Casino Hold'em Poker");
  };

  const callHoldem = () => {
    if (pokerPhase !== 'flop') return;
    const totalStake = pokerAnte * 3; // Ante (1x) + Call (2x)
    if (!ensureCanPlay(totalStake)) return;

    const deckCopy = [...pokerDeck];
    const turnRiver = [deckCopy.pop()!, deckCopy.pop()!];
    const fullBoard = [...pokerBoard, ...turnRiver];
    setPokerBoard(fullBoard);
    setPokerDeck(deckCopy);
    setPokerPhase('showdown');

    const pBest = evaluateHoldemStrength([...pokerPlayer, ...fullBoard]);
    const dBest = evaluateHoldemStrength([...pokerDealer, ...fullBoard]);

    const playerWins =
      pBest.tier > dBest.tier ||
      (pBest.tier === dBest.tier && pBest.tiebreaker > dBest.tiebreaker);
    const isTie = pBest.tier === dBest.tier && pBest.tiebreaker === dBest.tiebreaker;

    let payout = 0;
    if (playerWins) {
      const anteBonus = pBest.tier >= 4 ? pokerAnte * 2 : pokerAnte;
      payout = totalStake + pokerAnte * 2 + anteBonus;
      setPokerMessage(
        `You Win with ${pBest.label} vs Dealer ${dBest.label} · Won ${formatTZS(payout)}`
      );
      playSoundFx('win');
    } else if (isTie) {
      payout = totalStake;
      setPokerMessage(`Split Pot (${pBest.label}) · Stakes returned`);
      playSoundFx('cashout');
    } else {
      setPokerMessage(`Dealer wins with ${dBest.label} vs your ${pBest.label}`);
      playSoundFx('boom');
    }

    recordOutcome(totalStake, payout, activeGame?.title ?? "Casino Hold'em Poker");
  };

  const categoryButtons: {
    id: SlotLobbyFilter;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'all',
      label: language === 'sw' ? 'Michezo Yote (10)' : 'All Games (10)',
      icon: LayoutGrid,
    },
    {
      id: 'slots',
      label: language === 'sw' ? 'Slots (4)' : 'Slots (4)',
      icon: Sparkles,
    },
    {
      id: 'live',
      label: language === 'sw' ? 'Kasino Mubashara (3)' : 'Live Casino (3)',
      icon: Tv,
    },
    {
      id: 'crash',
      label: language === 'sw' ? 'Michezo ya Ujuzi (3)' : 'Skill Games (3)',
      icon: Rocket,
    },
    {
      id: 'table',
      label: language === 'sw' ? 'Meza & Poker' : 'Table & Poker',
      icon: Dice5,
    },
    {
      id: 'buy-bonus',
      label: language === 'sw' ? 'Nunua Bonasi' : 'Buy Bonus',
      icon: Gift,
    },
    {
      id: 'jackpots',
      label: 'Jackpots',
      icon: Trophy,
    },
    {
      id: 'drops-wins',
      label: 'Drops & Wins',
      icon: Coins,
    },
  ];

  // Live Aviator curve SVG coords
  const aviatorProgress = Math.min(1, Math.log(Math.max(1, multiplier)) / Math.log(8));
  const jetX = 20 + aviatorProgress * 320;
  const jetY = 148 - Math.pow(aviatorProgress, 0.85) * 116;

  return (
    <div className="space-y-3">
      {/* Row 1: Search + Providers Strip + Sound Toggle */}
      <div className="bg-[#0A224E] border border-[#143774] rounded-md px-2 py-1.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          aria-label="Search games"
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

        <button
          type="button"
          onClick={toggleSoundMute}
          title={muted ? 'Unmute game audio' : 'Mute game audio'}
          className={`h-8 px-2.5 rounded border inline-flex items-center gap-1.5 text-xs font-bold shrink-0 ${
            muted
              ? 'bg-[#071A3C] border-[#1B4284] text-[#93B4E8]'
              : 'bg-[#0E2B5C] border-[#F7C600]/60 text-[#F7C600]'
          }`}
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">{muted ? 'Muted' : 'FX On'}</span>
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

      {/* ==================== INTERACTIVE STUDIO WORKSPACE ==================== */}
      {activeGame && (
        <section className="bg-[#0A224E] border border-[#F7C600]/70 rounded-xl p-4 sm:p-5 space-y-4 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#143774] pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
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
                  {playMode === 'demo' ? 'DEMO CREDITS' : 'REAL TZS'}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#071A3C] border border-[#1B4284] text-[10px] font-mono text-[#93B4E8]">
                  RTP {activeGame.rtp}
                </span>
              </div>
              <p className="text-xs text-[#93B4E8] mt-0.5">
                {activeGame.provider} ·{' '}
                {playMode === 'demo'
                  ? `Demo Balance: ${formatTZS(demoBalance)}`
                  : user
                  ? `Wallet Balance: ${formatTZS(user.balance)}`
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
                  Switch to Real TZS
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => launchGame(activeGame, 'demo')}
                  className="px-3 py-1.5 rounded bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-xs font-extrabold whitespace-nowrap"
                >
                  Practice in Demo
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (rafRef.current) cancelAnimationFrame(rafRef.current);
                  setActiveGame(null);
                }}
                aria-label="Close game"
                className="p-2 rounded bg-[#071A3C] border border-[#1B4284] text-[#93B4E8] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 1. CONTINUOUS MULTI-ROUND AVIATOR STUDIO */}
          {activeGame.interactiveType === 'aviator' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-4 items-stretch">
              <div className="relative rounded-xl bg-gradient-to-b from-[#08132B] via-[#061838] to-[#040D1F] border border-[#143774] p-5 min-h-[280px] flex flex-col justify-between overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {crashHistory.map((h, i) => (
                      <span
                        key={i}
                        className={`px-2 py-0.5 rounded font-mono tabular-nums text-xs font-bold ${
                          h >= 2
                            ? 'bg-[#15803D]/25 text-[#4ADE80] border border-[#22C55E]/30'
                            : 'bg-[#7F1D1D]/30 text-[#FCA5A5] border border-[#EF4444]/30'
                        }`}
                      >
                        {h.toFixed(2)}x
                      </span>
                    ))}
                  </div>
                  <span className="text-[11px] font-mono font-bold text-[#93B4E8] tabular-nums">
                    Round #{aviatorRoundNum}
                  </span>
                </div>

                {/* Live Flight SVG Radar */}
                <svg
                  viewBox="0 0 360 165"
                  className="w-full h-44 my-1"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="aviatorArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {/* Grid Lines */}
                  <line x1="20" y1="40" x2="350" y2="40" stroke="#1E3A8A" strokeDasharray="4 4" strokeWidth="1" />
                  <line x1="20" y1="95" x2="350" y2="95" stroke="#1E3A8A" strokeDasharray="4 4" strokeWidth="1" />
                  <line x1="20" y1="148" x2="350" y2="148" stroke="#1E3A8A" strokeWidth="1.5" />

                  {crashPhase === 'betting' ? (
                    /* Plane idling on runway during betting countdown */
                    <g transform="translate(18 130)">
                      <ellipse cx="16" cy="12" rx="14" ry="5.5" fill="#F43F5E" />
                      <polygon points="0,8 8,12 0,16" fill="#BE123C" />
                      <circle cx="29" cy="12" r="3" fill="#FDE047" />
                    </g>
                  ) : (
                    <>
                      <path
                        d={`M 20 148 Q ${(20 + jetX) / 2} 144 ${jetX} ${jetY} L ${jetX} 148 Z`}
                        fill="url(#aviatorArea)"
                      />
                      <path
                        d={`M 20 148 Q ${(20 + jetX) / 2} 144 ${jetX} ${jetY}`}
                        fill="none"
                        stroke={crashPhase === 'crashed' ? '#EF4444' : '#F43F5E'}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                      {crashPhase === 'flying' && (
                        <g transform={`translate(${jetX - 14} ${jetY - 14}) rotate(-16)`}>
                          <ellipse cx="16" cy="12" rx="14" ry="5.5" fill="#F43F5E" />
                          <polygon points="0,8 8,12 0,16" fill="#BE123C" />
                          <circle cx="29" cy="12" r="3" fill="#FDE047" />
                        </g>
                      )}
                    </>
                  )}
                </svg>

                <div className="text-center relative z-10 space-y-1.5">
                  {crashPhase === 'betting' ? (
                    <>
                      <p className="font-mono tabular-nums text-2xl sm:text-3xl font-black text-[#F7C600]">
                        TAKEOFF IN {bettingCountdown.toFixed(1)}s
                      </p>
                      <div className="max-w-xs mx-auto h-1.5 rounded-full bg-[#0E2B5C] overflow-hidden">
                        <div
                          className="h-full bg-[#F7C600] transition-all duration-100"
                          style={{ width: `${Math.min(100, (bettingCountdown / 5) * 100)}%` }}
                        />
                      </div>
                      <p className="text-xs font-semibold text-[#93B4E8]">
                        {queuedAviatorBet
                          ? `Bet locked (${formatTZS(queuedAviatorBet.stake)}) — launching shortly!`
                          : language === 'sw'
                          ? 'Weka dau lako kabla ndege haijaruka!'
                          : 'Place your bet before takeoff!'}
                      </p>
                    </>
                  ) : (
                    <>
                      <p
                        className={`font-mono tabular-nums text-4xl sm:text-5xl font-black ${
                          crashPhase === 'crashed'
                            ? 'text-[#EF4444]'
                            : activeAviatorBet?.cashedAt !== undefined
                            ? 'text-[#22C55E]'
                            : 'text-[#F7C600]'
                        }`}
                      >
                        {multiplier.toFixed(2)}x
                      </p>
                      <p className="text-xs font-semibold text-[#93B4E8]">
                        {lastCrashMsg ||
                          (activeAviatorBet && activeAviatorBet.cashedAt === undefined
                            ? 'Flight ascending — tap Cashout before plane flies away!'
                            : 'Live flight in progress — queue a bet for the next round!')}
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="bg-[#061838] border border-[#143774] rounded-xl p-4 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#93B4E8]">
                      Bet Stake (TZS)
                    </label>
                    <input
                      type="number"
                      min={200}
                      step={200}
                      disabled={Boolean(queuedAviatorBet) || Boolean(activeAviatorBet && activeAviatorBet.cashedAt === undefined && crashPhase === 'flying')}
                      value={crashStake}
                      onChange={(e) =>
                        setCrashStake(Math.max(200, Number(e.target.value)))
                      }
                      className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono tabular-nums text-sm font-bold text-white disabled:opacity-60"
                    />
                    <div className="grid grid-cols-4 gap-1.5">
                      {[200, 1000, 5000, 10000].map((v) => (
                        <button
                          key={v}
                          type="button"
                          disabled={Boolean(queuedAviatorBet) || Boolean(activeAviatorBet && activeAviatorBet.cashedAt === undefined && crashPhase === 'flying')}
                          onClick={() => setCrashStake(v)}
                          className="py-1.5 rounded border border-[#1B4284] bg-[#0A224E] text-[11px] font-mono text-[#CBD5E1] hover:text-white disabled:opacity-50"
                        >
                          {v >= 1000 ? `${v / 1000}k` : v}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#0A224E] border border-[#1B4284] space-y-2">
                    <label className="flex items-center justify-between text-xs font-bold text-white cursor-pointer">
                      <span>Auto Cashout</span>
                      <input
                        type="checkbox"
                        checked={crashAutoCashoutOn}
                        disabled={Boolean(queuedAviatorBet) || Boolean(activeAviatorBet && activeAviatorBet.cashedAt === undefined && crashPhase === 'flying')}
                        onChange={(e) => setCrashAutoCashoutOn(e.target.checked)}
                        className="w-4 h-4 accent-[#F7C600]"
                      />
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={1.1}
                      disabled={!crashAutoCashoutOn || Boolean(queuedAviatorBet) || Boolean(activeAviatorBet && activeAviatorBet.cashedAt === undefined && crashPhase === 'flying')}
                      value={crashAutoTarget}
                      onChange={(e) =>
                        setCrashAutoTarget(Math.max(1.1, Number(e.target.value)))
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-[#071A3C] border border-[#1B4284] font-mono text-xs font-bold text-[#F7C600] disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* Action Button: Cashout (when flying with active bet) | Cancel Queued Bet | Place Bet / Bet Next Round */}
                {crashPhase === 'flying' &&
                activeAviatorBet &&
                activeAviatorBet.cashedAt === undefined ? (
                  <button
                    type="button"
                    onClick={cashoutCrashRound}
                    className="w-full py-3.5 rounded-lg bg-[#1EA84C] hover:bg-[#16A34A] text-white text-sm font-extrabold tabular-nums shadow-lg transition-colors"
                  >
                    CASHOUT {formatTZS(Math.round(activeAviatorBet.stake * multiplier))} ({multiplier.toFixed(2)}x)
                  </button>
                ) : queuedAviatorBet ? (
                  <button
                    type="button"
                    onClick={cancelQueuedAviatorBet}
                    className="w-full py-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-extrabold shadow-lg transition-colors"
                  >
                    {crashPhase === 'betting'
                      ? `BET LOCKED (${formatTZS(queuedAviatorBet.stake)}) · CANCEL`
                      : `QUEUED NEXT ROUND (${formatTZS(queuedAviatorBet.stake)}) · CANCEL`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={queueAviatorBet}
                    className="w-full py-3.5 rounded-lg bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-sm font-extrabold shadow-lg transition-colors"
                  >
                    {crashPhase === 'betting'
                      ? `PLACE BET (${formatTZS(crashStake)})`
                      : `BET NEXT ROUND (${formatTZS(crashStake)})`}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 2. SERENGETI MINES 5x5 STUDIO */}
          {activeGame.interactiveType === 'mines' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-center">
              <div className="bg-[#061838] border border-[#143774] rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#93B4E8]">
                    {minesStatusMsg || 'Pick mines count and click Start Round'}
                  </span>
                  <span className="font-mono font-extrabold text-[#F7C600]">
                    Next:{' '}
                    {calcMinesMultiplier(minesRevealedCount + 1, minesCount)}x
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2 max-w-[360px] mx-auto">
                  {minesGrid.map((cell, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={!minesActive || cell !== 'hidden'}
                      onClick={() => clickMineTile(idx)}
                      className={`aspect-square rounded-lg border flex items-center justify-center transition-all ${
                        cell === 'gem'
                          ? 'bg-[#064E3B] border-[#34D399] shadow-[0_0_12px_rgba(52,211,153,0.35)] scale-[0.98]'
                          : cell === 'bomb'
                          ? 'bg-[#7F1D1D] border-[#EF4444]'
                          : minesActive
                          ? 'bg-[#0E2B5C] border-[#1B4284] hover:border-[#F7C600] hover:bg-[#143975] cursor-pointer'
                          : 'bg-[#0A224E] border-[#143774] opacity-80'
                      }`}
                    >
                      {cell === 'gem' ? (
                        <Diamond className="w-6 h-6 text-[#34D399]" />
                      ) : cell === 'bomb' ? (
                        <Bomb className="w-6 h-6 text-[#FCA5A5]" />
                      ) : (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#1B4284]" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#061838] border border-[#143774] rounded-xl p-4 space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#93B4E8]">
                    Stake (TZS)
                  </label>
                  <input
                    type="number"
                    min={200}
                    step={200}
                    disabled={minesActive}
                    value={minesStake}
                    onChange={(e) =>
                      setMinesStake(Math.max(200, Number(e.target.value)))
                    }
                    className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#93B4E8]">
                    Hidden Mines
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 3, 5, 10].map((c) => (
                      <button
                        key={c}
                        type="button"
                        disabled={minesActive}
                        onClick={() => setMinesCount(c)}
                        className={`py-2 rounded border text-xs font-mono font-bold ${
                          minesCount === c
                            ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                            : 'bg-[#0A224E] border-[#1B4284] text-white'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {minesActive ? (
                  <button
                    type="button"
                    disabled={minesRevealedCount === 0}
                    onClick={cashoutMines}
                    className="w-full py-3 rounded-lg bg-[#1EA84C] hover:bg-[#16A34A] disabled:opacity-50 text-white text-sm font-extrabold tabular-nums"
                  >
                    CASHOUT{' '}
                    {minesRevealedCount > 0
                      ? formatTZS(
                          minesStake *
                            calcMinesMultiplier(minesRevealedCount, minesCount)
                        )
                      : '(Pick Tile)'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startMinesRound}
                    className="w-full py-3 rounded-lg bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-sm font-extrabold"
                  >
                    {minesFinished ? 'PLAY AGAIN' : 'START ROUND'} (
                    {formatTZS(minesStake)})
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 3. KILIJET DICE HI-LO STUDIO */}
          {activeGame.interactiveType === 'dice' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-center">
              <div className="bg-[#061838] border border-[#143774] rounded-xl p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDiceMode('over')}
                      className={`px-3.5 py-1.5 rounded text-xs font-extrabold border ${
                        diceMode === 'over'
                          ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                          : 'bg-[#0A224E] border-[#1B4284] text-white'
                      }`}
                    >
                      Roll Over {diceTarget}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiceMode('under')}
                      className={`px-3.5 py-1.5 rounded text-xs font-extrabold border ${
                        diceMode === 'under'
                          ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                          : 'bg-[#0A224E] border-[#1B4284] text-white'
                      }`}
                    >
                      Roll Under {diceTarget}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {diceHistory.map((h, i) => (
                      <span
                        key={i}
                        className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                          h.won
                            ? 'bg-[#15803D]/30 text-[#4ADE80]'
                            : 'bg-[#7F1D1D]/30 text-[#FCA5A5]'
                        }`}
                      >
                        {h.roll.toFixed(1)}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Probability Bar */}
                <div className="space-y-2 pt-2">
                  <div className="relative h-6 rounded-full bg-[#0A224E] border border-[#1B4284] overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 bg-[#1EA84C]/65 transition-all"
                      style={
                        diceMode === 'under'
                          ? { left: '0%', width: `${diceTarget}%` }
                          : { left: `${diceTarget}%`, right: '0%' }
                      }
                    />
                    {diceLastRoll && (
                      <div
                        className={`absolute top-0 bottom-0 w-1.5 transition-all ${
                          diceLastRoll.won ? 'bg-[#F7C600]' : 'bg-[#EF4444]'
                        }`}
                        style={{ left: `${Math.min(99, diceLastRoll.roll)}%` }}
                      />
                    )}
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={diceTarget}
                    onChange={(e) => setDiceTarget(Number(e.target.value))}
                    className="w-full accent-[#F7C600]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-lg bg-[#0A224E] border border-[#1B4284]">
                    <p className="text-[11px] text-[#93B4E8]">Target</p>
                    <p className="font-mono text-lg font-extrabold text-white">
                      {diceMode === 'over' ? `> ${diceTarget}` : `< ${diceTarget}`}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#0A224E] border border-[#1B4284]">
                    <p className="text-[11px] text-[#93B4E8]">Win Chance</p>
                    <p className="font-mono text-lg font-extrabold text-[#38BDF8]">
                      {diceWinChance}%
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#0A224E] border border-[#1B4284]">
                    <p className="text-[11px] text-[#93B4E8]">Multiplier</p>
                    <p className="font-mono text-lg font-extrabold text-[#F7C600]">
                      {diceMultiplier.toFixed(2)}x
                    </p>
                  </div>
                </div>

                {diceLastRoll && (
                  <p
                    className={`text-center text-sm font-extrabold font-mono ${
                      diceLastRoll.won ? 'text-[#4ADE80]' : 'text-[#F87171]'
                    }`}
                  >
                    Rolled {diceLastRoll.roll.toFixed(2)} —{' '}
                    {diceLastRoll.won
                      ? `WON ${formatTZS(diceLastRoll.payout)}!`
                      : 'Missed — roll again'}
                  </p>
                )}
              </div>

              <div className="bg-[#061838] border border-[#143774] rounded-xl p-4 space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#93B4E8]">
                    Stake (TZS)
                  </label>
                  <input
                    type="number"
                    min={200}
                    step={200}
                    value={diceStake}
                    onChange={(e) =>
                      setDiceStake(Math.max(200, Number(e.target.value)))
                    }
                    className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    {[200, 1000, 5000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setDiceStake(v)}
                        className="py-1.5 rounded border border-[#1B4284] bg-[#0A224E] text-xs font-mono text-[#CBD5E1]"
                      >
                        {v.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="text-xs flex justify-between text-[#93B4E8]">
                  <span>Potential Payout</span>
                  <span className="font-mono font-bold text-[#F7C600]">
                    {formatTZS(diceStake * diceMultiplier)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={rollDice}
                  className="w-full py-3 rounded-lg bg-[#1EA84C] hover:bg-[#16A34A] text-white text-sm font-extrabold"
                >
                  ROLL DICE ({formatTZS(diceStake)})
                </button>
              </div>
            </div>
          )}

          {/* 4. 3x3 CASINO SLOTS CABINET */}
          {activeGame.interactiveType === 'slots' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-center">
              <div className="bg-[#061838] border-2 border-[#F7C600]/40 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#F7C600]">
                    3x3 PAYLINE CABINET {slotFreeSpins > 0 ? `· ${slotFreeSpins} BONUS SPINS LEFT (2x)` : ''}
                  </span>
                  <span className="font-mono text-[#93B4E8]">
                    777 = 15x · 👑 = 10x · 💎 = 8x
                  </span>
                </div>

                <div className="space-y-2 max-w-md mx-auto">
                  {slotGrid.map((row, rowIdx) => {
                    const rowWon = slotWinningRows.includes(rowIdx);
                    return (
                      <div
                        key={rowIdx}
                        className={`grid grid-cols-3 gap-2.5 p-1.5 rounded-lg transition-all ${
                          rowWon
                            ? 'bg-[#F7C600]/20 ring-2 ring-[#F7C600]'
                            : 'bg-[#04112B]'
                        }`}
                      >
                        {row.map((sym, colIdx) => (
                          <div
                            key={colIdx}
                            className={`h-20 rounded-lg bg-gradient-to-b from-[#0E2B5C] to-[#071A3C] border border-[#1B4284] flex flex-col items-center justify-center ${
                              slotSpinning ? 'animate-pulse' : ''
                            }`}
                          >
                            <span
                              className={`text-2xl sm:text-3xl font-black ${sym.bgClass}`}
                            >
                              {slotSpinning ? '✦' : sym.glyph}
                            </span>
                            <span className="text-[10px] font-bold text-[#93B4E8]">
                              {slotSpinning ? 'SPIN' : sym.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>

                <p className="text-center text-sm font-bold text-[#CBD5E1] min-h-[20px]">
                  {slotMessage || 'Match 3 symbols across a row or diagonal to win up to 15x!'}
                </p>
              </div>

              <div className="bg-[#061838] border border-[#143774] rounded-xl p-4 space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#93B4E8]">
                    Spin Stake (TZS)
                  </label>
                  <input
                    type="number"
                    min={500}
                    step={500}
                    disabled={slotSpinning || slotFreeSpins > 0}
                    value={slotStake}
                    onChange={(e) =>
                      setSlotStake(Math.max(500, Number(e.target.value)))
                    }
                    className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    {[500, 1000, 5000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        disabled={slotSpinning || slotFreeSpins > 0}
                        onClick={() => setSlotStake(v)}
                        className="py-1.5 rounded border border-[#1B4284] bg-[#0A224E] text-xs font-mono text-[#CBD5E1]"
                      >
                        {v.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                {slotFreeSpins > 0 ? (
                  <button
                    type="button"
                    disabled={slotSpinning}
                    onClick={() => runSlotSpin(true)}
                    className="w-full py-3 rounded-lg bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-sm font-extrabold inline-flex items-center justify-center gap-2"
                  >
                    <Zap className="w-4 h-4" />
                    <span>PLAY BONUS SPIN ({slotFreeSpins} left)</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={slotSpinning}
                      onClick={() => runSlotSpin(false)}
                      className="w-full py-3 rounded-lg bg-[#1EA84C] hover:bg-[#16A34A] disabled:opacity-50 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>SPIN REELS ({formatTZS(slotStake)})</span>
                    </button>
                    <button
                      type="button"
                      disabled={slotSpinning}
                      onClick={buySlotBonus}
                      className="w-full py-2.5 rounded-lg bg-[#0E2B5C] border border-[#F7C600]/60 hover:border-[#F7C600] text-[#F7C600] text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>BUY 3x BONUS SPINS ({formatTZS(slotStake * 10)})</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* 5. DAR VIP LIGHTNING ROULETTE STUDIO */}
          {activeGame.interactiveType === 'roulette' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-start">
              <div className="bg-[#061838] border border-[#143774] rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  {/* Rotating Wheel */}
                  <div className="flex items-center gap-4">
                    <div
                      className="w-24 h-24 rounded-full border-4 border-[#F7C600] bg-gradient-to-tr from-[#7F1D1D] via-[#111827] to-[#064E3B] flex items-center justify-center shadow-xl transition-transform duration-700 ease-out"
                      style={{ transform: `rotate(${rouletteWheelAngle}deg)` }}
                    >
                      <div className="w-12 h-12 rounded-full bg-[#071A3C] border-2 border-[#F7C600]/80 flex items-center justify-center font-mono text-xl font-black text-white">
                        {rouletteSpinning
                          ? '...'
                          : rouletteResult
                          ? rouletteResult.num
                          : '00'}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-[#F7C600] inline-flex items-center gap-1">
                          <Zap className="w-3 h-3" /> Lightning Boosts:
                        </span>
                        {Object.entries(lightningNumbers).map(([num, mult]) => (
                          <span
                            key={num}
                            className="px-1.5 py-0.5 rounded bg-[#F7C600]/15 border border-[#F7C600]/50 font-mono text-[10px] font-extrabold text-[#F7C600]"
                          >
                            #{num} · {mult}x
                          </span>
                        ))}
                      </div>
                      <p className="text-xs text-[#CBD5E1]">
                        {rouletteResult
                          ? rouletteResult.won > 0
                            ? `Ball landed on ${rouletteResult.num} (${rouletteResult.color})${
                                rouletteResult.lightningHit
                                  ? ` ⚡ ${rouletteResult.lightningHit}x LIGHTNING!`
                                  : ''
                              } — WON ${formatTZS(rouletteResult.won)}!`
                            : `Ball landed on ${rouletteResult.num} (${rouletteResult.color}) — Place chips and spin again.`
                          : 'Tap numbers or Red/Black/Dozens to place chips'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Clickable Casino Felt Board */}
                <div className="space-y-2">
                  <div className="grid grid-cols-6 sm:grid-cols-13 gap-1">
                    <button
                      type="button"
                      onClick={() => toggleRouletteBet('N_0')}
                      className="col-span-6 sm:col-span-1 py-2 rounded bg-[#15803D] hover:bg-[#16A34A] border border-[#22C55E]/50 text-xs font-mono font-bold text-white relative"
                    >
                      0
                      {rouletteBets.N_0 && (
                        <span className="block text-[9px] text-[#FDE047]">
                          {rouletteBets.N_0}
                        </span>
                      )}
                    </button>
                    <div className="col-span-6 sm:col-span-12 grid grid-cols-6 sm:grid-cols-12 gap-1">
                      {Array.from({ length: 36 }, (_, i) => i + 1).map((n) => {
                        const isRed = RED_NUMBERS.has(n);
                        const chipAmt = rouletteBets[`N_${n}`];
                        const isLightning = Boolean(lightningNumbers[n]);
                        return (
                          <button
                            key={n}
                            type="button"
                            onClick={() => toggleRouletteBet(`N_${n}`)}
                            className={`h-9 rounded text-[11px] font-mono font-bold border transition-colors ${
                              chipAmt
                                ? 'ring-2 ring-[#F7C600] border-[#F7C600]'
                                : isLightning
                                ? 'border-[#F7C600]/60'
                                : 'border-white/10'
                            } ${
                              isRed
                                ? 'bg-[#991B1B] hover:bg-[#B91C1C] text-white'
                                : 'bg-[#0F172A] hover:bg-[#1E293B] text-white'
                            }`}
                          >
                            {n}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dozens + Even-Money Outside Bets */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'DOZ1', label: '1st 12 (3x)' },
                        { id: 'DOZ2', label: '2nd 12 (3x)' },
                        { id: 'DOZ3', label: '3rd 12 (3x)' },
                      ] as const
                    ).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => toggleRouletteBet(b.id)}
                        className={`py-2 rounded border text-xs font-bold ${
                          rouletteBets[b.id]
                            ? 'bg-[#143975] border-[#F7C600] text-[#F7C600]'
                            : 'bg-[#0A224E] border-[#1B4284] text-white'
                        }`}
                      >
                        {b.label}{' '}
                        {rouletteBets[b.id] ? `· ${rouletteBets[b.id]}` : ''}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {(
                      [
                        { id: 'LOW', label: '1-18' },
                        { id: 'EVEN', label: 'EVEN' },
                        { id: 'RED', label: 'RED' },
                        { id: 'BLACK', label: 'BLACK' },
                        { id: 'ODD', label: 'ODD' },
                        { id: 'HIGH', label: '19-36' },
                      ] as const
                    ).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => toggleRouletteBet(b.id)}
                        className={`py-2 rounded border text-xs font-extrabold ${
                          rouletteBets[b.id]
                            ? 'ring-2 ring-[#F7C600] border-[#F7C600]'
                            : 'border-[#1B4284]'
                        } ${
                          b.id === 'RED'
                            ? 'bg-[#991B1B] text-white'
                            : b.id === 'BLACK'
                            ? 'bg-[#111827] text-white'
                            : 'bg-[#0A224E] text-white'
                        }`}
                      >
                        {b.label}
                        {rouletteBets[b.id] ? ` (${rouletteBets[b.id]})` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-[#061838] border border-[#143774] rounded-xl p-4 space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#93B4E8]">
                    Chip Value (TZS)
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[500, 1000, 5000, 10000].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setRouletteChip(c)}
                        className={`py-2 rounded border text-[11px] font-mono font-bold ${
                          rouletteChip === c
                            ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                            : 'bg-[#0A224E] border-[#1B4284] text-white'
                        }`}
                      >
                        {c >= 1000 ? `${c / 1000}k` : c}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between text-xs text-[#93B4E8]">
                  <span>Total Bet on Table</span>
                  <span className="font-mono font-bold text-[#F7C600]">
                    {formatTZS(totalRouletteStake)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={rouletteSpinning}
                  onClick={spinRouletteWheel}
                  className="w-full py-3 rounded-lg bg-[#1EA84C] hover:bg-[#16A34A] disabled:opacity-50 text-white text-sm font-extrabold"
                >
                  {rouletteSpinning
                    ? 'SPINNING...'
                    : totalRouletteStake > 0
                    ? `SPIN WHEEL (${formatTZS(totalRouletteStake)})`
                    : `BET RED & SPIN (${formatTZS(rouletteChip)})`}
                </button>

                <button
                  type="button"
                  disabled={rouletteSpinning}
                  onClick={() => setRouletteBets({})}
                  className="w-full py-2 rounded-lg bg-[#0A224E] border border-[#1B4284] text-xs font-bold text-[#CBD5E1] hover:text-white"
                >
                  Clear Table Chips
                </button>
              </div>
            </div>
          )}

          {/* 6. LE GRANDE BLACKJACK STUDIO */}
          {activeGame.interactiveType === 'blackjack' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-center">
              <div className="bg-gradient-to-b from-[#064E3B] to-[#042F2E] border-2 border-[#F7C600]/40 rounded-xl p-5 space-y-5">
                {/* Dealer */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#A7F3D0]">
                    <span>DEALER HAND</span>
                    <span className="font-mono">
                      {bjPhase === 'player' && bjDealer[0]
                        ? `${bjDealer[0].value}+`
                        : bjDealer.length > 0
                        ? `Score: ${scoreBlackjackHand(bjDealer)}`
                        : '—'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 min-h-[96px]">
                    {bjDealer.map((c, i) => (
                      <CardFace
                        key={i}
                        card={c}
                        hidden={bjPhase === 'player' && i === 1}
                      />
                    ))}
                  </div>
                </div>

                <div className="text-center py-1 px-3 rounded bg-[#061838]/75 border border-[#F7C600]/40 text-xs font-extrabold text-[#F7C600]">
                  {bjMessage || 'Set your stake and press DEAL HAND (Blackjack pays 3:2)'}
                </div>

                {/* Player */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span>YOUR HAND</span>
                    <span className="font-mono text-[#F7C600]">
                      {bjPlayer.length > 0
                        ? `Score: ${scoreBlackjackHand(bjPlayer)}`
                        : '—'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 min-h-[96px]">
                    {bjPlayer.map((c, i) => (
                      <CardFace key={i} card={c} />
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-[#061838] border border-[#143774] rounded-xl p-4 space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#93B4E8]">
                    Hand Stake (TZS)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    disabled={bjPhase === 'player'}
                    value={bjStake}
                    onChange={(e) =>
                      setBjStake(Math.max(1000, Number(e.target.value)))
                    }
                    className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                  />
                </div>

                {bjPhase === 'player' ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={hitBlackjack}
                      className="w-full py-3 rounded-lg bg-[#1EA84C] hover:bg-[#16A34A] text-white text-sm font-extrabold"
                    >
                      HIT (Draw Card)
                    </button>
                    <button
                      type="button"
                      onClick={standBlackjack}
                      className="w-full py-3 rounded-lg bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-sm font-extrabold"
                    >
                      STAND ({scoreBlackjackHand(bjPlayer)})
                    </button>
                    {bjPlayer.length === 2 &&
                      availableBalance >= bjActiveStake * 2 && (
                        <button
                          type="button"
                          onClick={doubleBlackjack}
                          className="w-full py-2.5 rounded-lg bg-[#0E2B5C] border border-[#F7C600]/60 text-[#F7C600] text-xs font-extrabold"
                        >
                          DOUBLE DOWN ({formatTZS(bjActiveStake * 2)})
                        </button>
                      )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={dealBlackjack}
                    className="w-full py-3.5 rounded-lg bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-sm font-extrabold"
                  >
                    DEAL HAND ({formatTZS(bjStake)})
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 7. CASINO HOLD'EM POKER STUDIO */}
          {activeGame.interactiveType === 'poker' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-5 items-center">
              <div className="bg-gradient-to-b from-[#0C2D6B] to-[#061838] border-2 border-[#F7C600]/40 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between text-xs font-bold text-[#93B4E8]">
                  <span>DEALER CARDS</span>
                  <span className="font-mono text-[#F7C600]">
                    {pokerPhase === 'showdown' ? 'Showdown' : 'Hidden'}
                  </span>
                </div>
                <div className="flex items-center gap-2 min-h-[84px]">
                  {pokerDealer.map((c, i) => (
                    <CardFace
                      key={i}
                      card={c}
                      hidden={pokerPhase !== 'showdown'}
                    />
                  ))}
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[#CBD5E1]">
                    COMMUNITY BOARD
                  </span>
                  <div className="flex flex-wrap items-center gap-2 min-h-[84px] p-2 rounded-lg bg-[#04112B]/60 border border-[#1B4284]">
                    {pokerBoard.map((c, i) => (
                      <CardFace key={i} card={c} />
                    ))}
                  </div>
                </div>

                <div className="text-center py-1.5 px-3 rounded bg-[#04112B] border border-[#F7C600]/40 text-xs font-extrabold text-[#F7C600]">
                  {pokerMessage || 'Place Ante to receive 2 hole cards + Flop'}
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-white">
                    YOUR HOLE CARDS
                  </span>
                  <div className="flex items-center gap-2 min-h-[84px]">
                    {pokerPlayer.map((c, i) => (
                      <CardFace key={i} card={c} />
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-[#061838] border border-[#143774] rounded-xl p-4 space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#93B4E8]">
                    Ante Bet (TZS)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    disabled={pokerPhase === 'flop'}
                    value={pokerAnte}
                    onChange={(e) =>
                      setPokerAnte(Math.max(1000, Number(e.target.value)))
                    }
                    className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono text-sm font-bold text-white"
                  />
                </div>

                {pokerPhase === 'flop' ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={callHoldem}
                      className="w-full py-3 rounded-lg bg-[#1EA84C] hover:bg-[#16A34A] text-white text-sm font-extrabold"
                    >
                      CALL 2x ({formatTZS(pokerAnte * 2)})
                    </button>
                    <button
                      type="button"
                      onClick={foldHoldem}
                      className="w-full py-2.5 rounded-lg bg-[#4B0B24] hover:bg-[#6B1235] text-white text-xs font-bold"
                    >
                      FOLD (Lose Ante)
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={dealHoldem}
                    className="w-full py-3.5 rounded-lg bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-sm font-extrabold"
                  >
                    DEAL ANTE ({formatTZS(pokerAnte)})
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ==================== 10-GAME CURATED LOBBY GRID ==================== */}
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
            {language === 'sw' ? 'Onyesha Michezo Yote' : 'Show All 10 Games'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {filteredGames.map((game) => {
            const isTapped = tappedCardId === game.id;
            const lockedSoon = isGameComingSoon(game);
            return (
              <div
                key={game.id}
                onClick={() =>
                  setTappedCardId((prev) => (prev === game.id ? null : game.id))
                }
                className="group relative aspect-[3/4] rounded-lg overflow-hidden bg-[#0A224E] border border-[#143774] hover:border-[#F7C600] focus-within:border-[#F7C600] transition-all cursor-pointer"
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
                      className={`w-full h-full object-cover ${
                        lockedSoon ? 'opacity-45 grayscale-[30%]' : ''
                      }`}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent"
                    />
                    <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none">
                      <span className="px-1.5 py-0.5 rounded bg-black/60 text-[9px] font-bold text-white">
                        {game.provider.split(' ')[0]}
                      </span>
                      {(lockedSoon || game.badgeText) && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                            lockedSoon
                              ? 'bg-[#D97706] text-white'
                              : 'bg-[#F7C600] text-[#061838]'
                          }`}
                        >
                          {lockedSoon ? 'COMING SOON' : game.badgeText}
                        </span>
                      )}
                    </div>
                    <div className="absolute bottom-2.5 inset-x-2 text-center pointer-events-none">
                      <p className="font-display text-sm font-black uppercase text-[#FEF08A] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] line-clamp-2">
                        {game.title}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className={lockedSoon ? 'opacity-45 grayscale-[30%] h-full' : 'h-full'}>
                    <SlotPosterArt game={game} />
                  </div>
                )}

                {lockedSoon ? (
                  <div className="absolute inset-0 bg-[#040E24]/70 flex flex-col items-center justify-center p-3 text-center gap-1.5">
                    <span className="px-2.5 py-1 rounded bg-[#D97706] text-white text-[10px] font-extrabold tracking-wide uppercase">
                      {language === 'sw' ? 'Inakuja Hivi Karibuni' : 'Coming Soon'}
                    </span>
                    <span className="text-[11px] font-bold text-[#CBD5E1] line-clamp-1">
                      {game.title}
                    </span>
                  </div>
                ) : (
                  <div
                    className={`absolute inset-0 bg-gradient-to-t from-[#040E24]/95 via-[#040E24]/60 to-transparent flex flex-col justify-end p-2.5 gap-1.5 transition-opacity duration-150 ${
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
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
