import React, { useEffect, useState } from 'react';
import { Download, X, Share, PlusSquare, CheckCircle2, MoreVertical } from 'lucide-react';
import { pwaInstall } from '../utils/pwaInstall';
import { sounds } from '../utils/audio';

export const InstallAppPrompt: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installedNow, setInstalledNow] = useState(false);
  const [guideMode, setGuideMode] = useState<'none' | 'ios' | 'manual'>('none');
  const [hasNativePrompt, setHasNativePrompt] = useState(() => pwaInstall.canNativePrompt());

  useEffect(() => {
    if (pwaInstall.isStandalone()) return;

    const unsub = pwaInstall.subscribe(() => {
      if (pwaInstall.isStandalone()) {
        setInstalledNow(true);
        setTimeout(() => setVisible(false), 1800);
      } else {
        setHasNativePrompt(pwaInstall.canNativePrompt());
      }
    });

    // Proactively invite every browser visitor to add GameFlayer as an app
    let timer: ReturnType<typeof setTimeout> | null = null;
    if (!pwaInstall.isSnoozed()) {
      timer = setTimeout(() => {
        if (!pwaInstall.isStandalone()) {
          setHasNativePrompt(pwaInstall.canNativePrompt());
          setVisible(true);
        }
      }, 2200);
    }

    const onOpenManual = () => {
      if (pwaInstall.isStandalone()) return;
      setGuideMode('none');
      setHasNativePrompt(pwaInstall.canNativePrompt());
      setVisible(true);
    };

    window.addEventListener('gameflayer:open-install-sheet', onOpenManual);

    return () => {
      unsub();
      if (timer) clearTimeout(timer);
      window.removeEventListener('gameflayer:open-install-sheet', onOpenManual);
    };
  }, []);

  const handleInstallClick = async () => {
    sounds.playScore();
    setInstalling(true);
    const result = await pwaInstall.triggerInstall();
    setInstalling(false);

    if (result === 'accepted') {
      setInstalledNow(true);
      setGuideMode('none');
      setTimeout(() => setVisible(false), 2000);
    } else if (result === 'ios-guide') {
      setGuideMode('ios');
    } else if (result === 'manual-guide') {
      setGuideMode('manual');
    }
  };

  const handleDismiss = () => {
    sounds.playClick();
    pwaInstall.snooze(24);
    setVisible(false);
  };

  if (!visible || (pwaInstall.isStandalone() && !installedNow)) return null;

  return (
    <div
      role="dialog"
      aria-label="Install GameFlayer Web App"
      className="fixed inset-x-3 bottom-4 sm:inset-x-auto sm:left-5 sm:bottom-5 z-[68] sm:max-w-[360px] animate-victory-pop"
    >
      <div className="glass-popover rounded-[24px] p-4 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#ff2a3d] to-transparent" />

        {installedNow ? (
          <div className="flex items-center gap-3 py-1">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-white">GameFlayer Installed</h4>
              <p className="text-xs text-slate-300 mt-0.5">
                Launch anytime straight from your home screen!
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start gap-3">
              {/* Branded GameFlayer App Crest */}
              <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1d1016] to-[#060609] border border-white/25 p-1.5 flex items-center justify-center shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_0_20px_rgba(255,42,61,0.32)]">
                <img
                  src="/logo.png"
                  alt="GameFlayer"
                  className="w-full h-full object-contain brightness-110 contrast-110"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-extrabold text-white tracking-tight leading-tight">
                      Install GameFlayer
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Add to your home screen for fullscreen offline play.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="w-6 h-6 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                    aria-label="Close install prompt"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Platform-specific install steps if browser requires manual Add to Home Screen */}
            {guideMode === 'ios' && (
              <div className="mt-3 p-3 rounded-2xl bg-white/[0.05] border border-white/10 text-[11px] text-slate-200 flex flex-col gap-1.5">
                <div className="font-bold text-white">Install on iPhone / iPad:</div>
                <div className="flex items-center gap-2">
                  <Share className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>
                    1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <PlusSquare className="w-3.5 h-3.5 text-[#ff2a3d] shrink-0" />
                  <span>
                    2. Scroll down and tap <strong>Add to Home Screen</strong>
                  </span>
                </div>
              </div>
            )}

            {guideMode === 'manual' && (
              <div className="mt-3 p-3 rounded-2xl bg-white/[0.05] border border-white/10 text-[11px] text-slate-200 flex items-start gap-2">
                <MoreVertical className="w-4 h-4 text-[#ff2a3d] shrink-0 mt-0.5" />
                <span>
                  Open your browser menu (<strong>⋮</strong>) and tap{' '}
                  <strong>Install app</strong> or <strong>Add to Home screen</strong> to download GameFlayer.
                </span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-2 mt-3.5">
              <button
                type="button"
                onClick={handleInstallClick}
                disabled={installing}
                className="flex-1 py-2.5 px-3.5 rounded-xl bg-gradient-to-b from-[#ff2a3d] to-[#d91e30] hover:from-[#ff3b4d] text-white font-extrabold text-xs uppercase tracking-wider shadow-[0_8px_22px_-4px_rgba(255,42,61,0.55)] border border-white/15 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-70 transition-all active:scale-95"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {installing
                    ? 'Installing...'
                    : hasNativePrompt
                    ? 'Download & Install App'
                    : 'Download App'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="py-2.5 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-300 font-semibold text-xs cursor-pointer transition-colors"
              >
                Later
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
