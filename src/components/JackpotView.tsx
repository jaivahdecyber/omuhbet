import React, { useState } from 'react';
import { Shuffle, Trash2, Trophy } from 'lucide-react';
import {
  JackpotFixture,
  JackpotPick,
  Language,
  UserAccount,
} from '../types/betting';
import { TRANSLATIONS } from '../data/i18n';
import {
  formatTZS,
  JACKPOT_FIXTURES,
  PROMO_JACKPOT_IMAGE,
} from '../data/sportsData';

interface JackpotViewProps {
  language: Language;
  user: UserAccount | null;
  fixtures?: JackpotFixture[];
  roundTitle?: string;
  ticketPrice: number;
  prizePool: number;
  onSubmitJackpot: (picks: Record<string, '1' | 'X' | '2'>) => void;
  onOpenAuth: () => void;
  onOpenDeposit: () => void;
}

export const JackpotView: React.FC<JackpotViewProps> = ({
  language,
  user,
  fixtures = JACKPOT_FIXTURES,
  roundTitle,
  ticketPrice,
  prizePool,
  onSubmitJackpot,
  onOpenAuth,
  onOpenDeposit,
}) => {
  const t = TRANSLATIONS[language].jackpot;
  const [picks, setPicks] = useState<Record<string, JackpotPick>>({});
  const [imgErr, setImgErr] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const activeFixtures = fixtures.length > 0 ? fixtures : JACKPOT_FIXTURES;
  const pickedCount = activeFixtures.filter((f) => Boolean(picks[f.id])).length;
  const isComplete = pickedCount === activeFixtures.length;

  const handlePick = (fixtureId: string, val: '1' | 'X' | '2') => {
    setSubmittedCode(null);
    setPicks((prev) => ({
      ...prev,
      [fixtureId]: prev[fixtureId] === val ? null : val,
    }));
  };

  const handleLuckyDip = () => {
    setSubmittedCode(null);
    const next: Record<string, JackpotPick> = {};
    const opts: ('1' | 'X' | '2')[] = ['1', 'X', '2'];
    activeFixtures.forEach((f) => {
      next[f.id] = opts[Math.floor(Math.random() * opts.length)];
    });
    setPicks(next);
  };

  const handleClear = () => {
    setSubmittedCode(null);
    setPicks({});
  };

  const handleSubmit = () => {
    if (!isComplete || user?.suspended) return;
    if (!user) {
      onOpenAuth();
      return;
    }
    if (user.balance < ticketPrice) {
      onOpenDeposit();
      return;
    }
    const cleanPicks: Record<string, '1' | 'X' | '2'> = {};
    activeFixtures.forEach((f) => {
      const p = picks[f.id];
      if (p) cleanPicks[f.id] = p;
    });
    onSubmitJackpot(cleanPicks);
    setSubmittedCode(`JP-${Math.floor(10000 + Math.random() * 89999)}`);
    setPicks({});
  };

  return (
    <div className="space-y-6">
      {/* Jackpot Summary Header */}
      <div className="relative overflow-hidden rounded-xl border border-[#222C3A] bg-[#131921] p-6 md:p-8">
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F14] via-[#0B0F14]/90 to-[#0B0F14]/45 z-10" />
        {!imgErr && (
          <img
            src={PROMO_JACKPOT_IMAGE}
            alt="13-Match Jackpot Trophy"
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-45"
          />
        )}

        <div className="relative z-20 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold text-[#F5B700]">
                {t.prizePool}
              </p>
              {roundTitle && (
                <span className="px-2 py-0.5 rounded bg-[#0E2B5C] border border-[#F7C600]/50 text-[10px] font-bold text-white">
                  {roundTitle}
                </span>
              )}
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white tabular-nums text-balance">
              {formatTZS(prizePool)}
            </h1>
            <p className="text-sm text-[#CBD5E1]">{t.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm">
            <div>
              <p className="text-xs text-[#94A3B8]">{t.ticketPrice}</p>
              <p className="font-mono tabular-nums font-bold text-white">
                {formatTZS(ticketPrice)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#94A3B8]">{t.selectedCount}</p>
              <p className="font-mono tabular-nums font-bold text-[#F5B700]">
                {pickedCount} / {activeFixtures.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Prize Tiers Strip (13/13, 12/13, 11/13) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-lg bg-[#071A3C] border border-[#F7C600]/60 p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#F7C600]" />
            <span className="text-xs font-extrabold text-white">
              13 / 13 {language === 'sw' ? 'Sahihi' : 'Correct'}
            </span>
          </div>
          <span className="font-mono text-xs font-extrabold text-[#F7C600]">
            {formatTZS(prizePool)}
          </span>
        </div>
        <div className="rounded-lg bg-[#071A3C] border border-[#12336B] p-3.5 flex items-center justify-between">
          <span className="text-xs font-bold text-[#CBD5E1]">
            12 / 13 {language === 'sw' ? 'Bonasi (5%)' : 'Consolation (5%)'}
          </span>
          <span className="font-mono text-xs font-bold text-[#4ADE80]">
            {formatTZS(Math.round(prizePool * 0.05))}
          </span>
        </div>
        <div className="rounded-lg bg-[#071A3C] border border-[#12336B] p-3.5 flex items-center justify-between">
          <span className="text-xs font-bold text-[#CBD5E1]">
            11 / 13 {language === 'sw' ? 'Bonasi (1%)' : 'Consolation (1%)'}
          </span>
          <span className="font-mono text-xs font-bold text-[#38BDF8]">
            {formatTZS(Math.round(prizePool * 0.01))}
          </span>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-[#071A3C] border border-[#12336B] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLuckyDip}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#1D2736] hover:bg-[#263347] text-xs font-semibold text-white transition-colors"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#F5B700]" />
            <span>{t.luckyDip}</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-[#0B0F14] border border-[#263140] hover:text-white text-xs font-semibold text-[#94A3B8] transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.clearPicks}</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          {submittedCode && (
            <span className="text-xs font-semibold text-[#4ADE80] font-mono tabular-nums">
              Ticket {submittedCode} confirmed
            </span>
          )}
          <button
            type="button"
            disabled={!isComplete || Boolean(user?.suspended)}
            onClick={handleSubmit}
            className="px-5 py-2.5 rounded-md bg-[#F5B700] hover:bg-[#FFC929] disabled:opacity-45 disabled:cursor-not-allowed text-[#0B0F14] text-xs font-bold whitespace-nowrap transition-colors"
          >
            {isComplete ? `${t.placeTicket} (${formatTZS(ticketPrice)})` : t.completeAll}
          </button>
        </div>
      </div>

      {/* 13 Fixtures Table */}
      <div className="bg-[#071A3C] border border-[#12336B] rounded-lg divide-y divide-[#1E2733]">
        {activeFixtures.map((fixture) => {
          const picked = picks[fixture.id];
          return (
            <div
              key={fixture.id}
              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#161E28] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono tabular-nums text-xs font-bold text-[#64748B] w-6 shrink-0">
                  {String(fixture.order).padStart(2, '0')}.
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {fixture.homeTeam} vs {fixture.awayTeam}
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    {fixture.league} · {fixture.kickoff}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 w-full sm:w-64 shrink-0">
                {(
                  [
                    { key: '1', odds: fixture.odds1 },
                    { key: 'X', odds: fixture.oddsX },
                    { key: '2', odds: fixture.odds2 },
                  ] as const
                ).map((opt) => {
                  const active = picked === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handlePick(fixture.id, opt.key)}
                      className={`h-10 px-2 rounded border text-xs flex items-center justify-between transition-colors ${
                        active
                          ? 'bg-[#F5B700] border-[#F5B700] text-[#0B0F14] font-bold'
                          : 'bg-[#0B0F14] border-[#263140] text-white hover:border-[#F5B700]/60'
                      }`}
                    >
                      <span className={active ? 'text-[#0B0F14]/80' : 'text-[#64748B]'}>
                        {opt.key}
                      </span>
                      <span className="font-mono tabular-nums font-bold">
                        {opt.odds.toFixed(2)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
