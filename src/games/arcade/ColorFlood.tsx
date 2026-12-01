import React, { useState, useEffect } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { RotateCcw } from 'lucide-react';

const SIZE = 12;
const MAX_MOVES = 22;
const PALETTE = [
  { id: 0, hex: '#ff2a3d', label: 'Crimson' },
  { id: 1, hex: '#38bdf8', label: 'Cyan' },
  { id: 2, hex: '#facc15', label: 'Gold' },
  { id: 3, hex: '#10b981', label: 'Emerald' },
  { id: 4, hex: '#a855f7', label: 'Violet' },
  { id: 5, hex: '#f97316', label: 'Amber' },
];

export const ColorFlood: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [board, setBoard] = useState<number[][]>([]);
  const [moves, setMoves] = useState(0);
  const [ended, setEnded] = useState(false);

  const initBoard = () => {
    const g = Array.from({ length: SIZE }, () =>
      Array.from({ length: SIZE }, () => Math.floor(Math.random() * PALETTE.length))
    );
    setBoard(g);
    setMoves(0);
    setEnded(false);
    onScoreUpdate?.(0);
    sounds.playTileMerge();
  };

  useEffect(() => {
    initBoard();
  }, []);

  const floodWith = (targetColor: number) => {
    if (ended || board.length === 0) return;
    const origColor = board[0][0];
    if (origColor === targetColor) return;

    const next = board.map(r => [...r]);
    const visited = new Set<string>(['0,0']);
    const q: [number, number][] = [[0, 0]];

    while (q.length > 0) {
      const [r, c] = q.shift()!;
      next[r][c] = targetColor;
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        const k = `${nr},${nc}`;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && !visited.has(k) && next[nr][nc] === origColor) {
          visited.add(k);
          q.push([nr, nc]);
        }
      }
    }

    const nextMoves = moves + 1;
    setBoard(next);
    setMoves(nextMoves);
    sounds.playTileMerge();

    // Calculate flooded coverage
    const first = next[0][0];
    const unified = next.every(row => row.every(cell => cell === first));
    if (unified) {
      setEnded(true);
      const finalScore = Math.max(200, (MAX_MOVES - nextMoves + 1) * 100 + 300);
      onScoreUpdate?.(finalScore);
      sounds.playVictory();
      onGameOver({
        score: finalScore,
        reason: `Unified all 144 mosaic tiles in ${nextMoves} moves (${MAX_MOVES - nextMoves} under par)!`,
        stats: [
          { label: 'Moves Used', value: `${nextMoves} / ${MAX_MOVES}` },
          { label: 'Board Size', value: '12 × 12' },
        ],
      });
    } else if (nextMoves >= MAX_MOVES) {
      setEnded(true);
      sounds.playDefeat();
      onGameOver({
        score: 0,
        reason: `Reached the ${MAX_MOVES}-move limit before flooding the entire 12×12 mosaic.`,
        stats: [{ label: 'Moves Used', value: `${nextMoves} / ${MAX_MOVES}` }],
      });
    }
  };

  const activeColor = board[0]?.[0] ?? 0;

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto select-none gap-3">
      <div className="w-full glass-panel rounded-2xl px-4 py-2.5 flex items-center justify-between">
        <div className="text-xs font-bold text-slate-300">
          Moves <span className="font-mono text-white text-base ml-1">{moves} / {MAX_MOVES}</span>
        </div>
        <button
          onClick={initBoard}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> New Mosaic
        </button>
      </div>

      {/* 12x12 Glass Jewel Mosaic */}
      <div className="w-full aspect-square max-w-[400px] p-2.5 rounded-3xl arena-frame grid grid-cols-12 gap-0.5">
        {board.map((row, r) =>
          row.map((colIdx, c) => (
            <div
              key={`${r}-${c}`}
              style={{ backgroundColor: PALETTE[colIdx].hex }}
              className={`rounded-[3px] transition-colors duration-200 ${
                r === 0 && c === 0 ? 'ring-2 ring-white z-10' : ''
              }`}
            />
          ))
        )}
      </div>

      {/* 6 Color Swatch Controls */}
      <div className="w-full glass-panel rounded-2xl p-3 flex items-center justify-between gap-2">
        {PALETTE.map(sw => {
          const isCur = activeColor === sw.id;
          return (
            <button
              key={sw.id}
              disabled={isCur || ended}
              onClick={() => floodWith(sw.id)}
              style={{ backgroundColor: sw.hex }}
              className={`h-11 flex-1 rounded-xl border-2 transition-all cursor-pointer active:scale-90 ${
                isCur
                  ? 'border-white scale-90 opacity-45 cursor-default'
                  : 'border-white/25 hover:scale-105 shadow-lg'
              }`}
              title={sw.label}
            />
          );
        })}
      </div>
    </div>
  );
};
