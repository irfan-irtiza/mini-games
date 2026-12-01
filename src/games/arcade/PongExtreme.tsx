import React, { useState, useEffect, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

export const PongExtreme: React.FC<GameProps> = ({
  onGameOver,
  difficulty = 'medium',
  mode = 'bot',
  players,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [player1Score, setPlayer1Score] = useState(0);
  const [player2Score, setPlayer2Score] = useState(0);
  const [rallyCount, setRallyCount] = useState(0);
  const [gameRunning, setGameRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const gameState = useRef({
    width: 600,
    height: 400,
    paddleW: 14,
    paddleH: 70,
    p1Y: 165,
    p2Y: 165,
    ballX: 300,
    ballY: 200,
    ballVx: 4.5,
    ballVy: 2.5,
    ballSpeed: 5,
    ballRadius: 7,
    p1Score: 0,
    p2Score: 0,
    rally: 0,
    running: false,
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
  });

  const keysDown = useRef<{ [k: string]: boolean }>({});
  const p1Name = players[0]?.name || 'Player 1';
  const p2Name = players[1]?.name || (mode === 'bot' ? 'Cyber Bot' : 'Player 2');

  const WIN_SCORE = 7;

  const resetBall = (direction: number) => {
    const s = gameState.current;
    s.ballX = s.width / 2;
    s.ballY = s.height / 2;
    const angle = ((Math.random() * 70 - 35) * Math.PI) / 180; // -35 to +35 deg
    s.ballSpeed = 5;
    s.ballVx = Math.cos(angle) * s.ballSpeed * direction;
    s.ballVy = Math.sin(angle) * s.ballSpeed;
    s.rally = 0;
    setRallyCount(0);
  };

  const startMatch = () => {
    sounds.playClick();
    const s = gameState.current;
    s.p1Score = 0;
    s.p2Score = 0;
    s.p1Y = 165;
    s.p2Y = 165;
    s.particles = [];
    setPlayer1Score(0);
    setPlayer2Score(0);
    resetBall(Math.random() > 0.5 ? 1 : -1);
    s.running = true;
    setGameRunning(true);
    setIsPaused(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'arrowdown') e.preventDefault();
      keysDown.current[k] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysDown.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Main animation loop (dt-normalized)
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const botSpeed = difficulty === 'hard' ? 4.8 : difficulty === 'medium' ? 3.8 : 2.8;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const scale = dt * 60;
      const s = gameState.current;

      if (s.running && !isPaused) {
        // Player 1 controls (W/S or Up/Down if single)
        const p1Speed = 6.2 * scale;
        if (keysDown.current['w'] || (mode === 'bot' && keysDown.current['arrowup'])) {
          s.p1Y = Math.max(0, s.p1Y - p1Speed);
        }
        if (keysDown.current['s'] || (mode === 'bot' && keysDown.current['arrowdown'])) {
          s.p1Y = Math.min(s.height - s.paddleH, s.p1Y + p1Speed);
        }

        // Player 2 / Bot controls
        if (mode === 'bot') {
          const targetY = s.ballY - s.paddleH / 2;
          const diff = targetY - s.p2Y;
          if (Math.abs(diff) > 8) {
            s.p2Y += Math.sign(diff) * Math.min(Math.abs(diff), botSpeed * scale);
          }
          s.p2Y = Math.max(0, Math.min(s.height - s.paddleH, s.p2Y));
        } else {
          const p2Speed = 6.2 * scale;
          if (keysDown.current['arrowup']) {
            s.p2Y = Math.max(0, s.p2Y - p2Speed);
          }
          if (keysDown.current['arrowdown']) {
            s.p2Y = Math.min(s.height - s.paddleH, s.p2Y + p2Speed);
          }
        }

        // Move ball
        s.ballX += s.ballVx * scale;
        s.ballY += s.ballVy * scale;

        // Top/Bottom walls
        if (s.ballY - s.ballRadius <= 0) {
          s.ballY = s.ballRadius;
          s.ballVy = -s.ballVy;
          sounds.playPaddleBounce();
        } else if (s.ballY + s.ballRadius >= s.height) {
          s.ballY = s.height - s.ballRadius;
          s.ballVy = -s.ballVy;
          sounds.playPaddleBounce();
        }

        // Paddle 1 Collision (Left)
        const p1X = 25;
        if (
          s.ballX - s.ballRadius <= p1X + s.paddleW &&
          s.ballX + s.ballRadius >= p1X &&
          s.ballY >= s.p1Y &&
          s.ballY <= s.p1Y + s.paddleH
        ) {
          s.ballX = p1X + s.paddleW + s.ballRadius;
          // Calculate hit angle
          const hitOffset = (s.ballY - (s.p1Y + s.paddleH / 2)) / (s.paddleH / 2);
          s.ballSpeed = Math.min(12, s.ballSpeed + 0.35);
          const angle = hitOffset * (Math.PI / 3); // max 60 deg
          s.ballVx = Math.cos(angle) * s.ballSpeed;
          s.ballVy = Math.sin(angle) * s.ballSpeed;
          s.rally += 1;
          setRallyCount(s.rally);
          sounds.playPaddleBounce();

          // Spawn spark particles
          for (let i = 0; i < 8; i++) {
            s.particles.push({
              x: s.ballX,
              y: s.ballY,
              vx: (Math.random() * 3 + 1) * Math.cos(angle + (Math.random() - 0.5)),
              vy: (Math.random() * 4 - 2),
              life: 1,
              color: '#ff2a3d',
            });
          }
        }

        // Paddle 2 Collision (Right)
        const p2X = s.width - 25 - s.paddleW;
        if (
          s.ballX + s.ballRadius >= p2X &&
          s.ballX - s.ballRadius <= p2X + s.paddleW &&
          s.ballY >= s.p2Y &&
          s.ballY <= s.p2Y + s.paddleH
        ) {
          s.ballX = p2X - s.ballRadius;
          const hitOffset = (s.ballY - (s.p2Y + s.paddleH / 2)) / (s.paddleH / 2);
          s.ballSpeed = Math.min(12, s.ballSpeed + 0.35);
          const angle = hitOffset * (Math.PI / 3);
          s.ballVx = -Math.cos(angle) * s.ballSpeed;
          s.ballVy = Math.sin(angle) * s.ballSpeed;
          s.rally += 1;
          setRallyCount(s.rally);
          sounds.playPaddleBounce();

          for (let i = 0; i < 8; i++) {
            s.particles.push({
              x: s.ballX,
              y: s.ballY,
              vx: -(Math.random() * 3 + 1),
              vy: (Math.random() * 4 - 2),
              life: 1,
              color: '#38bdf8',
            });
          }
        }

        // Score Goal: Left wall (P2 scores)
        if (s.ballX < 0) {
          sounds.playScore();
          s.p2Score += 1;
          setPlayer2Score(s.p2Score);
          if (s.p2Score >= WIN_SCORE) {
            s.running = false;
            setGameRunning(false);
            if (mode === 'bot') {
              sounds.playGameOver();
              onGameOver({
                winnerId: 'bot_1',
                winnerName: p2Name,
                score: s.p1Score * 10,
                reason: `${p2Name} reached ${WIN_SCORE} points first, defeating ${p1Name} ${s.p2Score}–${s.p1Score}.`,
                stats: [{ label: 'Match Tally', value: `${s.p1Score} - ${s.p2Score}` }, { label: 'Final Rally', value: s.rally }],
              });
            } else {
              sounds.playVictory();
              onGameOver({
                winnerId: players[1]?.id || 'p2',
                winnerName: p2Name,
                score: s.p2Score * 10,
                reason: `${p2Name} won the neon rally ${s.p2Score}–${s.p1Score}!`,
                stats: [{ label: 'Match Tally', value: `${s.p1Score} - ${s.p2Score}` }, { label: 'Final Rally', value: s.rally }],
              });
            }
          } else {
            resetBall(1);
          }
        }

        // Score Goal: Right wall (P1 scores)
        if (s.ballX > s.width) {
          sounds.playScore();
          s.p1Score += 1;
          setPlayer1Score(s.p1Score);
          if (s.p1Score >= WIN_SCORE) {
            s.running = false;
            setGameRunning(false);
            sounds.playVictory();
            onGameOver({
              winnerId: players[0]?.id,
              winnerName: p1Name,
              score: s.p1Score * 10 + s.rally * 2,
              reason: `${p1Name} smashed past ${p2Name} to win ${s.p1Score}–${s.p2Score}!`,
              stats: [{ label: 'Match Tally', value: `${s.p1Score} - ${s.p2Score}` }, { label: 'Final Rally', value: s.rally }],
            });
          } else {
            resetBall(-1);
          }
        }

        // Update particles
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.x += p.vx * scale;
          p.y += p.vy * scale;
          p.life -= 0.04 * scale;
          if (p.life <= 0) s.particles.splice(i, 1);
        }
      }

      // Render Scene
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, s.width, s.height);

      // Center court dashed line
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(s.width / 2, 0);
      ctx.lineTo(s.width / 2, s.height);
      ctx.stroke();
      ctx.setLineDash([]);

      // Center ring
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.width / 2, s.height / 2, 50, 0, Math.PI * 2);
      ctx.stroke();

      // Outer border
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 3;
      ctx.strokeRect(1, 1, s.width - 2, s.height - 2);

      // Render Paddle 1 (Crimson)
      const p1X = 25;
      const gradP1 = ctx.createLinearGradient(p1X, s.p1Y, p1X + s.paddleW, s.p1Y + s.paddleH);
      gradP1.addColorStop(0, '#ff2a3d');
      gradP1.addColorStop(1, '#991b1b');
      ctx.fillStyle = gradP1;
      ctx.shadowColor = '#ff2a3d';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.roundRect(p1X, s.p1Y, s.paddleW, s.paddleH, 4);
      ctx.fill();

      // Render Paddle 2 (Ice Cyan / Bot)
      const p2X = s.width - 25 - s.paddleW;
      const gradP2 = ctx.createLinearGradient(p2X, s.p2Y, p2X + s.paddleW, s.p2Y + s.paddleH);
      gradP2.addColorStop(0, '#38bdf8');
      gradP2.addColorStop(1, '#0369a1');
      ctx.fillStyle = gradP2;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.roundRect(p2X, s.p2Y, s.paddleW, s.paddleH, 4);
      ctx.fill();

      // Render Ball
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, s.ballRadius, 0, Math.PI * 2);
      ctx.fill();

      // Render Particles
      for (const p of s.particles) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;
      ctx.shadowBlur = 0;

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [mode, difficulty, isPaused, onGameOver, players]);

  // Multi-touch / pointer handlers for mobile (left half = P1, right half = P2 in 2P mode)
  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) return;
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const targetY = ((e.clientY - rect.top) / rect.height) * 400 - gameState.current.paddleH / 2;
    const clampedY = Math.max(0, Math.min(400 - gameState.current.paddleH, targetY));
    if (mode !== 'bot' && relX > 0.5) {
      gameState.current.p2Y = clampedY;
    } else {
      gameState.current.p1Y = clampedY;
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-2xl mx-auto">
      {/* Scoreboard Bar */}
      <div className="w-full flex items-center justify-between px-4 py-2 mb-3 bg-[#0d0d12] border border-white/10 rounded-2xl shadow-lg">
        {/* P1 */}
        <div className="flex items-center gap-2">
          <div className="w-3.5 h-3.5 rounded-full bg-[#ff2a3d] shadow-[0_0_10px_#ff2a3d]" />
          <div>
            <div className="text-xs font-bold text-white truncate max-w-[90px] sm:max-w-[140px]">{p1Name}</div>
            <div className="text-[10px] text-red-400 font-mono font-bold">P1 (Red)</div>
          </div>
          <div className="text-2xl sm:text-3xl font-black font-mono text-white ml-2">{player1Score}</div>
        </div>

        {/* Rally / Target Badge */}
        <div className="text-center">
          <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">First to {WIN_SCORE}</div>
          <div className="text-xs font-mono font-bold text-amber-400">Rally: {rallyCount}</div>
        </div>

        {/* P2 */}
        <div className="flex items-center gap-2">
          <div className="text-2xl sm:text-3xl font-black font-mono text-white mr-2">{player2Score}</div>
          <div className="text-right">
            <div className="text-xs font-bold text-white truncate max-w-[90px] sm:max-w-[140px]">{p2Name}</div>
            <div className="text-[10px] text-cyan-400 font-mono font-bold">{mode === 'bot' ? 'Bot' : 'P2 (Cyan)'}</div>
          </div>
          <div className="w-3.5 h-3.5 rounded-full bg-[#38bdf8] shadow-[0_0_10px_#38bdf8]" />
        </div>
      </div>

      {/* Main Canvas Arena */}
      <div className="relative w-full aspect-[3/2] bg-black rounded-2xl overflow-hidden border border-red-500/30 shadow-[0_0_25px_rgba(255,42,61,0.15)] touch-none">
        <canvas
          ref={canvasRef}
          width={600}
          height={400}
          onPointerDown={handlePointer}
          onPointerMove={handlePointer}
          className="w-full h-full block cursor-pointer touch-none"
        />

        {/* Start / Pause Overlay */}
        {!gameRunning && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
            <h3 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-wider mb-2">
              Pong Extreme
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md mb-5">
              Defend your goal, curve the ball with spin, and score 7 points to claim victory!
            </p>
            <button
              onClick={startMatch}
              className="px-6 py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-extrabold text-sm uppercase tracking-wider shadow-lg shadow-red-600/40 active:scale-95 transition-all cursor-pointer"
            >
              Start Game
            </button>
            <div className="mt-4 text-[11px] text-slate-400">
              Desktop: <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">W</kbd> / <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">S</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">↑</kbd> / <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">↓</kbd> • Mobile: Drag paddle
            </div>
          </div>
        )}
      </div>

      {/* Mobile Virtual Buttons */}
      <div className="flex md:hidden items-center justify-center gap-4 mt-3 w-full max-w-sm touch-none">
        <button
          onPointerDown={() => { keysDown.current['w'] = true; }}
          onPointerUp={() => { keysDown.current['w'] = false; }}
          onPointerLeave={() => { keysDown.current['w'] = false; }}
          onPointerCancel={() => { keysDown.current['w'] = false; }}
          className="flex-1 py-3 bg-[#121217] active:bg-red-600 border border-white/10 rounded-xl text-center font-bold text-white select-none touch-none cursor-pointer"
        >
          ▲ UP
        </button>
        <button
          onPointerDown={() => { keysDown.current['s'] = true; }}
          onPointerUp={() => { keysDown.current['s'] = false; }}
          onPointerLeave={() => { keysDown.current['s'] = false; }}
          onPointerCancel={() => { keysDown.current['s'] = false; }}
          className="flex-1 py-3 bg-[#121217] active:bg-red-600 border border-white/10 rounded-xl text-center font-bold text-white select-none touch-none cursor-pointer"
        >
          ▼ DOWN
        </button>
      </div>
    </div>
  );
};
