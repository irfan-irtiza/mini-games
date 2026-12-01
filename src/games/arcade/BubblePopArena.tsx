import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

const COLORS = ['#ff2a3d', '#38bdf8', '#facc15', '#10b981', '#a855f7'];
const COLS = 10;
const ROWS = 12;
const R = 19;
const W = COLS * R * 2 + R;
const H = 510;

export const BubblePopArena: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [shotsLeft, setShotsLeft] = useState(32);
  const [running, setRunning] = useState(false);

  const sim = useRef({
    grid: [] as (string | null)[][],
    aimAngle: -Math.PI / 2,
    aiming: false,
    curColor: COLORS[0],
    nextColor: COLORS[1],
    proj: null as { x: number; y: number; vx: number; vy: number; color: string } | null,
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
    score: 0,
    shotsLeft: 32,
    poppedTotal: 0,
    running: false,
  });

  const cellCenter = (r: number, c: number) => ({
    x: c * R * 2 + R + (r % 2 === 1 ? R : 0),
    y: r * (R * 1.78) + R + 10,
  });

  const startGame = () => {
    sounds.playClick();
    const grid: (string | null)[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < COLS - (r % 2); c++) {
        grid[r][c] = COLORS[Math.floor(Math.random() * COLORS.length)];
      }
    }
    sim.current = {
      grid,
      aimAngle: -Math.PI / 2,
      aiming: false,
      curColor: COLORS[Math.floor(Math.random() * COLORS.length)],
      nextColor: COLORS[Math.floor(Math.random() * COLORS.length)],
      proj: null,
      particles: [],
      score: 0,
      shotsLeft: 32,
      poppedTotal: 0,
      running: true,
    };
    setScore(0);
    setShotsLeft(32);
    setRunning(true);
    onScoreUpdate?.(0);
  };

  const getNeighbors = (r: number, c: number): [number, number][] => {
    const even = r % 2 === 0;
    const dirs = even
      ? [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]]
      : [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];
    return dirs
      .map(([dr, dc]) => [r + dr, c + dc] as [number, number])
      .filter(([nr, nc]) => nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS - (nr % 2));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const snapProjectile = () => {
      const s = sim.current;
      if (!s.proj) return;
      const p = s.proj;
      s.proj = null;

      // Find nearest empty grid slot
      let bestR = 0;
      let bestC = 0;
      let bestD = Infinity;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS - (r % 2); c++) {
          if (s.grid[r][c] !== null) continue;
          const ctr = cellCenter(r, c);
          const d = Math.hypot(ctr.x - p.x, ctr.y - p.y);
          if (d < bestD) {
            bestD = d;
            bestR = r;
            bestC = c;
          }
        }
      }
      s.grid[bestR][bestC] = p.color;

      // BFS matching color cluster
      const cluster: [number, number][] = [];
      const visited = new Set<string>([`${bestR},${bestC}`]);
      const q: [number, number][] = [[bestR, bestC]];
      while (q.length > 0) {
        const [cr, cc] = q.shift()!;
        cluster.push([cr, cc]);
        for (const [nr, nc] of getNeighbors(cr, cc)) {
          const k = `${nr},${nc}`;
          if (!visited.has(k) && s.grid[nr][nc] === p.color) {
            visited.add(k);
            q.push([nr, nc]);
          }
        }
      }

      if (cluster.length >= 3) {
        sounds.playScore();
        for (const [cr, cc] of cluster) {
          const ctr = cellCenter(cr, cc);
          for (let k = 0; k < 6; k++) {
            s.particles.push({
              x: ctr.x,
              y: ctr.y,
              vx: (Math.random() - 0.5) * 6,
              vy: (Math.random() - 0.5) * 6,
              life: 1,
              color: p.color,
            });
          }
          s.grid[cr][cc] = null;
        }
        s.poppedTotal += cluster.length;
        s.score += cluster.length * 30;

        // Drop floating disconnected clusters
        const anchored = new Set<string>();
        const aq: [number, number][] = [];
        for (let c = 0; c < COLS; c++) {
          if (s.grid[0][c]) {
            anchored.add(`0,${c}`);
            aq.push([0, c]);
          }
        }
        while (aq.length > 0) {
          const [cr, cc] = aq.shift()!;
          for (const [nr, nc] of getNeighbors(cr, cc)) {
            const k = `${nr},${nc}`;
            if (!anchored.has(k) && s.grid[nr][nc]) {
              anchored.add(k);
              aq.push([nr, nc]);
            }
          }
        }
        let dropped = 0;
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS - (r % 2); c++) {
            if (s.grid[r][c] && !anchored.has(`${r},${c}`)) {
              const col = s.grid[r][c]!;
              const ctr = cellCenter(r, c);
              for (let k = 0; k < 5; k++) {
                s.particles.push({
                  x: ctr.x,
                  y: ctr.y,
                  vx: (Math.random() - 0.5) * 4,
                  vy: Math.random() * 4 + 1,
                  life: 1,
                  color: col,
                });
              }
              s.grid[r][c] = null;
              dropped++;
            }
          }
        }
        if (dropped > 0) {
          s.poppedTotal += dropped;
          s.score += dropped * 45;
        }
        setScore(s.score);
        onScoreUpdate?.(s.score);
      } else {
        sounds.playChipClink();
      }

      // Check victory / loss
      const remaining = s.grid.flat().filter(Boolean).length;
      if (remaining === 0) {
        s.running = false;
        setRunning(false);
        const bonus = s.shotsLeft * 35;
        const finalScore = s.score + bonus;
        setScore(finalScore);
        sounds.playVictory();
        onGameOver({
          score: finalScore,
          reason: `Cleared the entire bubble chamber with ${s.shotsLeft} shots remaining!`,
          stats: [
            { label: 'Spheres Popped', value: s.poppedTotal },
            { label: 'Shots Left', value: s.shotsLeft },
          ],
        });
        return;
      }

      const breachedBottom = s.grid[ROWS - 1].some(Boolean);
      if (breachedBottom || s.shotsLeft <= 0) {
        s.running = false;
        setRunning(false);
        sounds.playDefeat();
        onGameOver({
          score: s.score,
          reason: breachedBottom
            ? `Cluster breached the floor line after popping ${s.poppedTotal} bubbles.`
            : `Out of shots with ${remaining} bubbles remaining (${s.poppedTotal} popped).`,
          stats: [
            { label: 'Spheres Popped', value: s.poppedTotal },
            { label: 'Remaining', value: remaining },
          ],
        });
      }
    };

    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const scale = dt * 60;
      const s = sim.current;
      if (s.running && s.proj) {
        const p = s.proj;
        p.x += p.vx * scale;
        p.y += p.vy * scale;

        if (p.x - R < 4) {
          p.x = 4 + R;
          p.vx = Math.abs(p.vx);
          sounds.playPaddleBounce();
        } else if (p.x + R > W - 4) {
          p.x = W - 4 - R;
          p.vx = -Math.abs(p.vx);
          sounds.playPaddleBounce();
        }

        let hit = p.y - R <= 10;
        if (!hit) {
          outer: for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS - (r % 2); c++) {
              if (!s.grid[r][c]) continue;
              const ctr = cellCenter(r, c);
              if (Math.hypot(ctr.x - p.x, ctr.y - p.y) < R * 1.88) {
                hit = true;
                break outer;
              }
            }
          }
        }
        if (hit) snapProjectile();
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * scale;
        pt.y += pt.vy * scale;
        pt.life -= 0.04 * scale;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      // === RENDER ===
      ctx.fillStyle = '#07070c';
      ctx.fillRect(0, 0, W, H);

      // Floor warning line aligned accurately with ROWS - 1 breach threshold
      const breachLineY = cellCenter(ROWS - 1, 0).y - R;
      ctx.strokeStyle = 'rgba(255, 42, 61, 0.45)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, breachLineY);
      ctx.lineTo(W, breachLineY);
      ctx.stroke();
      ctx.setLineDash([]);

      const drawOrb = (x: number, y: number, color: string, rad = R - 1) => {
        const grad = ctx.createRadialGradient(x - rad * 0.32, y - rad * 0.32, 2, x, y, rad);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.32, color);
        grad.addColorStop(1, '#090910');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      };

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS - (r % 2); c++) {
          const col = s.grid[r]?.[c];
          if (!col) continue;
          const ctr = cellCenter(r, c);
          drawOrb(ctr.x, ctr.y, col);
        }
      }

      // Aim Laser Guide
      const sx = W / 2;
      const sy = H - 34;
      if (s.running && !s.proj) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(s.aimAngle) * 140, sy + Math.sin(s.aimAngle) * 140);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Launcher Orb + Next preview
      drawOrb(sx, sy, s.curColor, R);
      drawOrb(sx + 56, sy + 6, s.nextColor, 11);

      if (s.proj) {
        drawOrb(s.proj.x, s.proj.y, s.proj.color, R);
      }

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [onGameOver, onScoreUpdate]);

  const updateAim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    const angle = Math.atan2(y - (H - 34), x - W / 2);
    sim.current.aimAngle = Math.max(-Math.PI + 0.16, Math.min(-0.16, angle));
  };

  const startAim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = sim.current;
    if (!s.running || s.proj) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    s.aiming = true;
    updateAim(e);
  };

  const shoot = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = sim.current;
    if (!s.running || s.proj || !s.aiming) return;
    s.aiming = false;
    updateAim(e);
    s.proj = {
      x: W / 2,
      y: H - 34,
      vx: Math.cos(s.aimAngle) * 11.5,
      vy: Math.sin(s.aimAngle) * 11.5,
      color: s.curColor,
    };
    s.curColor = s.nextColor;
    s.nextColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    s.shotsLeft -= 1;
    setShotsLeft(s.shotsLeft);
    sounds.playFlap();
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto select-none gap-2.5">
      <div className="w-full glass-panel rounded-2xl px-4 py-2.5 flex items-center justify-between">
        <div className="text-xs font-bold text-slate-300">
          Score <span className="font-mono text-white text-base ml-1">{score}</span>
        </div>
        <div className="text-xs font-bold text-red-400 font-mono">
          Shots Left: {shotsLeft}
        </div>
      </div>

      <div className="relative w-full aspect-[399/510] max-w-[399px] rounded-2xl overflow-hidden arena-frame touch-none">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={startAim}
          onPointerMove={updateAim}
          onPointerUp={shoot}
          onPointerCancel={() => { sim.current.aiming = false; }}
          className="w-full h-full block cursor-crosshair touch-none"
        />
        {!running && (
          <div className="absolute inset-0 bg-black/82 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center">
            <h3 className="text-2xl font-extrabold text-white tracking-tight mb-1">Bubble Pop Arena</h3>
            <p className="text-xs text-slate-300 max-w-xs mb-5">
              Aim bank shots off the glass walls and match 3 or more glossy spheres to trigger cascading drops.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-red-600/35 cursor-pointer"
            >
              Start Arena
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
