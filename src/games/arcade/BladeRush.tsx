import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Heart } from 'lucide-react';

interface FruitOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  kind: string;
  isBomb: boolean;
  sliced: boolean;
  rot: number;
}

const FRUITS = [
  { kind: 'crimson', color: '#ef4444' },
  { kind: 'amber', color: '#f97316' },
  { kind: 'gold', color: '#facc15' },
  { kind: 'emerald', color: '#22c55e' },
  { kind: 'violet', color: '#a855f7' },
  { kind: 'diamond', color: '#38bdf8' },
];

export const BladeRush: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [running, setRunning] = useState(false);

  const sim = useRef({
    w: 460,
    h: 440,
    orbs: [] as FruitOrb[],
    trail: [] as Array<{ x: number; y: number; life: number }>,
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
    popups: [] as Array<{ x: number; y: number; text: string; life: number; color: string }>,
    slicing: false,
    score: 0,
    lives: 3,
    slicedTotal: 0,
    spawnTimer: 30,
    running: false,
  });

  const startGame = () => {
    sounds.playClick();
    const s = sim.current;
    s.orbs = [];
    s.trail = [];
    s.particles = [];
    s.popups = [];
    s.score = 0;
    s.lives = 3;
    s.slicedTotal = 0;
    s.spawnTimer = 20;
    s.running = true;
    setScore(0);
    setLives(3);
    setRunning(true);
    onScoreUpdate?.(0);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const tick = () => {
      const s = sim.current;
      if (s.running) {
        s.spawnTimer--;
        if (s.spawnTimer <= 0) {
          const burst = Math.random() < 0.35 ? 3 : Math.random() < 0.7 ? 2 : 1;
          for (let i = 0; i < burst; i++) {
            const isBomb = Math.random() < 0.17;
            const pick = FRUITS[Math.floor(Math.random() * FRUITS.length)];
            const x = 60 + Math.random() * (s.w - 120);
            const vx = (s.w / 2 - x) * (0.008 + Math.random() * 0.01);
            s.orbs.push({
              x,
              y: s.h + 24,
              vx,
              vy: -(10.2 + Math.random() * 2.8),
              r: isBomb ? 22 : 24,
              color: isBomb ? '#ff2a3d' : pick.color,
              kind: isBomb ? 'bomb' : pick.kind,
              isBomb,
              sliced: false,
              rot: 0,
            });
          }
          s.spawnTimer = Math.max(32, 68 - Math.floor(s.score / 250));
        }

        for (let i = s.orbs.length - 1; i >= 0; i--) {
          const o = s.orbs[i];
          o.x += o.vx;
          o.y += o.vy;
          o.vy += 0.24;
          o.rot += 0.05;

          if (o.y > s.h + 40 && o.vy > 0) {
            if (!o.sliced && !o.isBomb) {
              s.lives -= 1;
              setLives(s.lives);
              sounds.playInvalid();
              if (s.lives <= 0) {
                s.running = false;
                setRunning(false);
                sounds.playDefeat();
                onGameOver({
                  score: s.score,
                  reason: `Missed 3 targets — sliced ${s.slicedTotal} neon fruits for ${s.score} points!`,
                  stats: [{ label: 'Targets Sliced', value: s.slicedTotal }],
                });
              }
            }
            s.orbs.splice(i, 1);
          }
        }

        // Decay blade trail
        for (let i = s.trail.length - 1; i >= 0; i--) {
          s.trail[i].life -= 0.1;
          if (s.trail[i].life <= 0) s.trail.splice(i, 1);
        }

        // Particles
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.15;
          p.life -= 0.035;
          if (p.life <= 0) s.particles.splice(i, 1);
        }

        // Score popups
        for (let i = s.popups.length - 1; i >= 0; i--) {
          s.popups[i].y -= 1.2;
          s.popups[i].life -= 0.03;
          if (s.popups[i].life <= 0) s.popups.splice(i, 1);
        }
      }

      // === RENDER ===
      const bg = ctx.createLinearGradient(0, 0, 0, s.h);
      bg.addColorStop(0, '#090910');
      bg.addColorStop(1, '#14080d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.w, s.h);

      // Draw Glossy Vector Orbs & Spiky Plasma Mines
      for (const o of s.orbs) {
        if (o.sliced) continue;
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(o.rot);
        ctx.shadowColor = o.color;
        ctx.shadowBlur = 16;
        if (o.isBomb) {
          ctx.fillStyle = '#18060a';
          ctx.strokeStyle = '#ff2a3d';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, o.r * 0.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Danger spikes
          for (let sp = 0; sp < 8; sp++) {
            const ang = (sp * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * (o.r * 0.78), Math.sin(ang) * (o.r * 0.78));
            ctx.lineTo(Math.cos(ang) * (o.r * 1.15), Math.sin(ang) * (o.r * 1.15));
            ctx.stroke();
          }
          ctx.fillStyle = '#ff2a3d';
          ctx.beginPath();
          ctx.arc(0, 0, 5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const og = ctx.createRadialGradient(-6, -6, 3, 0, 0, o.r);
          og.addColorStop(0, '#ffffff');
          og.addColorStop(0.35, o.color);
          og.addColorStop(1, '#090910');
          ctx.fillStyle = og;
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, o.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Faceted specular ring
          ctx.strokeStyle = 'rgba(255,255,255,0.3)';
          ctx.beginPath();
          ctx.arc(0, 0, o.r * 0.55, 0, Math.PI * 1.2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Particles
      for (const p of s.particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Glowing Katana Swipe Trail
      if (s.trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 1; i < s.trail.length; i++) {
          const p0 = s.trail[i - 1];
          const p1 = s.trail[i];
          ctx.strokeStyle = `rgba(255, 42, 61, ${p1.life})`;
          ctx.lineWidth = Math.max(2, p1.life * 9);
          ctx.shadowColor = '#ff2a3d';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Popups
      for (const pop of s.popups) {
        ctx.globalAlpha = pop.life;
        ctx.fillStyle = pop.color;
        ctx.font = '900 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [onGameOver, onScoreUpdate]);

  const sliceAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = sim.current;
    if (!s.running || !s.slicing) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * s.w;
    const y = ((e.clientY - rect.top) / rect.height) * s.h;

    s.trail.push({ x, y, life: 1 });
    if (s.trail.length > 16) s.trail.shift();

    for (let i = s.orbs.length - 1; i >= 0; i--) {
      const o = s.orbs[i];
      if (!o.sliced && Math.hypot(x - o.x, y - o.y) < o.r + 12) {
        o.sliced = true;
        if (o.isBomb) {
          sounds.playExplosion();
          s.running = false;
          setRunning(false);
          onGameOver({
            score: s.score,
            reason: `Sliced a crimson bomb! Finished with ${s.slicedTotal} clean cuts.`,
            stats: [{ label: 'Clean Slices', value: s.slicedTotal }],
          });
          return;
        }
        sounds.playBrickBreak();
        s.slicedTotal += 1;
        const pts = o.kind === 'diamond' ? 50 : 20;
        s.score += pts;
        setScore(s.score);
        onScoreUpdate?.(s.score);
        s.popups.push({ x: o.x, y: o.y, text: `+${pts}`, life: 1, color: o.color });
        for (let k = 0; k < 14; k++) {
          s.particles.push({
            x: o.x,
            y: o.y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 1,
            color: o.color,
          });
        }
      }
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-lg mx-auto select-none gap-2.5">
      <div className="w-full flex items-center justify-between px-4 py-2 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div className="text-xs font-bold text-white">
          Score: <span className="font-mono text-amber-400 text-base">{score}</span>
        </div>
        <div className="text-[11px] font-bold text-red-400">Swipe Orbs • Dodge Mines</div>
        <div className="flex items-center gap-1 text-xs font-bold text-slate-300">
          {Array.from({ length: Math.max(0, lives) }).map((_, i) => (
            <Heart key={i} className="w-3.5 h-3.5 text-[#ff2a3d] fill-[#ff2a3d]" />
          ))}
        </div>
      </div>

      <div className="relative w-full aspect-[460/440] rounded-2xl overflow-hidden arena-frame touch-none">
        <canvas
          ref={canvasRef}
          width={460}
          height={440}
          onPointerDown={e => {
            sim.current.slicing = true;
            sliceAt(e);
          }}
          onPointerMove={sliceAt}
          onPointerUp={() => (sim.current.slicing = false)}
          onPointerLeave={() => (sim.current.slicing = false)}
          className="w-full h-full block cursor-crosshair"
        />
        {!running && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-4 text-center">
            <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-1">Blade Rush</h3>
            <p className="text-xs text-slate-300 max-w-xs mb-4">
              Swipe across the glass arena to cleave glossy energy orbs &amp; crystal cores. Never slice a spiked mine.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-red-600/40 cursor-pointer"
            >
              Unsheathe Blade
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
