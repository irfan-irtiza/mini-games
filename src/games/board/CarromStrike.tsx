import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

interface Disc {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  type: 'white' | 'black' | 'queen' | 'striker';
  pocketed: boolean;
}

const BOARD_SIZE = 420;
const MARGIN = 24;
const POCKET_R = 21;
const POCKETS = [
  { x: MARGIN + 14, y: MARGIN + 14 },
  { x: BOARD_SIZE - MARGIN - 14, y: MARGIN + 14 },
  { x: MARGIN + 14, y: BOARD_SIZE - MARGIN - 14 },
  { x: BOARD_SIZE - MARGIN - 14, y: BOARD_SIZE - MARGIN - 14 },
];

export const CarromStrike: React.FC<GameProps> = ({
  mode = 'bot',
  difficulty = 'medium',
  players,
  onGameOver,
  onTurnChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [turn, setTurn] = useState<0 | 1>(0); // 0 = White (bottom), 1 = Black (top)
  const [strikerX, setStrikerX] = useState(BOARD_SIZE / 2);
  const [phase, setPhase] = useState<'place' | 'moving' | 'done'>('place');
  const [statusMsg, setStatusMsg] = useState('Slide striker, then drag back on striker to shoot!');

  const p1Name = players[0]?.name || 'Player 1';
  const p2Name = players[1]?.name || (mode === 'bot' ? 'AI Bot' : 'Player 2');

  const simRef = useRef<{
    discs: Disc[];
    dragging: boolean;
    dragX: number;
    dragY: number;
    turn: 0 | 1;
    phase: 'place' | 'moving' | 'done';
    scores: [number, number];
    pocketedThisTurn: Array<'white' | 'black' | 'queen' | 'striker'>;
    particles: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>;
  }>({
    discs: [],
    dragging: false,
    dragX: 0,
    dragY: 0,
    turn: 0,
    phase: 'place',
    scores: [0, 0],
    pocketedThisTurn: [],
    particles: [],
  });

  const initBoard = () => {
    const cx = BOARD_SIZE / 2;
    const cy = BOARD_SIZE / 2;
    const discs: Disc[] = [];

    // Queen at exact center
    discs.push({ id: 'queen', x: cx, y: cy, vx: 0, vy: 0, r: 12, type: 'queen', pocketed: false });

    // Inner ring of 6 alternating coins
    const innerR = 26;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      discs.push({
        id: `inner-${i}`,
        x: cx + Math.cos(a) * innerR,
        y: cy + Math.sin(a) * innerR,
        vx: 0,
        vy: 0,
        r: 12,
        type: i % 2 === 0 ? 'white' : 'black',
        pocketed: false,
      });
    }

    // Outer ring of 6 coins (3 white, 3 black -> 6 each total for fast fun matches!)
    const outerR = 50;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      discs.push({
        id: `outer-${i}`,
        x: cx + Math.cos(a) * outerR,
        y: cy + Math.sin(a) * outerR,
        vx: 0,
        vy: 0,
        r: 12,
        type: i % 2 === 0 ? 'black' : 'white',
        pocketed: false,
      });
    }

    // Striker
    discs.push({
      id: 'striker',
      x: cx,
      y: BOARD_SIZE - 78,
      vx: 0,
      vy: 0,
      r: 15.5,
      type: 'striker',
      pocketed: false,
    });

    simRef.current = {
      discs,
      dragging: false,
      dragX: 0,
      dragY: 0,
      turn: 0,
      phase: 'place',
      scores: [0, 0],
      pocketedThisTurn: [],
      particles: [],
    };
    setScores([0, 0]);
    setTurn(0);
    setPhase('place');
    setStrikerX(cx);
    setStatusMsg(`${p1Name}'s Turn (White) — Drag from striker to aim & shoot`);
    onTurnChange?.(`${p1Name} (White)`);
  };

  useEffect(() => {
    initBoard();
  }, []);

  // Update striker X position when slider changes
  useEffect(() => {
    const s = simRef.current;
    if (s.phase !== 'place') return;
    const striker = s.discs.find(d => d.type === 'striker');
    if (striker) {
      striker.x = strikerX;
      striker.y = s.turn === 0 ? BOARD_SIZE - 78 : 78;
      striker.vx = 0;
      striker.vy = 0;
      striker.pocketed = false;
    }
  }, [strikerX, turn, phase]);

  // Bot turn shot planner
  useEffect(() => {
    if (mode !== 'bot' || turn !== 1 || phase !== 'place') return;
    const timer = setTimeout(() => {
      const s = simRef.current;
      if (s.phase !== 'place' || s.turn !== 1) return;
      const striker = s.discs.find(d => d.type === 'striker')!;
      const targets = s.discs.filter(d => !d.pocketed && (d.type === 'black' || d.type === 'queen'));
      if (targets.length === 0) return;

      // Pick best target near any pocket
      let bestTarget = targets[0];
      let bestPocket = POCKETS[0];
      let bestScore = Infinity;

      for (const t of targets) {
        for (const p of POCKETS) {
          const dist = Math.hypot(t.x - p.x, t.y - p.y);
          if (dist < bestScore) {
            bestScore = dist;
            bestTarget = t;
            bestPocket = p;
          }
        }
      }

      // Position striker along top baseline (y = 78)
      const desiredX = Math.max(95, Math.min(BOARD_SIZE - 95, bestTarget.x + (bestTarget.x - bestPocket.x) * 0.25));
      striker.x = desiredX;
      striker.y = 78;
      striker.pocketed = false;
      setStrikerX(desiredX);

      // Compute shot vector toward target (with aim offset toward pocket)
      const toPocketAngle = Math.atan2(bestPocket.y - bestTarget.y, bestPocket.x - bestTarget.x);
      const aimX = bestTarget.x - Math.cos(toPocketAngle) * (bestTarget.r + striker.r - 2);
      const aimY = bestTarget.y - Math.sin(toPocketAngle) * (bestTarget.r + striker.r - 2);
      const spread = difficulty === 'hard' ? 0.03 : difficulty === 'medium' ? 0.08 : 0.16;
      const shotAngle = Math.atan2(aimY - striker.y, aimX - striker.x) + (Math.random() - 0.5) * spread;
      const power = 13 + Math.random() * 4;

      striker.vx = Math.cos(shotAngle) * power;
      striker.vy = Math.sin(shotAngle) * power;
      s.pocketedThisTurn = [];
      s.phase = 'moving';
      setPhase('moving');
      setStatusMsg(`${p2Name} strikes!`);
      sounds.playCapture();
    }, getBotThinkDelay(difficulty, 'standard'));

    return () => clearTimeout(timer);
  }, [turn, phase, mode, difficulty, p2Name]);

  // Physics + Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const finalizeTurn = () => {
      const s = simRef.current;
      const ownColor = s.turn === 0 ? 'white' : 'black';
      let keepTurn = false;
      let foul = false;
      const newScores: [number, number] = [...s.scores];

      for (const pType of s.pocketedThisTurn) {
        if (pType === 'striker') {
          foul = true;
        } else if (pType === 'queen') {
          newScores[s.turn] += 3;
          keepTurn = true;
        } else if (pType === ownColor) {
          newScores[s.turn] += 1;
          keepTurn = true;
        } else {
          newScores[s.turn === 0 ? 1 : 0] += 1;
        }
      }

      if (foul) {
        newScores[s.turn] = Math.max(0, newScores[s.turn] - 1);
        keepTurn = false;
      }

      s.scores = newScores;
      setScores([...newScores]);

      // Check remaining coins
      const whitesLeft = s.discs.filter(d => d.type === 'white' && !d.pocketed).length;
      const blacksLeft = s.discs.filter(d => d.type === 'black' && !d.pocketed).length;

      if (whitesLeft === 0 || blacksLeft === 0) {
        s.phase = 'done';
        setPhase('done');
        const winnerIdx: 0 | 1 =
          whitesLeft === 0 && blacksLeft > 0
            ? 0
            : blacksLeft === 0 && whitesLeft > 0
            ? 1
            : newScores[0] >= newScores[1]
            ? 0
            : 1;
        const winName = winnerIdx === 0 ? p1Name : p2Name;
        const reason =
          whitesLeft === 0
            ? `${p1Name} pocketed every White coin on the carrom board (${newScores[0]}–${newScores[1]})!`
            : `${p2Name} pocketed every Black coin on the carrom board (${newScores[1]}–${newScores[0]})!`;
        sounds.playVictory();
        onGameOver({
          winnerId: players[winnerIdx]?.id,
          winnerName: winName,
          score: newScores[winnerIdx] * 100,
          reason,
          stats: [
            { label: `${p1Name} (White)`, value: `${newScores[0]} pts` },
            { label: `${p2Name} (Black)`, value: `${newScores[1]} pts` },
          ],
        });
        return;
      }

      const nextTurn: 0 | 1 = keepTurn ? s.turn : s.turn === 0 ? 1 : 0;
      s.turn = nextTurn;
      s.phase = 'place';

      // Reset striker to active player's baseline
      const striker = s.discs.find(d => d.type === 'striker')!;
      striker.pocketed = false;
      striker.x = BOARD_SIZE / 2;
      striker.y = nextTurn === 0 ? BOARD_SIZE - 78 : 78;
      striker.vx = 0;
      striker.vy = 0;

      setTurn(nextTurn);
      setStrikerX(BOARD_SIZE / 2);
      setPhase('place');
      const activeName = nextTurn === 0 ? p1Name : p2Name;
      const activeLabel = nextTurn === 0 ? 'White' : 'Black';
      setStatusMsg(
        foul
          ? `Striker foul (-1 pt)! ${activeName}'s Turn (${activeLabel})`
          : keepTurn
          ? `Nice shot! Bonus turn for ${activeName} (${activeLabel})`
          : `${activeName}'s Turn (${activeLabel})`
      );
      onTurnChange?.(`${activeName} (${activeLabel})`);
    };

    const tick = () => {
      const s = simRef.current;

      if (s.phase === 'moving') {
        let anyMoving = false;

        // Substeps for crisp collisions
        for (let step = 0; step < 2; step++) {
          for (const d of s.discs) {
            if (d.pocketed) continue;
            d.x += d.vx * 0.5;
            d.y += d.vy * 0.5;
            d.vx *= 0.986;
            d.vy *= 0.986;

            if (Math.hypot(d.vx, d.vy) < 0.08) {
              d.vx = 0;
              d.vy = 0;
            } else {
              anyMoving = true;
            }

            // Wall rebounds
            const minB = MARGIN + d.r;
            const maxB = BOARD_SIZE - MARGIN - d.r;
            if (d.x < minB) {
              d.x = minB;
              d.vx = Math.abs(d.vx) * 0.85;
              sounds.playChipClink();
            } else if (d.x > maxB) {
              d.x = maxB;
              d.vx = -Math.abs(d.vx) * 0.85;
              sounds.playChipClink();
            }
            if (d.y < minB) {
              d.y = minB;
              d.vy = Math.abs(d.vy) * 0.85;
              sounds.playChipClink();
            } else if (d.y > maxB) {
              d.y = maxB;
              d.vy = -Math.abs(d.vy) * 0.85;
              sounds.playChipClink();
            }

            // Check Pockets
            for (const p of POCKETS) {
              if (Math.hypot(d.x - p.x, d.y - p.y) < POCKET_R - 2) {
                d.pocketed = true;
                d.vx = 0;
                d.vy = 0;
                s.pocketedThisTurn.push(d.type);
                sounds.playScore();
                for (let k = 0; k < 10; k++) {
                  s.particles.push({
                    x: p.x,
                    y: p.y,
                    vx: (Math.random() - 0.5) * 5,
                    vy: (Math.random() - 0.5) * 5,
                    life: 1,
                    color: d.type === 'queen' ? '#ff2a3d' : d.type === 'white' ? '#f8fafc' : '#f59e0b',
                  });
                }
                break;
              }
            }
          }

          // Elastic Disc-to-Disc Collisions
          for (let i = 0; i < s.discs.length; i++) {
            const a = s.discs[i];
            if (a.pocketed) continue;
            for (let j = i + 1; j < s.discs.length; j++) {
              const b = s.discs[j];
              if (b.pocketed) continue;
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dist = Math.hypot(dx, dy);
              const minDist = a.r + b.r;
              if (dist > 0 && dist < minDist) {
                const nx = dx / dist;
                const ny = dy / dist;
                const overlap = (minDist - dist) * 0.5;
                a.x -= nx * overlap;
                a.y -= ny * overlap;
                b.x += nx * overlap;
                b.y += ny * overlap;

                const dvx = a.vx - b.vx;
                const dvy = a.vy - b.vy;
                const relVel = dvx * nx + dvy * ny;
                if (relVel > 0) {
                  const massA = a.type === 'striker' ? 1.8 : 1;
                  const massB = b.type === 'striker' ? 1.8 : 1;
                  const impulse = (1.85 * relVel) / (massA + massB);
                  a.vx -= impulse * massB * nx;
                  a.vy -= impulse * massB * ny;
                  b.vx += impulse * massA * nx;
                  b.vy += impulse * massA * ny;
                  if (relVel > 1.5) sounds.playPaddleBounce();
                }
              }
            }
          }
        }

        if (!anyMoving) {
          finalizeTurn();
        }
      }

      // Particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life -= 0.04;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      // === RENDER PREMIUM CARROM BOARD ===
      // Outer obsidian-mahogany frame
      ctx.fillStyle = '#180c0d';
      ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);
      ctx.strokeStyle = '#ff2a3d';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, BOARD_SIZE - 4, BOARD_SIZE - 4);

      // Inner smooth playing surface
      const boardGrad = ctx.createRadialGradient(
        BOARD_SIZE / 2,
        BOARD_SIZE / 2,
        20,
        BOARD_SIZE / 2,
        BOARD_SIZE / 2,
        280
      );
      boardGrad.addColorStop(0, '#1e1b24');
      boardGrad.addColorStop(1, '#111016');
      ctx.fillStyle = boardGrad;
      ctx.fillRect(MARGIN, MARGIN, BOARD_SIZE - MARGIN * 2, BOARD_SIZE - MARGIN * 2);

      // Center ornate compass circle
      ctx.strokeStyle = 'rgba(255, 42, 61, 0.35)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(BOARD_SIZE / 2, BOARD_SIZE / 2, 58, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(BOARD_SIZE / 2, BOARD_SIZE / 2, 16, 0, Math.PI * 2);
      ctx.stroke();

      // Diagonal foul arrows toward pockets
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      POCKETS.forEach(p => {
        const dx = BOARD_SIZE / 2 - p.x;
        const dy = BOARD_SIZE / 2 - p.y;
        const len = Math.hypot(dx, dy);
        ctx.beginPath();
        ctx.moveTo(p.x + (dx / len) * 34, p.y + (dy / len) * 34);
        ctx.lineTo(p.x + (dx / len) * 115, p.y + (dy / len) * 115);
        ctx.stroke();
      });

      // Top & Bottom Baselines
      [78, BOARD_SIZE - 78].forEach((by, idx) => {
        const isCurrent = s.turn === (idx === 1 ? 0 : 1);
        ctx.strokeStyle = isCurrent ? 'rgba(255, 42, 61, 0.7)' : 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(90, by - 9);
        ctx.lineTo(BOARD_SIZE - 90, by - 9);
        ctx.moveTo(90, by + 9);
        ctx.lineTo(BOARD_SIZE - 90, by + 9);
        ctx.stroke();

        // Baseline end crimson circles
        [90, BOARD_SIZE - 90].forEach(bx => {
          ctx.fillStyle = isCurrent ? '#ff2a3d' : '#475569';
          ctx.beginPath();
          ctx.arc(bx, by, 9, 0, Math.PI * 2);
          ctx.fill();
        });
      });

      // Corner Pockets
      POCKETS.forEach(p => {
        ctx.fillStyle = '#030305';
        ctx.beginPath();
        ctx.arc(p.x, p.y, POCKET_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 42, 61, 0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // Aim vector line when dragging striker
      if (s.dragging && s.phase === 'place') {
        const striker = s.discs.find(d => d.type === 'striker');
        if (striker) {
          const pullX = striker.x - s.dragX;
          const pullY = striker.y - s.dragY;
          const pullDist = Math.min(130, Math.hypot(pullX, pullY));
          const angle = Math.atan2(pullY, pullX);

          // Power ring
          ctx.strokeStyle = 'rgba(255, 42, 61, 0.5)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(striker.x, striker.y, Math.max(20, pullDist * 0.55), 0, Math.PI * 2);
          ctx.stroke();

          // Forward aim guide
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(striker.x, striker.y);
          ctx.lineTo(striker.x + Math.cos(angle) * (pullDist * 1.9), striker.y + Math.sin(angle) * (pullDist * 1.9));
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Draw Discs
      for (const d of s.discs) {
        if (d.pocketed) continue;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 2;

        if (d.type === 'white') {
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r * 0.52, 0, Math.PI * 2);
          ctx.stroke();
        } else if (d.type === 'black') {
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r * 0.52, 0, Math.PI * 2);
          ctx.stroke();
        } else if (d.type === 'queen') {
          ctx.fillStyle = '#ff2a3d';
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fda4af';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Striker (Gold & Crimson Star)
          const sg = ctx.createRadialGradient(d.x - 4, d.y - 4, 2, d.x, d.y, d.r);
          sg.addColorStop(0, '#fef08a');
          sg.addColorStop(0.7, '#f59e0b');
          sg.addColorStop(1, '#b45309');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#ff2a3d';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw Particles
      for (const pt of s.particles) {
        ctx.globalAlpha = pt.life;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [onGameOver, onTurnChange, p1Name, p2Name, players]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * BOARD_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * BOARD_SIZE,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (s.phase !== 'place') return;
    if (mode === 'bot' && s.turn === 1) return;
    const pt = getCanvasPoint(e);
    const striker = s.discs.find(d => d.type === 'striker');
    if (striker && Math.hypot(pt.x - striker.x, pt.y - striker.y) < 42) {
      s.dragging = true;
      s.dragX = pt.x;
      s.dragY = pt.y;
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (!s.dragging) return;
    const pt = getCanvasPoint(e);
    s.dragX = pt.x;
    s.dragY = pt.y;
  };

  const handlePointerUp = () => {
    const s = simRef.current;
    if (!s.dragging) return;
    s.dragging = false;
    const striker = s.discs.find(d => d.type === 'striker');
    if (!striker) return;
    const dx = striker.x - s.dragX;
    const dy = striker.y - s.dragY;
    const dist = Math.hypot(dx, dy);
    if (dist < 12) return;

    const power = Math.min(18, dist * 0.16);
    const angle = Math.atan2(dy, dx);
    striker.vx = Math.cos(angle) * power;
    striker.vy = Math.sin(angle) * power;
    s.pocketedThisTurn = [];
    s.phase = 'moving';
    setPhase('moving');
    sounds.playCapture();
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto select-none gap-2.5">
      {/* Scoreboard */}
      <div className="w-full flex items-center justify-between px-4 py-2 bg-[#0d0d12] border border-white/10 rounded-2xl shadow-lg">
        <div className={`flex items-center gap-2 px-2 py-1 rounded-xl ${turn === 0 ? 'bg-red-950/50 border border-red-500/40' : ''}`}>
          <div className="w-4 h-4 rounded-full bg-white border-2 border-slate-400" />
          <div>
            <div className="text-xs font-bold text-white truncate max-w-[90px]">{p1Name}</div>
            <div className="text-[10px] text-slate-400">White</div>
          </div>
          <span className="text-xl font-black font-mono text-white ml-1">{scores[0]}</span>
        </div>

        <div className="text-center">
          <div className="text-[9px] font-black uppercase tracking-wider text-red-400">Queen = +3</div>
          <div className="text-[10px] text-slate-400 font-mono">6 vs 6 Coins</div>
        </div>

        <div className={`flex items-center gap-2 px-2 py-1 rounded-xl ${turn === 1 ? 'bg-cyan-950/50 border border-cyan-500/40' : ''}`}>
          <span className="text-xl font-black font-mono text-white mr-1">{scores[1]}</span>
          <div className="text-right">
            <div className="text-xs font-bold text-white truncate max-w-[90px]">{p2Name}</div>
            <div className="text-[10px] text-slate-400">Black</div>
          </div>
          <div className="w-4 h-4 rounded-full bg-slate-800 border-2 border-slate-400" />
        </div>
      </div>

      {/* Status Banner */}
      <div className="text-xs font-bold text-amber-300 bg-[#121218] border border-white/10 px-3 py-1.5 rounded-full text-center">
        {statusMsg}
      </div>

      {/* Carrom Canvas */}
      <div className="w-full aspect-square max-w-[420px] rounded-2xl overflow-hidden arena-frame touch-none">
        <canvas
          ref={canvasRef}
          width={BOARD_SIZE}
          height={BOARD_SIZE}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="w-full h-full block cursor-grab active:cursor-grabbing"
        />
      </div>

      {/* Striker Position Slider */}
      <div className="w-full bg-[#0d0d12] border border-white/10 rounded-2xl px-4 py-2.5 flex items-center gap-3">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0">Striker Pos</span>
        <input
          type="range"
          min={92}
          max={BOARD_SIZE - 92}
          value={strikerX}
          disabled={phase !== 'place' || (mode === 'bot' && turn === 1)}
          onChange={e => setStrikerX(Number(e.target.value))}
          className="w-full accent-[#ff2a3d] cursor-pointer"
        />
      </div>
    </div>
  );
};
