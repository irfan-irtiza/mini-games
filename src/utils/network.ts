// Smart Adaptive Offline & Weak/Slow Network Detection Engine
// Initializes synchronously on Frame 0 so weak, slow, or absent networks boot straight into Offline Mode.

import { useEffect, useState } from 'react';

export type NetworkQuality = 'online' | 'weak' | 'offline';

export interface NetworkState {
  status: NetworkQuality;
  isOfflineMode: boolean;
  manualOffline: boolean;
  effectiveType: string;
  downlinkMbps: number | null;
  rttMs: number | null;
  reason: string;
  probing: boolean;
  lastCheckedAt: number;
}

interface NetworkInformationLike extends EventTarget {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

declare global {
  interface Navigator {
    connection?: NetworkInformationLike;
    mozConnection?: NetworkInformationLike;
    webkitConnection?: NetworkInformationLike;
  }
}

const MANUAL_OFFLINE_KEY = 'gameflayer_manual_offline_v1';
const PROBE_TIMEOUT_MS = 1600;
const SLOW_RTT_THRESHOLD_MS = 850;

type Listener = (state: NetworkState) => void;
const listeners = new Set<Listener>();

function getConn(): NetworkInformationLike | null {
  if (typeof navigator === 'undefined') return null;
  return navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
}

function readManualOffline(): boolean {
  try {
    return localStorage.getItem(MANUAL_OFFLINE_KEY) === '1';
  } catch {
    return false;
  }
}

function evaluateHardwareSignals(manualOffline: boolean): Omit<NetworkState, 'probing' | 'lastCheckedAt'> {
  const conn = getConn();
  const effectiveType = conn?.effectiveType || 'unknown';
  const downlinkMbps = typeof conn?.downlink === 'number' && conn.downlink > 0 ? conn.downlink : null;
  const connRtt = typeof conn?.rtt === 'number' && conn.rtt > 0 ? conn.rtt : null;
  const saveData = Boolean(conn?.saveData);

  if (manualOffline) {
    return {
      status: 'offline',
      isOfflineMode: true,
      manualOffline: true,
      effectiveType,
      downlinkMbps,
      rttMs: connRtt,
      reason: 'Manual Offline Mode enabled — running 100% locally.',
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      status: 'offline',
      isOfflineMode: true,
      manualOffline: false,
      effectiveType: 'none',
      downlinkMbps: 0,
      rttMs: null,
      reason: 'No internet connection — initialized in Offline Mode.',
    };
  }

  if (saveData) {
    return {
      status: 'weak',
      isOfflineMode: true,
      manualOffline: false,
      effectiveType,
      downlinkMbps,
      rttMs: connRtt,
      reason: 'Data Saver active — initialized in Smart Offline Mode.',
    };
  }

  if (effectiveType === 'slow-2g' || effectiveType === '2g') {
    return {
      status: 'weak',
      isOfflineMode: true,
      manualOffline: false,
      effectiveType,
      downlinkMbps,
      rttMs: connRtt,
      reason: `Weak network (${effectiveType.toUpperCase()}) — initialized in Smart Offline Mode.`,
    };
  }

  if (
    (connRtt !== null && connRtt >= 450) ||
    (downlinkMbps !== null && downlinkMbps < 1.1) ||
    (effectiveType === '3g' && (connRtt === null || connRtt >= 300))
  ) {
    return {
      status: 'weak',
      isOfflineMode: true,
      manualOffline: false,
      effectiveType,
      downlinkMbps,
      rttMs: connRtt,
      reason: `Slow connection (${effectiveType.toUpperCase()}${
        connRtt ? `, ${connRtt}ms` : ''
      }) — running in Smart Offline Mode.`,
    };
  }

  return {
    status: 'online',
    isOfflineMode: false,
    manualOffline: false,
    effectiveType,
    downlinkMbps,
    rttMs: connRtt,
    reason: 'Fast connection — all 72 games cached & ready offline.',
  };
}

let state: NetworkState = {
  ...evaluateHardwareSignals(readManualOffline()),
  probing: false,
  lastCheckedAt: Date.now(),
};

function emit(next: NetworkState) {
  state = next;
  listeners.forEach(fn => {
    try {
      fn(state);
    } catch {}
  });
}

let probeInFlight: Promise<NetworkState> | null = null;

export const networkMonitor = {
  getState(): NetworkState {
    return state;
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  setManualOffline(enabled: boolean): void {
    try {
      localStorage.setItem(MANUAL_OFFLINE_KEY, enabled ? '1' : '0');
    } catch {}
    const base = evaluateHardwareSignals(enabled);
    emit({ ...base, probing: false, lastCheckedAt: Date.now() });
    if (!enabled) {
      this.probeNow();
    }
  },

  async probeNow(): Promise<NetworkState> {
    if (probeInFlight) return probeInFlight;

    const base = evaluateHardwareSignals(state.manualOffline);

    // If manually offline or browser explicitly reports offline, skip network probe completely (0ms!)
    if (base.manualOffline || base.status === 'offline') {
      const next: NetworkState = { ...base, probing: false, lastCheckedAt: Date.now() };
      emit(next);
      return next;
    }

    // If hardware API already says 2G / slow-2g / saveData, stay in Smart Offline Mode without stalling
    if (base.status === 'weak' && (base.effectiveType === '2g' || base.effectiveType === 'slow-2g')) {
      const next: NetworkState = { ...base, probing: false, lastCheckedAt: Date.now() };
      emit(next);
      return next;
    }

    emit({ ...state, probing: true });

    probeInFlight = (async () => {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
      const t0 = performance.now();

      try {
        const res = await fetch(`/version.json?ping=${Date.now()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        window.clearTimeout(timeoutId);
        const rtt = Math.max(1, Math.round(performance.now() - t0));

        if (!res.ok) {
          const next: NetworkState = {
            ...base,
            status: 'offline',
            isOfflineMode: true,
            rttMs: rtt,
            probing: false,
            lastCheckedAt: Date.now(),
            reason: 'Server unreachable — switched to Smart Offline Mode.',
          };
          emit(next);
          return next;
        }

        if (rtt > SLOW_RTT_THRESHOLD_MS || base.status === 'weak') {
          const next: NetworkState = {
            ...base,
            status: 'weak',
            isOfflineMode: true,
            rttMs: rtt,
            probing: false,
            lastCheckedAt: Date.now(),
            reason: `Slow network (${rtt}ms latency) — running in Smart Offline Mode.`,
          };
          emit(next);
          return next;
        }

        const next: NetworkState = {
          ...base,
          status: 'online',
          isOfflineMode: false,
          rttMs: rtt,
          probing: false,
          lastCheckedAt: Date.now(),
          reason: `Fast connection (${rtt}ms) — all 72 games cached & offline-ready.`,
        };
        emit(next);
        return next;
      } catch (err) {
        window.clearTimeout(timeoutId);
        const isTimeout = err instanceof DOMException && err.name === 'AbortError';
        const next: NetworkState = {
          ...base,
          status: isTimeout ? 'weak' : 'offline',
          isOfflineMode: true,
          rttMs: isTimeout ? PROBE_TIMEOUT_MS : null,
          probing: false,
          lastCheckedAt: Date.now(),
          reason: isTimeout
            ? 'Weak / stalled network (>1.6s) — initialized in Smart Offline Mode.'
            : 'No internet connection — initialized in Smart Offline Mode.',
        };
        emit(next);
        return next;
      } finally {
        probeInFlight = null;
      }
    })();

    return probeInFlight;
  },
};

// Auto-bind browser & NetworkInformation listeners once
if (typeof window !== 'undefined') {
  const handleBrowserOffline = () => {
    const base = evaluateHardwareSignals(state.manualOffline);
    emit({ ...base, status: 'offline', isOfflineMode: true, probing: false, lastCheckedAt: Date.now() });
  };

  const handleBrowserOnline = () => {
    if (state.manualOffline) return;
    networkMonitor.probeNow();
  };

  window.addEventListener('offline', handleBrowserOffline);
  window.addEventListener('online', handleBrowserOnline);

  const conn = getConn();
  if (conn && typeof conn.addEventListener === 'function') {
    conn.addEventListener('change', () => {
      const base = evaluateHardwareSignals(state.manualOffline);
      emit({ ...base, probing: false, lastCheckedAt: Date.now() });
      if (!base.isOfflineMode) {
        networkMonitor.probeNow();
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !state.manualOffline && navigator.onLine) {
      networkMonitor.probeNow();
    }
  });

  // Run lightweight latency probe right after boot (non-blocking) to catch Lie-Fi / slow networks
  window.setTimeout(() => {
    if (!state.manualOffline) {
      networkMonitor.probeNow();
    }
  }, 450);
}

export function useNetworkStatus(): NetworkState {
  const [net, setNet] = useState<NetworkState>(() => networkMonitor.getState());
  useEffect(() => networkMonitor.subscribe(setNet), []);
  return net;
}
