import React from 'react';

export type GameCategory = 'board' | 'card' | 'arcade' | 'logic' | 'word';
export type GameDifficulty = 'easy' | 'medium' | 'hard';
export type GamePlayMode = 'bot' | 'pass-and-play' | 'solo';

export interface GamePlayer {
  id: string;
  name: string;
  color: string;
  isBot: boolean;
}

export interface GameOverStat {
  label: string;
  value: string | number;
}

export interface GameOverResult {
  winnerId?: string;
  winnerName?: string;
  isDraw?: boolean;
  score?: number;
  timeSeconds?: number;
  reason?: string;
  stats?: GameOverStat[];
}

export interface GameProps {
  mode: GamePlayMode;
  difficulty: GameDifficulty;
  playerCount: number;
  players: GamePlayer[];
  onGameOver: (result: GameOverResult) => void;
  onScoreUpdate?: (score: number) => void;
  onTurnChange?: (turnInfo: string) => void;
}

export interface GameMetadata {
  id: string;
  title: string;
  subtitle: string;
  category: GameCategory;
  categoryLabel: string;
  minPlayers: number;
  maxPlayers: number;
  supportsBot: boolean;
  difficultyLevels?: GameDifficulty[];
  rulesSummary: string[];
  icon: string; // Emoji / icon badge
  accentColor: string;
  component: React.ComponentType<GameProps>;
}
