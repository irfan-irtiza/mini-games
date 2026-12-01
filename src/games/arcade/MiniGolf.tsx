import React, { useEffect, useRef, useState } from 'react';
import { Flag, RotateCcw } from 'lucide-react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  moving?: { axis: 'x' | 'y'; amp: number; speed: number; base: number };
}

interface Course {
  name: string;
  par: number;
  start: { x: number; y: number };
  hole: { x: number; y: number };
  walls: Obstacle[];
  sand?: { x: number; y: number; r: number };
}

const W = 380;
const H = 480;
const BALL_R = 8.5;
const HOLE_R = 13.5;

const COURSES: Course[] = [
  {
    name: 'Straight Fairway',
    par: 2,
    start: { x: 190, y: 410 },
    hole: { x: 190, y: 85 },
    walls: [
      { x: 105, y: 235, w: 70, h: 16 },
      { x: 205, y: 235, w: 70, h: 16 },
    ],
  },
  {
    name: 'Crimson Bank',
    par: 3,
    start: { x: 95, y: 415 },
    hole: { x: 285, y: 85 },
    walls: [
      { x: 30, y: 250, w: 210, h: 18 },
      { x: 145, y: 150, w: 205, h: 18 },
    ],
    sand: { x: 290, y: 340, r: 36 },
  },
  {
    name: 'Moving Gate',
    par: 3,
    start: { x: 190, y: 420 },
    hole: { x: 190, y: 78 },
    walls: [
      { x: 135, y: 240, w: 110, h: 16, moving: { axis: 'x', amp: 85, speed: 1.9, base: 135 } },
      { x: 30, y: 145, w: 115, h: 16 },
      { x: 235, y: 145, w: 115, h: 16 },
    ],
  },
  {
    name: 'Twin Pillars',
    par: 3,
    start: { x: 85, y: 420 },
    hole: { x: 295, y: 90 },
    walls: [
      { x: 145, y: 295, w: 22, h: 115 },
      { x: 215, y: 115, w: 22, h: 130 },
    ],
    sand: { x: 190, y: 220, r: 38 },
  },
  {
    name: 'Slalom Run',
    par: 4,
    start: { x: 295, y: 420 },
    hole: { x: 85, y: 82 },
    walls: [
      { x: 120, y: 330, w: 230, h: 16 },
      { x: 30, y: 235, w: 220, h: 16 },
      { x: 130, y: 145, w: 220, h: 16 },
    ],
  },
  {
    name: 'Championship Gate',
    par: 4,
    start: { x: 190, y: 428 },
    hole: { x: 190, y: 72 },
    walls: [
      { x: 140, y: 310, w: 100, h: 16, moving: { axis: 'x', amp: 90, speed: 2.3, base: 140 } },
      { x: 140, y: 175, w: 100, h: 16, moving: { axis: 'x', amp: -90, speed: 2.5, base: 140 } },
    ],
    sand: { x: 190, y: 242, r: 34 },
  },
];

export const MiniGolf: React.FC<GameProps> = ({ players, onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [holeIdx, setHoleIdx] = useState(0);
  const [strokes, setStrokes] = useState(0);
  const [totalStrokes, setTotalStrokes] = useState(0);
  const [callout, setCallout] = useState('Drag back from the ball to putt');

  const holeTimerRef = useRef<number | null>(null);
  const simRef = useRef({
    holeIdx: 0,
    bx: COURSES[0].start.x,
    by: COURSES[0].start.y,
    vx: 0,
    vy: 0,
    strokes: 0,
    totalStrokes: 0,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragX: 0,
    dragY: 0,
    sunk: false,
    sunkScale: 1,
    t: 0,
    over: false,
  });

  const loadCourse = (idx: number) => {
    if (holeTimerRef.current) {
      window.clearTimeout(holeTimerRef.current);
      holeTimerRef.current = null;
    }
    const c = COURSES[idx];
    const s = simRef.current;
    s.holeIdx = idx;
    s.bx = c.start.x;
    s.by = c.start.y;
    s.vx = 0;
    s.vy = 0;
    s.strokes = 0;
    s.sunk = false;
    s.sunkScale = 1;
    s.dragging = false;
    setHoleIdx(idx);
    setStrokes(0);
    setCallout(`Hole ${idx + 1} · ${c.name} (Par ${c.par})`);
  };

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
      s.t += dt;
      const course = COURSES[s.holeIdx];

      // Compute current dynamic wall positions
      const activeWalls = course.walls.map(w => {
        if (!w.moving) return w;
        const offset = Math.sin(s.t * w.moving.speed) * w.moving.amp;
        return {
          ...w,
          x: w.moving.axis === 'x' ? w.moving.base + offset : w.x,
          y: w.moving.axis === 'y' ? w.moving.base + offset : w.y,
        };
      });

      // Physics sub-steps for crisp collisions
      if (!s.sunk && !s.over) {
        const sub = 4;
        const subDt = dt / sub;
        for (let k = 0; k < sub; k++) {
          s.bx += s.vx * subDt;
          s.by += s.vy * subDt;

          // Outer course rails (padding 26)
          const pad = 26;
          if (s.bx - BALL_R < pad) {
            s.bx = pad + BALL_R;
            s.vx = Math.abs(s.vx) * 0.84;
            sounds.playMove();
          } else if (s.bx + BALL_R > W - pad) {
            s.bx = W - pad - BALL_R;
            s.vx = -Math.abs(s.vx) * 0.84;
            sounds.playMove();
          }
          if (s.by - BALL_R < pad) {
            s.by = pad + BALL_R;
            s.vy = Math.abs(s.vy) * 0.84;
            sounds.playMove();
          } else if (s.by + BALL_R > H - pad) {
            s.by = H - pad - BALL_R;
            s.vy = -Math.abs(s.vy) * 0.84;
            sounds.playMove();
          }

          // Obstacle AABB bounce (with deep-overlap ejection for moving gates)
          for (const w of activeWalls) {
            const closestX = Math.max(w.x, Math.min(s.bx, w.x + w.w));
            const closestY = Math.max(w.y, Math.min(s.by, w.y + w.h));
            const dx = s.bx - closestX;
            const dy = s.by - closestY;
            const distSq = dx * dx + dy * dy;
            if (distSq < BALL_R * BALL_R) {
              let nx = 0;
              let ny = 0;
              if (distSq < 0.001) {
                // Ball center inside moving wall: push out via nearest edge
                const leftPen = s.bx - w.x;
                const rightPen = w.x + w.w - s.bx;
                const topPen = s.by - w.y;
                const botPen = w.y + w.h - s.by;
                const minPen = Math.min(leftPen, rightPen, topPen, botPen);
                if (minPen === leftPen) { nx = -1; s.bx = w.x - BALL_R - 1; }
                else if (minPen === rightPen) { nx = 1; s.bx = w.x + w.w + BALL_R + 1; }
                else if (minPen === topPen) { ny = -1; s.by = w.y - BALL_R - 1; }
                else { ny = 1; s.by = w.y + w.h + BALL_R + 1; }
              } else {
                const dist = Math.sqrt(distSq);
                nx = dx / dist;
                ny = dy / dist;
                s.bx = closestX + nx * (BALL_R + 0.5);
                s.by = closestY + ny * (BALL_R + 0.5);
              }
              const dot = s.vx * nx + s.vy * ny;
              if (dot < 0) {
                s.vx = (s.vx - 2 * dot * nx) * 0.82;
                s.vy = (s.vy - 2 * dot * ny) * 0.82;
                sounds.playMove();
              }
            }
          }
        }

        // Sand friction vs green friction
        const inSand =
          course.sand && Math.hypot(s.bx - course.sand.x, s.by - course.sand.y) < course.sand.r;
        const drag = Math.pow(inSand ? 0.08 : 0.34, dt);
        s.vx *= drag;
        s.vy *= drag;
        if (Math.hypot(s.vx, s.vy) < 7) {
          s.vx = 0;
          s.vy = 0;
        }

        // Cup capture check
        const holeDist = Math.hypot(s.bx - course.hole.x, s.by - course.hole.y);
        const speed = Math.hypot(s.vx, s.vy);
        if (holeDist < HOLE_R && speed < 320) {
          s.sunk = true;
          s.vx = 0;
          s.vy = 0;
          s.bx = course.hole.x;
          s.by = course.hole.y;
          sounds.playScore();

          const diff = s.strokes - course.par;
          const label =
            s.strokes === 1
              ? 'HOLE IN ONE'
              : diff <= -2
              ? 'EAGLE'
              : diff === -1
              ? 'BIRDIE'
              : diff === 0
              ? 'PAR'
              : `+${diff} BOGEY`;
          setCallout(`${label} (${s.strokes} strokes)`);

          const nextTotal = s.totalStrokes + s.strokes;
          s.totalStrokes = nextTotal;
          setTotalStrokes(nextTotal);

          const totalParSoFar = COURSES.slice(0, s.holeIdx + 1).reduce((a, c) => a + c.par, 0);
          const scorePts = Math.max(100, 1000 - (nextTotal - totalParSoFar) * 90);
          onScoreUpdate?.(scorePts);

          holeTimerRef.current = window.setTimeout(() => {
            holeTimerRef.current = null;
            if (s.holeIdx + 1 < COURSES.length) {
              loadCourse(s.holeIdx + 1);
            } else {
              s.over = true;
              const fullPar = COURSES.reduce((a, c) => a + c.par, 0);
              const finalScore = Math.max(150, 1200 - (nextTotal - fullPar) * 100);
              sounds.playVictory();
              onGameOver({
                winnerId: players[0]?.id,
                winnerName: players[0]?.name,
                score: finalScore,
                reason: `Completed 6 holes in ${nextTotal} strokes (Course Par ${fullPar}).`,
              });
            }
          }, 950);
        }
      } else if (s.sunk) {
        s.sunkScale = Math.max(0.15, s.sunkScale - dt * 2.2);
      }

      // Draw course frame
      ctx.fillStyle = '#07090c';
      ctx.fillRect(0, 0, W, H);

      // Emerald fairway with mowing stripes
      const pad = 26;
      const gx = pad;
      const gy = pad;
      const gw = W - pad * 2;
      const gh = H - pad * 2;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(gx, gy, gw, gh, 20);
      ctx.clip();

      const stripes = 12;
      const sh = gh / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#114a2b' : '#145833';
        ctx.fillRect(gx, gy + i * sh, gw, sh + 1);
      }

      // Sand bunker
      if (course.sand) {
        ctx.fillStyle = '#b48a4c';
        ctx.beginPath();
        ctx.arc(course.sand.x, course.sand.y, course.sand.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,244,214,0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();

      // Course outer bezel
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(gx, gy, gw, gh, 20);
      ctx.stroke();

      // Obstacles
      activeWalls.forEach(w => {
        const wg = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
        wg.addColorStop(0, w.moving ? '#ff2a3d' : '#334155');
        wg.addColorStop(1, w.moving ? '#991b1b' : '#0f172a');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.roundRect(w.x, w.y, w.w, w.h, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });

      // Hole Cup + Flag Pin
      ctx.fillStyle = '#040608';
      ctx.beginPath();
      ctx.arc(course.hole.x, course.hole.y, HOLE_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Aim trajectory dotted line (slingshot pull relative to touch start — full power anywhere on screen!)
      if (s.dragging && Math.hypot(s.vx, s.vy) === 0) {
        const dx = s.dragStartX - s.dragX;
        const dy = s.dragStartY - s.dragY;
        const rawDist = Math.hypot(dx, dy);
        const dist = Math.min(130, rawDist);
        if (dist > 10) {
          const ux = dx / (rawDist || 1);
          const uy = dy / (rawDist || 1);
          const ratio = dist / 130;
          ctx.save();
          ctx.strokeStyle = ratio > 0.78 ? '#ff2a3d' : '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.moveTo(s.bx, s.by);
          ctx.lineTo(s.bx + ux * dist * 1.35, s.by + uy * dist * 1.35);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Golf Ball
      const r = BALL_R * s.sunkScale;
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(s.bx + 2, s.by + 3, r, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();

      const bg = ctx.createRadialGradient(s.bx - 3, s.by - 3, 1, s.bx, s.by, r);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.7, '#e2e8f0');
      bg.addColorStop(1, '#94a3b8');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(s.bx, s.by, r, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      if (holeTimerRef.current) window.clearTimeout(holeTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toPt = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const r = c.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * W,
      y: ((clientY - r.top) / r.height) * H,
    };
  };

  const releasePutt = () => {
    const s = simRef.current;
    if (!s.dragging) return;
    s.dragging = false;
    const dx = s.dragStartX - s.dragX;
    const dy = s.dragStartY - s.dragY;
    const rawDist = Math.hypot(dx, dy);
    const dist = Math.min(130, rawDist);
    if (dist < 10) return;
    const ux = dx / (rawDist || 1);
    const uy = dy / (rawDist || 1);
    const power = dist * 5.6;
    s.vx = ux * power;
    s.vy = uy * power;
    s.strokes += 1;
    setStrokes(s.strokes);
    sounds.playPaddleBounce();
  };

  const course = COURSES[holeIdx];

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3 select-none">
      <div className="w-full glass-surface rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flag className="w-4 h-4 text-[#ff2a3d]" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
              Hole {holeIdx + 1}/{COURSES.length}
            </div>
            <div className="text-xs font-extrabold text-white">{course.name}</div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-center">
          <div>
            <div className="text-[10px] uppercase text-slate-400 font-bold">Par</div>
            <div className="text-sm font-black font-mono text-slate-200">{course.par}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-400 font-bold">Strokes</div>
            <div className="text-sm font-black font-mono text-[#ff2a3d]">{strokes}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-400 font-bold">Total</div>
            <div className="text-sm font-black font-mono text-white">{totalStrokes}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            loadCourse(holeIdx);
          }}
          className="w-8 h-8 rounded-xl glass-btn flex items-center justify-center text-slate-300 cursor-pointer"
          title="Reset hole"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="arena-frame rounded-3xl p-2 w-full">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={e => {
            const s = simRef.current;
            if (s.sunk || s.over || Math.hypot(s.vx, s.vy) > 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const pt = toPt(e.clientX, e.clientY);
            s.dragging = true;
            s.dragStartX = pt.x;
            s.dragStartY = pt.y;
            s.dragX = pt.x;
            s.dragY = pt.y;
          }}
          onPointerMove={e => {
            if (!simRef.current.dragging) return;
            const pt = toPt(e.clientX, e.clientY);
            simRef.current.dragX = pt.x;
            simRef.current.dragY = pt.y;
          }}
          onPointerUp={releasePutt}
          onPointerCancel={releasePutt}
          className="w-full rounded-2xl touch-none cursor-crosshair block"
        />
      </div>

      <div className="glass-pill px-4 py-1.5 rounded-full text-xs font-semibold text-slate-200 text-center">
        {callout}
      </div>
    </div>
  );
};
