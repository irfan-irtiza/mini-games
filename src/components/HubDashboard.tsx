import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Star,
  Play,
  Trophy,
  Clock,
  LayoutGrid,
  Crown,
  Spade,
  Gamepad2,
  Brain,
  Bookmark,
  X,
  ChevronRight,
  Flame,
  BellRing,
  WifiOff,
  Wifi,
  RefreshCw,
} from 'lucide-react';
import { GAME_REGISTRY } from '../games/registry';
import { GameMetadata, GameCategory } from '../games/types';
import { storage } from '../utils/storage';
import { sounds } from '../utils/audio';
import { pushNotifications, NotificationStatus } from '../utils/notifications';
import { useNetworkStatus, networkMonitor } from '../utils/network';
import { GameIcon } from './GameIcon';

interface HubDashboardProps {
  onSelectGame: (game: GameMetadata) => void;
}

type CategoryTab = GameCategory | 'all' | 'favorites';
type ModeFilter = 'all' | 'bot' | 'multiplayer' | 'solo';

const CATEGORIES: Array<{
  id: CategoryTab;
  label: string;
  shortLabel: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'all', label: 'All', shortLabel: 'All', Icon: LayoutGrid },
  { id: 'board', label: 'Board', shortLabel: 'Board', Icon: Crown },
  { id: 'card', label: 'Cards', shortLabel: 'Cards', Icon: Spade },
  { id: 'arcade', label: 'Arcade', shortLabel: 'Arcade', Icon: Gamepad2 },
  { id: 'logic', label: 'Logic', shortLabel: 'Logic', Icon: Brain },
  { id: 'favorites', label: 'Saved', shortLabel: 'Saved', Icon: Bookmark },
];

const SHELF_GROUPS: Array<{
  category: GameCategory;
  title: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { category: 'board', title: 'Board & Tabletop', Icon: Crown },
  { category: 'card', title: 'Card & Casino', Icon: Spade },
  { category: 'arcade', title: 'Arcade & Action', Icon: Gamepad2 },
  { category: 'logic', title: 'Logic & Puzzle', Icon: Brain },
];

export const HubDashboard: React.FC<HubDashboardProps> = ({ onSelectGame }) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryTab>('all');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>(() => storage.getData().favorites);
  const [recentlyPlayed] = useState<string[]>(() => storage.getData().recentlyPlayed);
  const [notifPerm, setNotifPerm] = useState<NotificationStatus>(() => pushNotifications.getPermission());
  const [notifBannerDismissed, setNotifBannerDismissed] = useState<boolean>(() =>
    pushNotifications.isPromptDismissed()
  );
  const net = useNetworkStatus();
  const [offlineBannerDismissed, setOfflineBannerDismissed] = useState(false);

  useEffect(() => {
    if (!net.isOfflineMode) {
      setOfflineBannerDismissed(false);
    }
  }, [net.isOfflineMode]);

  useEffect(() => {
    const sync = () => {
      setNotifPerm(pushNotifications.getPermission());
      setNotifBannerDismissed(pushNotifications.isPromptDismissed());
    };
    window.addEventListener('gameflayer:notif-prefs-changed', sync);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('gameflayer:notif-prefs-changed', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  const handleEnablePush = async () => {
    sounds.playScore();
    const res = await pushNotifications.requestAndEnable();
    setNotifPerm(res.status);
    setNotifBannerDismissed(true);
  };

  const toggleFav = (e: React.MouseEvent, gameId: string) => {
    e.stopPropagation();
    sounds.playClick();
    const isNowFav = storage.toggleFavorite(gameId);
    setFavorites(prev => (isNowFav ? [...prev, gameId] : prev.filter(id => id !== gameId)));
  };

  const overviewStats = useMemo(() => {
    const data = storage.getData();
    const profileStats = data.stats[data.activeProfileId] || {};
    let wins = 0;
    let played = 0;
    let bestStreak = 0;
    Object.values(profileStats).forEach(s => {
      wins += s.wins;
      played += s.gamesPlayed;
      if (s.bestStreak > bestStreak) bestStreak = s.bestStreak;
    });
    const winRate = played > 0 ? Math.round((wins / played) * 100) : 0;
    return { wins, played, bestStreak, winRate };
  }, []);

  const filteredGames = useMemo(() => {
    return GAME_REGISTRY.filter(game => {
      if (selectedCategory === 'favorites') {
        if (!favorites.includes(game.id)) return false;
      } else if (selectedCategory !== 'all') {
        if (game.category !== selectedCategory) return false;
      }

      if (modeFilter === 'bot' && !game.supportsBot) return false;
      if (modeFilter === 'multiplayer' && game.maxPlayers < 2) return false;
      if (modeFilter === 'solo' && game.maxPlayers > 1) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          game.title.toLowerCase().includes(q) ||
          game.subtitle.toLowerCase().includes(q) ||
          game.categoryLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [selectedCategory, modeFilter, searchQuery, favorites]);

  const recentGameObjects = useMemo(() => {
    return recentlyPlayed
      .map(id => GAME_REGISTRY.find(g => g.id === id))
      .filter((g): g is GameMetadata => Boolean(g));
  }, [recentlyPlayed]);

  const spotlightGame = recentGameObjects[0] || GAME_REGISTRY.find(g => g.id === 'chess') || GAME_REGISTRY[0];
  const isGroupedView = selectedCategory === 'all' && modeFilter === 'all' && !searchQuery.trim();

  const renderGameCard = (game: GameMetadata) => {
    const isFav = favorites.includes(game.id);
    const stats = storage.getGameStats(game.id);
    const playerText =
      game.minPlayers === game.maxPlayers ? `${game.minPlayers}P` : `${game.minPlayers}–${game.maxPlayers}P`;
    const metaParts = [playerText];
    if (game.supportsBot) metaParts.push('AI');
    if (stats.wins > 0) metaParts.push(`${stats.wins}W`);

    return (
      <div
        key={game.id}
        onClick={() => {
          sounds.playClick();
          onSelectGame(game);
        }}
        className="glass-card glass-card-hover rounded-2xl p-4 flex flex-col justify-between relative group cursor-pointer w-full overflow-hidden"
      >
        <div>
          <div className="flex items-start justify-between gap-3 mb-3">
            <div
              className="w-12 h-12 rounded-xl glass-well game-icon-aura flex items-center justify-center p-1.5 group-hover:scale-105 transition-transform shrink-0"
              style={{ '--card-accent': game.accentColor } as React.CSSProperties}
            >
              <GameIcon gameId={game.id} className="w-full h-full" fallback={game.title[0]} />
            </div>

            <button
              onClick={e => toggleFav(e, game.id)}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isFav
                  ? 'text-[#ff2a3d]'
                  : 'text-slate-600 hover:text-slate-200'
              }`}
              title={isFav ? 'Remove from saved' : 'Save'}
              aria-label={isFav ? 'Remove from saved' : 'Save game'}
            >
              <Star className={`w-4 h-4 ${isFav ? 'fill-[#ff2a3d]' : ''}`} />
            </button>
          </div>

          <h3 className="text-[15px] font-bold text-white group-hover:text-red-300 transition-colors line-clamp-1 tracking-tight">
            {game.title}
          </h3>
          <p className="text-xs text-slate-400 mt-1 line-clamp-1 leading-relaxed">
            {game.subtitle}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 mt-3.5 border-t border-white/[0.06]">
          <span className="text-[11px] font-mono font-medium text-slate-400">
            {metaParts.join(' · ')}
          </span>

          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white/[0.07] group-hover:bg-[#ff2a3d] text-slate-200 group-hover:text-white font-semibold text-[11px] transition-colors shrink-0">
            <Play className="w-2.5 h-2.5 fill-current" />
            <span>Play</span>
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col gap-5 pb-20 w-full overflow-hidden">
      {/* Slim Smart Offline Status Bar */}
      {net.isOfflineMode && !offlineBannerDismissed && (
        <div
          role="status"
          aria-label="Smart Offline Mode Active"
          className="glass-surface rounded-2xl px-3.5 py-2.5 border border-amber-500/30 flex items-center justify-between gap-3 ios-depth-enter"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs font-semibold text-slate-100 truncate">
              {net.status === 'weak' ? 'Weak connection — Offline Mode' : 'Offline Mode'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {net.manualOffline ? (
              <button
                onClick={() => {
                  sounds.playClick();
                  networkMonitor.setManualOffline(false);
                }}
                className="px-2.5 py-1 rounded-lg glass-btn text-[11px] font-semibold text-emerald-300 cursor-pointer"
              >
                Go Online
              </button>
            ) : (
              <button
                onClick={() => {
                  sounds.playClick();
                  networkMonitor.probeNow();
                }}
                disabled={net.probing}
                className="px-2.5 py-1 rounded-lg glass-btn text-[11px] font-semibold text-amber-200 flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3 h-3 ${net.probing ? 'animate-spin' : ''}`} />
                <span>Retry</span>
              </button>
            )}
            <button
              onClick={() => {
                sounds.playClick();
                setOfflineBannerDismissed(true);
              }}
              className="w-7 h-7 rounded-lg glass-btn text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              aria-label="Dismiss offline bar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Slim Notifications Opt-In Bar */}
      {notifPerm !== 'granted' && notifPerm !== 'unsupported' && !notifBannerDismissed && (
        <div className="glass-surface rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BellRing className="w-4 h-4 text-[#ff2a3d] shrink-0" />
            <span className="text-xs font-semibold text-slate-200 truncate">
              {notifPerm === 'denied' ? 'Notifications blocked in browser' : 'Enable update notifications'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {notifPerm === 'default' && (
              <button
                onClick={handleEnablePush}
                className="px-3 py-1 rounded-lg glass-btn-crimson text-white font-bold text-[11px] cursor-pointer"
              >
                Allow
              </button>
            )}
            <button
              onClick={() => {
                sounds.playClick();
                pushNotifications.dismissPrompt();
                setNotifBannerDismissed(true);
              }}
              className="w-7 h-7 rounded-lg glass-btn text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              aria-label="Dismiss notification bar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Minimal Studio Spotlight + Compact Player Stats */}
      <section className="glass-surface rounded-3xl p-4 sm:p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Continue Playing / Spotlight */}
          {spotlightGame && (
            <div className="lg:col-span-7">
              <div
                onClick={() => {
                  sounds.playClick();
                  onSelectGame(spotlightGame);
                }}
                className="rounded-2xl glass-card glass-card-hover p-3.5 sm:p-4 flex items-center gap-3.5 cursor-pointer group"
              >
                <div
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl glass-well game-icon-aura p-2 shrink-0 group-hover:scale-105 transition-transform"
                  style={{ '--card-accent': spotlightGame.accentColor } as React.CSSProperties}
                >
                  <GameIcon gameId={spotlightGame.id} className="w-full h-full" fallback={spotlightGame.title[0]} />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#ff2a3d]">
                    {recentGameObjects.length > 0 ? 'Continue' : 'Featured'}
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-white truncate mt-0.5">
                    {spotlightGame.title}
                  </h2>
                  <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{spotlightGame.subtitle}</p>
                </div>
                <div className="w-10 h-10 rounded-xl glass-btn-crimson text-white flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4 fill-current" />
                </div>
              </div>
            </div>
          )}

          {/* Compact Telemetry + Quiet Connectivity Toggle */}
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl glass-well px-3 py-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Wins</div>
                <div className="text-base font-extrabold font-mono text-white flex items-center gap-1.5 mt-0.5">
                  <Trophy className="w-3.5 h-3.5 text-[#ff2a3d]" />
                  {overviewStats.wins}
                </div>
              </div>
              <div className="rounded-xl glass-well px-3 py-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Rate</div>
                <div className="text-base font-extrabold font-mono text-white mt-0.5">
                  {overviewStats.winRate}%
                </div>
              </div>
              <div className="rounded-xl glass-well px-3 py-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Streak</div>
                <div className="text-base font-extrabold font-mono text-white flex items-center gap-1.5 mt-0.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  {overviewStats.bestStreak}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-medium text-slate-500">{GAME_REGISTRY.length} Games</span>
              <button
                type="button"
                onClick={() => {
                  sounds.playClick();
                  networkMonitor.setManualOffline(!net.manualOffline);
                }}
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                  net.isOfflineMode ? 'text-amber-300' : 'text-emerald-400/90 hover:text-emerald-300'
                }`}
                title="Tap to toggle Smart Offline Mode"
              >
                {net.isOfflineMode ? (
                  <>
                    <WifiOff className="w-3 h-3" />
                    <span>{net.status === 'weak' ? 'Offline (Weak Net)' : 'Offline'}</span>
                  </>
                ) : (
                  <>
                    <Wifi className="w-3 h-3" />
                    <span>{net.rttMs ? `Online · ${net.rttMs}ms` : 'Online'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Sessions */}
      {recentGameObjects.length > 1 && (
        <section className="w-full">
          <div className="flex items-center gap-2 mb-2.5">
            <Clock className="w-3.5 h-3.5 text-[#ff2a3d]" />
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Recent</h3>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1.5 scrollbar-none -mx-3 px-3 sm:mx-0 sm:px-0">
            {recentGameObjects.map(game => (
              <button
                key={game.id}
                onClick={() => {
                  sounds.playClick();
                  onSelectGame(game);
                }}
                className="shrink-0 flex items-center gap-2.5 p-2 pr-3.5 rounded-2xl glass-pill cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-xl glass-well p-1 shrink-0">
                  <GameIcon gameId={game.id} className="w-full h-full" fallback={game.title[0]} />
                </div>
                <span className="text-xs font-bold text-white group-hover:text-red-300 transition-colors max-w-[130px] truncate">
                  {game.title}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Clean Filter Bar */}
      <section className="glass-surface rounded-2xl p-2.5 sm:p-3 flex flex-col gap-2.5">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            {CATEGORIES.map(({ id, label, shortLabel, Icon }) => {
              const active = selectedCategory === id;
              return (
                <button
                  key={id}
                  onClick={() => {
                    sounds.playClick();
                    setSelectedCategory(id);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0 ${
                    active ? 'glass-chip-active text-white' : 'glass-chip text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{label}</span>
                  <span className="sm:hidden">{shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-60 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <input
              type="text"
              placeholder="Search games..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-8 py-1.5 rounded-xl glass-well focus:border-red-500/50 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer z-10"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Minimal Mode Switch */}
        <div className="flex items-center gap-1.5 pt-2 border-t border-white/[0.06]">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'bot', label: 'AI' },
              { id: 'multiplayer', label: 'Local' },
              { id: 'solo', label: 'Solo' },
            ] as const
          ).map(m => (
            <button
              key={m.id}
              onClick={() => {
                sounds.playClick();
                setModeFilter(m.id);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                modeFilter === m.id
                  ? 'glass-chip border-red-500/45 text-white'
                  : 'text-slate-400 hover:text-slate-200 transition-colors'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </section>

      {/* Curated Shelves OR Focused Grid */}
      {isGroupedView ? (
        <div className="flex flex-col gap-8">
          {SHELF_GROUPS.map(({ category, title, Icon }) => {
            const items = GAME_REGISTRY.filter(g => g.category === category);
            return (
              <section key={category} className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3 pb-1">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-[#ff2a3d]" />
                    <h3 className="text-sm sm:text-base font-extrabold text-white tracking-tight">{title}</h3>
                  </div>
                  <button
                    onClick={() => {
                      sounds.playClick();
                      setSelectedCategory(category);
                    }}
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <span>See all</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {items.map(renderGameCard)}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 w-full">
          {filteredGames.map(renderGameCard)}
        </section>
      )}

      {/* Empty State */}
      {filteredGames.length === 0 && (
        <div className="glass-surface rounded-3xl text-center py-12 px-6 flex flex-col items-center">
          <Search className="w-5 h-5 text-slate-500 mb-2" />
          <h4 className="text-sm font-bold text-white">No games found</h4>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setModeFilter('all');
            }}
            className="mt-3 px-4 py-1.5 rounded-xl glass-btn-crimson text-white text-xs font-bold cursor-pointer"
          >
            Reset
          </button>
        </div>
      )}
    </div>
  );
};
