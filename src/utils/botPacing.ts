import { GameDifficulty } from '../games/types';

/**
 * Generates a realistic, organic deliberation delay (in milliseconds)
 * so AI bots feel natural and readable rather than moving instantaneously.
 */
export function getBotThinkDelay(
  difficulty: GameDifficulty = 'medium',
  pace: 'quick' | 'standard' | 'tactical' = 'standard'
): number {
  const baseMap: Record<'quick' | 'standard' | 'tactical', number> = {
    quick: 820,
    standard: 1120,
    tactical: 1380,
  };
  const diffOffset = difficulty === 'hard' ? 260 : difficulty === 'medium' ? 120 : 0;
  const organicJitter = Math.round(((Math.random() + Math.random()) / 2) * 520 - 160);
  return Math.max(700, baseMap[pace] + diffOffset + organicJitter);
}
