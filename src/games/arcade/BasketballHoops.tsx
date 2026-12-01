import React, { useEffect, useRef, useState } from 'react';
import { Flame, Timer, Trophy } from 'lucide-react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

const W = 380;
const H = 480;
const ROUND_SECS = 60;

const computeLaunchVelocity = (dx: number, dy: number) => ({
  vx: Math.max(-360, Math.min(360, dx * 2.5)),
  vy: Math.max(-920, Math.min(-520, dy * 3.8)),
});

export const BasketballHoops: React.FC<GameProps> = ({ players, onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECS);
  const [callout, setCallout] = useState('Swipe up from the ball to shoot');

  const simRef = useRef({
    bx: W / 2,
    by: 395,
    vx: 0,
    vy: 0,
    rot: 0,
    inFlight: false,
    scoredThisShot: false,
    hoopX: W / 2,
    hoopDir: 1,
    hoopY: 145,
    netWave: 0,
    dragging: false,
    dragStart: { x: W / 2, y: 395 },
    dragCur: { x: W / 2, y: 395 },
    score: 0,
    streak: 0,
    bestStreak: 0,
    timeLeft: ROUND_SECS,
    started: false,
    over: false,
  });

  const resetBall = () => {
    const s = simRef.current;
    s.bx = 95 + Math.random() * (W - 190);
    s.by = 398;
    s.vx = 0;
    s.vy = 0;
    s.inFlight = false;
    s.scoredThisShot = false;
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const s = simRef.current;
      if (!s.started || s.over) return;
      s.timeLeft = Math.max(0, s.timeLeft - 1);
      setTimeLeft(s.timeLeft);
      if (s.timeLeft <= 0) {
        s.over = true;
        sounds.playVictory();
        onGameOver({
          winnerId: s.score >= 12 ? players[0]?.id : undefined,
          winnerName: players[0]?.name,
          score: s.score,
          reason: `Scored ${s.score} points in ${ROUND_SECS}s (Best streak: ${s.bestStreak}).`,
        });
      }
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const s = simRef.current;

      if (s.netWave > 0) s.netWave = Math.max(0, s.netWave - dt * 2.4);

      // Move hoop once player scores 6+ points for dynamic challenge
      if (s.started && !s.over && s.score >= 6) {
        const speed = Math.min(130, 52 + s.score * 2.2);
        s.hoopX += s.hoopDir * speed * dt;
        if (s.hoopX < 92) {
          s.hoopX = 92;
          s.hoopDir = 1;
        } else if (s.hoopX > W - 92) {
          s.hoopX = W - 92;
          s.hoopDir = -1;
        }
      }

      if (s.inFlight) {
        const prevY = s.by;
        s.bx += s.vx * dt;
        s.by += s.vy * dt;
        s.vy += 880 * dt;
        s.rot += (s.vx * 0.015 + 4) * dt;

        // Rim edge collisions
        const rimL = s.hoopX - 30;
        const rimR = s.hoopX + 30;
        const rimY = s.hoopY;
        const ballR = 20;

        [rimL, rimR].forEach(rx => {
          const dx = s.bx - rx;
          const dy = s.by - rimY;
          const dist = Math.hypot(dx, dy);
          if (dist < ballR + 4 && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            s.bx = rx + nx * (ballR + 4.5);
            s.by = rimY + ny * (ballR + 4.5);
            const dot = s.vx * nx + s.vy * ny;
            if (dot < 0) {
              s.vx = (s.vx - 2 * dot * nx) * 0.68;
              s.vy = (s.vy - 2 * dot * ny) * 0.68;
              sounds.playMove();
            }
          }
        });

        // Score detection: ball falls through hoop plane
        if (
          !s.scoredThisShot &&
          s.vy > 0 &&
          prevY <= rimY &&
          s.by >= rimY &&
          s.bx > rimL + 6 &&
          s.bx < rimR - 6
        ) {
          s.scoredThisShot = true;
          s.netWave = 1;
          s.streak += 1;
          if (s.streak > s.bestStreak) s.bestStreak = s.streak;
          const isCleanSwish = Math.abs(s.bx - s.hoopX) < 11;
          const pts = (isCleanSwish ? 3 : 2) * (s.streak >= 3 ? 2 : 1);
          s.score += pts;
          setScore(s.score);
          setStreak(s.streak);
          onScoreUpdate?.(s.score);
          setCallout(
            s.streak >= 3
              ? `ON FIRE ${s.streak}x · +${pts} PTS`
              : isCleanSwish
              ? `CLEAN SWISH · +${pts}`
              : `BUCKET · +${pts}`
          );
          sounds.playScore();
        }

        // Reset when ball drops off bottom
        if (s.by > H + 40 || s.bx < -60 || s.bx > W + 60) {
          if (!s.scoredThisShot) {
            s.streak = 0;
            setStreak(0);
            setCallout('Missed — swipe smoothly toward the rim');
          }
          resetBall();
        }
      }

      // Arena court background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#07080e');
      bg.addColorStop(0.7, '#12090e');
      bg.addColorStop(1, '#1a1014');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Court floor perspective
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(0, 365, W, H - 365);
      ctx.strokeStyle = 'rgba(255,42,61,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W / 2, 365, 110, 0, Math.PI);
      ctx.stroke();

      // Acrylic Glass Backboard
      const bx = s.hoopX - 58;
      const by = s.hoopY - 62;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, 116, 72, 10);
      ctx.fill();
      ctx.stroke();

      // Inner crimson shooter square
      ctx.strokeStyle = '#ff2a3d';
      ctx.lineWidth = 2;
      ctx.strokeRect(s.hoopX - 22, s.hoopY - 34, 44, 32);

      // Net mesh
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i <= 6; i++) {
        const topX = s.hoopX - 28 + (i * 56) / 6;
        const botX = s.hoopX - 18 + (i * 36) / 6 + Math.sin(s.netWave * 14 + i) * s.netWave * 6;
        ctx.beginPath();
        ctx.moveTo(topX, s.hoopY);
        ctx.lineTo(botX, s.hoopY + 42);
        ctx.stroke();
      }

      // Rim
      ctx.strokeStyle = '#ff2a3d';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.hoopX - 31, s.hoopY);
      ctx.lineTo(s.hoopX + 31, s.hoopY);
      ctx.stroke();

      // Aim preview arc matches exact clamped shot physics when swipe is strong enough
      if (s.dragging && !s.inFlight) {
        const dx = s.dragCur.x - s.dragStart.x;
        const dy = s.dragCur.y - s.dragStart.y;
        if (dy <= -22) {
          const { vx: launchVx, vy: launchVy } = computeLaunchVelocity(dx, dy);
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          for (let step = 1; step <= 8; step++) {
            const ptT = step * 0.065;
            const px = s.bx + launchVx * ptT;
            const py = s.by + launchVy * ptT + 0.5 * 880 * ptT * ptT;
            ctx.beginPath();
            ctx.arc(px, py, 3.5 - step * 0.25, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Basketball
      const scale = s.inFlight ? Math.max(0.74, 1 - (398 - s.by) * 0.0008) : 1;
      const r = 24 * scale;
      ctx.save();
      ctx.translate(s.bx, s.by);
      ctx.rotate(s.rot);
      const ballGrad = ctx.createRadialGradient(-6, -6, 3, 0, 0, r);
      ballGrad.addColorStop(0, '#fb923c');
      ballGrad.addColorStop(0.65, '#ea580c');
      ballGrad.addColorStop(1, '#7c2d12');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(15,15,20,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.moveTo(0, -r);
      ctx.lineTo(0, r);
      ctx.stroke();
      ctx.restore();

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toPt = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c) return { x: W / 2, y: 395 };
    const r = c.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * W,
      y: ((clientY - r.top) / r.height) * H,
    };
  };

  const releaseShot = () => {
    const s = simRef.current;
    if (!s.dragging || s.inFlight || s.over) return;
    s.dragging = false;
    const dx = s.dragCur.x - s.dragStart.x;
    const dy = s.dragCur.y - s.dragStart.y;
    if (dy > -22) return;
    const { vx, vy } = computeLaunchVelocity(dx, dy);
    s.started = true;
    s.vx = vx;
    s.vy = vy;
    s.inFlight = true;
    sounds.playFlap();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3 select-none">
      <div className="w-full glass-surface rounded-2xl px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-[#ff2a3d]" />
          <div>
            <div className="text-[10px] uppercase text-slate-400 font-bold">Score</div>
            <div className="text-base font-black font-mono text-white leading-none">{score}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Timer className="w-4 h-4 text-sky-400" />
          <span className="text-base font-black font-mono text-white">{timeLeft}s</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Flame className="w-4 h-4 text-amber-400" />
          <span className="text-base font-black font-mono text-amber-300">{streak}x</span>
        </div>
      </div>

      <div className="arena-frame rounded-3xl p-2 w-full">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={e => {
            const s = simRef.current;
            if (s.inFlight || s.over) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            const pt = toPt(e.clientX, e.clientY);
            s.dragging = true;
            s.dragStart = pt;
            s.dragCur = pt;
          }}
          onPointerMove={e => {
            if (!simRef.current.dragging) return;
            simRef.current.dragCur = toPt(e.clientX, e.clientY);
          }}
          onPointerUp={releaseShot}
          onPointerCancel={releaseShot}
          className="w-full rounded-2xl touch-none cursor-grab block"
        />
      </div>

      <div className="glass-pill px-4 py-1.5 rounded-full text-xs font-semibold text-slate-200 text-center">
        {callout}
      </div>
    </div>
  );
};
