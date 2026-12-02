import React from 'react';
import {
  Clock,
  Dice5,
  Rocket,
  Shield,
  Sparkles,
  Trophy,
  Tv,
} from 'lucide-react';
import { Language, MainTab, PlatformSettings } from '../types/betting';

type ComingSoonSectionKey = 'slots' | 'live-casino' | 'skill-games' | 'poker';

interface ComingSoonViewProps {
  section: ComingSoonSectionKey;
  language: Language;
  settings: PlatformSettings;
  isAdmin: boolean;
  onNavigateTab: (tab: MainTab) => void;
}

const SECTION_META: Record<
  ComingSoonSectionKey,
  {
    titleEn: string;
    titleSw: string;
    descEn: string;
    descSw: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  slots: {
    titleEn: 'Slots & Jackpot Reels',
    titleSw: 'Slots na Jackpot Reels',
    descEn:
      'We are upgrading our Tanzania slot cabinets, Buy Bonus rounds, and progressive jackpots. Check back soon while Sportsbook remains live.',
    descSw:
      'Tunaboresha michezo ya Slots, raundi za Buy Bonus, na Jackpots. Rudi hivi punde huku Sportsbook ikiendelea hewani.',
    icon: Sparkles,
  },
  'live-casino': {
    titleEn: 'Live Casino Studio',
    titleSw: 'Kasino Mubashara',
    descEn:
      'VIP Lightning Roulette, Le Grande Blackjack, and live dealer tables are undergoing scheduled preparation and will launch shortly.',
    descSw:
      'Meza za VIP Lightning Roulette na Le Grande Blackjack zinaandaliwa na zitarejea hewani hivi punde.',
    icon: Tv,
  },
  'skill-games': {
    titleEn: 'Skill & Crash Games',
    titleSw: 'Michezo ya Ujuzi na Aviator',
    descEn:
      'Aviator, Serengeti Mines, and KiliJet Dice Hi-Lo are temporarily scheduled for upcoming release. Live sports betting continues uninterrupted.',
    descSw:
      'Aviator, Serengeti Mines, na KiliJet Dice Hi-Lo zitaanza kupatikana hivi karibuni. Kubashiri michezo kunaendelea kama kawaida.',
    icon: Rocket,
  },
  poker: {
    titleEn: "Casino Hold'em & Poker",
    titleSw: 'Meza za Poker',
    descEn:
      "Casino Hold'em tables and Tanzania poker tournaments are coming soon. Visit Sportsbook or Jackpot 13 in the meantime.",
    descSw:
      "Meza za Casino Hold'em na mashindano ya Poker yanakuja hivi karibuni. Endelea kubashiri Sportsbook au Jackpot 13.",
    icon: Dice5,
  },
};

export const ComingSoonView: React.FC<ComingSoonViewProps> = ({
  section,
  language,
  settings,
  isAdmin,
  onNavigateTab,
}) => {
  const meta = SECTION_META[section];
  const Icon = meta.icon;

  const availableOtherSections: { id: MainTab; label: string }[] = [];
  if (!settings.slotsComingSoon && section !== 'slots') {
    availableOtherSections.push({ id: 'slots', label: 'Slots' });
  }
  if (!settings.liveCasinoComingSoon && section !== 'live-casino') {
    availableOtherSections.push({
      id: 'live-casino',
      label: language === 'sw' ? 'Kasino Mubashara' : 'Live Casino',
    });
  }
  if (!settings.skillGamesComingSoon && section !== 'skill-games') {
    availableOtherSections.push({
      id: 'skill-games',
      label: language === 'sw' ? 'Michezo ya Ujuzi' : 'Skill Games',
    });
  }
  if (!settings.pokerComingSoon && section !== 'poker') {
    availableOtherSections.push({ id: 'poker', label: 'Poker' });
  }

  return (
    <section className="bg-[#071A3C] border border-[#143774] rounded-xl p-8 sm:p-12 text-center max-w-3xl mx-auto my-6 space-y-6">
      <div className="w-16 h-16 rounded-xl bg-[#0A224E] border border-[#F7C600]/60 flex items-center justify-center mx-auto text-[#F7C600]">
        <Icon className="w-8 h-8" />
      </div>

      <div className="space-y-2.5 max-w-xl mx-auto">
        <p className="text-xs font-bold text-[#F7C600] tracking-wide flex items-center justify-center gap-2">
          <Clock className="w-3.5 h-3.5" />
          <span>
            {language === 'sw'
              ? 'Inakuja Hivi Karibuni · OMUHBET Tanzania'
              : 'Coming Soon · OMUHBET Tanzania'}
          </span>
        </p>

        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white text-balance">
          {language === 'sw' ? meta.titleSw : meta.titleEn}
        </h1>

        <p className="text-sm text-[#CBD5E1] leading-relaxed">
          {language === 'sw' ? meta.descSw : meta.descEn}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => onNavigateTab('sports')}
          className="px-6 py-3 rounded-lg bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-xs font-extrabold whitespace-nowrap transition-colors"
        >
          {language === 'sw' ? 'Rudi Kwenye Sportsbook' : 'Go to Live Sportsbook'}
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('jackpot')}
          className="inline-flex items-center gap-1.5 px-5 py-3 rounded-lg bg-[#0A224E] border border-[#1B4284] hover:border-[#F7C600] text-white text-xs font-bold whitespace-nowrap transition-colors"
        >
          <Trophy className="w-3.5 h-3.5 text-[#F7C600]" />
          <span>{language === 'sw' ? 'Cheza Jackpot 13' : 'Play 13-Match Jackpot'}</span>
        </button>

        {availableOtherSections.map((alt) => (
          <button
            key={alt.id}
            type="button"
            onClick={() => onNavigateTab(alt.id)}
            className="px-4 py-3 rounded-lg bg-[#0A224E] border border-[#1B4284] hover:border-[#F7C600] text-[#CBD5E1] hover:text-white text-xs font-bold whitespace-nowrap transition-colors"
          >
            {alt.label}
          </button>
        ))}

        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigateTab('admin')}
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg bg-[#0E2B5C] border border-[#F7C600]/60 hover:bg-[#143975] text-[#F7C600] text-xs font-extrabold whitespace-nowrap transition-colors"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>
              {language === 'sw' ? 'Fungua Mipangilio ya Admin' : 'Manage in Admin'}
            </span>
          </button>
        )}
      </div>
    </section>
  );
};
