import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Lightbulb, RotateCcw, ArrowRight, Zap } from 'lucide-react';

// Directions: 0=Up, 1=Right, 2=Down, 3=Left
type PipeKind = 'straight' | 'elbow' | 'tee' | 'source' | 'drain';

interface PipeCell {
  kind: PipeKind;
  rot: number; // 0..3 (90 deg clockwise steps)
  solvedRot: number;
  onMainPath: boolean;
}

const TOTAL_STAGES = 6;

const BASE_PORTS: Record<PipeKind, number[]> = {
  straight: [0, 2], // Up, Down
  elbow: [0, 1], // Up, Right
  tee: [0, 1, 2], // Up, Right, Down
  source: [1], // Right
  drain: [3], // Left
};

const DR = [-1, 0, 1, 0];
const DC = [0, 1, 0, -1];

function getOpenPorts(kind: PipeKind, rot: number): number[] {
  const r = ((rot % 4) + 4) % 4;
  return BASE_PORTS[kind].map(d => (d + r) % 4);
}

function solveKindAndRot(dirs: number[]): { kind: PipeKind; rot: number } {
  const set = new Set(dirs);
  if (set.size === 2) {
    const arr = Array.from(set).sort((a, b) => a - b);
    if ((arr[0] === 0 && arr[1] === 2) || (arr[0] === 1 && arr[1] === 3)) {
      return { kind: 'straight', rot: arr[0] === 0 ? 0 : 1 };
    }
    // Elbow
    for (let rot = 0; rot < 4; rot++) {
      const p = getOpenPorts('elbow', rot);
      if (p.every(d => set.has(d))) return { kind: 'elbow', rot };
    }
  }
  return { kind: 'tee', rot: 0 };
}

function generateLevel(stageIdx: number): { grid: PipeCell[][]; size: number; srcRow: number; dstRow: number } {
  const size = stageIdx < 3 ? 5 : 6;
  const srcRow = Math.floor(Math.random() * size);
  const dstRow = Math.floor(Math.random() * size);

  // Build guaranteed simple self-avoiding path from (srcRow, 0) to (dstRow, size - 1) via randomized DFS
  let path: [number, number][] = [];
  for (let attempt = 0; attempt < 40; attempt++) {
    const visited = Array.from({ length: size }, () => Array(size).fill(false));
    const cur: [number, number][] = [[srcRow, 0]];
    visited[srcRow][0] = true;

    const dfs = (r: number, c: number): boolean => {
      if (c === size - 1 && r === dstRow) return cur.length >= size + 2;
      const dirs = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      // Slight preference rightward to keep paths brisk
      for (const d of dirs) {
        const nr = r + DR[d];
        const nc = c + DC[d];
        if (nr < 0 || nr >= size || nc < 0 || nc >= size || visited[nr][nc]) continue;
        // Avoid reaching rightmost column early unless at dstRow
        if (nc === size - 1 && nr !== dstRow) continue;
        visited[nr][nc] = true;
        cur.push([nr, nc]);
        if (dfs(nr, nc)) return true;
        cur.pop();
        visited[nr][nc] = false;
      }
      return false;
    };

    if (dfs(srcRow, 0)) {
      path = cur;
      break;
    }
  }

  // Deterministic fallback path if DFS missed
  if (path.length === 0) {
    let r = srcRow;
    path.push([r, 0]);
    for (let c = 1; c < size - 1; c++) {
      path.push([r, c]);
      if (c === Math.floor(size / 2)) {
        while (r !== dstRow) {
          r += r < dstRow ? 1 : -1;
          path.push([r, c]);
        }
      }
    }
    path.push([dstRow, size - 1]);
  }

  const grid: PipeCell[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => {
      const randKind: PipeKind = Math.random() < 0.45 ? 'straight' : Math.random() < 0.85 ? 'elbow' : 'tee';
      const rot = Math.floor(Math.random() * 4);
      return { kind: randKind, rot, solvedRot: rot, onMainPath: false };
    })
  );

  for (let i = 0; i < path.length; i++) {
    const [r, c] = path[i];
    if (i === 0) {
      const [nr, nc] = path[1];
      const d = [0, 1, 2, 3].find(dir => r + DR[dir] === nr && c + DC[dir] === nc) ?? 1;
      const rot = (d - 1 + 4) % 4;
      grid[r][c] = { kind: 'source', rot, solvedRot: rot, onMainPath: true };
    } else if (i === path.length - 1) {
      const [pr, pc] = path[i - 1];
      const d = [0, 1, 2, 3].find(dir => r + DR[dir] === pr && c + DC[dir] === pc) ?? 3;
      const rot = (d - 3 + 4) % 4;
      grid[r][c] = { kind: 'drain', rot, solvedRot: rot, onMainPath: true };
    } else {
      const [pr, pc] = path[i - 1];
      const [nr, nc] = path[i + 1];
      const d1 = [0, 1, 2, 3].find(dir => r + DR[dir] === pr && c + DC[dir] === pc) ?? 3;
      const d2 = [0, 1, 2, 3].find(dir => r + DR[dir] === nr && c + DC[dir] === nc) ?? 1;
      const { kind, rot } = solveKindAndRot([d1, d2]);
      // Scramble rotation so player must rotate it!
      const scrambleOffset = kind === 'straight' ? (Math.random() < 0.7 ? 1 : 0) : 1 + Math.floor(Math.random() * 3);
      grid[r][c] = {
        kind,
        rot: (rot + scrambleOffset) % 4,
        solvedRot: rot,
        onMainPath: true,
      };
    }
  }

  // Guarantee initial scrambled board is NOT already energized from source to drain
  let lit = computePowered(grid, srcRow);
  if (lit.has(`${dstRow},${size - 1}`)) {
    for (let i = 1; i < path.length - 1; i++) {
      const [r, c] = path[i];
      grid[r][c].rot = (grid[r][c].rot + 1) % 4;
      lit = computePowered(grid, srcRow);
      if (!lit.has(`${dstRow},${size - 1}`)) break;
    }
  }

  return { grid, size, srcRow, dstRow };
}

function computePowered(grid: PipeCell[][], srcRow: number): Set<string> {
  const size = grid.length;
  const powered = new Set<string>();
  const queue: [number, number][] = [[srcRow, 0]];
  powered.add(`${srcRow},0`);

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    const cell = grid[r][c];
    const ports = getOpenPorts(cell.kind, cell.rot);
    for (const dir of ports) {
      const nr = r + DR[dir];
      const nc = c + DC[dir];
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const key = `${nr},${nc}`;
      if (powered.has(key)) continue;
      const opp = (dir + 2) % 4;
      const nPorts = getOpenPorts(grid[nr][nc].kind, grid[nr][nc].rot);
      if (nPorts.includes(opp)) {
        powered.add(key);
        queue.push([nr, nc]);
      }
    }
  }
  return powered;
}

const PipeSvg: React.FC<{ kind: PipeKind; lit: boolean }> = ({ kind, lit }) => {
  const stroke = lit ? '#22d3ee' : '#475569';
  const core = lit ? '#e0f2fe' : '#1e293b';

  return (
    <svg viewBox="0 0 48 48" className="w-full h-full" fill="none">
      {kind === 'straight' && (
        <>
          <line x1="24" y1="0" x2="24" y2="48" stroke={stroke} strokeWidth="14" />
          <line x1="24" y1="0" x2="24" y2="48" stroke={core} strokeWidth="5" opacity={lit ? 0.9 : 0.45} />
        </>
      )}
      {kind === 'elbow' && (
        <>
          <path d="M24 0 V24 H48" stroke={stroke} strokeWidth="14" strokeLinejoin="round" />
          <path d="M24 0 V24 H48" stroke={core} strokeWidth="5" strokeLinejoin="round" opacity={lit ? 0.9 : 0.45} />
        </>
      )}
      {kind === 'tee' && (
        <>
          <path d="M24 0 V48 M24 24 H48" stroke={stroke} strokeWidth="14" />
          <path d="M24 0 V48 M24 24 H48" stroke={core} strokeWidth="5" opacity={lit ? 0.9 : 0.45} />
        </>
      )}
      {kind === 'source' && (
        <>
          <line x1="24" y1="24" x2="48" y2="24" stroke="#22d3ee" strokeWidth="14" />
          <line x1="24" y1="24" x2="48" y2="24" stroke="#e0f2fe" strokeWidth="5" />
          <circle cx="22" cy="24" r="13" fill="#0891b2" stroke="#67e8f9" strokeWidth="2.5" />
          <circle cx="22" cy="24" r="5" fill="#ffffff" />
        </>
      )}
      {kind === 'drain' && (
        <>
          <line x1="0" y1="24" x2="24" y2="24" stroke={lit ? '#22d3ee' : '#ff2a3d'} strokeWidth="14" />
          <line x1="0" y1="24" x2="24" y2="24" stroke={lit ? '#e0f2fe' : '#fda4af'} strokeWidth="5" />
          <circle
            cx="26"
            cy="24"
            r="13"
            fill={lit ? '#059669' : '#3f0d16'}
            stroke={lit ? '#34d399' : '#ff2a3d'}
            strokeWidth="2.5"
          />
          <circle cx="26" cy="24" r="5" fill={lit ? '#ffffff' : '#ff2a3d'} />
        </>
      )}
    </svg>
  );
};

export const PipeConnect: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [stage, setStage] = useState(0);
  const [level, setLevel] = useState(() => generateLevel(0));
  const [initialGrid, setInitialGrid] = useState<PipeCell[][]>(() =>
    level.grid.map(row => row.map(c => ({ ...c })))
  );
  const [moves, setMoves] = useState(0);
  const [totalMoves, setTotalMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [stageCleared, setStageCleared] = useState(false);
  const startTimeRef = useRef(Date.now());

  const loadStage = useCallback((idx: number) => {
    const fresh = generateLevel(idx);
    setStage(idx);
    setLevel(fresh);
    setInitialGrid(fresh.grid.map(row => row.map(c => ({ ...c }))));
    setMoves(0);
    setStageCleared(false);
  }, []);

  useEffect(() => {
    onScoreUpdate?.(score);
  }, [score, onScoreUpdate]);

  const powered = useMemo(
    () => computePowered(level.grid, level.srcRow),
    [level.grid, level.srcRow]
  );

  const checkSolved = useCallback(
    (nextGrid: PipeCell[][], nextMoves: number, nextTotal: number) => {
      const lit = computePowered(nextGrid, level.srcRow);
      if (lit.has(`${level.dstRow},${level.size - 1}`)) {
        const bonus = Math.max(150, 420 - nextMoves * 6) + stage * 100;
        const nextScore = score + bonus;
        setScore(nextScore);
        setStageCleared(true);
        sounds.playVictory();

        if (stage + 1 >= TOTAL_STAGES) {
          const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
          window.setTimeout(() => {
            onGameOver({
              winnerName: 'Circuit Engineer',
              score: nextScore,
              timeSeconds: elapsed,
              reason: `Energized all ${TOTAL_STAGES} plasma conduit networks!`,
              stats: [
                { label: 'Stages Cleared', value: `${TOTAL_STAGES}/${TOTAL_STAGES}` },
                { label: 'Total Rotations', value: nextTotal },
                { label: 'Final Score', value: nextScore },
              ],
            });
          }, 700);
        }
      }
    },
    [level.dstRow, level.size, level.srcRow, onGameOver, score, stage]
  );

  const rotateCell = (r: number, c: number) => {
    if (stageCleared) return;
    const cell = level.grid[r][c];
    if (cell.kind === 'source' || cell.kind === 'drain') {
      sounds.playInvalid();
      return;
    }
    sounds.playClick();
    const nextGrid = level.grid.map((row, ri) =>
      row.map((item, ci) => (ri === r && ci === c ? { ...item, rot: (item.rot + 1) % 4 } : item))
    );
    const nextMoves = moves + 1;
    const nextTotal = totalMoves + 1;
    setLevel(prev => ({ ...prev, grid: nextGrid }));
    setMoves(nextMoves);
    setTotalMoves(nextTotal);
    checkSolved(nextGrid, nextMoves, nextTotal);
  };

  const handleHint = () => {
    if (stageCleared) return;
    for (let r = 0; r < level.size; r++) {
      for (let c = 0; c < level.size; c++) {
        const cell = level.grid[r][c];
        if (!cell.onMainPath || cell.kind === 'source' || cell.kind === 'drain') continue;
        const solvedMatch =
          cell.kind === 'straight' ? cell.rot % 2 === cell.solvedRot % 2 : cell.rot === cell.solvedRot;
        if (!solvedMatch) {
          sounds.playArcadeBlip(true);
          const nextGrid = level.grid.map((row, ri) =>
            row.map((item, ci) => (ri === r && ci === c ? { ...item, rot: item.solvedRot } : item))
          );
          const nextMoves = moves + 1;
          const nextTotal = totalMoves + 1;
          setLevel(prev => ({ ...prev, grid: nextGrid }));
          setMoves(nextMoves);
          setTotalMoves(nextTotal);
          checkSolved(nextGrid, nextMoves, nextTotal);
          return;
        }
      }
    }
  };

  const handleReset = () => {
    sounds.playClick();
    setLevel(prev => ({ ...prev, grid: initialGrid.map(row => row.map(c => ({ ...c }))) }));
    setMoves(0);
    setStageCleared(false);
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-3.5 select-none">
      {/* HUD */}
      <div className="glass-surface rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Circuit</div>
          <div className="text-lg font-extrabold text-white font-mono">
            {stage + 1} <span className="text-zinc-500 text-xs">/ {TOTAL_STAGES}</span>
          </div>
        </div>
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Moves</div>
          <div className="text-lg font-extrabold text-cyan-400 font-mono">{moves}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Score</div>
          <div className="text-lg font-extrabold text-[#ff2a3d] font-mono">{score}</div>
        </div>
      </div>

      {/* Circuit Board */}
      <div className="arena-frame rounded-3xl p-4 flex flex-col items-center gap-4">
        <div className="text-xs font-medium text-zinc-400 text-center">
          {stageCleared
            ? 'Circuit energized! Power flowing to receiver'
            : 'Tap pipe tiles to rotate and route plasma from Source to Receiver'}
        </div>

        <div
          className="w-full max-w-[336px] grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${level.size}, minmax(0, 1fr))` }}
        >
          {level.grid.map((row, r) =>
            row.map((cell, c) => {
              const lit = powered.has(`${r},${c}`);
              const fixed = cell.kind === 'source' || cell.kind === 'drain';
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => rotateCell(r, c)}
                  aria-label={`Pipe row ${r + 1} col ${c + 1}`}
                  className={`aspect-square rounded-xl border overflow-hidden flex items-center justify-center relative ${
                    lit
                      ? 'bg-cyan-500/10 border-cyan-400/50 shadow-[0_0_14px_rgba(34,211,238,0.22)]'
                      : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                  } ${fixed ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  <div
                    className="w-full h-full transition-transform duration-200 ease-out"
                    style={{ transform: `rotate(${cell.rot * 90}deg)` }}
                  >
                    <PipeSvg kind={cell.kind} lit={lit} />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {stageCleared && stage + 1 < TOTAL_STAGES && (
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              loadStage(stage + 1);
            }}
            className="glass-btn-crimson px-6 py-2.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-2"
          >
            <Zap className="w-4 h-4" />
            Next Circuit ({stage + 2}/{TOTAL_STAGES})
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleHint}
          disabled={stageCleared}
          className="glass-btn py-2.5 px-3 rounded-xl text-xs font-semibold text-amber-300 flex items-center justify-center gap-1.5 disabled:opacity-40"
        >
          <Lightbulb className="w-4 h-4" />
          Auto-Align 1 Pipe
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="glass-btn py-2.5 px-3 rounded-xl text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Stage
        </button>
      </div>
    </div>
  );
};
