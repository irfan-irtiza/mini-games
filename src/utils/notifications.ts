// Native OS / Service Worker + Real Background W3C VAPID Web Push Manager
import { sounds } from './audio';

export interface NotificationPrefs {
  enabled: boolean;
  updateAlerts: boolean;
  milestones: boolean;
  dailyReminders: boolean;
}

export type NotificationKind = 'update' | 'milestone' | 'info' | 'test';
export type NotificationStatus = 'granted' | 'denied' | 'default' | 'unsupported';
export type BackgroundPushStatus =
  | 'active'
  | 'syncing'
  | 'local-only'
  | 'ios-install-required'
  | 'unsubscribed'
  | 'unsupported';

export interface InAppNotification {
  id: string;
  title: string;
  body: string;
  kind: NotificationKind;
  timestamp: number;
}

export interface NotificationDispatchResult {
  systemSent: boolean;
  inAppSent: boolean;
  permission: NotificationStatus;
}

const PREFS_KEY = 'gameflayer_notification_prefs_v2';
const PROMPT_DISMISSED_KEY = 'gameflayer_notif_prompt_dismissed_v1';
const BG_PUSH_SUB_ID_KEY = 'gameflayer_bg_push_sub_id_v1';

// Public ECDSA P-256 VAPID key (safe to embed in frontend; private key never leaves server/CLI)
const VAPID_PUBLIC_KEY =
  'BKIIhQcRGgvucKEDnUVzPyEyV-uM9XzDjgflPUAh_xdG-DNFpmkBXHw73ExXlXsvJlY_Sbym4WuQ9op629NOyPw';
const PUSH_RTDB_BASE =
  'https://irfans-web-default-rtdb.firebaseio.com/pushSubscriptions';

const DEFAULT_PREFS: NotificationPrefs = {
  enabled: true,
  updateAlerts: true,
  milestones: true,
  dailyReminders: true,
};

type ToastListener = (toast: InAppNotification) => void;
const listeners = new Set<ToastListener>();

let bgPushStatus: BackgroundPushStatus = 'unsubscribed';
let syncInFlight: Promise<BackgroundPushStatus> | null = null;

function notifyPrefsChanged(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent('gameflayer:notif-prefs-changed'));
  } catch {}
}

function setBgPushStatus(next: BackgroundPushStatus): void {
  if (bgPushStatus === next) return;
  bgPushStatus = next;
  notifyPrefsChanged();
}

function isIosBrowserNotStandalone(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIos) return false;
  const standalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return !standalone;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function arrayBuffersEqual(a: ArrayBuffer | null, b: Uint8Array): boolean {
  if (!a || a.byteLength !== b.byteLength) return false;
  const viewA = new Uint8Array(a);
  for (let i = 0; i < viewA.length; i++) {
    if (viewA[i] !== b[i]) return false;
  }
  return true;
}

async function hashEndpoint(endpoint: string): Promise<string> {
  try {
    const encoded = new TextEncoder().encode(endpoint);
    const buf = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buf))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 40);
  } catch {
    let h = 2166136261;
    for (let i = 0; i < endpoint.length; i++) {
      h ^= endpoint.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `sub_${(h >>> 0).toString(16)}`;
  }
}

async function getActiveServiceWorkerRegistration(
  timeoutMs = 6000
): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing && existing.active && existing.active.state === 'activated') {
      return existing;
    }

    const ready = await Promise.race<ServiceWorkerRegistration | null>([
      navigator.serviceWorker.ready,
      new Promise<null>(resolve => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    if (ready && ready.active) return ready;
    return existing && existing.active ? existing : ready || null;
  } catch {
    return null;
  }
}

async function registerPeriodicUpdateSync(reg: ServiceWorkerRegistration): Promise<void> {
  try {
    const periodicSync = (
      reg as ServiceWorkerRegistration & {
        periodicSync?: { register: (tag: string, opts: { minInterval: number }) => Promise<void> };
      }
    ).periodicSync;
    if (!periodicSync) return;
    if ('permissions' in navigator) {
      const status = await navigator.permissions.query({
        name: 'periodic-background-sync' as PermissionName,
      });
      if (status.state !== 'granted') return;
    }
    await periodicSync.register('gameflayer-update-check', {
      minInterval: 6 * 60 * 60 * 1000, // 6 hours
    });
  } catch {
    // Periodic Background Sync is optional and only available on installed Chromium PWAs
  }
}

interface RichNotificationOptions extends NotificationOptions {
  vibrate?: number[];
  renotify?: boolean;
  image?: string;
  timestamp?: number;
  actions?: Array<{ action: string; title: string; icon?: string }>;
}

export const pushNotifications = {
  isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  },

  isIosNeedsHomeScreenInstall(): boolean {
    return isIosBrowserNotStandalone();
  },

  getPermission(): NotificationStatus {
    if (!this.isSupported()) return 'unsupported';
    return Notification.permission as NotificationStatus;
  },

  getBackgroundPushStatus(): BackgroundPushStatus {
    if (isIosBrowserNotStandalone()) return 'ios-install-required';
    if (typeof window === 'undefined' || !('PushManager' in window) || !('serviceWorker' in navigator)) {
      return 'unsupported';
    }
    return bgPushStatus;
  },

  getPrefs(): NotificationPrefs {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return { ...DEFAULT_PREFS };
      return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_PREFS };
    }
  },

  savePrefs(prefs: NotificationPrefs): void {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
      notifyPrefsChanged();
    } catch {}
  },

  isPromptDismissed(): boolean {
    try {
      return localStorage.getItem(PROMPT_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  },

  dismissPrompt(): void {
    try {
      localStorage.setItem(PROMPT_DISMISSED_KEY, '1');
    } catch {}
  },

  subscribe(listener: ToastListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  emitInApp(title: string, body: string, kind: NotificationKind = 'info'): void {
    const item: InAppNotification = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      body,
      kind,
      timestamp: Date.now(),
    };
    listeners.forEach(fn => {
      try {
        fn(item);
      } catch {}
    });
  },

  // Subscribes browser PushManager to our VAPID public key and registers the device endpoint in Firebase RTDB
  // so server-triggered pushes wake up the OS even when the browser/app is completely closed.
  async syncBackgroundPush(): Promise<BackgroundPushStatus> {
    if (syncInFlight) return syncInFlight;

    syncInFlight = (async (): Promise<BackgroundPushStatus> => {
      if (isIosBrowserNotStandalone()) {
        setBgPushStatus('ios-install-required');
        return 'ios-install-required';
      }
      if (
        typeof window === 'undefined' ||
        !('serviceWorker' in navigator) ||
        !('PushManager' in window)
      ) {
        setBgPushStatus('unsupported');
        return 'unsupported';
      }

      const prefs = this.getPrefs();
      if (!prefs.enabled || this.getPermission() !== 'granted') {
        setBgPushStatus('unsubscribed');
        return 'unsubscribed';
      }

      setBgPushStatus('syncing');

      try {
        const reg = await getActiveServiceWorkerRegistration(8000);
        if (!reg || !reg.pushManager) {
          setBgPushStatus('local-only');
          return 'local-only';
        }

        const appServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
        let sub = await reg.pushManager.getSubscription();

        // If an old subscription exists with a different applicationServerKey, replace it cleanly
        if (sub && sub.options?.applicationServerKey) {
          if (!arrayBuffersEqual(sub.options.applicationServerKey, appServerKey)) {
            await sub.unsubscribe().catch(() => false);
            sub = null;
          }
        }

        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: appServerKey,
          });
        }

        const json = sub.toJSON();
        if (!json?.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
          setBgPushStatus('local-only');
          return 'local-only';
        }

        const subId = await hashEndpoint(json.endpoint);
        const version =
          typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '3.2.1';

        const res = await fetch(`${PUSH_RTDB_BASE}/${subId}.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            endpoint: json.endpoint,
            keys: {
              p256dh: json.keys.p256dh,
              auth: json.keys.auth,
            },
            updatedAt: Date.now(),
            appVersion: version,
            platform: navigator.platform || 'web',
          }),
        });

        if (!res.ok) {
          setBgPushStatus('local-only');
          return 'local-only';
        }

        try {
          localStorage.setItem(BG_PUSH_SUB_ID_KEY, subId);
        } catch {}

        // Also register optional Periodic Background Sync for Chromium installed PWAs
        registerPeriodicUpdateSync(reg);

        setBgPushStatus('active');
        return 'active';
      } catch {
        setBgPushStatus('local-only');
        return 'local-only';
      } finally {
        syncInFlight = null;
      }
    })();

    return syncInFlight;
  },

  async unsubscribeBackgroundPush(): Promise<void> {
    try {
      const reg = await getActiveServiceWorkerRegistration(3000);
      const sub = await reg?.pushManager?.getSubscription();
      let subId: string | null = null;
      try {
        subId = localStorage.getItem(BG_PUSH_SUB_ID_KEY);
      } catch {}
      if (sub) {
        if (!subId && sub.endpoint) {
          subId = await hashEndpoint(sub.endpoint);
        }
        await sub.unsubscribe().catch(() => false);
      }
      if (subId) {
        await fetch(`${PUSH_RTDB_BASE}/${subId}.json`, { method: 'DELETE' }).catch(() => {});
        try {
          localStorage.removeItem(BG_PUSH_SUB_ID_KEY);
        } catch {}
      }
    } catch {}
    setBgPushStatus('unsubscribed');
  },

  async requestAndEnable(): Promise<{
    granted: boolean;
    status: NotificationStatus;
    bgStatus: BackgroundPushStatus;
  }> {
    const nextEnabled: NotificationPrefs = { ...this.getPrefs(), enabled: true };
    this.savePrefs(nextEnabled);
    this.dismissPrompt();

    if (isIosBrowserNotStandalone()) {
      setBgPushStatus('ios-install-required');
      return { granted: false, status: 'unsupported', bgStatus: 'ios-install-required' };
    }

    if (!this.isSupported()) {
      return { granted: false, status: 'unsupported', bgStatus: 'unsupported' };
    }

    let perm = Notification.permission;
    if (perm === 'default') {
      try {
        perm = await Notification.requestPermission();
      } catch {
        perm = Notification.permission;
      }
    }

    notifyPrefsChanged();

    if (perm === 'granted') {
      const bgStatus = await this.syncBackgroundPush();
      await this.send(
        'GameFlayer Background Push Active',
        bgStatus === 'active'
          ? 'Real background push is linked — you will receive update alerts even when GameFlayer is closed.'
          : 'Native notifications are active on this browser.',
        'gameflayer-welcome',
        'info',
        { showBanner: true }
      );
      return { granted: true, status: 'granted', bgStatus };
    }

    return { granted: false, status: perm as NotificationStatus, bgStatus: 'unsubscribed' };
  },

  disable(): void {
    const next: NotificationPrefs = { ...this.getPrefs(), enabled: false };
    this.savePrefs(next);
    void this.unsubscribeBackgroundPush();
  },

  async send(
    title: string,
    body: string,
    tag = 'gameflayer-alert',
    kind: NotificationKind = 'info',
    opts?: { showBanner?: boolean; url?: string }
  ): Promise<NotificationDispatchResult> {
    const prefs = this.getPrefs();
    const permission = this.getPermission();

    if (!prefs.enabled || !this.isSupported() || permission !== 'granted') {
      return { systemSent: false, inAppSent: false, permission };
    }

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const iconUrl = `${origin}/notif-icon-256x256.png`;
    const badgeUrl = `${origin}/notif-badge-96x96.png`;
    const bannerUrl = `${origin}/notif-banner-512x256.png`;

    const actions =
      kind === 'update'
        ? [
            { action: 'refresh', title: 'Update & Refresh' },
            { action: 'dismiss', title: 'Later' },
          ]
        : [{ action: 'open', title: 'Open GameFlayer' }];

    const swOptions: RichNotificationOptions = {
      body,
      icon: iconUrl,
      badge: badgeUrl,
      tag,
      renotify: true,
      silent: false,
      vibrate: [140, 55, 140],
      timestamp: Date.now(),
      data: { url: opts?.url || '/#/' },
      actions,
      ...(opts?.showBanner ? { image: bannerUrl } : {}),
    };

    let systemSent = false;

    try {
      const reg = await getActiveServiceWorkerRegistration(3500);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, swOptions);
        systemSent = true;
      } else if (reg?.active) {
        reg.active.postMessage({
          type: 'SHOW_NOTIFICATION',
          title,
          body,
          tag,
          kind,
          showBanner: Boolean(opts?.showBanner),
          url: opts?.url || '/#/',
        });
        systemSent = true;
      }
    } catch {
      try {
        const reg = await getActiveServiceWorkerRegistration(1500);
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, {
            body,
            icon: iconUrl,
            badge: badgeUrl,
            tag,
          });
          systemSent = true;
        }
      } catch {
        systemSent = false;
      }
    }

    if (!systemSent) {
      try {
        const n = new Notification(title, {
          body,
          icon: iconUrl,
          badge: badgeUrl,
          tag,
        });
        n.onclick = () => {
          try {
            window.focus();
            n.close();
          } catch {}
        };
        systemSent = true;
      } catch {
        systemSent = false;
      }
    }

    if (systemSent) {
      sounds.playNotification(kind);
    }

    return { systemSent, inAppSent: false, permission };
  },

  async notifyUpdateReady(
    version: string,
    notes?: string,
    buildId?: string
  ): Promise<NotificationDispatchResult> {
    const prefs = this.getPrefs();
    const permission = this.getPermission();
    if (!prefs.enabled || !prefs.updateAlerts) {
      return { systemSent: false, inAppSent: false, permission };
    }
    const cleanVer = version.startsWith('v') ? version : `v${version}`;
    const dedupTag = buildId ? `gameflayer-update-${buildId}` : `gameflayer-update-${cleanVer}`;
    return this.send(
      `GameFlayer ${cleanVer} Available`,
      notes || 'A fresh studio update is live with new upgrades. Tap to Hard Refresh.',
      dedupTag,
      'update',
      { showBanner: true, url: '/?forceUpdatePrompt=1#/' }
    );
  },

  async notifyUpdated(version: string, notes?: string): Promise<NotificationDispatchResult> {
    const prefs = this.getPrefs();
    const permission = this.getPermission();
    if (!prefs.enabled || !prefs.updateAlerts) {
      return { systemSent: false, inAppSent: false, permission };
    }
    const cleanVer = version.startsWith('v') ? version : `v${version}`;
    return this.send(
      `GameFlayer ${cleanVer} Installed`,
      notes || 'You are now running the latest build with fresh offline cache.',
      `gameflayer-updated-${cleanVer}`,
      'update',
      { showBanner: true, url: '/#/' }
    );
  },

  async notifyHighScore(gameTitle: string, score: number): Promise<void> {
    const prefs = this.getPrefs();
    if (!prefs.enabled || !prefs.milestones) return;
    await this.send(
      `New High Score — ${gameTitle}`,
      `Personal record broken with ${score.toLocaleString()} points!`,
      `gameflayer-record-${gameTitle}`,
      'milestone'
    );
  },

  async notifyVictory(gameTitle: string, detail?: string): Promise<void> {
    const prefs = this.getPrefs();
    if (!prefs.enabled || !prefs.milestones) return;
    await this.send(
      `Victory — ${gameTitle}`,
      detail || `Match won in ${gameTitle}. Keep the streak alive!`,
      `gameflayer-win-${gameTitle}`,
      'milestone'
    );
  },
};
