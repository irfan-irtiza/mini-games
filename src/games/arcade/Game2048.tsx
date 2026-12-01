import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

type Grid = number[][];

const TILE_COLORS: Record<number, string> = {
  2: 'bg-slate-800 text-slate-100',
  4: 'bg-slate-700 text-slate-100',
  8: 'bg-amber-600 text-white font-bold',
  16: 'bg-orange-600 text-white font-bold',
  32: 'bg-rose-600 text-white font-bold',
  64: 'bg-red-600 text-white font-bold',
  128: 'bg-yellow-500 text-slate-950 font-black shadow-lg shadow-yellow-500/30',
  256: 'bg-yellow-400 text-slate-950 font-black shadow-lg shadow-yellow-400/40',
  512: 'bg-emerald-500 text-white font-black shadow-lg shadow-emerald-500/40',
  1024: 'bg-cyan-500 text-slate-950 font-black shadow-lg shadow-cyan-500/50',
  2048: 'bg-gradient-to-tr from-purple-500 to-pink-500 text-white font-black shadow-xl shadow-pink-500/50 animate-pulse',
};

const getEmptyCoords = (grid: Grid): [number, number][] => {
  const empty: [number, number][] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === 0) empty.push([r, c]);
    }
  }
  return empty;
};

const spawnRandomTile = (grid: Grid): Grid => {
  const empty = getEmptyCoords(grid);
  if (empty.length === 0) return grid;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = grid.map(row => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
};

const initGrid = (): Grid => {
  let g: Grid = Array(4).fill(0).map(() => Array(4).fill(0));
  g = spawnRandomTile(g);
  g = spawnRandomTile(g);
  return g;
};

export const Game2048: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [grid, setGrid] = useState<Grid>(initGrid);
  const [prevGrid, setPrevGrid] = useState<Grid | null>(null);
  const [score, setScore] = useState(0);
  const [prevScore, setPrevScore] = useState(0);
  const [bestScore, setBestScore] = useState(() => {
    return parseInt(localStorage.getItem('omniplay_2048_best') || '0', 10);
  });
  const [won2048, setWon2048] = useState(false);
  const [keepPlaying, setKeepPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  // Check Game Over
  const isGameOver = (g: Grid): boolean => {
    if (getEmptyCoords(g).length > 0) return false;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = g[r][c];
        if (r < 3 && g[r + 1][c] === val) return false;
        if (c < 3 && g[r][c + 1] === val) return false;
      }
    }
    return true;
  };

  // Slide and merge single row to the left
  const slideRowLeft = (row: number[]): { row: number[]; gainedScore: number } => {
    const nonZero = row.filter(val => val !== 0);
    const newRow: number[] = [];
    let gainedScore = 0;

    let i = 0;
    while (i < nonZero.length) {
      if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
        const mergedVal = nonZero[i] * 2;
        newRow.push(mergedVal);
        gainedScore += mergedVal;
        i += 2;
      } else {
        newRow.push(nonZero[i]);
        i++;
      }
    }

    while (newRow.length < 4) {
      newRow.push(0);
    }

    return { row: newRow, gainedScore };
  };

  // Move Grid in direction
  const move = useCallback((dir: 'left' | 'right' | 'up' | 'down') => {
    if (gameOver) return;

    let changed = false;
    let gainedTotal = 0;
    const currentGrid = grid.map(r => [...r]);
    const rotated: Grid = Array(4).fill(0).map(() => Array(4).fill(0));

    // Normalize orientation:
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (dir === 'left') rotated[r][c] = currentGrid[r][c];
        else if (dir === 'right') rotated[r][c] = currentGrid[r][3 - c];
        else if (dir === 'up') rotated[r][c] = currentGrid[c][r];
        else if (dir === 'down') rotated[r][c] = currentGrid[3 - c][r];
      }
    }

    const processed: Grid = [];
    for (let r = 0; r < 4; r++) {
      const { row, gainedScore } = slideRowLeft(rotated[r]);
      processed.push(row);
      gainedTotal += gainedScore;
    }

    // Un-rotate (exact mathematical inverse of forward normalization)
    const finalGrid: Grid = Array(4).fill(0).map(() => Array(4).fill(0));
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (dir === 'left') finalGrid[r][c] = processed[r][c];
        else if (dir === 'right') finalGrid[r][c] = processed[r][3 - c];
        else if (dir === 'up') finalGrid[r][c] = processed[c][r];
        else if (dir === 'down') finalGrid[r][c] = processed[c][3 - r];

        if (finalGrid[r][c] !== currentGrid[r][c]) {
          changed = true;
        }
      }
    }

    if (changed) {
      if (gainedTotal > 0) {
        sounds.playTileMerge();
      } else {
        sounds.playMove();
      }

      setPrevGrid(currentGrid);
      setPrevScore(score);

      const nextGrid = spawnRandomTile(finalGrid);
      const nextScore = score + gainedTotal;

      setGrid(nextGrid);
      setScore(nextScore);
      onScoreUpdate?.(nextScore);

      if (nextScore > bestScore) {
        setBestScore(nextScore);
        localStorage.setItem('omniplay_2048_best', String(nextScore));
      }

      // Check 2048 tile reached
      if (!won2048 && !keepPlaying) {
        const has2048 = nextGrid.some(row => row.some(cell => cell >= 2048));
        if (has2048) {
          setWon2048(true);
          sounds.playVictory();
        }
      }

      if (isGameOver(nextGrid)) {
        setGameOver(true);
        sounds.playDefeat();
        onGameOver({ score: nextScore });
      }
    }
  }, [bestScore, gameOver, grid, keepPlaying, onGameOver, onScoreUpdate, score, won2048]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'KeyW'].includes(e.code)) {
        e.preventDefault();
        move('up');
      } else if (['ArrowDown', 'KeyS'].includes(e.code)) {
        e.preventDefault();
        move('down');
      } else if (['ArrowLeft', 'KeyA'].includes(e.code)) {
        e.preventDefault();
        move('left');
      } else if (['ArrowRight', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        move('right');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [move]);

  // Touch swipe support
  useEffect(() => {
    let startX = 0;
    let startY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const diffX = e.changedTouches[0].clientX - startX;
      const diffY = e.changedTouches[0].clientY - startY;

      if (Math.abs(diffX) > Math.abs(diffY)) {
        if (Math.abs(diffX) > 30) {
          move(diffX > 0 ? 'right' : 'left');
        }
      } else {
        if (Math.abs(diffY) > 30) {
          move(diffY > 0 ? 'down' : 'up');
        }
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
    };

    const el = containerRef.current;
    if (el) {
      el.addEventListener('touchstart', handleTouchStart, { passive: true });
      el.addEventListener('touchmove', handleTouchMove, { passive: false });
      el.addEventListener('touchend', handleTouchEnd, { passive: true });
    }
    return () => {
      if (el) {
        el.removeEventListener('touchstart', handleTouchStart);
        el.removeEventListener('touchmove', handleTouchMove);
        el.removeEventListener('touchend', handleTouchEnd);
      }
    };
  }, [move]);

  const handleUndo = () => {
    if (!prevGrid) return;
    sounds.playClick();
    setGrid(prevGrid);
    setScore(prevScore);
    setPrevGrid(null);
  };

  return (
    <div
      ref={containerRef}
      className="flex flex-col items-center justify-center p-3 max-w-md mx-auto w-full select-none"
    >
      {/* Score Header */}
      <div className="flex items-center justify-between w-full mb-4 px-2">
        <div className="flex items-center gap-2">
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <div className="text-[10px] uppercase font-bold text-slate-400">Score</div>
            <div className="text-base font-black text-amber-400">{score}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-center">
            <div className="text-[10px] uppercase font-bold text-slate-400">Best</div>
            <div className="text-base font-black text-indigo-400">{bestScore}</div>
          </div>
        </div>

        <button
          onClick={handleUndo}
          disabled={!prevGrid}
          className={`px-3 py-1.5 rounded-xl font-bold text-xs uppercase transition-all ${
            prevGrid
              ? 'bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer shadow-md'
              : 'bg-slate-900 text-slate-600 cursor-not-allowed'
          }`}
        >
          Undo
        </button>
      </div>

      {/* 4x4 Grid Container */}
      <div className="relative p-3 rounded-3xl arena-frame aspect-square w-full max-w-[360px] touch-none">
        <div className="grid grid-cols-4 grid-rows-4 gap-2.5 h-full w-full">
          {grid.map((row, r) =>
            row.map((val, c) => (
              <div
                key={`${r}-${c}`}
                className={`rounded-2xl flex items-center justify-center font-black text-lg sm:text-2xl transition-all duration-150 ${
                  val === 0 ? 'bg-slate-950/60' : TILE_COLORS[val] || 'bg-purple-600 text-white'
                }`}
              >
                {val > 0 ? val : ''}
              </div>
            ))
          )}
        </div>

        {/* 2048 Victory Modal Overlay */}
        {won2048 && !keepPlaying && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm rounded-3xl flex flex-col items-center justify-center p-4 text-center z-20">
            <h2 className="text-3xl font-black text-amber-400 mb-2">2048 Reached</h2>
            <p className="text-xs text-slate-300 mb-4">Legendary achievement! Keep going for higher tiles?</p>
            <div className="flex gap-3">
              <button
                onClick={() => setKeepPlaying(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase cursor-pointer shadow-lg"
              >
                Keep Playing
              </button>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm rounded-3xl flex flex-col items-center justify-center p-4 text-center z-20">
            <h2 className="text-3xl font-black text-rose-500 mb-2">Game Over!</h2>
            <p className="text-xs text-slate-300 mb-4">Final Score: {score}</p>
            <button
              onClick={() => {
                setGrid(initGrid());
                setScore(0);
                setPrevGrid(null);
                setGameOver(false);
                setWon2048(false);
                setKeepPlaying(false);
              }}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase cursor-pointer shadow-lg"
            >
              Try Again
            </button>
          </div>
        )}
      </div>

      {/* On-screen Directional Touch Controls for Mobile */}
      <div className="grid grid-cols-3 gap-2 mt-4 max-w-[200px]">
        <div />
        <button
          onClick={() => move('up')}
          className="h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-lg flex items-center justify-center cursor-pointer shadow-md active:scale-90"
        >
          ▲
        </button>
        <div />
        <button
          onClick={() => move('left')}
          className="h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-lg flex items-center justify-center cursor-pointer shadow-md active:scale-90"
        >
          ◀
        </button>
        <button
          onClick={() => move('down')}
          className="h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-lg flex items-center justify-center cursor-pointer shadow-md active:scale-90"
        >
          ▼
        </button>
        <button
          onClick={() => move('right')}
          className="h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-lg flex items-center justify-center cursor-pointer shadow-md active:scale-90"
        >
          ▶
        </button>
      </div>
    </div>
  );
};
