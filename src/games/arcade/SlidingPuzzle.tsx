import React, { useState, useEffect } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Shuffle } from 'lucide-react';

export const SlidingPuzzle: React.FC<GameProps> = ({ onGameOver }) => {
  const [tiles, setTiles] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [isSolved, setIsSolved] = useState(false);

  // Generate solvable 4x4 permutation
  const generateSolvableTiles = () => {
    let arr = Array.from({ length: 15 }, (_, i) => i + 1);
    arr.push(0); // 0 is empty slot

    // Random shuffle
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }

    // Solvability check for 4x4:
    // If blank is on odd row from bottom (1st or 3rd from bottom): inversions must be even.
    // If blank is on even row from bottom (2nd or 4th from bottom): inversions must be odd.
    let inversions = 0;
    for (let i = 0; i < 15; i++) {
      for (let j = i + 1; j < 16; j++) {
        if (arr[i] && arr[j] && arr[i] > arr[j]) inversions++;
      }
    }
    const emptyRowFromBottom = 4 - Math.floor(arr.indexOf(0) / 4);
    const isSolvable = (emptyRowFromBottom % 2 === 1) ? (inversions % 2 === 0) : (inversions % 2 === 1);

    if (!isSolvable) {
      // Swap first two non-zero tiles to flip inversion parity
      const i1 = arr[0] === 0 ? 2 : 0;
      const i2 = arr[1] === 0 ? 2 : 1;
      [arr[i1], arr[i2]] = [arr[i2], arr[i1]];
    }

    return arr;
  };

  const initGame = () => {
    const newTiles = generateSolvableTiles();
    setTiles(newTiles);
    setMoves(0);
    setIsSolved(false);
    sounds.playTileMerge();
  };

  useEffect(() => {
    initGame();
  }, []);

  const moveTile = (index: number) => {
    if (isSolved) return;
    const emptyIndex = tiles.indexOf(0);

    const r = Math.floor(index / 4);
    const c = index % 4;
    const er = Math.floor(emptyIndex / 4);
    const ec = emptyIndex % 4;

    // Check adjacency
    const isAdjacent = (Math.abs(r - er) === 1 && c === ec) || (Math.abs(c - ec) === 1 && r === er);

    if (isAdjacent) {
      const newTiles = [...tiles];
      [newTiles[index], newTiles[emptyIndex]] = [newTiles[emptyIndex], newTiles[index]];
      setTiles(newTiles);
      setMoves(m => m + 1);
      sounds.playTileMerge();

      // Check win: 1 to 15, and 0 at index 15
      const won = newTiles.slice(0, 15).every((val, i) => val === i + 1) && newTiles[15] === 0;
      if (won) {
        setIsSolved(true);
        sounds.playVictory();
        const totalMoves = moves + 1;
        const score = Math.max(100, 1500 - totalMoves * 10);
        onGameOver({
          score,
          reason: `Arranged all 15 tiles sequentially from 1 to 15 in ${totalMoves} slides!`,
          stats: [{ label: 'Total Slides', value: totalMoves }],
        });
      }
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-sm mx-auto select-none">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between px-4 py-2.5 mb-3 bg-[#0d0d12] border border-white/10 rounded-2xl shadow-lg">
        <div className="text-xs font-bold text-white">
          Moves: <span className="font-mono text-amber-400">{moves}</span>
        </div>

        <button
          onClick={initGame}
          className="flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg bg-red-950/60 border border-red-500/40 text-red-300 hover:text-white cursor-pointer"
        >
          <Shuffle className="w-3.5 h-3.5" /> Scramble
        </button>
      </div>

      {/* 4x4 Grid Board */}
      <div className="w-full aspect-square bg-[#050508] p-3 rounded-2xl border border-red-500/30 shadow-[0_0_25px_rgba(255,42,61,0.2)] grid grid-cols-4 gap-2">
        {tiles.map((num, idx) => {
          if (num === 0) {
            return (
              <div
                key="empty"
                className="w-full h-full rounded-xl bg-black/40 border border-dashed border-white/10"
              />
            );
          }

          const isTargetPosition = num === idx + 1;

          return (
            <button
              key={num}
              onClick={() => moveTile(idx)}
              className={`w-full h-full rounded-xl font-mono text-lg sm:text-2xl font-black flex items-center justify-center border transition-all cursor-pointer shadow-md active:scale-95 ${
                isTargetPosition
                  ? 'bg-red-950/40 border-red-500/60 text-red-400 shadow-[0_0_8px_rgba(255,42,61,0.2)]'
                  : 'bg-[#15151e] border-white/10 text-slate-100 hover:border-white/30'
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>

      {/* Target hint */}
      <div className="mt-3 text-[11px] text-slate-400 text-center">
        Slide tiles into numerical order from 1 to 15, leaving the bottom-right space empty.
      </div>
    </div>
  );
};
