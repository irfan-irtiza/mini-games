import React, { useState, useEffect, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

// 15x15 Retro Maze layout:
// 1 = Wall, 0 = Dot, 2 = Power Pellet, 3 = Empty space
const MAZE_MAP = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,2,0,0,0,0,1,1,1,0,0,0,0,2,1],
  [1,0,1,1,0,0,0,0,0,0,0,1,1,0,1],
  [1,0,1,1,0,1,1,3,1,1,0,1,1,0,1],
  [1,0,0,0,0,1,3,3,3,1,0,0,0,0,1],
  [1,0,1,1,0,1,1,1,1,1,0,1,1,0,1],
  [1,0,0,1,0,0,0,0,0,0,0,1,0,0,1],
  [1,1,0,1,0,1,1,3,1,1,0,1,0,1,1],
  [1,0,0,0,0,1,3,3,3,1,0,0,0,0,1],
  [1,0,1,1,0,1,1,1,1,1,0,1,1,0,1],
  [1,0,0,1,0,0,0,0,0,0,0,1,0,0,1],
  [1,0,1,1,0,1,1,3,1,1,0,1,1,0,1],
  [1,0,1,1,0,0,0,0,0,0,0,1,1,0,1],
  [1,2,0,0,0,0,1,1,1,0,0,0,0,2,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

interface Ghost {
  r: number;
  c: number;
  color: string;
  name: string;
  dir: [number, number];
}

// All 4 spawns verified open (value === 3) inside the central ghost pen
const GHOST_CONFIGS = [
  { name: 'Blinky', color: '#ef4444', startR: 7, startC: 7 },
  { name: 'Pinky', color: '#ec4899', startR: 8, startC: 6 },
  { name: 'Inky', color: '#06b6d4', startR: 8, startC: 7 },
  { name: 'Clyde', color: '#f97316', startR: 8, startC: 8 },
];

const createInitialGrid = (): number[][] => {
  const g = MAZE_MAP.map(r => [...r]);
  g[1][1] = 3; // Clear Pac-Man spawn tile so no uneaten pellet hides underneath
  return g;
};

const createInitialGhosts = (): Ghost[] =>
  GHOST_CONFIGS.map(g => ({
    r: g.startR,
    c: g.startC,
    color: g.color,
    name: g.name,
    dir: [-1, 0],
  }));

export const PacMaze: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [grid, setGrid] = useState<number[][]>(createInitialGrid);
  const [pacPos, setPacPos] = useState<[number, number]>([1, 1]);
  const [ghosts, setGhosts] = useState<Ghost[]>(createInitialGhosts);
  const [frightenedTimer, setFrightenedTimer] = useState<number>(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [isWon, setIsWon] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(true);

  const nextDirRef = useRef<[number, number]>([0, 1]);
  const simRef = useRef({
    grid: createInitialGrid(),
    pacPos: [1, 1] as [number, number],
    pacDir: [0, 1] as [number, number],
    ghosts: createInitialGhosts(),
    frightened: 0,
    score: 0,
    lives: 3,
    gameOver: false,
    isWon: false,
    mouthOpen: true,
  });

  const syncUI = () => {
    const s = simRef.current;
    setGrid(s.grid.map(r => [...r]));
    setPacPos([s.pacPos[0], s.pacPos[1]]);
    setGhosts(s.ghosts.map(g => ({ ...g })));
    setFrightenedTimer(s.frightened);
    setScore(s.score);
    setLives(s.lives);
    setGameOver(s.gameOver);
    setIsWon(s.isWon);
    setMouthOpen(s.mouthOpen);
  };

  const resetPositions = () => {
    const s = simRef.current;
    s.pacPos = [1, 1];
    s.pacDir = [0, 1];
    nextDirRef.current = [0, 1];
    s.ghosts = createInitialGhosts();
    s.frightened = 0;
  };

  const restartGame = () => {
    sounds.playClick();
    simRef.current = {
      grid: createInitialGrid(),
      pacPos: [1, 1],
      pacDir: [0, 1],
      ghosts: createInitialGhosts(),
      frightened: 0,
      score: 0,
      lives: 3,
      gameOver: false,
      isWon: false,
      mouthOpen: true,
    };
    nextDirRef.current = [0, 1];
    onScoreUpdate?.(0);
    syncUI();
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'KeyW'].includes(e.code)) {
        if (e.code === 'ArrowUp') e.preventDefault();
        nextDirRef.current = [-1, 0];
      } else if (['ArrowDown', 'KeyS'].includes(e.code)) {
        if (e.code === 'ArrowDown') e.preventDefault();
        nextDirRef.current = [1, 0];
      } else if (['ArrowLeft', 'KeyA'].includes(e.code)) {
        if (e.code === 'ArrowLeft') e.preventDefault();
        nextDirRef.current = [0, -1];
      } else if (['ArrowRight', 'KeyD'].includes(e.code)) {
        if (e.code === 'ArrowRight') e.preventDefault();
        nextDirRef.current = [0, 1];
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Main game tick — 100% ref-driven, zero side-effects inside state updaters
  useEffect(() => {
    const interval = setInterval(() => {
      const s = simRef.current;
      if (s.gameOver || s.isWon) return;

      s.mouthOpen = !s.mouthOpen;
      if (s.frightened > 0) s.frightened -= 1;

      const prevPac: [number, number] = [s.pacPos[0], s.pacPos[1]];
      let [dr, dc] = nextDirRef.current;
      let nr = prevPac[0] + dr;
      let nc = prevPac[1] + dc;

      if (s.grid[nr]?.[nc] === 1) {
        [dr, dc] = s.pacDir;
        nr = prevPac[0] + dr;
        nc = prevPac[1] + dc;
      }

      if (s.grid[nr]?.[nc] !== undefined && s.grid[nr][nc] !== 1) {
        s.pacDir = [dr, dc];
        s.pacPos = [nr, nc];

        const cell = s.grid[nr][nc];
        if (cell === 0) {
          sounds.playArcadeBlip(false);
          s.grid[nr][nc] = 3;
          s.score += 10;
          onScoreUpdate?.(s.score);
        } else if (cell === 2) {
          sounds.playScore();
          s.grid[nr][nc] = 3;
          s.frightened = 26;
          s.score += 50;
          onScoreUpdate?.(s.score);
        }

        // Check win AFTER clearing the eaten dot
        let dotsLeft = 0;
        for (let rr = 0; rr < s.grid.length; rr++) {
          for (let cc = 0; cc < s.grid[rr].length; cc++) {
            if (s.grid[rr][cc] === 0 || s.grid[rr][cc] === 2) dotsLeft++;
          }
        }
        if (dotsLeft === 0) {
          s.isWon = true;
          s.score += 1000;
          onScoreUpdate?.(s.score);
          sounds.playVictory();
          syncUI();
          onGameOver({ score: s.score, reason: 'Cleared every pellet in the neon maze!' });
          return;
        }
      }

      // Move ghosts and remember their previous positions to catch head-on tile swaps
      const prevGhostPositions = s.ghosts.map(g => [g.r, g.c] as [number, number]);
      const dirs: [number, number][] = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];

      s.ghosts = s.ghosts.map(g => {
        const legals = dirs.filter(([gdr, gdc]) => {
          const gr = g.r + gdr;
          const gc = g.c + gdc;
          return s.grid[gr]?.[gc] !== undefined && s.grid[gr][gc] !== 1;
        });
        if (legals.length === 0) return g;

        // Avoid pointless 180-degree oscillation when another corridor exists
        const nonReverse = legals.filter(([gdr, gdc]) => !(gdr === -g.dir[0] && gdc === -g.dir[1]));
        const candidates = nonReverse.length > 0 ? nonReverse : legals;

        let chosenDir = candidates[0];
        if (s.frightened > 0) {
          chosenDir = candidates.reduce((best, cur) => {
            const curDist = Math.abs(g.r + cur[0] - s.pacPos[0]) + Math.abs(g.c + cur[1] - s.pacPos[1]);
            const bestDist = Math.abs(g.r + best[0] - s.pacPos[0]) + Math.abs(g.c + best[1] - s.pacPos[1]);
            return curDist > bestDist ? cur : best;
          }, candidates[0]);
        } else if (Math.random() < 0.78) {
          chosenDir = candidates.reduce((best, cur) => {
            const curDist = Math.abs(g.r + cur[0] - s.pacPos[0]) + Math.abs(g.c + cur[1] - s.pacPos[1]);
            const bestDist = Math.abs(g.r + best[0] - s.pacPos[0]) + Math.abs(g.c + best[1] - s.pacPos[1]);
            return curDist < bestDist ? cur : best;
          }, candidates[0]);
        } else {
          chosenDir = candidates[Math.floor(Math.random() * candidates.length)];
        }

        return {
          ...g,
          r: g.r + chosenDir[0],
          c: g.c + chosenDir[1],
          dir: chosenDir,
        };
      });

      // Collision check (same tile OR head-on swap)
      let pacHit = false;
      for (let i = 0; i < s.ghosts.length; i++) {
        const g = s.ghosts[i];
        const prevG = prevGhostPositions[i];
        const sameTile = g.r === s.pacPos[0] && g.c === s.pacPos[1];
        const swapped =
          g.r === prevPac[0] &&
          g.c === prevPac[1] &&
          prevG[0] === s.pacPos[0] &&
          prevG[1] === s.pacPos[1];

        if (sameTile || swapped) {
          if (s.frightened > 0) {
            sounds.playCapture();
            s.score += 200;
            onScoreUpdate?.(s.score);
            // Respawn ghost safely inside the open central pen
            s.ghosts[i] = { ...g, r: 8, c: 7, dir: [-1, 0] };
          } else {
            pacHit = true;
            break;
          }
        }
      }

      if (pacHit) {
        sounds.playDefeat();
        s.lives -= 1;
        if (s.lives <= 0) {
          s.gameOver = true;
          syncUI();
          onGameOver({ score: s.score, reason: 'Caught by the ghosts in the maze.' });
          return;
        } else {
          resetPositions();
        }
      }

      syncUI();
    }, 220);

    return () => clearInterval(interval);
  }, [onGameOver, onScoreUpdate]);

  return (
    <div className="flex flex-col items-center justify-center p-2 max-w-lg mx-auto w-full select-none">
      {/* Header Info */}
      <div className="flex items-center justify-between w-full mb-3 px-2">
        <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Score</span>
          <span className="text-base font-black text-amber-400">{score}</span>
        </div>

        {frightenedTimer > 0 && (
          <div className="text-xs font-black text-cyan-300 px-3 py-1 rounded-full bg-cyan-950/70 border border-cyan-400/50 animate-pulse">
            POWER MODE: {Math.ceil(frightenedTimer / 4)}s
          </div>
        )}

        <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Lives</span>
          <span className="text-base font-black text-amber-400 tracking-widest">{'● '.repeat(Math.max(0, lives)).trim()}</span>
        </div>
      </div>

      {/* 15x15 Maze Grid */}
      <div className="relative p-2.5 rounded-3xl bg-slate-900 border-4 border-blue-900 shadow-2xl w-full max-w-[390px] aspect-square">
        <div className="grid grid-cols-15 grid-rows-15 gap-0.5 bg-slate-950 p-1.5 rounded-2xl w-full h-full">
          {grid.map((row, r) =>
            row.map((cell, c) => {
              const isPac = pacPos[0] === r && pacPos[1] === c;
              const ghost = ghosts.find(g => g.r === r && g.c === c);

              return (
                <div
                  key={`${r}-${c}`}
                  className={`flex items-center justify-center rounded-sm relative ${
                    cell === 1 ? 'bg-blue-800/80 border border-blue-700/50' : 'bg-slate-950'
                  }`}
                >
                  {/* Dot */}
                  {cell === 0 && !isPac && !ghost && (
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-200/90 shadow-sm" />
                  )}

                  {/* Power Pellet */}
                  {cell === 2 && !isPac && !ghost && (
                    <div className="w-3 h-3 rounded-full bg-amber-300 shadow-md shadow-amber-300/50 animate-pulse" />
                  )}

                  {/* Pac-Man */}
                  {isPac && (
                    <div
                      className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-yellow-400 shadow-lg shadow-yellow-400/50 flex items-center justify-center ${
                        mouthOpen ? 'scale-95' : 'scale-105'
                      }`}
                    >
                      <div className="w-1 h-1 bg-slate-950 rounded-full -mt-1 ml-1" />
                    </div>
                  )}

                  {/* Ghost */}
                  {ghost && !isPac && (
                    <div
                      className="w-4 h-4 sm:w-5 sm:h-5 rounded-t-full flex items-center justify-center shadow-md text-[10px]"
                      style={{
                        backgroundColor: frightenedTimer > 0 ? '#3b82f6' : ghost.color,
                      }}
                    >
                      ••
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Game Over / Victory Overlay */}
        {(gameOver || isWon) && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm rounded-3xl flex flex-col items-center justify-center p-4 text-center z-20">
            <h3 className="text-3xl font-black text-amber-400 mb-1">
              {isWon ? 'Maze Cleared' : 'Game Over'}
            </h3>
            <p className="text-xs text-slate-300 mb-4">Final Score: {score}</p>
            <button
              onClick={restartGame}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase shadow-lg cursor-pointer"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* On-Screen Mobile D-Pad */}
      <div className="grid grid-cols-3 gap-2 mt-4 w-full max-w-[200px] touch-none">
        <div />
        <button
          onPointerDown={() => { nextDirRef.current = [-1, 0]; }}
          className="h-11 rounded-xl bg-slate-800 active:bg-indigo-600 text-white font-black text-lg flex items-center justify-center shadow-md active:scale-90 cursor-pointer"
        >
          ▲
        </button>
        <div />
        <button
          onPointerDown={() => { nextDirRef.current = [0, -1]; }}
          className="h-11 rounded-xl bg-slate-800 active:bg-indigo-600 text-white font-black text-lg flex items-center justify-center shadow-md active:scale-90 cursor-pointer"
        >
          ◀
        </button>
        <button
          onPointerDown={() => { nextDirRef.current = [1, 0]; }}
          className="h-11 rounded-xl bg-slate-800 active:bg-indigo-600 text-white font-black text-lg flex items-center justify-center shadow-md active:scale-90 cursor-pointer"
        >
          ▼
        </button>
        <button
          onPointerDown={() => { nextDirRef.current = [0, 1]; }}
          className="h-11 rounded-xl bg-slate-800 active:bg-indigo-600 text-white font-black text-lg flex items-center justify-center shadow-md active:scale-90 cursor-pointer"
        >
          ▶
        </button>
      </div>
    </div>
  );
};
