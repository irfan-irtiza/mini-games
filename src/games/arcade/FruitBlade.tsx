import React, { useEffect, useRef, useState } from 'react';
import { Heart, Flame, Zap } from 'lucide-react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

type FruitKind = 'watermelon' | 'apple' | 'orange' | 'kiwi' | 'mango' | 'bomb';

interface FruitEntity {
  id: number;
  kind: FruitKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vRot: number;
  sliced: boolean;
}

interface SlicedHalf {
  kind: Exclude<FruitKind, 'bomb'>;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vRot: number;
  side: -1 | 1;
  alpha: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

const FRUIT_STYLE: Record<
  Exclude<FruitKind, 'bomb'>,
  { outer: string; inner: string; juice: string; seed: string; pts: number }
> = {
  watermelon: { outer: '#15803d', inner: '#f43f5e', juice: '#ff2a3d', seed: '#111827', pts: 15 },
  apple: { outer: '#dc2626', inner: '#fef3c7', juice: '#ef4444', seed: '#78350f', pts: 10 },
  orange: { outer: '#ea580c', inner: '#fb923c', juice: '#f97316', seed: '#fed7aa', pts: 12 },
  kiwi: { outer: '#78350f', inner: '#84cc16', juice: '#a3e635', seed: '#0f172a', pts: 14 },
  mango: { outer: '#f59e0b', inner: '#fde047', juice: '#facc15', seed: '#b45309', pts: 18 },
};

const W = 400;
const H = 480;

export const FruitBlade: React.FC<GameProps> = ({ players, onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [bestCombo, setBestCombo] = useState(0);
  const [started, setStarted] = useState(false);

  const stateRef = useRef({
    fruits: [] as FruitEntity[],
    halves: [] as SlicedHalf[],
    particles: [] as Particle[],
    floats: [] as FloatText[],
    trail: [] as TrailPoint[],
    score: 0,
    lives: 3,
    bestCombo: 0,
    nextId: 1,
    spawnTimer: 0.4,
    elapsed: 0,
    isPointerDown: false,
    lastPt: null as { x: number; y: number } | null,
    comboCount: 0,
    comboTimer: 0,
    flashAlpha: 0,
    over: false,
    started: false,
  });

  const endRun = (reason: string) => {
    const s = stateRef.current;
    if (s.over) return;
    s.over = true;
    sounds.playExplosion();
    onGameOver({
      winnerId: s.score >= 120 ? players[0]?.id : undefined,
      winnerName: players[0]?.name,
      score: s.score,
      reason,
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const spawnWave = () => {
      const s = stateRef.current;
      const count = Math.min(4, 1 + Math.floor(Math.random() * (2 + Math.min(2, s.elapsed / 25))));
      const kinds: Exclude<FruitKind, 'bomb'>[] = ['watermelon', 'apple', 'orange', 'kiwi', 'mango'];
      for (let i = 0; i < count; i++) {
        const isBomb = Math.random() < Math.min(0.24, 0.1 + s.elapsed * 0.0025);
        const kind: FruitKind = isBomb ? 'bomb' : kinds[Math.floor(Math.random() * kinds.length)];
        const x = 55 + Math.random() * (W - 110);
        const targetX = W * 0.25 + Math.random() * (W * 0.5);
        const vx = (targetX - x) * (0.75 + Math.random() * 0.4);
        const vy = -(540 + Math.random() * 140);
        s.fruits.push({
          id: s.nextId++,
          kind,
          x,
          y: H + 32,
          vx,
          vy,
          r: kind === 'watermelon' ? 30 : kind === 'bomb' ? 24 : 24 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 4.5,
          sliced: false,
        });
      }
    };

    const drawFruit = (f: FruitEntity) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);

      if (f.kind === 'bomb') {
        const grad = ctx.createRadialGradient(-7, -7, 3, 0, 0, f.r);
        grad.addColorStop(0, '#475569');
        grad.addColorStop(0.5, '#111827');
        grad.addColorStop(1, '#030712');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, f.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ff2a3d';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Danger X emblem
        ctx.strokeStyle = '#ff2a3d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-7, -7);
        ctx.lineTo(7, 7);
        ctx.moveTo(7, -7);
        ctx.lineTo(-7, 7);
        ctx.stroke();

        // Fuse + glowing spark
        ctx.strokeStyle = '#d4d4d8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -f.r);
        ctx.quadraticCurveTo(8, -f.r - 10, 14, -f.r - 6);
        ctx.stroke();

        const sparkR = 4 + Math.sin(performance.now() * 0.03) * 2;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(14, -f.r - 6, sparkR, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const st = FRUIT_STYLE[f.kind];
        // Outer skin
        const grad = ctx.createRadialGradient(-f.r * 0.3, -f.r * 0.3, 3, 0, 0, f.r);
        grad.addColorStop(0, st.inner);
        grad.addColorStop(0.35, st.outer);
        grad.addColorStop(1, '#09090b');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, f.r, 0, Math.PI * 2);
        ctx.fill();

        // Specular highlight
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.ellipse(-f.r * 0.32, -f.r * 0.32, f.r * 0.3, f.r * 0.16, -0.6, 0, Math.PI * 2);
        ctx.fill();

        // Leaf accent for apple/orange/mango
        if (f.kind === 'apple' || f.kind === 'orange' || f.kind === 'mango') {
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.ellipse(5, -f.r - 2, 7, 3.5, -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Watermelon stripes
        if (f.kind === 'watermelon') {
          ctx.strokeStyle = 'rgba(5,46,22,0.55)';
          ctx.lineWidth = 3;
          for (let k = -1; k <= 1; k++) {
            ctx.beginPath();
            ctx.arc(k * 9, 0, f.r * 0.72, -1.1, 1.1);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    };

    const drawHalf = (h: SlicedHalf) => {
      const st = FRUIT_STYLE[h.kind];
      ctx.save();
      ctx.globalAlpha = Math.max(0, h.alpha);
      ctx.translate(h.x, h.y);
      ctx.rotate(h.rot);

      ctx.beginPath();
      if (h.side === -1) {
        ctx.arc(0, 0, h.r, Math.PI * 0.5, Math.PI * 1.5);
      } else {
        ctx.arc(0, 0, h.r, -Math.PI * 0.5, Math.PI * 0.5);
      }
      ctx.closePath();
      ctx.fillStyle = st.outer;
      ctx.fill();

      ctx.beginPath();
      if (h.side === -1) {
        ctx.arc(0, 0, h.r * 0.82, Math.PI * 0.5, Math.PI * 1.5);
      } else {
        ctx.arc(0, 0, h.r * 0.82, -Math.PI * 0.5, Math.PI * 0.5);
      }
      ctx.closePath();
      ctx.fillStyle = st.inner;
      ctx.fill();

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;
      const s = stateRef.current;

      // Obsidian dojo backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#09070c');
      bg.addColorStop(0.55, '#12080d');
      bg.addColorStop(1, '#050507');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle dojo grid arcs
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      for (let r = 80; r <= 340; r += 80) {
        ctx.beginPath();
        ctx.arc(W / 2, H + 40, r, Math.PI, Math.PI * 2);
        ctx.stroke();
      }

      if (s.started && !s.over) {
        s.elapsed += dt;
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          spawnWave();
          s.spawnTimer = Math.max(0.75, 1.55 - s.elapsed * 0.012);
        }

        if (s.comboTimer > 0) {
          s.comboTimer -= dt;
          if (s.comboTimer <= 0) {
            if (s.comboCount >= 3) {
              const bonus = s.comboCount * 15;
              s.score += bonus;
              setScore(s.score);
              onScoreUpdate?.(s.score);
              if (s.comboCount > s.bestCombo) {
                s.bestCombo = s.comboCount;
                setBestCombo(s.bestCombo);
              }
              s.floats.push({
                x: W / 2,
                y: 120,
                text: `${s.comboCount}x BLITZ +${bonus}`,
                color: '#facc15',
                alpha: 1,
              });
              sounds.playScore();
            }
            s.comboCount = 0;
          }
        }
      }

      // Update fruits
      const g = 620;
      for (let i = s.fruits.length - 1; i >= 0; i--) {
        const f = s.fruits[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += g * dt;
        f.rot += f.vRot * dt;

        if (f.y > H + 70 && f.vy > 0) {
          if (!f.sliced && f.kind !== 'bomb' && !s.over) {
            s.lives -= 1;
            setLives(s.lives);
            sounds.playInvalid();
            s.flashAlpha = 0.45;
            if (s.lives <= 0) {
              endRun(`Missed 3 fruits — Final score ${s.score} with ${s.bestCombo}x best blitz.`);
            }
          }
          s.fruits.splice(i, 1);
        } else {
          drawFruit(f);
        }
      }

      // Update sliced halves
      for (let i = s.halves.length - 1; i >= 0; i--) {
        const h = s.halves[i];
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.vy += g * dt;
        h.rot += h.vRot * dt;
        h.alpha -= dt * 0.9;
        if (h.alpha <= 0 || h.y > H + 80) {
          s.halves.splice(i, 1);
        } else {
          drawHalf(h);
        }
      }

      // Update particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 460 * dt;
        p.alpha -= dt * 1.6;
        if (p.alpha <= 0) {
          s.particles.splice(i, 1);
        } else {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Blade trail
      for (let i = s.trail.length - 1; i >= 0; i--) {
        s.trail[i].life -= dt * 6.5;
        if (s.trail[i].life <= 0) s.trail.splice(i, 1);
      }
      if (s.trail.length >= 2) {
        for (let i = 1; i < s.trail.length; i++) {
          const p0 = s.trail[i - 1];
          const p1 = s.trail[i];
          ctx.save();
          ctx.strokeStyle = `rgba(255, 42, 61, ${p1.life * 0.9})`;
          ctx.lineWidth = Math.max(1.5, p1.life * 11);
          ctx.lineCap = 'round';
          ctx.shadowColor = '#ff2a3d';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 255, 255, ${p1.life * 0.95})`;
          ctx.lineWidth = Math.max(1, p1.life * 4);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Floating score text
      for (let i = s.floats.length - 1; i >= 0; i--) {
        const fl = s.floats[i];
        fl.y -= 42 * dt;
        fl.alpha -= dt * 1.2;
        if (fl.alpha <= 0) {
          s.floats.splice(i, 1);
        } else {
          ctx.save();
          ctx.globalAlpha = Math.max(0, fl.alpha);
          ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = fl.color;
          ctx.shadowColor = 'rgba(0,0,0,0.8)';
          ctx.shadowBlur = 6;
          ctx.fillText(fl.text, fl.x, fl.y);
          ctx.restore();
        }
      }

      // Screen damage flash
      if (s.flashAlpha > 0) {
        ctx.fillStyle = `rgba(255, 42, 61, ${s.flashAlpha})`;
        ctx.fillRect(0, 0, W, H);
        s.flashAlpha = Math.max(0, s.flashAlpha - dt * 1.8);
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  };

  const checkSlice = (pt: { x: number; y: number }) => {
    const s = stateRef.current;
    if (!s.started || s.over) return;

    s.trail.push({ x: pt.x, y: pt.y, life: 1 });
    if (s.trail.length > 22) s.trail.shift();

    for (let i = s.fruits.length - 1; i >= 0; i--) {
      const f = s.fruits[i];
      if (f.sliced) continue;
      const dist = Math.hypot(pt.x - f.x, pt.y - f.y);
      if (dist <= f.r + 12) {
        f.sliced = true;
        if (f.kind === 'bomb') {
          s.flashAlpha = 0.85;
          for (let k = 0; k < 24; k++) {
            const ang = Math.random() * Math.PI * 2;
            const sp = 100 + Math.random() * 260;
            s.particles.push({
              x: f.x,
              y: f.y,
              vx: Math.cos(ang) * sp,
              vy: Math.sin(ang) * sp,
              r: 3 + Math.random() * 4,
              color: k % 2 === 0 ? '#ff2a3d' : '#facc15',
              alpha: 1,
            });
          }
          s.fruits.splice(i, 1);
          endRun(`Sliced a spiked bomb! Final score: ${s.score}.`);
          return;
        }

        const st = FRUIT_STYLE[f.kind];
        sounds.playBrickBreak();
        s.score += st.pts;
        s.comboCount += 1;
        s.comboTimer = 0.28;
        setScore(s.score);
        onScoreUpdate?.(s.score);

        s.halves.push(
          {
            kind: f.kind,
            x: f.x - 6,
            y: f.y,
            vx: f.vx - 95,
            vy: f.vy - 40,
            r: f.r,
            rot: f.rot,
            vRot: -5.5,
            side: -1,
            alpha: 1,
          },
          {
            kind: f.kind,
            x: f.x + 6,
            y: f.y,
            vx: f.vx + 95,
            vy: f.vy - 40,
            r: f.r,
            rot: f.rot,
            vRot: 5.5,
            side: 1,
            alpha: 1,
          }
        );

        for (let k = 0; k < 14; k++) {
          const ang = Math.random() * Math.PI * 2;
          const sp = 70 + Math.random() * 190;
          s.particles.push({
            x: f.x,
            y: f.y,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp,
            r: 2.5 + Math.random() * 3.5,
            color: k % 3 === 0 ? '#ffffff' : st.juice,
            alpha: 1,
          });
        }

        s.floats.push({
          x: f.x,
          y: f.y - 10,
          text: `+${st.pts}`,
          color: '#ffffff',
          alpha: 1,
        });
        s.fruits.splice(i, 1);
      }
    }
  };

  const startPlay = () => {
    sounds.playScore();
    stateRef.current.started = true;
    setStarted(true);
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3 select-none">
      {/* HUD */}
      <div className="w-full glass-surface rounded-2xl px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#ff2a3d]" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Score</div>
            <div className="text-base font-black font-mono text-white leading-none">{score}</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Heart
              key={i}
              className={`w-4 h-4 transition-all ${
                i < lives ? 'text-[#ff2a3d] fill-[#ff2a3d] scale-100' : 'text-slate-700 scale-90'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <Flame className="w-4 h-4 text-amber-400" />
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Blitz</div>
            <div className="text-base font-black font-mono text-amber-300 leading-none">{bestCombo}x</div>
          </div>
        </div>
      </div>

      {/* Arena Canvas */}
      <div className="arena-frame rounded-3xl p-2 w-full relative overflow-hidden">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={e => {
            if (!stateRef.current.started) startPlay();
            stateRef.current.isPointerDown = true;
            const pt = toCanvasPoint(e.clientX, e.clientY);
            stateRef.current.lastPt = pt;
            checkSlice(pt);
          }}
          onPointerMove={e => {
            if (!stateRef.current.isPointerDown) return;
            const pt = toCanvasPoint(e.clientX, e.clientY);
            checkSlice(pt);
            stateRef.current.lastPt = pt;
          }}
          onPointerUp={() => {
            stateRef.current.isPointerDown = false;
            stateRef.current.lastPt = null;
          }}
          onPointerLeave={() => {
            stateRef.current.isPointerDown = false;
          }}
          className="w-full rounded-2xl touch-none cursor-crosshair block"
        />

        {!started && (
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center rounded-3xl">
            <h3 className="text-2xl font-black text-white tracking-tight">Fruit Blade</h3>
            <p className="text-xs text-slate-300 mt-1.5 max-w-[240px]">
              Swipe across arcing fruits to slice combos. Never touch the spiked crimson bombs.
            </p>
            <button
              type="button"
              onClick={startPlay}
              className="mt-4 px-6 py-2.5 rounded-2xl bg-gradient-to-b from-[#ff2a3d] to-[#d91e30] text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-red-600/40 cursor-pointer"
            >
              Draw Katana
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
