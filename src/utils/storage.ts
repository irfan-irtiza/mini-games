// Local storage management for profiles, high scores, streaks, and game saves

export interface PlayerProfile {
  id: string;
  name: string;
  avatarColor: string;
  avatarIcon: string;
  createdAt: number;
}

export interface GameStats {
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  currentStreak: number;
  bestStreak: number;
  highScore?: number;
  bestTimeSeconds?: number;
}

export interface UserStorageData {
  activeProfileId: string;
  profiles: PlayerProfile[];
  stats: Record<string, Record<string, GameStats>>; // profileId -> gameId -> stats
  favorites: string[]; // game IDs
  recentlyPlayed: string[]; // game IDs in order
  gameSaves: Record<string, unknown>; // gameId -> state
  bankrolls: Record<string, number>; // profileId -> chip count for Blackjack
}

const STORAGE_KEY = 'gameflayer_hub_data_v1';
const LEGACY_STORAGE_KEY = 'omniplay_hub_data_v1';

const defaultProfile: PlayerProfile = {
  id: 'player_1',
  name: 'Player 1',
  avatarColor: '#ff2a3d',
  avatarIcon: 'P1',
  createdAt: Date.now()
};

const defaultData: UserStorageData = {
  activeProfileId: 'player_1',
  profiles: [defaultProfile],
  stats: {},
  favorites: ['chess', 'ludo', 'blackjack', 'tetris-snake', 'brick-breaker'],
  recentlyPlayed: [],
  gameSaves: {},
  bankrolls: { player_1: 1000 }
};

export const storage = {
  getData(): UserStorageData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return defaultData;
      const parsed = JSON.parse(raw);
      return { ...defaultData, ...parsed };
    } catch {
      return defaultData;
    }
  },

  saveData(data: UserStorageData): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('Failed to save to localStorage', e);
    }
  },

  getActiveProfile(): PlayerProfile {
    const data = this.getData();
    return data.profiles.find(p => p.id === data.activeProfileId) || data.profiles[0] || defaultProfile;
  },

  setActiveProfile(profileId: string): void {
    const data = this.getData();
    if (data.profiles.some(p => p.id === profileId)) {
      data.activeProfileId = profileId;
      if (data.bankrolls[profileId] === undefined) {
        data.bankrolls[profileId] = 1000;
      }
      this.saveData(data);
    }
  },

  createProfile(name: string, color: string, icon = 'P1'): PlayerProfile {
    const data = this.getData();
    const id = 'player_' + Date.now();
    const newProfile: PlayerProfile = {
      id,
      name: name.trim() || 'Player',
      avatarColor: color,
      avatarIcon: icon,
      createdAt: Date.now()
    };
    data.profiles.push(newProfile);
    data.activeProfileId = id;
    data.bankrolls[id] = 1000;
    this.saveData(data);
    return newProfile;
  },

  updateProfile(id: string, updates: Partial<PlayerProfile>): void {
    const data = this.getData();
    const idx = data.profiles.findIndex(p => p.id === id);
    if (idx !== -1) {
      data.profiles[idx] = { ...data.profiles[idx], ...updates };
      this.saveData(data);
    }
  },

  deleteProfile(id: string): void {
    const data = this.getData();
    if (data.profiles.length <= 1) return; // Keep at least one profile
    data.profiles = data.profiles.filter(p => p.id !== id);
    if (data.activeProfileId === id) {
      data.activeProfileId = data.profiles[0].id;
    }
    this.saveData(data);
  },

  recordGameResult(gameId: string, result: 'win' | 'loss' | 'draw', score?: number, timeSeconds?: number): void {
    const data = this.getData();
    const profileId = data.activeProfileId;
    if (!data.stats[profileId]) data.stats[profileId] = {};
    if (!data.stats[profileId][gameId]) {
      data.stats[profileId][gameId] = {
        gamesPlayed: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        currentStreak: 0,
        bestStreak: 0
      };
    }

    const s = data.stats[profileId][gameId];
    s.gamesPlayed += 1;

    if (result === 'win') {
      s.wins += 1;
      s.currentStreak += 1;
      if (s.currentStreak > s.bestStreak) s.bestStreak = s.currentStreak;
    } else if (result === 'loss') {
      s.losses += 1;
      s.currentStreak = 0;
    } else {
      s.draws += 1;
    }

    if (score !== undefined) {
      s.highScore = Math.max(s.highScore ?? 0, score);
    }

    if (timeSeconds !== undefined) {
      s.bestTimeSeconds = s.bestTimeSeconds ? Math.min(s.bestTimeSeconds, timeSeconds) : timeSeconds;
    }

    this.saveData(data);
  },

  getGameStats(gameId: string): GameStats {
    const data = this.getData();
    const profileId = data.activeProfileId;
    return (
      data.stats[profileId]?.[gameId] || {
        gamesPlayed: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        currentStreak: 0,
        bestStreak: 0
      }
    );
  },

  toggleFavorite(gameId: string): boolean {
    const data = this.getData();
    const idx = data.favorites.indexOf(gameId);
    let isFav = false;
    if (idx >= 0) {
      data.favorites.splice(idx, 1);
      isFav = false;
    } else {
      data.favorites.push(gameId);
      isFav = true;
    }
    this.saveData(data);
    return isFav;
  },

  isFavorite(gameId: string): boolean {
    const data = this.getData();
    return data.favorites.includes(gameId);
  },

  addRecentlyPlayed(gameId: string): void {
    const data = this.getData();
    data.recentlyPlayed = [gameId, ...data.recentlyPlayed.filter(id => id !== gameId)].slice(0, 8);
    this.saveData(data);
  },

  getBankroll(): number {
    const data = this.getData();
    const pid = data.activeProfileId;
    return data.bankrolls[pid] ?? 1000;
  },

  setBankroll(amount: number): void {
    const data = this.getData();
    const pid = data.activeProfileId;
    data.bankrolls[pid] = Math.max(0, amount);
    this.saveData(data);
  },

  saveGameState(gameId: string, state: unknown): void {
    const data = this.getData();
    data.gameSaves[gameId] = state;
    this.saveData(data);
  },

  getSavedGameState<T>(gameId: string): T | null {
    const data = this.getData();
    return (data.gameSaves[gameId] as T) || null;
  },

  clearSavedGameState(gameId: string): void {
    const data = this.getData();
    delete data.gameSaves[gameId];
    this.saveData(data);
  }
};
