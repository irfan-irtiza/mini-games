import React, { useEffect, useRef, useState } from 'react';
import { Wind, Crosshair, Trophy } from 'lucide-react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

interface StuckArrow {
  x: number;
  y: number;
  pts: number;
}

const W = 400;
const H = 440;
const CX = W / 2;
const CY = 205;
const MAX_R = 132;
const TOTAL_ARROWS = 10;

export const ArcheryMaster: React.FC<GameProps> = ({ players, onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [arrowsLeft, setArrowsLeft] = useState(TOTAL_ARROWS);
  const [wind, setWind] = useState<{ x: number; y: number }>(() => ({
    x: Math.round((Math.random() * 14 - 7) * 10) / 10,
    y: Math.round((Math.random() * 6 - 3) * 10) / 10,
  }));
  const [lastCallout, setLastCallout] = useState<string>('Hold anywhere to draw bow, release to shoot');

  const simRef = useRef({
    aimX: CX,
    aimY: CY,
    swayT: 0,
    drawing: false,
    drawPower: 0,
    flying: null as {
      startX: number;
      startY: number;
      targetX: number;
      targetY: number;
      t: number;
    } | null,
    stuck: [] as StuckArrow[],
    score: 0,
    arrowsLeft: TOTAL_ARROWS,
    bullseyes: 0,
    windX: wind.x,
    windY: wind.y,
    shock: null as { x: number; y: number; r: number; alpha: number; color: string } | null,
    over: false,
  });

  useEffect(() => {
    simRef.current.windX = wind.x;
    simRef.current.windY = wind.y;
  }, [wind]);

  const rollNextWind = () => {
    const nx = Math.round((Math.random() * 18 - 9) * 10) / 10;
    const ny = Math.round((Math.random() * 8 - 4) * 10) / 10;
    setWind({ x: nx, y: ny });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;
      const s = simRef.current;
      s.swayT += dt;

      if (s.drawing && !s.flying && !s.over) {
        s.drawPower = Math.min(1, s.drawPower + dt * 1.15);
      }

      // Background stadium night range
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#07090f');
      bg.addColorStop(0.65, '#110a10');
      bg.addColorStop(1, '#060608');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Tripod stand legs behind target
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(CX - 56, CY + 95);
      ctx.lineTo(CX - 95, H - 15);
      ctx.moveTo(CX + 56, CY + 95);
      ctx.lineTo(CX + 95, H - 15);
      ctx.stroke();

      // Olympic Target Boss
      const rings: Array<{ r: number; fill: string; stroke: string }> = [
        { r: MAX_R, fill: '#f8fafc', stroke: '#cbd5e1' },
        { r: MAX_R * 0.8, fill: '#18181b', stroke: '#3f3f46' },
        { r: MAX_R * 0.6, fill: '#0284c7', stroke: '#38bdf8' },
        { r: MAX_R * 0.4, fill: '#dc2626', stroke: '#fb7185' },
        { r: MAX_R * 0.2, fill: '#eab308', stroke: '#fef08a' },
        { r: MAX_R * 0.08, fill: '#facc15', stroke: '#ffffff' },
      ];
      rings.forEach(ring => {
        ctx.beginPath();
        ctx.arc(CX, CY, ring.r, 0, Math.PI * 2);
        ctx.fillStyle = ring.fill;
        ctx.fill();
        ctx.strokeStyle = ring.stroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // Stuck arrows in target
      s.stuck.forEach(a => {
        ctx.save();
        ctx.translate(a.x, a.y);
        // Shadow
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(14, 16);
        ctx.stroke();
        // Shaft
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(11, -13);
        ctx.stroke();
        // Crimson fletching
        ctx.fillStyle = '#ff2a3d';
        ctx.beginPath();
        ctx.arc(11, -13, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Flying arrow animation
      if (s.flying) {
        s.flying.t += dt * 3.8;
        const p = Math.min(1, s.flying.t);
        const ax = s.flying.startX + (s.flying.targetX - s.flying.startX) * p;
        const ay =
          s.flying.startY + (s.flying.targetY - s.flying.startY) * p - Math.sin(p * Math.PI) * 34;
        const scale = 1.6 - p * 1.1;

        ctx.save();
        ctx.translate(ax, ay);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3 * scale;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 26 * scale);
        ctx.stroke();
        ctx.fillStyle = '#ff2a3d';
        ctx.beginPath();
        ctx.arc(0, 26 * scale, 5 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (p >= 1) {
          const tx = s.flying.targetX;
          const ty = s.flying.targetY;
          const dist = Math.hypot(tx - CX, ty - CY);
          let pts = 0;
          let msg = 'Missed Target';
          let ringColor = '#94a3b8';

          if (dist <= MAX_R * 0.09) {
            pts = 10;
            s.bullseyes += 1;
            msg = 'X-10 PERFECT BULLSEYE!';
            ringColor = '#facc15';
            sounds.playScore();
          } else if (dist <= MAX_R * 0.22) {
            pts = 9;
            msg = '9 PTS — Inner Gold!';
            ringColor = '#facc15';
            sounds.playScore();
          } else if (dist <= MAX_R * 0.42) {
            pts = 8;
            msg = '8 PTS — Crimson Ring';
            ringColor = '#ff2a3d';
            sounds.playMove();
          } else if (dist <= MAX_R * 0.62) {
            pts = 6;
            msg = '6 PTS — Cobalt Ring';
            ringColor = '#38bdf8';
            sounds.playMove();
          } else if (dist <= MAX_R * 0.82) {
            pts = 4;
            msg = '4 PTS — Obsidian Ring';
            ringColor = '#e2e8f0';
            sounds.playMove();
          } else if (dist <= MAX_R + 3) {
            pts = 2;
            msg = '2 PTS — Outer Edge';
            ringColor = '#cbd5e1';
            sounds.playMove();
          } else {
            sounds.playInvalid();
          }

          s.stuck.push({ x: tx, y: ty, pts });
          s.score += pts;
          s.arrowsLeft -= 1;
          s.shock = { x: tx, y: ty, r: 6, alpha: 1, color: ringColor };
          s.flying = null;

          setScore(s.score);
          setArrowsLeft(s.arrowsLeft);
          setLastCallout(msg);
          onScoreUpdate?.(s.score);

          if (s.arrowsLeft <= 0) {
            s.over = true;
            setTimeout(() => {
              sounds.playVictory();
              onGameOver({
                winnerId: s.score >= 50 ? players[0]?.id : undefined,
                winnerName: players[0]?.name,
                score: s.score,
                reason: `Scored ${s.score}/100 across ${TOTAL_ARROWS} arrows (${s.bullseyes} bullseyes).`,
              });
            }, 550);
          } else {
            rollNextWind();
          }
        }
      }

      // Impact shockwave
      if (s.shock) {
        s.shock.r += dt * 110;
        s.shock.alpha -= dt * 2.4;
        if (s.shock.alpha <= 0) {
          s.shock = null;
        } else {
          ctx.save();
          ctx.globalAlpha = s.shock.alpha;
          ctx.strokeStyle = s.shock.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(s.shock.x, s.shock.y, s.shock.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Breathing sway reticle when aiming
      const swayAmp = s.drawing ? 14 - s.drawPower * 5 : 18;
      const swayX = Math.sin(s.swayT * 2.1) * swayAmp + Math.cos(s.swayT * 3.4) * (swayAmp * 0.45);
      const swayY = Math.cos(s.swayT * 1.7) * swayAmp + Math.sin(s.swayT * 2.9) * (swayAmp * 0.45);
      const rx = s.aimX + swayX;
      const ry = s.aimY + swayY;

      if (!s.flying && !s.over) {
        const retR = s.drawing ? 24 - s.drawPower * 10 : 24;
        ctx.save();
        ctx.strokeStyle = s.drawing ? '#ff2a3d' : 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, ry, retR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(rx - retR - 6, ry);
        ctx.lineTo(rx + retR + 6, ry);
        ctx.moveTo(rx, ry - retR - 6);
        ctx.lineTo(rx, ry + retR + 6);
        ctx.stroke();
        ctx.fillStyle = '#ff2a3d';
        ctx.beginPath();
        ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw Power Meter at bottom
      const barW = 240;
      const barX = (W - barW) / 2;
      const barY = H - 30;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(barX, barY, barW, 10);
      ctx.fillStyle = s.drawPower > 0.78 ? '#22c55e' : '#ff2a3d';
      ctx.fillRect(barX, barY, barW * s.drawPower, 10);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.strokeRect(barX, barY, barW, 10);

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toPt = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c) return { x: CX, y: CY };
    const r = c.getBoundingClientRect();
    return {
      x: Math.max(30, Math.min(W - 30, ((clientX - r.left) / r.width) * W)),
      y: Math.max(30, Math.min(H - 60, ((clientY - r.top) / r.height) * H)),
    };
  };

  const releaseShot = () => {
    const s = simRef.current;
    if (!s.drawing || s.flying || s.over) return;
    s.drawing = false;

    const swayAmp = 14 - s.drawPower * 5;
    const swayX = Math.sin(s.swayT * 2.1) * swayAmp + Math.cos(s.swayT * 3.4) * (swayAmp * 0.45);
    const swayY = Math.cos(s.swayT * 1.7) * swayAmp + Math.sin(s.swayT * 2.9) * (swayAmp * 0.45);
    const dropOffset = (1 - s.drawPower) * 48;

    const targetX = s.aimX + swayX + s.windX * 4.2;
    const targetY = s.aimY + swayY + dropOffset;

    sounds.playFlap();
    s.flying = {
      startX: CX,
      startY: H - 20,
      targetX,
      targetY,
      t: 0,
    };
    s.drawPower = 0;
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3 select-none">
      {/* Olympic Range HUD */}
      <div className="w-full glass-surface rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-400" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Score</div>
            <div className="text-base font-black font-mono text-white leading-none">{score}/100</div>
          </div>
        </div>

        <div className="glass-pill px-3 py-1 rounded-full flex items-center gap-1.5 text-xs font-bold text-sky-300">
          <Wind className="w-3.5 h-3.5" />
          <span>
            {Math.abs(wind.x).toFixed(1)} {wind.x >= 0 ? 'E' : 'W'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Crosshair className="w-4 h-4 text-[#ff2a3d]" />
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Arrows</div>
            <div className="text-base font-black font-mono text-white leading-none">{arrowsLeft}</div>
          </div>
        </div>
      </div>

      {/* Target Canvas */}
      <div className="arena-frame rounded-3xl p-2 w-full">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={e => {
            if (simRef.current.flying || simRef.current.over) return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            const pt = toPt(e.clientX, e.clientY);
            simRef.current.aimX = pt.x;
            simRef.current.aimY = pt.y;
            simRef.current.drawing = true;
            simRef.current.drawPower = 0.25;
            sounds.playClick();
          }}
          onPointerMove={e => {
            if (!simRef.current.drawing) return;
            const pt = toPt(e.clientX, e.clientY);
            simRef.current.aimX = pt.x;
            simRef.current.aimY = pt.y;
          }}
          onPointerUp={releaseShot}
          onPointerCancel={releaseShot}
          className="w-full rounded-2xl touch-none cursor-crosshair block"
        />
      </div>

      <div className="glass-pill px-4 py-1.5 rounded-full text-xs font-bold text-slate-200 text-center">
        {lastCallout}
      </div>
    </div>
  );
};
