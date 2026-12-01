import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Undo2, RotateCcw, Lightbulb, Check, Sparkles, ArrowRight } from 'lucide-react';

const CAPACITY = 4;
const TOTAL_STAGES = 6;

interface LiquidStyle {
  name: string;
  top: string;
  bottom: string;
  glow: string;
}

const LIQUIDS: LiquidStyle[] = [
  { name: 'Crimson', top: '#ff4b5c', bottom: '#b91c1c', glow: 'rgba(255,42,61,0.45)' },
  { name: 'Cyan', top: '#22d3ee', bottom: '#0284c7', glow: 'rgba(34,211,238,0.4)' },
  { name: 'Amber', top: '#fbbf24', bottom: '#d97706', glow: 'rgba(251,191,36,0.4)' },
  { name: 'Emerald', top: '#34d399', bottom: '#059669', glow: 'rgba(16,185,129,0.4)' },
  { name: 'Violet', top: '#c084fc', bottom: '#7e22ce', glow: 'rgba(168,85,247,0.4)' },
  { name: 'Cobalt', top: '#60a5fa', bottom: '#1d4ed8', glow: 'rgba(59,130,246,0.4)' },
  { name: 'Rose', top: '#f472b6', bottom: '#be185d', glow: 'rgba(236,72,153,0.4)' },
  { name: 'Lime', top: '#a3e635', bottom: '#4d7c0f', glow: 'rgba(132,204,22,0.4)' },
  { name: 'Pearl', top: '#f8fafc', bottom: '#94a3b8', glow: 'rgba(226,232,240,0.35)' },
];

type Tube = number[]; // bottom index 0 -> top index length - 1

function isTubeSolved(tube: Tube): boolean {
  return tube.length === CAPACITY && tube.every((c) => c === tube[0]);
}

function isStageSolved(tubes: Tube[]): boolean {
  return tubes.every((t) => t.length === 0 || isTubeSolved(t));
}

function canPour(src: Tube, dst: Tube): boolean {
  if (src.length === 0 || dst.length >= CAPACITY) return false;
  if (isTubeSolved(src)) return false;
  if (dst.length === 0) {
    // Avoid pointless move of a single uniform tube into an empty tube
    const allSame = src.every((c) => c === src[0]);
    if (allSame) return false;
    return true;
  }
  return src[src.length - 1] === dst[dst.length - 1];
}

function applyPour(tubes: Tube[], from: number, to: number): { next: Tube[]; moved: number } {
  const next = tubes.map((t) => [...t]);
  const src = next[from];
  const dst = next[to];
  const color = src[src.length - 1];
  let moved = 0;
  while (src.length > 0 && dst.length < CAPACITY && src[src.length - 1] === color) {
    dst.push(src.pop()!);
    moved++;
  }
  return { next, moved };
}

function generateStage(stageIndex: number): Tube[] {
  const numColors = Math.min(LIQUIDS.length, 4 + stageIndex);
  const emptyCount = 2;

  for (let attempt = 0; attempt < 30; attempt++) {
    const pool: number[] = [];
    for (let c = 0; c < numColors; c++) {
      for (let k = 0; k < CAPACITY; k++) pool.push(c);
    }
    // Fisher-Yates shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const tubes: Tube[] = [];
    for (let t = 0; t < numColors; t++) {
      tubes.push(pool.slice(t * CAPACITY, (t + 1) * CAPACITY));
    }
    for (let e = 0; e < emptyCount; e++) {
      tubes.push([]);
    }
    // Reject if any tube starts already solved
    if (!tubes.some((t) => isTubeSolved(t))) {
      return tubes;
    }
  }

  // Deterministic fallback
  const fallback: Tube[] = [];
  for (let t = 0; t < numColors; t++) {
    fallback.push([
      t % numColors,
      (t + 1) % numColors,
      (t + 2) % numColors,
      (t + 3) % numColors,
    ]);
  }
  fallback.push([], []);
  return fallback;
}

function findSmartHint(tubes: Tube[]): [number, number] | null {
  let bestMove: [number, number] | null = null;
  let bestPriority = -1;

  for (let i = 0; i < tubes.length; i++) {
    const src = tubes[i];
    if (src.length === 0 || isTubeSolved(src)) continue;
    const topColor = src[src.length - 1];
    let runLen = 0;
    for (let k = src.length - 1; k >= 0 && src[k] === topColor; k--) runLen++;

    for (let j = 0; j < tubes.length; j++) {
      if (i === j) continue;
      const dst = tubes[j];
      if (!canPour(src, dst)) continue;

      let priority = 1;
      const freeSpace = CAPACITY - dst.length;
      const dstUniform = dst.length > 0 && dst.every((c) => c === topColor);

      if (dstUniform && dst.length + runLen === CAPACITY) {
        priority = 100; // Completes a tube
      } else if (dstUniform && runLen <= freeSpace) {
        priority = 70 + dst.length * 5; // Builds a pure stack
      } else if (dst.length > 0 && runLen <= freeSpace) {
        priority = 45; // Cleans top block completely
      } else if (dst.length === 0) {
        priority = 20; // Moves to empty buffer
      }

      if (priority > bestPriority) {
        bestPriority = priority;
        bestMove = [i, j];
      }
    }
  }
  return bestMove;
}

export const WaterSort: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [stage, setStage] = useState(0);
  const [tubes, setTubes] = useState<Tube[]>(() => generateStage(0));
  const [initialTubes, setInitialTubes] = useState<Tube[]>(() => tubes.map((t) => [...t]));
  const [history, setHistory] = useState<Tube[][]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [totalMoves, setTotalMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [hint, setHint] = useState<[number, number] | null>(null);
  const [stageCleared, setStageCleared] = useState(false);
  const [statusText, setStatusText] = useState('Tap a vial to lift, then tap a matching vial to pour');
  const startTimeRef = useRef<number>(Date.now());

  const loadStage = useCallback((idx: number) => {
    const fresh = generateStage(idx);
    setStage(idx);
    setTubes(fresh);
    setInitialTubes(fresh.map((t) => [...t]));
    setHistory([]);
    setSelected(null);
    setMoves(0);
    setHint(null);
    setStageCleared(false);
    setStatusText(`Stage ${idx + 1} of ${TOTAL_STAGES} — Sort each color into its own vial`);
  }, []);

  useEffect(() => {
    onScoreUpdate?.(score);
  }, [score, onScoreUpdate]);

  const handleTubeClick = (idx: number) => {
    if (stageCleared) return;
    setHint(null);

    if (selected === null) {
      if (tubes[idx].length === 0) {
        sounds.playInvalid();
        return;
      }
      sounds.playClick();
      setSelected(idx);
      return;
    }

    if (selected === idx) {
      sounds.playClick();
      setSelected(null);
      return;
    }

    if (!canPour(tubes[selected], tubes[idx])) {
      // If tapped another non-empty vial, switch selection smoothly if invalid pour
      if (tubes[idx].length > 0 && !isTubeSolved(tubes[idx])) {
        sounds.playClick();
        setSelected(idx);
      } else {
        sounds.playInvalid();
        setSelected(null);
      }
      return;
    }

    const { next } = applyPour(tubes, selected, idx);
    setHistory((prev) => [...prev.slice(-24), tubes.map((t) => [...t])]);
    setTubes(next);
    setSelected(null);
    const nextMoves = moves + 1;
    const nextTotalMoves = totalMoves + 1;
    setMoves(nextMoves);
    setTotalMoves(nextTotalMoves);

    if (isTubeSolved(next[idx])) {
      sounds.playScore();
      setStatusText('Vial sealed! Keep sorting');
    } else {
      sounds.playWaterSplash();
      setStatusText('Poured smoothly');
    }

    if (isStageSolved(next)) {
      const stageBonus = Math.max(150, 450 - nextMoves * 8) + stage * 100;
      const newScore = score + stageBonus;
      setScore(newScore);
      setStageCleared(true);
      sounds.playVictory();

      if (stage + 1 >= TOTAL_STAGES) {
        const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        setTimeout(() => {
          onGameOver({
            winnerName: 'Alchemy Master',
            score: newScore,
            timeSeconds: elapsed,
            reason: `Completed all ${TOTAL_STAGES} Liquid Sort stages!`,
            stats: [
              { label: 'Stages Cleared', value: `${TOTAL_STAGES}/${TOTAL_STAGES}` },
              { label: 'Total Pours', value: nextTotalMoves },
              { label: 'Final Score', value: newScore },
            ],
          });
        }, 700);
      } else {
        setStatusText(`Stage ${stage + 1} cleared (+${stageBonus} pts)`);
      }
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || stageCleared) return;
    sounds.playClick();
    const prev = history[history.length - 1];
    setTubes(prev);
    setHistory((h) => h.slice(0, -1));
    setSelected(null);
    setHint(null);
    setStatusText('Last pour undone');
  };

  const handleRestartStage = () => {
    sounds.playClick();
    setTubes(initialTubes.map((t) => [...t]));
    setHistory([]);
    setSelected(null);
    setHint(null);
    setMoves(0);
    setStageCleared(false);
    setStatusText('Stage reset to initial state');
  };

  const handleHint = () => {
    if (stageCleared) return;
    const found = findSmartHint(tubes);
    if (found) {
      sounds.playArcadeBlip(true);
      setHint(found);
      setSelected(found[0]);
      setStatusText('Highlighted optimal pour');
    } else {
      sounds.playInvalid();
      setStatusText('No valid pours left — Undo or Restart Stage');
    }
  };

  const solvedCount = tubes.filter((t) => isTubeSolved(t)).length;
  const targetColors = Math.min(LIQUIDS.length, 4 + stage);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col gap-3.5 select-none">
      {/* Top HUD */}
      <div className="glass-surface rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Stage</div>
          <div className="text-lg font-extrabold text-white font-mono">
            {stage + 1} <span className="text-zinc-500 text-xs">/ {TOTAL_STAGES}</span>
          </div>
        </div>
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Sealed</div>
          <div className="text-lg font-extrabold text-emerald-400 font-mono">
            {solvedCount}/{targetColors}
          </div>
        </div>
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Pours</div>
          <div className="text-lg font-extrabold text-white font-mono">{moves}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Score</div>
          <div className="text-lg font-extrabold text-[#ff2a3d] font-mono">{score}</div>
        </div>
      </div>

      {/* Arena Board */}
      <div className="arena-frame rounded-3xl p-4 sm:p-6 min-h-[340px] flex flex-col items-center justify-between gap-5">
        <div className="text-xs font-medium text-zinc-400 text-center min-h-[18px]">
          {statusText}
        </div>

        {/* Vials Grid */}
        <div className="w-full flex flex-wrap items-end justify-center gap-x-3.5 gap-y-7 py-2">
          {tubes.map((tube, idx) => {
            const isSelected = selected === idx;
            const solved = isTubeSolved(tube);
            const isHintFrom = hint?.[0] === idx;
            const isHintTo = hint?.[1] === idx;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleTubeClick(idx)}
                aria-label={`Vial ${idx + 1}`}
                className={`relative group flex flex-col items-center focus:outline-none transition-transform duration-200 ${
                  isSelected ? '-translate-y-3.5 scale-105' : 'hover:-translate-y-1'
                }`}
              >
                {/* Top Status Indicator */}
                <div className="h-5 mb-1 flex items-center justify-center">
                  {solved && (
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-400">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                  {!solved && isHintFrom && (
                    <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#ff2a3d] text-white">
                      From
                    </span>
                  )}
                  {!solved && isHintTo && (
                    <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-cyan-500 text-black">
                      Here
                    </span>
                  )}
                </div>

                {/* Vial Lip */}
                <div
                  className={`w-13 sm:w-14 h-2 rounded-full border transition-colors ${
                    isSelected
                      ? 'bg-white/25 border-[#ff2a3d]'
                      : isHintTo
                      ? 'bg-cyan-400/25 border-cyan-400'
                      : 'bg-white/10 border-white/25'
                  }`}
                />

                {/* Glass Vial Body */}
                <div
                  className={`relative w-11 sm:w-12 h-36 sm:h-40 rounded-b-3xl border-x border-b overflow-hidden flex flex-col-reverse p-1 gap-0.5 transition-all ${
                    isSelected
                      ? 'border-[#ff2a3d] bg-white/[0.08] shadow-[0_0_24px_rgba(255,42,61,0.35)]'
                      : solved
                      ? 'border-emerald-400/60 bg-emerald-500/[0.05] shadow-[0_0_18px_rgba(16,185,129,0.2)]'
                      : isHintTo
                      ? 'border-cyan-400 bg-cyan-500/[0.07] shadow-[0_0_18px_rgba(34,211,238,0.28)]'
                      : 'border-white/20 bg-white/[0.04]'
                  }`}
                >
                  {/* Specular Vertical Glass Highlight */}
                  <div className="pointer-events-none absolute inset-y-1 left-1 w-1.5 rounded-full bg-gradient-to-b from-white/30 via-white/10 to-transparent z-20" />

                  {/* Liquid Layers */}
                  {tube.map((colorIdx, layerIdx) => {
                    const style = LIQUIDS[colorIdx] || LIQUIDS[0];
                    const isBottom = layerIdx === 0;
                    const isTop = layerIdx === tube.length - 1;
                    return (
                      <div
                        key={layerIdx}
                        className={`w-full h-[24%] transition-all duration-200 relative ${
                          isBottom ? 'rounded-b-2xl' : 'rounded-sm'
                        }`}
                        style={{
                          background: `linear-gradient(180deg, ${style.top} 0%, ${style.bottom} 100%)`,
                          boxShadow: isTop ? `inset 0 2px 3px rgba(255,255,255,0.45), 0 0 10px ${style.glow}` : undefined,
                        }}
                      />
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>

        {/* Stage Cleared Banner */}
        {stageCleared && stage + 1 < TOTAL_STAGES && (
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              loadStage(stage + 1);
            }}
            className="glass-btn-crimson px-6 py-3 rounded-2xl text-sm font-bold text-white flex items-center gap-2 shadow-lg"
          >
            <Sparkles className="w-4 h-4" />
            Next Stage ({stage + 2}/{TOTAL_STAGES})
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Controls Bar */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={handleUndo}
          disabled={history.length === 0 || stageCleared}
          className="glass-btn py-2.5 px-3 rounded-xl text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1.5 disabled:opacity-40"
        >
          <Undo2 className="w-4 h-4" />
          Undo
        </button>
        <button
          type="button"
          onClick={handleHint}
          disabled={stageCleared}
          className="glass-btn py-2.5 px-3 rounded-xl text-xs font-semibold text-amber-300 flex items-center justify-center gap-1.5 disabled:opacity-40"
        >
          <Lightbulb className="w-4 h-4" />
          Hint
        </button>
        <button
          type="button"
          onClick={handleRestartStage}
          className="glass-btn py-2.5 px-3 rounded-xl text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>
    </div>
  );
};
