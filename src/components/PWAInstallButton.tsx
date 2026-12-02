import React, { useState } from 'react';
import { Download, Share2, Smartphone, X } from 'lucide-react';
import { Language } from '../types/betting';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  language: Language;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Automatically suppress button if running in installed standalone mode
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title={
          language === 'sw'
            ? 'Weka OMUHBET kwenye simu yako'
            : 'Install OMUHBET App'
        }
        className="h-8 px-2.5 rounded bg-[#0E2B5C] border border-[#F7C600]/60 hover:border-[#F7C600] hover:bg-[#143975] text-[#F7C600] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">
          {language === 'sw' ? 'Weka App' : 'Install App'}
        </span>
      </button>

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install OMUHBET App"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm bg-[#0A224E] border border-[#1B4284] rounded-xl overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-[#143774] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-[#F7C600]" />
                <h3 className="font-display text-xl font-bold text-white">
                  {language === 'sw'
                    ? 'Weka App ya OMUHBET'
                    : 'Install OMUHBET App'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install guide"
                className="p-1.5 rounded bg-[#071A3C] border border-[#1B4284] text-[#93B4E8] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-[#CBD5E1] leading-relaxed">
              {isIOS ? (
                <div className="space-y-3">
                  <p className="font-semibold text-white">
                    {language === 'sw'
                      ? 'Fuata hatua hizi kwenye Safari (iPhone / iPad):'
                      : 'Install on your iPhone / iPad in Safari:'}
                  </p>
                  <ol className="space-y-2 list-decimal list-inside">
                    <li>
                      {language === 'sw' ? (
                        <>
                          Bofya kitufe cha <strong>Share</strong>{' '}
                          <Share2 className="inline w-3.5 h-3.5 text-[#F7C600]" />{' '}
                          chini au juu kwenye Safari.
                        </>
                      ) : (
                        <>
                          Tap the <strong>Share</strong>{' '}
                          <Share2 className="inline w-3.5 h-3.5 text-[#F7C600]" />{' '}
                          button in Safari.
                        </>
                      )}
                    </li>
                    <li>
                      {language === 'sw' ? (
                        <>
                          Shuka chini kisha bofya{' '}
                          <strong>Add to Home Screen</strong>.
                        </>
                      ) : (
                        <>
                          Scroll down and tap{' '}
                          <strong>Add to Home Screen</strong>.
                        </>
                      )}
                    </li>
                    <li>
                      {language === 'sw' ? (
                        <>
                          Bofya <strong>Add</strong> kuthibitisha.
                        </>
                      ) : (
                        <>
                          Tap <strong>Add</strong> to launch OMUHBET like a
                          native app.
                        </>
                      )}
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="font-semibold text-white">
                    {language === 'sw'
                      ? 'Weka OMUHBET kwenye Android au Kompyuta:'
                      : 'Add OMUHBET to your Home Screen:'}
                  </p>
                  <ol className="space-y-2 list-decimal list-inside">
                    <li>
                      {language === 'sw'
                        ? 'Fungua menyu ya kivinjari chako (⋮ au ikoni ya kusakinisha juu kulia).'
                        : 'Open your browser menu (⋮ on Android Chrome or install icon in the address bar).'}
                    </li>
                    <li>
                      {language === 'sw' ? (
                        <>
                          Chagua <strong>Install app</strong> au{' '}
                          <strong>Add to Home screen</strong>.
                        </>
                      ) : (
                        <>
                          Select <strong>Install app</strong> or{' '}
                          <strong>Add to Home screen</strong>.
                        </>
                      )}
                    </li>
                  </ol>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full py-2.5 rounded-md bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-xs font-extrabold"
              >
                {language === 'sw' ? 'Sawa, Nimeelewa' : 'Got It'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC<{ language: Language }> = ({
  language,
}) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#D97706] px-3.5 py-2 text-xs font-bold text-white shadow-xl border border-[#FBBF24]/50">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      <span>
        {language === 'sw'
          ? 'Huna Mtandao — Unaona data iliyohifadhiwa'
          : 'Offline Mode — Cached data active'}
      </span>
    </div>
  );
};
