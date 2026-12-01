import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { setupHiDPICanvas, drawGlossyOrb, StudioFX } from '../../utils/graphics';

interface Pin {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ang: number;
  vang: number;
  standing: boolean;
  knockedThisRoll: boolean;
}

interface FrameRecord {
  r1: number | null;
  r2: number | null;
  score: number;
  label: string;
}

const W = 360;
const H = 480;
const LANE_L = 74;
const LANE_R = 286;
const BALL_R = 14;
const PIN_R = 7.5;
const TOTAL_FRAMES = 5;

function createPinRack(): Pin[] {
  const pins: Pin[] = [];
  const startY = 126;
  const rowGap = 20;
  const colGap = 24;
  let id = 0;
  for (let row = 0; row < 4; row++) {
    const count = row + 1;
    const y = startY - row * rowGap;
    const rowW = (count - 1) * colGap;
    for (let c = 0; c < count; c++) {
      pins.push({
        id: id++,
        x: W / 2 - rowW / 2 + c * colGap,
        y,
        vx: 0,
        vy: 0,
        ang: 0,
        vang: 0,
        standing: true,
        knockedThisRoll: false,
      });
    }
  }
  return pins;
}

export const BowlingPro: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [frameIdx, setFrameIdx] = useState(0);
  const [rollInFrame, setRollInFrame] = useState<1 | 2>(1);
  const [totalScore, setTotalScore] = useState(0);
  const [callout, setCallout] = useState('Drag from ball upward to bowl with spin');
  const [frames, setFrames] = useState<FrameRecord[]>(() =>
    Array.from({ length: TOTAL_FRAMES }, () => ({ r1: null, r2: null, score: 0, label: '' }))
  );

  const simRef = useRef({
    bx: W / 2,
    by: 416,
    vx: 0,
    vy: 0,
    spin: 0,
    rolling: false,
    settleTimer: 0,
    dragging: false,
    dragStart: { x: W / 2, y: 416 },
    dragCur: { x: W / 2, y: 416 },
    pins: createPinRack(),
    frameIdx: 0,
    roll: 1 as 1 | 2,
    r1Pins: 0,
    strikes: 0,
    spares: 0,
    totalScore: 0,
    frames: Array.from({ length: TOTAL_FRAMES }, () => ({
      r1: null as number | null,
      r2: null as number | null,
      score: 0,
      label: '',
    })),
    over: false,
    fx: new StudioFX(),
    trail: [] as { x: number; y: number }[],
    startTime: Date.now(),
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;
    let lastT = performance.now();

    const finishRoll = () => {
      const s = simRef.current;
      const downNow = s.pins.filter(p => !p.standing && p.knockedThisRoll).length;
      s.pins.forEach(p => {
        p.knockedThisRoll = false;
      });
      const totalDownInRack = s.pins.filter(p => !p.standing).length;
      const fi = s.frameIdx;

      if (s.roll === 1) {
        s.r1Pins = downNow;
        if (totalDownInRack === 10) {
          // STRIKE!
          const pts = 20;
          s.strikes++;
          s.totalScore += pts;
          s.frames[fi] = { r1: 10, r2: null, score: pts, label: 'X' };
          setFrames([...s.frames]);
          setTotalScore(s.totalScore);
          onScoreUpdate?.(s.totalScore);
          setCallout('STRIKE! +20 pts');
          s.fx.burst(W / 2, 110, '#facc15', 26, 260, 'spark');
          s.fx.shockwave(W / 2, 110, '#ff2a3d', 16);
          s.fx.shake(8, 0.24);
          sounds.playVictory();
          advanceFrame();
        } else {
          s.frames[fi] = { r1: downNow, r2: null, score: downNow, label: downNow === 0 ? '-' : `${downNow}` };
          setFrames([...s.frames]);
          s.roll = 2;
          setRollInFrame(2);
          setCallout(downNow === 0 ? 'Gutter — go for the Spare!' : `${downNow} pins down — Roll 2 for Spare!`);
          resetBallOnly();
        }
      } else {
        const totalInFrame = s.r1Pins + downNow;
        const isSpare = totalInFrame >= 10;
        const pts = isSpare ? 15 : totalInFrame;
        if (isSpare) {
          s.spares++;
          sounds.playScore();
          s.fx.burst(W / 2, 110, '#38bdf8', 22, 220, 'spark');
          setCallout('SPARE! +15 pts');
        } else {
          setCallout(`Frame cleared: ${pts} pins`);
        }
        s.totalScore += pts;
        s.frames[fi] = {
          r1: s.r1Pins,
          r2: downNow,
          score: pts,
          label: isSpare ? '/' : `${pts}`,
        };
        setFrames([...s.frames]);
        setTotalScore(s.totalScore);
        onScoreUpdate?.(s.totalScore);
        advanceFrame();
      }
    };

    const resetBallOnly = () => {
      const s = simRef.current;
      s.bx = W / 2;
      s.by = 416;
      s.vx = 0;
      s.vy = 0;
      s.spin = 0;
      s.rolling = false;
      s.settleTimer = 0;
      s.trail = [];
      // Remove already-knocked pins cleanly before Roll 2
      s.pins = s.pins.filter(p => p.standing);
    };

    const advanceFrame = () => {
      const s = simRef.current;
      if (s.frameIdx + 1 >= TOTAL_FRAMES) {
        s.over = true;
        const elapsed = Math.max(1, Math.round((Date.now() - s.startTime) / 1000));
        window.setTimeout(() => {
          onGameOver({
            winnerName: s.totalScore >= 65 ? 'Lane Champion' : 'Bowler',
            score: s.totalScore,
            timeSeconds: elapsed,
            reason: `Finished ${TOTAL_FRAMES} frames with ${s.totalScore} points!`,
            stats: [
              { label: 'Total Score', value: s.totalScore },
              { label: 'Strikes', value: s.strikes },
              { label: 'Spares', value: s.spares },
            ],
          });
        }, 700);
        return;
      }
      s.frameIdx++;
      s.roll = 1;
      s.r1Pins = 0;
      s.pins = createPinRack();
      s.bx = W / 2;
      s.by = 416;
      s.vx = 0;
      s.vy = 0;
      s.spin = 0;
      s.rolling = false;
      s.settleTimer = 0;
      s.trail = [];
      setFrameIdx(s.frameIdx);
      setRollInFrame(1);
    };

    const step = (now: number) => {
      const dt = Math.min(0.033, (now - lastT) / 1000);
      lastT = now;
      const s = simRef.current;
      s.fx.update(dt);

      if (s.rolling && !s.over) {
        s.vx += s.spin * dt;
        s.bx += s.vx * dt;
        s.by += s.vy * dt;
        s.trail.push({ x: s.bx, y: s.by });
        if (s.trail.length > 18) s.trail.shift();

        // Gutter bounds
        if (s.bx - BALL_R < LANE_L) {
          s.bx = LANE_L + BALL_R * 0.4;
          s.vx = 0;
          s.spin = 0;
        } else if (s.bx + BALL_R > LANE_R) {
          s.bx = LANE_R - BALL_R * 0.4;
          s.vx = 0;
          s.spin = 0;
        }

        // Ball -> Pin collisions
        for (const p of s.pins) {
          if (!p.standing) continue;
          const dx = p.x - s.bx;
          const dy = p.y - s.by;
          const dist = Math.hypot(dx, dy);
          if (dist < BALL_R + PIN_R) {
            const nx = dx / (dist || 1);
            const ny = dy / (dist || 1);
            p.standing = false;
            p.knockedThisRoll = true;
            const impact = Math.max(220, Math.hypot(s.vx, s.vy) * 0.65);
            p.vx = nx * impact + (Math.random() - 0.5) * 80;
            p.vy = ny * impact - 90;
            p.vang = (Math.random() - 0.5) * 14;
            s.fx.burst(p.x, p.y, '#ff2a3d', 8, 140, 'spark');
            s.fx.shake(3.5, 0.1);
            sounds.playCapture();
          }
        }

        // Pin -> Pin chain scatter collisions
        for (let i = 0; i < s.pins.length; i++) {
          const a = s.pins[i];
          if (a.standing) continue;
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.vx *= Math.pow(0.95, dt * 60);
          a.vy *= Math.pow(0.95, dt * 60);
          a.ang += a.vang * dt;

          for (let j = 0; j < s.pins.length; j++) {
            if (i === j) continue;
            const b = s.pins[j];
            if (!b.standing) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy);
            if (dist < PIN_R * 2.5 && Math.hypot(a.vx, a.vy) > 45) {
              const nx = dx / (dist || 1);
              const ny = dy / (dist || 1);
              b.standing = false;
              b.knockedThisRoll = true;
              b.vx = nx * 195 + a.vx * 0.4;
              b.vy = ny * 195 + a.vy * 0.4;
              b.vang = (Math.random() - 0.5) * 12;
              s.fx.burst(b.x, b.y, '#fbbf24', 5, 110, 'spark');
              sounds.playMove();
            }
          }
        }

        if (s.by < 36) {
          s.settleTimer += dt;
          if (s.settleTimer > 0.68) {
            finishRoll();
          }
        }
      }

      // Render HiDPI Scene
      const ctx = setupHiDPICanvas(canvas, W, H);
      if (ctx) {
        ctx.save();
        s.fx.applyShake(ctx);

        // Dark nocturnal alley backdrop
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#07080e');
        bg.addColorStop(1, '#040408');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Gutters
        ctx.fillStyle = '#0c0d14';
        ctx.fillRect(LANE_L - 22, 24, 22, H - 24);
        ctx.fillRect(LANE_R, 24, 22, H - 24);

        // Polished Maple/Obsidian Studio Wood Lane
        const laneGrad = ctx.createLinearGradient(LANE_L, 0, LANE_R, 0);
        laneGrad.addColorStop(0, '#2a1c14');
        laneGrad.addColorStop(0.22, '#3d281b');
        laneGrad.addColorStop(0.5, '#4b3120');
        laneGrad.addColorStop(0.78, '#3d281b');
        laneGrad.addColorStop(1, '#2a1c14');
        ctx.fillStyle = laneGrad;
        ctx.fillRect(LANE_L, 28, LANE_R - LANE_L, H - 28);

        // Oil Sheen Specular Reflection down center
        const oilSheen = ctx.createLinearGradient(0, 30, 0, H);
        oilSheen.addColorStop(0, 'rgba(255,42,61,0.16)');
        oilSheen.addColorStop(0.45, 'rgba(255,255,255,0.09)');
        oilSheen.addColorStop(1, 'rgba(0,0,0,0.22)');
        ctx.fillStyle = oilSheen;
        ctx.fillRect(LANE_L, 28, LANE_R - LANE_L, H - 28);

        // Fine Wood Plank Seams
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.lineWidth = 1;
        for (let x = LANE_L + 18; x < LANE_R; x += 18) {
          ctx.beginPath();
          ctx.moveTo(x, 28);
          ctx.lineTo(x, H);
          ctx.stroke();
        }

        // Neon Rail Trim
        ctx.strokeStyle = 'rgba(255,42,61,0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(LANE_L, 28);
        ctx.lineTo(LANE_L, H);
        ctx.moveTo(LANE_R, 28);
        ctx.lineTo(LANE_R, H);
        ctx.stroke();

        // Pin Deck Backstop & Neon Arch
        ctx.fillStyle = '#090910';
        ctx.fillRect(LANE_L - 22, 0, LANE_R - LANE_L + 44, 42);
        ctx.strokeStyle = '#ff2a3d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(LANE_L - 18, 42);
        ctx.lineTo(LANE_R + 18, 42);
        ctx.stroke();

        // Lane Aiming Chevrons
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        for (let i = -2; i <= 2; i++) {
          const cx = W / 2 + i * 28;
          const cy = 328 - Math.abs(i) * 10;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 8);
          ctx.lineTo(cx + 5, cy + 4);
          ctx.lineTo(cx - 5, cy + 4);
          ctx.closePath();
          ctx.fill();
        }

        // Foul Line
        ctx.strokeStyle = 'rgba(255,42,61,0.45)';
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(LANE_L, 388);
        ctx.lineTo(LANE_R, 388);
        ctx.stroke();
        ctx.setLineDash([]);

        // Draw Pins (3D specular bowling pins with crimson neck rings)
        for (const p of s.pins) {
          ctx.save();
          ctx.translate(p.x, p.y);
          if (!p.standing) {
            ctx.rotate(p.ang);
            ctx.globalAlpha = 0.65;
          }
          // Contact shadow
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.beginPath();
          ctx.ellipse(2, 4, PIN_R + 1, PIN_R * 0.7, 0, 0, Math.PI * 2);
          ctx.fill();

          drawGlossyOrb(ctx, 0, 0, PIN_R, '#ffffff', '#e2e8f0', '#64748b');
          // Crimson Collar Ring
          ctx.strokeStyle = '#ff2a3d';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, PIN_R * 0.55, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Ball Motion Trail
        for (let i = 0; i < s.trail.length; i++) {
          const t = i / s.trail.length;
          const pt = s.trail[i];
          ctx.fillStyle = `rgba(255,42,61,${t * 0.28})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, BALL_R * (0.45 + t * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }

        // Drag Aim Trajectory Guide
        if (s.dragging && !s.rolling) {
          const dx = s.dragCur.x - s.dragStart.x;
          const dy = Math.min(-35, s.dragCur.y - s.dragStart.y);
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.moveTo(s.bx, s.by);
          ctx.lineTo(s.bx + dx * 1.15, Math.max(90, s.by + dy * 1.65));
          ctx.stroke();
          ctx.restore();
        }

        // Bowling Ball (3D Shaded Crimson Obsidian Pearl)
        if (s.by > 32) {
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.beginPath();
          ctx.ellipse(s.bx + 3, s.by + 5, BALL_R, BALL_R * 0.75, 0, 0, Math.PI * 2);
          ctx.fill();

          drawGlossyOrb(ctx, s.bx, s.by, BALL_R, '#ff7a87', '#e11d48', '#4c0519', 'rgba(255,42,61,0.55)');
          // Finger holes
          ctx.fillStyle = 'rgba(10,4,8,0.7)';
          ctx.beginPath();
          ctx.arc(s.bx - 3, s.by - 2, 1.9, 0, Math.PI * 2);
          ctx.arc(s.bx + 3, s.by - 2, 1.9, 0, Math.PI * 2);
          ctx.arc(s.bx, s.by + 3, 2.2, 0, Math.PI * 2);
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

  const toLocal = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (s.rolling || s.over) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toLocal(e);
    s.bx = Math.max(LANE_L + BALL_R + 6, Math.min(LANE_R - BALL_R - 6, pt.x));
    s.dragging = true;
    s.dragStart = pt;
    s.dragCur = pt;
    sounds.playClick();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (!s.dragging || s.rolling) return;
    const pt = toLocal(e);
    s.dragCur = pt;
    // Allow horizontal pre-aim adjustment when finger hasn't swiped up far
    if (s.dragStart.y - pt.y < 18) {
      s.bx = Math.max(LANE_L + BALL_R + 6, Math.min(LANE_R - BALL_R - 6, pt.x));
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (!s.dragging || s.rolling) return;
    s.dragging = false;
    const pt = toLocal(e);
    const dx = pt.x - s.dragStart.x;
    const dy = pt.y - s.dragStart.y;
    // Require deliberate upward swipe (-dy >= 24) so players can reposition horizontally without wasting a roll
    if (-dy < 24) {
      setCallout('Swipe upward to bowl!');
      return;
    }
    const swipePower = Math.max(120, Math.min(280, -dy * 2.1));
    s.vx = Math.max(-185, Math.min(185, dx * 1.45));
    s.vy = -(360 + swipePower * 1.15);
    s.spin = -dx * 0.45;
    s.rolling = true;
    setCallout('Rolling down the lane...');
    sounds.playFlap();
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-3 select-none">
      {/* 5-Frame Scoreboard */}
      <div className="glass-surface rounded-2xl p-2.5 grid grid-cols-5 gap-1.5">
        {frames.map((f, idx) => {
          const active = idx === frameIdx;
          return (
            <div
              key={idx}
              className={`rounded-xl px-1.5 py-1.5 text-center border ${
                active ? 'border-[#ff2a3d] bg-[#ff2a3d]/15' : 'border-white/10 bg-white/[0.03]'
              }`}
            >
              <div className="text-[9px] font-bold uppercase text-zinc-400">F{idx + 1}</div>
              <div className="text-sm font-black font-mono text-white mt-0.5">
                {f.label || (active ? `R${rollInFrame}` : '·')}
              </div>
            </div>
          );
        })}
      </div>

      {/* Arena Canvas */}
      <div className="arena-frame rounded-3xl p-2.5 flex flex-col items-center gap-2">
        <div className="w-full flex items-center justify-between px-2 text-xs font-semibold">
          <span className="text-zinc-300 truncate">{callout}</span>
          <span className="font-mono font-extrabold text-[#ff2a3d] shrink-0">Score {totalScore}</span>
        </div>
        <canvas
          ref={canvasRef}
          style={{ width: '100%', maxWidth: `${W}px`, aspectRatio: `${W} / ${H}`, touchAction: 'none' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          className="cursor-pointer"
        />
      </div>
    </div>
  );
};
