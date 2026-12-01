import React, { useState, useCallback, useEffect, useRef } from 'react';
import { RotateCcw, ArrowUpLeft, ArrowUpRight, ArrowLeft, ArrowRight, ArrowDownLeft, ArrowDownRight } from 'lucide-react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

type HexCoord = { q: number; r: number; key: string };
type HexDir = 'W' | 'E' | 'NW' | 'NE' | 'SW' | 'SE';

const RADIUS = 2;
const HEX_CELLS: HexCoord[] = [];
for (let q = -RADIUS; q <= RADIUS; q++) {
  const r1 = Math.max(-RADIUS, -q - RADIUS);
  const r2 = Math.min(RADIUS, -q + RADIUS);
  for (let r = r1; r <= r2; r++) {
    HEX_CELLS.push({ q, r, key: `${q},${r}` });
  }
}

const VALID_KEYS = new Set(HEX_CELLS.map(c => c.key));

const DIR_VEC: Record<HexDir, { dq: number; dr: number }> = {
  E: { dq: 1, dr: 0 },
  W: { dq: -1, dr: 0 },
  NE: { dq: 1, dr: -1 },
  SW: { dq: -1, dr: 1 },
  NW: { dq: 0, dr: -1 },
  SE: { dq: 0, dr: 1 },
};

const TILE_THEME: Record<number, { bg: string; text: string; glow: string }> = {
  2: { bg: 'linear-gradient(145deg,#272732,#14141b)', text: '#f8fafc', glow: 'rgba(255,255,255,0.12)' },
  4: { bg: 'linear-gradient(145deg,#3f222a,#1c0e13)', text: '#fecdd3', glow: 'rgba(255,42,61,0.22)' },
  8: { bg: 'linear-gradient(145deg,#dc2626,#991b1b)', text: '#ffffff', glow: 'rgba(255,42,61,0.45)' },
  16: { bg: 'linear-gradient(145deg,#ea580c,#9a3412)', text: '#ffffff', glow: 'rgba(249,115,22,0.45)' },
  32: { bg: 'linear-gradient(145deg,#d97706,#92400e)', text: '#ffffff', glow: 'rgba(245,158,11,0.45)' },
  64: { bg: 'linear-gradient(145deg,#16a34a,#14532d)', text: '#ffffff', glow: 'rgba(34,197,94,0.45)' },
  128: { bg: 'linear-gradient(145deg,#0284c7,#0c4a6e)', text: '#ffffff', glow: 'rgba(56,189,248,0.48)' },
  256: { bg: 'linear-gradient(145deg,#7c3aed,#4c1d95)', text: '#ffffff', glow: 'rgba(139,92,246,0.5)' },
  512: { bg: 'linear-gradient(145deg,#db2777,#831843)', text: '#ffffff', glow: 'rgba(236,72,153,0.52)' },
  1024: { bg: 'linear-gradient(145deg,#f59e0b,#b45309)', text: '#111827', glow: 'rgba(250,204,21,0.6)' },
  2048: { bg: 'linear-gradient(145deg,#fef08a,#eab308)', text: '#09090b', glow: 'rgba(250,204,21,0.75)' },
};

const spawnRandom = (board: Record<string, number>): Record<string, number> => {
  const empty = HEX_CELLS.filter(c => !board[c.key]);
  if (empty.length === 0) return board;
  const pick = empty[Math.floor(Math.random() * empty.length)];
  return { ...board, [pick.key]: Math.random() < 0.85 ? 2 : 4 };
};

const initBoard = (): Record<string, number> => spawnRandom(spawnRandom({}));

const getLinesForDir = (dir: HexDir): string[][] => {
  const { dq, dr } = DIR_VEC[dir];
  const starts = HEX_CELLS.filter(c => !VALID_KEYS.has(`${c.q - dq},${c.r - dr}`));
  return starts.map(start => {
    const line: string[] = [];
    let q = start.q;
    let r = start.r;
    while (VALID_KEYS.has(`${q},${r}`)) {
      line.push(`${q},${r}`);
      q += dq;
      r += dr;
    }
    return line;
  });
};

const slideBoard = (
  board: Record<string, number>,
  dir: HexDir
): { next: Record<string, number>; gained: number; moved: boolean } => {
  const lines = getLinesForDir(dir);
  const next: Record<string, number> = { ...board };
  let gained = 0;
  let moved = false;

  for (const line of lines) {
    // Move towards the end of `line` (in direction of vector)
    const rev = [...line].reverse();
    const vals = rev.map(k => next[k] || 0).filter(v => v > 0);
    const merged: number[] = [];

    for (let i = 0; i < vals.length; i++) {
      if (i + 1 < vals.length && vals[i] === vals[i + 1]) {
        const v = vals[i] * 2;
        merged.push(v);
        gained += v;
        i++;
      } else {
        merged.push(vals[i]);
      }
    }

    while (merged.length < rev.length) merged.push(0);

    for (let i = 0; i < rev.length; i++) {
      const k = rev[i];
      const prevV = board[k] || 0;
      const newV = merged[i];
      if (prevV !== newV) moved = true;
      if (newV > 0) next[k] = newV;
      else delete next[k];
    }
  }

  return { next, gained, moved };
};

const hasAnyMove = (board: Record<string, number>): boolean => {
  if (Object.keys(board).length < HEX_CELLS.length) return true;
  return (['E', 'W', 'NE', 'SW', 'NW', 'SE'] as HexDir[]).some(d => slideBoard(board, d).moved);
};

export const HexaMerge: React.FC<GameProps> = ({ players, onGameOver, onScoreUpdate }) => {
  const [board, setBoard] = useState<Record<string, number>>(initBoard);
  const [prevSnapshot, setPrevSnapshot] = useState<{ board: Record<string, number>; score: number } | null>(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const maxTile = Object.values(board).reduce((m, v) => Math.max(m, v), 0);

  const performMove = useCallback(
    (dir: HexDir) => {
      if (over) return;
      const res = slideBoard(board, dir);
      if (!res.moved) {
        sounds.playInvalid();
        return;
      }

      setPrevSnapshot({ board, score });
      const withSpawn = spawnRandom(res.next);
      const nextScore = score + res.gained;
      setBoard(withSpawn);
      setScore(nextScore);
      onScoreUpdate?.(nextScore);

      if (res.gained > 0) sounds.playTileMerge();
      else sounds.playMove();

      const newMax = Object.values(withSpawn).reduce((m, v) => Math.max(m, v), 0);
      if (!hasAnyMove(withSpawn)) {
        setOver(true);
        sounds.playVictory();
        onGameOver({
          winnerId: newMax >= 256 ? players[0]?.id : undefined,
          winnerName: players[0]?.name,
          score: nextScore,
          reason: `Reached ${newMax} gem tile with ${nextScore.toLocaleString()} points.`,
        });
      }
    },
    [board, onGameOver, onScoreUpdate, over, players, score]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'q') performMove('NW');
      else if (k === 'e') performMove('NE');
      else if (k === 'a' || k === 'arrowleft') performMove('W');
      else if (k === 'd' || k === 'arrowright') performMove('E');
      else if (k === 'z' || k === 'arrowdown') performMove('SW');
      else if (k === 'c') performMove('SE');
      else if (k === 'arrowup') performMove('NE');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [performMove]);

  const handleUndo = () => {
    if (!prevSnapshot || over) return;
    sounds.playClick();
    setBoard(prevSnapshot.board);
    setScore(prevSnapshot.score);
    setPrevSnapshot(null);
  };

  // Hex geometry for flat-top axial layout inside 340x320 SVG
  const size = 34;
  const cx = 170;
  const cy = 160;
  const hexPoints = (x: number, y: number, r: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 180) * (60 * i - 30);
      pts.push(`${(x + r * Math.cos(ang)).toFixed(1)},${(y + r * Math.sin(ang)).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3 select-none">
      {/* Telemetry HUD */}
      <div className="w-full glass-surface rounded-2xl px-4 py-2.5 flex items-center justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Score</div>
          <div className="text-base font-black font-mono text-white leading-none">{score.toLocaleString()}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold text-center">Top Gem</div>
          <div className="text-base font-black font-mono text-[#ff2a3d] leading-none text-center">{maxTile}</div>
        </div>
        <button
          type="button"
          onClick={handleUndo}
          disabled={!prevSnapshot}
          className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-bold text-slate-200 flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Undo</span>
        </button>
      </div>

      {/* Honeycomb Board */}
      <div
        className="arena-frame rounded-3xl p-3 w-full flex items-center justify-center touch-none"
        onTouchStart={e => {
          const t = e.touches[0];
          touchStartRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={e => {
          if (!touchStartRef.current) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStartRef.current.x;
          const dy = t.clientY - touchStartRef.current.y;
          touchStartRef.current = null;
          if (Math.hypot(dx, dy) < 24) return;
          const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
          if (deg >= -30 && deg < 30) performMove('E');
          else if (deg >= 30 && deg < 90) performMove('SE');
          else if (deg >= 90 && deg < 150) performMove('SW');
          else if (deg >= -90 && deg < -30) performMove('NE');
          else if (deg >= -150 && deg < -90) performMove('NW');
          else performMove('W');
        }}
      >
        <svg viewBox="0 0 340 320" className="w-full max-w-[330px] h-auto">
          {HEX_CELLS.map(cell => {
            const x = cx + size * Math.sqrt(3) * (cell.q + cell.r / 2);
            const y = cy + size * 1.5 * cell.r;
            const val = board[cell.key] || 0;
            const theme = TILE_THEME[Math.min(2048, val)] || TILE_THEME[2048];
            const fillColor =
              val === 0
                ? 'rgba(255,255,255,0.04)'
                : val === 2
                ? '#22222c'
                : val === 4
                ? '#3b1c26'
                : val === 8
                ? '#dc2626'
                : val === 16
                ? '#ea580c'
                : val === 32
                ? '#d97706'
                : val === 64
                ? '#16a34a'
                : val === 128
                ? '#0284c7'
                : val === 256
                ? '#7c3aed'
                : val === 512
                ? '#db2777'
                : '#eab308';

            return (
              <g key={cell.key}>
                <polygon
                  points={hexPoints(x, y, size - 2.5)}
                  fill={fillColor}
                  stroke={val ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.09)'}
                  strokeWidth={val ? 1.8 : 1}
                />
                {val > 0 && (
                  <text
                    x={x}
                    y={y + 6}
                    textAnchor="middle"
                    fill={theme.text}
                    fontSize={val >= 1024 ? 13 : val >= 128 ? 15 : 18}
                    fontWeight="900"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    {val}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* 6-Axis Tactile Hex Compass Controls */}
      <div className="glass-surface rounded-2xl p-3 w-full grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => performMove('NW')}
          className="py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-bold text-white flex items-center justify-center gap-1 cursor-pointer active:scale-95"
        >
          <ArrowUpLeft className="w-4 h-4 text-[#ff2a3d]" /> NW
        </button>
        <button
          type="button"
          onClick={() => performMove('W')}
          className="py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-bold text-white flex items-center justify-center gap-1 cursor-pointer active:scale-95"
        >
          <ArrowLeft className="w-4 h-4 text-sky-400" /> W
        </button>
        <button
          type="button"
          onClick={() => performMove('NE')}
          className="py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-bold text-white flex items-center justify-center gap-1 cursor-pointer active:scale-95"
        >
          NE <ArrowUpRight className="w-4 h-4 text-[#ff2a3d]" />
        </button>
        <button
          type="button"
          onClick={() => performMove('SW')}
          className="py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-bold text-white flex items-center justify-center gap-1 cursor-pointer active:scale-95"
        >
          <ArrowDownLeft className="w-4 h-4 text-amber-400" /> SW
        </button>
        <button
          type="button"
          onClick={() => performMove('E')}
          className="py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-bold text-white flex items-center justify-center gap-1 cursor-pointer active:scale-95"
        >
          E <ArrowRight className="w-4 h-4 text-sky-400" />
        </button>
        <button
          type="button"
          onClick={() => performMove('SE')}
          className="py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-bold text-white flex items-center justify-center gap-1 cursor-pointer active:scale-95"
        >
          SE <ArrowDownRight className="w-4 h-4 text-amber-400" />
        </button>
      </div>
    </div>
  );
};
