import React from 'react';
import { Bell, CheckCircle2, Trophy, X } from 'lucide-react';
import { Language } from '../types/betting';

export interface InAppAlert {
  id: string;
  kind: 'deposit' | 'bet_won';
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface NotificationAlertsBarProps {
  language: Language;
  alerts: InAppAlert[];
  onDismiss: (id: string) => void;
  pushPermission: NotificationPermission | 'unsupported';
  onEnablePushAlerts: () => void;
}

export const NotificationAlertsBar: React.FC<NotificationAlertsBarProps> = ({
  language,
  alerts,
  onDismiss,
  pushPermission,
  onEnablePushAlerts,
}) => {
  if (alerts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-16 right-4 z-50 w-[min(92vw,370px)] space-y-2.5"
    >
      {alerts.map((alert) => {
        const isWin = alert.kind === 'bet_won';
        return (
          <div
            key={alert.id}
            className={`rounded-xl border p-4 shadow-2xl backdrop-blur-md transition-all ${
              isWin
                ? 'bg-[#071A3C]/95 border-[#F7C600] text-white'
                : 'bg-[#071A3C]/95 border-[#22C55E] text-white'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  isWin
                    ? 'bg-[#F7C600]/20 text-[#F7C600]'
                    : 'bg-[#22C55E]/20 text-[#22C55E]'
                }`}
              >
                {isWin ? (
                  <Trophy className="w-5 h-5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-extrabold tracking-wide text-[#F7C600]">
                  {alert.title}
                </p>
                <p className="text-xs text-[#E2E8F0] leading-relaxed">
                  {alert.message}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {alert.actionLabel && alert.onAction && (
                    <button
                      type="button"
                      onClick={() => {
                        alert.onAction?.();
                        onDismiss(alert.id);
                      }}
                      className="px-2.5 py-1 rounded bg-[#F7C600] hover:bg-[#FFD426] text-[#061838] text-[11px] font-extrabold"
                    >
                      {alert.actionLabel}
                    </button>
                  )}

                  {pushPermission === 'default' && (
                    <button
                      type="button"
                      onClick={onEnablePushAlerts}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0E2B5C] border border-[#1B4284] hover:border-[#F7C600] text-[#93B4E8] hover:text-white text-[11px] font-bold"
                    >
                      <Bell className="w-3 h-3" />
                      <span>
                        {language === 'sw' ? 'Washa Arifa' : 'Enable Alerts'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDismiss(alert.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded text-[#93B4E8] hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
