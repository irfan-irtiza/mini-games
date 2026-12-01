import React, { useRef, useEffect, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

interface Pipe {
  x: number;
  topH: number;
  bottomY: number;
  passed: boolean;
}

export const FlappyBird: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(() => {
    return parseInt(localStorage.getItem('omniplay_flappy_best') || '0', 10);
  });
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameOver'>('idle');

  const bestRef = useRef<number>(bestScore);
  bestRef.current = bestScore;

  const stateRef = useRef({
    birdY: 200,
    birdV: 0,
    birdAngle: 0,
    pipes: [] as Pipe[],
    score: 0,
    gameState: 'idle' as 'idle' | 'playing' | 'gameOver',
    cloudX: 0,
    spawnTimer: 0,
  });

  const jump = () => {
    const s = stateRef.current;
    if (s.gameState === 'idle' || s.gameState === 'gameOver') {
      s.gameState = 'playing';
      s.score = 0;
      s.birdY = 200;
      s.birdV = -6.2;
      s.pipes = [];
      s.spawnTimer = 1.1;
      setScore(0);
      setGameState('playing');
      onScoreUpdate?.(0);
      sounds.playFlap();
      return;
    }

    if (s.gameState === 'playing') {
      s.birdV = -6.2;
      sounds.playFlap();
    }
  };

  // Keyboard jump
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();
    const width = canvas.width;
    const height = canvas.height;
    const gravity = 0.31;
    const pipeSpeed = 2.4;
    const gap = 114;

    const triggerDeath = () => {
      const s = stateRef.current;
      if (s.gameState !== 'playing') return;
      sounds.playDefeat();
      s.gameState = 'gameOver';
      setGameState('gameOver');
      onGameOver({ score: s.score });
    };

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;
      const scale = dt * 60;
      const s = stateRef.current;
      s.cloudX = (s.cloudX + 12 * dt) % (width + 100);

      // Sky background gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#0284c7');
      skyGrad.addColorStop(0.7, '#38bdf8');
      skyGrad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.beginPath();
      ctx.arc(80 + s.cloudX, 70, 26, 0, Math.PI * 2);
      ctx.arc(105 + s.cloudX, 65, 32, 0, Math.PI * 2);
      ctx.arc(130 + s.cloudX, 70, 24, 0, Math.PI * 2);
      ctx.fill();

      // Ground
      const groundH = 45;
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, height - groundH, width, groundH);
      ctx.fillStyle = '#166534';
      ctx.fillRect(0, height - groundH, width, 5);

      if (s.gameState === 'playing') {
        s.birdV += gravity * scale;
        s.birdY += s.birdV * scale;
        s.birdAngle = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, s.birdV * 0.08));

        // Spawn pipes every 1.65s cleanly across all refresh rates
        s.spawnTimer += dt;
        if (s.spawnTimer >= 1.65) {
          s.spawnTimer = 0;
          const topH = Math.floor(Math.random() * (height - groundH - gap - 80)) + 40;
          s.pipes.push({
            x: width,
            topH,
            bottomY: topH + gap,
            passed: false,
          });
        }

        const pipeW = 52;
        for (let i = s.pipes.length - 1; i >= 0; i--) {
          const p = s.pipes[i];
          p.x -= pipeSpeed * scale;

          if (!p.passed && p.x + pipeW < 60) {
            p.passed = true;
            s.score++;
            setScore(s.score);
            sounds.playScore();
            onScoreUpdate?.(s.score);

            if (s.score > bestRef.current) {
              bestRef.current = s.score;
              setBestScore(s.score);
              localStorage.setItem('omniplay_flappy_best', String(s.score));
            }
          }

          const birdX = 60;
          const birdR = 11.5;
          if (birdX + birdR > p.x && birdX - birdR < p.x + pipeW) {
            if (s.birdY - birdR < p.topH || s.birdY + birdR > p.bottomY) {
              triggerDeath();
              break;
            }
          }

          if (p.x + pipeW < 0) {
            s.pipes.splice(i, 1);
          }
        }

        if (s.gameState === 'playing' && (s.birdY + 12 >= height - groundH || s.birdY - 12 <= 0)) {
          triggerDeath();
        }
      }

      // Draw Pipes
      const pipeW = 52;
      s.pipes.forEach(p => {
        // Top pipe
        const topGrad = ctx.createLinearGradient(p.x, 0, p.x + pipeW, 0);
        topGrad.addColorStop(0, '#22c55e');
        topGrad.addColorStop(1, '#15803d');
        ctx.fillStyle = topGrad;
        ctx.fillRect(p.x, 0, pipeW, p.topH);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(p.x - 3, p.topH - 18, pipeW + 6, 18);

        // Bottom pipe
        const botGrad = ctx.createLinearGradient(p.x, 0, p.x + pipeW, 0);
        botGrad.addColorStop(0, '#22c55e');
        botGrad.addColorStop(1, '#15803d');
        ctx.fillStyle = botGrad;
        ctx.fillRect(p.x, p.bottomY, pipeW, height - groundH - p.bottomY);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(p.x - 3, p.bottomY, pipeW + 6, 18);
      });

      // Draw Bird
      ctx.save();
      ctx.translate(60, s.birdY);
      ctx.rotate(s.birdAngle);

      // Yellow bird body
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wing
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.ellipse(-4, 2, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(7.5, -4, 2, 0, Math.PI * 2);
      ctx.fill();

      // Beak
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(18, 2);
      ctx.lineTo(11, 5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [onGameOver, onScoreUpdate]);

  return (
    <div className="flex flex-col items-center justify-center p-2 max-w-md mx-auto w-full select-none">
      {/* Header Info */}
      <div className="flex items-center justify-between w-full mb-3 px-2">
        <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Score</span>
          <span className="text-base font-black text-amber-400">{score}</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-xl text-center">
          <span className="text-[10px] text-slate-400 font-bold uppercase block">Best</span>
          <span className="text-base font-black text-indigo-400">{bestScore}</span>
        </div>
      </div>

      {/* Canvas */}
      <div
        onClick={jump}
        className="relative rounded-3xl overflow-hidden border-4 border-slate-800 shadow-2xl bg-sky-600 cursor-pointer touch-none"
      >
        <canvas ref={canvasRef} width={360} height={480} className="w-full max-w-[360px] h-auto" />

        {/* Start / Game Over Overlay */}
        {gameState !== 'playing' && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-10">
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#ff2a3d] mb-2">{gameState === 'gameOver' ? 'Impact' : 'Ready'}</span>
            <h3 className="text-2xl font-black text-white mb-1">
              {gameState === 'gameOver' ? 'Game Over!' : 'Flappy Bird Retro'}
            </h3>
            <p className="text-xs text-slate-300 mb-5">
              {gameState === 'gameOver'
                ? `Score: ${score} | Best: ${bestScore}`
                : 'Tap screen or press Spacebar to flap & dodge pipes!'}
            </p>
            <button
              onClick={e => {
                e.stopPropagation();
                jump();
              }}
              className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/30 active:scale-95 cursor-pointer"
            >
              {gameState === 'gameOver' ? 'Play Again' : 'Tap to Flap'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
