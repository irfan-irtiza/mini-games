import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';
import { Crown } from 'lucide-react';

type PieceType = {
  player: 0 | 1;
  isKing: boolean;
};

type BoardState = (PieceType | null)[][];

interface Move {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  jumpedR?: number;
  jumpedC?: number;
}

export const Checkers: React.FC<GameProps> = ({ mode, difficulty, players, onGameOver, onTurnChange }) => {
  const [board, setBoard] = useState<BoardState>(() => {
    const grid: BoardState = Array(8).fill(null).map(() => Array(8).fill(null));
    // Player 1 (Red) on rows 5, 6, 7; Player 2 (Black/Gold) on rows 0, 1, 2
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 1) {
          if (r < 3) grid[r][c] = { player: 1, isKing: false };
          else if (r > 4) grid[r][c] = { player: 0, isKing: false };
        }
      }
    }
    return grid;
  });

  const [currentTurn, setCurrentTurn] = useState<0 | 1>(0);
  const [selectedPiece, setSelectedPiece] = useState<[number, number] | null>(null);
  const [multiJumpPiece, setMultiJumpPiece] = useState<[number, number] | null>(null);
  const [gameOver, setGameOver] = useState(false);

  const isBotTurn = mode === 'bot' && currentTurn === 1 && !gameOver;

  // Compute piece counts
  const counts = useMemo(() => {
    let p1 = 0;
    let p2 = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece?.player === 0) p1++;
        if (piece?.player === 1) p2++;
      }
    }
    return { p1, p2 };
  }, [board]);

  // Find all legal moves for a specific piece or player
  const getMovesForPiece = useCallback((grid: BoardState, r: number, c: number): { moves: Move[]; jumps: Move[] } => {
    const piece = grid[r][c];
    if (!piece) return { moves: [], jumps: [] };

    const moves: Move[] = [];
    const jumps: Move[] = [];

    // Directions: Player 0 moves UP (r - 1), Player 1 moves DOWN (r + 1), King moves both
    const rowDirs = piece.isKing ? [-1, 1] : piece.player === 0 ? [-1] : [1];
    const colDirs = [-1, 1];

    for (const dr of rowDirs) {
      for (const dc of colDirs) {
        const nr = r + dr;
        const nc = c + dc;

        // Normal slide move
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && grid[nr][nc] === null) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
        }

        // Jump capture move
        const jr = r + dr * 2;
        const jc = c + dc * 2;
        if (
          jr >= 0 &&
          jr < 8 &&
          jc >= 0 &&
          jc < 8 &&
          grid[jr][jc] === null &&
          grid[nr][nc] !== null &&
          grid[nr][nc]?.player !== piece.player
        ) {
          jumps.push({
            fromR: r,
            fromC: c,
            toR: jr,
            toC: jc,
            jumpedR: nr,
            jumpedC: nc,
          });
        }
      }
    }

    return { moves, jumps };
  }, []);

  // Check all legal moves for the active player
  const getAllPlayerMoves = useCallback((grid: BoardState, player: 0 | 1): { moves: Move[]; jumps: Move[] } => {
    let allMoves: Move[] = [];
    let allJumps: Move[] = [];

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (grid[r][c]?.player === player) {
          const { moves, jumps } = getMovesForPiece(grid, r, c);
          allMoves = allMoves.concat(moves);
          allJumps = allJumps.concat(jumps);
        }
      }
    }

    return { moves: allMoves, jumps: allJumps };
  }, [getMovesForPiece]);

  // Execute Move
  const executeMove = useCallback((move: Move) => {
    if (gameOver) return;

    const nextGrid = board.map(row => [...row]);
    const piece = nextGrid[move.fromR][move.fromC]!;
    nextGrid[move.fromR][move.fromC] = null;

    // Check King promotion
    let isKing = piece.isKing;
    if (piece.player === 0 && move.toR === 0) isKing = true;
    if (piece.player === 1 && move.toR === 7) isKing = true;

    nextGrid[move.toR][move.toC] = { ...piece, isKing };

    const wasJump = move.jumpedR !== undefined && move.jumpedC !== undefined;
    if (wasJump) {
      nextGrid[move.jumpedR!][move.jumpedC!] = null;
      sounds.playCapture();
    } else {
      sounds.playMove();
    }

    // Check multi-jump continuation
    if (wasJump) {
      const { jumps: nextJumps } = getMovesForPiece(nextGrid, move.toR, move.toC);
      if (nextJumps.length > 0) {
        // Must continue multi-jump with this piece!
        setBoard(nextGrid);
        setSelectedPiece([move.toR, move.toC]);
        setMultiJumpPiece([move.toR, move.toC]);
        return;
      }
    }

    // Turn complete
    setSelectedPiece(null);
    setMultiJumpPiece(null);
    setBoard(nextGrid);

    const nextTurn = currentTurn === 0 ? 1 : 0;
    const { moves: oppMoves, jumps: oppJumps } = getAllPlayerMoves(nextGrid, nextTurn);

    if (oppMoves.length === 0 && oppJumps.length === 0) {
      // Opponent has no moves or no pieces left!
      setGameOver(true);
      sounds.playVictory();
      onGameOver({ winnerId: players[currentTurn]?.id });
    } else {
      setCurrentTurn(nextTurn);
      onTurnChange?.(`${players[nextTurn]?.name}'s Turn`);
    }
  }, [board, currentTurn, getAllPlayerMoves, getMovesForPiece, gameOver, onGameOver, onTurnChange, players]);

  // AI Decision Logic
  useEffect(() => {
    if (isBotTurn) {
      const { moves, jumps } = getAllPlayerMoves(board, 1);
      const forcedJumps = multiJumpPiece
        ? getMovesForPiece(board, multiJumpPiece[0], multiJumpPiece[1]).jumps
        : jumps;

      const available = forcedJumps.length > 0 ? forcedJumps : moves;
      if (available.length === 0) return;

      const timer = setTimeout(() => {
        let chosen = available[0];

        if (difficulty === 'easy') {
          chosen = available[Math.floor(Math.random() * available.length)];
        } else {
          // Prioritize jumps, then king promotions, then center moves
          chosen = available.reduce((best: Move, cur: Move) => {
            let score = 0;
            if (cur.jumpedR !== undefined) score += 50;
            if (cur.toR === 7) score += 20; // King promotion
            if (cur.toC >= 2 && cur.toC <= 5) score += 5; // Center control

            let bestScore = 0;
            if (best.jumpedR !== undefined) bestScore += 50;
            if (best.toR === 7) bestScore += 20;
            if (best.toC >= 2 && best.toC <= 5) bestScore += 5;

            return score > bestScore ? cur : best;
          }, available[0]);
        }

        executeMove(chosen);
      }, getBotThinkDelay(difficulty, 'tactical'));

      return () => clearTimeout(timer);
    }
  }, [board, difficulty, executeMove, getAllPlayerMoves, getMovesForPiece, isBotTurn, multiJumpPiece]);

  // Player selection and destination squares
  const { jumps: allActiveJumps } = getAllPlayerMoves(board, currentTurn);
  const hasForcedJumps = allActiveJumps.length > 0;

  const validDestinations = useMemo(() => {
    if (!selectedPiece) return [];
    const { moves, jumps } = getMovesForPiece(board, selectedPiece[0], selectedPiece[1]);
    if (multiJumpPiece) {
      return jumps;
    }
    return hasForcedJumps ? jumps : moves;
  }, [board, getMovesForPiece, hasForcedJumps, multiJumpPiece, selectedPiece]);

  const p1 = players[0] || { name: 'Red', color: '#ef4444' };
  const p2 = players[1] || { name: 'Black', color: '#f59e0b' };

  return (
    <div className="flex flex-col items-center justify-center p-1 sm:p-2 max-w-lg mx-auto w-full select-none gap-3">
      {/* Glassmorphic Score & Turn Bar */}
      <div className="w-full glass-panel rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
            currentTurn === 0 && !gameOver
              ? 'bg-red-950/55 border-red-500/60 shadow-[0_0_16px_rgba(255,42,61,0.25)]'
              : 'bg-black/40 border-white/[0.07] opacity-70'
          }`}
        >
          <div className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#ff2a3d] to-[#991b1b] border border-red-300/60 shadow" />
          <span className="text-xs font-bold text-white">{p1.name}</span>
          <span className="text-xs font-mono font-bold text-red-400">{counts.p1}</span>
        </div>

        {hasForcedJumps && !gameOver ? (
          <div className="text-[10px] text-amber-300 font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-amber-950/50 border border-amber-500/40 animate-pulse">
            Jump Required
          </div>
        ) : isBotTurn && !gameOver ? (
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
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
            currentTurn === 1 && !gameOver
              ? 'bg-amber-950/45 border-amber-500/60 shadow-[0_0_16px_rgba(245,158,11,0.2)]'
              : 'bg-black/40 border-white/[0.07] opacity-70'
          }`}
        >
          <div className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-slate-700 to-black border border-amber-400/80 shadow" />
          <span className="text-xs font-bold text-white">{p2.name}</span>
          <span className="text-xs font-mono font-bold text-amber-400">{counts.p2}</span>
        </div>
      </div>

      {/* Luxury 8x8 Obsidian & Marble Checkers Board */}
      <div className="w-full aspect-square max-w-[460px] p-2 sm:p-2.5 rounded-3xl arena-frame">
        <div className="grid grid-cols-8 grid-rows-8 w-full h-full rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
          {board.map((row, r) =>
            row.map((cell, c) => {
              const isDark = (r + c) % 2 === 1;
              const isSelected = selectedPiece && selectedPiece[0] === r && selectedPiece[1] === c;
              const validDestMove = validDestinations.find((m: Move) => m.toR === r && m.toC === c);

              return (
                <div
                  key={`${r}-${c}`}
                  onClick={() => {
                    if (isBotTurn || gameOver) return;
                    if (validDestMove) {
                      executeMove(validDestMove);
                      return;
                    }
                    if (multiJumpPiece) return;
                    if (cell?.player === currentTurn) {
                      if (hasForcedJumps) {
                        const { jumps } = getMovesForPiece(board, r, c);
                        if (jumps.length === 0) {
                          sounds.playInvalid();
                          return;
                        }
                      }
                      setSelectedPiece([r, c]);
                      sounds.playClick();
                    }
                  }}
                  className={`flex items-center justify-center relative cursor-pointer transition-colors ${
                    isDark ? 'bg-[#1c1a24]' : 'bg-[#d4d0d9]'
                  }`}
                >
                  {validDestMove && (
                    <div className="w-3.5 h-3.5 rounded-full bg-emerald-400/90 ring-4 ring-emerald-400/30 z-10 animate-pulse" />
                  )}

                  {cell && (
                    <div
                      className={`w-[78%] h-[78%] rounded-full flex items-center justify-center shadow-[0_6px_14px_rgba(0,0,0,0.8),inset_0_2px_3px_rgba(255,255,255,0.3)] transition-all duration-200 ${
                        cell.player === 0
                          ? 'bg-gradient-to-br from-[#ff3b4e] via-[#dc2626] to-[#7f1d1d] border-2 border-red-300/70 text-white'
                          : 'bg-gradient-to-br from-slate-700 via-slate-900 to-black border-2 border-amber-400/80 text-amber-300'
                      } ${isSelected ? 'scale-110 ring-2 ring-white -translate-y-0.5' : ''}`}
                    >
                      <div className="w-[74%] h-[74%] rounded-full border border-white/20 flex items-center justify-center">
                        {cell.isKing && <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />}
                      </div>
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
