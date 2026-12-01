import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

interface Slab {
  x: number;
  y: number;
  w: number;
  color: string;
}

interface FallingPiece {
  x: number;
  y: number;
  w: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
}

const W = 400;
const H = 500;
const SLAB_H = 26;

const getTierColor = (tier: number) => {
  const hue = (352 + tier * 9) % 360;
  return `hsl(${hue}, 88%, 55%)`;
};

export const StackTower: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [floors, setFloors] = useState(0);
  const [combo, setCombo] = useState(0);
  const [running, setRunning] = useState(false);

  const sim = useRef({
    stack: [] as Slab[],
    active: { x: 40, y: 400, w: 180, vx: 3.4, color: getTierColor(1) },
    falling: [] as FallingPiece[],
    shocks: [] as Array<{ x: number; y: number; w: number; life: number }>,
    cameraY: 0,
    floors: 0,
    combo: 0,
    perfectCount: 0,
    running: false,
  });

  const startGame = () => {
    sounds.playClick();
    const base: Slab = { x: W / 2 - 95, y: H - 55, w: 190, color: '#ff2a3d' };
    sim.current = {
      stack: [base],
      active: { x: 20, y: base.y - SLAB_H, w: 190, vx: 3.3, color: getTierColor(1) },
      falling: [],
      shocks: [],
      cameraY: 0,
      floors: 0,
      combo: 0,
      perfectCount: 0,
      running: true,
    };
    setFloors(0);
    setCombo(0);
    setRunning(true);
    onScoreUpdate?.(0);
  };

  const dropSlab = () => {
    const s = sim.current;
    if (!s.running) return;
    const prev = s.stack[s.stack.length - 1];
    const cur = s.active;
    const overlapLeft = Math.max(prev.x, cur.x);
    const overlapRight = Math.min(prev.x + prev.w, cur.x + cur.w);
    const overlapW = overlapRight - overlapLeft;

    if (overlapW <= 2) {
      // Missed completely!
      s.falling.push({
        x: cur.x,
        y: cur.y,
        w: cur.w,
        vx: cur.vx * 0.4,
        vy: 1,
        color: cur.color,
        alpha: 1,
      });
      s.running = false;
      setRunning(false);
      sounds.playDefeat();
      onGameOver({
        score: s.floors * 25 + s.perfectCount * 40,
        reason: `Tower reached ${s.floors} stories with ${s.perfectCount} razor-sharp perfect alignments!`,
        stats: [
          { label: 'Tower Height', value: `${s.floors} Floors` },
          { label: 'Perfect Drops', value: s.perfectCount },
        ],
      });
      return;
    }

    const isPerfect = Math.abs(cur.x - prev.x) <= 5.5;
    let placedX = overlapLeft;
    let placedW = overlapW;

    if (isPerfect) {
      placedX = prev.x;
      placedW = Math.min(200, prev.w + (s.combo >= 3 ? 6 : 0));
      s.combo += 1;
      s.perfectCount += 1;
      s.shocks.push({ x: placedX, y: cur.y, w: placedW, life: 1 });
      sounds.playScore();
    } else {
      s.combo = 0;
      const cutW = cur.w - overlapW;
      const cutX = cur.x < prev.x ? cur.x : overlapRight;
      s.falling.push({
        x: cutX,
        y: cur.y,
        w: cutW,
        vx: cur.x < prev.x ? -2.2 : 2.2,
        vy: -1.5,
        color: cur.color,
        alpha: 1,
      });
      sounds.playTileMerge();
    }

    s.stack.push({ x: placedX, y: cur.y, w: placedW, color: cur.color });
    s.floors += 1;
    setFloors(s.floors);
    setCombo(s.combo);
    onScoreUpdate?.(s.floors * 25 + s.perfectCount * 40);

    const nextSpeed = Math.min(7.6, 3.3 + s.floors * 0.14);
    const startFromLeft = s.floors % 2 === 1;
    s.active = {
      x: startFromLeft ? 10 : W - placedW - 10,
      y: cur.y - SLAB_H,
      w: placedW,
      vx: startFromLeft ? nextSpeed : -nextSpeed,
      color: getTierColor(s.floors + 1),
    };
  };

  const dropSlabRef = useRef(dropSlab);
  dropSlabRef.current = dropSlab;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        dropSlabRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const scale = dt * 60;
      const s = sim.current;
      if (s.running) {
        s.active.x += s.active.vx * scale;
        if (s.active.x <= 8) {
          s.active.x = 8;
          s.active.vx = Math.abs(s.active.vx);
        } else if (s.active.x + s.active.w >= W - 8) {
          s.active.x = W - 8 - s.active.w;
          s.active.vx = -Math.abs(s.active.vx);
        }
      }

      const targetCam = Math.max(0, 210 - s.active.y);
      s.cameraY += (targetCam - s.cameraY) * Math.min(1, 0.12 * scale);

      for (let i = s.falling.length - 1; i >= 0; i--) {
        const f = s.falling[i];
        f.x += f.vx * scale;
        f.y += f.vy * scale;
        f.vy += 0.42 * scale;
        f.alpha -= 0.025 * scale;
        if (f.alpha <= 0) s.falling.splice(i, 1);
      }

      for (let i = s.shocks.length - 1; i >= 0; i--) {
        s.shocks[i].life -= 0.045 * scale;
        if (s.shocks[i].life <= 0) s.shocks.splice(i, 1);
      }

      // === RENDER ===
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#05050a');
      bg.addColorStop(1, '#12070c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(0, s.cameraY);

      const drawSlab = (sl: Slab) => {
        ctx.fillStyle = sl.color;
        ctx.beginPath();
        ctx.roundRect(sl.x, sl.y, sl.w, SLAB_H - 2, 5);
        ctx.fill();
        // Top specular glass gleam
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(sl.x + 3, sl.y + 2, Math.max(0, sl.w - 6), 4);
      };

      s.stack.forEach(drawSlab);
      if (s.running) drawSlab(s.active);

      for (const f of s.falling) {
        ctx.globalAlpha = Math.max(0, f.alpha);
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.roundRect(f.x, f.y, f.w, SLAB_H - 2, 4);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const sh of s.shocks) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${sh.life})`;
        ctx.lineWidth = 3;
        const pad = (1 - sh.life) * 20;
        ctx.strokeRect(sh.x - pad, sh.y - pad * 0.4, sh.w + pad * 2, SLAB_H + pad * 0.8);
      }

      ctx.restore();
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div className="flex flex-col items-center w-full max-w-sm mx-auto select-none gap-2.5">
      <div className="w-full glass-panel rounded-2xl px-4 py-2.5 flex items-center justify-between">
        <div className="text-xs font-bold text-slate-300">
          Floors <span className="font-mono text-white text-lg ml-1">{floors}</span>
        </div>
        <div className="text-xs font-bold text-[#ff2a3d] font-mono">
          Perfect Streak: {combo}×
        </div>
      </div>

      <div className="relative w-full aspect-[4/5] max-h-[500px] rounded-2xl overflow-hidden arena-frame touch-none">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={dropSlab}
          className="w-full h-full block cursor-pointer"
        />
        {!running && (
          <div className="absolute inset-0 bg-black/82 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center">
            <h3 className="text-2xl font-extrabold text-white tracking-tight mb-1">Stack Tower</h3>
            <p className="text-xs text-slate-300 max-w-xs mb-5">
              Tap anywhere or press Space to drop each gliding slab cleanly. Overhangs slice away; perfect drops expand your streak.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-red-600/35 cursor-pointer"
            >
              Build Tower
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
