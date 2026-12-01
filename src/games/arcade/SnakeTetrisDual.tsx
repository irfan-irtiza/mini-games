import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCw, Layers } from 'lucide-react';

// --- TETRIS TYPES & CONSTANTS ---
type TetrominoType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';

const TETROMINOES: Record<TetrominoType, { shape: number[][]; hex: string; glow: string }> = {
  I: { shape: [[1, 1, 1, 1]], hex: '#38bdf8', glow: 'rgba(56,189,248,0.45)' },
  J: { shape: [[1, 0, 0], [1, 1, 1]], hex: '#6366f1', glow: 'rgba(99,102,241,0.45)' },
  L: { shape: [[0, 0, 1], [1, 1, 1]], hex: '#f97316', glow: 'rgba(249,115,22,0.45)' },
  O: { shape: [[1, 1], [1, 1]], hex: '#facc15', glow: 'rgba(250,204,21,0.45)' },
  S: { shape: [[0, 1, 1], [1, 1, 0]], hex: '#10b981', glow: 'rgba(16,185,129,0.45)' },
  T: { shape: [[0, 1, 0], [1, 1, 1]], hex: '#a855f7', glow: 'rgba(168,85,247,0.45)' },
  Z: { shape: [[1, 1, 0], [0, 1, 1]], hex: '#ff2a3d', glow: 'rgba(255,42,61,0.5)' },
};

const TETRIS_ROWS = 20;
const TETRIS_COLS = 10;

const randomTetromino = (): TetrominoType => {
  const types: TetrominoType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
  return types[Math.floor(Math.random() * types.length)];
};

// --- REALISTIC SNAKE CANVAS CONSTANTS ---
const GRID_N = 18;
const CELL = 22;
const CANVAS_SIZE = GRID_N * CELL;

export const SnakeTetrisDual: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [activeTab, setActiveTab] = useState<'snake' | 'tetris'>('snake');

  // ==========================================
  // --- REALISTIC SERPENT SNAKE ENGINE ---
  // ==========================================
  const snakeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [snakeScore, setSnakeScore] = useState(0);
  const [snakeLength, setSnakeLength] = useState(4);
  const [snakeRunning, setSnakeRunning] = useState(true);
  const [snakeGameOver, setSnakeGameOver] = useState(false);

  const snakeSim = useRef({
    segments: [
      { x: 9, y: 9 },
      { x: 8, y: 9 },
      { x: 7, y: 9 },
      { x: 6, y: 9 },
    ],
    prevSegments: [
      { x: 9, y: 9 },
      { x: 8, y: 9 },
      { x: 7, y: 9 },
      { x: 6, y: 9 },
    ],
    dir: { x: 1, y: 0 },
    queuedDir: { x: 1, y: 0 },
    food: { x: 14, y: 9 },
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
    score: 0,
    eaten: 0,
    lastStepTime: performance.now(),
    stepMs: 135,
    alive: true,
  });

  const spawnFood = (segs: Array<{ x: number; y: number }>) => {
    for (let tries = 0; tries < 200; tries++) {
      const fx = Math.floor(Math.random() * GRID_N);
      const fy = Math.floor(Math.random() * GRID_N);
      if (!segs.some(s => s.x === fx && s.y === fy)) return { x: fx, y: fy };
    }
    return { x: 2, y: 2 };
  };

  const resetSnake = () => {
    const init = [
      { x: 9, y: 9 },
      { x: 8, y: 9 },
      { x: 7, y: 9 },
      { x: 6, y: 9 },
    ];
    snakeSim.current = {
      segments: init.map(p => ({ ...p })),
      prevSegments: init.map(p => ({ ...p })),
      dir: { x: 1, y: 0 },
      queuedDir: { x: 1, y: 0 },
      food: spawnFood(init),
      particles: [],
      score: 0,
      eaten: 0,
      lastStepTime: performance.now(),
      stepMs: 135,
      alive: true,
    };
    setSnakeScore(0);
    setSnakeLength(4);
    setSnakeGameOver(false);
    setSnakeRunning(true);
    onScoreUpdate?.(0);
  };

  const setSnakeDir = (nx: number, ny: number) => {
    const cur = snakeSim.current.dir;
    if (cur.x + nx === 0 && cur.y + ny === 0) return; // Prevent 180 reversal
    snakeSim.current.queuedDir = { x: nx, y: ny };
  };

  // 60FPS Interpolated Real Serpent Canvas Renderer
  useEffect(() => {
    if (activeTab !== 'snake') return;
    const canvas = snakeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const tick = (now: number) => {
      const s = snakeSim.current;

      if (s.alive && snakeRunning) {
        if (now - s.lastStepTime >= s.stepMs) {
          s.lastStepTime = now;
          s.prevSegments = s.segments.map(p => ({ ...p }));
          s.dir = { ...s.queuedDir };

          const head = s.segments[0];
          const nx = head.x + s.dir.x;
          const ny = head.y + s.dir.y;

          const hitWall = nx < 0 || nx >= GRID_N || ny < 0 || ny >= GRID_N;
          const hitSelf = s.segments.slice(0, -1).some(seg => seg.x === nx && seg.y === ny);

          if (hitWall || hitSelf) {
            s.alive = false;
            setSnakeGameOver(true);
            sounds.playDefeat();
            onGameOver({
              score: s.score,
              reason: hitWall
                ? `Viper struck the arena wall after growing to length ${s.segments.length}!`
                : `Viper coiled into itself at length ${s.segments.length}!`,
              stats: [
                { label: 'Serpent Length', value: s.segments.length },
                { label: 'Apples Devoured', value: s.eaten },
              ],
            });
          } else {
            const ate = nx === s.food.x && ny === s.food.y;
            const nextSegs = [{ x: nx, y: ny }, ...s.segments];
            if (!ate) {
              nextSegs.pop();
            } else {
              sounds.playScore();
              s.eaten += 1;
              s.score += 25;
              s.stepMs = Math.max(76, 135 - s.eaten * 2.4);
              setSnakeScore(s.score);
              setSnakeLength(nextSegs.length);
              onScoreUpdate?.(s.score);

              // Ruby apple burst particles
              const px = s.food.x * CELL + CELL / 2;
              const py = s.food.y * CELL + CELL / 2;
              for (let k = 0; k < 14; k++) {
                s.particles.push({
                  x: px,
                  y: py,
                  vx: (Math.random() - 0.5) * 6,
                  vy: (Math.random() - 0.5) * 6,
                  life: 1,
                  color: k % 3 === 0 ? '#86efac' : '#ff2a3d',
                });
              }
              s.food = spawnFood(nextSegs);
            }
            s.segments = nextSegs;
          }
        }
      }

      // Particles update
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life -= 0.04;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      // Smooth sub-tick interpolation factor [0..1]
      const interp = s.alive ? Math.min(1, (now - s.lastStepTime) / s.stepMs) : 1;

      // === RENDER OBSIDIAN TERRARIUM ARENA ===
      ctx.fillStyle = '#07080d';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Subtle checkerboard obsidian tiles
      for (let r = 0; r < GRID_N; r++) {
        for (let c = 0; c < GRID_N; c++) {
          if ((r + c) % 2 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.022)';
            ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
          }
        }
      }

      // Render Glossy 3D Crimson Ruby Apple
      const fx = s.food.x * CELL + CELL / 2;
      const fy = s.food.y * CELL + CELL / 2;
      const pulse = 1 + Math.sin(now * 0.008) * 0.08;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(pulse, pulse);
      ctx.shadowColor = '#ff2a3d';
      ctx.shadowBlur = 16;
      const ag = ctx.createRadialGradient(-3, -3, 1.5, 0, 1, 9);
      ag.addColorStop(0, '#fecdd3');
      ag.addColorStop(0.35, '#ff2a3d');
      ag.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(0, 1.5, 8.2, 0, Math.PI * 2);
      ctx.fill();
      // Stem & Leaf
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(1.5, -10);
      ctx.stroke();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(5, -8, 4, 2, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Compute smoothly interpolated spine coordinates
      const pts = s.segments.map((seg, idx) => {
        const prev = s.prevSegments[Math.min(idx, s.prevSegments.length - 1)] || seg;
        const ix = (prev.x + (seg.x - prev.x) * interp) * CELL + CELL / 2;
        const iy = (prev.y + (seg.y - prev.y) * interp) * CELL + CELL / 2;
        return { x: ix, y: iy };
      });

      // Draw Realistic Articulated Tapered Serpent (Tail -> Head)
      for (let i = pts.length - 1; i >= 1; i--) {
        const p = pts[i];
        const nextP = pts[i - 1];
        const t = i / Math.max(1, pts.length - 1); // 0 near head, 1 at tail tip
        const rad = Math.max(3.5, 9.8 * Math.pow(1 - t * 0.68, 0.9));

        // Connecting body capsule
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = rad * 2 + 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(nextP.x, nextP.y);
        ctx.stroke();

        // Main emerald-viper gradient body
        const sg = ctx.createRadialGradient(p.x - 2, p.y - 2, 1, p.x, p.y, rad);
        sg.addColorStop(0, '#4ade80');
        sg.addColorStop(0.55, '#15803d');
        sg.addColorStop(1, '#064e3b');
        ctx.strokeStyle = sg;
        ctx.lineWidth = rad * 1.92;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(nextP.x, nextP.y);
        ctx.stroke();

        // Naturalistic crimson/amber diamond scale patch on alternate segments
        if (i % 2 === 1 && i < pts.length - 1) {
          const ang = Math.atan2(nextP.y - p.y, nextP.x - p.x);
          ctx.save();
          ctx.translate((p.x + nextP.x) * 0.5, (p.y + nextP.y) * 0.5);
          ctx.rotate(ang);
          ctx.fillStyle = i % 4 === 1 ? 'rgba(255, 42, 61, 0.72)' : 'rgba(250, 204, 21, 0.55)';
          ctx.beginPath();
          ctx.moveTo(-4.5, 0);
          ctx.lineTo(0, -rad * 0.52);
          ctx.lineTo(4.5, 0);
          ctx.lineTo(0, rad * 0.52);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw Anatomically Sculpted Viper Head with Flickering Forked Tongue!
      if (pts.length > 0) {
        const head = pts[0];
        const neck = pts[1] || { x: head.x - s.dir.x, y: head.y - s.dir.y };
        const angle = Math.atan2(head.y - neck.y, head.x - neck.x);
        const distToFood = Math.hypot(head.x - fx, head.y - fy);
        const tongueCycle = Math.sin(now * 0.012) > 0.35 || distToFood < 68;

        ctx.save();
        ctx.translate(head.x, head.y);
        ctx.rotate(angle);

        // Flickering Forked Crimson Tongue
        if (tongueCycle && s.alive) {
          const ext = 10 + Math.sin(now * 0.04) * 3;
          ctx.strokeStyle = '#ff2a3d';
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(9, 0);
          ctx.lineTo(9 + ext, 0);
          ctx.lineTo(13 + ext, -4);
          ctx.moveTo(9 + ext, 0);
          ctx.lineTo(13 + ext, 4);
          ctx.stroke();
        }

        // Viper Head Diamond Shield
        ctx.shadowColor = 'rgba(0,0,0,0.75)';
        ctx.shadowBlur = 6;
        const hg = ctx.createRadialGradient(-2, -2, 2, 0, 0, 14);
        hg.addColorStop(0, '#86efac');
        hg.addColorStop(0.5, '#16a34a');
        hg.addColorStop(1, '#052e16');
        ctx.fillStyle = hg;
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-9, -8);
        ctx.quadraticCurveTo(2, -12, 13, 0);
        ctx.quadraticCurveTo(2, 12, -9, 8);
        ctx.quadraticCurveTo(-12, 0, -9, -8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing Amber Slit-Pupil Eyes
        ctx.shadowBlur = 0;
        [-4.8, 4.8].forEach(ey => {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.ellipse(2.5, ey, 2.8, 1.9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#000';
          ctx.fillRect(2, ey - 1.7, 1.2, 3.4);
        });

        ctx.restore();
      }

      // Splash particles
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [activeTab, onGameOver, onScoreUpdate, snakeRunning]);

  // ==========================================
  // --- HIGH-END GLASS TETRIS ENGINE ---
  // ==========================================
  interface ActivePiece {
    type: TetrominoType;
    shape: number[][];
    r: number;
    c: number;
  }

  const createEmptyGrid = (): string[][] =>
    Array.from({ length: TETRIS_ROWS }, () => Array(TETRIS_COLS).fill(''));

  const [tetrisGrid, setTetrisGrid] = useState<string[][]>(createEmptyGrid);
  const [currentPiece, setCurrentPiece] = useState<ActivePiece>({
    type: 'T',
    shape: TETROMINOES.T.shape,
    r: 0,
    c: 3,
  });
  const [nextPiece, setNextPiece] = useState<TetrominoType>(randomTetromino);
  const [tetrisScore, setTetrisScore] = useState(0);
  const [tetrisLines, setTetrisLines] = useState(0);
  const [tetrisLevel, setTetrisLevel] = useState(1);
  const [tetrisGameOver, setTetrisGameOver] = useState(false);

  // Mutable ref mirrors active Tetris state so gravity interval never resets on lateral movement
  // and hardDropTetris locks synchronously with zero stale-closure race conditions.
  const tetrisRef = useRef({
    grid: createEmptyGrid(),
    piece: { type: 'T' as TetrominoType, shape: TETROMINOES.T.shape, r: 0, c: 3 },
    next: randomTetromino(),
    score: 0,
    lines: 0,
    level: 1,
    gameOver: false,
  });

  // Sync initial nextPiece preview with ref on mount
  useEffect(() => {
    setNextPiece(tetrisRef.current.next);
  }, []);

  const checkTetrisCollision = useCallback((shape: number[][], r: number, c: number, grid: string[][]): boolean => {
    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < shape[row].length; col++) {
        if (shape[row][col]) {
          const nr = r + row;
          const nc = c + col;
          if (nr < 0 || nr >= TETRIS_ROWS || nc < 0 || nc >= TETRIS_COLS) return true;
          if (grid[nr][nc] !== '') return true;
        }
      }
    }
    return false;
  }, []);

  const resetTetris = useCallback(() => {
    sounds.playClick();
    const empty = createEmptyGrid();
    const firstType = randomTetromino();
    const firstShape = TETROMINOES[firstType].shape;
    const firstPiece: ActivePiece = {
      type: firstType,
      shape: firstShape,
      r: 0,
      c: Math.floor((TETRIS_COLS - firstShape[0].length) / 2),
    };
    const nextType = randomTetromino();
    tetrisRef.current = {
      grid: empty,
      piece: firstPiece,
      next: nextType,
      score: 0,
      lines: 0,
      level: 1,
      gameOver: false,
    };
    setTetrisGrid(empty);
    setCurrentPiece(firstPiece);
    setNextPiece(nextType);
    setTetrisScore(0);
    setTetrisLines(0);
    setTetrisLevel(1);
    setTetrisGameOver(false);
    onScoreUpdate?.(0);
  }, [onScoreUpdate]);

  const lockTetrisPiece = useCallback(
    (pieceToLock?: ActivePiece, dropBonus = 0) => {
      const t = tetrisRef.current;
      if (t.gameOver) return;
      sounds.playMove();

      const piece = pieceToLock ?? t.piece;
      const newGrid = t.grid.map(row => [...row]);
      for (let row = 0; row < piece.shape.length; row++) {
        for (let col = 0; col < piece.shape[row].length; col++) {
          if (piece.shape[row][col]) {
            const nr = piece.r + row;
            const nc = piece.c + col;
            if (nr >= 0 && nr < TETRIS_ROWS && nc >= 0 && nc < TETRIS_COLS) {
              newGrid[nr][nc] = TETROMINOES[piece.type].hex;
            }
          }
        }
      }

      let cleared = 0;
      const filtered = newGrid.filter(row => {
        const full = row.every(cell => cell !== '');
        if (full) cleared++;
        return !full;
      });
      while (filtered.length < TETRIS_ROWS) filtered.unshift(Array(TETRIS_COLS).fill(''));

      let nextScore = t.score + dropBonus;
      let nextLines = t.lines;
      let nextLevel = t.level;

      if (cleared > 0) {
        sounds.playScore();
        const pts = (cleared === 4 ? 800 : cleared === 3 ? 500 : cleared === 2 ? 300 : 100) * t.level;
        nextScore += pts;
        nextLines += cleared;
        nextLevel = Math.floor(nextLines / 10) + 1;
      }

      t.grid = filtered;
      t.score = nextScore;
      t.lines = nextLines;
      t.level = nextLevel;
      setTetrisGrid(filtered);
      setTetrisScore(nextScore);
      setTetrisLines(nextLines);
      setTetrisLevel(nextLevel);
      if (cleared > 0 || dropBonus > 0) onScoreUpdate?.(nextScore);

      const spawnType = t.next;
      const spawnShape = TETROMINOES[spawnType].shape;
      const spawnC = Math.floor((TETRIS_COLS - spawnShape[0].length) / 2);

      if (checkTetrisCollision(spawnShape, 0, spawnC, filtered)) {
        t.gameOver = true;
        setTetrisGameOver(true);
        sounds.playDefeat();
        onGameOver({
          score: nextScore,
          reason: `Stack reached the top on Level ${nextLevel} after clearing ${nextLines} lines.`,
          stats: [
            { label: 'Lines Cleared', value: nextLines },
            { label: 'Level', value: nextLevel },
          ],
        });
      } else {
        const spawned: ActivePiece = { type: spawnType, shape: spawnShape, r: 0, c: spawnC };
        const upcoming = randomTetromino();
        t.piece = spawned;
        t.next = upcoming;
        setCurrentPiece(spawned);
        setNextPiece(upcoming);
      }
    },
    [checkTetrisCollision, onGameOver, onScoreUpdate]
  );

  const moveTetris = useCallback(
    (dr: number, dc: number) => {
      const t = tetrisRef.current;
      if (t.gameOver) return;
      if (!checkTetrisCollision(t.piece.shape, t.piece.r + dr, t.piece.c + dc, t.grid)) {
        const moved = { ...t.piece, r: t.piece.r + dr, c: t.piece.c + dc };
        t.piece = moved;
        setCurrentPiece(moved);
        if (dc !== 0) sounds.playClick();
      } else if (dr === 1) {
        lockTetrisPiece(t.piece);
      }
    },
    [checkTetrisCollision, lockTetrisPiece]
  );

  const rotateTetris = useCallback(() => {
    const t = tetrisRef.current;
    if (t.gameOver) return;
    const rotated = t.piece.shape[0].map((_, idx) => t.piece.shape.map(row => row[idx]).reverse());
    const kicks = [0, -1, 1, -2, 2];
    for (const dx of kicks) {
      if (!checkTetrisCollision(rotated, t.piece.r, t.piece.c + dx, t.grid)) {
        sounds.playClick();
        const nextP = { ...t.piece, shape: rotated, c: t.piece.c + dx };
        t.piece = nextP;
        setCurrentPiece(nextP);
        return;
      }
    }
  }, [checkTetrisCollision]);

  const hardDropTetris = useCallback(() => {
    const t = tetrisRef.current;
    if (t.gameOver) return;
    let gr = t.piece.r;
    while (!checkTetrisCollision(t.piece.shape, gr + 1, t.piece.c, t.grid)) gr++;
    const droppedDist = gr - t.piece.r;
    const landed: ActivePiece = { ...t.piece, r: gr };
    lockTetrisPiece(landed, droppedDist * 2);
  }, [checkTetrisCollision, lockTetrisPiece]);

  // Tetris gravity — depends ONLY on tab/gameOver/level so moving laterally cannot stall gravity!
  useEffect(() => {
    if (activeTab !== 'tetris' || tetrisGameOver) return;
    const speed = Math.max(120, 620 - (tetrisLevel - 1) * 55);
    const id = setInterval(() => moveTetris(1, 0), speed);
    return () => clearInterval(id);
  }, [activeTab, moveTetris, tetrisGameOver, tetrisLevel]);

  // Shared keyboard controls
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeTab === 'snake') {
        if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') { e.preventDefault(); setSnakeDir(0, -1); }
        else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') { e.preventDefault(); setSnakeDir(0, 1); }
        else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') { e.preventDefault(); setSnakeDir(-1, 0); }
        else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') { e.preventDefault(); setSnakeDir(1, 0); }
      } else {
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') { e.preventDefault(); moveTetris(0, -1); }
        else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') { e.preventDefault(); moveTetris(0, 1); }
        else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') { e.preventDefault(); moveTetris(1, 0); }
        else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') { e.preventDefault(); rotateTetris(); }
        else if (e.key === ' ') { e.preventDefault(); hardDropTetris(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, hardDropTetris, moveTetris, rotateTetris]);

  let ghostRow = currentPiece.r;
  while (!checkTetrisCollision(currentPiece.shape, ghostRow + 1, currentPiece.c, tetrisGrid)) ghostRow++;
  const nextShape = TETROMINOES[nextPiece].shape;
  const nextHex = TETROMINOES[nextPiece].hex;

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto select-none gap-3">
      {/* Mode Switcher */}
      <div className="w-full glass-panel rounded-2xl p-1.5 flex items-center gap-1.5">
        <button
          onClick={() => { sounds.playClick(); setActiveTab('snake'); }}
          className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'snake'
              ? 'bg-[#ff2a3d] text-white shadow-md shadow-red-600/35'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Viper Snake
        </button>
        <button
          onClick={() => { sounds.playClick(); setActiveTab('tetris'); }}
          className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeTab === 'tetris'
              ? 'bg-[#ff2a3d] text-white shadow-md shadow-red-600/35'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Prism Tetris</span>
        </button>
      </div>

      {activeTab === 'snake' ? (
        <>
          <div className="w-full glass-panel rounded-2xl px-4 py-2.5 flex items-center justify-between">
            <div className="text-xs font-bold text-slate-300">
              Score <span className="font-mono text-white text-base ml-1">{snakeScore}</span>
            </div>
            <div className="text-xs font-bold text-emerald-400 font-mono">Length: {snakeLength}</div>
            {snakeGameOver && (
              <button
                onClick={resetSnake}
                className="px-3 py-1 rounded-lg bg-[#ff2a3d] text-white text-xs font-bold cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>

          <div className="w-full aspect-square max-w-[396px] rounded-2xl overflow-hidden arena-frame touch-none">
            <canvas ref={snakeCanvasRef} width={CANVAS_SIZE} height={CANVAS_SIZE} className="w-full h-full block" />
          </div>

          {/* Mobile D-Pad */}
          <div className="grid grid-cols-3 gap-2 w-48">
            <div />
            <button onPointerDown={() => setSnakeDir(0, -1)} className="h-11 rounded-xl glass-pill active:bg-[#ff2a3d] text-white flex items-center justify-center cursor-pointer">
              <ArrowUp className="w-5 h-5" />
            </button>
            <div />
            <button onPointerDown={() => setSnakeDir(-1, 0)} className="h-11 rounded-xl glass-pill active:bg-[#ff2a3d] text-white flex items-center justify-center cursor-pointer">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button onPointerDown={() => setSnakeDir(0, 1)} className="h-11 rounded-xl glass-pill active:bg-[#ff2a3d] text-white flex items-center justify-center cursor-pointer">
              <ArrowDown className="w-5 h-5" />
            </button>
            <button onPointerDown={() => setSnakeDir(1, 0)} className="h-11 rounded-xl glass-pill active:bg-[#ff2a3d] text-white flex items-center justify-center cursor-pointer">
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="w-full glass-panel rounded-2xl px-3 py-2 flex items-center justify-between text-xs font-bold gap-2">
            <span className="text-slate-300">Score <strong className="font-mono text-white text-sm ml-1">{tetrisScore}</strong></span>
            <span className="text-slate-300">Lines <strong className="font-mono text-amber-400 ml-1">{tetrisLines}</strong></span>
            <span className="text-red-400 font-mono">LVL {tetrisLevel}</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-slate-400 uppercase">Next</span>
              <div
                className="grid gap-[1.5px] bg-black/40 p-1 rounded-lg border border-white/10"
                style={{ gridTemplateColumns: `repeat(${nextShape[0].length}, 8px)` }}
              >
                {nextShape.flatMap((row, rr) =>
                  row.map((val, cc) => (
                    <div
                      key={`n-${rr}-${cc}`}
                      className="w-2 h-2 rounded-[2px]"
                      style={{ backgroundColor: val ? nextHex : 'transparent' }}
                    />
                  ))
                )}
              </div>
            </div>
            {tetrisGameOver && (
              <button
                onClick={resetTetris}
                className="px-2.5 py-1 rounded-lg bg-[#ff2a3d] text-white text-[11px] font-bold cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>

          {/* Glass Tetris Matrix */}
          <div className="p-2.5 rounded-3xl arena-frame">
            <div
              className="grid gap-[2px] bg-[#07070c] p-1.5 rounded-2xl border border-white/10"
              style={{ gridTemplateColumns: `repeat(${TETRIS_COLS}, minmax(0, 1fr))` }}
            >
              {tetrisGrid.map((row, r) =>
                row.map((cellHex, c) => {
                  let activeHex = cellHex;
                  let isGhost = false;
                  const pr = r - currentPiece.r;
                  const pc = c - currentPiece.c;
                  if (
                    pr >= 0 &&
                    pr < currentPiece.shape.length &&
                    pc >= 0 &&
                    pc < currentPiece.shape[0].length &&
                    currentPiece.shape[pr][pc]
                  ) {
                    activeHex = TETROMINOES[currentPiece.type].hex;
                  } else if (
                    !activeHex &&
                    r - ghostRow >= 0 &&
                    r - ghostRow < currentPiece.shape.length &&
                    pc >= 0 &&
                    pc < currentPiece.shape[0].length &&
                    currentPiece.shape[r - ghostRow][pc]
                  ) {
                    isGhost = true;
                  }

                  return (
                    <div
                      key={`${r}-${c}`}
                      style={
                        activeHex
                          ? {
                              backgroundColor: activeHex,
                              boxShadow: `inset 0 2px 2px rgba(255,255,255,0.38), inset 0 -2px 3px rgba(0,0,0,0.45)`,
                            }
                          : undefined
                      }
                      className={`w-5 h-5 sm:w-6 sm:h-6 rounded-[4px] transition-colors ${
                        activeHex
                          ? ''
                          : isGhost
                          ? 'border border-white/30 bg-white/[0.06]'
                          : 'bg-white/[0.025]'
                      }`}
                    />
                  );
                })
              )}
            </div>
          </div>

          <div className="w-full grid grid-cols-5 gap-1.5">
            <button onPointerDown={() => moveTetris(0, -1)} className="py-3 rounded-xl glass-pill active:bg-[#ff2a3d] text-white flex items-center justify-center cursor-pointer">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button onPointerDown={() => moveTetris(1, 0)} className="py-3 rounded-xl glass-pill active:bg-[#ff2a3d] text-white flex items-center justify-center cursor-pointer">
              <ArrowDown className="w-5 h-5" />
            </button>
            <button onPointerDown={rotateTetris} className="py-3 rounded-xl glass-pill active:bg-[#ff2a3d] text-white flex items-center justify-center cursor-pointer">
              <RotateCw className="w-5 h-5" />
            </button>
            <button onPointerDown={() => moveTetris(0, 1)} className="py-3 rounded-xl glass-pill active:bg-[#ff2a3d] text-white flex items-center justify-center cursor-pointer">
              <ArrowRight className="w-5 h-5" />
            </button>
            <button onPointerDown={hardDropTetris} className="py-3 rounded-xl bg-[#ff2a3d] active:scale-95 text-white font-bold text-xs uppercase cursor-pointer">
              Drop
            </button>
          </div>
        </>
      )}
    </div>
  );
};
