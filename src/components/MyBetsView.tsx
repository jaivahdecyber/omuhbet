import React, { useState } from 'react';
import { Check, Copy, Trophy } from 'lucide-react';
import { BetStatus, Language, Match, PlacedBet } from '../types/betting';
import { TRANSLATIONS } from '../data/i18n';
import { formatTZS } from '../data/sportsData';
import {
  calculateDynamicCashout,
  evaluateBetOutcome,
  findMatchForLeg,
} from '../utils/betSettlement';

interface MyBetsViewProps {
  language: Language;
  bets: PlacedBet[];
  matches?: Match[];
  prizePool?: number;
  onCashoutBet: (betId: string) => void;
  onBrowseSports: () => void;
}

export const MyBetsView: React.FC<MyBetsViewProps> = ({
  language,
  bets,
  matches = [],
  prizePool = 150000000,
  onCashoutBet,
  onBrowseSports,
}) => {
  const t = TRANSLATIONS[language].mybets;
  const [filter, setFilter] = useState<'all' | 'open' | 'settled'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const evaluatedBets = bets.map((bet) => ({
    bet,
    evaluation: evaluateBetOutcome(bet, matches, prizePool),
    dynamicCashout: calculateDynamicCashout(bet, matches),
  }));

  const filtered = evaluatedBets.filter(({ evaluation }) => {
    if (filter === 'open') return evaluation.effectiveStatus === 'open';
    if (filter === 'settled') return evaluation.effectiveStatus !== 'open';
    return true;
  });

  const statusText: Record<
    BetStatus,
    { label: string; color: string; pillClass: string }
  > = {
    open: {
      label: t.openBets,
      color: 'text-[#F5B700]',
      pillClass: 'bg-[#F5B700]/15 border-[#F5B700]/40 text-[#F5B700]',
    },
    won: {
      label: language === 'sw' ? 'Umeshinda (Won)' : 'Won',
      color: 'text-[#22C55E]',
      pillClass: 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]',
    },
    lost: {
      label: language === 'sw' ? 'Umepoteza (Lost)' : 'Lost',
      color: 'text-[#EF4444]',
      pillClass: 'bg-[#EF4444]/15 border-[#EF4444]/40 text-[#EF4444]',
    },
    cashed_out: {
      label: t.cashedOutLabel,
      color: 'text-[#38BDF8]',
      pillClass: 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]',
    },
  };

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedId(code);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">{t.title}</h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            {language === 'sw'
              ? 'Mechi ulizowekea mkeka zinaonyesha matokeo ya moja kwa moja, Cashout mubashara, na kama umeshinda au kupoteza hapa.'
              : 'Your placed matches stay tracked here with live scores, dynamic live Cashout pricing, and Won/Lost settlement.'}
          </p>
        </div>

        <div className="flex items-center p-1 rounded-lg bg-[#071A3C] border border-[#12336B] self-start">
          {(
            [
              { id: 'all', label: t.allBets },
              { id: 'open', label: t.openBets },
              { id: 'settled', label: t.settledBets },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold whitespace-nowrap transition-colors ${
                filter === tab.id
                  ? 'bg-[#F5B700] text-[#0B0F14]'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#071A3C] border border-[#12336B] rounded-lg p-12 text-center space-y-3">
          <p className="text-base font-semibold text-white">{t.noBetsTitle}</p>
          <p className="text-xs text-[#94A3B8] max-w-md mx-auto">
            {t.noBetsDesc}
          </p>
          <button
            type="button"
            onClick={onBrowseSports}
            className="px-5 py-2.5 rounded-md bg-[#F5B700] hover:bg-[#FFC929] text-[#0B0F14] text-xs font-bold"
          >
            {t.goSports}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(({ bet, evaluation, dynamicCashout }) => {
            const st = statusText[evaluation.effectiveStatus];
            const isJackpot = bet.type === 'jackpot';
            const displayPayout =
              isJackpot && typeof evaluation.jackpotProjectedPayout === 'number'
                ? evaluation.jackpotProjectedPayout
                : bet.potentialPayout;

            return (
              <div
                key={bet.id}
                className="bg-[#071A3C] border border-[#12336B] rounded-lg p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2733]">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                    <span className="font-mono tabular-nums font-bold text-white">
                      {bet.betCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(bet.betCode)}
                      aria-label={`Copy ${bet.betCode}`}
                      className="text-[#64748B] hover:text-[#F5B700] transition-colors"
                    >
                      {copiedId === bet.betCode ? (
                        <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{bet.type}</span>
                    <span aria-hidden="true">·</span>
                    <span>{bet.placedAt}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isJackpot && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#0E2B5C] border border-[#F7C600]/40 text-[#F7C600] font-mono text-xs font-bold">
                        <Trophy className="w-3 h-3" />
                        <span>
                          {evaluation.jackpotCorrectCount ?? 0} / {bet.selections.length}{' '}
                          {language === 'sw' ? 'Sahihi' : 'Correct'}
                        </span>
                      </span>
                    )}
                    <span
                      className={`px-2.5 py-0.5 rounded border text-xs font-bold ${st.pillClass}`}
                    >
                      {st.label}
                      {evaluation.isAwaitingPayout
                        ? language === 'sw'
                          ? ' · Inalipwa'
                          : ' · Settling'
                        : ''}
                    </span>
                  </div>
                </div>

                {/* Legs */}
                <div className="divide-y divide-[#1E2733]">
                  {bet.selections.map((leg, i) => {
                    const liveMatch = findMatchForLeg(leg, matches);
                    const legStatus = evaluation.legResults[i];
                    const isLiveLeg =
                      liveMatch?.gameStatus === 'live' || liveMatch?.isLive;
                    const isCompletedLeg = liveMatch?.gameStatus === 'completed';

                    return (
                      <div
                        key={`${bet.id}-${i}`}
                        className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-white truncate">
                              {leg.selectionLabel}
                            </p>
                            {isLiveLeg && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#15803D] text-white font-mono text-[10px] font-bold">
                                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                LIVE {liveMatch?.liveMinute || ''} (
                                {liveMatch?.homeScore ?? 0}:
                                {liveMatch?.awayScore ?? 0})
                              </span>
                            )}
                            {isCompletedLeg && (
                              <span className="px-1.5 py-0.5 rounded bg-[#1E293B] text-[#CBD5E1] font-mono text-[10px] font-bold">
                                FT ({liveMatch?.homeScore ?? 0}:
                                {liveMatch?.awayScore ?? 0})
                              </span>
                            )}
                            {legStatus === 'won' && (
                              <span className="px-1.5 py-0.5 rounded bg-[#22C55E]/20 border border-[#22C55E]/40 text-[#22C55E] text-[10px] font-extrabold uppercase">
                                {language === 'sw' ? 'Imeshinda' : 'Won'}
                              </span>
                            )}
                            {legStatus === 'lost' && (
                              <span className="px-1.5 py-0.5 rounded bg-[#EF4444]/20 border border-[#EF4444]/40 text-[#EF4444] text-[10px] font-extrabold uppercase">
                                {language === 'sw' ? 'Imepoteza' : 'Lost'}
                              </span>
                            )}
                          </div>
                          <p className="text-[#94A3B8] truncate">
                            {leg.marketName} · {leg.matchLabel}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums font-bold text-[#F5B700] shrink-0">
                          {leg.odds.toFixed(2)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Summary & Dynamic Cashout */}
                <div className="pt-3 border-t border-[#1E2733] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-6 text-xs">
                    <div>
                      <p className="text-[#94A3B8]">{t.stake}</p>
                      <p className="font-mono tabular-nums font-bold text-white">
                        {formatTZS(bet.stake)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#94A3B8]">
                        {evaluation.effectiveStatus === 'lost'
                          ? language === 'sw'
                            ? 'Malipo'
                            : 'Return'
                          : t.payout}
                      </p>
                      <p
                        className={`font-mono tabular-nums font-bold ${
                          evaluation.effectiveStatus === 'lost'
                            ? 'text-[#EF4444] line-through'
                            : evaluation.effectiveStatus === 'won'
                            ? 'text-[#22C55E]'
                            : 'text-[#F7C600]'
                        }`}
                      >
                        {evaluation.effectiveStatus === 'lost'
                          ? formatTZS(0)
                          : formatTZS(displayPayout)}
                      </p>
                    </div>
                  </div>

                  {evaluation.effectiveStatus === 'open' &&
                    bet.status === 'open' &&
                    dynamicCashout > 0 && (
                      <button
                        type="button"
                        onClick={() => onCashoutBet(bet.id)}
                        className="px-4 py-2 rounded-md bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold font-mono tabular-nums whitespace-nowrap transition-colors"
                      >
                        {t.cashout} {formatTZS(dynamicCashout)}
                      </button>
                    )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
