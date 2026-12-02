import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Language } from '../types/betting';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  initialPhone?: string;
  onGoogleSignIn: (pendingPhone: string) => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  language,
  initialPhone = '',
  onGoogleSignIn,
}) => {
  const [phone, setPhone] = useState(initialPhone || '+255 ');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleGoogleClick = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      await onGoogleSignIn(phone.trim() === '+255' ? '' : phone.trim());
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg(
          language === 'sw'
            ? 'Dirisha la kuingia lilifungwa kabla ya kukamilika.'
            : 'Sign-in popup was closed before completing.'
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in or Register"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-md bg-[#0A224E] border border-[#1B4284] rounded-xl overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-[#143774] flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">
            {language === 'sw'
              ? 'Ingia au Sajili OMUHBET'
              : 'Sign In / Register'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded bg-[#071A3C] border border-[#1B4284] text-[#93B4E8] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-xs text-[#CBD5E1] leading-relaxed">
            {language === 'sw'
              ? 'Tumia akaunti yako ya Google kuhifadhi salio lako la TZS, mikeka yako, na miamala kwenye wingu.'
              : 'Sign in securely with Google Authentication to persist your TZS wallet, placed bets, booking codes, and transaction history across sessions.'}
          </p>

          <div className="space-y-1.5">
            <label
              htmlFor="auth-tz-phone"
              className="block text-xs font-semibold text-[#93B4E8]"
            >
              {language === 'sw'
                ? 'Namba ya Malipo ya Simu (+255) — Hiari'
                : 'Tanzania Mobile Money Number (+255) — Optional'}
            </label>
            <input
              id="auth-tz-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+255 754 202 880"
              className="w-full px-3 py-2.5 rounded bg-[#071A3C] border border-[#1B4284] font-mono text-sm text-white placeholder:text-[#7FA1D6] focus:outline-none focus:border-[#F7C600]"
            />
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-[#F87171]">{errorMsg}</p>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleClick}
            className="w-full py-3 px-4 rounded-md bg-[#F7C600] hover:bg-[#FFD426] disabled:opacity-60 text-[#061838] text-sm font-extrabold flex items-center justify-center gap-2.5 transition-colors"
          >
            <svg
              aria-hidden="true"
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M21.35 11.1H12v2.98h5.35c-.46 2.38-2.52 3.92-5.35 3.92a6 6 0 1 1 3.84-10.61l2.24-2.24A9.2 9.2 0 0 0 12 2.8a9.2 9.2 0 1 0 0 18.4c5.32 0 8.84-3.74 8.84-9.02 0-.62-.07-1.08-.19-1.08Z" />
            </svg>
            <span>
              {loading
                ? language === 'sw'
                  ? 'Inaingia...'
                  : 'Signing in...'
                : language === 'sw'
                ? 'Endelea na Google'
                : 'Continue with Google'}
            </span>
          </button>

          <p className="text-[11px] text-[#93B4E8] leading-relaxed">
            {language === 'sw'
              ? 'Akaunti mpya zinaanza na salio la TZS 0. Weka pesa halisi kupitia M-Pesa, Mixx by Yas, Airtel Money au HaloPesa ili kuanza kubashiri.'
              : 'New accounts start with a TZS 0 wallet balance. Deposit real TZS via M-Pesa, Mixx by Yas, Airtel Money, or HaloPesa to start betting.'}
          </p>
        </div>
      </div>
    </div>
  );
};
