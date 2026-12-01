import React, { useEffect, useRef, useState } from 'react';
import { Trophy, Target } from 'lucide-react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

const W = 400;
const H = 430;
const GOAL_LEFT = 55;
const GOAL_RIGHT = 345;
const GOAL_TOP = 95;
const GOAL_BOTTOM = 225;
const BALL_START_X = W / 2;
const BALL_START_Y = 365;
const TOTAL_KICKS = 5;

export const PenaltyStriker: React.FC<GameProps> = ({ players, onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [goals, setGoals] = useState(0);
  const [saves, setSaves] = useState(0);
  const [kickResults, setKickResults] = useState<Array<'goal' | 'miss' | null>>(
    Array(TOTAL_KICKS).fill(null)
  );
  const [banner, setBanner] = useState('Tap inside the goal net to aim & strike!');

  const simRef = useRef({
    aimX: W / 2,
    aimY: 155,
    powerPhase: 0,
    phase: 'aim' as 'aim' | 'flight' | 'result',
    flightT: 0,
    targetX: W / 2,
    targetY: 155,
    keeperX: W / 2,
    keeperY: 192,
    keeperDiveX: W / 2,
    keeperDiveY: 192,
    keeperTilt: 0,
    netRipple: 0,
    goals: 0,
    saves: 0,
    kickIdx: 0,
    results: Array(TOTAL_KICKS).fill(null) as Array<'goal' | 'miss' | null>,
    over: false,
  });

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
      s.powerPhase += dt * 3.1;
      if (s.netRipple > 0) s.netRipple = Math.max(0, s.netRipple - dt * 2.2);

      // Night stadium sky + floodlights
      const sky = ctx.createLinearGradient(0, 0, 0, GOAL_BOTTOM);
      sky.addColorStop(0, '#05060b');
      sky.addColorStop(1, '#120b14');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, GOAL_BOTTOM);

      // Stadium floodlight cones
      [85, 315].forEach(lx => {
        const cone = ctx.createRadialGradient(lx, 18, 4, lx, 18, 120);
        cone.addColorStop(0, 'rgba(255,255,255,0.34)');
        cone.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = cone;
        ctx.fillRect(0, 0, W, GOAL_BOTTOM);
      });

      // Pitch grass
      const grass = ctx.createLinearGradient(0, GOAL_BOTTOM, 0, H);
      grass.addColorStop(0, '#14532d');
      grass.addColorStop(0.5, '#15803d');
      grass.addColorStop(1, '#0f3f24');
      ctx.fillStyle = grass;
      ctx.fillRect(0, GOAL_BOTTOM, W, H - GOAL_BOTTOM);

      // Pitch stripes & penalty box
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GOAL_BOTTOM);
      ctx.lineTo(W, GOAL_BOTTOM);
      ctx.stroke();
      ctx.strokeRect(25, GOAL_BOTTOM, W - 50, 115);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(BALL_START_X, BALL_START_Y, 4, 0, Math.PI * 2);
      ctx.fill();

      // Goal Net Mesh
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      for (let x = GOAL_LEFT + 14; x < GOAL_RIGHT; x += 16) {
        const wave = Math.sin(s.netRipple * 18 + x * 0.08) * s.netRipple * 6;
        ctx.beginPath();
        ctx.moveTo(x, GOAL_TOP);
        ctx.quadraticCurveTo(x + wave, (GOAL_TOP + GOAL_BOTTOM) / 2, x, GOAL_BOTTOM);
        ctx.stroke();
      }
      for (let y = GOAL_TOP + 14; y < GOAL_BOTTOM; y += 16) {
        const wave = Math.sin(s.netRipple * 18 + y * 0.1) * s.netRipple * 5;
        ctx.beginPath();
        ctx.moveTo(GOAL_LEFT, y);
        ctx.quadraticCurveTo(W / 2, y + wave, GOAL_RIGHT, y);
        ctx.stroke();
      }
      ctx.restore();

      // Goal Frame Posts
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 7;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(GOAL_LEFT, GOAL_BOTTOM);
      ctx.lineTo(GOAL_LEFT, GOAL_TOP);
      ctx.lineTo(GOAL_RIGHT, GOAL_TOP);
      ctx.lineTo(GOAL_RIGHT, GOAL_BOTTOM);
      ctx.stroke();

      // Animate Keeper
      if (s.phase === 'flight') {
        s.flightT += dt * 2.55;
        const p = Math.min(1, s.flightT);
        s.keeperX = W / 2 + (s.keeperDiveX - W / 2) * Math.min(1, p * 1.15);
        s.keeperY = 192 + (s.keeperDiveY - 192) * Math.min(1, p * 1.15);
        s.keeperTilt = ((s.keeperDiveX - W / 2) / 130) * 0.85 * Math.min(1, p * 1.2);

        if (p >= 1) {
          s.phase = 'result';
          const inGoal =
            s.targetX > GOAL_LEFT + 10 &&
            s.targetX < GOAL_RIGHT - 10 &&
            s.targetY > GOAL_TOP + 10 &&
            s.targetY < GOAL_BOTTOM;
          const keeperDist = Math.hypot(s.targetX - s.keeperX, s.targetY - (s.keeperY - 14));
          const saved = keeperDist < 38;

          let outcome: 'goal' | 'miss' = 'miss';
          if (inGoal && !saved) {
            outcome = 'goal';
            s.goals += 1;
            s.netRipple = 1;
            setGoals(s.goals);
            const pts = s.goals * 100;
            onScoreUpdate?.(pts);
            const isTopCorner =
              s.targetY < GOAL_TOP + 44 &&
              (s.targetX < GOAL_LEFT + 75 || s.targetX > GOAL_RIGHT - 75);
            setBanner(isTopCorner ? 'TOP CORNER SCREAMER! GOAL!' : 'BACK OF THE NET! GOAL!');
            sounds.playScore();
          } else {
            s.saves += 1;
            setSaves(s.saves);
            setBanner(saved ? 'KEEPER DIVING SAVE!' : 'OFF THE WOODWORK!');
            sounds.playCapture();
          }

          s.results[s.kickIdx] = outcome;
          setKickResults([...s.results]);
          s.kickIdx += 1;

          setTimeout(() => {
            if (s.kickIdx >= TOTAL_KICKS) {
              s.over = true;
              const finalScore = s.goals * 100;
              const won = s.goals >= 3;
              if (won) sounds.playVictory();
              else sounds.playDefeat();
              onGameOver({
                winnerId: won ? players[0]?.id : undefined,
                winnerName: won ? players[0]?.name : 'Goalkeeper',
                score: finalScore,
                reason: `Converted ${s.goals} of ${TOTAL_KICKS} penalties (${finalScore} pts).`,
              });
            } else {
              s.phase = 'aim';
              s.keeperX = W / 2;
              s.keeperY = 192;
              s.keeperTilt = 0;
              setBanner(`Kick ${s.kickIdx + 1} of ${TOTAL_KICKS} — Tap target to shoot!`);
            }
          }, 950);
        }
      }

      // Draw Goalkeeper
      ctx.save();
      ctx.translate(s.keeperX, s.keeperY);
      ctx.rotate(s.keeperTilt);
      // Jersey
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.roundRect(-14, -26, 28, 30, 6);
      ctx.fill();
      // Arms & Gloves
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, -18);
      ctx.lineTo(-32, -26);
      ctx.moveTo(12, -18);
      ctx.lineTo(32, -26);
      ctx.stroke();
      ctx.fillStyle = '#ff2a3d';
      ctx.beginPath();
      ctx.arc(-33, -27, 6, 0, Math.PI * 2);
      ctx.arc(33, -27, 6, 0, Math.PI * 2);
      ctx.fill();
      // Head
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(0, -35, 9, 0, Math.PI * 2);
      ctx.fill();
      // Shorts & legs
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-11, 4, 22, 12);
      ctx.restore();

      // Aim Reticle (when aiming)
      if (s.phase === 'aim' && !s.over) {
        const pulse = 1 + Math.sin(s.powerPhase * 2) * 0.14;
        ctx.save();
        ctx.strokeStyle = '#ff2a3d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(s.aimX, s.aimY, 16 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(s.aimX, s.aimY, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Soccer Ball
      const p = s.phase === 'aim' ? 0 : Math.min(1, s.flightT);
      const bx = BALL_START_X + (s.targetX - BALL_START_X) * p;
      const by = BALL_START_Y + (s.targetY - BALL_START_Y) * p - Math.sin(p * Math.PI) * 58;
      const br = 19 - p * 8.5;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(bx, BALL_START_Y + (GOAL_BOTTOM - BALL_START_Y) * p + 12, br * 0.9, br * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ball body
      const bGrad = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, 2, bx, by, br);
      bGrad.addColorStop(0, '#ffffff');
      bGrad.addColorStop(0.75, '#e2e8f0');
      bGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(bx, by, br * 0.34, 0, Math.PI * 2);
      ctx.fill();

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toPt = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c) return { x: W / 2, y: 155 };
    const r = c.getBoundingClientRect();
    return {
      x: Math.max(GOAL_LEFT + 14, Math.min(GOAL_RIGHT - 14, ((clientX - r.left) / r.width) * W)),
      y: Math.max(GOAL_TOP + 14, Math.min(GOAL_BOTTOM - 12, ((clientY - r.top) / r.height) * H)),
    };
  };

  const shootAt = (x: number, y: number) => {
    const s = simRef.current;
    if (s.phase !== 'aim' || s.over) return;
    sounds.playMove();
    s.aimX = x;
    s.aimY = y;
    s.targetX = x;
    s.targetY = y;
    s.flightT = 0;
    s.phase = 'flight';

    // Smart keeper guess: 38% reads the side, otherwise guesses randomly
    const readsPlayer = Math.random() < 0.38;
    const diveTargetX = readsPlayer
      ? x + (Math.random() * 54 - 27)
      : GOAL_LEFT + 35 + Math.random() * (GOAL_RIGHT - GOAL_LEFT - 70);
    s.keeperDiveX = Math.max(GOAL_LEFT + 34, Math.min(GOAL_RIGHT - 34, diveTargetX));
    s.keeperDiveY = Math.max(GOAL_TOP + 34, Math.min(GOAL_BOTTOM - 18, y + (Math.random() * 44 - 22)));
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center gap-3 select-none">
      {/* Scoreboard */}
      <div className="w-full glass-surface rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-emerald-400" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Goals</div>
            <div className="text-base font-black font-mono text-white leading-none">{goals}</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {kickResults.map((res, idx) => (
            <span
              key={idx}
              className={`w-5 h-5 rounded-full border text-[10px] font-black flex items-center justify-center ${
                res === 'goal'
                  ? 'bg-emerald-500 border-emerald-300 text-black'
                  : res === 'miss'
                  ? 'bg-red-600/80 border-red-400 text-white'
                  : 'bg-white/[0.06] border-white/15 text-slate-500'
              }`}
            >
              {res === 'goal' ? 'G' : res === 'miss' ? 'X' : idx + 1}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <Target className="w-4 h-4 text-[#ff2a3d]" />
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Saved</div>
            <div className="text-base font-black font-mono text-red-400 leading-none">{saves}</div>
          </div>
        </div>
      </div>

      {/* Stadium Canvas */}
      <div className="arena-frame rounded-3xl p-2 w-full">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerMove={e => {
            if (simRef.current.phase !== 'aim') return;
            const pt = toPt(e.clientX, e.clientY);
            simRef.current.aimX = pt.x;
            simRef.current.aimY = pt.y;
          }}
          onPointerDown={e => {
            const pt = toPt(e.clientX, e.clientY);
            shootAt(pt.x, pt.y);
          }}
          className="w-full rounded-2xl touch-none cursor-crosshair block"
        />
      </div>

      <div className="glass-pill px-4 py-1.5 rounded-full text-xs font-bold text-slate-100 text-center">
        {banner}
      </div>
    </div>
  );
};
