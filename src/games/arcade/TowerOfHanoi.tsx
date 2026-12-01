import React, { useState, useEffect } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { RotateCcw } from 'lucide-react';

export const TowerOfHanoi: React.FC<GameProps> = ({ onGameOver }) => {
  const [discCount, setDiscCount] = useState<number>(4);
  const [pegs, setPegs] = useState<number[][]>([[], [], []]);
  const [selectedPeg, setSelectedPeg] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [isSolving, setIsSolving] = useState(false);

  const optimalMoves = Math.pow(2, discCount) - 1;

  const initGame = (count: number = discCount) => {
    const startPeg: number[] = [];
    for (let i = count; i >= 1; i--) {
      startPeg.push(i);
    }
    setPegs([startPeg, [], []]);
    setSelectedPeg(null);
    setMoves(0);
    setIsSolving(false);
    sounds.playClick();
  };

  useEffect(() => {
    initGame(discCount);
  }, [discCount]);

  const handlePegClick = (pegIdx: number) => {
    if (isSolving) return;
    sounds.playClick();

    if (selectedPeg === null) {
      if (pegs[pegIdx].length > 0) {
        setSelectedPeg(pegIdx);
      }
      return;
    }

    if (selectedPeg === pegIdx) {
      setSelectedPeg(null);
      return;
    }

    // Attempt move from selectedPeg to pegIdx
    const src = pegs[selectedPeg];
    const dst = pegs[pegIdx];
    const movingDisc = src[src.length - 1];

    if (dst.length === 0 || dst[dst.length - 1] > movingDisc) {
      // Valid Move
      const newPegs = pegs.map(p => [...p]);
      newPegs[selectedPeg].pop();
      newPegs[pegIdx].push(movingDisc);
      setPegs(newPegs);
      setMoves(m => m + 1);
      sounds.playChipClink();

      // Check win condition (all discs on peg 2)
      if (pegIdx === 2 && newPegs[2].length === discCount) {
        setIsSolving(true);
        sounds.playVictory();
        const totalMoves = moves + 1;
        const score = Math.max(100, Math.round(1000 * (optimalMoves / totalMoves)));
        onGameOver({
          score,
          reason:
            totalMoves === optimalMoves
              ? `Flawless mathematical run! Solved ${discCount} discs in the exact optimal ${optimalMoves} moves!`
              : `Transferred all ${discCount} discs to Tower C in ${totalMoves} moves (Optimal: ${optimalMoves}).`,
          stats: [{ label: 'Moves', value: totalMoves }, { label: 'Optimal', value: optimalMoves }],
        });
      }
    } else {
      sounds.playInvalid();
    }
    setSelectedPeg(null);
  };

  // Disc width & color mapping
  const DISC_COLORS = ['#ff2a3d', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7'];

  return (
    <div className="flex flex-col items-center w-full max-w-xl mx-auto select-none">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between flex-wrap gap-2 px-3 py-2.5 mb-3 bg-[#0d0d12] border border-white/10 rounded-2xl shadow-lg">
        <div className="flex items-center gap-3">
          <div className="text-xs font-bold text-white">Moves: <span className="font-mono text-amber-400">{moves}</span></div>
          <div className="text-[11px] font-bold text-slate-400">Optimal: <span className="text-emerald-400 font-mono">{optimalMoves}</span></div>
        </div>

        <div className="flex items-center gap-2">
          {/* Discs Selector */}
          <div className="flex items-center gap-1 bg-[#181822] px-2 py-0.5 rounded-lg border border-white/10 text-xs">
            <span className="text-slate-400 text-[10px] font-bold uppercase">Discs:</span>
            {[3, 4, 5, 6].map(n => (
              <button
                key={n}
                onClick={() => { setDiscCount(n); }}
                className={`w-5 h-5 rounded font-bold text-xs flex items-center justify-center cursor-pointer ${
                  discCount === n ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {n}
              </button>
            ))}
          </div>

          <button
            onClick={() => initGame()}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-red-950/60 border border-red-500/40 text-red-300 hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* 3 Pegs Arena */}
      <div className="w-full min-h-[280px] sm:min-h-[320px] bg-black/60 rounded-2xl border border-red-500/30 px-2 sm:px-4 pt-10 pb-8 flex items-end justify-around relative shadow-2xl">
        {/* Base Table */}
        <div className="absolute bottom-7 left-3 right-3 h-3 bg-[#1e1e2d] rounded-full border border-white/20 shadow-md" />

        {[0, 1, 2].map(pegIdx => {
          const isSelected = selectedPeg === pegIdx;
          const discs = pegs[pegIdx];

          return (
            <div
              key={pegIdx}
              onClick={() => handlePegClick(pegIdx)}
              className={`relative z-10 flex-1 max-w-[144px] h-52 sm:h-60 flex flex-col items-center justify-end pb-2 cursor-pointer group rounded-xl transition-all ${
                isSelected ? 'bg-red-950/20 ring-2 ring-red-500/60' : 'hover:bg-white/5'
              }`}
            >
              {/* Vertical Pole */}
              <div
                className={`absolute bottom-2 w-2.5 sm:w-3 h-44 sm:h-52 rounded-t-full transition-colors ${
                  isSelected ? 'bg-red-500 shadow-[0_0_12px_#ff2a3d]' : 'bg-[#2a2a3c] group-hover:bg-[#3f3f58]'
                }`}
              />

              {/* Stacked Discs */}
              <div className="relative z-10 w-full flex flex-col-reverse items-center gap-1 px-1">
                {discs.map((disc, dIdx) => {
                  const widthPercent = 32 + (disc / discCount) * 64;
                  const isTop = dIdx === discs.length - 1;
                  const isFloating = isSelected && isTop;

                  return (
                    <div
                      key={disc}
                      className={`h-5 sm:h-6 rounded-lg border border-white/20 shadow-md flex items-center justify-center text-[10px] font-black text-black transition-all ${
                        isFloating ? 'translate-y-[-20px] ring-2 ring-yellow-400 scale-105' : ''
                      }`}
                      style={{
                        width: `${widthPercent}%`,
                        backgroundColor: DISC_COLORS[(disc - 1) % DISC_COLORS.length],
                      }}
                    >
                      {disc}
                    </div>
                  );
                })}
              </div>

              {/* Peg Label */}
              <div className="absolute -bottom-6 text-[10px] sm:text-[11px] font-bold text-slate-400 whitespace-nowrap">
                {pegIdx === 0 ? 'Tower A' : pegIdx === 1 ? 'Tower B' : 'Tower C'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
