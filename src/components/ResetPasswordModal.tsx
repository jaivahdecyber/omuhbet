import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Language } from '../types/betting';

interface ResetPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
}

export const ResetPasswordModal: React.FC<ResetPasswordModalProps> = ({
  isOpen,
  onClose,
  language,
}) => {
  const [phone, setPhone] = useState('+255 ');
  const [sent, setSent] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setSent(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Reset Password"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm bg-[#0A224E] border border-[#1B4284] rounded-xl overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-[#143774] flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-white">
            {language === 'sw' ? 'Badili Nenosiri' : 'Reset Password'}
          </h2>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              onClose();
            }}
            aria-label="Close modal"
            className="p-1.5 rounded bg-[#071A3C] border border-[#1B4284] text-[#93B4E8] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-[#CBD5E1]">
            {language === 'sw'
              ? 'Weka namba yako ya simu (+255) kupokea namba ya uthibitisho kwa SMS.'
              : 'Enter your registered Tanzania mobile number (+255) to receive an SMS verification OTP.'}
          </p>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+255 754 202 880"
            className="w-full px-3 py-2.5 rounded bg-[#071A3C] border border-[#1B4284] font-mono text-sm text-white focus:outline-none focus:border-[#F7C600]"
          />

          {sent && (
            <p className="text-xs font-semibold text-[#4ADE80]">
              {language === 'sw'
                ? 'Ujumbe wa OTP umetumwa kwenye namba yako.'
                : 'Reset OTP sent via SMS! Check your phone.'}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-xs font-extrabold"
          >
            {language === 'sw' ? 'Tuma OTP' : 'Send Reset OTP'}
          </button>
        </form>
      </div>
    </div>
  );
};
