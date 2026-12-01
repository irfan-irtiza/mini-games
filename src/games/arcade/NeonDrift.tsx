import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Gauge, Zap } from 'lucide-react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

interface TrafficCar {
  lane: number;
  y: number;
  h: number;
  color: string;
  isBoost?: boolean;
}

const W = 360;
const H = 480;
const LANES = [84, 180, 276];

export const NeonDrift: React.FC<GameProps> = ({ players, onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(140);
  const [started, setStarted] = useState(false);

  const simRef = useRef({
    lane: 1,
    carX: LANES[1],
    cars: [] as TrafficCar[],
    roadOffset: 0,
    speed: 310,
    scoreFloat: 0,
    score: 0,
    lastSpeedKmh: 149,
    spawnTimer: 0.6,
    boostFlash: 0,
    started: false,
    over: false,
  });

  const shiftLane = (dir: -1 | 1) => {
    const s = simRef.current;
    if (!s.started) {
      s.started = true;
      setStarted(true);
    }
    if (s.over) return;
    const next = Math.max(0, Math.min(2, s.lane + dir));
    if (next !== s.lane) {
      s.lane = next;
      sounds.playClick();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        if (e.key === 'ArrowLeft') e.preventDefault();
        shiftLane(-1);
      }
      if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        if (e.key === 'ArrowRight') e.preventDefault();
        shiftLane(1);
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

    let animId = 0;
    let last = performance.now();

    const drawCar = (x: number, y: number, h: number, color: string, isPlayer: boolean) => {
      const w = 44;
      ctx.save();
      ctx.translate(x, y);

      // Underglow
      ctx.shadowColor = isPlayer ? '#ff2a3d' : color;
      ctx.shadowBlur = isPlayer ? 18 : 10;

      // Chassis
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 11);
      ctx.fill();

      ctx.shadowBlur = 0;
      // Windshield
      ctx.fillStyle = '#09090d';
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 6, isPlayer ? -h / 2 + 14 : -h / 2 + 18, w - 12, h * 0.34, 5);
      ctx.fill();

      // Headlights / Taillights
      ctx.fillStyle = isPlayer ? '#fef08a' : '#ff2a3d';
      ctx.fillRect(-w / 2 + 6, isPlayer ? -h / 2 + 2 : h / 2 - 5, 9, 4);
      ctx.fillRect(w / 2 - 15, isPlayer ? -h / 2 + 2 : h / 2 - 5, 9, 4);

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const s = simRef.current;

      // Smooth lane steering
      s.carX += (LANES[s.lane] - s.carX) * Math.min(1, dt * 16);

      if (s.started && !s.over) {
        s.speed = Math.min(680, s.speed + dt * 10);
        s.roadOffset = (s.roadOffset + s.speed * dt) % 48;
        s.scoreFloat += dt * s.speed * 0.14;
        const intScore = Math.floor(s.scoreFloat);
        if (intScore !== s.score) {
          s.score = intScore;
          setScore(intScore);
          onScoreUpdate?.(intScore);
        }
        const kmh = Math.round(s.speed * 0.48);
        if (kmh !== s.lastSpeedKmh) {
          s.lastSpeedKmh = kmh;
          setSpeedKmh(kmh);
        }

        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          const lane = Math.floor(Math.random() * 3);
          const isBoost = Math.random() < 0.16;
          const colors = ['#38bdf8', '#a855f7', '#eab308', '#10b981', '#64748b'];
          s.cars.push({
            lane,
            y: -60,
            h: isBoost ? 28 : 66 + Math.random() * 14,
            color: isBoost ? '#facc15' : colors[Math.floor(Math.random() * colors.length)],
            isBoost,
          });
          s.spawnTimer = Math.max(0.42, 1.05 - (s.speed - 310) * 0.0014);
        }

        for (let i = s.cars.length - 1; i >= 0; i--) {
          const c = s.cars[i];
          c.y += (c.isBoost ? s.speed * 0.92 : s.speed * 0.78) * dt;

          // Collision
          const dx = Math.abs(s.carX - LANES[c.lane]);
          const dy = Math.abs(390 - c.y);
          if (dx < 36 && dy < c.h / 2 + 30) {
            if (c.isBoost) {
              s.scoreFloat += 100;
              s.score = Math.floor(s.scoreFloat);
              setScore(s.score);
              onScoreUpdate?.(s.score);
              s.boostFlash = 0.6;
              sounds.playScore();
              s.cars.splice(i, 1);
              continue;
            } else {
              s.over = true;
              sounds.playExplosion();
              onGameOver({
                winnerId: s.score >= 500 ? players[0]?.id : undefined,
                winnerName: players[0]?.name,
                score: s.score,
                reason: `Highway crash at ${Math.round(s.speed * 0.48)} km/h — Distance score ${s.score}.`,
              });
              break;
            }
          }

          if (c.y > H + 80) s.cars.splice(i, 1);
        }
      }

      if (s.boostFlash > 0) s.boostFlash = Math.max(0, s.boostFlash - dt * 2.2);

      // Asphalt Highway
      ctx.fillStyle = '#07070c';
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#111118';
      ctx.fillRect(36, 0, W - 72, H);

      // Crimson road shoulders
      ctx.fillStyle = '#ff2a3d';
      ctx.fillRect(32, 0, 4, H);
      ctx.fillRect(W - 36, 0, 4, H);

      // Dashed lane dividers
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 3;
      ctx.setLineDash([24, 24]);
      ctx.lineDashOffset = -s.roadOffset;
      [132, 228].forEach(lx => {
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, H);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Traffic & Boost Orbs
      s.cars.forEach(c => {
        if (c.isBoost) {
          ctx.save();
          ctx.fillStyle = '#facc15';
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.arc(LANES[c.lane], c.y, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#09090b';
          ctx.font = '900 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('+', LANES[c.lane], c.y + 4);
          ctx.restore();
        } else {
          drawCar(LANES[c.lane], c.y, c.h, c.color, false);
        }
      });

      // Player Crimson Supercar
      drawCar(s.carX, 390, 72, '#ff2a3d', true);

      if (s.boostFlash > 0) {
        ctx.fillStyle = `rgba(250, 204, 21, ${s.boostFlash * 0.25})`;
        ctx.fillRect(0, 0, W, H);
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3 select-none">
      <div className="w-full glass-surface rounded-2xl px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#ff2a3d]" />
          <div>
            <div className="text-[10px] uppercase text-slate-400 font-bold">Score</div>
            <div className="text-base font-black font-mono text-white leading-none">{score}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Gauge className="w-4 h-4 text-amber-400" />
          <span className="text-base font-black font-mono text-amber-300">{speedKmh} km/h</span>
        </div>
      </div>

      <div className="arena-frame rounded-3xl p-2 w-full relative overflow-hidden">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={e => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = e.clientX - rect.left;
            shiftLane(relX < rect.width / 2 ? -1 : 1);
          }}
          className="w-full rounded-2xl touch-none cursor-pointer block"
        />

        {!started && (
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center rounded-3xl">
            <h3 className="text-2xl font-black text-white">Neon Drift</h3>
            <p className="text-xs text-slate-300 mt-1">
              Tap left or right (or Arrow keys) to weave through highway traffic.
            </p>
            <button
              type="button"
              onClick={() => {
                sounds.playScore();
                simRef.current.started = true;
                setStarted(true);
              }}
              className="mt-4 px-6 py-2.5 rounded-2xl glass-btn-crimson text-white font-extrabold text-xs uppercase tracking-wider cursor-pointer"
            >
              Start Engine
            </button>
          </div>
        )}
      </div>

      <div className="w-full grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onPointerDown={() => shiftLane(-1)}
          className="py-3 rounded-2xl glass-btn text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 text-[#ff2a3d]" />
          <span>Left</span>
        </button>
        <button
          type="button"
          onPointerDown={() => shiftLane(1)}
          className="py-3 rounded-2xl glass-btn text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>Right</span>
          <ChevronRight className="w-4 h-4 text-[#ff2a3d]" />
        </button>
      </div>
    </div>
  );
};
