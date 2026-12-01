import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

interface PoolBall {
  id: number; // 0 = cue, 1..7 = solid crimson/warm, 8 = black 8-ball, 9..15 = cyan/cool
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  stripe: boolean;
  pocketed: boolean;
}

const TW = 540;
const TH = 300;
const RAIL = 22;
const BR = 10.5;
const POCKET_R = 17;
const POCKETS = [
  { x: RAIL + 2, y: RAIL + 2 },
  { x: TW / 2, y: RAIL - 2 },
  { x: TW - RAIL - 2, y: RAIL + 2 },
  { x: RAIL + 2, y: TH - RAIL - 2 },
  { x: TW / 2, y: TH - RAIL + 2 },
  { x: TW - RAIL - 2, y: TH - RAIL - 2 },
];

export const PoolBilliards: React.FC<GameProps> = ({
  mode = 'bot',
  difficulty = 'medium',
  players,
  onGameOver,
  onTurnChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [turn, setTurn] = useState<0 | 1>(0);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [phase, setPhase] = useState<'aim' | 'moving' | 'done'>('aim');
  const [status, setStatus] = useState('Drag back from the white cue ball to shoot');

  const p1Name = players[0]?.name || 'Player 1';
  const p2Name = players[1]?.name || (mode === 'bot' ? 'AI Bot' : 'Player 2');

  const sim = useRef({
    balls: [] as PoolBall[],
    dragging: false,
    dragX: 0,
    dragY: 0,
    turn: 0 as 0 | 1,
    phase: 'aim' as 'aim' | 'moving' | 'done',
    pocketedTurn: [] as number[],
    scores: [0, 0] as [number, number],
  });

  const initRack = () => {
    const balls: PoolBall[] = [];
    // Cue ball
    balls.push({ id: 0, x: 145, y: TH / 2, vx: 0, vy: 0, color: '#ffffff', stripe: false, pocketed: false });

    // Compact 9-ball diamond/triangle rack for snappy, exciting matches:
    // 4 Crimson solids (1..4), 4 Cyan stripes (9..12), plus center 8-Ball!
    const rackOrder = [
      { id: 1, color: '#ff2a3d', stripe: false },
      { id: 9, color: '#38bdf8', stripe: true },
      { id: 2, color: '#ef4444', stripe: false },
      { id: 8, color: '#111116', stripe: false },
      { id: 10, color: '#0ea5e9', stripe: true },
      { id: 3, color: '#f97316', stripe: false },
      { id: 11, color: '#22d3ee', stripe: true },
      { id: 4, color: '#f59e0b', stripe: false },
      { id: 12, color: '#818cf8', stripe: true },
    ];
    const rx = 365;
    const ry = TH / 2;
    const coords = [
      [0, 0],
      [1, -0.5], [1, 0.5],
      [2, -1], [2, 0], [2, 1],
      [3, -0.5], [3, 0.5],
      [4, 0],
    ];
    rackOrder.forEach((b, idx) => {
      const [col, row] = coords[idx];
      balls.push({
        ...b,
        x: rx + col * (BR * 1.9),
        y: ry + row * (BR * 2.12),
        vx: 0,
        vy: 0,
        pocketed: false,
      });
    });

    sim.current = {
      balls,
      dragging: false,
      dragX: 0,
      dragY: 0,
      turn: 0,
      phase: 'aim',
      pocketedTurn: [],
      scores: [0, 0],
    };
    setTurn(0);
    setScores([0, 0]);
    setPhase('aim');
    setStatus(`${p1Name} (Solids) — Drag back from cue ball to break`);
    onTurnChange?.(`${p1Name}'s Turn`);
  };

  useEffect(() => {
    initRack();
  }, []);

  // Human-paced AI Bot Shot
  useEffect(() => {
    if (mode !== 'bot' || turn !== 1 || phase !== 'aim') return;
    onTurnChange?.(`${p2Name} Thinking`);
    const timer = setTimeout(() => {
      const s = sim.current;
      if (s.phase !== 'aim' || s.turn !== 1) return;
      const cue = s.balls[0];
      const stripesLeft = s.balls.filter(b => b.stripe && !b.pocketed);
      const targets = stripesLeft.length > 0 ? stripesLeft : s.balls.filter(b => b.id === 8 && !b.pocketed);
      if (targets.length === 0) return;

      let bestTarget = targets[0];
      let bestPocket = POCKETS[0];
      let bestDist = Infinity;
      for (const t of targets) {
        for (const p of POCKETS) {
          const d = Math.hypot(t.x - p.x, t.y - p.y);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = t;
            bestPocket = p;
          }
        }
      }

      const toP = Math.atan2(bestPocket.y - bestTarget.y, bestPocket.x - bestTarget.x);
      const ghostX = bestTarget.x - Math.cos(toP) * (BR * 1.9);
      const ghostY = bestTarget.y - Math.sin(toP) * (BR * 1.9);
      const spread = difficulty === 'hard' ? 0.025 : difficulty === 'medium' ? 0.07 : 0.14;
      const shotAng = Math.atan2(ghostY - cue.y, ghostX - cue.x) + (Math.random() - 0.5) * spread;
      const power = 11.5 + Math.random() * 3.5;

      cue.vx = Math.cos(shotAng) * power;
      cue.vy = Math.sin(shotAng) * power;
      s.pocketedTurn = [];
      s.phase = 'moving';
      setPhase('moving');
      setStatus(`${p2Name} takes the shot...`);
      sounds.playCapture();
    }, getBotThinkDelay(difficulty, 'standard'));
    return () => clearTimeout(timer);
  }, [difficulty, mode, onTurnChange, p2Name, phase, turn]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const finishTurn = () => {
      const s = sim.current;
      const cue = s.balls[0];
      const scratched = s.pocketedTurn.includes(0);
      if (scratched) {
        cue.pocketed = false;
        cue.x = 145;
        cue.y = TH / 2;
        cue.vx = 0;
        cue.vy = 0;
      }

      const solidsRemaining = s.balls.filter(b => b.id >= 1 && b.id <= 4 && !b.pocketed).length;
      const stripesRemaining = s.balls.filter(b => b.stripe && !b.pocketed).length;
      s.scores = [4 - solidsRemaining, 4 - stripesRemaining];
      setScores([...s.scores]);

      // Check 8-ball pocketed!
      if (s.pocketedTurn.includes(8)) {
        s.phase = 'done';
        setPhase('done');
        const shooterCleared = s.turn === 0 ? solidsRemaining === 0 : stripesRemaining === 0;
        const winIdx: 0 | 1 = shooterCleared && !scratched ? s.turn : s.turn === 0 ? 1 : 0;
        const winName = winIdx === 0 ? p1Name : p2Name;
        const reason =
          shooterCleared && !scratched
            ? `${winName} cleared their group and legally sank the 8-Ball!`
            : `${s.turn === 0 ? p1Name : p2Name} sank the 8-Ball early or scratched — ${winName} wins the rack!`;
        if (winIdx === 0) sounds.playVictory();
        else sounds.playDefeat();
        onGameOver({
          winnerId: players[winIdx]?.id,
          winnerName: winName,
          score: s.scores[winIdx] * 150 + 200,
          reason,
          stats: [
            { label: `${p1Name} Solids`, value: `${s.scores[0]}/4` },
            { label: `${p2Name} Stripes`, value: `${s.scores[1]}/4` },
          ],
        });
        return;
      }

      const sankOwn = s.pocketedTurn.some(id =>
        s.turn === 0 ? id >= 1 && id <= 4 : id >= 9
      );
      const keepTurn = sankOwn && !scratched;
      const nextTurn: 0 | 1 = keepTurn ? s.turn : s.turn === 0 ? 1 : 0;
      s.turn = nextTurn;
      s.phase = 'aim';
      setTurn(nextTurn);
      setPhase('aim');

      const nextName = nextTurn === 0 ? p1Name : p2Name;
      const groupName = nextTurn === 0 ? 'Solids' : 'Stripes';
      setStatus(
        scratched
          ? `Scratch! Cue ball reset — ${nextName}'s Turn (${groupName})`
          : keepTurn
          ? `Clean pocket! ${nextName} shoots again (${groupName})`
          : `${nextName}'s Turn (${groupName})`
      );
      onTurnChange?.(nextTurn === 1 && mode === 'bot' ? `${nextName} Thinking` : `${nextName}'s Turn`);
    };

    const tick = () => {
      const s = sim.current;
      if (s.phase === 'moving') {
        let moving = false;
        for (let step = 0; step < 2; step++) {
          for (const b of s.balls) {
            if (b.pocketed) continue;
            b.x += b.vx * 0.5;
            b.y += b.vy * 0.5;
            b.vx *= 0.987;
            b.vy *= 0.987;

            if (Math.hypot(b.vx, b.vy) < 0.08) {
              b.vx = 0;
              b.vy = 0;
            } else {
              moving = true;
            }

            // Pockets
            for (const p of POCKETS) {
              if (Math.hypot(b.x - p.x, b.y - p.y) < POCKET_R) {
                b.pocketed = true;
                b.vx = 0;
                b.vy = 0;
                s.pocketedTurn.push(b.id);
                sounds.playScore();
                break;
              }
            }
            if (b.pocketed) continue;

            // Cushions
            if (b.x - BR < RAIL) {
              b.x = RAIL + BR;
              b.vx = Math.abs(b.vx) * 0.86;
            } else if (b.x + BR > TW - RAIL) {
              b.x = TW - RAIL - BR;
              b.vx = -Math.abs(b.vx) * 0.86;
            }
            if (b.y - BR < RAIL) {
              b.y = RAIL + BR;
              b.vy = Math.abs(b.vy) * 0.86;
            } else if (b.y + BR > TH - RAIL) {
              b.y = TH - RAIL - BR;
              b.vy = -Math.abs(b.vy) * 0.86;
            }
          }

          // Ball-to-ball elastic collisions
          for (let i = 0; i < s.balls.length; i++) {
            const a = s.balls[i];
            if (a.pocketed) continue;
            for (let j = i + 1; j < s.balls.length; j++) {
              const b = s.balls[j];
              if (b.pocketed) continue;
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dist = Math.hypot(dx, dy);
              if (dist > 0 && dist < BR * 2) {
                const nx = dx / dist;
                const ny = dy / dist;
                const ov = (BR * 2 - dist) * 0.5;
                a.x -= nx * ov;
                a.y -= ny * ov;
                b.x += nx * ov;
                b.y += ny * ov;
                const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
                if (rel > 0) {
                  const imp = rel * 0.95;
                  a.vx -= imp * nx;
                  a.vy -= imp * ny;
                  b.vx += imp * nx;
                  b.vy += imp * ny;
                  if (rel > 1.2) sounds.playChipClink();
                }
              }
            }
          }
        }
        if (!moving) finishTurn();
      }

      // === RENDER LUXURY OBSIDIAN-CRIMSON POOL TABLE ===
      ctx.fillStyle = '#14090b';
      ctx.fillRect(0, 0, TW, TH);
      ctx.strokeStyle = 'rgba(255, 42, 61, 0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, TW - 4, TH - 4);

      // Felt Surface
      const felt = ctx.createRadialGradient(TW / 2, TH / 2, 25, TW / 2, TH / 2, 310);
      felt.addColorStop(0, '#171923');
      felt.addColorStop(1, '#0b0c12');
      ctx.fillStyle = felt;
      ctx.fillRect(RAIL, RAIL, TW - RAIL * 2, TH - RAIL * 2);

      // Headstring break line
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(145, RAIL);
      ctx.lineTo(145, TH - RAIL);
      ctx.stroke();

      // 6 Pockets
      POCKETS.forEach(p => {
        ctx.fillStyle = '#020204';
        ctx.beginPath();
        ctx.arc(p.x, p.y, POCKET_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 42, 61, 0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // Laser Aiming Cue Stick
      if (s.dragging && s.phase === 'aim') {
        const cue = s.balls[0];
        const dx = cue.x - s.dragX;
        const dy = cue.y - s.dragY;
        const len = Math.min(140, Math.hypot(dx, dy));
        const ang = Math.atan2(dy, dx);

        // Forward aim trajectory
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(cue.x, cue.y);
        ctx.lineTo(cue.x + Math.cos(ang) * (len * 2.1), cue.y + Math.sin(ang) * (len * 2.1));
        ctx.stroke();
        ctx.setLineDash([]);

        // Cue stick shaft drawn behind cue ball
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cue.x - Math.cos(ang) * (16 + len * 0.35), cue.y - Math.sin(ang) * (16 + len * 0.35));
        ctx.lineTo(cue.x - Math.cos(ang) * (120 + len * 0.4), cue.y - Math.sin(ang) * (120 + len * 0.4));
        ctx.stroke();
      }

      // Draw Balls
      for (const b of s.balls) {
        if (b.pocketed) continue;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 2;
        const bg = ctx.createRadialGradient(b.x - 3, b.y - 3, 1.5, b.x, b.y, BR);
        bg.addColorStop(0, '#ffffff');
        bg.addColorStop(0.35, b.color);
        bg.addColorStop(1, '#040407');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(b.x, b.y, BR, 0, Math.PI * 2);
        ctx.fill();

        if (b.stripe) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(b.x, b.y, BR * 0.65, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (b.id === 8) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#000';
          ctx.font = 'bold 7px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('8', b.x, b.y + 0.5);
        }
        ctx.restore();
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [mode, onGameOver, onTurnChange, p1Name, p2Name, players]);

  const getPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * TW,
      y: ((e.clientY - rect.top) / rect.height) * TH,
    };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = sim.current;
    if (s.phase !== 'aim' || (mode === 'bot' && s.turn === 1)) return;
    const pt = getPt(e);
    const cue = s.balls[0];
    if (Math.hypot(pt.x - cue.x, pt.y - cue.y) < 55) {
      s.dragging = true;
      s.dragX = pt.x;
      s.dragY = pt.y;
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!sim.current.dragging) return;
    const pt = getPt(e);
    sim.current.dragX = pt.x;
    sim.current.dragY = pt.y;
  };

  const onUp = () => {
    const s = sim.current;
    if (!s.dragging) return;
    s.dragging = false;
    const cue = s.balls[0];
    const dx = cue.x - s.dragX;
    const dy = cue.y - s.dragY;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) return;
    const power = Math.min(16, dist * 0.14);
    const ang = Math.atan2(dy, dx);
    cue.vx = Math.cos(ang) * power;
    cue.vy = Math.sin(ang) * power;
    s.pocketedTurn = [];
    s.phase = 'moving';
    setPhase('moving');
    sounds.playCapture();
  };

  return (
    <div className="flex flex-col items-center w-full max-w-xl mx-auto select-none gap-3">
      <div className="w-full glass-panel rounded-2xl px-4 py-2.5 flex items-center justify-between">
        <div className={`flex items-center gap-2 px-2.5 py-1 rounded-xl ${turn === 0 ? 'bg-red-950/55 border border-red-500/45' : 'opacity-65'}`}>
          <span className="w-3.5 h-3.5 rounded-full bg-[#ff2a3d]" />
          <div>
            <div className="text-xs font-bold text-white">{p1Name}</div>
            <div className="text-[10px] text-red-400">Solids ({scores[0]}/4)</div>
          </div>
        </div>
        <div className="text-[11px] font-mono text-slate-400 font-bold">8-BALL</div>
        <div className={`flex items-center gap-2 px-2.5 py-1 rounded-xl ${turn === 1 ? 'bg-cyan-950/55 border border-cyan-500/45' : 'opacity-65'}`}>
          <div className="text-right">
            <div className="text-xs font-bold text-white">{p2Name}</div>
            <div className="text-[10px] text-cyan-400">Stripes ({scores[1]}/4)</div>
          </div>
          <span className="w-3.5 h-3.5 rounded-full bg-[#38bdf8] border-2 border-white" />
        </div>
      </div>

      <div className="text-xs font-semibold text-slate-300 bg-white/[0.04] border border-white/[0.08] px-3.5 py-1.5 rounded-xl text-center">
        {status}
      </div>

      <div className="w-full aspect-[540/300] rounded-2xl overflow-hidden arena-frame touch-none">
        <canvas
          ref={canvasRef}
          width={TW}
          height={TH}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          className="w-full h-full block cursor-grab active:cursor-grabbing"
        />
      </div>
    </div>
  );
};
