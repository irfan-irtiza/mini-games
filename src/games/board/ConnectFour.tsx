import React, { useState, useEffect, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

type Cell = number | null; // 0 for player 1, 1 for player 2 / bot
const ROWS = 6;
const COLS = 7;

export const ConnectFour: React.FC<GameProps> = ({ mode, difficulty, players, onGameOver, onTurnChange }) => {
  const [board, setBoard] = useState<Cell[][]>(() =>
    Array(ROWS).fill(null).map(() => Array(COLS).fill(null))
  );
  const [turn, setTurn] = useState<number>(0); // 0 or 1
  const [winner, setWinner] = useState<number | 'draw' | null>(null);
  const [winningCells, setWinningCells] = useState<[number, number][]>([]);
  const [droppingCol, setDroppingCol] = useState<number | null>(null);
  const [hoverCol, setHoverCol] = useState<number | null>(null);

  const isBotTurn = mode === 'bot' && turn === 1 && !winner;

  // Check 4 in a line
  const checkWin = useCallback((grid: Cell[][]): { winner: number; cells: [number, number][] } | null => {
    // Horizontal
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        const p = grid[r][c];
        if (p !== null && p === grid[r][c + 1] && p === grid[r][c + 2] && p === grid[r][c + 3]) {
          return { winner: p, cells: [[r, c], [r, c + 1], [r, c + 2], [r, c + 3]] };
        }
      }
    }
    // Vertical
    for (let r = 0; r <= ROWS - 4; r++) {
      for (let c = 0; c < COLS; c++) {
        const p = grid[r][c];
        if (p !== null && p === grid[r + 1][c] && p === grid[r + 2][c] && p === grid[r + 3][c]) {
          return { winner: p, cells: [[r, c], [r + 1, c], [r + 2, c], [r + 3, c]] };
        }
      }
    }
    // Diagonal down-right (\)
    for (let r = 0; r <= ROWS - 4; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        const p = grid[r][c];
        if (p !== null && p === grid[r + 1][c + 1] && p === grid[r + 2][c + 2] && p === grid[r + 3][c + 3]) {
          return { winner: p, cells: [[r, c], [r + 1, c + 1], [r + 2, c + 2], [r + 3, c + 3]] };
        }
      }
    }
    // Diagonal up-right (/)
    for (let r = 3; r < ROWS; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        const p = grid[r][c];
        if (p !== null && p === grid[r - 1][c + 1] && p === grid[r - 2][c + 2] && p === grid[r - 3][c + 3]) {
          return { winner: p, cells: [[r, c], [r - 1, c + 1], [r - 2, c + 2], [r - 3, c + 3]] };
        }
      }
    }
    return null;
  }, []);

  const getLowestEmptyRow = (grid: Cell[][], col: number): number => {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (grid[r][col] === null) return r;
    }
    return -1;
  };

  const isBoardFull = (grid: Cell[][]): boolean => {
    return grid[0].every(cell => cell !== null);
  };

  const makeMove = useCallback((col: number) => {
    if (winner !== null || droppingCol !== null) return;
    const r = getLowestEmptyRow(board, col);
    if (r === -1) {
      sounds.playInvalid();
      return;
    }

    setDroppingCol(col);
    sounds.playMove();

    setTimeout(() => {
      setBoard(prev => {
        const newBoard = prev.map(row => [...row]);
        newBoard[r][col] = turn;
        const win = checkWin(newBoard);
        if (win) {
          setWinner(win.winner);
          setWinningCells(win.cells);
          sounds.playVictory();
          const c0 = win.cells[0];
          const c1 = win.cells[1];
          const dirLabel =
            c0[0] === c1[0] ? 'horizontally' : c0[1] === c1[1] ? 'vertically' : 'diagonally';
          onGameOver({
            winnerId: players[win.winner]?.id,
            reason: `${players[win.winner]?.name} connected 4 matching discs ${dirLabel}!`,
            stats: [{ label: 'Winning Line', value: dirLabel.toUpperCase() }],
          });
        } else if (isBoardFull(newBoard)) {
          setWinner('draw');
          sounds.playScore();
          onGameOver({
            isDraw: true,
            reason: 'All 42 grid slots filled with no 4-in-a-row line.',
          });
        } else {
          const nextTurn = turn === 0 ? 1 : 0;
          setTurn(nextTurn);
          onTurnChange?.(`${players[nextTurn]?.name}'s Turn`);
        }
        return newBoard;
      });
      setDroppingCol(null);
    }, 180);
  }, [board, checkWin, droppingCol, onGameOver, onTurnChange, players, turn, winner]);

  // AI Logic: Minimax with alpha-beta pruning
  const evaluateWindow = (window: Cell[], piece: number): number => {
    let score = 0;
    const opp = piece === 0 ? 1 : 0;
    const pieceCount = window.filter(c => c === piece).length;
    const emptyCount = window.filter(c => c === null).length;
    const oppCount = window.filter(c => c === opp).length;

    if (pieceCount === 4) score += 1000;
    else if (pieceCount === 3 && emptyCount === 1) score += 20;
    else if (pieceCount === 2 && emptyCount === 2) score += 5;

    if (oppCount === 3 && emptyCount === 1) score -= 80;
    return score;
  };

  const scorePosition = (grid: Cell[][], piece: number): number => {
    let score = 0;
    // Center column bias
    const centerArray = grid.map(r => r[3]);
    const centerCount = centerArray.filter(c => c === piece).length;
    score += centerCount * 6;

    // Horizontals
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        score += evaluateWindow([grid[r][c], grid[r][c + 1], grid[r][c + 2], grid[r][c + 3]], piece);
      }
    }
    // Verticals
    for (let r = 0; r <= ROWS - 4; r++) {
      for (let c = 0; c < COLS; c++) {
        score += evaluateWindow([grid[r][c], grid[r + 1][c], grid[r + 2][c], grid[r + 3][c]], piece);
      }
    }
    // Diagonals
    for (let r = 0; r <= ROWS - 4; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        score += evaluateWindow([grid[r][c], grid[r + 1][c + 1], grid[r + 2][c + 2], grid[r + 3][c + 3]], piece);
      }
    }
    for (let r = 3; r < ROWS; r++) {
      for (let c = 0; c <= COLS - 4; c++) {
        score += evaluateWindow([grid[r][c], grid[r - 1][c + 1], grid[r - 2][c + 2], grid[r - 3][c + 3]], piece);
      }
    }
    return score;
  };

  const getValidCols = (grid: Cell[][]): number[] => {
    const cols: number[] = [];
    for (let c = 0; c < COLS; c++) {
      if (grid[0][c] === null) cols.push(c);
    }
    return cols;
  };

  const minimax = useCallback(
    (grid: Cell[][], depth: number, alpha: number, beta: number, isMaximizing: boolean): { col: number; score: number } => {
      const valid = getValidCols(grid);
      const win = checkWin(grid);
      if (win) {
        return { col: -1, score: win.winner === 1 ? 10000 + depth : -10000 - depth };
      }
      if (valid.length === 0 || depth === 0) {
        return { col: -1, score: scorePosition(grid, 1) };
      }

      if (isMaximizing) {
        let maxEval = -Infinity;
        let bestCol = valid[Math.floor(Math.random() * valid.length)];
        for (const col of valid) {
          const row = getLowestEmptyRow(grid, col);
          grid[row][col] = 1;
          const evaluation = minimax(grid, depth - 1, alpha, beta, false).score;
          grid[row][col] = null;
          if (evaluation > maxEval) {
            maxEval = evaluation;
            bestCol = col;
          }
          alpha = Math.max(alpha, evaluation);
          if (beta <= alpha) break;
        }
        return { col: bestCol, score: maxEval };
      } else {
        let minEval = Infinity;
        let bestCol = valid[Math.floor(Math.random() * valid.length)];
        for (const col of valid) {
          const row = getLowestEmptyRow(grid, col);
          grid[row][col] = 0;
          const evaluation = minimax(grid, depth - 1, alpha, beta, true).score;
          grid[row][col] = null;
          if (evaluation < minEval) {
            minEval = evaluation;
            bestCol = col;
          }
          beta = Math.min(beta, evaluation);
          if (beta <= alpha) break;
        }
        return { col: bestCol, score: minEval };
      }
    },
    [checkWin]
  );

  // Trigger bot move
  useEffect(() => {
    if (isBotTurn) {
      const timer = setTimeout(() => {
        const valid = getValidCols(board);
        if (valid.length === 0) return;

        let chosenCol: number;
        if (difficulty === 'easy') {
          // 70% random, 30% winning/blocking
          if (Math.random() < 0.6) {
            chosenCol = valid[Math.floor(Math.random() * valid.length)];
          } else {
            chosenCol = minimax(board, 1, -Infinity, Infinity, true).col;
          }
        } else if (difficulty === 'medium') {
          chosenCol = minimax(board, 3, -Infinity, Infinity, true).col;
        } else {
          chosenCol = minimax(board, 5, -Infinity, Infinity, true).col;
        }

        if (chosenCol === -1 || !valid.includes(chosenCol)) {
          chosenCol = valid[Math.floor(Math.random() * valid.length)];
        }
        makeMove(chosenCol);
      }, getBotThinkDelay(difficulty, 'standard'));
      return () => clearTimeout(timer);
    }
  }, [isBotTurn, board, difficulty, makeMove, minimax]);

  const p1 = players[0] || { name: 'Player 1', color: '#ef4444' };
  const p2 = players[1] || { name: 'Player 2', color: '#eab308' };

  return (
    <div className="flex flex-col items-center justify-center p-1 sm:p-2 max-w-lg mx-auto w-full select-none gap-3">
      {/* Glassmorphic Turn Bar */}
      <div className="w-full glass-panel rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
            turn === 0 && !winner
              ? 'bg-red-950/55 border-red-500/60 shadow-[0_0_16px_rgba(255,42,61,0.25)]'
              : 'bg-black/40 border-white/[0.07] opacity-70'
          }`}
        >
          <div className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#ff2a3d] to-[#991b1b] border border-red-300/60 shadow" />
          <span className="font-bold text-xs text-white">{p1.name}</span>
        </div>

        <div className="text-xs font-semibold text-slate-300">
          {winner !== null ? (
            winner === 'draw' ? (
              <span className="text-amber-400 font-bold">Match Drawn</span>
            ) : (
              <span className="text-emerald-400 font-bold">
                {winner === 0 ? p1.name : p2.name} Wins
              </span>
            )
          ) : isBotTurn ? (
            <span className="inline-flex items-center gap-1.5 text-red-300">
              <span className="inline-flex gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a3d] thinking-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a3d] thinking-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a3d] thinking-dot" />
              </span>
              Thinking
            </span>
          ) : (
            <span>{turn === 0 ? `${p1.name}'s Turn` : `${p2.name}'s Turn`}</span>
          )}
        </div>

        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
            turn === 1 && !winner
              ? 'bg-amber-950/50 border-amber-400/60 shadow-[0_0_16px_rgba(250,204,21,0.2)]'
              : 'bg-black/40 border-white/[0.07] opacity-70'
          }`}
        >
          <div className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-amber-300 to-amber-600 border border-amber-200/70 shadow" />
          <span className="font-bold text-xs text-white">{p2.name}</span>
        </div>
      </div>

      {/* Obsidian-Glass Connect Four Cabinet */}
      <div className="w-full max-w-[440px] p-3 sm:p-4 rounded-3xl arena-frame">
        {/* Column Aim Row */}
        <div className="grid grid-cols-7 gap-2 sm:gap-2.5 mb-2">
          {Array.from({ length: COLS }).map((_, col) => (
            <button
              key={`col-arrow-${col}`}
              onClick={() => makeMove(col)}
              onMouseEnter={() => setHoverCol(col)}
              onMouseLeave={() => setHoverCol(null)}
              disabled={isBotTurn || winner !== null}
              className={`h-5 flex items-center justify-center rounded-lg transition-all ${
                hoverCol === col && !winner && !isBotTurn ? 'opacity-100 scale-110 cursor-pointer' : 'opacity-20'
              }`}
            >
              <div
                className={`w-2.5 h-2.5 rotate-45 border-b-2 border-r-2 ${
                  turn === 0 ? 'border-[#ff2a3d]' : 'border-amber-400'
                }`}
              />
            </button>
          ))}
        </div>

        {/* The 6x7 Sculpted Disc Grid */}
        <div className="grid grid-cols-7 gap-2 sm:gap-2.5 bg-black/55 p-2 sm:p-2.5 rounded-2xl border border-white/10">
          {board.map((row, r) =>
            row.map((cell, c) => {
              const isWinCell = winningCells.some(([wr, wc]) => wr === r && wc === c);
              return (
                <div
                  key={`${r}-${c}`}
                  onClick={() => makeMove(c)}
                  onMouseEnter={() => setHoverCol(c)}
                  onMouseLeave={() => setHoverCol(null)}
                  className="aspect-square rounded-full bg-[#07070c] border border-white/[0.08] shadow-[inset_0_4px_10px_rgba(0,0,0,0.9)] flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                >
                  {cell !== null && (
                    <div
                      className={`w-[84%] h-[84%] rounded-full animate-tile-pop shadow-[0_4px_10px_rgba(0,0,0,0.8),inset_0_2px_4px_rgba(255,255,255,0.4)] ${
                        cell === 0
                          ? 'bg-gradient-to-br from-[#ff3b4e] via-[#dc2626] to-[#7f1d1d]'
                          : 'bg-gradient-to-br from-[#fef08a] via-[#f59e0b] to-[#92400e]'
                      } ${isWinCell ? 'ring-2 ring-white scale-105 shadow-[0_0_18px_rgba(255,255,255,0.75)]' : ''}`}
                    />
                  )}
                  {cell === null && hoverCol === c && !isBotTurn && !winner && (
                    <div
                      className={`w-[60%] h-[60%] rounded-full opacity-25 ${
                        turn === 0 ? 'bg-[#ff2a3d]' : 'bg-amber-400'
                      }`}
                    />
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
