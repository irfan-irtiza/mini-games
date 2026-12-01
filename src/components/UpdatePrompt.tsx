import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, X, Sparkles, BellRing } from 'lucide-react';
import { sounds } from '../utils/audio';
import { pushNotifications, NotificationStatus } from '../utils/notifications';
import { networkMonitor } from '../utils/network';

const CURRENT_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.0.1';
const CURRENT_BUILD_ID = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : CURRENT_VERSION;
const ACK_BUILD_KEY = 'gameflayer_ack_build_v3';
const NOTIFIED_BUILD_KEY = 'gameflayer_notified_update_build_v1';
const SW_META_CACHE = 'gameflayer-sw-meta-v1';

function getStoredNotifiedBuild(): string | null {
  try {
    return localStorage.getItem(NOTIFIED_BUILD_KEY);
  } catch {
    return null;
  }
}

function setStoredNotifiedBuild(buildId: string): void {
  try {
    localStorage.setItem(NOTIFIED_BUILD_KEY, buildId);
  } catch {}
}

async function recordSwMetaBuild(buildId: string): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const metaCache = await caches.open(SW_META_CACHE);
    await metaCache.put(
      `${window.location.origin}/__gameflayer_last_build__`,
      new Response(buildId, { headers: { 'Content-Type': 'text/plain' } })
    );
  } catch {}
}

function getStoredAckBuild(): string | null {
  try {
    return localStorage.getItem(ACK_BUILD_KEY);
  } catch {
    return null;
  }
}

function setStoredAckBuild(buildId: string): void {
  try {
    localStorage.setItem(ACK_BUILD_KEY, buildId);
  } catch {}
}

function formatDisplayVersion(raw?: string | null): string {
  const clean = (raw || CURRENT_VERSION).split('+')[0].replace(/^v/i, '').trim();
  return `v${clean || CURRENT_VERSION}`;
}

export const UpdatePrompt: React.FC = () => {
  const bootedAfterHardRefresh =
    typeof window !== 'undefined' && Boolean(new URLSearchParams(window.location.search).get('updated'));

  const [remoteVersion, setRemoteVersion] = useState<string | null>(null);
  const [remoteBuildId, setRemoteBuildId] = useState<string | null>(null);
  const [releaseNotes, setReleaseNotes] = useState<string>(
    'True closed-app background Web Push notifications (VAPID + Periodic Sync) so updates reach your device even when you are not using the site.'
  );
  const [buildNeedsHardRefresh, setBuildNeedsHardRefresh] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('forceUpdatePrompt') === '1') return true;
    if (params.get('updated')) {
      setStoredAckBuild(CURRENT_BUILD_ID);
      return false;
    }
    const lastAck = getStoredAckBuild();
    // Show once per new build until user clicks Hard Refresh or dismisses
    return lastAck !== CURRENT_BUILD_ID;
  });
  const [dismissed, setDismissed] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotificationStatus>(() => pushNotifications.getPermission());

  const justRefreshedRef = useRef<boolean>(bootedAfterHardRefresh);
  const notifiedBuildRef = useRef<string | null>(null);
  const swRegRef = useRef<ServiceWorkerRegistration | null>(null);

  const {
    needRefresh: [swNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        swRegRef.current = registration;
        // Skip redundant SW update probe immediately after a Hard Refresh
        if (!justRefreshedRef.current) {
          registration.update().catch(() => {});
        }
      }
    },
  });

  // Clean up ?updated=... or ?forceUpdatePrompt=... query params after reload
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const updatedTag = params.get('updated');
    const forcePrompt = params.get('forceUpdatePrompt');

    if (updatedTag || forcePrompt) {
      const cleanUrl = `${window.location.origin}${window.location.pathname}${window.location.hash || '#/'}`;
      window.history.replaceState(window.history.state, '', cleanUrl);
    }

    if (updatedTag) {
      setStoredAckBuild(CURRENT_BUILD_ID);
      setStoredNotifiedBuild(CURRENT_BUILD_ID);
      recordSwMetaBuild(CURRENT_BUILD_ID);
      setBuildNeedsHardRefresh(false);
      setDismissed(true);

      // Wait for Service Worker readiness so Android/Desktop native OS push succeeds reliably post-refresh
      let cancelled = false;
      (async () => {
        const res = await pushNotifications.notifyUpdated(CURRENT_VERSION);
        if (!res.systemSent && !cancelled) {
          window.setTimeout(() => {
            if (!cancelled) {
              pushNotifications.notifyUpdated(CURRENT_VERSION);
            }
          }, 1800);
        }
      })();
      return () => {
        cancelled = true;
      };
    }
  }, []);

  // Sync notification permission state
  useEffect(() => {
    const syncPerm = () => setNotifPerm(pushNotifications.getPermission());
    window.addEventListener('gameflayer:notif-prefs-changed', syncPerm);
    window.addEventListener('focus', syncPerm);
    return () => {
      window.removeEventListener('gameflayer:notif-prefs-changed', syncPerm);
      window.removeEventListener('focus', syncPerm);
    };
  }, []);

  const checkLiveVersion = useCallback(async (manual = false) => {
    // Smart Offline Guard: skip background update network traffic on no/weak/slow connections
    if (!manual && networkMonitor.getState().isOfflineMode) {
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2000);

    try {
      if (!justRefreshedRef.current && !networkMonitor.getState().isOfflineMode) {
        swRegRef.current?.update().catch(() => {});
      }

      const res = await fetch(`/version.json?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);
      if (!res.ok) return;

      const data = (await res.json()) as { version?: string; buildId?: string; notes?: string };
      if (data.notes) setReleaseNotes(data.notes);

      const serverBuild = data.buildId || data.version;
      const isDifferentBuild = Boolean(serverBuild && serverBuild !== CURRENT_BUILD_ID);

      if (isDifferentBuild) {
        justRefreshedRef.current = false;
        setRemoteBuildId(serverBuild!);
        setRemoteVersion(data.version || CURRENT_VERSION);
        setDismissed(false);
      } else if (manual) {
        setRemoteBuildId(null);
        setRemoteVersion(data.version || CURRENT_VERSION);
        setBuildNeedsHardRefresh(true);
        setDismissed(false);
      }
    } catch {
      window.clearTimeout(timeoutId);
      // Offline or weak network timeout — stay gracefully in Smart Offline Mode
    }
  }, []);

  // Listen to Service Worker messages — NEVER blindly open modal on re-registration; always verify against version.json!
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    const onSwMessage = (event: MessageEvent) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'GAMEFLAYER_OPEN_UPDATE_PROMPT') {
        setBuildNeedsHardRefresh(true);
        setDismissed(false);
      } else if (msg.type === 'GAMEFLAYER_SW_UPDATED') {
        // Only prompt if the server actually has a newer buildId than what we're already running
        if (!justRefreshedRef.current) {
          checkLiveVersion(false);
        }
      }
    };

    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', onSwMessage);
    };
  }, [checkLiveVersion]);

  useEffect(() => {
    // Check live version on boot (unless we literally just completed a Hard Refresh), then every 30s + focus/visibility/online
    if (!justRefreshedRef.current) {
      checkLiveVersion(false);
    }
    const interval = setInterval(() => {
      justRefreshedRef.current = false;
      checkLiveVersion(false);
    }, 30_000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !justRefreshedRef.current) {
        checkLiveVersion(false);
      }
    };
    const onFocus = () => {
      if (!justRefreshedRef.current) checkLiveVersion(false);
    };
    const onOnline = () => checkLiveVersion(false);
    const onManualCheck = () => checkLiveVersion(true);

    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('gameflayer:check-update', onManualCheck);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('gameflayer:check-update', onManualCheck);
    };
  }, [checkLiveVersion]);

  const isRemoteNewer = Boolean(remoteBuildId && remoteBuildId !== CURRENT_BUILD_ID) || (swNeedRefresh && !justRefreshedRef.current);
  const hasUpdate = (isRemoteNewer || buildNeedsHardRefresh) && !dismissed;
  const displayVersion = formatDisplayVersion(remoteVersion || CURRENT_VERSION);
  const activeBuildKey = remoteBuildId || CURRENT_BUILD_ID;

  // Fire a native OS Push Notification once per new build — and retry cleanly if permission is granted or SW finishes activating
  useEffect(() => {
    if (!hasUpdate) return;
    if (notifPerm !== 'granted') return;
    if (
      notifiedBuildRef.current === activeBuildKey ||
      getStoredNotifiedBuild() === activeBuildKey
    ) {
      return;
    }

    let cancelled = false;
    (async () => {
      const result = await pushNotifications.notifyUpdateReady(
        displayVersion,
        releaseNotes,
        activeBuildKey
      );
      if (cancelled) return;
      if (result.systemSent) {
        notifiedBuildRef.current = activeBuildKey;
        setStoredNotifiedBuild(activeBuildKey);
        recordSwMetaBuild(activeBuildKey);
      } else {
        // Retry once after SW finishes claiming/activating
        window.setTimeout(async () => {
          if (cancelled || notifiedBuildRef.current === activeBuildKey) return;
          const retry = await pushNotifications.notifyUpdateReady(
            displayVersion,
            releaseNotes,
            activeBuildKey
          );
          if (retry.systemSent) {
            notifiedBuildRef.current = activeBuildKey;
            setStoredNotifiedBuild(activeBuildKey);
            recordSwMetaBuild(activeBuildKey);
          }
        }, 1600);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hasUpdate, activeBuildKey, displayVersion, releaseNotes, notifPerm]);

  const handleHardRefresh = async () => {
    sounds.playScore();
    setIsRefreshing(true);

    const targetBuild = remoteBuildId || CURRENT_BUILD_ID;
    setStoredAckBuild(targetBuild);
    setStoredNotifiedBuild(targetBuild);

    try {
      // 1. Unregister existing Service Workers FIRST so clearing CacheStorage never breaks active precache
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(r => r.unregister().catch(() => false)));
      } else if (swNeedRefresh) {
        await updateServiceWorker(false);
      }

      // 2. Purge all stale CacheStorage buckets while preserving SW meta build tracker
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(
          names.map(name =>
            name === SW_META_CACHE ? Promise.resolve(false) : caches.delete(name).catch(() => false)
          )
        );
      }

      // Record targetBuild so freshly registered SW won't re-fire "Update Ready" after Hard Refresh
      await recordSwMetaBuild(targetBuild);
    } catch {
      // Proceed to forced cache-busting reload anyway
    }

    const hash = window.location.hash || '#/';
    const cleanUrl = `${window.location.origin}${window.location.pathname}?updated=${encodeURIComponent(
      remoteVersion || CURRENT_VERSION
    )}&t=${Date.now()}${hash}`;
    window.location.replace(cleanUrl);
  };

  const handleDismiss = () => {
    sounds.playClick();
    if (!isRemoteNewer) {
      setStoredAckBuild(CURRENT_BUILD_ID);
      setBuildNeedsHardRefresh(false);
    }
    setDismissed(true);
  };

  const handleEnablePushFromModal = async () => {
    sounds.playScore();
    const res = await pushNotifications.requestAndEnable();
    setNotifPerm(res.status);
  };

  if (!hasUpdate) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="New GameFlayer Update Ready"
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
    >
      <div className="w-full max-w-md glass-popover rounded-3xl p-5 sm:p-6 relative overflow-hidden animate-victory-pop">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#ff2a3d] to-transparent" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1c1015] to-[#060609] border border-white/25 p-1.5 flex items-center justify-center shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_0_24px_rgba(255,42,61,0.35)]">
              <img
                src="/logo.png"
                alt="GameFlayer"
                className="w-full h-full object-contain brightness-110 contrast-110"
              />
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#ff2a3d] border-2 border-[#0a0a0e] flex items-center justify-center shadow-md">
                <Sparkles className="w-2.5 h-2.5 text-white" />
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                  Update Ready
                </h3>
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-200 border border-red-400/35 tracking-tight">
                  {displayVersion}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={handleDismiss}
            className="w-8 h-8 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            title="Dismiss"
            aria-label="Close update popup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Release Notes */}
        <p className="mt-3.5 text-xs sm:text-sm text-slate-300 leading-relaxed">{releaseNotes}</p>

        {/* Primary Hard Refresh CTA */}
        <div className="mt-4 flex flex-col gap-2.5">
          <button
            onClick={handleHardRefresh}
            disabled={isRefreshing}
            className="w-full py-3 px-4 rounded-2xl glass-btn-crimson text-white font-extrabold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Updating...' : 'Hard Refresh Now'}</span>
          </button>

          {notifPerm === 'default' && (
            <button
              onClick={handleEnablePushFromModal}
              className="w-full py-2.5 px-4 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-red-500/35 text-slate-100 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <BellRing className="w-3.5 h-3.5 text-[#ff2a3d]" />
              <span>Enable Web Push Notifications for Updates</span>
            </button>
          )}

          <button
            onClick={handleDismiss}
            className="w-full py-2 rounded-xl text-slate-400 hover:text-slate-200 font-semibold text-xs cursor-pointer transition-colors"
          >
            Remind Me Later
          </button>
        </div>
      </div>
    </div>
  );
};
