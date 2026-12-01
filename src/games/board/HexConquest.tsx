import React, { useState, useEffect, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

const SIZE = 7;
type Cell = 0 | 1 | null; // 0 = Crimson (Top-to-Bottom), 1 = Cyan (Left-to-Right)

const DIRS = [
  [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0],
];

const findWinningPath = (board: Cell[][], player: 0 | 1): [number, number][] | null => {
  const visited = new Set<string>();
  const parent = new Map<string, string | null>();
  const queue: [number, number][] = [];

  for (let i = 0; i < SIZE; i++) {
    const r = player === 0 ? 0 : i;
    const c = player === 0 ? i : 0;
    if (board[r][c] === player) {
      const k = `${r},${c}`;
      visited.add(k);
      parent.set(k, null);
      queue.push([r, c]);
    }
  }

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    if ((player === 0 && r === SIZE - 1) || (player === 1 && c === SIZE - 1)) {
      const path: [number, number][] = [];
      let cur: string | null = `${r},${c}`;
      while (cur) {
        const [pr, pc] = cur.split(',').map(Number);
        path.push([pr, pc]);
        cur = parent.get(cur) || null;
      }
      return path;
    }

    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === player) {
        const nk = `${nr},${nc}`;
        if (!visited.has(nk)) {
          visited.add(nk);
          parent.set(nk, `${r},${c}`);
          queue.push([nr, nc]);
        }
      }
    }
  }
  return null;
};

// Shortest-distance heuristic using 0-1 BFS for AI
const shortestBridgeCost = (board: Cell[][], player: 0 | 1): number => {
  const dist = Array.from({ length: SIZE }, () => Array(SIZE).fill(999));
  const deque: [number, number][] = [];

  for (let i = 0; i < SIZE; i++) {
    const r = player === 0 ? 0 : i;
    const c = player === 0 ? i : 0;
    if (board[r][c] === player) {
      dist[r][c] = 0;
      deque.unshift([r, c]);
    } else if (board[r][c] === null) {
      dist[r][c] = 1;
      deque.push([r, c]);
    }
  }

  while (deque.length > 0) {
    const [r, c] = deque.shift()!;
    if ((player === 0 && r === SIZE - 1) || (player === 1 && c === SIZE - 1)) {
      return dist[r][c];
    }
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) continue;
      if (board[nr][nc] === (player === 0 ? 1 : 0)) continue;
      const w = board[nr][nc] === player ? 0 : 1;
      if (dist[r][c] + w < dist[nr][nc]) {
        dist[nr][nc] = dist[r][c] + w;
        if (w === 0) deque.unshift([nr, nc]);
        else deque.push([nr, nc]);
      }
    }
  }
  return 999;
};

export const HexConquest: React.FC<GameProps> = ({
  mode = 'bot',
  difficulty = 'medium',
  players,
  onGameOver,
  onTurnChange,
}) => {
  const [board, setBoard] = useState<Cell[][]>(() =>
    Array.from({ length: SIZE }, () => Array(SIZE).fill(null))
  );
  const [turn, setTurn] = useState<0 | 1>(0);
  const [winPath, setWinPath] = useState<[number, number][]>([]);
  const [movesCount, setMovesCount] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const p1Name = players[0]?.name || 'Player 1';
  const p2Name = players[1]?.name || (mode === 'bot' ? 'AI Bot' : 'Player 2');

  const placeHex = useCallback(
    (r: number, c: number) => {
      if (gameOver || board[r][c] !== null) return;
      const next = board.map(row => [...row]);
      next[r][c] = turn;
      const nextMoves = movesCount + 1;
      setBoard(next);
      setMovesCount(nextMoves);
      sounds.playMove();

      const path = findWinningPath(next, turn);
      if (path) {
        setWinPath(path);
        setGameOver(true);
        sounds.playVictory();
        const winName = turn === 0 ? p1Name : p2Name;
        const axis = turn === 0 ? 'Top-to-Bottom (Crimson)' : 'Left-to-Right (Cyan)';
        onGameOver({
          winnerId: players[turn]?.id,
          winnerName: winName,
          score: Math.max(150, 900 - nextMoves * 12),
          reason: `${winName} forged an unbroken ${path.length}-hex bridge ${axis}!`,
          stats: [
            { label: 'Bridge Length', value: `${path.length} hexes` },
            { label: 'Total Moves', value: nextMoves },
          ],
        });
      } else {
        const nextTurn: 0 | 1 = turn === 0 ? 1 : 0;
        setTurn(nextTurn);
        onTurnChange?.(`${nextTurn === 0 ? p1Name : p2Name}'s Turn`);
      }
    },
    [board, gameOver, movesCount, onGameOver, onTurnChange, p1Name, p2Name, players, turn]
  );

  // Bot move
  useEffect(() => {
    if (gameOver || mode !== 'bot' || turn !== 1) return;
    const timer = setTimeout(() => {
      const empties: [number, number][] = [];
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (board[r][c] === null) empties.push([r, c]);
        }
      }
      if (empties.length === 0) return;

      if (difficulty === 'easy' && Math.random() < 0.45) {
        const [rr, cc] = empties[Math.floor(Math.random() * empties.length)];
        placeHex(rr, cc);
        return;
      }

      let bestMove = empties[0];
      let bestScore = -Infinity;
      for (const [r, c] of empties) {
        const sim = board.map(row => [...row]);
        sim[r][c] = 1;
        const myCost = shortestBridgeCost(sim, 1);
        const oppCost = shortestBridgeCost(sim, 0);
        const centerBonus = 3 - Math.abs(r - 3) * 0.18 - Math.abs(c - 3) * 0.18;
        const score = oppCost * (difficulty === 'hard' ? 2.4 : 1.7) - myCost * 2.2 + centerBonus + Math.random() * 0.3;
        if (score > bestScore) {
          bestScore = score;
          bestMove = [r, c];
        }
      }
      placeHex(bestMove[0], bestMove[1]);
    }, getBotThinkDelay(difficulty, 'tactical'));

    return () => clearTimeout(timer);
  }, [board, difficulty, gameOver, mode, placeHex, turn]);

  // SVG Hex Geometry
  const R = 21;
  const W = Math.sqrt(3) * R;
  const H = 2 * R;
  const hexPoints = (cx: number, cy: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 180) * (60 * i - 30);
      pts.push(`${cx + R * 0.92 * Math.cos(angle)},${cy + R * 0.92 * Math.sin(angle)}`);
    }
    return pts.join(' ');
  };

  const winSet = new Set(winPath.map(([r, c]) => `${r},${c}`));

  return (
    <div className="flex flex-col items-center w-full max-w-lg mx-auto select-none gap-3">
      {/* Players HUD */}
      <div className="w-full flex items-center justify-between px-4 py-2.5 bg-[#0d0d12] border border-white/10 rounded-2xl shadow-lg">
        <div className={`flex items-center gap-2 px-2.5 py-1 rounded-xl ${turn === 0 ? 'bg-red-950/60 border border-red-500/50' : 'opacity-60'}`}>
          <div className="w-3.5 h-3.5 rounded-full bg-[#ff2a3d] shadow-[0_0_8px_#ff2a3d]" />
          <div>
            <div className="text-xs font-bold text-white">{p1Name}</div>
            <div className="text-[10px] text-red-400 font-bold">↕ Top ↔ Bottom</div>
          </div>
        </div>

        <div className="text-[10px] font-mono text-slate-400 font-bold">MOVES: {movesCount}</div>

        <div className={`flex items-center gap-2 px-2.5 py-1 rounded-xl ${turn === 1 ? 'bg-cyan-950/60 border border-cyan-500/50' : 'opacity-60'}`}>
          <div className="text-right">
            <div className="text-xs font-bold text-white">{p2Name}</div>
            <div className="text-[10px] text-cyan-400 font-bold">↔ Left ↔ Right</div>
          </div>
          <div className="w-3.5 h-3.5 rounded-full bg-[#38bdf8] shadow-[0_0_8px_#38bdf8]" />
        </div>
      </div>

      {/* Interactive SVG Hex Board */}
      <div className="w-full rounded-2xl p-2 sm:p-3 arena-frame flex items-center justify-center">
        <svg viewBox="0 0 430 295" className="w-full h-auto max-w-[460px]">
          {/* Colored Goal Edge Indicators */}
          <line x1="36" y1="16" x2="292" y2="16" stroke="#ff2a3d" strokeWidth="5" strokeLinecap="round" />
          <line x1="142" y1="278" x2="398" y2="278" stroke="#ff2a3d" strokeWidth="5" strokeLinecap="round" />
          <line x1="22" y1="32" x2="128" y2="262" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
          <line x1="306" y1="32" x2="412" y2="262" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />

          {board.map((row, r) =>
            row.map((cell, c) => {
              const cx = 48 + c * W + r * (W / 2);
              const cy = 40 + r * (H * 0.75);
              const isWin = winSet.has(`${r},${c}`);
              const fill =
                cell === 0 ? '#ff2a3d' : cell === 1 ? '#38bdf8' : '#161622';
              const stroke = isWin
                ? '#facc15'
                : cell === 0
                ? '#fda4af'
                : cell === 1
                ? '#bae6fd'
                : '#2e2e42';

              return (
                <g
                  key={`${r}-${c}`}
                  onClick={() => {
                    if (mode === 'bot' && turn === 1) return;
                    placeHex(r, c);
                  }}
                  className={cell === null && !gameOver ? 'cursor-pointer hover:opacity-85' : ''}
                >
                  <polygon
                    points={hexPoints(cx, cy)}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isWin ? 3 : 1.5}
                  />
                  {isWin && <circle cx={cx} cy={cy} r="5" fill="#ffffff" />}
                </g>
              );
            })
          )}
        </svg>
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Connect your two opposite colored edges with an unbroken chain of hexes. Draws are mathematically impossible!
      </p>
    </div>
  );
};
