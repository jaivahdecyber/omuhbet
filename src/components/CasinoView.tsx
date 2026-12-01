import React, { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  CasinoCategory,
  CasinoGame,
  Language,
  UserAccount,
} from '../types/betting';
import { TRANSLATIONS } from '../data/i18n';
import { CASINO_GAMES, formatTZS } from '../data/sportsData';

interface CasinoViewProps {
  language: Language;
  user: UserAccount | null;
  initialCategory?: CasinoCategory;
  onCasinoWager: (stake: number, payout: number, gameName: string) => void;
  onOpenAuth: () => void;
  onOpenDeposit: () => void;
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
  const [category, setCategory] = useState<CasinoCategory>(initialCategory);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);
  const [activeGame, setActiveGame] = useState<CasinoGame | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  // Crash Game State
  const [crashStake, setCrashStake] = useState(2000);
  const [crashPhase, setCrashPhase] = useState<'idle' | 'flying' | 'crashed' | 'cashed'>('idle');
  const [multiplier, setMultiplier] = useState(1.0);
  const [crashHistory, setCrashHistory] = useState<number[]>([2.41, 1.38, 6.82, 1.94, 4.15]);
  const [lastCrashMsg, setLastCrashMsg] = useState('');
  const crashTargetRef = useRef(2.0);
  const rafRef = useRef<number | null>(null);

  // Slots State
  const [slotStake, setSlotStake] = useState(1000);
  const [reels, setReels] = useState<string[]>(['7', '7', '7']);
  const [slotSpinning, setSlotSpinning] = useState(false);
  const [slotMessage, setSlotMessage] = useState('');

  // Roulette State
  const [rouletteStake, setRouletteStake] = useState(2000);
  const [rouletteChoice, setRouletteChoice] = useState<'RED' | 'BLACK' | 'ZERO'>('RED');
  const [rouletteResult, setRouletteResult] = useState<{ num: number; color: string; won: number } | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const filteredGames =
    category === 'all'
      ? CASINO_GAMES
      : CASINO_GAMES.filter((g) => g.category === category);

  const ensureCanPlay = (stake: number): boolean => {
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

  // KiliJet Crash Engine
  const startCrashRound = () => {
    if (!ensureCanPlay(crashStake)) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    // Weighted random crash point (1.10x to 9.50x)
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

    const tick = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      const current = Number(Math.exp(0.28 * elapsedSec).toFixed(2));
      if (current >= crashTargetRef.current) {
        setMultiplier(crashTargetRef.current);
        setCrashPhase('crashed');
        setCrashHistory((prev) => [crashTargetRef.current, ...prev.slice(0, 7)]);
        setLastCrashMsg(`Flew away at ${crashTargetRef.current.toFixed(2)}x`);
        onCasinoWager(crashStake, 0, 'KiliJet Crash');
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
    setLastCrashMsg(`Cashed out at ${multiplier.toFixed(2)}x · Won ${formatTZS(winAmount)}`);
    onCasinoWager(crashStake, winAmount, 'KiliJet Crash');
  };

  // Safari 777 Slots Engine
  const spinSlots = () => {
    if (slotSpinning || !ensureCanPlay(slotStake)) return;
    const symbols = ['7', 'GEM', 'CROWN', 'LION', 'BAR'];
    setSlotSpinning(true);
    setSlotMessage('');
    setTimeout(() => {
      const pick = () => symbols[Math.floor(Math.random() * symbols.length)];
      const r1 = pick();
      const r2 = pick();
      const r3 = Math.random() < 0.28 ? r1 : pick();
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
      onCasinoWager(slotStake, payout, activeGame?.title ?? 'Safari Gold 777');
      setSlotSpinning(false);
    }, 450);
  };

  // VIP Roulette Engine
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
    onCasinoWager(rouletteStake, won, activeGame?.title ?? 'Dar VIP Roulette');
  };

  const categoryTabs: { id: CasinoCategory; label: string }[] = [
    { id: 'all', label: t.allGames },
    { id: 'crash', label: t.crashSkill },
    { id: 'slots', label: t.slots },
    { id: 'live', label: t.liveCasino },
    { id: 'table', label: t.tablePoker },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Category Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">{t.title}</h1>
          <p className="text-sm text-[#94A3B8]">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#131921] border border-[#222C3A]">
          {categoryTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                category === tab.id
                  ? 'bg-[#F5B700] text-[#0B0F14]'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Game Launch Workspace */}
      {activeGame && (
        <section className="bg-[#131921] border border-[#F5B700]/40 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#222C3A] pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                {activeGame.title}
              </h2>
              <p className="text-xs text-[#94A3B8]">
                {activeGame.provider} · {t.rtpLabel} {activeGame.rtp}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (rafRef.current) cancelAnimationFrame(rafRef.current);
                setCrashPhase('idle');
                setActiveGame(null);
              }}
              aria-label="Close game"
              className="p-2 rounded bg-[#0B0F14] border border-[#263140] text-[#94A3B8] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {activeGame.interactiveType === 'crash' && (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-stretch">
              <div className="relative rounded-lg bg-[#0B0F14] border border-[#222C3A] p-6 min-h-[240px] flex flex-col justify-between overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
                  {crashHistory.map((h, i) => (
                    <span
                      key={i}
                      className={h >= 2 ? 'text-[#22C55E] font-bold' : 'text-[#EF4444]'}
                    >
                      {h.toFixed(2)}x
                    </span>
                  ))}
                </div>

                <div className="text-center py-6 space-y-2">
                  <p
                    className={`font-mono tabular-nums text-5xl sm:text-6xl font-bold ${
                      crashPhase === 'crashed'
                        ? 'text-[#EF4444]'
                        : crashPhase === 'cashed'
                        ? 'text-[#22C55E]'
                        : 'text-[#F5B700]'
                    }`}
                  >
                    {multiplier.toFixed(2)}x
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    {lastCrashMsg ||
                      (crashPhase === 'flying'
                        ? 'Ascending — cash out before crash'
                        : 'Set stake and launch round')}
                  </p>
                </div>

                {/* Progress Flight Bar */}
                <div className="h-1.5 w-full rounded bg-[#1A222D] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-75 ${
                      crashPhase === 'crashed' ? 'bg-[#EF4444]' : 'bg-[#F5B700]'
                    }`}
                    style={{ width: `${Math.min(100, (multiplier - 1) * 18)}%` }}
                  />
                </div>
              </div>

              <div className="bg-[#0B0F14] border border-[#222C3A] rounded-lg p-4 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <label className="block text-xs font-medium text-[#94A3B8]">
                    Stake (TZS)
                  </label>
                  <input
                    type="number"
                    min={200}
                    step={500}
                    disabled={crashPhase === 'flying'}
                    value={crashStake}
                    onChange={(e) => setCrashStake(Math.max(200, Number(e.target.value)))}
                    className="w-full px-3 py-2 rounded bg-[#131921] border border-[#263140] font-mono tabular-nums text-sm font-bold text-white"
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    {[500, 2000, 10000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        disabled={crashPhase === 'flying'}
                        onClick={() => setCrashStake(v)}
                        className="py-1.5 rounded border border-[#263140] bg-[#131921] text-xs font-mono text-[#CBD5E1] hover:text-white"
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
                    className="w-full py-3 rounded-md bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold tabular-nums transition-colors"
                  >
                    Cashout {formatTZS(crashStake * multiplier)}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startCrashRound}
                    className="w-full py-3 rounded-md bg-[#F5B700] hover:bg-[#FFC929] text-[#0B0F14] text-sm font-bold transition-colors"
                  >
                    Launch KiliJet ({formatTZS(crashStake)})
                  </button>
                )}
              </div>
            </div>
          )}

          {activeGame.interactiveType === 'slots' && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-6 items-center">
              <div className="bg-[#0B0F14] border border-[#222C3A] rounded-lg p-6 text-center space-y-5">
                <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
                  {reels.map((symbol, idx) => (
                    <div
                      key={idx}
                      className="h-24 rounded-lg bg-[#131921] border border-[#263140] flex items-center justify-center font-display text-3xl font-extrabold text-[#F5B700]"
                    >
                      {slotSpinning ? '...' : symbol}
                    </div>
                  ))}
                </div>
                <p className="text-sm font-semibold text-[#CBD5E1] min-h-[20px]">
                  {slotMessage || 'Match 3 symbols for up to 12x payout'}
                </p>
              </div>

              <div className="bg-[#0B0F14] border border-[#222C3A] rounded-lg p-4 space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#94A3B8]">
                    Spin Stake (TZS)
                  </label>
                  <input
                    type="number"
                    min={500}
                    step={500}
                    value={slotStake}
                    onChange={(e) => setSlotStake(Math.max(500, Number(e.target.value)))}
                    className="w-full px-3 py-2 rounded bg-[#131921] border border-[#263140] font-mono tabular-nums text-sm font-bold text-white"
                  />
                </div>
                <button
                  type="button"
                  disabled={slotSpinning}
                  onClick={spinSlots}
                  className="w-full py-3 rounded-md bg-[#F5B700] hover:bg-[#FFC929] disabled:opacity-50 text-[#0B0F14] text-sm font-bold inline-flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Spin Reels ({formatTZS(slotStake)})</span>
                </button>
              </div>
            </div>
          )}

          {(activeGame.interactiveType === 'roulette' ||
            activeGame.interactiveType === 'demo') && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-6 items-center">
              <div className="bg-[#0B0F14] border border-[#222C3A] rounded-lg p-6 text-center space-y-4">
                <div className="inline-flex items-center justify-center w-24 h-24 rounded-full border-4 border-[#F5B700]/60 bg-[#131921] font-mono tabular-nums text-3xl font-bold text-white">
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
                          ? 'bg-[#F5B700] border-[#F5B700] text-[#0B0F14]'
                          : 'bg-[#131921] border-[#263140] text-white'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#0B0F14] border border-[#222C3A] rounded-lg p-4 space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#94A3B8]">
                    Chip Stake (TZS)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    value={rouletteStake}
                    onChange={(e) => setRouletteStake(Math.max(1000, Number(e.target.value)))}
                    className="w-full px-3 py-2 rounded bg-[#131921] border border-[#263140] font-mono tabular-nums text-sm font-bold text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={spinRoulette}
                  className="w-full py-3 rounded-md bg-[#F5B700] hover:bg-[#FFC929] text-[#0B0F14] text-sm font-bold"
                >
                  Spin Wheel ({formatTZS(rouletteStake)})
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Games Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {filteredGames.map((game) => (
          <div
            key={game.id}
            className="bg-[#131921] border border-[#222C3A] rounded-lg overflow-hidden flex flex-col justify-between hover:border-[#38475C] transition-colors"
          >
            {/* 4:3 Visual Header */}
            <div className="relative aspect-[4/3] bg-gradient-to-br from-[#1B2432] via-[#131921] to-[#0B0F14] overflow-hidden">
              {game.image && !imgErrors[game.id] ? (
                <img
                  src={game.image}
                  alt={game.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setImgErrors((prev) => ({ ...prev, [game.id]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                  <Sparkles className="w-7 h-7 text-[#F5B700]/80 mb-2" />
                  <span className="font-display text-2xl font-bold text-white">
                    {game.title}
                  </span>
                </div>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#131921] via-transparent to-transparent"
              />
            </div>

            <div className="p-4 space-y-3">
              <div>
                <h3 className="text-base font-bold text-white truncate">
                  {game.title}
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  {game.provider} · {t.rtpLabel} {game.rtp}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#1E2733]">
                <span className="text-xs text-[#94A3B8] font-mono tabular-nums">
                  {t.minBet}: {formatTZS(game.minStake)}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveGame(game)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#F5B700] hover:bg-[#FFC929] text-[#0B0F14] text-xs font-bold whitespace-nowrap transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{t.playNow}</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
