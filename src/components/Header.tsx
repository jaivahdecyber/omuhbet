import React, { useState } from 'react';
import { Calendar, Gift, Shield, Smile, User } from 'lucide-react';
import { Language, MainTab, UserAccount } from '../types/betting';
import { TRANSLATIONS } from '../data/i18n';
import { formatTZS } from '../data/sportsData';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  language: Language;
  onToggleLanguage: () => void;
  user: UserAccount | null;
  isAdmin: boolean;
  isSuperAdmin?: boolean;
  authReady: boolean;
  onQuickGoogleSignIn: (pendingPhone: string) => Promise<void>;
  onOpenAuthModal: () => void;
  onOpenWallet: () => void;
  onOpenPigaBonus: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  language,
  onToggleLanguage,
  user,
  isAdmin,
  isSuperAdmin = false,
  authReady,
  onQuickGoogleSignIn,
  onOpenAuthModal,
  onOpenWallet,
  onOpenPigaBonus,
}) => {
  const t = TRANSLATIONS[language].nav;
  const [phoneInput, setPhoneInput] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [showClockTime, setShowClockTime] = useState(false);

  const navItems: { id: MainTab; label: string }[] = [
    { id: 'sports', label: t.sports },
    { id: 'slots', label: t.slots },
    { id: 'live-casino', label: t.liveCasino },
    { id: 'skill-games', label: t.skillGames },
    { id: 'poker', label: t.poker },
    { id: 'jackpot', label: t.jackpot },
  ];

  const handleHeaderSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSigningIn(true);
    try {
      const formattedPhone = phoneInput.trim()
        ? phoneInput.trim().startsWith('+')
          ? phoneInput.trim()
          : `+255 ${phoneInput.trim()}`
        : '';
      await onQuickGoogleSignIn(formattedPhone);
    } catch {
      onOpenAuthModal();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#071A3C] border-b border-[#113168]">
      {/* Row 1: Brand + Real Firebase Auth Controls / Wallet + Date + Profile + Flag */}
      <div className="max-w-[1440px] mx-auto px-3 lg:px-5 py-2 flex flex-wrap items-center justify-between gap-3 border-b border-[#0E2B5C]">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('sports')}
          className="font-display text-2xl sm:text-[26px] font-extrabold italic tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-0.5 focus-visible:outline-2 focus-visible:outline-[#F7C600] rounded"
        >
          <span>OMUH</span>
          <span className="text-[#F7C600]">BET</span>
        </button>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2 ml-auto">
          {!authReady ? (
            <span className="text-xs text-[#93B4E8] px-3">Loading account...</span>
          ) : !user ? (
            <form
              onSubmit={handleHeaderSignIn}
              className="flex flex-wrap items-center gap-1.5"
            >
              {/* CODE: 255 */}
              <button
                type="button"
                onClick={() => setPhoneInput((p) => p || '754 202 880')}
                title="Tanzania Country Code +255"
                className="h-8 px-2 rounded bg-[#F7C600] text-[#061838] text-[10px] font-extrabold leading-tight flex flex-col items-center justify-center shrink-0"
              >
                <span>CODE:</span>
                <span>255</span>
              </button>

              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="e.g 754 202880 (optional)"
                aria-label="Mobile money phone number"
                className="h-8 w-36 sm:w-40 px-2.5 rounded bg-[#0E2B5C] border border-[#1B4284] text-xs text-white placeholder:text-[#7FA1D6] focus:outline-none focus:border-[#F7C600]"
              />

              <button
                type="submit"
                disabled={signingIn}
                className="h-8 px-3.5 rounded bg-[#15803D] hover:bg-[#16A34A] disabled:opacity-60 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                {signingIn ? '...' : `${t.signIn} (Google)`}
              </button>

              <button
                type="button"
                onClick={onOpenAuthModal}
                className="h-8 px-3.5 rounded bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors"
              >
                {t.register}
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex flex-col items-end leading-tight pr-1">
                <span className="text-[10px] text-[#93B4E8] truncate max-w-[160px]">
                  {user.name} · {user.phone || user.email}
                </span>
                <span className="font-mono tabular-nums text-xs font-bold text-[#F7C600]">
                  {formatTZS(user.balance)}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenWallet}
                className="h-8 px-3.5 rounded bg-[#15803D] hover:bg-[#16A34A] text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                {t.deposit}
              </button>
            </div>
          )}

          {/* Date / Time Badge */}
          <button
            type="button"
            onClick={() => setShowClockTime((v) => !v)}
            title="Toggle EAT Date / Time"
            className="hidden md:inline-flex h-8 px-2.5 rounded bg-[#0E2B5C] border border-[#1B4284] items-center gap-1.5 text-[11px] font-mono tabular-nums text-white hover:border-[#F7C600] whitespace-nowrap shrink-0"
          >
            <Calendar className="w-3 h-3 text-[#93B4E8]" />
            <span>{showClockTime ? '19:02 EAT' : '01.12.2026'}</span>
          </button>

          {/* Profile Icon */}
          <button
            type="button"
            onClick={user ? onOpenWallet : onOpenAuthModal}
            aria-label="Account profile"
            className="h-8 w-8 rounded bg-[#0E2B5C] border border-[#1B4284] flex items-center justify-center text-white hover:border-[#F7C600] shrink-0"
          >
            <User className="w-4 h-4" />
          </button>

          {/* PWA Install App Button (auto-hides when installed standalone) */}
          <PWAInstallButton language={language} />

          {/* Language Switcher EN / SW */}
          <button
            type="button"
            onClick={onToggleLanguage}
            title={language === 'en' ? 'Switch to Swahili' : 'Switch to English'}
            className="h-8 px-2.5 rounded bg-[#0E2B5C] border border-[#1B4284] hover:border-[#F7C600] text-xs font-bold text-white whitespace-nowrap shrink-0 transition-colors"
          >
            {language === 'en' ? '🇬🇧 EN' : '🇹🇿 SW'}
          </button>
        </div>
      </div>

      {/* Row 2: Product Sub-Navigation Bar */}
      <div className="bg-[#0A224E]">
        <div className="max-w-[1440px] mx-auto px-3 lg:px-5 h-11 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onOpenPigaBonus}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0E2B5C] border border-[#1B4284] hover:border-[#F7C600] text-xs font-bold text-white whitespace-nowrap shrink-0 transition-colors"
          >
            <Gift className="w-3.5 h-3.5 text-[#F7C600]" />
            <span>{t.pigaBonus}</span>
          </button>

          <nav
            aria-label="Product navigation"
            className="min-w-0 flex-1 flex items-center gap-4 lg:gap-7 h-full overflow-x-auto"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative h-full px-1 text-xs font-extrabold tracking-wide whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#F7C600]'
                      : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#F7C600]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onSelectTab('admin')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-extrabold whitespace-nowrap shrink-0 border transition-colors ${
                  activeTab === 'admin'
                    ? 'bg-[#F7C600] border-[#F7C600] text-[#061838]'
                    : 'bg-[#0E2B5C] border-[#F7C600]/80 text-[#F7C600] hover:bg-[#143975]'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>
                  {isSuperAdmin
                    ? language === 'sw'
                      ? 'SUPER ADMIN'
                      : 'SUPER ADMIN'
                    : language === 'sw'
                    ? 'UTAWALA'
                    : 'ADMIN'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onSelectTab('mybets')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'mybets'
                  ? 'bg-[#FFE04D] text-[#061838]'
                  : 'bg-[#F7C600] hover:bg-[#FFD426] text-[#061838]'
              }`}
            >
              <Smile className="w-3.5 h-3.5" />
              <span>{t.myBets}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
