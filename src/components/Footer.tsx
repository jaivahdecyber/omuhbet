import React from 'react';
import { Language, MainTab } from '../types/betting';
import { TRANSLATIONS } from '../data/i18n';

interface FooterProps {
  language: Language;
  onSelectTab: (tab: MainTab) => void;
  onOpenWallet: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  language,
  onSelectTab,
  onOpenWallet,
}) => {
  const t = TRANSLATIONS[language].footer;
  const nav = TRANSLATIONS[language].nav;

  return (
    <footer className="mt-10 border-t border-[#12336B] bg-[#04122B] text-[#93B4E8]">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-5 border-b border-[#0E2B5C]">
          <div className="space-y-1">
            <span className="font-display text-xl font-extrabold italic text-white">
              OMUH<span className="text-[#F7C600]">BET</span> Tanzania
            </span>
            <p className="text-xs text-[#7FA1D6]">{t.partners}</p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-bold">
            <button
              type="button"
              onClick={() => onSelectTab('sports')}
              className="hover:text-[#F7C600] transition-colors whitespace-nowrap"
            >
              {nav.sports}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('slots')}
              className="hover:text-[#F7C600] transition-colors whitespace-nowrap"
            >
              {nav.slots}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('live-casino')}
              className="hover:text-[#F7C600] transition-colors whitespace-nowrap"
            >
              {nav.liveCasino}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('skill-games')}
              className="hover:text-[#F7C600] transition-colors whitespace-nowrap"
            >
              {nav.skillGames}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('jackpot')}
              className="hover:text-[#F7C600] transition-colors whitespace-nowrap"
            >
              {nav.jackpot}
            </button>
            <button
              type="button"
              onClick={onOpenWallet}
              className="hover:text-[#F7C600] transition-colors whitespace-nowrap"
            >
              {nav.deposit}
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#7FA1D6]">
          <div className="space-y-1">
            <p className="text-[#CBD5E1]">{t.payments}</p>
            <p>{t.licensed}</p>
            <p>{t.responsible}</p>
          </div>
          <p className="font-mono tabular-nums text-[#93B4E8] shrink-0">
            18+ · GBT-TZ
          </p>
        </div>
      </div>
    </footer>
  );
};
