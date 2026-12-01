import React, { useState, useEffect } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Lightbulb, RotateCcw } from 'lucide-react';

const N = 5;

const toggleAt = (grid: boolean[][], r: number, c: number): boolean[][] => {
  const next = grid.map(row => [...row]);
  const coords = [
    [r, c],
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ];
  for (const [nr, nc] of coords) {
    if (nr >= 0 && nr < N && nc >= 0 && nc < N) {
      next[nr][nc] = !next[nr][nc];
    }
  }
  return next;
};

export const LightsOutGrid: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [level, setLevel] = useState(1);
  const [grid, setGrid] = useState<boolean[][]>(() =>
    Array.from({ length: N }, () => Array(N).fill(false))
  );
  const [solutionMoves, setSolutionMoves] = useState<[number, number][]>([]);
  const [hintCell, setHintCell] = useState<string | null>(null);
  const [moves, setMoves] = useState(0);
  const [totalScore, setTotalScore] = useState(0);

  const generateLevel = (lvl: number) => {
    let g = Array.from({ length: N }, () => Array(N).fill(false));
    const pressCount = Math.min(11, 3 + lvl * 2);
    const chosen = new Set<string>();
    const sol: [number, number][] = [];

    while (sol.length < pressCount) {
      const r = Math.floor(Math.random() * N);
      const c = Math.floor(Math.random() * N);
      const key = `${r},${c}`;
      if (!chosen.has(key)) {
        chosen.add(key);
        sol.push([r, c]);
        g = toggleAt(g, r, c);
      }
    }

    // Guarantee at least one light is on
    if (g.every(row => row.every(v => !v))) {
      g = toggleAt(g, 2, 2);
      sol.push([2, 2]);
    }

    setGrid(g);
    setSolutionMoves(sol);
    setHintCell(null);
    setMoves(0);
    sounds.playTileMerge();
  };

  useEffect(() => {
    generateLevel(1);
  }, []);

  const handleCellClick = (r: number, c: number) => {
    const next = toggleAt(grid, r, c);
    const nextMoves = moves + 1;
    setGrid(next);
    setMoves(nextMoves);
    setHintCell(null);

    // Track parity in solutionMoves so hint always remains accurate!
    setSolutionMoves(prev => {
      const idx = prev.findIndex(([sr, sc]) => sr === r && sc === c);
      if (idx !== -1) return prev.filter((_, i) => i !== idx);
      return [...prev, [r, c]];
    });

    sounds.playClick();

    const allOff = next.every(row => row.every(v => !v));
    if (allOff) {
      const stagePts = Math.max(100, 400 + level * 150 - nextMoves * 10);
      const nextTotal = totalScore + stagePts;
      setTotalScore(nextTotal);
      onScoreUpdate?.(nextTotal);

      if (level >= 3) {
        sounds.playVictory();
        onGameOver({
          score: nextTotal,
          reason: `Extinguished all 3 progressively harder Lights Out matrices!`,
          stats: [
            { label: 'Levels Cleared', value: '3 / 3' },
            { label: 'Final Stage Moves', value: nextMoves },
          ],
        });
      } else {
        sounds.playScore();
        const nextLvl = level + 1;
        setLevel(nextLvl);
        setTimeout(() => generateLevel(nextLvl), 450);
      }
    }
  };

  const showHint = () => {
    if (solutionMoves.length === 0) return;
    const [hr, hc] = solutionMoves[0];
    setHintCell(`${hr},${hc}`);
    sounds.playArcadeBlip(true);
  };

  const lightsLit = grid.flat().filter(Boolean).length;

  return (
    <div className="flex flex-col items-center w-full max-w-sm mx-auto select-none gap-3">
      {/* HUD */}
      <div className="w-full flex items-center justify-between px-4 py-2.5 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div>
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Stage</span>
          <span className="text-base font-black font-mono text-red-400">{level} / 3</span>
        </div>
        <div className="text-center">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Lights On</span>
          <span className="text-base font-black font-mono text-amber-400">{lightsLit}</span>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Moves</span>
          <span className="text-base font-black font-mono text-white">{moves}</span>
        </div>
      </div>

      {/* 5x5 Neon LED Grid */}
      <div className="w-full aspect-square rounded-3xl p-3.5 arena-frame grid grid-cols-5 gap-2">
        {grid.map((row, r) =>
          row.map((isOn, c) => {
            const isHint = hintCell === `${r},${c}`;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCellClick(r, c)}
                className={`rounded-xl border-2 transition-all duration-150 active:scale-90 cursor-pointer flex items-center justify-center ${
                  isOn
                    ? 'bg-gradient-to-br from-[#ff2a3d] to-[#dc2626] border-red-300 shadow-[0_0_18px_rgba(255,42,61,0.65)]'
                    : 'bg-[#0c0c12] border-white/10 hover:border-white/25'
                } ${isHint ? 'ring-2 ring-amber-400 animate-pulse' : ''}`}
              >
                <div
                  className={`w-3 h-3 rounded-full ${
                    isOn ? 'bg-white shadow-[0_0_8px_#fff]' : 'bg-white/10'
                  }`}
                />
              </button>
            );
          })
        )}
      </div>

      {/* Hint & Reset */}
      <div className="w-full flex items-center gap-2">
        <button
          onClick={showHint}
          className="flex-1 py-2.5 rounded-xl bg-amber-950/50 hover:bg-amber-900/60 border border-amber-500/40 text-amber-300 font-bold text-xs uppercase flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Lightbulb className="w-4 h-4" /> Highlight Next Move
        </button>
        <button
          onClick={() => generateLevel(level)}
          className="px-4 py-2.5 rounded-xl bg-[#161622] hover:bg-[#1e1e2c] border border-white/10 text-slate-300 font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> New Grid
        </button>
      </div>
    </div>
  );
};
