import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

export const CrimsonPinball: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [ballsLeft, setBallsLeft] = useState(3);
  const [running, setRunning] = useState(false);

  const flipState = useRef({ left: false, right: false });
  const sim = useRef({
    w: 380,
    h: 560,
    ball: { x: 345, y: 470, vx: -1.2, vy: -14.5, r: 9 },
    trail: [] as Array<{ x: number; y: number }>,
    leftAngle: 0.42,
    rightAngle: Math.PI - 0.42,
    bumpers: [
      { x: 130, y: 165, r: 24, pts: 150, flash: 0, color: '#ff2a3d' },
      { x: 250, y: 165, r: 24, pts: 150, flash: 0, color: '#ff2a3d' },
      { x: 190, y: 245, r: 28, pts: 250, flash: 0, color: '#facc15' },
      { x: 105, y: 295, r: 17, pts: 100, flash: 0, color: '#38bdf8' },
      { x: 275, y: 295, r: 17, pts: 100, flash: 0, color: '#38bdf8' },
    ],
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
    score: 0,
    balls: 3,
    bumperHits: 0,
    running: false,
  });

  const launchBall = () => {
    const s = sim.current;
    // Spawn cleanly ABOVE the right gutter guide (y=382 < guide y=427) shooting up-left into the top bumper field
    s.ball = {
      x: 342,
      y: 382,
      vx: -2.0 - Math.random() * 1.4,
      vy: -13.2 - Math.random() * 1.8,
      r: 9,
    };
    s.trail = [];
    sounds.playFlap();
  };

  const startGame = () => {
    sounds.playClick();
    const s = sim.current;
    s.score = 0;
    s.balls = 3;
    s.bumperHits = 0;
    s.particles = [];
    s.running = true;
    setScore(0);
    setBallsLeft(3);
    setRunning(true);
    onScoreUpdate?.(0);
    launchBall();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'a') {
        if (!flipState.current.left) sounds.playClick();
        flipState.current.left = true;
      }
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'm' || e.key.toLowerCase() === 'd') {
        if (!flipState.current.right) sounds.playClick();
        flipState.current.right = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'a') flipState.current.left = false;
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'm' || e.key.toLowerCase() === 'd') flipState.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();

    const collideSegment = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      bounce: number,
      kickUp = 0
    ) => {
      const b = sim.current.ball;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      let t = ((b.x - x1) * dx + (b.y - y1) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
      const cx = x1 + t * dx;
      const cy = y1 + t * dy;
      const distX = b.x - cx;
      const distY = b.y - cy;
      const dist = Math.hypot(distX, distY);
      const minD = b.r + 5;
      if (dist < minD && dist > 0.001) {
        const nx = distX / dist;
        const ny = distY / dist;
        b.x = cx + nx * minD;
        b.y = cy + ny * minD;
        const dot = b.vx * nx + b.vy * ny;
        if (dot < 0) {
          b.vx = (b.vx - 2 * dot * nx) * bounce;
          b.vy = (b.vy - 2 * dot * ny) * bounce;
        }
        // Only apply upward snap kick when flipper is actively swinging upward AND ball is on top side (ny < 0)
        if (kickUp > 0 && ny < 0.15) {
          b.vy = Math.min(b.vy, -kickUp);
          b.vx += nx * 3.5;
          sounds.playPaddleBounce();
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;
      const scale = dt * 60;
      const s = sim.current;

      if (s.running) {
        // Flipper angular animation (dt-scaled)
        const targetL = flipState.current.left ? -0.45 : 0.42;
        const targetR = flipState.current.right ? Math.PI + 0.45 : Math.PI - 0.42;
        const prevL = s.leftAngle;
        const prevR = s.rightAngle;
        const lerpAmt = Math.min(1, 0.42 * scale);
        s.leftAngle += (targetL - s.leftAngle) * lerpAmt;
        s.rightAngle += (targetR - s.rightAngle) * lerpAmt;
        const leftSnapping = s.leftAngle < prevL - 0.035;
        const rightSnapping = s.rightAngle > prevR + 0.035;

        // Physics substeps (dt-normalized to 60Hz)
        for (let step = 0; step < 2; step++) {
          const b = s.ball;
          b.vy += 0.145 * scale; // gravity
          const damp = Math.pow(0.999, scale);
          b.vx *= damp;
          b.vy *= damp;
          const spd = Math.hypot(b.vx, b.vy);
          if (spd > 16) {
            b.vx = (b.vx / spd) * 16;
            b.vy = (b.vy / spd) * 16;
          }
          b.x += b.vx * 0.5 * scale;
          b.y += b.vy * 0.5 * scale;

          // Walls & top arch
          if (b.x - b.r < 16) {
            b.x = 16 + b.r;
            b.vx = Math.abs(b.vx) * 0.85;
          }
          if (b.x + b.r > s.w - 16) {
            b.x = s.w - 16 - b.r;
            b.vx = -Math.abs(b.vx) * 0.85;
          }
          if (b.y - b.r < 16) {
            b.y = 16 + b.r;
            b.vy = Math.abs(b.vy) * 0.85;
          }

          // Top rounded corner bumpers
          collideSegment(16, 85, 85, 16, 0.9);
          collideSegment(s.w - 85, 16, s.w - 16, 85, 0.9);

          // Side gutter guides leading to flippers
          collideSegment(16, 415, 108, 475, 0.85);
          collideSegment(s.w - 16, 415, s.w - 108, 475, 0.85);

          // Left & Right Flippers (cradle smoothly when held; strong kick only on active upward snap)
          const flipLen = 68;
          const lx2 = 108 + Math.cos(s.leftAngle) * flipLen;
          const ly2 = 475 + Math.sin(s.leftAngle) * flipLen;
          collideSegment(108, 475, lx2, ly2, 0.72, leftSnapping ? 13.5 : 0);

          const rx2 = s.w - 108 + Math.cos(s.rightAngle) * flipLen;
          const ry2 = 475 + Math.sin(s.rightAngle) * flipLen;
          collideSegment(s.w - 108, 475, rx2, ry2, 0.72, rightSnapping ? 13.5 : 0);

          // Circular Neon Bumpers
          for (const bmp of s.bumpers) {
            if (bmp.flash > 0) bmp.flash--;
            const dx = b.x - bmp.x;
            const dy = b.y - bmp.y;
            const dist = Math.hypot(dx, dy);
            if (dist < b.r + bmp.r) {
              const nx = dx / (dist || 1);
              const ny = dy / (dist || 1);
              b.x = bmp.x + nx * (b.r + bmp.r + 1);
              b.y = bmp.y + ny * (b.r + bmp.r + 1);
              b.vx = nx * 9.5 + (Math.random() - 0.5) * 1.2;
              b.vy = ny * 9.5 + (Math.random() - 0.5) * 1.2;
              bmp.flash = 12;
              s.score += bmp.pts;
              s.bumperHits += 1;
              setScore(s.score);
              onScoreUpdate?.(s.score);
              sounds.playScore();

              for (let k = 0; k < 8; k++) {
                s.particles.push({
                  x: b.x,
                  y: b.y,
                  vx: (Math.random() - 0.5) * 6,
                  vy: (Math.random() - 0.5) * 6,
                  life: 1,
                  color: bmp.color,
                });
              }
            }
          }
        }

        // Ball trail
        s.trail.push({ x: s.ball.x, y: s.ball.y });
        if (s.trail.length > 10) s.trail.shift();

        // Drain check
        if (s.ball.y > s.h + 25) {
          s.balls -= 1;
          setBallsLeft(s.balls);
          if (s.balls <= 0) {
            s.running = false;
            setRunning(false);
            sounds.playDefeat();
            onGameOver({
              score: s.score,
              reason: `Drained all 3 pinballs after striking neon bumpers ${s.bumperHits} times!`,
              stats: [
                { label: 'Bumper Hits', value: s.bumperHits },
                { label: 'Balls Used', value: 3 },
              ],
            });
          } else {
            sounds.playDefeat();
            launchBall();
          }
        }

        // Particles
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.05;
          if (p.life <= 0) s.particles.splice(i, 1);
        }
      }

      // === RENDER PINBALL CABINET ===
      ctx.fillStyle = '#07070c';
      ctx.fillRect(0, 0, s.w, s.h);

      // Decorative table grid glow
      ctx.strokeStyle = 'rgba(255, 42, 61, 0.12)';
      ctx.lineWidth = 1;
      for (let y = 60; y < s.h; y += 45) {
        ctx.beginPath();
        ctx.moveTo(16, y);
        ctx.lineTo(s.w - 16, y);
        ctx.stroke();
      }

      // Outer cabinet rails
      ctx.strokeStyle = '#ff2a3d';
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, s.w - 28, s.h - 20);

      // Corner & gutter walls
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(16, 85);
      ctx.lineTo(85, 16);
      ctx.moveTo(s.w - 85, 16);
      ctx.lineTo(s.w - 16, 85);
      ctx.moveTo(16, 415);
      ctx.lineTo(108, 475);
      ctx.moveTo(s.w - 16, 415);
      ctx.lineTo(s.w - 108, 475);
      ctx.stroke();

      // Bumpers
      for (const bmp of s.bumpers) {
        ctx.save();
        ctx.shadowColor = bmp.color;
        ctx.shadowBlur = bmp.flash > 0 ? 25 : 10;
        ctx.fillStyle = bmp.flash > 0 ? '#ffffff' : '#151520';
        ctx.strokeStyle = bmp.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(bmp.x, bmp.y, bmp.r + (bmp.flash > 0 ? 2 : 0), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = bmp.flash > 0 ? '#000' : bmp.color;
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(bmp.pts), bmp.x, bmp.y);
        ctx.restore();
      }

      // Flippers
      const flipLen = 68;
      ctx.strokeStyle = '#ff2a3d';
      ctx.lineWidth = 11;
      ctx.shadowColor = '#ff2a3d';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(108, 475);
      ctx.lineTo(108 + Math.cos(s.leftAngle) * flipLen, 475 + Math.sin(s.leftAngle) * flipLen);
      ctx.moveTo(s.w - 108, 475);
      ctx.lineTo(s.w - 108 + Math.cos(s.rightAngle) * flipLen, 475 + Math.sin(s.rightAngle) * flipLen);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Ball trail
      s.trail.forEach((pt, idx) => {
        ctx.fillStyle = `rgba(255, 42, 61, ${(idx / s.trail.length) * 0.45})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4 + (idx / s.trail.length) * 4, 0, Math.PI * 2);
        ctx.fill();
      });

      // Steel Ball
      if (s.running) {
        const bg = ctx.createRadialGradient(
          s.ball.x - 3,
          s.ball.y - 3,
          1,
          s.ball.x,
          s.ball.y,
          s.ball.r
        );
        bg.addColorStop(0, '#ffffff');
        bg.addColorStop(1, '#94a3b8');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(s.ball.x, s.ball.y, s.ball.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Particles
      for (const p of s.particles) {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [onGameOver, onScoreUpdate]);

  return (
    <div className="flex flex-col items-center w-full max-w-sm mx-auto select-none gap-2.5">
      {/* HUD */}
      <div className="w-full flex items-center justify-between px-4 py-2 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div className="text-xs font-bold text-white">
          Score: <span className="font-mono text-amber-400 text-base">{score}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
          <span>Balls</span>
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.max(0, ballsLeft) }).map((_, i) => (
              <span key={i} className="w-3 h-3 rounded-full bg-gradient-to-br from-white to-slate-400 border border-white/40 inline-block shadow" />
            ))}
          </div>
        </div>
      </div>

      {/* Table Canvas */}
      <div className="relative w-full aspect-[380/560] max-h-[540px] rounded-2xl overflow-hidden arena-frame">
        <canvas ref={canvasRef} width={380} height={560} className="w-full h-full block" />
        {!running && (
          <div className="absolute inset-0 bg-black/82 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center">
            <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-1">Crimson Pinball</h3>
            <p className="text-xs text-slate-300 mb-4">
              Fire the dual flippers to hammer glowing bumpers and rack up high-voltage combos!
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-red-600/40 cursor-pointer"
            >
              Pull Plunger
            </button>
          </div>
        )}
      </div>

      {/* Dual Flipper Touch Buttons */}
      <div className="w-full grid grid-cols-2 gap-3">
        <button
          onPointerDown={() => {
            flipState.current.left = true;
            sounds.playClick();
          }}
          onPointerUp={() => (flipState.current.left = false)}
          onPointerLeave={() => (flipState.current.left = false)}
          onPointerCancel={() => (flipState.current.left = false)}
          className="py-3.5 rounded-xl glass-btn active:bg-[#ff2a3d] border border-red-500/40 font-black text-white text-xs uppercase tracking-wider cursor-pointer touch-none"
        >
          ◀ Left Flipper (Z)
        </button>
        <button
          onPointerDown={() => {
            flipState.current.right = true;
            sounds.playClick();
          }}
          onPointerUp={() => (flipState.current.right = false)}
          onPointerLeave={() => (flipState.current.right = false)}
          onPointerCancel={() => (flipState.current.right = false)}
          className="py-3.5 rounded-xl glass-btn active:bg-[#ff2a3d] border border-red-500/40 font-black text-white text-xs uppercase tracking-wider cursor-pointer touch-none"
        >
          Right Flipper (M) ▶
        </button>
      </div>
    </div>
  );
};
