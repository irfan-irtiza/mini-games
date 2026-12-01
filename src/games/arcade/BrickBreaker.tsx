import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  points: number;
  hp: number;
}

interface PowerUp {
  x: number;
  y: number;
  type: 'wide' | 'multi' | 'life';
  active: boolean;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

const BRICK_ROWS = 5;
const BRICK_COLS = 8;
const ROW_COLORS = ['#ef4444', '#f97316', '#eab308', '#10b981', '#3b82f6'];

export const BrickBreaker: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [gameState, setGameState] = useState<'ready' | 'playing' | 'gameOver' | 'won'>('ready');

  const stateRef = useRef({
    paddleX: 205,
    paddleW: 90,
    paddleH: 14,
    balls: [{ x: 250, y: 380, vx: 3.5, vy: -4.2, radius: 7 }] as Ball[],
    bricks: [] as Brick[],
    powerUps: [] as PowerUp[],
    score: 0,
    lives: 3,
    level: 1,
    gameState: 'ready' as 'ready' | 'playing' | 'gameOver' | 'won',
    leftPressed: false,
    rightPressed: false,
  });

  // Initialize bricks for current level
  const initBricks = useCallback((lvl: number) => {
    const bricks: Brick[] = [];
    const brickW = 54;
    const brickH = 18;
    const padding = 6;
    const offsetTop = 40;
    const offsetLeft = 14;

    for (let r = 0; r < BRICK_ROWS; r++) {
      for (let c = 0; c < BRICK_COLS; c++) {
        const hp = lvl > 1 && r === 0 ? 2 : 1;
        bricks.push({
          x: offsetLeft + c * (brickW + padding),
          y: offsetTop + r * (brickH + padding),
          w: brickW,
          h: brickH,
          color: ROW_COLORS[r % ROW_COLORS.length],
          points: (BRICK_ROWS - r) * 10,
          hp,
        });
      }
    }
    return bricks;
  }, []);

  const resetBallAndPaddle = () => {
    const s = stateRef.current;
    s.paddleW = 90;
    s.paddleX = 250 - s.paddleW / 2;
    s.balls = [{ x: 250, y: 390, vx: 3.5 * (Math.random() > 0.5 ? 1 : -1), vy: -4.5, radius: 7 }];
    s.powerUps = [];
  };

  const startGame = () => {
    sounds.playScore();
    const s = stateRef.current;
    s.score = 0;
    s.lives = 3;
    s.level = 1;
    s.bricks = initBricks(1);
    resetBallAndPaddle();
    s.gameState = 'playing';
    setScore(0);
    setLives(3);
    setLevel(1);
    setGameState('playing');
    onScoreUpdate?.(0);
  };

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'KeyA'].includes(e.code)) {
        if (e.code === 'ArrowLeft') e.preventDefault();
        stateRef.current.leftPressed = true;
      }
      if (['ArrowRight', 'KeyD'].includes(e.code)) {
        if (e.code === 'ArrowRight') e.preventDefault();
        stateRef.current.rightPressed = true;
      }
      if (e.code === 'Space' && stateRef.current.gameState !== 'playing') {
        e.preventDefault();
        startGame();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'KeyA'].includes(e.code)) stateRef.current.leftPressed = false;
      if (['ArrowRight', 'KeyD'].includes(e.code)) stateRef.current.rightPressed = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Mouse / Touch paddle tracking
  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const scaleX = canvas.width / rect.width;
    const targetX = mouseX * scaleX - stateRef.current.paddleW / 2;
    stateRef.current.paddleX = Math.max(0, Math.min(canvas.width - stateRef.current.paddleW, targetX));
  };

  // Main Canvas Animation Loop (dt-normalized)
  useEffect(() => {
    stateRef.current.bricks = initBricks(1);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();

    const gameLoop = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const scale = dt * 60;

      const s = stateRef.current;
      const width = canvas.width;
      const height = canvas.height;

      // Clear Canvas
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, width, height);

      // Subtle grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      // Move paddle with keys
      if (s.leftPressed) s.paddleX = Math.max(0, s.paddleX - 6.5 * scale);
      if (s.rightPressed) s.paddleX = Math.min(width - s.paddleW, s.paddleX + 6.5 * scale);

      // Draw Paddle
      const paddleGrad = ctx.createLinearGradient(s.paddleX, 0, s.paddleX + s.paddleW, 0);
      paddleGrad.addColorStop(0, '#6366f1');
      paddleGrad.addColorStop(1, '#a855f7');
      ctx.fillStyle = paddleGrad;
      ctx.beginPath();
      ctx.roundRect(s.paddleX, height - 28, s.paddleW, s.paddleH, 6);
      ctx.fill();

      // Draw Bricks
      for (const b of s.bricks) {
        if (b.hp <= 0) continue;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.stroke();

        if (b.hp > 1) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.fillRect(b.x + b.w / 2 - 5, b.y + b.h / 2 - 2, 10, 4);
        }
      }

      // Update, Draw & Prune PowerUps
      for (let i = s.powerUps.length - 1; i >= 0; i--) {
        const p = s.powerUps[i];
        if (!p.active || p.y > height + 20) {
          s.powerUps.splice(i, 1);
          continue;
        }
        p.y += 2.2 * scale;
        ctx.fillStyle = p.type === 'wide' ? '#38bdf8' : p.type === 'multi' ? '#f43f5e' : '#4ade80';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
        ctx.fill();

        if (
          p.y + 8 >= height - 28 &&
          p.y - 8 <= height - 14 &&
          p.x >= s.paddleX &&
          p.x <= s.paddleX + s.paddleW
        ) {
          p.active = false;
          sounds.playScore();
          if (p.type === 'wide') {
            s.paddleW = Math.min(150, s.paddleW + 28);
            s.paddleX = Math.min(width - s.paddleW, s.paddleX);
          } else if (p.type === 'life') {
            s.lives = Math.min(5, s.lives + 1);
            setLives(s.lives);
          } else if (p.type === 'multi' && s.balls.length < 4) {
            s.balls.push({
              x: s.paddleX + s.paddleW / 2,
              y: height - 40,
              vx: (Math.random() > 0.5 ? 1 : -1) * (2.5 + Math.random() * 2),
              vy: -4.2,
              radius: 7,
            });
          }
          s.powerUps.splice(i, 1);
        }
      }

      // Update Balls
      if (s.gameState === 'playing') {
        for (let i = s.balls.length - 1; i >= 0; i--) {
          const ball = s.balls[i];
          ball.x += ball.vx * scale;
          ball.y += ball.vy * scale;

          // Wall collision
          if (ball.x - ball.radius <= 0) {
            ball.x = ball.radius;
            ball.vx = Math.abs(ball.vx);
            sounds.playPaddleBounce();
          } else if (ball.x + ball.radius >= width) {
            ball.x = width - ball.radius;
            ball.vx = -Math.abs(ball.vx);
            sounds.playPaddleBounce();
          }
          if (ball.y - ball.radius <= 0) {
            ball.y = ball.radius;
            ball.vy = Math.abs(ball.vy);
            sounds.playPaddleBounce();
          }

          // Paddle collision
          if (
            ball.y + ball.radius >= height - 28 &&
            ball.y - ball.radius <= height - 14 &&
            ball.x + ball.radius >= s.paddleX - 2 &&
            ball.x - ball.radius <= s.paddleX + s.paddleW + 2 &&
            ball.vy > 0
          ) {
            sounds.playPaddleBounce();
            const hitPos = Math.max(-1, Math.min(1, (ball.x - (s.paddleX + s.paddleW / 2)) / (s.paddleW / 2)));
            const speed = Math.min(7.5, Math.max(5.2, Math.hypot(ball.vx, ball.vy)));
            ball.vx = hitPos * speed * 0.82;
            ball.vy = -Math.max(2.2, Math.sqrt(Math.max(4, speed * speed - ball.vx * ball.vx)));
            ball.y = height - 28 - ball.radius - 0.5;
          }

          // Brick collision: at most 1 brick per ball per frame using minimum penetration axis
          for (const brick of s.bricks) {
            if (brick.hp <= 0) continue;
            if (
              ball.x + ball.radius >= brick.x &&
              ball.x - ball.radius <= brick.x + brick.w &&
              ball.y + ball.radius >= brick.y &&
              ball.y - ball.radius <= brick.y + brick.h
            ) {
              sounds.playCapture();
              brick.hp--;

              const overlapLeft = ball.x + ball.radius - brick.x;
              const overlapRight = brick.x + brick.w - (ball.x - ball.radius);
              const overlapTop = ball.y + ball.radius - brick.y;
              const overlapBottom = brick.y + brick.h - (ball.y - ball.radius);
              const minX = Math.min(overlapLeft, overlapRight);
              const minY = Math.min(overlapTop, overlapBottom);

              if (minX < minY) {
                ball.vx = overlapLeft < overlapRight ? -Math.abs(ball.vx) : Math.abs(ball.vx);
                ball.x += overlapLeft < overlapRight ? -minX : minX;
              } else {
                ball.vy = overlapTop < overlapBottom ? -Math.abs(ball.vy) : Math.abs(ball.vy);
                ball.y += overlapTop < overlapBottom ? -minY : minY;
              }

              if (brick.hp <= 0) {
                s.score += brick.points;
                setScore(s.score);
                onScoreUpdate?.(s.score);

                if (Math.random() < 0.2) {
                  const types: ('wide' | 'multi' | 'life')[] = ['wide', 'multi', 'life'];
                  s.powerUps.push({
                    x: brick.x + brick.w / 2,
                    y: brick.y + brick.h / 2,
                    type: types[Math.floor(Math.random() * types.length)],
                    active: true,
                  });
                }
              }
              break; // Single brick impact per frame prevents seam double-reversal
            }
          }

          // Ball falls below floor
          if (ball.y - ball.radius > height) {
            s.balls.splice(i, 1);
          }
        }

        // If all balls lost
        if (s.balls.length === 0) {
          s.lives--;
          setLives(s.lives);
          sounds.playDefeat();

          if (s.lives <= 0) {
            s.gameState = 'gameOver';
            setGameState('gameOver');
            onGameOver({ score: s.score });
          } else {
            resetBallAndPaddle();
          }
        }

        // Check level win
        const remainingBricks = s.bricks.filter(b => b.hp > 0).length;
        if (remainingBricks === 0) {
          sounds.playVictory();
          s.level++;
          setLevel(s.level);
          s.bricks = initBricks(s.level);
          resetBallAndPaddle();
        }
      }

      // Draw Balls
      for (const ball of s.balls) {
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#60a5fa';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [initBricks, onGameOver, onScoreUpdate]);

  return (
    <div className="flex flex-col items-center justify-center p-2 max-w-lg mx-auto w-full select-none">
      {/* Header Info */}
      <div className="flex items-center justify-between w-full mb-3 px-2">
        <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Score</span>
          <span className="text-base font-black text-amber-400">{score}</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Level</span>
          <span className="text-base font-black text-indigo-400">{level}</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Lives</span>
          <span className="text-base font-black text-rose-400 tracking-widest">{'● '.repeat(Math.max(0, lives)).trim()}</span>
        </div>
      </div>

      {/* Main Canvas Container */}
      <div className="relative rounded-3xl overflow-hidden border-4 border-slate-800 shadow-2xl bg-slate-950 w-full max-w-[500px]">
        <canvas
          ref={canvasRef}
          width={500}
          height={480}
          onPointerDown={handlePointerMove}
          onPointerMove={handlePointerMove}
          className="w-full h-auto touch-none cursor-ew-resize block"
        />

        {/* Start / Game Over Overlay */}
        {gameState !== 'playing' && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-10">
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#ff2a3d] mb-2">
              {gameState === 'gameOver' ? 'Run Ended' : 'Ready'}
            </span>
            <h3 className="text-2xl font-black text-white mb-2">
              {gameState === 'gameOver' ? 'Game Over' : 'Brick Breaker Arcade'}
            </h3>
            <p className="text-xs text-slate-400 mb-5 max-w-xs leading-relaxed">
              Drag on the arena, tap the arrows, or use Arrow keys to steer the paddle and shatter every brick.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-600/30 active:scale-95 cursor-pointer"
            >
              {gameState === 'gameOver' ? 'Play Again' : 'Launch Ball'}
            </button>
          </div>
        )}
      </div>

      {/* Touch Buttons for Mobile */}
      <div className="flex gap-4 mt-3 w-full max-w-[320px] touch-none">
        <button
          onPointerDown={() => { stateRef.current.leftPressed = true; }}
          onPointerUp={() => { stateRef.current.leftPressed = false; }}
          onPointerLeave={() => { stateRef.current.leftPressed = false; }}
          onPointerCancel={() => { stateRef.current.leftPressed = false; }}
          className="flex-1 py-3 rounded-2xl bg-slate-800 active:bg-indigo-600 text-white font-bold text-lg shadow-md active:scale-95 touch-none cursor-pointer"
        >
          ◀
        </button>
        <button
          onPointerDown={() => { stateRef.current.rightPressed = true; }}
          onPointerUp={() => { stateRef.current.rightPressed = false; }}
          onPointerLeave={() => { stateRef.current.rightPressed = false; }}
          onPointerCancel={() => { stateRef.current.rightPressed = false; }}
          className="flex-1 py-3 rounded-2xl bg-slate-800 active:bg-indigo-600 text-white font-bold text-lg shadow-md active:scale-95 touch-none cursor-pointer"
        >
          ▶
        </button>
      </div>
    </div>
  );
};
