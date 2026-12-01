import React from 'react';
import { Gift, X } from 'lucide-react';
import { Language } from '../types/betting';

interface PigaBonusModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  weeklyCashbackPercent: number;
  pigaBonusMaxPercent: number;
}

export const PigaBonusModal: React.FC<PigaBonusModalProps> = ({
  isOpen,
  onClose,
  language,
  weeklyCashbackPercent,
  pigaBonusMaxPercent,
}) => {
  if (!isOpen) return null;

  const tiers = [
    { legs: '3 Legs', bonus: '+5%' },
    { legs: '4 Legs', bonus: '+10%' },
    { legs: '5 Legs', bonus: '+15%' },
    { legs: '6 Legs', bonus: '+20%' },
    { legs: '7 Legs', bonus: '+25%' },
    { legs: '8–11 Legs', bonus: '+35% to +50%' },
    { legs: '12+ Legs', bonus: `+100% to +${pigaBonusMaxPercent}%` },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PigaBonus Rules"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-md bg-[#0A224E] border border-[#1B4284] rounded-xl overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-[#143774] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-[#F7C600]" />
            <h2 className="font-display text-2xl font-bold text-white">
              PigaBonus &amp; {weeklyCashbackPercent}% Weekly Cashback
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded bg-[#071A3C] border border-[#1B4284] text-[#93B4E8] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-[#CBD5E1]">
          <p className="leading-relaxed">
            {language === 'sw'
              ? `Ongeza mechi 3 au zaidi kwenye mkeka wako upate nyongeza ya ushindi hadi ${pigaBonusMaxPercent}%, pamoja na Freebet ya ${weeklyCashbackPercent}% kila Jumatatu.`
              : `Combine 3 or more selections (odds 1.20+ each) to receive automatic accumulator win boosts up to +${pigaBonusMaxPercent}%, plus ${weeklyCashbackPercent}% Weekly Sportsbook Cashback every Monday.`}
          </p>

          <div className="rounded-lg border border-[#1B4284] bg-[#071A3C] divide-y divide-[#113168]">
            {tiers.map((row) => (
              <div
                key={row.legs}
                className="px-4 py-2.5 flex items-center justify-between"
              >
                <span className="font-semibold text-white">{row.legs}</span>
                <span className="font-mono tabular-nums font-bold text-[#F7C600]">
                  {row.bonus}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] font-extrabold text-xs"
          >
            {language === 'sw' ? 'Sawa, Anza Kubeti' : 'Got It — Start Building Slip'}
          </button>
        </div>
      </div>
    </div>
  );
};
