import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { HubDashboard } from './components/HubDashboard';
import { GameWrapper } from './components/GameWrapper';
import { ProfileModal } from './components/ProfileModal';
import { UpdatePrompt } from './components/UpdatePrompt';
import { NotificationToastHost } from './components/NotificationToastHost';
import { InstallAppPrompt } from './components/InstallAppPrompt';
import { LiquidGlassEngine } from './components/LiquidGlassEngine';
import { GameMetadata } from './games/types';
import { GAME_REGISTRY, getGameById } from './games/registry';
import { storage, PlayerProfile } from './utils/storage';
import { sounds } from './utils/audio';
import { pushNotifications } from './utils/notifications';

export type HistoryView = 'hub' | 'profile' | 'game' | 'game-active' | 'rules';

export interface AppHistoryState {
  view: HistoryView;
  gameId?: string;
}

const parseHash = (): AppHistoryState => {
  const hash = window.location.hash || '#/';
  if (hash === '#/profile') return { view: 'profile' };
  const rulesMatch = hash.match(/^#\/game\/([a-z0-9-]+)\/rules$/i);
  if (rulesMatch) return { view: 'rules', gameId: rulesMatch[1] };
  const playMatch = hash.match(/^#\/game\/([a-z0-9-]+)\/play$/i);
  if (playMatch) return { view: 'game-active', gameId: playMatch[1] };
  const gameMatch = hash.match(/^#\/game\/([a-z0-9-]+)$/i);
  if (gameMatch) return { view: 'game', gameId: gameMatch[1] };
  return { view: 'hub' };
};

export const App: React.FC = () => {
  const [selectedGame, setSelectedGame] = useState<GameMetadata | null>(() => {
    const parsed = parseHash();
    return parsed.gameId ? getGameById(parsed.gameId) || null : null;
  });
  const [activeProfile, setActiveProfile] = useState<PlayerProfile>(() => storage.getActiveProfile());
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [historyView, setHistoryView] = useState<HistoryView>(() => parseHash().view);

  const hubScrollYRef = useRef(0);
  const selectedGameRef = useRef<GameMetadata | null>(selectedGame);
  const profileOpenRef = useRef(isProfileModalOpen);

  selectedGameRef.current = selectedGame;
  profileOpenRef.current = isProfileModalOpen;

  const restoreHubScroll = useCallback(() => {
    requestAnimationFrame(() => {
      window.scrollTo({ top: hubScrollYRef.current, behavior: 'instant' as ScrollBehavior });
    });
  }, []);

  // Auto-enroll / refresh real background VAPID Web Push subscription on boot when already permitted
  useEffect(() => {
    if (pushNotifications.getPermission() === 'granted' && pushNotifications.getPrefs().enabled) {
      void pushNotifications.syncBackgroundPush();
    }
    const onOnline = () => {
      if (pushNotifications.getPermission() === 'granted' && pushNotifications.getPrefs().enabled) {
        void pushNotifications.syncBackgroundPush();
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  // Seed a clean root history entry on initial load
  useEffect(() => {
    const initial = parseHash();
    const initialGame = initial.gameId ? getGameById(initial.gameId) : null;

    if (initialGame) {
      window.history.replaceState({ view: 'hub' } as AppHistoryState, '', '#/');
      window.history.pushState(
        { view: 'game', gameId: initialGame.id } as AppHistoryState,
        '',
        `#/game/${initialGame.id}`
      );
      if (initialGame.maxPlayers <= 1) {
        window.history.pushState(
          { view: 'game-active', gameId: initialGame.id } as AppHistoryState,
          '',
          `#/game/${initialGame.id}/play`
        );
        setHistoryView('game-active');
      } else {
        setHistoryView('game');
      }
    } else if (initial.view === 'profile') {
      window.history.replaceState({ view: 'hub' } as AppHistoryState, '', '#/');
      window.history.pushState({ view: 'profile' } as AppHistoryState, '', '#/profile');
      setIsProfileModalOpen(true);
      setHistoryView('profile');
    } else {
      window.history.replaceState({ view: 'hub' } as AppHistoryState, '', '#/');
      setHistoryView('hub');
    }
  }, []);

  // Native popstate synchronization — zero pushState hacks inside popstate!
  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      const state = (e.state as AppHistoryState | null) || parseHash();
      const view = state.view || 'hub';
      setHistoryView(view);

      if (view === 'hub') {
        if (profileOpenRef.current) {
          sounds.playClick();
          setIsProfileModalOpen(false);
        }
        if (selectedGameRef.current) {
          sounds.playClick();
          setSelectedGame(null);
          restoreHubScroll();
        }
        return;
      }

      if (view === 'profile') {
        setSelectedGame(null);
        setIsProfileModalOpen(true);
        return;
      }

      if (view === 'game' || view === 'game-active' || view === 'rules') {
        const found = state.gameId ? getGameById(state.gameId) : null;
        if (found) {
          setIsProfileModalOpen(false);
          if (selectedGameRef.current?.id !== found.id) {
            setSelectedGame(found);
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          }
        } else {
          setSelectedGame(null);
          setHistoryView('hub');
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [restoreHubScroll]);

  const openGame = useCallback((game: GameMetadata) => {
    if (!selectedGameRef.current) {
      hubScrollYRef.current = window.scrollY;
    }
    setIsProfileModalOpen(false);
    setSelectedGame(game);
    window.history.pushState(
      { view: 'game', gameId: game.id } as AppHistoryState,
      '',
      `#/game/${game.id}`
    );
    if (game.maxPlayers <= 1) {
      // Solo games start immediately, so push active guard layer on the user gesture
      window.history.pushState(
        { view: 'game-active', gameId: game.id } as AppHistoryState,
        '',
        `#/game/${game.id}/play`
      );
      setHistoryView('game-active');
    } else {
      setHistoryView('game');
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openProfile = useCallback(() => {
    setIsProfileModalOpen(true);
    setHistoryView('profile');
    if ((window.history.state as AppHistoryState | null)?.view !== 'profile') {
      window.history.pushState({ view: 'profile' } as AppHistoryState, '', '#/profile');
    }
  }, []);

  const closeProfile = useCallback(() => {
    sounds.playClick();
    if ((window.history.state as AppHistoryState | null)?.view === 'profile') {
      window.history.back();
    } else {
      setIsProfileModalOpen(false);
      setHistoryView('hub');
    }
  }, []);

  const pushGameSubView = useCallback((view: 'game-active' | 'rules', gameId: string) => {
    const suffix = view === 'rules' ? 'rules' : 'play';
    const cur = window.history.state as AppHistoryState | null;
    if (cur?.view === view && cur?.gameId === gameId) return;
    window.history.pushState(
      { view, gameId } as AppHistoryState,
      '',
      `#/game/${gameId}/${suffix}`
    );
    setHistoryView(view);
  }, []);

  const exitGameToHub = useCallback(() => {
    const cur = window.history.state as AppHistoryState | null;
    if (cur?.view === 'rules') {
      window.history.go(-3);
    } else if (cur?.view === 'game-active') {
      window.history.go(-2);
    } else if (cur?.view === 'game') {
      window.history.back();
    } else {
      setSelectedGame(null);
      setHistoryView('hub');
      window.history.replaceState({ view: 'hub' } as AppHistoryState, '', '#/');
      restoreHubScroll();
    }
  }, [restoreHubScroll]);

  const handleSelectRandomGame = () => {
    sounds.playScore();
    const randomIndex = Math.floor(Math.random() * GAME_REGISTRY.length);
    openGame(GAME_REGISTRY[randomIndex]);
  };

  return (
    <div className="min-h-screen studio-backdrop text-slate-100 flex flex-col antialiased selection:bg-[#ff2a3d] selection:text-white relative overflow-x-clip">
      {/* Living Ambient Depth Layer behind Frosted Glass Tiers */}
      <div className="liquid-aurora-layer" aria-hidden="true">
        <div className="liquid-aurora-orb-a" />
        <div className="liquid-aurora-orb-b" />
      </div>

      {!selectedGame && (
        <Navbar
          activeProfile={activeProfile}
          onOpenProfileModal={openProfile}
          onSelectRandomGame={handleSelectRandomGame}
        />
      )}

      <div
        className={`relative z-10 flex-1 flex flex-col ios-depth-stage ${
          isProfileModalOpen ? 'ios-depth-receded' : ''
        }`}
      >
        {selectedGame ? (
          <div key={`game-${selectedGame.id}`} className="flex-1 flex flex-col ios-depth-enter">
            <GameWrapper
              game={selectedGame}
              activeProfile={activeProfile}
              historyView={historyView}
              onPushSubView={pushGameSubView}
              onBackToHub={exitGameToHub}
            />
          </div>
        ) : (
          <main key="hub" className="flex-1 pt-[64px] sm:pt-[78px] ios-depth-enter">
            <HubDashboard onSelectGame={openGame} />
          </main>
        )}

        {!selectedGame && (
          <footer className="border-t border-white/[0.06] py-4 px-4 text-[11px] text-slate-500 bg-black/45 backdrop-blur-2xl">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
              <span className="font-bold text-slate-300 uppercase tracking-wider">
                Game<span className="text-[#ff2a3d]">Flayer</span>
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                v{typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.9.0'}
              </span>
            </div>
          </footer>
        )}
      </div>

      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={closeProfile}
        activeProfile={activeProfile}
        onProfileChange={p => setActiveProfile(p)}
      />

      <LiquidGlassEngine />
      <NotificationToastHost />
      <InstallAppPrompt />
      <UpdatePrompt />
    </div>
  );
};

export default App;
