import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Download, Wifi, WifiOff, User, Shuffle, Bell, BellOff, BellRing, Send, RefreshCw, Gauge } from 'lucide-react';
import { sounds } from '../utils/audio';
import { PlayerProfile } from '../utils/storage';
import { pushNotifications, NotificationPrefs, NotificationStatus, BackgroundPushStatus } from '../utils/notifications';
import { pwaInstall } from '../utils/pwaInstall';
import { useNetworkStatus, networkMonitor } from '../utils/network';

interface NavbarProps {
  activeProfile: PlayerProfile;
  onOpenProfileModal: () => void;
  onSelectRandomGame: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeProfile, onOpenProfileModal, onSelectRandomGame }) => {
  const [isMuted, setIsMuted] = useState(() => sounds.isMuted());
  const net = useNetworkStatus();
  const [showNetMenu, setShowNetMenu] = useState(false);
  const [isInstalledApp, setIsInstalledApp] = useState(() => pwaInstall.isStandalone());
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() => pushNotifications.getPrefs());
  const [notifPerm, setNotifPerm] = useState<NotificationStatus>(() => pushNotifications.getPermission());
  const [bgPushStatus, setBgPushStatus] = useState<BackgroundPushStatus>(() =>
    pushNotifications.getBackgroundPushStatus()
  );
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);
  const netMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setShowNotifMenu(false);
      }
      if (netMenuRef.current && !netMenuRef.current.contains(e.target as Node)) {
        setShowNetMenu(false);
      }
    };
    const onPrefsSync = () => {
      setNotifPrefs(pushNotifications.getPrefs());
      setNotifPerm(pushNotifications.getPermission());
      setBgPushStatus(pushNotifications.getBackgroundPushStatus());
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('gameflayer:notif-prefs-changed', onPrefsSync);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('gameflayer:notif-prefs-changed', onPrefsSync);
    };
  }, []);

  const togglePushMaster = async () => {
    sounds.playClick();
    if (notifPrefs.enabled && notifPerm === 'granted') {
      pushNotifications.disable();
      setNotifPrefs(pushNotifications.getPrefs());
      setBgPushStatus(pushNotifications.getBackgroundPushStatus());
      setNotifFeedback('Background push unsubscribed');
      return;
    }
    const res = await pushNotifications.requestAndEnable();
    setNotifPerm(res.status);
    setBgPushStatus(res.bgStatus);
    setNotifPrefs(pushNotifications.getPrefs());
    if (res.granted && res.bgStatus === 'active') {
      setNotifFeedback('Background push linked — alerts arrive even when app is closed');
    } else if (res.granted) {
      setNotifFeedback('Browser notifications enabled (tap Sync when online for closed-app push)');
    } else if (res.bgStatus === 'ios-install-required') {
      setNotifFeedback('On iOS, tap Share -> Add to Home Screen first to enable background push');
    } else if (res.status === 'denied') {
      setNotifFeedback('Blocked in browser — enable Notifications in Site Settings');
    } else {
      setNotifFeedback('Not supported on this browser');
    }
  };

  const togglePrefField = (key: 'updateAlerts' | 'milestones' | 'dailyReminders') => {
    sounds.playClick();
    const next = { ...notifPrefs, [key]: !notifPrefs[key] };
    pushNotifications.savePrefs(next);
    setNotifPrefs(next);
  };

  const sendTestAlert = async () => {
    let perm = pushNotifications.getPermission();
    if (perm === 'default') {
      const req = await pushNotifications.requestAndEnable();
      setNotifPerm(req.status);
      setNotifPrefs(pushNotifications.getPrefs());
      if (req.granted) {
        setNotifFeedback('Native push notification delivered to your device');
      } else {
        setNotifFeedback('Allow browser notifications to receive native OS push alerts');
      }
      return;
    }

    const res = await pushNotifications.send(
      'GameFlayer Push Notification',
      'Native OS push notifications with the GameFlayer logo are active on your device.',
      'gameflayer-test',
      'test',
      { showBanner: true }
    );
    if (res.systemSent) {
      setNotifFeedback('Native push notification delivered to your device');
    } else if (res.permission === 'denied') {
      setNotifFeedback('Blocked in browser — allow Notifications in Site Settings');
    } else {
      setNotifFeedback('Tap Enable to activate native OS push notifications');
    }
  };

  const checkForUpdatesNow = () => {
    sounds.playClick();
    setShowNotifMenu(false);
    window.dispatchEvent(new CustomEvent('gameflayer:check-update'));
  };

  useEffect(() => {
    const unsubInstall = pwaInstall.subscribe(() => {
      setIsInstalledApp(pwaInstall.isStandalone());
    });

    return () => {
      unsubInstall();
    };
  }, []);

  const toggleAudio = () => {
    const newMuted = sounds.toggleMute();
    setIsMuted(newMuted);
    if (!newMuted) sounds.playClick();
  };

  const handleInstallClick = async () => {
    sounds.playScore();
    if (pwaInstall.canNativePrompt()) {
      const outcome = await pwaInstall.triggerInstall();
      if (outcome === 'accepted') {
        setIsInstalledApp(true);
      } else if (outcome === 'ios-guide' || outcome === 'manual-guide') {
        pwaInstall.openInstallSheet();
      }
    } else {
      pwaInstall.openInstallSheet();
    }
  };

  const initials = activeProfile.name
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="fixed top-2 inset-x-2 sm:top-3 sm:inset-x-4 z-50 pointer-events-none">
      <header className="pointer-events-auto relative max-w-7xl mx-auto rounded-[22px] glass-panel px-2.5 sm:px-5 py-2 sm:py-2.5">
        <div className="relative z-10 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand Lockup */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink">
          <div className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-xl overflow-hidden border border-white/20 bg-gradient-to-br from-[#1a1014] to-[#08080b] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.32),0_0_18px_rgba(255,42,61,0.28)] flex items-center justify-center shrink-0 p-0.5">
            <img
              src="/logo.png"
              alt="GameFlayer"
              className="w-full h-full object-contain brightness-110 contrast-110"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-extrabold text-[13px] sm:text-lg tracking-tight text-white uppercase whitespace-nowrap">
              Game<span className="text-[#ff2a3d]">Flayer</span>
            </h1>
          </div>
        </div>

        {/* Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Smart Connectivity & Offline Mode Popover */}
          <div className="relative shrink-0 hidden sm:block" ref={netMenuRef}>
            <button
              onClick={() => {
                sounds.playClick();
                setShowNotifMenu(false);
                setShowNetMenu(v => !v);
              }}
              className={`flex items-center justify-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl text-[11px] font-semibold glass-btn cursor-pointer ${
                net.isOfflineMode ? 'border-amber-500/45 text-amber-300' : 'text-slate-200'
              }`}
              title={net.reason}
              aria-label="Network and smart offline status"
            >
              {net.isOfflineMode ? (
                <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              ) : (
                <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              )}
              <span className="hidden lg:inline">
                {net.status === 'weak'
                  ? 'Weak Net • Offline'
                  : net.isOfflineMode
                  ? 'Offline Mode'
                  : 'Offline Ready'}
              </span>
            </button>

            {showNetMenu && (
              <div className="fixed inset-x-3 top-[66px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-3.5 sm:w-80 rounded-[24px] glass-popover p-4 z-[90] animate-scale-up">
                <div className="flex items-center justify-between pb-2.5 border-b border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                        net.isOfflineMode
                          ? 'bg-amber-950/60 border-amber-500/40 text-amber-400'
                          : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-400'
                      }`}
                    >
                      {net.isOfflineMode ? <WifiOff className="w-4 h-4" /> : <Wifi className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-white">Smart Offline Engine</div>
                      <div className="text-[10px] font-bold text-slate-400">
                        {net.status === 'weak'
                          ? 'Weak / Slow Net → Offline Active'
                          : net.isOfflineMode
                          ? 'Offline Mode Active'
                          : 'Online • Fast Connection'}
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-300 mt-2.5 leading-relaxed">{net.reason}</p>

                <div className="grid grid-cols-2 gap-2 my-3">
                  <div className="glass-well rounded-xl px-2.5 py-2">
                    <div className="text-[9px] uppercase font-bold text-slate-400">Latency</div>
                    <div className="text-xs font-mono font-bold text-white mt-0.5 flex items-center gap-1">
                      <Gauge className="w-3 h-3 text-[#ff2a3d]" />
                      {net.rttMs ? `${net.rttMs} ms` : 'Local'}
                    </div>
                  </div>
                  <div className="glass-well rounded-xl px-2.5 py-2">
                    <div className="text-[9px] uppercase font-bold text-slate-400">Link Type</div>
                    <div className="text-xs font-mono font-bold text-white uppercase mt-0.5">
                      {net.isOfflineMode ? 'Cached' : net.effectiveType}
                    </div>
                  </div>
                </div>

                <label className="flex items-center justify-between gap-2 py-2 px-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] cursor-pointer mb-2.5">
                  <span className="text-[11px] font-semibold text-slate-200">Force Offline Mode</span>
                  <input
                    type="checkbox"
                    checked={net.manualOffline}
                    onChange={e => {
                      sounds.playClick();
                      networkMonitor.setManualOffline(e.target.checked);
                    }}
                    className="accent-[#ff2a3d] w-3.5 h-3.5 cursor-pointer"
                  />
                </label>

                <button
                  onClick={() => {
                    sounds.playClick();
                    networkMonitor.probeNow();
                  }}
                  disabled={net.probing}
                  className="w-full py-2 rounded-xl glass-btn text-xs font-semibold text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#ff2a3d] ${net.probing ? 'animate-spin' : ''}`} />
                  <span>{net.probing ? 'Testing Connection...' : 'Re-check Network'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick Shuffle */}
          <button
            onClick={onSelectRandomGame}
            className="flex items-center justify-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-xl glass-btn-crimson text-white font-semibold text-xs tracking-wide cursor-pointer shrink-0"
            title="Launch random game"
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Quick Play</span>
          </button>

          {/* Always-Ready Download / Install Web App Button (hidden once installed) */}
          {!isInstalledApp && (
            <button
              onClick={handleInstallClick}
              className="flex items-center justify-center gap-1.5 h-8 sm:h-9 px-2 sm:px-3 rounded-xl glass-btn border-red-500/35 text-red-200 hover:text-white font-semibold text-xs cursor-pointer shrink-0"
              title="Download & Install GameFlayer App"
              aria-label="Download and install web app"
            >
              <Download className="w-3.5 h-3.5 text-[#ff2a3d] shrink-0" />
              <span className="hidden md:inline">Install App</span>
            </button>
          )}

          {/* Push Notification Bell & Preferences Popover */}
          <div className="relative shrink-0" ref={notifMenuRef}>
            <button
              onClick={() => {
                sounds.playClick();
                setNotifPerm(pushNotifications.getPermission());
                setShowNotifMenu(v => !v);
              }}
              className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl glass-btn flex items-center justify-center cursor-pointer ${
                notifPrefs.enabled && notifPerm === 'granted'
                  ? 'border-red-500/40 text-[#ff2a3d]'
                  : 'text-slate-300 hover:text-white'
              }`}
              title="Push notifications"
            >
              {notifPrefs.enabled && notifPerm === 'granted' ? (
                <>
                  <BellRing className="w-4 h-4" />
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                </>
              ) : notifPerm === 'denied' ? (
                <BellOff className="w-4 h-4 text-slate-500" />
              ) : (
                <Bell className="w-4 h-4" />
              )}
            </button>

            {showNotifMenu && (
              <div className="fixed inset-x-3 top-[66px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-3.5 sm:w-80 rounded-[24px] glass-popover p-4 z-[90] animate-scale-up">
                <div className="flex items-center justify-between pb-2.5 border-b border-white/[0.08]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-black/80 border border-white/20 p-1 flex items-center justify-center shrink-0 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.3)]">
                      <img src="/logo.png" alt="GameFlayer" className="w-full h-full object-contain" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white">Push Notifications</div>
                      <div className="text-[10px] text-slate-400">
                        Status:{' '}
                        <span
                          className={
                            notifPrefs.enabled && notifPerm === 'granted' && bgPushStatus === 'active'
                              ? 'text-emerald-400 font-bold'
                              : notifPrefs.enabled && notifPerm === 'granted'
                              ? 'text-sky-400 font-bold'
                              : bgPushStatus === 'ios-install-required' || notifPerm === 'denied'
                              ? 'text-amber-400 font-bold'
                              : 'text-slate-400 font-bold'
                          }
                        >
                          {bgPushStatus === 'ios-install-required'
                            ? 'Add to Home Screen (iOS)'
                            : notifPrefs.enabled && notifPerm === 'granted' && bgPushStatus === 'active'
                            ? 'Background Push Active'
                            : notifPrefs.enabled && notifPerm === 'granted' && bgPushStatus === 'syncing'
                            ? 'Linking Background Push...'
                            : notifPrefs.enabled && notifPerm === 'granted'
                            ? 'Local Push Only'
                            : notifPerm === 'denied'
                            ? 'Blocked in Browser'
                            : 'Off'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={togglePushMaster}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-all ${
                      notifPrefs.enabled && notifPerm === 'granted'
                        ? 'bg-white/[0.08] text-slate-200 hover:bg-white/[0.15]'
                        : 'bg-[#ff2a3d] hover:bg-[#e11d48] text-white shadow-md shadow-red-600/30'
                    }`}
                  >
                    {notifPrefs.enabled && notifPerm === 'granted' ? 'Disable' : 'Enable'}
                  </button>
                </div>

                {/* Background Delivery Indicator */}
                <div className="mt-2.5 px-2.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[10px] leading-relaxed text-slate-300">
                  {bgPushStatus === 'active' && notifPrefs.enabled && notifPerm === 'granted' ? (
                    <span className="text-emerald-300 font-semibold">
                      Closed-app delivery enabled — updates reach your notification shade even when the browser is closed.
                    </span>
                  ) : bgPushStatus === 'ios-install-required' ? (
                    <span className="text-amber-300 font-semibold">
                      iOS requires adding GameFlayer to your Home Screen first (Share -&gt; Add to Home Screen) for closed-app notifications.
                    </span>
                  ) : notifPrefs.enabled && notifPerm === 'granted' ? (
                    <div className="flex items-center justify-between gap-2">
                      <span>Tap Sync to register closed-app background push on this device.</span>
                      <button
                        onClick={async () => {
                          sounds.playClick();
                          const st = await pushNotifications.syncBackgroundPush();
                          setBgPushStatus(st);
                          setNotifFeedback(
                            st === 'active'
                              ? 'Background push registered for closed-app delivery'
                              : 'Sync requires internet connection — try again when online'
                          );
                        }}
                        className="px-2 py-1 rounded-lg bg-[#ff2a3d] text-white font-bold uppercase shrink-0 cursor-pointer"
                      >
                        Sync
                      </button>
                    </div>
                  ) : (
                    <span>Enable Push Notifications to receive updates even when you are not using the site.</span>
                  )}
                </div>

                <div className="flex flex-col gap-2 py-3 text-xs">
                  {(
                    [
                      { key: 'updateAlerts', label: 'New Version & Hard Refresh Alerts' },
                      { key: 'milestones', label: 'Personal Best & Victory Alerts' },
                      { key: 'dailyReminders', label: 'Daily Challenge Nudges' },
                    ] as const
                  ).map(item => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between gap-2 cursor-pointer text-slate-300 hover:text-white"
                    >
                      <span className="text-[11px] font-medium">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={notifPrefs[item.key]}
                        onChange={() => togglePrefField(item.key)}
                        className="accent-[#ff2a3d] w-3.5 h-3.5 cursor-pointer"
                      />
                    </label>
                  ))}
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    onClick={sendTestAlert}
                    className="w-full py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 text-[#ff2a3d]" />
                    <span>Send Test Notification</span>
                  </button>
                  <button
                    onClick={checkForUpdatesNow}
                    className="w-full py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-semibold text-slate-300 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
                    <span>Check for App Updates</span>
                  </button>
                </div>

                {notifFeedback && (
                  <div className="mt-2.5 text-[10px] text-center font-semibold text-amber-300 leading-snug">
                    {notifFeedback}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Audio Toggle */}
          <button
            onClick={toggleAudio}
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl glass-btn flex items-center justify-center cursor-pointer shrink-0 ${
              isMuted ? 'text-slate-500 hover:text-slate-300' : 'text-slate-200 hover:text-white'
            }`}
            title={isMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Profile Trigger */}
          <button
            onClick={() => {
              sounds.playClick();
              onOpenProfileModal();
            }}
            className="flex items-center gap-2 h-8 sm:h-9 pl-1 pr-2 sm:pr-3 rounded-xl glass-btn cursor-pointer shrink-0"
            title="Player profile & records"
          >
            <div
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center text-[10px] font-extrabold text-white border border-white/20 shrink-0"
              style={{ backgroundColor: activeProfile.avatarColor || '#ff2a3d' }}
            >
              {initials || <User className="w-3.5 h-3.5" />}
            </div>
            <span className="text-xs font-semibold text-slate-200 hidden sm:inline max-w-[90px] truncate">
              {activeProfile.name}
            </span>
          </button>
        </div>
        </div>
      </header>
    </div>
  );
};
