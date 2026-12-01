import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { RotateCcw, RotateCw, Flame, Crosshair, Shield } from 'lucide-react';

interface Asteroid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  size: 3 | 2 | 1;
  verts: number[];
  rot: number;
  rotSpeed: number;
}

export const AsteroidsBlitz: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const [running, setRunning] = useState(false);

  const controls = useRef({ left: false, right: false, thrust: false, fire: false });
  const gameRef = useRef({
    w: 520,
    h: 420,
    ship: { x: 260, y: 210, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 90 },
    bullets: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number }>,
    asteroids: [] as Asteroid[],
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
    score: 0,
    lives: 3,
    wave: 1,
    fireCooldown: 0,
    destroyed: 0,
    running: false,
  });

  const makeAsteroid = (x: number, y: number, size: 3 | 2 | 1, speedMult = 1): Asteroid => {
    const r = size === 3 ? 34 : size === 2 ? 21 : 12;
    const speed = (size === 3 ? 1.3 : size === 2 ? 2.1 : 3.0) * speedMult;
    const ang = Math.random() * Math.PI * 2;
    const verts = Array.from({ length: 10 }, () => 0.72 + Math.random() * 0.45);
    return {
      x,
      y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      r,
      size,
      verts,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.04,
    };
  };

  const spawnWave = (waveNum: number) => {
    const s = gameRef.current;
    const count = Math.min(9, 3 + waveNum);
    const list: Asteroid[] = [];
    for (let i = 0; i < count; i++) {
      let ax = Math.random() * s.w;
      let ay = Math.random() * s.h;
      if (Math.hypot(ax - s.ship.x, ay - s.ship.y) < 120) {
        ax = (ax + 200) % s.w;
      }
      list.push(makeAsteroid(ax, ay, 3, 1 + (waveNum - 1) * 0.12));
    }
    s.asteroids = list;
  };

  const startGame = () => {
    sounds.playClick();
    const s = gameRef.current;
    s.ship = { x: s.w / 2, y: s.h / 2, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 100 };
    s.bullets = [];
    s.particles = [];
    s.score = 0;
    s.lives = 3;
    s.wave = 1;
    s.destroyed = 0;
    s.running = true;
    spawnWave(1);
    setScore(0);
    setLives(3);
    setWave(1);
    setRunning(true);
    onScoreUpdate?.(0);
  };

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') controls.current.left = true;
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') controls.current.right = true;
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') controls.current.thrust = true;
      if (e.key === ' ') {
        e.preventDefault();
        controls.current.fire = true;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') controls.current.left = false;
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') controls.current.right = false;
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') controls.current.thrust = false;
      if (e.key === ' ') controls.current.fire = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const stars = Array.from({ length: 45 }, () => ({
      x: Math.random() * 520,
      y: Math.random() * 420,
      s: Math.random() * 1.6 + 0.5,
    }));

    const loop = () => {
      const s = gameRef.current;
      const c = controls.current;

      if (s.running) {
        if (c.left) s.ship.angle -= 0.075;
        if (c.right) s.ship.angle += 0.075;
        if (c.thrust) {
          s.ship.vx += Math.cos(s.ship.angle) * 0.19;
          s.ship.vy += Math.sin(s.ship.angle) * 0.19;
          // Thruster particles
          s.particles.push({
            x: s.ship.x - Math.cos(s.ship.angle) * 14,
            y: s.ship.y - Math.sin(s.ship.angle) * 14,
            vx: -Math.cos(s.ship.angle) * 2.5 + (Math.random() - 0.5),
            vy: -Math.sin(s.ship.angle) * 2.5 + (Math.random() - 0.5),
            life: 0.7,
            color: '#ff2a3d',
          });
        }

        s.ship.vx *= 0.985;
        s.ship.vy *= 0.985;
        s.ship.x = (s.ship.x + s.ship.vx + s.w) % s.w;
        s.ship.y = (s.ship.y + s.ship.vy + s.h) % s.h;
        if (s.ship.invuln > 0) s.ship.invuln--;

        if (s.fireCooldown > 0) s.fireCooldown--;
        if (c.fire && s.fireCooldown <= 0) {
          s.bullets.push({
            x: s.ship.x + Math.cos(s.ship.angle) * 16,
            y: s.ship.y + Math.sin(s.ship.angle) * 16,
            vx: Math.cos(s.ship.angle) * 8 + s.ship.vx * 0.3,
            vy: Math.sin(s.ship.angle) * 8 + s.ship.vy * 0.3,
            life: 48,
          });
          s.fireCooldown = 11;
          sounds.playArcadeBlip(true);
        }

        // Update bullets
        for (let i = s.bullets.length - 1; i >= 0; i--) {
          const b = s.bullets[i];
          b.x = (b.x + b.vx + s.w) % s.w;
          b.y = (b.y + b.vy + s.h) % s.h;
          b.life--;
          if (b.life <= 0) s.bullets.splice(i, 1);
        }

        // Update asteroids & check collisions
        for (let i = s.asteroids.length - 1; i >= 0; i--) {
          const a = s.asteroids[i];
          a.x = (a.x + a.vx + s.w) % s.w;
          a.y = (a.y + a.vy + s.h) % s.h;
          a.rot += a.rotSpeed;

          // Bullet hits asteroid
          let hit = false;
          for (let j = s.bullets.length - 1; j >= 0; j--) {
            const b = s.bullets[j];
            if (Math.hypot(b.x - a.x, b.y - a.y) < a.r) {
              s.bullets.splice(j, 1);
              hit = true;
              break;
            }
          }

          if (hit) {
            sounds.playExplosion();
            s.destroyed += 1;
            const pts = a.size === 3 ? 25 : a.size === 2 ? 50 : 100;
            s.score += pts;
            setScore(s.score);
            onScoreUpdate?.(s.score);

            for (let k = 0; k < 12; k++) {
              s.particles.push({
                x: a.x,
                y: a.y,
                vx: (Math.random() - 0.5) * 5,
                vy: (Math.random() - 0.5) * 5,
                life: 1,
                color: k % 2 === 0 ? '#ff2a3d' : '#facc15',
              });
            }

            if (a.size > 1) {
              const nextSize = (a.size - 1) as 2 | 1;
              s.asteroids.push(makeAsteroid(a.x, a.y, nextSize));
              s.asteroids.push(makeAsteroid(a.x, a.y, nextSize));
            }
            s.asteroids.splice(i, 1);
            continue;
          }

          // Ship collision
          if (s.ship.invuln === 0 && Math.hypot(s.ship.x - a.x, s.ship.y - a.y) < a.r + 10) {
            sounds.playExplosion();
            s.lives -= 1;
            setLives(s.lives);
            for (let k = 0; k < 18; k++) {
              s.particles.push({
                x: s.ship.x,
                y: s.ship.y,
                vx: (Math.random() - 0.5) * 6,
                vy: (Math.random() - 0.5) * 6,
                life: 1,
                color: '#ff2a3d',
              });
            }

            if (s.lives <= 0) {
              s.running = false;
              setRunning(false);
              sounds.playDefeat();
              onGameOver({
                score: s.score,
                reason: `Hull destroyed on Wave ${s.wave} after blasting ${s.destroyed} space rocks!`,
                stats: [
                  { label: 'Wave Reached', value: `Wave ${s.wave}` },
                  { label: 'Asteroids Blasted', value: s.destroyed },
                ],
              });
              break;
            } else {
              s.ship = { x: s.w / 2, y: s.h / 2, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 120 };
            }
          }
        }

        // Next wave!
        if (s.running && s.asteroids.length === 0) {
          s.wave += 1;
          s.score += 200;
          setWave(s.wave);
          setScore(s.score);
          onScoreUpdate?.(s.score);
          sounds.playScore();
          spawnWave(s.wave);
        }

        // Particles
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.035;
          if (p.life <= 0) s.particles.splice(i, 1);
        }
      }

      // === RENDER ===
      ctx.fillStyle = '#040408';
      ctx.fillRect(0, 0, s.w, s.h);

      // Stars
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      stars.forEach(st => {
        ctx.fillRect(st.x, st.y, st.s, st.s);
      });

      // Asteroids
      for (const a of s.asteroids) {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.rot);
        ctx.strokeStyle = a.size === 3 ? '#ff2a3d' : a.size === 2 ? '#f97316' : '#facc15';
        ctx.fillStyle = 'rgba(255, 42, 61, 0.08)';
        ctx.lineWidth = 2;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        a.verts.forEach((v, idx) => {
          const ang = (idx / a.verts.length) * Math.PI * 2;
          const px = Math.cos(ang) * a.r * v;
          const py = Math.sin(ang) * a.r * v;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Bullets
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#e0f2fe';
      for (const b of s.bullets) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ship
      if (s.running && (s.ship.invuln === 0 || Math.floor(s.ship.invuln / 6) % 2 === 0)) {
        ctx.save();
        ctx.translate(s.ship.x, s.ship.y);
        ctx.rotate(s.ship.angle);
        ctx.strokeStyle = '#ffffff';
        ctx.fillStyle = '#181826';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = '#ff2a3d';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-12, -10);
        ctx.lineTo(-7, 0);
        ctx.lineTo(-12, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const p of s.particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [onGameOver, onScoreUpdate]);

  return (
    <div className="flex flex-col items-center w-full max-w-xl mx-auto select-none gap-2.5">
      {/* HUD */}
      <div className="w-full flex items-center justify-between px-4 py-2 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div className="text-xs font-bold text-white">
          Score: <span className="font-mono text-amber-400 text-sm">{score}</span>
        </div>
        <div className="text-xs font-black uppercase text-red-400">Wave {wave}</div>
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
          <span>Hull</span>
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.max(0, lives) }).map((_, i) => (
              <Shield key={i} className="w-3.5 h-3.5 text-[#ff2a3d] fill-[#ff2a3d]/30" />
            ))}
          </div>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative w-full aspect-[520/420] rounded-2xl overflow-hidden arena-frame">
        <canvas ref={canvasRef} width={520} height={420} className="w-full h-full block" />
        {!running && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-4 text-center">
            <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-1">Asteroids Blitz</h3>
            <p className="text-xs text-slate-300 max-w-xs mb-4">
              Pilot your vector interceptor, fracture splitting asteroids, and survive endless deep-space waves.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-red-600/40 cursor-pointer"
            >
              Launch Ship
            </button>
          </div>
        )}
      </div>

      {/* Mobile / Touch Flight Controls */}
      <div className="w-full grid grid-cols-4 gap-2">
        <button
          onPointerDown={() => (controls.current.left = true)}
          onPointerUp={() => (controls.current.left = false)}
          onPointerLeave={() => (controls.current.left = false)}
          className="py-3 rounded-xl glass-pill active:bg-red-600 font-bold text-white text-xs flex items-center justify-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> LEFT
        </button>
        <button
          onPointerDown={() => (controls.current.right = true)}
          onPointerUp={() => (controls.current.right = false)}
          onPointerLeave={() => (controls.current.right = false)}
          className="py-3 rounded-xl glass-pill active:bg-red-600 font-bold text-white text-xs flex items-center justify-center gap-1 cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" /> RIGHT
        </button>
        <button
          onPointerDown={() => (controls.current.thrust = true)}
          onPointerUp={() => (controls.current.thrust = false)}
          onPointerLeave={() => (controls.current.thrust = false)}
          className="py-3 rounded-xl bg-amber-950/50 active:bg-amber-600 border border-amber-500/35 font-bold text-amber-300 text-xs flex items-center justify-center gap-1 cursor-pointer"
        >
          <Flame className="w-3.5 h-3.5" /> THRUST
        </button>
        <button
          onPointerDown={() => (controls.current.fire = true)}
          onPointerUp={() => (controls.current.fire = false)}
          onPointerLeave={() => (controls.current.fire = false)}
          className="py-3 rounded-xl bg-[#ff2a3d] active:bg-red-500 font-bold text-white text-xs flex items-center justify-center gap-1 shadow-md shadow-red-600/30 cursor-pointer"
        >
          <Crosshair className="w-3.5 h-3.5" /> FIRE
        </button>
      </div>
    </div>
  );
};
