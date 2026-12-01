import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Shield } from 'lucide-react';

interface FallingObj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: 'meteor' | 'star' | 'shield';
}

export const StarfallDodge: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [shieldActive, setShieldActive] = useState(false);
  const [running, setRunning] = useState(false);

  const keys = useRef({ left: false, right: false });
  const sim = useRef({
    w: 420,
    h: 520,
    shipX: 210,
    targetX: 210,
    shipY: 452,
    objs: [] as FallingObj[],
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
    score: 0,
    starsCollected: 0,
    shield: false,
    spawnCd: 20,
    frame: 0,
    running: false,
  });

  const startGame = () => {
    sounds.playClick();
    const s = sim.current;
    s.shipX = s.w / 2;
    s.targetX = s.w / 2;
    s.objs = [];
    s.particles = [];
    s.score = 0;
    s.starsCollected = 0;
    s.shield = false;
    s.spawnCd = 15;
    s.frame = 0;
    s.running = true;
    setScore(0);
    setShieldActive(false);
    setRunning(true);
    onScoreUpdate?.(0);
  };

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        if (e.key === 'ArrowLeft') e.preventDefault();
        keys.current.left = true;
      }
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        if (e.key === 'ArrowRight') e.preventDefault();
        keys.current.right = true;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keys.current.left = false;
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keys.current.right = false;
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
    let lastTime = performance.now();
    let scoreAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const scale = dt * 60;
      const s = sim.current;
      if (s.running) {
        scoreAccum += dt;
        if (scoreAccum >= 0.1) {
          const steps = Math.floor(scoreAccum / 0.1);
          scoreAccum -= steps * 0.1;
          s.score += steps * 2;
          setScore(s.score);
          onScoreUpdate?.(s.score);
        }

        if (keys.current.left) s.targetX -= 7 * scale;
        if (keys.current.right) s.targetX += 7 * scale;
        s.targetX = Math.max(20, Math.min(s.w - 20, s.targetX));
        s.shipX += (s.targetX - s.shipX) * Math.min(1, 0.32 * scale);

        // Spawn falling meteors, stars, shields
        s.spawnCd -= scale;
        if (s.spawnCd <= 0) {
          const r = Math.random();
          const kind: FallingObj['kind'] = r < 0.14 ? 'star' : r < 0.18 && !s.shield ? 'shield' : 'meteor';
          const speedBase = 3.2 + Math.min(5.5, s.score / 220);
          s.objs.push({
            x: 20 + Math.random() * (s.w - 40),
            y: -24,
            vx: (Math.random() - 0.5) * 1.4,
            vy: speedBase + Math.random() * 2.5,
            r: kind === 'meteor' ? 14 + Math.random() * 11 : 13,
            kind,
          });
          s.spawnCd = Math.max(9, 25 - s.score / 120);
        }

        for (let i = s.objs.length - 1; i >= 0; i--) {
          const o = s.objs[i];
          o.x += o.vx * scale;
          o.y += o.vy * scale;

          if (Math.hypot(o.x - s.shipX, o.y - s.shipY) < o.r + 14) {
            if (o.kind === 'star') {
              s.score += 50;
              s.starsCollected += 1;
              setScore(s.score);
              onScoreUpdate?.(s.score);
              sounds.playScore();
              for (let k = 0; k < 10; k++) {
                s.particles.push({
                  x: o.x,
                  y: o.y,
                  vx: (Math.random() - 0.5) * 6,
                  vy: (Math.random() - 0.5) * 6,
                  life: 1,
                  color: '#facc15',
                });
              }
              s.objs.splice(i, 1);
              continue;
            }
            if (o.kind === 'shield') {
              s.shield = true;
              setShieldActive(true);
              sounds.playTileMerge();
              s.objs.splice(i, 1);
              continue;
            }
            // Meteor impact!
            if (s.shield) {
              s.shield = false;
              setShieldActive(false);
              sounds.playPaddleBounce();
              for (let k = 0; k < 14; k++) {
                s.particles.push({
                  x: o.x,
                  y: o.y,
                  vx: (Math.random() - 0.5) * 7,
                  vy: (Math.random() - 0.5) * 7,
                  life: 1,
                  color: '#38bdf8',
                });
              }
              s.objs.splice(i, 1);
              continue;
            } else {
              sounds.playExplosion();
              s.running = false;
              setRunning(false);
              onGameOver({
                score: s.score,
                reason: `Struck by a blazing crimson meteor after collecting ${s.starsCollected} star cores!`,
                stats: [{ label: 'Star Cores', value: s.starsCollected }],
              });
              break;
            }
          }

          if (o.y > s.h + 30) s.objs.splice(i, 1);
        }

        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.x += p.vx * scale;
          p.y += p.vy * scale;
          p.life -= 0.04 * scale;
          if (p.life <= 0) s.particles.splice(i, 1);
        }
      }

      // === RENDER ===
      ctx.fillStyle = '#05050a';
      ctx.fillRect(0, 0, s.w, s.h);

      // Draw Falling Objects
      for (const o of s.objs) {
        ctx.save();
        if (o.kind === 'meteor') {
          ctx.shadowColor = '#ff2a3d';
          ctx.shadowBlur = 14;
          const mg = ctx.createRadialGradient(o.x - 4, o.y - 4, 2, o.x, o.y, o.r);
          mg.addColorStop(0, '#fca5a5');
          mg.addColorStop(0.5, '#ff2a3d');
          mg.addColorStop(1, '#7f1d1d');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.kind === 'star') {
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 16;
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          for (let pt = 0; pt < 5; pt++) {
            const a1 = (pt * 4 * Math.PI) / 5 - Math.PI / 2;
            const px = o.x + Math.cos(a1) * 12;
            const py = o.y + Math.sin(a1) * 12;
            if (pt === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 14;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(o.x, o.y, 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw Ship
      ctx.save();
      ctx.translate(s.shipX, s.shipY);
      if (s.shield) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(15, 14);
      ctx.lineTo(0, 8);
      ctx.lineTo(-15, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff2a3d';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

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

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!sim.current.running) return;
    if (e.type === 'pointerdown') {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    const rect = canvasRef.current!.getBoundingClientRect();
    sim.current.targetX = ((e.clientX - rect.left) / rect.width) * sim.current.w;
  };

  return (
    <div className="flex flex-col items-center w-full max-w-sm mx-auto select-none gap-2.5">
      <div className="w-full flex items-center justify-between px-4 py-2 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div className="text-xs font-bold text-white">
          Score: <span className="font-mono text-amber-400 text-base">{score}</span>
        </div>
        <div className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full border ${shieldActive ? 'bg-cyan-950/60 border-cyan-400 text-cyan-300' : 'bg-black/40 border-white/10 text-slate-500'}`}>
          <Shield className="w-3.5 h-3.5" />
          <span>{shieldActive ? 'SHIELD ONLINE' : 'NO SHIELD'}</span>
        </div>
      </div>

      <div className="relative w-full aspect-[420/520] max-h-[520px] rounded-2xl overflow-hidden arena-frame touch-none">
        <canvas
          ref={canvasRef}
          width={420}
          height={520}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          className="w-full h-full block cursor-crosshair"
        />
        {!running && (
          <div className="absolute inset-0 bg-black/82 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center">
            <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-1">Starfall Dodge</h3>
            <p className="text-xs text-slate-300 max-w-xs mb-4">
              Drag your starfighter to weave through meteor showers, collect Golden Star Cores (+50), and charge shields.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-red-600/40 cursor-pointer"
            >
              Enter Asteroid Belt
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
