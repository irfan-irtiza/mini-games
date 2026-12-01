import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { setupHiDPICanvas, drawStudioBackdrop, StudioFX } from '../../utils/graphics';
import { Crosshair } from 'lucide-react';

interface ThrownDart {
  x: number;
  y: number;
  color: string;
}

const W = 360;
const H = 380;
const CX = W / 2;
const CY = 190;
const BOARD_R = 148;
const WEDGES = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

function evaluateHit(x: number, y: number): { points: number; label: string; isSpecial: boolean } {
  const dx = x - CX;
  const dy = y - CY;
  const dist = Math.hypot(dx, dy);
  if (dist <= 9) return { points: 50, label: 'BULLSEYE · 50', isSpecial: true };
  if (dist <= 20) return { points: 25, label: 'OUTER BULL · 25', isSpecial: true };
  if (dist > BOARD_R - 18) return { points: 0, label: 'MISS · 0', isSpecial: false };

  // Angle from 12 o'clock clockwise
  let deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 360) % 360;
  deg = (deg + 9) % 360;
  const wedgeIdx = Math.floor(deg / 18) % 20;
  const base = WEDGES[wedgeIdx];

  if (dist >= 76 && dist <= 89) {
    return { points: base * 3, label: `TRIPLE ${base} · ${base * 3}`, isSpecial: true };
  }
  if (dist >= 117 && dist <= 130) {
    return { points: base * 2, label: `DOUBLE ${base} · ${base * 2}`, isSpecial: true };
  }
  return { points: base, label: `SINGLE ${base}`, isSpecial: false };
}

export const Darts301: React.FC<GameProps> = ({ mode, difficulty, players, onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isVsBot = mode === 'bot';
  const p1Name = players[0]?.name || 'Player 1';
  const p2Name = isVsBot ? 'Dart Pro AI' : players[1]?.name || 'Player 2';

  const [scores, setScores] = useState<[number, number]>([301, 301]);
  const [turn, setTurn] = useState<0 | 1>(0);
  const [dartsLeft, setDartsLeft] = useState(3);
  const [callout, setCallout] = useState('Move reticle and tap board to throw');

  const simRef = useRef({
    aimX: CX,
    aimY: CY - 82, // Default aimed near Triple 20
    swayT: 0,
    scores: [301, 301] as [number, number],
    turnStartScore: 301,
    turn: 0 as 0 | 1,
    dartsLeft: 3,
    darts: [] as ThrownDart[],
    botBusy: false,
    over: false,
    fx: new StudioFX(),
    startTime: Date.now(),
    totalDartsThrown: 0,
  });

  const timersRef = useRef<number[]>([]);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter(t => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  useEffect(() => {
    return () => {
      timersRef.current.forEach(id => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    onScoreUpdate?.(Math.max(0, 301 - scores[0]));
  }, [scores, onScoreUpdate]);

  const applyThrow = (x: number, y: number): boolean => {
    const s = simRef.current;
    if (s.over) return true;
    const hit = evaluateHit(x, y);
    s.totalDartsThrown++;
    s.darts.push({ x, y, color: s.turn === 0 ? '#ff2a3d' : '#38bdf8' });

    if (hit.isSpecial) {
      s.fx.burst(x, y, hit.points === 50 ? '#facc15' : '#ff2a3d', 16, 160, 'spark');
      s.fx.shockwave(x, y, '#facc15', 8);
      s.fx.shake(4, 0.14);
      sounds.playScore();
    } else if (hit.points > 0) {
      s.fx.burst(x, y, '#ffffff', 6, 90, 'spark');
      sounds.playMove();
    } else {
      sounds.playInvalid();
    }

    const curScore = s.scores[s.turn];
    const nextScore = curScore - hit.points;

    if (nextScore < 0) {
      // Bust! Restore turn start score, zero out remaining darts immediately, and end visit cleanly
      s.scores[s.turn] = s.turnStartScore;
      s.dartsLeft = 0;
      setScores([...s.scores] as [number, number]);
      setDartsLeft(0);
      setCallout(`BUST! (${hit.label}) — score restored to ${s.turnStartScore}`);
      sounds.playInvalid();
      endVisit();
      return true;
    }

    s.scores[s.turn] = nextScore;
    setScores([...s.scores] as [number, number]);
    setCallout(`${s.turn === 0 ? p1Name : p2Name}: ${hit.label}`);

    if (nextScore === 0) {
      s.over = true;
      s.dartsLeft = 0;
      const winnerIdx = s.turn;
      const elapsed = Math.max(1, Math.round((Date.now() - s.startTime) / 1000));
      if (winnerIdx === 0 || !isVsBot) sounds.playVictory();
      else sounds.playDefeat();

      schedule(() => {
        onGameOver({
          winnerId: winnerIdx === 0 ? players[0]?.id : players[1]?.id,
          winnerName: winnerIdx === 0 ? p1Name : p2Name,
          score: 301 + Math.max(0, 300 - s.totalDartsThrown * 8),
          timeSeconds: elapsed,
          reason: `${winnerIdx === 0 ? p1Name : p2Name} checked out 301 cleanly with ${hit.label}!`,
          stats: [
            { label: p1Name, value: `${s.scores[0]} left` },
            { label: p2Name, value: `${s.scores[1]} left` },
            { label: 'Darts Thrown', value: s.totalDartsThrown },
          ],
        });
      }, 650);
      return true;
    }

    s.dartsLeft--;
    setDartsLeft(s.dartsLeft);
    if (s.dartsLeft <= 0) {
      endVisit();
      return true;
    }
    return false;
  };

  const endVisit = () => {
    const s = simRef.current;
    s.botBusy = true;
    schedule(() => {
      if (s.over) return;
      s.turn = s.turn === 0 ? 1 : 0;
      s.dartsLeft = 3;
      s.turnStartScore = s.scores[s.turn];
      s.darts = [];
      setTurn(s.turn);
      setDartsLeft(3);

      if (isVsBot && s.turn === 1) {
        runBotVisit();
      } else {
        s.botBusy = false;
        setCallout(`${s.turn === 0 ? p1Name : p2Name}'s turn — 3 darts`);
      }
    }, 850);
  };

  const runBotVisit = () => {
    const s = simRef.current;
    const spread = difficulty === 'hard' ? 11 : difficulty === 'easy' ? 28 : 19;

    const aimForPoints = (rem: number): { tx: number; ty: number } => {
      if (rem >= 60) return { tx: CX, ty: CY - 82 }; // Triple 20
      if (rem === 50) return { tx: CX, ty: CY }; // Bullseye
      if (rem === 25) return { tx: CX + 14, ty: CY }; // Outer Bull
      if (rem <= 20) {
        const idx = WEDGES.indexOf(rem);
        const ang = ((idx * 18 - 90) * Math.PI) / 180;
        return { tx: CX + Math.cos(ang) * 98, ty: CY + Math.sin(ang) * 98 };
      }
      if (rem <= 40 && rem % 2 === 0) {
        const idx = WEDGES.indexOf(rem / 2);
        const ang = ((idx * 18 - 90) * Math.PI) / 180;
        return { tx: CX + Math.cos(ang) * 123, ty: CY + Math.sin(ang) * 123 };
      }
      if (rem % 3 === 0 && rem / 3 <= 20) {
        const idx = WEDGES.indexOf(rem / 3);
        const ang = ((idx * 18 - 90) * Math.PI) / 180;
        return { tx: CX + Math.cos(ang) * 82, ty: CY + Math.sin(ang) * 82 };
      }
      // Smart setup shot (single 20 or single 19) to avoid busting on odd remainders 21..59
      const safe = Math.min(20, Math.max(1, rem - 16));
      const idx = WEDGES.indexOf(safe);
      const ang = ((idx * 18 - 90) * Math.PI) / 180;
      return { tx: CX + Math.cos(ang) * 98, ty: CY + Math.sin(ang) * 98 };
    };

    const throwOne = () => {
      if (s.over || s.turn !== 1 || s.dartsLeft <= 0) return;
      const { tx, ty } = aimForPoints(s.scores[1]);
      const rx = tx + (Math.random() - 0.5) * 2 * spread;
      const ry = ty + (Math.random() - 0.5) * 2 * spread;
      const visitEnded = applyThrow(rx, ry);

      if (!visitEnded && !s.over && s.turn === 1 && s.dartsLeft > 0) {
        schedule(throwOne, 620);
      }
    };

    schedule(throwOne, 500);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;
    let lastT = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.033, (now - lastT) / 1000);
      lastT = now;
      const s = simRef.current;
      s.swayT += dt;
      s.fx.update(dt);

      const swayX = Math.sin(s.swayT * 2.4) * 11;
      const swayY = Math.cos(s.swayT * 3.1) * 9;
      const liveX = s.aimX + swayX;
      const liveY = s.aimY + swayY;

      const ctx = setupHiDPICanvas(canvas, W, H);
      if (ctx) {
        ctx.save();
        s.fx.applyShake(ctx);
        drawStudioBackdrop(ctx, W, H, '#10b981', 34);

        // Outer Number Bezel
        ctx.fillStyle = '#090a10';
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(CX, CY, BOARD_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 20 Wedges
        const ringR = BOARD_R - 18;
        for (let i = 0; i < 20; i++) {
          const a0 = ((i * 18 - 99) * Math.PI) / 180;
          const a1 = (((i + 1) * 18 - 99) * Math.PI) / 180;
          const even = i % 2 === 0;

          // Single area
          ctx.fillStyle = even ? '#111219' : '#f1f5f9';
          ctx.beginPath();
          ctx.moveTo(CX, CY);
          ctx.arc(CX, CY, ringR, a0, a1);
          ctx.closePath();
          ctx.fill();

          // Double ring (outer)
          ctx.fillStyle = even ? '#ff2a3d' : '#10b981';
          ctx.beginPath();
          ctx.arc(CX, CY, ringR, a0, a1);
          ctx.arc(CX, CY, 117, a1, a0, true);
          ctx.closePath();
          ctx.fill();

          // Triple ring (inner)
          ctx.beginPath();
          ctx.arc(CX, CY, 89, a0, a1);
          ctx.arc(CX, CY, 76, a1, a0, true);
          ctx.closePath();
          ctx.fill();

          // Wire dividers
          ctx.strokeStyle = 'rgba(148,163,184,0.35)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(CX, CY);
          ctx.lineTo(CX + Math.cos(a0) * ringR, CY + Math.sin(a0) * ringR);
          ctx.stroke();

          // Wedge numbers
          const midA = (a0 + a1) / 2;
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(
            String(WEDGES[i]),
            CX + Math.cos(midA) * (BOARD_R - 9),
            CY + Math.sin(midA) * (BOARD_R - 9)
          );
        }

        // Outer Bull (25) & Inner Bullseye (50)
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(CX, CY, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ff2a3d';
        ctx.beginPath();
        ctx.arc(CX, CY, 9, 0, Math.PI * 2);
        ctx.fill();

        // Embedded Darts
        for (const d of s.darts) {
          ctx.save();
          ctx.shadowColor = d.color;
          ctx.shadowBlur = 10;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = d.color;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + 9, d.y - 11);
          ctx.stroke();
          ctx.restore();
        }

        // Live Breathing Reticle (human turn only)
        if (!s.over && !s.botBusy && (!isVsBot || s.turn === 0)) {
          ctx.save();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(liveX, liveY, 12, 0, Math.PI * 2);
          ctx.moveTo(liveX - 17, liveY);
          ctx.lineTo(liveX + 17, liveY);
          ctx.moveTo(liveX, liveY - 17);
          ctx.lineTo(liveX, liveY + 17);
          ctx.stroke();
          ctx.restore();
        }

        s.fx.draw(ctx);
        ctx.restore();
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isVsBot]);

  const toLocal = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (s.botBusy || s.over) return;
    const pt = toLocal(e);
    s.aimX = Math.max(26, Math.min(W - 26, pt.x));
    s.aimY = Math.max(26, Math.min(H - 26, pt.y));
  };

  const handleThrow = () => {
    const s = simRef.current;
    if (s.botBusy || s.over || (isVsBot && s.turn === 1)) return;
    const swayX = Math.sin(s.swayT * 2.4) * 11;
    const swayY = Math.cos(s.swayT * 3.1) * 9;
    applyThrow(s.aimX + swayX, s.aimY + swayY);
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-3 select-none">
      {/* 301 Scoreboard */}
      <div className="grid grid-cols-2 gap-2.5">
        {[0, 1].map(idx => {
          const active = turn === idx;
          return (
            <div
              key={idx}
              className={`glass-surface rounded-2xl px-3.5 py-2.5 flex items-center justify-between border ${
                active ? 'border-[#ff2a3d]' : 'border-white/10 opacity-75'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 truncate">
                  {idx === 0 ? p1Name : p2Name}
                </div>
                <div className="text-xs text-zinc-400 font-mono">
                  {active ? `${dartsLeft} darts` : 'Waiting'}
                </div>
              </div>
              <div className={`text-2xl font-black font-mono ${idx === 0 ? 'text-white' : 'text-cyan-400'}`}>
                {scores[idx]}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dartboard Arena */}
      <div className="arena-frame rounded-3xl p-2.5 flex flex-col items-center gap-2">
        <div className="text-xs font-semibold text-zinc-300 text-center min-h-[18px]">{callout}</div>
        <canvas
          ref={canvasRef}
          style={{ width: '100%', maxWidth: `${W}px`, aspectRatio: `${W} / ${H}`, touchAction: 'none' }}
          onPointerMove={handleCanvasMove}
          onPointerDown={e => {
            handleCanvasMove(e);
          }}
          onPointerUp={handleThrow}
          className="cursor-crosshair"
        />
      </div>

      <button
        type="button"
        onClick={handleThrow}
        className="w-full glass-btn-crimson py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider text-white flex items-center justify-center gap-2"
      >
        <Crosshair className="w-4 h-4" />
        Throw Dart ({dartsLeft} Left)
      </button>
    </div>
  );
};
