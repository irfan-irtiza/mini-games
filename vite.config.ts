import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'node:fs';
import path from 'node:path';

const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf-8')) as {
  version?: string;
};
const APP_VERSION = pkg.version || '2.6.0';
const BUILD_STAMP = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
const BUILD_ID = `${APP_VERSION}+${BUILD_STAMP}`;

const RELEASE_NOTES =
  'True closed-app background Web Push notifications (VAPID + Periodic Sync) so updates reach your device even when you are not using the site.';

function versionManifestPlugin(version: string, buildId: string): Plugin {
  return {
    name: 'gameflayer-version-manifest',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      if (fs.existsSync(distDir)) {
        const payload = JSON.stringify(
          {
            version,
            buildId,
            releasedAt: new Date().toISOString(),
            notes: RELEASE_NOTES,
          },
          null,
          2
        );
        fs.writeFileSync(path.join(distDir, 'version.json'), payload, 'utf-8');

        // Local 0ms version metadata script imported by sw.js so sw-push.js never needs a blocking network fetch
        const swVersionScript = [
          `self.__GAMEFLAYER_SW_VERSION__ = ${JSON.stringify(version)};`,
          `self.__GAMEFLAYER_SW_BUILD_ID__ = ${JSON.stringify(buildId)};`,
          `self.__GAMEFLAYER_SW_NOTES__ = ${JSON.stringify(RELEASE_NOTES)};`,
        ].join('\n');
        fs.writeFileSync(path.join(distDir, 'sw-version.js'), swVersionScript, 'utf-8');
      }
    },
  };
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
    __APP_BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['robots.txt'],
      manifest: {
        id: '/',
        start_url: '/',
        scope: '/',
        name: 'GameFlayer — Offline Arcade & Tabletop Collection',
        short_name: 'GameFlayer',
        description:
          "72-in-1 Offline Arcade & Tabletop Collection featuring Chess, Ludo, Uno, Bowling Pro, Sky Striker, Knife Hit, Pipe Connect, Darts 301, Baccarat Royale, Mahjong Solitaire, and Texas Hold'em.",
        theme_color: '#050505',
        background_color: '#050505',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'portrait-primary',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-maskable-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'pwa-192x192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
          },
          {
            src: 'pwa-512x512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
          },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: null,
        importScripts: [`sw-version.js?v=${BUILD_STAMP}`, `sw-push.js?v=${BUILD_STAMP}`],
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        globIgnores: ['**/version.json', '**/sw-push.js', '**/sw-version.js'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith('/version.json'),
            handler: 'NetworkOnly',
          },
          {
            urlPattern: ({ request }) => request.mode === 'navigate' || request.destination === 'document',
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: `gameflayer-pages-${BUILD_STAMP}`,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 14 * 24 * 60 * 60,
              },
            },
          },
          {
            urlPattern: ({ url }) =>
              url.origin === 'https://fonts.googleapis.com' ||
              url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'gameflayer-google-fonts-v1',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 365 * 24 * 60 * 60,
              },
            },
          },
          {
            urlPattern: ({ request }) =>
              request.destination === 'script' ||
              request.destination === 'style' ||
              request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: `gameflayer-offline-cache-${BUILD_STAMP}`,
              expiration: {
                maxEntries: 140,
                maxAgeSeconds: 30 * 24 * 60 * 60,
              },
            },
          },
        ],
      },
    }),
    versionManifestPlugin(APP_VERSION, BUILD_ID),
  ],
});
