import React, { useEffect, useState } from 'react';
import { Trophy, Sparkles, Info, X, Check } from 'lucide-react';
import { pushNotifications, InAppNotification } from '../utils/notifications';

export const NotificationToastHost: React.FC = () => {
  const [toasts, setToasts] = useState<InAppNotification[]>([]);

  // Subscribe to all notifications for instant iOS-glass in-app delivery
  useEffect(() => {
    const unsubscribe = pushNotifications.subscribe(item => {
      setToasts(prev => [item, ...prev].slice(0, 3));
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== item.id));
      }, 6000);
    });
    return unsubscribe;
  }, []);

  if (toasts.length === 0) return null;

  const renderBadge = (kind: InAppNotification['kind']) => {
    if (kind === 'milestone') {
      return (
        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-amber-500 border border-black flex items-center justify-center shadow-md">
          <Trophy className="w-2.5 h-2.5 text-black" />
        </span>
      );
    }
    if (kind === 'update') {
      return (
        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#ff2a3d] border border-black flex items-center justify-center shadow-md">
          <Sparkles className="w-2.5 h-2.5 text-white" />
        </span>
      );
    }
    if (kind === 'test') {
      return (
        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border border-black flex items-center justify-center shadow-md">
          <Check className="w-2.5 h-2.5 text-black stroke-[3]" />
        </span>
      );
    }
    return (
      <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-sky-400 border border-black flex items-center justify-center shadow-md">
        <Info className="w-2.5 h-2.5 text-black" />
      </span>
    );
  };

  return (
    <div
      aria-live="polite"
      className="fixed top-16 inset-x-3 sm:inset-x-auto sm:right-5 z-[110] flex flex-col gap-2.5 sm:w-[356px] pointer-events-none"
    >
      {toasts.map(toast => (
        <div
          key={toast.id}
          className="pointer-events-auto glass-popover rounded-[22px] p-3.5 animate-scale-up overflow-hidden"
        >
          <div className="flex items-start gap-3">
            {/* Branded GameFlayer Phoenix Logo Crest */}
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-[#1b1115] to-[#060609] border border-white/20 p-1 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.35),0_4px_14px_rgba(255,42,61,0.28)] flex items-center justify-center shrink-0">
              <img
                src="/logo.png"
                alt="GameFlayer"
                className="w-full h-full object-contain brightness-110 contrast-110"
              />
              {renderBadge(toast.kind)}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[9px] font-extrabold uppercase tracking-[0.14em] text-red-300/90">
                  GameFlayer • Now
                </span>
                <button
                  onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                  className="w-5 h-5 rounded-full bg-white/[0.08] hover:bg-white/[0.18] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <div className="text-xs font-extrabold text-white tracking-tight truncate mt-0.5">
                {toast.title}
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{toast.body}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
