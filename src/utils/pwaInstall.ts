// Singleton PWA Install Manager — Captures beforeinstallprompt early & supports Android, Desktop, and iOS

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __gameflayerInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

const DISMISS_UNTIL_KEY = 'gameflayer_install_dismiss_until_v1';

type InstallListener = () => void;
const listeners = new Set<InstallListener>();

let deferredPrompt: BeforeInstallPromptEvent | null =
  typeof window !== 'undefined' ? window.__gameflayerInstallPrompt || null : null;
let installedFlag = false;

function notifyListeners() {
  listeners.forEach(fn => {
    try {
      fn();
    } catch {}
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    window.__gameflayerInstallPrompt = deferredPrompt;
    notifyListeners();
  });

  window.addEventListener('gameflayer:install-prompt-ready', () => {
    if (window.__gameflayerInstallPrompt) {
      deferredPrompt = window.__gameflayerInstallPrompt;
      notifyListeners();
    }
  });

  window.addEventListener('appinstalled', () => {
    installedFlag = true;
    deferredPrompt = null;
    window.__gameflayerInstallPrompt = null;
    notifyListeners();
  });
}

export const pwaInstall = {
  isStandalone(): boolean {
    if (installedFlag) return true;
    if (typeof window === 'undefined') return false;
    const standaloneMedia =
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.matchMedia?.('(display-mode: minimal-ui)')?.matches;
    const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    return Boolean(standaloneMedia || iosStandalone);
  },

  isIOS(): boolean {
    if (typeof navigator === 'undefined') return false;
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
  },

  canNativePrompt(): boolean {
    if (typeof window !== 'undefined' && window.__gameflayerInstallPrompt && !deferredPrompt) {
      deferredPrompt = window.__gameflayerInstallPrompt;
    }
    return Boolean(deferredPrompt);
  },

  isSnoozed(): boolean {
    try {
      const raw = localStorage.getItem(DISMISS_UNTIL_KEY);
      if (!raw) return false;
      return Date.now() < Number(raw);
    } catch {
      return false;
    }
  },

  snooze(hours = 24): void {
    try {
      localStorage.setItem(DISMISS_UNTIL_KEY, String(Date.now() + hours * 60 * 60 * 1000));
    } catch {}
  },

  subscribe(fn: InstallListener): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  openInstallSheet(): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gameflayer:open-install-sheet'));
    }
  },

  async triggerInstall(): Promise<'accepted' | 'dismissed' | 'ios-guide' | 'manual-guide'> {
    if (typeof window !== 'undefined' && window.__gameflayerInstallPrompt && !deferredPrompt) {
      deferredPrompt = window.__gameflayerInstallPrompt;
    }

    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          installedFlag = true;
          deferredPrompt = null;
          window.__gameflayerInstallPrompt = null;
          notifyListeners();
          return 'accepted';
        }
        return 'dismissed';
      } catch {
        // Fall through to guide
      }
    }

    return this.isIOS() ? 'ios-guide' : 'manual-guide';
  },
};
