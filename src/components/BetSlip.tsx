import React, { useState } from 'react';
import { Check, Copy, Receipt, Share2, X } from 'lucide-react';
import {
  BetSlipSelection,
  Language,
  LookupSlipResult,
  Match,
  PlacedBet,
  UserAccount,
} from '../types/betting';
import { TRANSLATIONS } from '../data/i18n';
import { calculatePigaBonusPercent, formatTZS } from '../data/sportsData';
import {
  calculateDynamicCashout,
  evaluateBetOutcome,
  findMatchForLeg,
} from '../utils/betSettlement';

interface BetSlipProps {
  language: Language;
  selections: BetSlipSelection[];
  matches?: Match[];
  prizePool?: number;
  onRemoveSelection: (outcomeId: string) => void;
  onClearAll: () => void;
  onLoadSelections: (sels: BetSlipSelection[]) => void;
  stake: number;
  onStakeChange: (val: number) => void;
  user: UserAccount | null;
  minBetStake: number;
  placedBets: PlacedBet[];
  onPlaceBet: (mode: 'single' | 'multi') => Promise<string | null>;
  onCashoutBet: (betId: string) => Promise<void>;
  onShareSlip: (code: string, sels: BetSlipSelection[]) => Promise<void>;
  onLookupSlip: (code: string) => Promise<LookupSlipResult>;
  onOpenAuth: () => void;
  onOpenDeposit: () => void;
}

export const BetSlip: React.FC<BetSlipProps> = ({
  language,
  selections,
  matches = [],
  prizePool = 150000000,
  onRemoveSelection,
  onClearAll,
  onLoadSelections,
  stake,
  onStakeChange,
  user,
  minBetStake,
  placedBets,
  onPlaceBet,
  onCashoutBet,
  onShareSlip,
  onLookupSlip,
  onOpenAuth,
  onOpenDeposit,
}) => {
  const t = TRANSLATIONS[language].betslip;
  const [panelTab, setPanelTab] = useState<'slip' | 'mybets'>('slip');
  const [slipMode, setSlipMode] = useState<'multi' | 'single'>('multi');
  const [bookingInput, setBookingInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const [codeGateAction, setCodeGateAction] = useState<'auth' | 'deposit' | null>(
    null
  );
  const [codeLoadedBanner, setCodeLoadedBanner] = useState<string | null>(null);
  const [sharedCodes, setSharedCodes] = useState<Record<string, BetSlipSelection[]>>(
    {}
  );
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [lastPlacedCode, setLastPlacedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const effectiveMode = selections.length <= 1 ? 'single' : slipMode;

  const totalOdds =
    selections.length === 0
      ? 0
      : effectiveMode === 'multi'
      ? selections.reduce((acc, s) => acc * s.odds, 1)
      : selections.reduce((acc, s) => acc + s.odds, 0);

  const bonusPercent =
    effectiveMode === 'multi' ? calculatePigaBonusPercent(selections.length) : 0;

  const baseReturn =
    effectiveMode === 'multi'
      ? stake * totalOdds
      : selections.reduce((acc, s) => acc + stake * s.odds, 0);

  const bonusAmount = baseReturn * (bonusPercent / 100);
  const totalPayout = baseReturn + bonusAmount;
  const totalStakeRequired =
    effectiveMode === 'multi' ? stake : stake * Math.max(1, selections.length);

  const handleLoadBookingCode = async (codeToLoad?: string) => {
    const clean = (codeToLoad ?? bookingInput).trim().toUpperCase();
    if (!clean) return;
    setCodeError('');
    setCodeGateAction(null);
    setCodeLoadedBanner(null);

    const localFound = sharedCodes[clean] || null;
    if (localFound) {
      onLoadSelections(localFound);
      setBookingInput('');
      setCodeLoadedBanner(`${clean} (${localFound.length})`);
      setPanelTab('slip');
      return;
    }

    const res = await onLookupSlip(clean);
    if (res.status === 'found' && res.selections) {
      onLoadSelections(res.selections);
      setBookingInput('');
      setCodeLoadedBanner(`${clean} (${res.selections.length})`);
      setPanelTab('slip');
    } else if (res.status === 'requires_auth') {
      setCodeGateAction('auth');
      setCodeError(
        language === 'sw'
          ? 'Ingia kwanza kwenye akaunti yako ili kupakia code ya booking.'
          : 'Please sign in first to verify eligibility and load this booking code.'
      );
    } else if (res.status === 'insufficient_deposit') {
      const req = res.minTotalDeposit ?? 60000;
      const dep = res.userTotalDeposited ?? 0;
      const cnt = res.matchCount ?? 0;
      setCodeGateAction('deposit');
      setCodeError(
        language === 'sw'
          ? `Code hii (${cnt} mechi) ni kwa walioweka jumla ya ${formatTZS(req)} au zaidi. Umeweka ${formatTZS(dep)}.`
          : `This booking code (${cnt} matches) is unlocked for users who have deposited ${formatTZS(req)} or above. Your total deposited: ${formatTZS(dep)}.`
      );
    } else {
      setCodeError(
        language === 'sw'
          ? 'Code haikupatikana. Weka booking code uliyoshirikishwa na Admin au mchezaji mwingine.'
          : 'Booking code not found. Enter a valid booking code shared by Admin or another player.'
      );
    }
  };

  const handleShareCode = async () => {
    if (selections.length === 0) return;
    const code = `PB-${Math.floor(10000 + Math.random() * 89999)}`;
    setSharedCodes((prev) => ({ ...prev, [code]: [...selections] }));
    setGeneratedCode(code);
    navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
    if (user) {
      await onShareSlip(code, selections);
    }
  };

  const hasBlockedSelection = selections.some((sel) => {
    const m = matches.find((item) => item.id === sel.matchId);
    return m ? m.gameStatus === 'completed' || Boolean(m.primarySuspended) : false;
  });

  const handleSubmit = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (user.suspended || stake < minBetStake || hasBlockedSelection) return;
    if (user.balance < totalStakeRequired) {
      onOpenDeposit();
      return;
    }
    setSubmitting(true);
    try {
      const createdCode = await onPlaceBet(effectiveMode);
      if (createdCode) {
        setLastPlacedCode(createdCode);
        setGeneratedCode(null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const openBets = placedBets.filter(
    (b) => evaluateBetOutcome(b, matches, prizePool).effectiveStatus === 'open'
  );

  return (
    <aside
      aria-label="Betslip and My Bets"
      className="bg-[#071A3C] border border-[#12336B] rounded-lg overflow-hidden"
    >
      {/* Yellow Header Bar */}
      <div className="bg-[#F7C600] text-[#061838] flex items-center justify-between">
        <div className="flex flex-1">
          <button
            type="button"
            onClick={() => setPanelTab('slip')}
            className={`flex-1 py-2.5 px-3 text-xs font-extrabold tracking-wide transition-colors ${
              panelTab === 'slip'
                ? 'bg-[#F7C600] text-[#061838]'
                : 'bg-[#E0B300] text-[#061838]/75 hover:text-[#061838]'
            }`}
          >
            {t.title.toUpperCase()} ({selections.length})
          </button>
          <button
            type="button"
            onClick={() => setPanelTab('mybets')}
            className={`flex-1 py-2.5 px-3 text-xs font-extrabold tracking-wide border-l border-[#061838]/15 transition-colors ${
              panelTab === 'mybets'
                ? 'bg-[#F7C600] text-[#061838]'
                : 'bg-[#E0B300] text-[#061838]/75 hover:text-[#061838]'
            }`}
          >
            {t.myBetsHeader} ({openBets.length})
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            onClearAll();
            setLastPlacedCode(null);
          }}
          aria-label="Clear betslip"
          className="h-full px-3 py-2.5 bg-[#4B0B24] hover:bg-[#6B1235] text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {panelTab === 'mybets' ? (
        <div className="p-3 space-y-2.5 max-h-[520px] overflow-y-auto">
          {placedBets.length === 0 ? (
            <p className="text-xs text-[#93B4E8] text-center py-8">
              {user ? 'No active bets yet.' : 'Sign in to view your saved bets.'}
            </p>
          ) : (
            placedBets.slice(0, 6).map((bet) => {
              const evaluation = evaluateBetOutcome(bet, matches, prizePool);
              const effStatus = evaluation.effectiveStatus;
              const liveCashout = calculateDynamicCashout(bet, matches);
              const firstLeg = bet.selections[0];
              const firstMatch = firstLeg
                ? findMatchForLeg(firstLeg, matches)
                : undefined;
              const displayPayout =
                bet.type === 'jackpot' &&
                typeof evaluation.jackpotProjectedPayout === 'number'
                  ? evaluation.jackpotProjectedPayout
                  : bet.potentialPayout;

              return (
                <div
                  key={bet.id}
                  className="rounded bg-[#0A224E] border border-[#1B4284] p-3 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono tabular-nums font-bold text-white">
                      {bet.betCode}
                    </span>
                    <span
                      className={`font-bold capitalize ${
                        effStatus === 'open'
                          ? 'text-[#F7C600]'
                          : effStatus === 'won'
                          ? 'text-[#22C55E]'
                          : effStatus === 'lost'
                          ? 'text-[#EF4444]'
                          : 'text-[#38BDF8]'
                      }`}
                    >
                      {effStatus === 'won'
                        ? 'Won'
                        : effStatus === 'lost'
                        ? 'Lost'
                        : effStatus.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#CBD5E1] truncate">
                    {bet.type === 'jackpot'
                      ? `Jackpot (${evaluation.jackpotCorrectCount ?? 0}/${bet.selections.length} correct)`
                      : `${firstLeg?.matchLabel}${
                          bet.selections.length > 1
                            ? ` +${bet.selections.length - 1} more`
                            : ''
                        }`}
                  </p>
                  {firstMatch &&
                    (firstMatch.gameStatus === 'live' ||
                      firstMatch.isLive ||
                      firstMatch.gameStatus === 'completed') && (
                      <p className="text-[10px] font-mono text-[#93B4E8]">
                        {firstMatch.gameStatus === 'completed'
                          ? `FT (${firstMatch.homeScore ?? 0}:${firstMatch.awayScore ?? 0})`
                          : `LIVE ${firstMatch.liveMinute || ''} (${firstMatch.homeScore ?? 0}:${firstMatch.awayScore ?? 0})`}
                      </p>
                    )}
                  <div className="flex items-center justify-between text-[11px] text-[#93B4E8]">
                    <span className="font-mono tabular-nums">
                      {formatTZS(bet.stake)}
                    </span>
                    <span
                      className={`font-mono tabular-nums font-bold ${
                        effStatus === 'lost'
                          ? 'text-[#EF4444] line-through'
                          : effStatus === 'won'
                          ? 'text-[#22C55E]'
                          : 'text-[#F7C600]'
                      }`}
                    >
                      →{' '}
                      {effStatus === 'lost'
                        ? formatTZS(0)
                        : formatTZS(displayPayout)}
                    </span>
                  </div>
                  {effStatus === 'open' &&
                    bet.status === 'open' &&
                    liveCashout > 0 && (
                      <button
                        type="button"
                        onClick={() => onCashoutBet(bet.id)}
                        className="w-full py-1.5 rounded bg-[#15803D] hover:bg-[#16A34A] text-white text-[11px] font-bold font-mono tabular-nums"
                      >
                        Cashout {formatTZS(liveCashout)}
                      </button>
                    )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        <>
          <div className="p-3 border-b border-[#113168] space-y-1.5">
            <div className="flex gap-2">
              <input
                type="text"
                value={bookingInput}
                onChange={(e) => {
                  setBookingInput(e.target.value);
                  setCodeError('');
                  setCodeGateAction(null);
                  setCodeLoadedBanner(null);
                }}
                placeholder={t.bookingPlaceholder}
                className="flex-1 min-w-0 px-3 py-2 rounded bg-[#0A224E] border border-[#173D7E] text-xs font-mono text-white placeholder:text-[#7FA1D6] focus:outline-none focus:border-[#F7C600]"
              />
              <button
                type="button"
                onClick={() => handleLoadBookingCode()}
                className="px-4 py-2 rounded bg-[#566439] hover:bg-[#6A7B46] text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                {t.load}
              </button>
            </div>
            {codeError && (
              <div className="p-2 rounded bg-[#4B0B24] border border-[#EF4444]/50 space-y-1.5">
                <p className="text-[11px] text-[#FCA5A5] leading-snug">{codeError}</p>
                {codeGateAction === 'deposit' && (
                  <button
                    type="button"
                    onClick={onOpenDeposit}
                    className="w-full py-1.5 rounded bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-[11px] font-extrabold"
                  >
                    {language === 'sw' ? 'Weka Pesa Sasa (Mobile Money)' : 'Deposit Now (Mobile Money)'}
                  </button>
                )}
                {codeGateAction === 'auth' && (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="w-full py-1.5 rounded bg-[#15803D] hover:bg-[#16A34A] text-white text-[11px] font-extrabold"
                  >
                    {t.signInToBet}
                  </button>
                )}
              </div>
            )}
            {codeLoadedBanner && (
              <p className="text-[11px] font-semibold text-[#4ADE80]">
                Loaded booking code {codeLoadedBanner}
              </p>
            )}
          </div>

          {lastPlacedCode && (
            <div className="mx-3 mt-3 p-2.5 rounded bg-[#15803D]/25 border border-[#22C55E]/50 text-xs flex items-center justify-between">
              <span className="text-[#4ADE80] font-semibold">
                Bet Placed: <strong className="font-mono">{lastPlacedCode}</strong>
              </span>
              <button
                type="button"
                onClick={() => setPanelTab('mybets')}
                className="text-[11px] font-bold text-[#F7C600] underline"
              >
                View
              </button>
            </div>
          )}

          {selections.length === 0 ? (
            <div className="py-16 px-4 text-center space-y-3">
              <div className="space-y-2">
                <p className="text-sm font-bold text-white">{t.emptyTitle}</p>
                <Receipt className="w-9 h-9 text-[#1B4284] mx-auto" />
              </div>
              <p className="text-[11px] text-[#93B4E8] max-w-[230px] mx-auto">
                {language === 'sw'
                  ? 'Chagua odds kwenye mechi zilizochapishwa au weka Booking Code juu.'
                  : 'Select odds from published matches or enter an Admin booking code above.'}
              </p>
            </div>
          ) : (
            <div className="p-3 space-y-3">
              {selections.length > 1 && (
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded bg-[#0A224E] border border-[#173D7E]">
                  <button
                    type="button"
                    onClick={() => setSlipMode('single')}
                    className={`py-1.5 rounded text-xs font-bold transition-colors ${
                      effectiveMode === 'single'
                        ? 'bg-[#F7C600] text-[#061838]'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {t.single}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlipMode('multi')}
                    className={`py-1.5 rounded text-xs font-bold transition-colors ${
                      effectiveMode === 'multi'
                        ? 'bg-[#F7C600] text-[#061838]'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {t.multi}
                  </button>
                </div>
              )}

              <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                {selections.map((sel) => (
                  <div
                    key={sel.outcomeId}
                    className="p-2.5 rounded bg-[#0A224E] border border-[#1B4284] flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {sel.selectionLabel}
                      </p>
                      <p className="text-[11px] text-[#93B4E8] truncate">
                        {sel.marketName} · {sel.matchLabel}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono tabular-nums text-xs font-bold text-[#F7C600]">
                        {sel.odds.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveSelection(sel.outcomeId)}
                        aria-label={`Remove ${sel.selectionLabel}`}
                        className="text-[#93B4E8] hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <button
                  type="button"
                  onClick={handleShareCode}
                  className="inline-flex items-center gap-1 text-[#93B4E8] hover:text-[#F7C600] font-semibold"
                >
                  <Share2 className="w-3 h-3" />
                  <span>{t.copyBookingCode}</span>
                </button>
                {generatedCode && (
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-[#F7C600]">
                    {generatedCode}
                    {copiedCode ? (
                      <Check className="w-3 h-3 text-[#22C55E]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </span>
                )}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#113168]">
                <div className="flex items-center justify-between text-[11px]">
                  <label
                    htmlFor="right-betslip-stake"
                    className="font-semibold text-[#93B4E8]"
                  >
                    {t.stakeLabel}
                  </label>
                  <span className="font-mono text-[#F7C600]">
                    Min {formatTZS(minBetStake)}
                  </span>
                </div>
                <input
                  id="right-betslip-stake"
                  type="number"
                  min={minBetStake}
                  step={500}
                  value={stake}
                  onChange={(e) => onStakeChange(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded bg-[#0A224E] border border-[#1B4284] font-mono tabular-nums text-sm font-bold text-white focus:outline-none focus:border-[#F7C600]"
                />
                <div className="grid grid-cols-4 gap-1">
                  {[1000, 5000, 10000, 50000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => onStakeChange(v)}
                      className={`py-1 rounded text-[11px] font-mono tabular-nums font-bold border ${
                        stake === v
                          ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                          : 'bg-[#0A224E] border-[#1B4284] text-[#CBD5E1] hover:text-white'
                      }`}
                    >
                      {(v / 1000).toFixed(0)}k
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1 pt-2 border-t border-[#113168] text-xs">
                <div className="flex justify-between text-[#93B4E8]">
                  <span>{t.totalOdds}</span>
                  <span className="font-mono tabular-nums font-bold text-white">
                    {totalOdds.toFixed(2)}
                  </span>
                </div>
                {bonusPercent > 0 && (
                  <div className="flex justify-between text-[#4ADE80]">
                    <span>
                      {t.pigaBonus} (+{bonusPercent}%)
                    </span>
                    <span className="font-mono tabular-nums font-bold">
                      +{formatTZS(bonusAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-extrabold text-white pt-1">
                  <span>{t.potentialWin}</span>
                  <span className="font-mono tabular-nums text-[#F7C600]">
                    {formatTZS(totalPayout)}
                  </span>
                </div>
              </div>

              {stake < minBetStake && (
                <p className="text-[11px] font-semibold text-[#F87171]">
                  {language === 'sw'
                    ? `Kiwango cha chini cha dau ni ${formatTZS(minBetStake)}`
                    : `Minimum bet stake is ${formatTZS(minBetStake)}`}
                </p>
              )}

              {hasBlockedSelection && (
                <p className="text-[11px] font-semibold text-[#F87171]">
                  {language === 'sw'
                    ? 'Mechi moja au zaidi kwenye mkeka imeisha au imesimamishwa. Iondoe ili kuweka mkeka.'
                    : 'One or more matches on your slip are completed or suspended. Remove them to place bet.'}
                </p>
              )}

              <button
                type="button"
                disabled={
                  stake < minBetStake ||
                  submitting ||
                  Boolean(user?.suspended) ||
                  hasBlockedSelection
                }
                onClick={handleSubmit}
                className="w-full py-2.5 rounded bg-[#15803D] hover:bg-[#16A34A] disabled:opacity-50 text-white text-xs font-extrabold tracking-wide transition-colors"
              >
                {submitting
                  ? '...'
                  : user?.suspended
                  ? language === 'sw'
                    ? 'AKAUNTI IMESIMAMISHWA'
                    : 'ACCOUNT SUSPENDED'
                  : !user
                  ? t.signInToBet
                  : user.balance < totalStakeRequired
                  ? t.insufficientBalance
                  : t.placeBet}
              </button>
            </div>
          )}
        </>
      )}
    </aside>
  );
};
