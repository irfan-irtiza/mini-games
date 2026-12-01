import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

type Disc = 'B' | 'W' | null;
const SIZE = 8;

const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

// Strategic positional weight matrix for Hard AI
const POSITION_WEIGHTS = [
  [100, -20,  10,   5,   5,  10, -20, 100],
  [-20, -40,  -5,  -5,  -5,  -5, -40, -20],
  [ 10,  -5,   2,   2,   2,   2,  -5,  10],
  [  5,  -5,   2,   1,   1,   2,  -5,   5],
  [  5,  -5,   2,   1,   1,   2,  -5,   5],
  [ 10,  -5,   2,   2,   2,   2,  -5,  10],
  [-20, -40,  -5,  -5,  -5,  -5, -40, -20],
  [100, -20,  10,   5,   5,  10, -20, 100],
];

export const Othello: React.FC<GameProps> = ({ mode, difficulty, players, onGameOver, onTurnChange }) => {
  const [board, setBoard] = useState<Disc[][]>(() => {
    const grid: Disc[][] = Array(SIZE).fill(null).map(() => Array(SIZE).fill(null));
    grid[3][3] = 'W';
    grid[3][4] = 'B';
    grid[4][3] = 'B';
    grid[4][4] = 'W';
    return grid;
  });

  const [currentTurn, setCurrentTurn] = useState<'B' | 'W'>('B');
  const [flippingCells, setFlippingCells] = useState<[number, number][]>([]);
  const [lastMove, setLastMove] = useState<[number, number] | null>(null);
  const [passNotice, setPassNotice] = useState<string | null>(null);
  const [isGameOverState, setIsGameOverState] = useState(false);

  const isBotTurn = mode === 'bot' && currentTurn === 'W' && !isGameOverState;

  // Counts
  const counts = useMemo(() => {
    let black = 0;
    let white = 0;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] === 'B') black++;
        if (board[r][c] === 'W') white++;
      }
    }
    return { black, white };
  }, [board]);

  // Find all flipped discs if placed at (r, c)
  const getFlippedDiscs = useCallback((grid: Disc[][], r: number, c: number, player: 'B' | 'W'): [number, number][] => {
    if (grid[r][c] !== null) return [];
    const opp = player === 'B' ? 'W' : 'B';
    const totalFlipped: [number, number][] = [];

    for (const [dr, dc] of DIRECTIONS) {
      let cr = r + dr;
      let cc = c + dc;
      const path: [number, number][] = [];

      while (cr >= 0 && cr < SIZE && cc >= 0 && cc < SIZE && grid[cr][cc] === opp) {
        path.push([cr, cc]);
        cr += dr;
        cc += dc;
      }

      if (cr >= 0 && cr < SIZE && cc >= 0 && cc < SIZE && grid[cr][cc] === player && path.length > 0) {
        totalFlipped.push(...path);
      }
    }

    return totalFlipped;
  }, []);

  // Valid moves map
  const validMoves = useMemo(() => {
    const moves: { r: number; c: number; flips: [number, number][] }[] = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const flips = getFlippedDiscs(board, r, c, currentTurn);
        if (flips.length > 0) {
          moves.push({ r, c, flips });
        }
      }
    }
    return moves;
  }, [board, currentTurn, getFlippedDiscs]);

  // Execute Move
  const executeMove = useCallback((r: number, c: number, flips: [number, number][]) => {
    if (isGameOverState) return;

    sounds.playMove();
    const nextGrid = board.map(row => [...row]);
    nextGrid[r][c] = currentTurn;
    flips.forEach(([fr, fc]) => {
      nextGrid[fr][fc] = currentTurn;
    });

    setFlippingCells(flips);
    setLastMove([r, c]);
    setBoard(nextGrid);

    setTimeout(() => {
      setFlippingCells([]);
    }, 400);

    const nextTurn = currentTurn === 'B' ? 'W' : 'B';
    const oppMoves: { r: number; c: number }[] = [];
    for (let row = 0; row < SIZE; row++) {
      for (let col = 0; col < SIZE; col++) {
        if (getFlippedDiscs(nextGrid, row, col, nextTurn).length > 0) {
          oppMoves.push({ r: row, c: col });
        }
      }
    }

    if (oppMoves.length > 0) {
      setCurrentTurn(nextTurn);
      setPassNotice(null);
      const nextPlayerName = nextTurn === 'B' ? players[0]?.name : players[1]?.name;
      onTurnChange?.(`${nextPlayerName}'s Turn`);
    } else {
      // Check if current player also has no moves -> Game over
      const curMovesAgain: { r: number; c: number }[] = [];
      for (let row = 0; row < SIZE; row++) {
        for (let col = 0; col < SIZE; col++) {
          if (getFlippedDiscs(nextGrid, row, col, currentTurn).length > 0) {
            curMovesAgain.push({ r: row, c: col });
          }
        }
      }

      if (curMovesAgain.length === 0) {
        // Game Over!
        setIsGameOverState(true);
        let bCount = 0;
        let wCount = 0;
        for (let row = 0; row < SIZE; row++) {
          for (let col = 0; col < SIZE; col++) {
            if (nextGrid[row][col] === 'B') bCount++;
            if (nextGrid[row][col] === 'W') wCount++;
          }
        }

        if (bCount > wCount) {
          sounds.playVictory();
          onGameOver({
            winnerId: players[0]?.id,
            score: bCount,
            reason: `${players[0]?.name} (Dark) dominated the board with ${bCount} discs vs ${wCount}!`,
            stats: [{ label: 'Dark Discs', value: bCount }, { label: 'Light Discs', value: wCount }],
          });
        } else if (wCount > bCount) {
          sounds.playVictory();
          onGameOver({
            winnerId: players[1]?.id,
            score: wCount,
            reason: `${players[1]?.name} (Light) flipped control with ${wCount} discs vs ${bCount}!`,
            stats: [{ label: 'Light Discs', value: wCount }, { label: 'Dark Discs', value: bCount }],
          });
        } else {
          sounds.playScore();
          onGameOver({
            isDraw: true,
            score: bCount,
            reason: `Perfect board deadlock — both players finished with ${bCount} discs each.`,
            stats: [{ label: 'Disc Tally', value: `${bCount} - ${wCount}` }],
          });
        }
      } else {
        // Opponent has no moves, player moves again!
        const skipped = nextTurn === 'B' ? players[0]?.name : players[1]?.name;
        setPassNotice(`${skipped} has no legal moves! Turn passed.`);
        sounds.playClick();
      }
    }
  }, [board, currentTurn, getFlippedDiscs, isGameOverState, onGameOver, onTurnChange, players]);

  // Bot Turn Logic
  useEffect(() => {
    if (isBotTurn && validMoves.length > 0) {
      const timer = setTimeout(() => {
        let bestMove = validMoves[0];

        if (difficulty === 'easy') {
          bestMove = validMoves[Math.floor(Math.random() * validMoves.length)];
        } else if (difficulty === 'medium') {
          // Greedy: max flips + corner preference
          bestMove = validMoves.reduce((best, cur) => {
            let score = cur.flips.length;
            if ((cur.r === 0 || cur.r === 7) && (cur.c === 0 || cur.c === 7)) score += 30;
            let bestScore = best.flips.length;
            if ((best.r === 0 || best.r === 7) && (best.c === 0 || best.c === 7)) bestScore += 30;
            return score > bestScore ? cur : best;
          }, validMoves[0]);
        } else {
          // Hard: Position weight matrix + flip count
          bestMove = validMoves.reduce((best, cur) => {
            const curScore = POSITION_WEIGHTS[cur.r][cur.c] + cur.flips.length * 2;
            const bestScore = POSITION_WEIGHTS[best.r][best.c] + best.flips.length * 2;
            return curScore > bestScore ? cur : best;
          }, validMoves[0]);
        }

        executeMove(bestMove.r, bestMove.c, bestMove.flips);
      }, getBotThinkDelay(difficulty, 'tactical'));
      return () => clearTimeout(timer);
    }
  }, [difficulty, executeMove, isBotTurn, validMoves]);

  const p1 = players[0] || { name: 'Black', color: '#1e293b' };
  const p2 = players[1] || { name: 'White', color: '#f8fafc' };

  return (
    <div className="flex flex-col items-center justify-center p-1 sm:p-2 max-w-lg mx-auto w-full select-none gap-3">
      {/* Glassmorphic Score Header */}
      <div className="w-full glass-panel rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div
          className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl border transition-all ${
            currentTurn === 'B' && !isGameOverState
              ? 'bg-red-950/50 border-red-500/55 shadow-[0_0_16px_rgba(255,42,61,0.2)]'
              : 'bg-black/40 border-white/[0.07] opacity-75'
          }`}
        >
          <div className="w-5 h-5 rounded-full bg-gradient-to-br from-slate-700 to-black border border-white/30 shadow" />
          <div>
            <div className="text-xs font-bold text-white">{p1.name}</div>
            <div className="text-[11px] font-mono font-bold text-slate-300">{counts.black} Discs</div>
          </div>
        </div>

        {passNotice ? (
          <div className="text-[11px] text-amber-300 font-semibold px-2.5 py-1 rounded-lg bg-amber-950/50 border border-amber-500/35 text-center max-w-[160px]">
            {passNotice}
          </div>
        ) : isBotTurn && !isGameOverState ? (
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-300">
            <span className="inline-flex gap-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a3d] thinking-dot" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a3d] thinking-dot" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a3d] thinking-dot" />
            </span>
            <span>Thinking</span>
          </div>
        ) : null}

        <div
          className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl border transition-all ${
            currentTurn === 'W' && !isGameOverState
              ? 'bg-white/[0.09] border-white/40 shadow-[0_0_16px_rgba(255,255,255,0.12)]'
              : 'bg-black/40 border-white/[0.07] opacity-75'
          }`}
        >
          <div className="text-right">
            <div className="text-xs font-bold text-white">{p2.name}</div>
            <div className="text-[11px] font-mono font-bold text-slate-300">{counts.white} Discs</div>
          </div>
          <div className="w-5 h-5 rounded-full bg-gradient-to-br from-white to-slate-300 border border-white shadow" />
        </div>
      </div>

      {/* Luxury 8x8 Obsidian-Emerald Velvet Board */}
      <div className="w-full aspect-square max-w-[460px] p-2 sm:p-2.5 rounded-3xl arena-frame">
        <div className="grid grid-cols-8 grid-rows-8 gap-1 w-full h-full bg-[#061812] p-1.5 rounded-2xl border border-emerald-500/20 shadow-inner">
          {board.map((row, r) =>
            row.map((cell, c) => {
              const move = validMoves.find(m => m.r === r && m.c === c);
              const isFlipping = flippingCells.some(([fr, fc]) => fr === r && fc === c);
              const isLast = lastMove && lastMove[0] === r && lastMove[1] === c;

              return (
                <div
                  key={`${r}-${c}`}
                  onClick={() => {
                    if (move && !isBotTurn && !isGameOverState) {
                      executeMove(r, c, move.flips);
                    }
                  }}
                  className={`rounded-lg bg-[#0d2a20] border border-emerald-400/10 flex items-center justify-center relative cursor-pointer select-none transition-colors ${
                    move && !isBotTurn ? 'hover:bg-[#133b2d] hover:border-emerald-400/35' : ''
                  }`}
                >
                  {move && !isBotTurn && !cell && (
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-300/60 ring-2 ring-emerald-200/25 animate-pulse" />
                  )}

                  {cell && (
                    <div
                      className={`w-[80%] h-[80%] rounded-full shadow-[0_5px_12px_rgba(0,0,0,0.85)] transition-all duration-300 flex items-center justify-center ${
                        cell === 'B'
                          ? 'bg-gradient-to-br from-slate-600 via-slate-900 to-black border border-white/25'
                          : 'bg-gradient-to-br from-white via-slate-100 to-slate-300 border border-white'
                      } ${isFlipping ? 'scale-x-0' : 'scale-x-100'}`}
                    >
                      {isLast && (
                        <div className="w-2 h-2 rounded-full bg-[#ff2a3d] shadow-[0_0_8px_#ff2a3d]" />
                      )}
                    </div>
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
