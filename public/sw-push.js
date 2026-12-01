// GameFlayer Service Worker — Deadlock-Free Activation, Real Background Web Push,
// Automatic Subscription Rotation, Periodic Background Update Sync & Native OS Notifications

const ICON_URL = `${self.location.origin}/notif-icon-256x256.png`;
const BADGE_URL = `${self.location.origin}/notif-badge-96x96.png`;
const BANNER_URL = `${self.location.origin}/notif-banner-512x256.png`;
const META_CACHE_NAME = 'gameflayer-sw-meta-v1';
const LAST_BUILD_URL = `${self.location.origin}/__gameflayer_last_build__`;
const VAPID_PUBLIC_KEY =
  'BKIIhQcRGgvucKEDnUVzPyEyV-uM9XzDjgflPUAh_xdG-DNFpmkBXHw73ExXlXsvJlY_Sbym4WuQ9op629NOyPw';
const PUSH_RTDB_BASE =
  'https://irfans-web-default-rtdb.firebaseio.com/pushSubscriptions';

self.addEventListener('install', () => {
  self.skipWaiting();
});

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function hashEndpoint(endpoint) {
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

async function getLastNotifiedBuildId() {
  try {
    const metaCache = await caches.open(META_CACHE_NAME);
    const existing = await metaCache.match(LAST_BUILD_URL);
    if (existing) return (await existing.text()).trim();
  } catch {}
  return null;
}

async function setLastNotifiedBuildId(buildId) {
  if (!buildId) return;
  try {
    const metaCache = await caches.open(META_CACHE_NAME);
    await metaCache.put(
      LAST_BUILD_URL,
      new Response(buildId, { headers: { 'Content-Type': 'text/plain' } })
    );
  } catch {}
}

async function showSafeNotification(title, options) {
  try {
    await self.registration.showNotification(title, options);
  } catch {
    // Fallback without extended options (actions/image/vibrate) for stricter OS/browser engines (e.g. iOS Safari PWA)
    try {
      await self.registration.showNotification(title, {
        body: options.body || '',
        icon: options.icon || ICON_URL,
        badge: options.badge || BADGE_URL,
        tag: options.tag || 'gameflayer-alert',
        data: options.data || { url: '/#/' },
      });
    } catch {}
  }
}

async function notifyOnRealUpdate(hadPreviousCache) {
  const swVersion = self.__GAMEFLAYER_SW_VERSION__ || '';
  const swBuildId = self.__GAMEFLAYER_SW_BUILD_ID__ || '';
  const swNotes =
    self.__GAMEFLAYER_SW_NOTES__ ||
    'A fresh studio update is ready with new games and upgrades. Tap to refresh.';

  if (!swBuildId) return;

  const prevBuildId = await getLastNotifiedBuildId();
  await setLastNotifiedBuildId(swBuildId);

  const isRealUpdate = Boolean(
    (prevBuildId && prevBuildId !== swBuildId) || (!prevBuildId && hadPreviousCache)
  );
  if (!isRealUpdate) return;

  const canNotify =
    typeof self.Notification !== 'undefined' && self.Notification.permission === 'granted';
  if (!canNotify || typeof self.registration.showNotification !== 'function') return;

  const cleanVer = swVersion ? (swVersion.startsWith('v') ? swVersion : `v${swVersion}`) : 'Update';
  const tag = `gameflayer-update-${swBuildId}`;

  await showSafeNotification(`GameFlayer ${cleanVer} Available`, {
    body: swNotes,
    icon: ICON_URL,
    badge: BADGE_URL,
    image: BANNER_URL,
    tag,
    renotify: true,
    silent: false,
    vibrate: [140, 55, 140],
    timestamp: Date.now(),
    actions: [
      { action: 'refresh', title: 'Update & Refresh' },
      { action: 'dismiss', title: 'Later' },
    ],
    data: { url: '/?forceUpdatePrompt=1#/', buildId: swBuildId },
  });
}

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();

      let hadPreviousCache = false;
      try {
        const cacheNames = await caches.keys();
        hadPreviousCache = cacheNames.some(
          name =>
            name.startsWith('workbox-precache-') ||
            name.startsWith('gameflayer-offline-cache-') ||
            name.startsWith('gameflayer-pages-')
        );

        await Promise.all(
          cacheNames.map(name => {
            if (
              name.startsWith('gameflayer-offline-cache-') ||
              name.startsWith('gameflayer-pages-')
            ) {
              return caches.delete(name);
            }
            return Promise.resolve(false);
          })
        );
      } catch {}

      await Promise.race([
        notifyOnRealUpdate(hadPreviousCache),
        new Promise(resolve => setTimeout(resolve, 450)),
      ]);

      try {
        const windowClients = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        for (const client of windowClients) {
          client.postMessage({
            type: 'GAMEFLAYER_SW_UPDATED',
            version: self.__GAMEFLAYER_SW_VERSION__ || null,
            buildId: self.__GAMEFLAYER_SW_BUILD_ID__ || null,
            activatedAt: Date.now(),
          });
        }
      } catch {}
    })()
  );
});

// TRUE BACKGROUND WEB PUSH — wakes up even when browser/app is completely closed!
self.addEventListener('push', event => {
  let title = 'GameFlayer Update';
  let body = 'New studio content and upgrades are ready. Tap to launch GameFlayer.';
  let url = '/#/';
  let tag = 'gameflayer-web-push';
  let kind = 'info';
  let showBanner = true;
  let buildId = null;

  if (event.data) {
    try {
      const payload = event.data.json();
      if (payload.notification?.title) title = payload.notification.title;
      if (payload.notification?.body) body = payload.notification.body;
      if (payload.title) title = payload.title;
      if (payload.body) body = payload.body;
      if (payload.url || payload.data?.url) url = payload.url || payload.data.url;
      if (payload.tag) tag = payload.tag;
      if (payload.kind) kind = payload.kind;
      if (payload.buildId || payload.data?.buildId) buildId = payload.buildId || payload.data.buildId;
      if (payload.showBanner === false) showBanner = false;
    } catch {
      try {
        const text = event.data.text();
        if (text) body = text;
      } catch {}
    }
  }

  const actions =
    kind === 'update'
      ? [
          { action: 'refresh', title: 'Update & Refresh' },
          { action: 'dismiss', title: 'Later' },
        ]
      : [{ action: 'open', title: 'Open GameFlayer' }];

  event.waitUntil(
    (async () => {
      if (buildId) {
        await setLastNotifiedBuildId(buildId);
      }
      await showSafeNotification(title, {
        body,
        icon: ICON_URL,
        badge: BADGE_URL,
        ...(showBanner ? { image: BANNER_URL } : {}),
        tag,
        renotify: true,
        silent: false,
        vibrate: [140, 55, 140],
        timestamp: Date.now(),
        actions,
        data: { url, buildId },
      });
    })()
  );
});

// Automatic background push token rotation (keeps closed-app delivery alive if browser rotates keys)
self.addEventListener('pushsubscriptionchange', event => {
  event.waitUntil(
    (async () => {
      try {
        const newSub =
          event.newSubscription ||
          (await self.registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
          }));
        if (!newSub) return;
        const json = newSub.toJSON();
        if (!json?.endpoint || !json?.keys?.p256dh || !json?.keys?.auth) return;
        const subId = await hashEndpoint(json.endpoint);
        await fetch(`${PUSH_RTDB_BASE}/${subId}.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            endpoint: json.endpoint,
            keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
            updatedAt: Date.now(),
            rotated: true,
          }),
        });
      } catch {}
    })()
  );
});

// Periodic Background Sync (secondary closed-app update polling on installed Chromium PWAs)
self.addEventListener('periodicsync', event => {
  if (event.tag !== 'gameflayer-update-check') return;
  event.waitUntil(
    (async () => {
      try {
        const canNotify =
          typeof self.Notification !== 'undefined' && self.Notification.permission === 'granted';
        if (!canNotify) return;

        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const remoteBuild = data.buildId || data.version;
        if (!remoteBuild) return;

        const currentBuild = self.__GAMEFLAYER_SW_BUILD_ID__ || '';
        const lastNotified = await getLastNotifiedBuildId();
        if (remoteBuild !== currentBuild && remoteBuild !== lastNotified) {
          await setLastNotifiedBuildId(remoteBuild);
          const cleanVer = data.version
            ? data.version.startsWith('v')
              ? data.version
              : `v${data.version}`
            : 'Update';
          await showSafeNotification(`GameFlayer ${cleanVer} Available`, {
            body: data.notes || 'A fresh studio update is ready. Tap to refresh.',
            icon: ICON_URL,
            badge: BADGE_URL,
            image: BANNER_URL,
            tag: `gameflayer-update-${remoteBuild}`,
            renotify: true,
            silent: false,
            vibrate: [140, 55, 140],
            timestamp: Date.now(),
            actions: [
              { action: 'refresh', title: 'Update & Refresh' },
              { action: 'dismiss', title: 'Later' },
            ],
            data: { url: '/?forceUpdatePrompt=1#/', buildId: remoteBuild },
          });
        }
      } catch {}
    })()
  );
});

// Handle native notification taps & action buttons
self.addEventListener('notificationclick', event => {
  event.notification.close();
  if (event.action === 'dismiss') return;

  const isRefreshAction = event.action === 'refresh';
  const targetUrl = isRefreshAction
    ? '/?forceUpdatePrompt=1#/'
    : (event.notification.data && event.notification.data.url) || '/#/';

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of windowClients) {
        if ('focus' in client) {
          await client.focus();
          if (isRefreshAction || targetUrl.includes('forceUpdatePrompt=1')) {
            client.postMessage({ type: 'GAMEFLAYER_OPEN_UPDATE_PROMPT' });
          }
          return;
        }
      }
      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })()
  );
});

// Allow the foreground app to dispatch native OS notifications via the Service Worker
self.addEventListener('message', event => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (data.type === 'SHOW_NOTIFICATION' && data.title) {
    const actions =
      data.kind === 'update'
        ? [
            { action: 'refresh', title: 'Update & Refresh' },
            { action: 'dismiss', title: 'Later' },
          ]
        : [{ action: 'open', title: 'Open GameFlayer' }];

    event.waitUntil(
      showSafeNotification(data.title, {
        body: data.body || '',
        icon: ICON_URL,
        badge: BADGE_URL,
        ...(data.showBanner ? { image: BANNER_URL } : {}),
        tag: data.tag || 'gameflayer-alert',
        renotify: true,
        silent: false,
        vibrate: [140, 55, 140],
        timestamp: Date.now(),
        actions,
        data: { url: data.url || '/#/' },
      })
    );
  }
});
