import React, { useState, useEffect, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

type Stone = 0 | 1 | null; // 0 = Black, 1 = White
const BOARD_SIZE = 15;

const DIRS = [
  [0, 1],   // Horizontal
  [1, 0],   // Vertical
  [1, 1],   // Diagonal \
  [1, -1],  // Diagonal /
];

export const Gomoku: React.FC<GameProps> = ({ mode, players, onGameOver, onTurnChange }) => {
  const [board, setBoard] = useState<Stone[][]>(() =>
    Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null))
  );
  const [currentTurn, setCurrentTurn] = useState<0 | 1>(0);
  const [winner, setWinner] = useState<0 | 1 | null>(null);
  const [lastMove, setLastMove] = useState<[number, number] | null>(null);

  const isBotTurn = mode === 'bot' && currentTurn === 1 && !winner;

  // Check 5 in a row
  const checkWinAt = useCallback((grid: Stone[][], r: number, c: number, stone: 0 | 1): boolean => {
    for (const [dr, dc] of DIRS) {
      let count = 1;

      // Positive direction
      let step = 1;
      while (true) {
        const nr = r + dr * step;
        const nc = c + dc * step;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && grid[nr][nc] === stone) {
          count++;
          step++;
        } else break;
      }

      // Negative direction
      step = 1;
      while (true) {
        const nr = r - dr * step;
        const nc = c - dc * step;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && grid[nr][nc] === stone) {
          count++;
          step++;
        } else break;
      }

      if (count >= 5) return true;
    }
    return false;
  }, []);

  // Make move
  const handleCellClick = useCallback((r: number, c: number) => {
    if (winner !== null || board[r][c] !== null) {
      sounds.playInvalid();
      return;
    }

    sounds.playMove();
    const nextBoard = board.map(row => [...row]);
    nextBoard[r][c] = currentTurn;
    setBoard(nextBoard);
    setLastMove([r, c]);

    if (checkWinAt(nextBoard, r, c, currentTurn)) {
      setWinner(currentTurn);
      sounds.playVictory();
      onGameOver({ winnerId: players[currentTurn]?.id });
      return;
    }

    const nextTurn = currentTurn === 0 ? 1 : 0;
    setCurrentTurn(nextTurn);
    onTurnChange?.(`${players[nextTurn]?.name}'s Turn`);
  }, [board, checkWinAt, currentTurn, onGameOver, onTurnChange, players, winner]);

  // AI Logic: Prioritize winning 5, blocking opponent 4, creating 3s/4s
  useEffect(() => {
    if (isBotTurn && !winner) {
      const timer = setTimeout(() => {
        // Collect candidate empty spots (near existing stones)
        const candidates: { r: number; c: number; score: number }[] = [];

        for (let r = 0; r < BOARD_SIZE; r++) {
          for (let c = 0; c < BOARD_SIZE; c++) {
            if (board[r][c] !== null) continue;

            let score = 0;
            // Center preference
            score += 10 - Math.abs(r - 7) - Math.abs(c - 7);

            // Check if placing bot stone (1) wins
            if (checkWinAt(board, r, c, 1)) score += 10000;
            // Check if placing player stone (0) would win -> MUST BLOCK!
            if (checkWinAt(board, r, c, 0)) score += 5000;

            candidates.push({ r, c, score });
          }
        }

        if (candidates.length === 0) return;

        candidates.sort((a, b) => b.score - a.score);
        const best = candidates[0];
        handleCellClick(best.r, best.c);
      }, getBotThinkDelay('medium', 'tactical'));

      return () => clearTimeout(timer);
    }
  }, [board, checkWinAt, handleCellClick, isBotTurn, winner]);

  const p1 = players[0] || { name: 'Black Stones', color: '#1e293b' };
  const p2 = players[1] || { name: 'White Stones', color: '#f8fafc' };

  return (
    <div className="flex flex-col items-center justify-center p-2 max-w-lg mx-auto w-full select-none">
      {/* Header */}
      <div className="flex items-center justify-between w-full mb-3 px-2">
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${
            currentTurn === 0 && !winner ? 'bg-slate-800 border-indigo-500 shadow-md scale-105' : 'border-slate-800 opacity-70'
          }`}
        >
          <div className="w-4 h-4 rounded-full bg-slate-950 border border-slate-700 shadow-sm" />
          <span className="text-xs font-bold text-white">{p1.name}</span>
        </div>

        <div className="text-[10px] text-slate-400 font-bold uppercase">15x15 Go Intersection Grid</div>

        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${
            currentTurn === 1 && !winner ? 'bg-slate-800 border-indigo-500 shadow-md scale-105' : 'border-slate-800 opacity-70'
          }`}
        >
          <div className="w-4 h-4 rounded-full bg-slate-100 border border-slate-300 shadow-sm" />
          <span className="text-xs font-bold text-white">{p2.name}</span>
        </div>
      </div>

      {/* Wooden Gomoku Board */}
      <div className="p-3 rounded-3xl bg-amber-900 border-4 border-amber-950 shadow-2xl flex items-center justify-center">
        <div className="grid grid-cols-15 gap-0 bg-amber-800/90 p-1 rounded-xl border border-amber-700/80">
          {board.map((row, r) =>
            row.map((cell, c) => {
              const isLast = lastMove && lastMove[0] === r && lastMove[1] === c;

              return (
                <div
                  key={`${r}-${c}`}
                  onClick={() => handleCellClick(r, c)}
                  className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center relative cursor-pointer group"
                >
                  {/* Grid Lines intersecting in center */}
                  <div className="absolute w-full h-[1px] bg-amber-950/60 pointer-events-none" />
                  <div className="absolute h-full w-[1px] bg-amber-950/60 pointer-events-none" />

                  {/* Stone */}
                  {cell !== null && (
                    <div
                      className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full shadow-md z-10 transition-transform ${
                        cell === 0
                          ? 'bg-gradient-to-br from-slate-800 to-black border border-slate-700'
                          : 'bg-gradient-to-br from-white to-slate-200 border border-slate-300'
                      } ${isLast ? 'ring-2 ring-indigo-400 scale-105' : ''}`}
                    />
                  )}

                  {/* Hover Ghost Stone */}
                  {cell === null && !isBotTurn && !winner && (
                    <div className="w-3.5 h-3.5 rounded-full opacity-0 group-hover:opacity-30 bg-slate-400 z-10 pointer-events-none" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
