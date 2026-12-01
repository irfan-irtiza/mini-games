import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { setupHiDPICanvas, drawStudioBackdrop, drawGlossyOrb, StudioFX } from '../../utils/graphics';

const W = 360;
const H = 480;
const CX = W / 2;
const CY = 178;
const WHEEL_R = 68;
const KNIFE_LEN = 54;

function normalizeAngle(a: number): number {
  let r = a % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r;
}

function angleDiff(a: number, b: number): number {
  const d = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return Math.min(d, Math.PI * 2 - d);
}

export const KnifeHit: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stage, setStage] = useState(1);
  const [knivesLeft, setKnivesLeft] = useState(7);
  const [score, setScore] = useState(0);
  const [goldCount, setGoldCount] = useState(0);

  const simRef = useRef({
    stage: 1,
    wheelAngle: 0,
    wheelSpeed: 1.75,
    speedPhase: 0,
    embedded: [0.6, 3.2] as number[],
    cores: [1.9, 4.7] as number[],
    knivesLeft: 7,
    flying: false,
    flyY: 396,
    bounceFlash: 0,
    score: 0,
    gold: 0,
    over: false,
    fx: new StudioFX(),
    startTime: Date.now(),
  });

  const throwKnife = useCallback(() => {
    const s = simRef.current;
    if (s.over || s.flying || s.knivesLeft <= 0) return;
    s.flying = true;
    s.flyY = 396;
    sounds.playCardFlip();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        throwKnife();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [throwKnife]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;
    let lastT = performance.now();

    const setupNextStage = () => {
      const s = simRef.current;
      s.stage++;
      const totalForStage = Math.min(11, 6 + s.stage);
      s.knivesLeft = totalForStage;
      const preCount = Math.min(4, 1 + Math.floor(s.stage / 2));
      const pre: number[] = [];
      for (let i = 0; i < preCount; i++) {
        pre.push((Math.PI * 2 * i) / preCount + Math.random() * 0.4);
      }
      s.embedded = pre;
      s.cores = [Math.random() * Math.PI * 2, (Math.random() * Math.PI * 2 + 2.6) % (Math.PI * 2)];
      s.wheelSpeed = (1.6 + s.stage * 0.25) * (s.stage % 2 === 0 ? -1 : 1);
      setStage(s.stage);
      setKnivesLeft(s.knivesLeft);
      s.fx.burst(CX, CY, '#facc15', 28, 260, 'spark');
      s.fx.shockwave(CX, CY, '#ff2a3d', 20);
      s.fx.shake(7, 0.25);
      sounds.playVictory();
    };

    const drawDagger = (ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      // Blade
      const blade = ctx.createLinearGradient(-4, 0, 4, 0);
      blade.addColorStop(0, '#94a3b8');
      blade.addColorStop(0.5, '#ffffff');
      blade.addColorStop(1, '#64748b');
      ctx.fillStyle = blade;
      ctx.beginPath();
      ctx.moveTo(0, -KNIFE_LEN * 0.56);
      ctx.lineTo(4.5, -4);
      ctx.lineTo(-4.5, -4);
      ctx.closePath();
      ctx.fill();

      // Crimson Guard
      ctx.fillStyle = '#ff2a3d';
      ctx.fillRect(-7, -4, 14, 4);

      // Obsidian Grip
      ctx.fillStyle = '#181822';
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-3.2, 0, 6.4, 20, 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const step = (now: number) => {
      const dt = Math.min(0.033, (now - lastT) / 1000);
      lastT = now;
      const s = simRef.current;
      s.fx.update(dt);

      if (!s.over) {
        s.speedPhase += dt * (1.2 + s.stage * 0.15);
        const mod = s.stage >= 3 ? 0.55 + 0.65 * Math.sin(s.speedPhase) : 1;
        s.wheelAngle = normalizeAngle(s.wheelAngle + s.wheelSpeed * mod * dt);
        if (s.bounceFlash > 0) s.bounceFlash = Math.max(0, s.bounceFlash - dt * 5);

        if (s.flying) {
          s.flyY -= 1280 * dt;
          if (s.flyY <= CY + WHEEL_R + 12) {
            s.flying = false;
            // Impact angle relative to wheel's bottom (PI/2)
            const hitAngle = normalizeAngle(Math.PI / 2 - s.wheelAngle);

            // Check collision with existing embedded knives
            const collided = s.embedded.some(a => angleDiff(a, hitAngle) < 0.22);
            if (collided) {
              s.over = true;
              s.fx.burst(CX, CY + WHEEL_R, '#ff2a3d', 24, 240, 'spark');
              s.fx.shake(9, 0.3);
              sounds.playExplosion();
              const elapsed = Math.max(1, Math.round((Date.now() - s.startTime) / 1000));
              window.setTimeout(() => {
                onGameOver({
                  winnerName: s.stage >= 4 ? 'Blade Master' : undefined,
                  score: s.score,
                  timeSeconds: elapsed,
                  reason: `Steel clash on Stage ${s.stage} — scored ${s.score} points!`,
                  stats: [
                    { label: 'Final Score', value: s.score },
                    { label: 'Stage Reached', value: s.stage },
                    { label: 'Gold Cores', value: s.gold },
                  ],
                });
              }, 550);
            } else {
              // Embedded cleanly!
              s.embedded.push(hitAngle);
              s.knivesLeft--;
              setKnivesLeft(s.knivesLeft);
              s.bounceFlash = 1;
              let gain = 25;

              // Check gold cores hit
              for (let c = s.cores.length - 1; c >= 0; c--) {
                if (angleDiff(s.cores[c], hitAngle) < 0.28) {
                  s.cores.splice(c, 1);
                  s.gold++;
                  setGoldCount(s.gold);
                  gain += 75;
                  s.fx.burst(CX, CY + WHEEL_R + 8, '#facc15', 16, 190, 'spark');
                }
              }

              s.score += gain;
              setScore(s.score);
              onScoreUpdate?.(s.score);
              s.fx.burst(CX, CY + WHEEL_R, '#ffffff', 9, 140, 'spark');
              s.fx.shake(2.8, 0.08);
              sounds.playMove();

              if (s.knivesLeft <= 0) {
                s.score += 150;
                setScore(s.score);
                onScoreUpdate?.(s.score);
                setupNextStage();
              }
            }
          }
        }
      }

      const ctx = setupHiDPICanvas(canvas, W, H);
      if (ctx) {
        ctx.save();
        s.fx.applyShake(ctx);
        drawStudioBackdrop(ctx, W, H, '#f59e0b', 36);

        const bumpY = -s.bounceFlash * 7;

        // Embedded rotating knives
        for (const a of s.embedded) {
          const worldA = a + s.wheelAngle;
          const kx = CX + Math.cos(worldA) * (WHEEL_R + 18);
          const ky = CY + bumpY + Math.sin(worldA) * (WHEEL_R + 18);
          drawDagger(ctx, kx, ky, worldA - Math.PI / 2);
        }

        // Orbiting gold cores
        for (const c of s.cores) {
          const worldA = c + s.wheelAngle;
          const gx = CX + Math.cos(worldA) * (WHEEL_R + 14);
          const gy = CY + bumpY + Math.sin(worldA) * (WHEEL_R + 14);
          drawGlossyOrb(ctx, gx, gy, 8.5, '#fef08a', '#facc15', '#b45309', '#facc15');
        }

        // Rotating Obsidian-Gold Wheel
        ctx.save();
        ctx.translate(CX, CY + bumpY);
        ctx.rotate(s.wheelAngle);

        const wheelGrad = ctx.createRadialGradient(-16, -16, 8, 0, 0, WHEEL_R);
        wheelGrad.addColorStop(0, '#2a2234');
        wheelGrad.addColorStop(0.65, '#13111c');
        wheelGrad.addColorStop(1, '#08070d');
        ctx.fillStyle = wheelGrad;
        ctx.shadowColor = 'rgba(255,42,61,0.35)';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.arc(0, 0, WHEEL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Metallic Gold & Crimson Rim Rings
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, WHEEL_R - 2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255,42,61,0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, WHEEL_R * 0.62, 0, Math.PI * 2);
        ctx.stroke();

        // Geometric cross spokes
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const ang = (Math.PI / 2) * i;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 14, Math.sin(ang) * 14);
          ctx.lineTo(Math.cos(ang) * (WHEEL_R - 8), Math.sin(ang) * (WHEEL_R - 8));
          ctx.stroke();
        }

        // Center Hub Gem
        drawGlossyOrb(ctx, 0, 0, 14, '#ff7a87', '#ff2a3d', '#7f1d1d', '#ff2a3d');
        ctx.restore();

        // Active / Ready Dagger
        if (!s.over && s.knivesLeft > 0) {
          drawDagger(ctx, CX, s.flying ? s.flyY : 396, 0);
        }

        // Remaining Knives Indicators (left rail)
        for (let i = 0; i < s.knivesLeft; i++) {
          const iy = H - 30 - i * 16;
          ctx.fillStyle = i === 0 ? '#ff2a3d' : 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.roundRect(18, iy, 18, 5, 2.5);
          ctx.fill();
        }

        s.fx.draw(ctx);
        ctx.restore();
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [onGameOver, onScoreUpdate]);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-3 select-none">
      {/* HUD */}
      <div className="glass-surface rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Stage</div>
          <div className="text-base font-extrabold text-white font-mono">{stage}</div>
        </div>
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Blades</div>
          <div className="text-base font-extrabold text-cyan-400 font-mono">{knivesLeft}</div>
        </div>
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Gold</div>
          <div className="text-base font-extrabold text-amber-400 font-mono">{goldCount}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Score</div>
          <div className="text-base font-extrabold text-[#ff2a3d] font-mono">{score}</div>
        </div>
      </div>

      {/* Arena Canvas */}
      <div className="arena-frame rounded-3xl p-2.5 flex flex-col items-center gap-2">
        <canvas
          ref={canvasRef}
          style={{ width: '100%', maxWidth: `${W}px`, aspectRatio: `${W} / ${H}`, touchAction: 'none' }}
          onPointerDown={throwKnife}
          className="cursor-pointer"
        />
        <span className="text-[11px] font-semibold text-zinc-400">
          Tap anywhere or press Space to launch blades
        </span>
      </div>
    </div>
  );
};
