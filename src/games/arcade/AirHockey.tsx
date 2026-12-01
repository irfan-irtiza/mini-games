import React, { useState, useEffect, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

export const AirHockey: React.FC<GameProps> = ({
  onGameOver,
  difficulty = 'medium',
  mode = 'bot',
  players,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score1, setScore1] = useState(0);
  const [score2, setScore2] = useState(0);
  const [gameRunning, setGameRunning] = useState(false);

  const WIN_SCORE = 5;
  const p1Name = players[0]?.name || 'Player 1';
  const p2Name = players[1]?.name || (mode === 'bot' ? 'Titan Bot' : 'Player 2');

  const state = useRef({
    width: 400,
    height: 600,
    // Puck
    puckX: 200,
    puckY: 300,
    puckVx: 0,
    puckVy: 0,
    puckR: 16,
    // Mallet 1 (Bottom, Crimson)
    m1X: 200,
    m1Y: 500,
    m1TargetX: 200,
    m1TargetY: 500,
    m1R: 28,
    // Mallet 2 (Top, Cyan)
    m2X: 200,
    m2Y: 100,
    m2TargetX: 200,
    m2TargetY: 100,
    m2R: 28,
    // Multi-touch pointer tracking
    p1PointerId: null as number | null,
    p2PointerId: null as number | null,
    // Keyboard fallback for 2P desktop (WASD for P2, Arrows for P1)
    keys: { w: false, a: false, s: false, d: false, up: false, down: false, left: false, right: false },
    // Scores in ref to avoid side-effects inside React state updaters
    score1: 0,
    score2: 0,
    // Goal width
    goalW: 140,
    running: false,
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
  });

  const resetPuck = (towardPlayer: number) => {
    const s = state.current;
    s.puckX = s.width / 2;
    s.puckY = s.height / 2;
    s.puckVx = (Math.random() * 2 - 1) * 2.2;
    s.puckVy = towardPlayer * 4.2;
  };

  const startMatch = () => {
    sounds.playClick();
    const s = state.current;
    s.m1X = s.width / 2;
    s.m1Y = 500;
    s.m1TargetX = s.width / 2;
    s.m1TargetY = 500;
    s.m2X = s.width / 2;
    s.m2Y = 100;
    s.m2TargetX = s.width / 2;
    s.m2TargetY = 100;
    s.score1 = 0;
    s.score2 = 0;
    s.particles = [];
    setScore1(0);
    setScore2(0);
    resetPuck(Math.random() > 0.5 ? 1 : -1);
    s.running = true;
    setGameRunning(true);
  };

  // Keyboard support (WASD for P2 in 2P mode, Arrows for P1)
  useEffect(() => {
    const onKey = (down: boolean) => (e: KeyboardEvent) => {
      const k = state.current.keys;
      if (e.code === 'KeyW') k.w = down;
      if (e.code === 'KeyS') k.s = down;
      if (e.code === 'KeyA') k.a = down;
      if (e.code === 'KeyD') k.d = down;
      if (e.code === 'ArrowUp') { if (down) e.preventDefault(); k.up = down; }
      if (e.code === 'ArrowDown') { if (down) e.preventDefault(); k.down = down; }
      if (e.code === 'ArrowLeft') { if (down) e.preventDefault(); k.left = down; }
      if (e.code === 'ArrowRight') { if (down) e.preventDefault(); k.right = down; }
    };
    const downHandler = onKey(true);
    const upHandler = onKey(false);
    window.addEventListener('keydown', downHandler);
    window.addEventListener('keyup', upHandler);
    return () => {
      window.removeEventListener('keydown', downHandler);
      window.removeEventListener('keyup', upHandler);
    };
  }, []);

  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const botSpeed = difficulty === 'hard' ? 6.5 : difficulty === 'medium' ? 4.8 : 3.2;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const scale = dt * 60;
      const s = state.current;

      if (s.running) {
        // Keyboard nudges
        const keyStep = 7.5 * scale;
        if (s.keys.left) s.m1TargetX -= keyStep;
        if (s.keys.right) s.m1TargetX += keyStep;
        if (s.keys.up) s.m1TargetY -= keyStep;
        if (s.keys.down) s.m1TargetY += keyStep;
        s.m1TargetX = Math.max(s.m1R, Math.min(s.width - s.m1R, s.m1TargetX));
        s.m1TargetY = Math.max(s.height / 2 + s.m1R, Math.min(s.height - s.m1R, s.m1TargetY));

        // Move Mallet 1 smoothly toward target
        const followAlpha = Math.min(1, 0.42 * scale);
        s.m1X += (s.m1TargetX - s.m1X) * followAlpha;
        s.m1Y += (s.m1TargetY - s.m1Y) * followAlpha;
        s.m1X = Math.max(s.m1R, Math.min(s.width - s.m1R, s.m1X));
        s.m1Y = Math.max(s.height / 2 + s.m1R, Math.min(s.height - s.m1R, s.m1Y));

        // Mallet 2 (AI Bot or Player 2)
        if (mode === 'bot') {
          let targetX = s.width / 2;
          let targetY = 85;

          if (s.puckY < s.height / 2 + 45) {
            if (s.puckY < s.m2Y - 4) {
              // Puck is behind the bot: loop sideways to avoid smashing an own goal!
              targetX = s.puckX < s.width / 2 ? Math.min(s.width - s.m2R - 6, s.puckX + 54) : Math.max(s.m2R + 6, s.puckX - 54);
              targetY = Math.max(s.m2R + 4, s.puckY - 26);
            } else {
              targetX = s.puckX;
              targetY = Math.max(s.m2R + 4, Math.min(s.height / 2 - s.m2R, s.puckY - 12));
            }
          } else {
            targetX = s.width / 2 + (s.puckX - s.width / 2) * 0.35;
            targetY = 85;
          }

          const bdx = targetX - s.m2X;
          const bdy = targetY - s.m2Y;
          const dist = Math.hypot(bdx, bdy);
          const maxStep = botSpeed * scale;
          if (dist > 1) {
            s.m2X += (bdx / dist) * Math.min(dist, maxStep);
            s.m2Y += (bdy / dist) * Math.min(dist, maxStep);
          }
        } else {
          if (s.keys.a) s.m2TargetX -= keyStep;
          if (s.keys.d) s.m2TargetX += keyStep;
          if (s.keys.w) s.m2TargetY -= keyStep;
          if (s.keys.s) s.m2TargetY += keyStep;
          s.m2TargetX = Math.max(s.m2R, Math.min(s.width - s.m2R, s.m2TargetX));
          s.m2TargetY = Math.max(s.m2R, Math.min(s.height / 2 - s.m2R, s.m2TargetY));
          s.m2X += (s.m2TargetX - s.m2X) * followAlpha;
          s.m2Y += (s.m2TargetY - s.m2Y) * followAlpha;
        }
        s.m2X = Math.max(s.m2R, Math.min(s.width - s.m2R, s.m2X));
        s.m2Y = Math.max(s.m2R, Math.min(s.height / 2 - s.m2R, s.m2Y));

        // Apply dt-normalized friction & move puck
        const drag = Math.pow(0.992, scale);
        s.puckVx *= drag;
        s.puckVy *= drag;
        s.puckX += s.puckVx * scale;
        s.puckY += s.puckVy * scale;

        // Collision: Puck with Mallet 1
        const pDist1 = Math.hypot(s.puckX - s.m1X, s.puckY - s.m1Y);
        if (pDist1 < s.puckR + s.m1R) {
          sounds.playPaddleBounce();
          const angle = Math.atan2(s.puckY - s.m1Y, s.puckX - s.m1X);
          const pushSpeed = Math.max(7.5, Math.hypot(s.puckVx, s.puckVy) * 1.1 + 2);
          s.puckVx = Math.cos(angle) * Math.min(15, pushSpeed);
          s.puckVy = Math.sin(angle) * Math.min(15, pushSpeed);
          s.puckX = s.m1X + Math.cos(angle) * (s.puckR + s.m1R + 1.5);
          s.puckY = s.m1Y + Math.sin(angle) * (s.puckR + s.m1R + 1.5);

          for (let i = 0; i < 6; i++) {
            s.particles.push({
              x: s.puckX,
              y: s.puckY,
              vx: (Math.random() - 0.5) * 5,
              vy: (Math.random() - 0.5) * 5,
              life: 1,
              color: '#ff2a3d',
            });
          }
        }

        // Collision: Puck with Mallet 2
        const pDist2 = Math.hypot(s.puckX - s.m2X, s.puckY - s.m2Y);
        if (pDist2 < s.puckR + s.m2R) {
          sounds.playPaddleBounce();
          const angle = Math.atan2(s.puckY - s.m2Y, s.puckX - s.m2X);
          const pushSpeed = Math.max(7.5, Math.hypot(s.puckVx, s.puckVy) * 1.1 + 2);
          s.puckVx = Math.cos(angle) * Math.min(15, pushSpeed);
          s.puckVy = Math.sin(angle) * Math.min(15, pushSpeed);
          s.puckX = s.m2X + Math.cos(angle) * (s.puckR + s.m2R + 1.5);
          s.puckY = s.m2Y + Math.sin(angle) * (s.puckR + s.m2R + 1.5);

          for (let i = 0; i < 6; i++) {
            s.particles.push({
              x: s.puckX,
              y: s.puckY,
              vx: (Math.random() - 0.5) * 5,
              vy: (Math.random() - 0.5) * 5,
              life: 1,
              color: '#38bdf8',
            });
          }
        }

        // Left and Right Wall Bounces
        if (s.puckX - s.puckR <= 0) {
          s.puckX = s.puckR;
          s.puckVx = Math.abs(s.puckVx) * 0.95;
          sounds.playPaddleBounce();
        } else if (s.puckX + s.puckR >= s.width) {
          s.puckX = s.width - s.puckR;
          s.puckVx = -Math.abs(s.puckVx) * 0.95;
          sounds.playPaddleBounce();
        }

        const goalLeft = (s.width - s.goalW) / 2;
        const goalRight = goalLeft + s.goalW;

        // Top Wall (Player 1 scores)
        if (s.puckY - s.puckR <= 0) {
          if (s.puckX >= goalLeft && s.puckX <= goalRight) {
            sounds.playScore();
            s.score1 += 1;
            setScore1(s.score1);
            if (s.score1 >= WIN_SCORE) {
              s.running = false;
              setGameRunning(false);
              sounds.playVictory();
              onGameOver({
                winnerId: players[0]?.id,
                winnerName: p1Name,
                score: s.score1 * 20,
                reason: `${p1Name} blasted in goal #${WIN_SCORE} to clinch the rink!`,
                stats: [{ label: 'Goals Scored', value: s.score1 }],
              });
            } else {
              resetPuck(1);
            }
          } else {
            s.puckY = s.puckR;
            s.puckVy = Math.abs(s.puckVy) * 0.95;
            sounds.playPaddleBounce();
          }
        }

        // Bottom Wall (Player 2 / Bot scores)
        if (s.running && s.puckY + s.puckR >= s.height) {
          if (s.puckX >= goalLeft && s.puckX <= goalRight) {
            sounds.playScore();
            s.score2 += 1;
            setScore2(s.score2);
            if (s.score2 >= WIN_SCORE) {
              s.running = false;
              setGameRunning(false);
              if (mode === 'bot') {
                sounds.playGameOver();
                onGameOver({
                  winnerId: 'bot_1',
                  winnerName: p2Name,
                  score: s.score1 * 20,
                  reason: `${p2Name} scored ${WIN_SCORE} goals to take the rink.`,
                });
              } else {
                sounds.playVictory();
                onGameOver({
                  winnerId: players[1]?.id || 'p2',
                  winnerName: p2Name,
                  score: s.score2 * 20,
                  reason: `${p2Name} scored ${WIN_SCORE} goals to win the match!`,
                });
              }
            } else {
              resetPuck(-1);
            }
          } else {
            s.puckY = s.height - s.puckR;
            s.puckVy = -Math.abs(s.puckVy) * 0.95;
            sounds.playPaddleBounce();
          }
        }

        // Particle updates
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.x += p.vx * scale;
          p.y += p.vy * scale;
          p.life -= 0.05 * scale;
          if (p.life <= 0) s.particles.splice(i, 1);
        }
      }

      // Render Air Hockey Table
      ctx.fillStyle = '#08080c';
      ctx.fillRect(0, 0, s.width, s.height);

      // Center line
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, s.height / 2);
      ctx.lineTo(s.width, s.height / 2);
      ctx.stroke();

      // Center ring
      ctx.beginPath();
      ctx.arc(s.width / 2, s.height / 2, 60, 0, Math.PI * 2);
      ctx.stroke();

      // Goal Creases
      const gLeft = (s.width - s.goalW) / 2;
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(gLeft, 0, s.goalW, 10);
      ctx.fillRect(gLeft, s.height - 10, s.goalW, 10);

      // Top Goal Arc (Red)
      ctx.strokeStyle = '#ff2a3d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.width / 2, 0, 70, 0, Math.PI);
      ctx.stroke();

      // Bottom Goal Arc (Cyan)
      ctx.strokeStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(s.width / 2, s.height, 70, Math.PI, 0);
      ctx.stroke();

      // Outer table border
      ctx.strokeStyle = '#ff2a3d';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, s.width - 4, s.height - 4);

      // Mallet 2 (Top)
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(s.m2X, s.m2Y, s.m2R, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.arc(s.m2X, s.m2Y, s.m2R * 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Mallet 1 (Bottom, Crimson)
      ctx.shadowColor = '#ff2a3d';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(s.m1X, s.m1Y, s.m1R, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fecaca';
      ctx.beginPath();
      ctx.arc(s.m1X, s.m1Y, s.m1R * 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Puck
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.puckX, s.puckY, s.puckR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#050505';
      ctx.beginPath();
      ctx.arc(s.puckX, s.puckY, s.puckR * 0.5, 0, Math.PI * 2);
      ctx.fill();

      // Particles
      for (const p of s.particles) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life);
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
  }, [mode, difficulty, onGameOver, players, p1Name, p2Name]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 400,
      y: ((e.clientY - rect.top) / rect.height) * 600,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = state.current;
    const { x, y } = toCanvasCoords(e);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (mode !== 'bot' && y < s.height / 2) {
      s.p2PointerId = e.pointerId;
      s.m2TargetX = x;
      s.m2TargetY = y;
    } else {
      s.p1PointerId = e.pointerId;
      s.m1TargetX = x;
      s.m1TargetY = y;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = state.current;
    const { x, y } = toCanvasCoords(e);
    if (mode !== 'bot' && e.pointerId === s.p2PointerId) {
      s.m2TargetX = x;
      s.m2TargetY = y;
      return;
    }
    if (e.pointerId === s.p1PointerId || (e.pointerType === 'mouse' && (mode === 'bot' || y >= s.height / 2))) {
      s.m1TargetX = x;
      s.m1TargetY = y;
    } else if (mode !== 'bot' && e.pointerType === 'mouse' && y < s.height / 2) {
      s.m2TargetX = x;
      s.m2TargetY = y;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = state.current;
    if (s.p1PointerId === e.pointerId) s.p1PointerId = null;
    if (s.p2PointerId === e.pointerId) s.p2PointerId = null;
  };

  return (
    <div className="flex flex-col items-center w-full max-w-sm mx-auto select-none">
      {/* Score Header */}
      <div className="w-full flex items-center justify-between px-3 py-2 mb-2 bg-[#0d0d12] border border-white/10 rounded-2xl shadow-lg">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-3 h-3 rounded-full bg-[#ff2a3d] shadow-[0_0_8px_#ff2a3d] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate max-w-[78px]">{p1Name}</div>
            <div className="text-[10px] text-red-400 font-mono font-bold">Crimson</div>
          </div>
          <div className="text-2xl font-black font-mono text-white ml-1">{score1}</div>
        </div>

        <div className="text-[10px] font-bold uppercase text-slate-400 shrink-0">First to {WIN_SCORE}</div>

        <div className="flex items-center gap-2 min-w-0">
          <div className="text-2xl font-black font-mono text-white mr-1">{score2}</div>
          <div className="text-right min-w-0">
            <div className="text-xs font-bold text-white truncate max-w-[78px]">{p2Name}</div>
            <div className="text-[10px] text-cyan-400 font-mono font-bold">{mode === 'bot' ? 'Bot' : 'Cyan'}</div>
          </div>
          <div className="w-3 h-3 rounded-full bg-[#38bdf8] shadow-[0_0_8px_#38bdf8] shrink-0" />
        </div>
      </div>

      {/* Air Hockey Arena */}
      <div className="relative w-full max-w-[360px] aspect-[2/3] bg-black rounded-2xl overflow-hidden border border-red-500/30 shadow-[0_0_25px_rgba(255,42,61,0.2)] touch-none">
        <canvas
          ref={canvasRef}
          width={400}
          height={600}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-full block cursor-crosshair touch-none"
        />

        {!gameRunning && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
            <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-2">
              Air Hockey Pro
            </h3>
            <p className="text-xs text-slate-300 max-w-xs mb-5">
              {mode === 'bot'
                ? 'Drag your crimson striker on the bottom half to blast the puck past the bot.'
                : 'Two-player mode: drag either half of the rink (or use WASD + Arrow keys on desktop).'}
            </p>
            <button
              onClick={startMatch}
              className="px-6 py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-extrabold text-sm uppercase tracking-wider shadow-lg shadow-red-600/40 active:scale-95 transition-all cursor-pointer"
            >
              Face Off
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
