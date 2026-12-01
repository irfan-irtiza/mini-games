import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

const ADJACENCY: Record<number, number[]> = {
  0: [1, 7], 1: [0, 2, 9], 2: [1, 3], 3: [2, 4, 11], 4: [3, 5], 5: [4, 6, 13], 6: [5, 7], 7: [6, 0, 15],
  8: [9, 15], 9: [8, 10, 1, 17], 10: [9, 11], 11: [10, 12, 3, 19], 12: [11, 13], 13: [12, 14, 5, 21], 14: [13, 15], 15: [14, 8, 7, 23],
  16: [17, 23], 17: [16, 18, 9], 18: [17, 19], 19: [18, 20, 11], 20: [19, 21], 21: [20, 22, 13], 22: [21, 23], 23: [22, 16, 15],
};

const MILLS: [number, number, number][] = [
  [0, 1, 2], [2, 3, 4], [4, 5, 6], [6, 7, 0],
  [8, 9, 10], [10, 11, 12], [12, 13, 14], [14, 15, 8],
  [16, 17, 18], [18, 19, 20], [20, 21, 22], [22, 23, 16],
  [1, 9, 17], [3, 11, 19], [5, 13, 21], [7, 15, 23],
];

const POINT_COORDS: Record<number, [number, number]> = {
  0: [40, 40], 1: [200, 40], 2: [360, 40], 3: [360, 200], 4: [360, 360], 5: [200, 360], 6: [40, 360], 7: [40, 200],
  8: [90, 90], 9: [200, 90], 10: [310, 90], 11: [310, 200], 12: [310, 310], 13: [200, 310], 14: [90, 310], 15: [90, 200],
  16: [140, 140], 17: [200, 140], 18: [260, 140], 19: [260, 200], 20: [260, 260], 21: [200, 260], 22: [140, 260], 23: [140, 200],
};

function checkMillAt(grid: (number | null)[], pt: number, player: number): boolean {
  return MILLS.some(([a, b, c]) => (a === pt || b === pt || c === pt) && grid[a] === player && grid[b] === player && grid[c] === player);
}

function getRemovablePoints(grid: (number | null)[], opp: number): number[] {
  const allOpp = grid.map((p, i) => (p === opp ? i : -1)).filter(i => i !== -1);
  const nonMill = allOpp.filter(i => !checkMillAt(grid, i, opp));
  return nonMill.length > 0 ? nonMill : allOpp;
}

function getLegalMovesForPoint(grid: (number | null)[], unp: [number, number], pt: number, player: 0 | 1): number[] {
  if (unp[player] > 0) return [];
  const onBoard = grid.filter(p => p === player).length;
  if (onBoard === 3) {
    return grid.map((p, i) => (p === null ? i : -1)).filter(i => i !== -1);
  }
  return (ADJACENCY[pt] || []).filter(adj => grid[adj] === null);
}

function playerHasAnyMove(grid: (number | null)[], unp: [number, number], player: 0 | 1): boolean {
  if (unp[player] > 0) return grid.some(p => p === null);
  const onBoard = grid.filter(p => p === player).length;
  if (onBoard <= 2) return false;
  if (onBoard === 3) return grid.some(p => p === null);
  for (let i = 0; i < 24; i++) {
    if (grid[i] === player && (ADJACENCY[i] || []).some(adj => grid[adj] === null)) {
      return true;
    }
  }
  return false;
}

export const NineMensMorris: React.FC<GameProps> = ({ mode, difficulty, players, onGameOver, onTurnChange }) => {
  const [board, setBoard] = useState<(number | null)[]>(() => Array(24).fill(null));
  const [unplaced, setUnplaced] = useState<[number, number]>([9, 9]);
  const [turn, setTurn] = useState<0 | 1>(0);
  const [selectedPoint, setSelectedPoint] = useState<number | null>(null);
  const [isRemovingMill, setIsRemovingMill] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const isBotTurn = mode === 'bot' && turn === 1 && !gameOver;

  const advanceTurnAndCheckBlock = useCallback(
    (nextBoard: (number | null)[], nextUnplaced: [number, number], actingPlayer: 0 | 1) => {
      const nextTurn = actingPlayer === 0 ? 1 : 0;
      const oppCount = nextBoard.filter(p => p === nextTurn).length;

      if ((nextUnplaced[nextTurn] === 0 && oppCount <= 2) || !playerHasAnyMove(nextBoard, nextUnplaced, nextTurn)) {
        setGameOver(true);
        sounds.playVictory();
        onGameOver({
          winnerId: players[actingPlayer]?.id,
          winnerName: players[actingPlayer]?.name,
          reason:
            oppCount <= 2 && nextUnplaced[nextTurn] === 0
              ? `${players[actingPlayer]?.name} reduced the opponent below 3 pieces!`
              : `${players[actingPlayer]?.name} trapped the opponent with no legal moves!`,
        });
        return;
      }

      setTurn(nextTurn);
      onTurnChange?.(`${players[nextTurn]?.name}'s Turn`);
    },
    [onGameOver, onTurnChange, players]
  );

  // Atomic move executor used by both human clicks and Bot AI (zero stale closures!)
  const executeBoardMove = useCallback(
    (from: number, to: number, actor: 0 | 1) => {
      sounds.playMove();
      const nextBoard = [...board];
      nextBoard[to] = actor;
      nextBoard[from] = null;
      setBoard(nextBoard);
      setSelectedPoint(null);

      if (checkMillAt(nextBoard, to, actor)) {
        sounds.playScore();
        setIsRemovingMill(true);
      } else {
        advanceTurnAndCheckBlock(nextBoard, unplaced, actor);
      }
    },
    [advanceTurnAndCheckBlock, board, unplaced]
  );

  const executePlacement = useCallback(
    (ptIndex: number, actor: 0 | 1) => {
      sounds.playMove();
      const nextBoard = [...board];
      nextBoard[ptIndex] = actor;
      const nextUnplaced = [...unplaced] as [number, number];
      nextUnplaced[actor] -= 1;
      setBoard(nextBoard);
      setUnplaced(nextUnplaced);

      if (checkMillAt(nextBoard, ptIndex, actor)) {
        sounds.playScore();
        setIsRemovingMill(true);
      } else {
        advanceTurnAndCheckBlock(nextBoard, nextUnplaced, actor);
      }
    },
    [advanceTurnAndCheckBlock, board, unplaced]
  );

  const executeRemoval = useCallback(
    (ptIndex: number, actor: 0 | 1) => {
      const opp = actor === 0 ? 1 : 0;
      const removable = getRemovablePoints(board, opp);
      if (!removable.includes(ptIndex)) {
        sounds.playInvalid();
        return;
      }
      sounds.playCapture();
      const nextBoard = [...board];
      nextBoard[ptIndex] = null;
      setBoard(nextBoard);
      setIsRemovingMill(false);
      advanceTurnAndCheckBlock(nextBoard, unplaced, actor);
    },
    [advanceTurnAndCheckBlock, board, unplaced]
  );

  const handlePointClick = useCallback(
    (ptIndex: number) => {
      if (gameOver || isBotTurn) return;

      if (isRemovingMill) {
        executeRemoval(ptIndex, turn);
        return;
      }

      if (unplaced[turn] > 0) {
        if (board[ptIndex] !== null) {
          sounds.playInvalid();
          return;
        }
        executePlacement(ptIndex, turn);
        return;
      }

      if (selectedPoint === null) {
        if (board[ptIndex] === turn) {
          setSelectedPoint(ptIndex);
          sounds.playClick();
        }
      } else {
        const legals = getLegalMovesForPoint(board, unplaced, selectedPoint, turn);
        if (legals.includes(ptIndex)) {
          executeBoardMove(selectedPoint, ptIndex, turn);
        } else if (board[ptIndex] === turn) {
          setSelectedPoint(ptIndex);
          sounds.playClick();
        } else {
          setSelectedPoint(null);
        }
      }
    },
    [board, executeBoardMove, executePlacement, executeRemoval, gameOver, isBotTurn, isRemovingMill, selectedPoint, turn, unplaced]
  );

  // Smart atomic Bot AI (blocks player mills, forms own mills, never oscillates)
  useEffect(() => {
    if (!isBotTurn || gameOver) return;

    const timer = window.setTimeout(() => {
      if (isRemovingMill) {
        const removable = getRemovablePoints(board, 0);
        if (removable.length > 0) {
          const pick = removable[Math.floor(Math.random() * removable.length)];
          executeRemoval(pick, 1);
        }
        return;
      }

      if (unplaced[1] > 0) {
        const empty = board.map((p, i) => (p === null ? i : -1)).filter(i => i !== -1);
        if (empty.length === 0) return;

        let chosen = empty[Math.floor(Math.random() * empty.length)];
        if (difficulty !== 'easy') {
          // 1. Form own mill
          const winSpot = empty.find(pt => {
            const tmp = [...board];
            tmp[pt] = 1;
            return checkMillAt(tmp, pt, 1);
          });
          // 2. Block opponent mill
          const blockSpot = empty.find(pt => {
            const tmp = [...board];
            tmp[pt] = 0;
            return checkMillAt(tmp, pt, 0);
          });
          chosen = winSpot ?? blockSpot ?? chosen;
        }
        executePlacement(chosen, 1);
        return;
      }

      // Moving phase: collect all legal moves and pick highest-value (randomized ties to prevent oscillation)
      const allMoves: Array<{ from: number; to: number; score: number }> = [];
      for (let i = 0; i < 24; i++) {
        if (board[i] !== 1) continue;
        for (const to of getLegalMovesForPoint(board, unplaced, i, 1)) {
          const tmp = [...board];
          tmp[i] = null;
          tmp[to] = 1;
          let sc = Math.random() * 5;
          if (checkMillAt(tmp, to, 1)) sc += 100;
          // Prefer intersections with more neighbors
          sc += (ADJACENCY[to]?.length || 0) * 2;
          allMoves.push({ from: i, to, score: sc });
        }
      }

      if (allMoves.length > 0) {
        allMoves.sort((a, b) => b.score - a.score);
        const top = difficulty === 'easy' ? allMoves[Math.floor(Math.random() * allMoves.length)] : allMoves[0];
        executeBoardMove(top.from, top.to, 1);
      }
    }, getBotThinkDelay(difficulty, 'tactical'));

    return () => window.clearTimeout(timer);
  }, [board, difficulty, executeBoardMove, executePlacement, executeRemoval, gameOver, isBotTurn, isRemovingMill, unplaced]);

  const legalDestinations = useMemo(() => {
    if (selectedPoint === null || isBotTurn || isRemovingMill || unplaced[turn] > 0) return new Set<number>();
    return new Set(getLegalMovesForPoint(board, unplaced, selectedPoint, turn));
  }, [board, isBotTurn, isRemovingMill, selectedPoint, turn, unplaced]);

  const removableSet = useMemo(() => {
    if (!isRemovingMill || isBotTurn) return new Set<number>();
    return new Set(getRemovablePoints(board, turn === 0 ? 1 : 0));
  }, [board, isBotTurn, isRemovingMill, turn]);

  const p1 = players[0] || { name: 'Player 1', color: '#6366f1' };
  const p2 = players[1] || { name: 'Player 2', color: '#f59e0b' };

  return (
    <div className="flex flex-col items-center justify-center gap-3 max-w-lg mx-auto w-full select-none">
      {/* Header */}
      <div className="glass-surface rounded-2xl px-3 py-2 flex flex-wrap items-center justify-between w-full gap-2">
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs ${
            turn === 0 ? 'bg-indigo-600/20 border-indigo-400' : 'border-white/10 opacity-70'
          }`}
        >
          <div className="w-3 h-3 rounded-full bg-indigo-500" />
          <span className="font-bold text-white truncate max-w-[75px]">{p1.name}</span>
          <span className="font-mono text-[11px] text-indigo-300">
            {unplaced[0] > 0 ? `+${unplaced[0]}` : `${board.filter(p => p === 0).length}`}
          </span>
        </div>

        <span className={`text-[11px] font-bold ${isRemovingMill ? 'text-[#ff2a3d] animate-pulse' : 'text-zinc-400'}`}>
          {isRemovingMill
            ? 'Mill! Remove opponent piece'
            : unplaced[turn] > 0
            ? 'Place piece'
            : board.filter(p => p === turn).length === 3
            ? 'Flying phase'
            : 'Slide to adjacent node'}
        </span>

        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs ${
            turn === 1 ? 'bg-amber-500/20 border-amber-400' : 'border-white/10 opacity-70'
          }`}
        >
          <div className="w-3 h-3 rounded-full bg-amber-400" />
          <span className="font-bold text-white truncate max-w-[75px]">{p2.name}</span>
          <span className="font-mono text-[11px] text-amber-300">
            {unplaced[1] > 0 ? `+${unplaced[1]}` : `${board.filter(p => p === 1).length}`}
          </span>
        </div>
      </div>

      {/* SVG Board */}
      <div className="arena-frame p-3 sm:p-4 rounded-3xl w-full flex items-center justify-center">
        <svg viewBox="0 0 400 400" className="w-full max-w-[360px] h-auto">
          <rect x={40} y={40} width={320} height={320} fill="none" stroke="#475569" strokeWidth="4" rx="6" />
          <rect x={90} y={90} width={220} height={220} fill="none" stroke="#475569" strokeWidth="4" rx="6" />
          <rect x={140} y={140} width={120} height={120} fill="none" stroke="#475569" strokeWidth="4" rx="6" />
          <line x1={200} y1={40} x2={200} y2={140} stroke="#475569" strokeWidth="4" />
          <line x1={200} y1={260} x2={200} y2={360} stroke="#475569" strokeWidth="4" />
          <line x1={40} y1={200} x2={140} y2={200} stroke="#475569" strokeWidth="4" />
          <line x1={260} y1={200} x2={360} y2={200} stroke="#475569" strokeWidth="4" />

          {Array.from({ length: 24 }).map((_, idx) => {
            const [cx, cy] = POINT_COORDS[idx];
            const piece = board[idx];
            const isSelected = selectedPoint === idx;
            const isDest = legalDestinations.has(idx);
            const isRemovable = removableSet.has(idx);

            return (
              <g key={idx} onClick={() => handlePointClick(idx)} className="cursor-pointer">
                <circle cx={cx} cy={cy} r={22} fill="transparent" />
                {isDest && <circle cx={cx} cy={cy} r={16} fill="#10b981" opacity="0.28" />}
                {isRemovable && <circle cx={cx} cy={cy} r={18} fill="#ff2a3d" opacity="0.35" />}
                <circle
                  cx={cx}
                  cy={cy}
                  r={piece !== null ? (isSelected ? 15 : 13) : isDest ? 10 : 8}
                  fill={piece === 0 ? '#6366f1' : piece === 1 ? '#f59e0b' : isDest ? '#10b981' : '#1e293b'}
                  stroke={isSelected ? '#ffffff' : isRemovable ? '#ff2a3d' : isDest ? '#34d399' : '#475569'}
                  strokeWidth={isSelected || isRemovable ? 3 : 2}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
