import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LogOut,
  RefreshCw,
  Smartphone,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  HarakaPayCollectResponse,
  Language,
  MobileMoneyProvider,
  PendingDepositRecord,
  PlatformSettings,
  UserAccount,
  WalletTransaction,
} from '../types/betting';
import { TRANSLATIONS } from '../data/i18n';
import { formatTZS } from '../data/sportsData';

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  user: UserAccount;
  settings: PlatformSettings;
  transactions: WalletTransaction[];
  pendingDeposits: PendingDepositRecord[];
  onInitiateDeposit: (
    amount: number,
    provider: MobileMoneyProvider,
    phone: string
  ) => Promise<HarakaPayCollectResponse>;
  onCheckDepositStatus: (orderId: string) => Promise<{
    status: 'pending' | 'completed' | 'failed' | 'error';
    amount?: number;
    message?: string;
  }>;
  onDismissPendingDeposit: (orderId: string) => Promise<void>;
  onWithdraw: (
    amount: number,
    provider: MobileMoneyProvider,
    phone: string
  ) => Promise<boolean>;
  onSignOut: () => void;
}

const PROVIDERS: {
  id: MobileMoneyProvider;
  label: string;
}[] = [
  { id: 'mpesa', label: 'Vodacom M-Pesa' },
  { id: 'tigopesa', label: 'Yas Tigo Pesa' },
  { id: 'airtel', label: 'Airtel Money' },
  { id: 'halopesa', label: 'HaloPesa' },
];

interface ActiveUssdOrder {
  orderId: string;
  amount: number;
  netAmount?: number;
  fee?: number;
  phone: string;
  provider: MobileMoneyProvider;
  message?: string;
}

export const WalletModal: React.FC<WalletModalProps> = ({
  isOpen,
  onClose,
  language,
  user,
  settings,
  transactions,
  pendingDeposits,
  onInitiateDeposit,
  onCheckDepositStatus,
  onDismissPendingDeposit,
  onWithdraw,
  onSignOut,
}) => {
  const t = TRANSLATIONS[language].wallet;
  const [tab, setTab] = useState<'deposit' | 'withdraw' | 'history'>('deposit');
  const [provider, setProvider] = useState<MobileMoneyProvider>('mpesa');
  const [phone, setPhone] = useState(user.phone || '+255 ');
  const [amount, setAmount] = useState(Math.max(10000, settings.minDeposit));
  const [submitting, setSubmitting] = useState(false);
  const [checkingOrderId, setCheckingOrderId] = useState<string | null>(null);
  const [activeOrder, setActiveOrder] = useState<ActiveUssdOrder | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );

  useEffect(() => {
    if (user.phone) {
      setPhone(user.phone);
    }
  }, [user.phone]);

  useEffect(() => {
    setAmount((prev) => {
      if (tab === 'deposit') {
        return Math.min(settings.maxDeposit, Math.max(settings.minDeposit, prev));
      }
      return Math.max(settings.minWithdraw, prev);
    });
  }, [tab, settings.minDeposit, settings.maxDeposit, settings.minWithdraw]);

  // Sync activeOrder with real-time Firestore pendingDeposits updates
  useEffect(() => {
    if (!activeOrder) return;
    const match = pendingDeposits.find((d) => d.orderId === activeOrder.orderId);
    if (!match) return;

    if (match.status === 'completed') {
      setFeedback({
        type: 'ok',
        msg:
          language === 'sw'
            ? `Malipo ya HarakaPay (${match.orderId}) yamekamilika! ${formatTZS(match.amount)} imeongezwa kwenye pochi.`
            : `HarakaPay USSD confirmed (${match.orderId})! ${formatTZS(match.amount)} credited to your wallet.`,
      });
      setActiveOrder(null);
    } else if (match.status === 'failed') {
      setFeedback({
        type: 'err',
        msg:
          language === 'sw'
            ? `Malipo (${match.orderId}) hayakukamilika au yalikatishwa.`
            : `USSD payment (${match.orderId}) was cancelled or failed on mobile money.`,
      });
      setActiveOrder(null);
    }
  }, [pendingDeposits, activeOrder, language]);

  if (!isOpen) return null;

  const handleManualStatusCheck = async (orderId: string) => {
    setCheckingOrderId(orderId);
    try {
      const res = await onCheckDepositStatus(orderId);
      if (res.status === 'completed') {
        setFeedback({
          type: 'ok',
          msg:
            language === 'sw'
              ? `Malipo yamekamilika! ${formatTZS(res.amount ?? 0)} imeongezwa.`
              : `Payment confirmed! ${formatTZS(res.amount ?? 0)} credited to your wallet.`,
        });
        if (activeOrder?.orderId === orderId) {
          setActiveOrder(null);
        }
      } else if (res.status === 'failed') {
        setFeedback({
          type: 'err',
          msg:
            res.message ||
            (language === 'sw'
              ? 'Malipo yalikatishwa au kushindwa.'
              : 'USSD payment was cancelled or failed.'),
        });
        if (activeOrder?.orderId === orderId) {
          setActiveOrder(null);
        }
      } else if (res.status === 'error') {
        setFeedback({
          type: 'err',
          msg: res.message || 'Unable to verify HarakaPay status.',
        });
      } else {
        setFeedback({
          type: 'ok',
          msg:
            language === 'sw'
              ? 'Bado tunasubiri uthibitisho wa PIN kwenye simu yako...'
              : 'Still awaiting USSD PIN confirmation on your phone...',
        });
      }
    } finally {
      setCheckingOrderId(null);
    }
  };

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (user.suspended) {
      setFeedback({
        type: 'err',
        msg:
          language === 'sw'
            ? 'Akaunti yako imesimamishwa na msimamizi.'
            : 'Your account is suspended by platform administration.',
      });
      return;
    }

    const cleanPhone = phone.trim();
    if (!cleanPhone || cleanPhone.length < 9) {
      setFeedback({
        type: 'err',
        msg:
          language === 'sw'
            ? 'Ingiza namba sahihi ya simu (mfano: 0712345678 au +255712345678).'
            : 'Please enter a valid Tanzania mobile number (e.g. 0712345678 or +255712345678).',
      });
      return;
    }

    if (tab === 'deposit') {
      if (amount < settings.minDeposit) {
        setFeedback({
          type: 'err',
          msg:
            language === 'sw'
              ? `Kiwango cha chini cha kuweka ni ${formatTZS(settings.minDeposit)}`
              : `Minimum deposit is ${formatTZS(settings.minDeposit)}`,
        });
        return;
      }
      if (amount > settings.maxDeposit) {
        setFeedback({
          type: 'err',
          msg:
            language === 'sw'
              ? `Kiwango cha juu cha kuweka ni ${formatTZS(settings.maxDeposit)}`
              : `Maximum single deposit is ${formatTZS(settings.maxDeposit)}`,
        });
        return;
      }

      setSubmitting(true);
      try {
        const res = await onInitiateDeposit(amount, provider, cleanPhone);
        if (!res.success || !res.order_id) {
          setFeedback({
            type: 'err',
            msg:
              res.error ||
              (language === 'sw'
                ? 'Imeshindikana kutuma ombi la HarakaPay USSD.'
                : 'Failed to send HarakaPay USSD push request.'),
          });
        } else {
          setActiveOrder({
            orderId: res.order_id,
            amount: Number(res.amount ?? amount),
            netAmount: res.net_amount,
            fee: res.fee,
            phone: cleanPhone,
            provider,
            message: res.message,
          });
          setFeedback({
            type: 'ok',
            msg:
              language === 'sw'
                ? `Ombi la USSD limetumwa kwenda ${cleanPhone}. Thibitisha PIN yako.`
                : `USSD push sent to ${cleanPhone}. Enter your mobile money PIN to complete.`,
          });
        }
      } finally {
        setSubmitting(false);
      }
    } else if (tab === 'withdraw') {
      if (amount < settings.minWithdraw) {
        setFeedback({
          type: 'err',
          msg:
            language === 'sw'
              ? `Kiwango cha chini cha kutoa ni ${formatTZS(settings.minWithdraw)}`
              : `Minimum withdrawal is ${formatTZS(settings.minWithdraw)}`,
        });
        return;
      }

      setSubmitting(true);
      try {
        const ok = await onWithdraw(amount, provider, cleanPhone);
        if (!ok) {
          setFeedback({
            type: 'err',
            msg: language === 'sw' ? 'Salio halitoshi.' : 'Insufficient wallet balance.',
          });
        } else {
          setFeedback({
            type: 'ok',
            msg:
              language === 'sw'
                ? `${formatTZS(amount)} imetumwa kwenda ${cleanPhone}.`
                : `${formatTZS(amount)} sent instantly to ${cleanPhone}.`,
          });
        }
      } finally {
        setSubmitting(false);
      }
    }
  };

  const activeMin =
    tab === 'deposit' ? settings.minDeposit : settings.minWithdraw;

  const unfinishedOrders = pendingDeposits.filter(
    (d) =>
      (d.status === 'pending' || d.status === 'failed') &&
      d.orderId !== activeOrder?.orderId
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.depositTitle}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-[#071A3C] border border-[#1B4284] rounded-xl shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#113168] flex items-center justify-between bg-[#0A224E]">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              {t.depositTitle}
            </h2>
            <p className="text-xs text-[#93B4E8] font-mono tabular-nums">
              {user.name} · {formatTZS(user.balance)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onSignOut();
                onClose();
              }}
              aria-label="Sign out"
              className="p-2 rounded bg-[#071A3C] border border-[#1B4284] text-[#93B4E8] hover:text-[#EF4444] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded bg-[#071A3C] border border-[#1B4284] text-[#93B4E8] hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-3 p-1 rounded-lg bg-[#061838] border border-[#113168]">
            {(
              [
                { id: 'deposit', label: t.depositTab },
                { id: 'withdraw', label: t.withdrawTab },
                { id: 'history', label: t.historyTab },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setFeedback(null);
                }}
                className={`py-2 rounded text-xs font-bold transition-colors ${
                  tab === item.id
                    ? 'bg-[#F7C600] text-[#061838]'
                    : 'text-[#93B4E8] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'history' ? (
          <div className="p-6 space-y-3 max-h-80 overflow-y-auto">
            <p className="text-xs font-semibold text-[#93B4E8]">{t.recentTx}</p>
            {transactions.length === 0 ? (
              <p className="text-xs text-[#93B4E8] py-6 text-center">
                {language === 'sw' ? 'Hakuna miamala bado.' : 'No transactions yet.'}
              </p>
            ) : (
              <div className="divide-y divide-[#113168]">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-2.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white capitalize">
                        {tx.type} {tx.provider ? `(${tx.provider})` : ''}
                      </p>
                      <p className="text-[#93B4E8] font-mono">
                        {tx.reference} · {tx.timestamp}
                      </p>
                    </div>
                    <span
                      className={`font-mono tabular-nums font-bold ${
                        tx.type === 'deposit' || tx.type === 'win' || tx.type === 'cashout'
                          ? 'text-[#22C55E]'
                          : 'text-[#CBD5E1]'
                      }`}
                    >
                      {tx.type === 'deposit' || tx.type === 'win' || tx.type === 'cashout'
                        ? '+'
                        : '-'}
                      {formatTZS(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="p-6 space-y-4">
            {/* Active HarakaPay USSD Push Waiting Card */}
            {tab === 'deposit' && activeOrder && (
              <div className="rounded-lg border border-[#F7C600]/60 bg-[#0A224E] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-5 h-5 text-[#F7C600] animate-pulse shrink-0" />
                    <div>
                      <p className="text-xs font-extrabold text-white">
                        {language === 'sw'
                          ? 'Thibitisha Malipo ya USSD Kwenye Simu'
                          : 'Confirm HarakaPay USSD Push on Phone'}
                      </p>
                      <p className="text-[11px] text-[#93B4E8]">
                        {language === 'sw'
                          ? 'Ingiza namba yako ya siri (PIN) kukamilisha.'
                          : 'Check your phone screen and enter your Mobile Money PIN.'}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F7C600]/20 text-[#F7C600] font-mono text-[10px] font-bold">
                    <Clock className="w-3 h-3" />
                    PENDING
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-[#061838] rounded p-2.5 border border-[#113168]">
                  <div>
                    <p className="text-[10px] text-[#93B4E8]">Order ID</p>
                    <p className="font-mono font-bold text-white">{activeOrder.orderId}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#93B4E8]">Phone</p>
                    <p className="font-mono font-bold text-white">{activeOrder.phone}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#93B4E8]">Deposit Amount</p>
                    <p className="font-mono font-bold text-[#F7C600]">
                      {formatTZS(activeOrder.amount)}
                    </p>
                  </div>
                  {typeof activeOrder.fee === 'number' && (
                    <div>
                      <p className="text-[10px] text-[#93B4E8]">Gateway Fee / Net</p>
                      <p className="font-mono text-[#CBD5E1]">
                        {formatTZS(activeOrder.fee)} /{' '}
                        {formatTZS(activeOrder.netAmount ?? activeOrder.amount - activeOrder.fee)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={checkingOrderId === activeOrder.orderId}
                    onClick={() => handleManualStatusCheck(activeOrder.orderId)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-[#F7C600] hover:bg-[#FFD426] disabled:opacity-60 text-[#061838] text-xs font-extrabold"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        checkingOrderId === activeOrder.orderId ? 'animate-spin' : ''
                      }`}
                    />
                    <span>
                      {checkingOrderId === activeOrder.orderId
                        ? 'Checking...'
                        : language === 'sw'
                        ? 'Angalia Hali Sasa'
                        : 'Check Status Now'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveOrder(null)}
                    className="py-2 px-3 rounded bg-[#061838] border border-[#1B4284] text-xs font-semibold text-[#CBD5E1] hover:text-white"
                  >
                    {language === 'sw' ? 'Ombi Jipya' : 'New Deposit'}
                  </button>
                </div>
              </div>
            )}

            {/* Existing Unfinished / Failed USSD Orders from Firestore */}
            {tab === 'deposit' && unfinishedOrders.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[#93B4E8]">
                  {language === 'sw'
                    ? 'Maombi ya USSD Yanayosubiri'
                    : 'Recent HarakaPay USSD Requests'}
                </p>
                {unfinishedOrders.slice(0, 3).map((ord) => (
                  <div
                    key={ord.orderId}
                    className="rounded-lg border border-[#1B4284] bg-[#061838] px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-mono font-bold text-white truncate">
                        {ord.orderId} · {formatTZS(ord.amount)}
                      </p>
                      <p className="text-[11px] text-[#93B4E8]">
                        {ord.phone} ·{' '}
                        <span
                          className={
                            ord.status === 'failed'
                              ? 'text-[#EF4444] font-bold'
                              : 'text-[#F7C600] font-bold'
                          }
                        >
                          {ord.status.toUpperCase()}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {ord.status === 'pending' && (
                        <button
                          type="button"
                          disabled={checkingOrderId === ord.orderId}
                          onClick={() => handleManualStatusCheck(ord.orderId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#0E2B5C] border border-[#F7C600]/60 text-[#F7C600] text-[11px] font-bold"
                        >
                          <RefreshCw
                            className={`w-3 h-3 ${
                              checkingOrderId === ord.orderId ? 'animate-spin' : ''
                            }`}
                          />
                          <span>Verify</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDismissPendingDeposit(ord.orderId)}
                        aria-label={`Dismiss ${ord.orderId}`}
                        className="p-1.5 rounded bg-[#0A224E] border border-[#1B4284] text-[#93B4E8] hover:text-[#EF4444]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(!activeOrder || tab === 'withdraw') && (
              <form onSubmit={handleAction} className="space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#93B4E8]">
                    {t.selectProvider}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {PROVIDERS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setProvider(p.id)}
                        className={`px-3 py-2.5 rounded-md border text-xs font-bold text-left transition-colors ${
                          provider === p.id
                            ? 'bg-[#0E2B5C] border-[#F7C600] text-white'
                            : 'bg-[#061838] border-[#1B4284] text-[#93B4E8] hover:text-white'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="wallet-phone"
                    className="block text-xs font-medium text-[#93B4E8]"
                  >
                    {t.phoneLabel}
                  </label>
                  <input
                    id="wallet-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0712345678 or +255712345678"
                    className="w-full px-3 py-2.5 rounded bg-[#061838] border border-[#1B4284] font-mono text-sm text-white focus:outline-none focus:border-[#F7C600]"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="wallet-amount"
                      className="font-medium text-[#93B4E8]"
                    >
                      {t.amountLabel}
                    </label>
                    <span className="font-mono text-[11px] text-[#F7C600]">
                      {tab === 'deposit'
                        ? `Min ${formatTZS(settings.minDeposit)} · Max ${formatTZS(settings.maxDeposit)}`
                        : `Min ${formatTZS(settings.minWithdraw)}`}
                    </span>
                  </div>
                  <input
                    id="wallet-amount"
                    type="number"
                    min={activeMin}
                    max={tab === 'deposit' ? settings.maxDeposit : undefined}
                    step={500}
                    required
                    value={amount}
                    onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2.5 rounded bg-[#061838] border border-[#1B4284] font-mono tabular-nums text-sm font-bold text-white focus:outline-none focus:border-[#F7C600]"
                  />
                  <div className="grid grid-cols-4 gap-2">
                    {[5000, 10000, 25000, 100000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setAmount(v)}
                        className="py-1.5 rounded border border-[#1B4284] bg-[#061838] font-mono tabular-nums text-xs text-[#CBD5E1] hover:border-[#F7C600]/60"
                      >
                        {(v / 1000).toFixed(0)}k
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || Boolean(user.suspended)}
                  className="w-full py-3 rounded-md bg-[#F7C600] hover:bg-[#FFD426] disabled:opacity-50 text-[#061838] text-sm font-extrabold transition-colors"
                >
                  {submitting
                    ? language === 'sw'
                      ? 'Inatuma ombi...'
                      : 'Sending USSD Push...'
                    : tab === 'deposit'
                    ? t.confirmDeposit
                    : t.confirmWithdraw}
                </button>

                <p className="text-[11px] text-[#93B4E8] text-center">
                  {t.instantNote}
                </p>
              </form>
            )}

            {feedback && (
              <div
                className={`rounded-md px-3 py-2.5 border text-xs font-semibold flex items-start gap-2 ${
                  feedback.type === 'ok'
                    ? 'bg-[#15803D]/20 border-[#22C55E]/40 text-[#4ADE80]'
                    : 'bg-[#4B0B24] border-[#EF4444]/50 text-[#FCA5A5]'
                }`}
              >
                {feedback.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.msg}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

