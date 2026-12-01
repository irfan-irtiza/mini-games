import React, { useState, useEffect, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

// Pits index layout:
// Player 2 (Top):   12  11  10   9   8   7
// Store 2 (Left): 13                       Store 1 (Right): 6
// Player 1 (Bottom): 0   1   2   3   4   5

const P1_PITS = [0, 1, 2, 3, 4, 5];
const P1_STORE = 6;
const P2_PITS = [7, 8, 9, 10, 11, 12];
const P2_STORE = 13;

export const Mancala: React.FC<GameProps> = ({ mode, difficulty, players, onGameOver, onTurnChange }) => {
  const [board, setBoard] = useState<number[]>(() => {
    const pits = Array(14).fill(4);
    pits[P1_STORE] = 0;
    pits[P2_STORE] = 0;
    return pits;
  });

  const [currentTurn, setCurrentTurn] = useState<0 | 1>(0); // 0 = Player 1, 1 = Player 2
  const [extraTurnNotice, setExtraTurnNotice] = useState<string | null>(null);
  const [animatingPit, setAnimatingPit] = useState<number | null>(null);
  const [gameOver, setGameOver] = useState(false);

  const isBotTurn = mode === 'bot' && currentTurn === 1 && !gameOver;

  const isP1Empty = (pits: number[]) => P1_PITS.every(idx => pits[idx] === 0);
  const isP2Empty = (pits: number[]) => P2_PITS.every(idx => pits[idx] === 0);

  // Sowing logic
  const makeMove = useCallback((pitIndex: number) => {
    if (gameOver || board[pitIndex] === 0) return;
    if (currentTurn === 0 && !P1_PITS.includes(pitIndex)) return;
    if (currentTurn === 1 && !P2_PITS.includes(pitIndex)) return;

    sounds.playMove();
    setAnimatingPit(pitIndex);

    const newBoard = [...board];
    let seeds = newBoard[pitIndex];
    newBoard[pitIndex] = 0;

    let current = pitIndex;
    while (seeds > 0) {
      current = (current + 1) % 14;
      // Skip opponent's store
      if (currentTurn === 0 && current === P2_STORE) continue;
      if (currentTurn === 1 && current === P1_STORE) continue;

      newBoard[current] += 1;
      seeds--;
    }

    // Check Capture:
    // If last seed landed in an empty pit on player's own side and opposite pit has seeds
    const isP1Side = P1_PITS.includes(current);
    const isP2Side = P2_PITS.includes(current);

    if (currentTurn === 0 && isP1Side && newBoard[current] === 1) {
      const opposite = 12 - current;
      if (newBoard[opposite] > 0) {
        newBoard[P1_STORE] += newBoard[opposite] + 1;
        newBoard[opposite] = 0;
        newBoard[current] = 0;
        sounds.playCapture();
      }
    } else if (currentTurn === 1 && isP2Side && newBoard[current] === 1) {
      const opposite = 12 - current;
      if (newBoard[opposite] > 0) {
        newBoard[P2_STORE] += newBoard[opposite] + 1;
        newBoard[opposite] = 0;
        newBoard[current] = 0;
        sounds.playCapture();
      }
    }

    // Check Extra Turn:
    // Landed in own store
    const gotExtraTurn = (currentTurn === 0 && current === P1_STORE) || (currentTurn === 1 && current === P2_STORE);

    // Check Game End condition
    if (isP1Empty(newBoard) || isP2Empty(newBoard)) {
      // Sweep remaining seeds
      P1_PITS.forEach(idx => {
        newBoard[P1_STORE] += newBoard[idx];
        newBoard[idx] = 0;
      });
      P2_PITS.forEach(idx => {
        newBoard[P2_STORE] += newBoard[idx];
        newBoard[idx] = 0;
      });

      setBoard(newBoard);
      setGameOver(true);
      setAnimatingPit(null);

      const p1Score = newBoard[P1_STORE];
      const p2Score = newBoard[P2_STORE];

      if (p1Score > p2Score) {
        sounds.playVictory();
        onGameOver({
          winnerId: players[0]?.id,
          score: p1Score,
          reason: `${players[0]?.name} harvested ${p1Score} seeds against ${p2Score} in the opponent's store!`,
          stats: [{ label: players[0]?.name || 'P1', value: `${p1Score} seeds` }, { label: players[1]?.name || 'P2', value: `${p2Score} seeds` }],
        });
      } else if (p2Score > p1Score) {
        sounds.playVictory();
        onGameOver({
          winnerId: players[1]?.id,
          score: p2Score,
          reason: `${players[1]?.name} out-harvested ${p2Score} seeds to ${p1Score}!`,
          stats: [{ label: players[1]?.name || 'P2', value: `${p2Score} seeds` }, { label: players[0]?.name || 'P1', value: `${p1Score} seeds` }],
        });
      } else {
        sounds.playScore();
        onGameOver({
          isDraw: true,
          score: p1Score,
          reason: `Even harvest — both stores finished with ${p1Score} seeds apiece.`,
        });
      }
      return;
    }

    setBoard(newBoard);
    setAnimatingPit(null);

    if (gotExtraTurn) {
      sounds.playScore();
      const pName = currentTurn === 0 ? players[0]?.name : players[1]?.name;
      setExtraTurnNotice(`Extra turn for ${pName}!`);
      setTimeout(() => setExtraTurnNotice(null), 1800);
    } else {
      setExtraTurnNotice(null);
      const next = currentTurn === 0 ? 1 : 0;
      setCurrentTurn(next);
      onTurnChange?.(`${players[next]?.name}'s Turn`);
    }
  }, [board, currentTurn, gameOver, onGameOver, onTurnChange, players]);

  // AI Decision logic
  useEffect(() => {
    if (isBotTurn) {
      const legalPits = P2_PITS.filter(p => board[p] > 0);
      if (legalPits.length === 0) return;

      const timer = setTimeout(() => {
        let chosen = legalPits[0];

        if (difficulty === 'easy') {
          chosen = legalPits[Math.floor(Math.random() * legalPits.length)];
        } else {
          // Simulate exact sowing (skipping P1_STORE = 6) for accurate extra-turn & capture prediction
          const simulateLanding = (startPit: number) => {
            let seeds = board[startPit];
            let cur = startPit;
            while (seeds > 0) {
              cur = (cur + 1) % 14;
              if (cur === P1_STORE) continue;
              seeds--;
            }
            return cur;
          };

          const extraTurnMove = legalPits.find(p => simulateLanding(p) === P2_STORE);
          if (extraTurnMove !== undefined) {
            chosen = extraTurnMove;
          } else {
            let bestCaptureVal = -1;
            let captureMove: number | null = null;
            for (const p of legalPits) {
              const land = simulateLanding(p);
              if (P2_PITS.includes(land) && (board[land] === 0 || (land === p && board[p] === 13))) {
                const opp = 12 - land;
                if (board[opp] > bestCaptureVal) {
                  bestCaptureVal = board[opp];
                  captureMove = p;
                }
              }
            }

            if (captureMove !== null && bestCaptureVal > 0) {
              chosen = captureMove;
            } else {
              // Medium/Hard: Choose pit that gives max store gain or preserves defense
              chosen = legalPits.reduce((best, cur) => (board[cur] > board[best] ? cur : best), legalPits[0]);
            }
          }
        }

        makeMove(chosen);
      }, getBotThinkDelay(difficulty, 'standard'));
      return () => clearTimeout(timer);
    }
  }, [board, difficulty, isBotTurn, makeMove]);

  const p1 = players[0] || { name: 'Player 1', color: '#6366f1' };
  const p2 = players[1] || { name: 'Player 2', color: '#ec4899' };

  return (
    <div className="flex flex-col items-center justify-center p-3 max-w-xl mx-auto w-full">
      {/* Turn & Extra notice */}
      <div className="flex items-center justify-between w-full mb-3 px-2">
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
            currentTurn === 1 && !gameOver ? 'bg-pink-500/20 border-pink-500 shadow-md' : 'border-slate-800 opacity-70'
          }`}
        >
          <div className="w-3.5 h-3.5 rounded-full bg-pink-500" />
          <span className="text-xs font-semibold text-slate-200">{p2.name}</span>
          <span className="text-xs font-bold text-pink-400">({board[P2_STORE]})</span>
        </div>

        {extraTurnNotice && (
          <div className="text-xs text-amber-300 font-bold px-3 py-1 rounded-full bg-amber-950/60 border border-amber-500/50 animate-bounce">
            {extraTurnNotice}
          </div>
        )}

        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
            currentTurn === 0 && !gameOver ? 'bg-indigo-500/20 border-indigo-500 shadow-md' : 'border-slate-800 opacity-70'
          }`}
        >
          <div className="w-3.5 h-3.5 rounded-full bg-indigo-500" />
          <span className="text-xs font-semibold text-slate-200">{p1.name}</span>
          <span className="text-xs font-bold text-indigo-400">({board[P1_STORE]})</span>
        </div>
      </div>

      {/* Responsive Obsidian-Walnut Mancala Board (Fits 390px cleanly with zero clipping) */}
      <div className="arena-frame w-full max-w-[460px] p-2.5 sm:p-4 rounded-3xl grid grid-cols-[48px_1fr_48px] sm:grid-cols-[64px_1fr_64px] items-center gap-1.5 sm:gap-3 select-none">
        {/* Left Store: Player 2 (P2_STORE = 13) */}
        <div className="flex flex-col items-center">
          <span className="text-[9px] sm:text-[11px] font-bold text-pink-400 mb-1 truncate max-w-[48px] sm:max-w-[64px]">{p2.name}</span>
          <div className="w-full h-36 sm:h-48 rounded-2xl bg-amber-950/90 shadow-inner border-2 border-amber-800/80 flex flex-col items-center justify-center p-1 relative">
            <span className="text-xl sm:text-3xl font-extrabold text-amber-100 font-mono">{board[P2_STORE]}</span>
            <span className="text-[8px] sm:text-[10px] text-amber-400 uppercase tracking-wider mt-0.5">Store</span>
            <div className="flex flex-wrap justify-center gap-0.5 mt-1.5 max-w-[36px]">
              {Array.from({ length: Math.min(12, board[P2_STORE]) }).map((_, i) => (
                <div key={i} className="w-1.5 h-1.5 rounded-full bg-gradient-to-tr from-pink-500 to-amber-200" />
              ))}
            </div>
          </div>
        </div>

        {/* Center: 2 Rows of 6 Pits */}
        <div className="flex flex-col gap-2 sm:gap-3 min-w-0">
          {/* Top Row: Player 2 pits (12 down to 7) */}
          <div className="grid grid-cols-6 gap-1 sm:gap-2">
            {[12, 11, 10, 9, 8, 7].map(pitIdx => {
              const isTurn = currentTurn === 1 && !isBotTurn && !gameOver && board[pitIdx] > 0;
              return (
                <button
                  key={pitIdx}
                  onClick={() => makeMove(pitIdx)}
                  disabled={!isTurn}
                  className={`h-16 sm:h-20 rounded-xl sm:rounded-2xl bg-amber-950/90 border-2 flex flex-col items-center justify-center relative transition-all ${
                    isTurn
                      ? 'border-pink-500 hover:scale-105 cursor-pointer shadow-lg shadow-pink-500/20'
                      : 'border-amber-800/60 opacity-90'
                  } ${animatingPit === pitIdx ? 'scale-90 bg-amber-800' : ''}`}
                >
                  <span className="text-sm sm:text-xl font-bold text-amber-100 font-mono">{board[pitIdx]}</span>
                  <div className="flex flex-wrap justify-center gap-0.5 mt-1 max-w-[26px]">
                    {Array.from({ length: Math.min(6, board[pitIdx]) }).map((_, i) => (
                      <div key={i} className="w-1.5 h-1.5 rounded-full bg-pink-400" />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom Row: Player 1 pits (0 to 5) */}
          <div className="grid grid-cols-6 gap-1 sm:gap-2">
            {[0, 1, 2, 3, 4, 5].map(pitIdx => {
              const isTurn = currentTurn === 0 && !gameOver && board[pitIdx] > 0;
              return (
                <button
                  key={pitIdx}
                  onClick={() => makeMove(pitIdx)}
                  disabled={!isTurn}
                  className={`h-16 sm:h-20 rounded-xl sm:rounded-2xl bg-amber-950/90 border-2 flex flex-col items-center justify-center relative transition-all ${
                    isTurn
                      ? 'border-indigo-500 hover:scale-105 cursor-pointer shadow-lg shadow-indigo-500/20'
                      : 'border-amber-800/60 opacity-90'
                  } ${animatingPit === pitIdx ? 'scale-90 bg-amber-800' : ''}`}
                >
                  <span className="text-sm sm:text-xl font-bold text-amber-100 font-mono">{board[pitIdx]}</span>
                  <div className="flex flex-wrap justify-center gap-0.5 mt-1 max-w-[26px]">
                    {Array.from({ length: Math.min(6, board[pitIdx]) }).map((_, i) => (
                      <div key={i} className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Store: Player 1 (P1_STORE = 6) */}
        <div className="flex flex-col items-center">
          <span className="text-[9px] sm:text-[11px] font-bold text-indigo-400 mb-1 truncate max-w-[48px] sm:max-w-[64px]">{p1.name}</span>
          <div className="w-full h-36 sm:h-48 rounded-2xl bg-amber-950/90 shadow-inner border-2 border-amber-800/80 flex flex-col items-center justify-center p-1 relative">
            <span className="text-xl sm:text-3xl font-extrabold text-amber-100 font-mono">{board[P1_STORE]}</span>
            <span className="text-[8px] sm:text-[10px] text-amber-400 uppercase tracking-wider mt-0.5">Store</span>
            <div className="flex flex-wrap justify-center gap-0.5 mt-1.5 max-w-[36px]">
              {Array.from({ length: Math.min(12, board[P1_STORE]) }).map((_, i) => (
                <div key={i} className="w-1.5 h-1.5 rounded-full bg-gradient-to-tr from-indigo-500 to-amber-200" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
