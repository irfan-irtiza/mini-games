import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  type: 'spike' | 'drone';
}

export const CyberRunner: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [speedMult, setSpeedMult] = useState('1.0×');
  const [running, setRunning] = useState(false);

  const sim = useRef({
    w: 560,
    h: 280,
    groundY: 228,
    player: { x: 74, y: 188, vy: 0, w: 30, h: 40, ducking: false, onGround: true },
    obstacles: [] as Obstacle[],
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
    speed: 5.5,
    dist: 0,
    dodged: 0,
    spawnCd: 55,
    gridOffset: 0,
    running: false,
  });

  const doJump = () => {
    const s = sim.current;
    if (!s.running) return;
    if (s.player.onGround) {
      s.player.vy = -11.4;
      s.player.onGround = false;
      s.player.ducking = false;
      sounds.playFlap();
      for (let i = 0; i < 6; i++) {
        s.particles.push({
          x: s.player.x + 15,
          y: s.groundY,
          vx: -Math.random() * 3,
          vy: -Math.random() * 2.5,
          life: 1,
          color: '#ff2a3d',
        });
      }
    }
  };

  const setDuck = (val: boolean) => {
    const s = sim.current;
    if (!s.running) return;
    s.player.ducking = val;
    if (val && !s.player.onGround) {
      s.player.vy = Math.max(s.player.vy, 9);
    }
  };

  const startGame = () => {
    sounds.playClick();
    const s = sim.current;
    s.player = { x: 74, y: s.groundY - 40, vy: 0, w: 30, h: 40, ducking: false, onGround: true };
    s.obstacles = [];
    s.particles = [];
    s.speed = 5.5;
    s.dist = 0;
    s.dodged = 0;
    s.spawnCd = 45;
    s.running = true;
    setScore(0);
    setSpeedMult('1.0×');
    setRunning(true);
    onScoreUpdate?.(0);
  };

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        doJump();
      }
      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        setDuck(true);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        setDuck(false);
      }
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

    const tick = () => {
      const s = sim.current;
      if (s.running) {
        s.speed = Math.min(12.5, 5.5 + s.dist * 0.0022);
        s.dist += s.speed * 0.16;
        s.gridOffset = (s.gridOffset + s.speed) % 40;

        const curScore = Math.floor(s.dist);
        if (curScore % 3 === 0) {
          setScore(curScore);
          setSpeedMult(`${(s.speed / 5.5).toFixed(1)}×`);
          onScoreUpdate?.(curScore);
        }

        // Player gravity & ducking hitbox
        const p = s.player;
        const targetH = p.ducking && p.onGround ? 22 : 40;
        p.h = targetH;
        p.vy += 0.62;
        p.y += p.vy;
        if (p.y + p.h >= s.groundY) {
          p.y = s.groundY - p.h;
          p.vy = 0;
          p.onGround = true;
        }

        // Spawn obstacles
        s.spawnCd--;
        if (s.spawnCd <= 0) {
          const isDrone = s.dist > 140 && Math.random() < 0.35;
          if (isDrone) {
            s.obstacles.push({ x: s.w + 20, y: s.groundY - 46, w: 36, h: 18, type: 'drone' });
          } else {
            const h = 28 + Math.random() * 20;
            const w = 18 + Math.random() * 16;
            s.obstacles.push({ x: s.w + 20, y: s.groundY - h, w, h, type: 'spike' });
          }
          s.spawnCd = Math.max(32, Math.floor(78 - s.speed * 3.2 + Math.random() * 26));
        }

        // Move & collide obstacles
        for (let i = s.obstacles.length - 1; i >= 0; i--) {
          const ob = s.obstacles[i];
          ob.x -= s.speed;

          // Forgiving AABB
          if (
            p.x + 4 < ob.x + ob.w - 4 &&
            p.x + p.w - 4 > ob.x + 4 &&
            p.y + 4 < ob.y + ob.h - 3 &&
            p.y + p.h - 3 > ob.y + 3
          ) {
            sounds.playExplosion();
            s.running = false;
            setRunning(false);
            const finalScore = Math.floor(s.dist);
            setScore(finalScore);
            onGameOver({
              score: finalScore,
              reason: `Collided with a ${ob.type === 'drone' ? 'laser drone' : 'crimson barrier'} after sprinting ${finalScore}m!`,
              stats: [
                { label: 'Distance', value: `${finalScore}m` },
                { label: 'Obstacles Cleared', value: s.dodged },
              ],
            });
            break;
          }

          if (ob.x + ob.w < 0) {
            s.obstacles.splice(i, 1);
            s.dodged += 1;
          }
        }

        for (let i = s.particles.length - 1; i >= 0; i--) {
          const pt = s.particles[i];
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.life -= 0.05;
          if (pt.life <= 0) s.particles.splice(i, 1);
        }
      }

      // === RENDER NEON SYNTHWAVE RUNNER ===
      const sky = ctx.createLinearGradient(0, 0, 0, s.h);
      sky.addColorStop(0, '#05050a');
      sky.addColorStop(0.75, '#13060c');
      sky.addColorStop(1, '#1e0810');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, s.w, s.h);

      // Crimson retro sun on horizon
      ctx.fillStyle = 'rgba(255, 42, 61, 0.16)';
      ctx.beginPath();
      ctx.arc(s.w - 90, s.groundY - 40, 56, 0, Math.PI * 2);
      ctx.fill();

      // Scrolling neon ground floor
      ctx.strokeStyle = '#ff2a3d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, s.groundY);
      ctx.lineTo(s.w, s.groundY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 42, 61, 0.25)';
      ctx.lineWidth = 1;
      for (let x = -s.gridOffset; x < s.w + 40; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, s.groundY);
        ctx.lineTo(x - 28, s.h);
        ctx.stroke();
      }

      // Obstacles
      for (const ob of s.obstacles) {
        ctx.save();
        ctx.shadowColor = ob.type === 'drone' ? '#38bdf8' : '#ff2a3d';
        ctx.shadowBlur = 10;
        if (ob.type === 'drone') {
          ctx.fillStyle = '#0ea5e9';
          ctx.beginPath();
          ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 6);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ob.x + 6, ob.y + 6, ob.w - 12, 4);
        } else {
          ctx.fillStyle = '#ff2a3d';
          ctx.beginPath();
          ctx.moveTo(ob.x, ob.y + ob.h);
          ctx.lineTo(ob.x + ob.w / 2, ob.y);
          ctx.lineTo(ob.x + ob.w, ob.y + ob.h);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Runner Cyber Avatar
      const p = s.player;
      ctx.save();
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      // Visor
      ctx.fillStyle = '#ff2a3d';
      ctx.fillRect(p.x + p.w - 11, p.y + 6, 9, 5);
      ctx.restore();

      // Particles
      for (const pt of s.particles) {
        ctx.globalAlpha = pt.life;
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 4, 4);
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [onGameOver, onScoreUpdate]);

  return (
    <div className="flex flex-col items-center w-full max-w-xl mx-auto select-none gap-2.5">
      <div className="w-full flex items-center justify-between px-4 py-2 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div className="text-xs font-bold text-white">
          Distance: <span className="font-mono text-amber-400 text-base">{score}m</span>
        </div>
        <div className="text-xs font-black text-red-400 font-mono">Speed: {speedMult}</div>
      </div>

      <div className="relative w-full aspect-[2/1] rounded-2xl overflow-hidden arena-frame touch-none">
        <canvas
          ref={canvasRef}
          width={560}
          height={280}
          onPointerDown={doJump}
          className="w-full h-full block cursor-pointer"
        />
        {!running && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
            <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-1">Cyber Runner</h3>
            <p className="text-xs text-slate-300 max-w-xs mb-4">
              Vault over crimson laser spikes and slide beneath hovering drones as the velocity accelerates!
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-red-600/40 cursor-pointer"
            >
              Start Sprint
            </button>
          </div>
        )}
      </div>

      <div className="w-full grid grid-cols-2 gap-3">
        <button
          onPointerDown={doJump}
          className="py-3.5 rounded-xl bg-[#ff2a3d] active:bg-red-500 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-red-600/30 cursor-pointer"
        >
          ▲ JUMP (Space / W)
        </button>
        <button
          onPointerDown={() => setDuck(true)}
          onPointerUp={() => setDuck(false)}
          onPointerLeave={() => setDuck(false)}
          className="py-3.5 rounded-xl bg-[#161622] active:bg-cyan-600 border border-white/15 text-white font-black text-xs uppercase tracking-wider cursor-pointer"
        >
          ▼ DUCK / SLIDE (S)
        </button>
      </div>
    </div>
  );
};
