import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { BetStatus, Language, Match, PlacedBet } from '../types/betting';
import { TRANSLATIONS } from '../data/i18n';
import { formatTZS } from '../data/sportsData';

interface MyBetsViewProps {
  language: Language;
  bets: PlacedBet[];
  matches?: Match[];
  onCashoutBet: (betId: string) => void;
  onBrowseSports: () => void;
}

export const MyBetsView: React.FC<MyBetsViewProps> = ({
  language,
  bets,
  matches = [],
  onCashoutBet,
  onBrowseSports,
}) => {
  const t = TRANSLATIONS[language].mybets;
  const [filter, setFilter] = useState<'all' | 'open' | 'settled'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = bets.filter((b) => {
    if (filter === 'open') return b.status === 'open';
    if (filter === 'settled') return b.status !== 'open';
    return true;
  });

  const statusText: Record<BetStatus, { label: string; color: string }> = {
    open: { label: t.openBets, color: 'text-[#F5B700]' },
    won: { label: language === 'sw' ? 'Umeshinda' : 'Won', color: 'text-[#22C55E]' },
    lost: { label: language === 'sw' ? 'Umepoteza' : 'Lost', color: 'text-[#EF4444]' },
    cashed_out: { label: t.cashedOutLabel, color: 'text-[#38BDF8]' },
  };

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedId(code);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-white">{t.title}</h1>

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
          {filtered.map((bet) => {
            const st = statusText[bet.status];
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

                  <span className={`text-xs font-bold ${st.color}`}>
                    {st.label}
                  </span>
                </div>

                {/* Legs */}
                <div className="divide-y divide-[#1E2733]">
                  {bet.selections.map((leg, i) => {
                    const liveMatch = matches.find((m) => m.id === leg.matchId);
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
                            {liveMatch?.gameStatus === 'live' && (
                              <span className="px-1.5 py-0.5 rounded bg-[#15803D] text-white font-mono text-[10px] font-bold">
                                LIVE {liveMatch.liveMinute || ''} ({liveMatch.homeScore ?? 0}:{liveMatch.awayScore ?? 0})
                              </span>
                            )}
                            {liveMatch?.gameStatus === 'completed' && (
                              <span className="px-1.5 py-0.5 rounded bg-[#1E293B] text-[#CBD5E1] font-mono text-[10px] font-bold">
                                FT ({liveMatch.homeScore ?? 0}:{liveMatch.awayScore ?? 0})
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

                {/* Summary & Cashout */}
                <div className="pt-3 border-t border-[#1E2733] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-6 text-xs">
                    <div>
                      <p className="text-[#94A3B8]">{t.stake}</p>
                      <p className="font-mono tabular-nums font-bold text-white">
                        {formatTZS(bet.stake)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#94A3B8]">{t.payout}</p>
                      <p className="font-mono tabular-nums font-bold text-[#F5B700]">
                        {formatTZS(bet.potentialPayout)}
                      </p>
                    </div>
                  </div>

                  {bet.status === 'open' && bet.cashoutOffer > 0 && (
                    <button
                      type="button"
                      onClick={() => onCashoutBet(bet.id)}
                      className="px-4 py-2 rounded-md bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold font-mono tabular-nums whitespace-nowrap transition-colors"
                    >
                      {t.cashout} {formatTZS(bet.cashoutOffer)}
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
