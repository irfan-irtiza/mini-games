import React, { useState, useEffect, useCallback } from 'react';
import {
  Gem,
  Rocket,
  Flame,
  Crown,
  Star,
  Zap,
  Gamepad2,
  Shield,
  Anchor,
  Trophy,
  Target,
  Music,
  Compass,
  Cpu,
  Feather,
  Sun,
  Moon,
  Key,
  HelpCircle,
} from 'lucide-react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

const ICON_POOL = [
  { key: 'gem', Icon: Gem, color: '#38bdf8' },
  { key: 'rocket', Icon: Rocket, color: '#ff2a3d' },
  { key: 'flame', Icon: Flame, color: '#f97316' },
  { key: 'crown', Icon: Crown, color: '#facc15' },
  { key: 'star', Icon: Star, color: '#fde047' },
  { key: 'zap', Icon: Zap, color: '#a855f7' },
  { key: 'gamepad', Icon: Gamepad2, color: '#ec4899' },
  { key: 'shield', Icon: Shield, color: '#10b981' },
  { key: 'anchor', Icon: Anchor, color: '#60a5fa' },
  { key: 'trophy', Icon: Trophy, color: '#f59e0b' },
  { key: 'target', Icon: Target, color: '#fb7185' },
  { key: 'music', Icon: Music, color: '#c084fc' },
  { key: 'compass', Icon: Compass, color: '#34d399' },
  { key: 'cpu', Icon: Cpu, color: '#22d3ee' },
  { key: 'feather', Icon: Feather, color: '#f472b6' },
  { key: 'sun', Icon: Sun, color: '#fbbf24' },
  { key: 'moon', Icon: Moon, color: '#818cf8' },
  { key: 'key', Icon: Key, color: '#e2e8f0' },
];

const ICON_MAP = Object.fromEntries(ICON_POOL.map(item => [item.key, item]));

interface MemoryCard {
  id: number;
  icon: string;
  isFlipped: boolean;
  isMatched: boolean;
}

export const MemoryMatch: React.FC<GameProps> = ({ mode, players, onGameOver, onTurnChange }) => {
  const [gridSize, setGridSize] = useState<16 | 36>(16);
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [currentTurn, setCurrentTurn] = useState<number>(0);
  const [scores, setScores] = useState<number[]>([0, 0]);
  const [moves, setMoves] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isWon, setIsWon] = useState(false);

  const isMultiplayer = mode === 'pass-and-play' || mode === 'bot';
  const isBotTurn = mode === 'bot' && currentTurn === 1 && !isWon;

  // Initialize Cards
  const initCards = useCallback((size: 16 | 36) => {
    const pairCount = size / 2;
    const icons = ICON_POOL.slice(0, pairCount).map(item => item.key);
    const deck = [...icons, ...icons].sort(() => Math.random() - 0.5);

    setCards(
      deck.map((icon, idx) => ({
        id: idx,
        icon,
        isFlipped: false,
        isMatched: false,
      }))
    );
    setFlippedIndices([]);
    setMoves(0);
    setScores([0, 0]);
    setCurrentTurn(0);
    setIsWon(false);
    setIsProcessing(false);
  }, []);

  useEffect(() => {
    initCards(gridSize);
  }, [gridSize, initCards]);

  // Flip card (immutable state updates, blocks human clicks during bot turn, proper multiplayer victory)
  const flipCard = useCallback(
    (index: number, fromBot = false) => {
      if (isProcessing || isWon) return;
      if (!fromBot && isBotTurn) return;
      const card = cards[index];
      if (!card || card.isFlipped || card.isMatched) return;

      sounds.playCardFlip();
      const newCards = cards.map((c, i) => (i === index ? { ...c, isFlipped: true } : c));
      setCards(newCards);

      const newFlipped = [...flippedIndices, index];
      setFlippedIndices(newFlipped);

      if (newFlipped.length === 2) {
        setIsProcessing(true);
        const nextMoves = moves + 1;
        setMoves(nextMoves);

        const [firstIdx, secondIdx] = newFlipped;
        const firstCard = newCards[firstIdx];
        const secondCard = newCards[secondIdx];

        if (firstCard.icon === secondCard.icon) {
          window.setTimeout(() => {
            sounds.playScore();
            const matchedCards = newCards.map((c, i) =>
              i === firstIdx || i === secondIdx ? { ...c, isMatched: true } : c
            );
            setCards(matchedCards);
            setFlippedIndices([]);
            setIsProcessing(false);

            const nextScores = [...scores];
            if (isMultiplayer) {
              nextScores[currentTurn] += 1;
              setScores(nextScores);
            }

            if (matchedCards.every(c => c.isMatched)) {
              setIsWon(true);
              sounds.playVictory();
              if (isMultiplayer) {
                const isDraw = nextScores[0] === nextScores[1];
                const winIdx = nextScores[0] > nextScores[1] ? 0 : 1;
                onGameOver({
                  isDraw,
                  winnerId: isDraw ? undefined : players[winIdx]?.id,
                  winnerName: isDraw ? undefined : players[winIdx]?.name,
                  score: Math.max(nextScores[0], nextScores[1]) * 100,
                  reason: isDraw
                    ? `Tied ${nextScores[0]}–${nextScores[1]} pairs!`
                    : `${players[winIdx]?.name} found ${nextScores[winIdx]} pairs to win!`,
                });
              } else {
                onGameOver({ score: Math.max(50, 1000 - nextMoves * 15) });
              }
            }
          }, 480);
        } else {
          window.setTimeout(() => {
            sounds.playMove();
            setCards(
              newCards.map((c, i) =>
                i === firstIdx || i === secondIdx ? { ...c, isFlipped: false } : c
              )
            );
            setFlippedIndices([]);
            setIsProcessing(false);

            if (isMultiplayer) {
              const nextTurn = currentTurn === 0 ? 1 : 0;
              setCurrentTurn(nextTurn);
              onTurnChange?.(`${players[nextTurn]?.name}'s Turn`);
            }
          }, 820);
        }
      }
    },
    [cards, currentTurn, flippedIndices, isBotTurn, isMultiplayer, isProcessing, isWon, moves, onGameOver, onTurnChange, players, scores]
  );

  // Two-step reactive Bot Turn Logic (zero stale closures — never soft-locks!)
  useEffect(() => {
    if (!isBotTurn || isProcessing || isWon) return;
    if (flippedIndices.length >= 2) return;

    const available = cards
      .map((c, i) => (!c.isMatched && !c.isFlipped ? i : -1))
      .filter(i => i !== -1);
    if (available.length === 0) return;

    const timer = window.setTimeout(() => {
      const pick = available[Math.floor(Math.random() * available.length)];
      flipCard(pick, true);
    }, flippedIndices.length === 0 ? 600 : 520);

    return () => window.clearTimeout(timer);
  }, [cards, flippedIndices.length, flipCard, isBotTurn, isProcessing, isWon]);

  return (
    <div className="flex flex-col items-center justify-center p-2 max-w-lg mx-auto w-full select-none">
      {/* Top Header */}
      <div className="flex items-center justify-between w-full mb-3 px-2">
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setGridSize(16)}
            className={`px-3 py-1 rounded-lg text-xs font-bold ${
              gridSize === 16 ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            4x4 Grid
          </button>
          <button
            onClick={() => setGridSize(36)}
            className={`px-3 py-1 rounded-lg text-xs font-bold ${
              gridSize === 36 ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            6x6 Grid
          </button>
        </div>

        {isMultiplayer ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-indigo-400">
              {players[0]?.name}: {scores[0]}
            </span>
            <span className="text-xs font-bold text-slate-500">vs</span>
            <span className="text-xs font-bold text-pink-400">
              {players[1]?.name}: {scores[1]}
            </span>
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-xl font-bold text-xs text-slate-300">
            Moves: <span className="text-amber-400">{moves}</span>
          </div>
        )}
      </div>

      {/* Cards Grid */}
      <div
        className={`grid gap-2 sm:gap-2.5 w-full p-3 rounded-3xl arena-frame ${
          gridSize === 16 ? 'grid-cols-4 max-w-[360px]' : 'grid-cols-6 max-w-[420px]'
        }`}
      >
        {cards.map((card, idx) => {
          const entry = ICON_MAP[card.icon];
          const CardIcon = entry?.Icon || Gem;
          return (
            <div
              key={card.id}
              onClick={() => flipCard(idx, false)}
              className={`aspect-square rounded-2xl border flex items-center justify-center cursor-pointer transition-all duration-300 shadow-md ${
                card.isMatched
                  ? 'bg-emerald-950/50 border-emerald-500/45 opacity-65 scale-95'
                  : card.isFlipped
                  ? 'glass-card border-red-500/50 scale-105'
                  : 'glass-well hover:border-red-500/45 hover:scale-105 active:scale-95 text-slate-500'
              }`}
            >
              {card.isFlipped || card.isMatched ? (
                <CardIcon
                  className={gridSize === 16 ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-5 h-5 sm:w-6 sm:h-6'}
                  style={{ color: entry?.color || '#ff2a3d' }}
                />
              ) : (
                <HelpCircle className={gridSize === 16 ? 'w-5 h-5 opacity-45' : 'w-4 h-4 opacity-45'} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
