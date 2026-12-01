import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';
import { Dices, Crown, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface SnakeSpecies {
  head: number;
  tail: number;
  bodyMain: string;
  bodyDark: string;
  pattern: string;
  eye: string;
  bend: number;
}

const SNAKE_SPECIES: SnakeSpecies[] = [
  { head: 98, tail: 79, bodyMain: '#dc2626', bodyDark: '#450a0a', pattern: '#fca5a5', eye: '#fde047', bend: 68 },
  { head: 94, tail: 55, bodyMain: '#15803d', bodyDark: '#052e16', pattern: '#86efac', eye: '#facc15', bend: -78 },
  { head: 87, tail: 36, bodyMain: '#b45309', bodyDark: '#451a03', pattern: '#fde68a', eye: '#ff2a3d', bend: 84 },
  { head: 62, tail: 19, bodyMain: '#be123c', bodyDark: '#4c0519', pattern: '#fda4af', eye: '#fef08a', bend: -76 },
  { head: 54, tail: 34, bodyMain: '#0f766e', bodyDark: '#042f2e', pattern: '#5eead4', eye: '#facc15', bend: 64 },
  { head: 47, tail: 26, bodyMain: '#991b1b', bodyDark: '#3f0707', pattern: '#fbbf24', eye: '#ffffff', bend: -62 },
  { head: 17, tail: 7, bodyMain: '#166534', bodyDark: '#052e16', pattern: '#bef264', eye: '#ff2a3d', bend: 54 },
];

const SNAKES: Record<number, number> = Object.fromEntries(SNAKE_SPECIES.map(s => [s.head, s.tail]));

const LADDERS: Record<number, number> = {
  4: 25,
  13: 46,
  33: 49,
  42: 63,
  50: 69,
  64: 83,
  74: 92,
};

const getSquareCenter = (sq: number): { x: number; y: number } => {
  const clamped = Math.max(1, Math.min(100, sq));
  const zeroBased = clamped - 1;
  const rowFromBottom = Math.floor(zeroBased / 10);
  const colInRow = zeroBased % 10;
  const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
  const rowFromTop = 9 - rowFromBottom;
  return {
    x: col * 100 + 50,
    y: rowFromTop * 100 + 50,
  };
};

// Evaluate cubic Bézier spline point & derivative
const evalCubic = (
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  t: number
) => {
  const mt = 1 - t;
  const x = mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x;
  const y = mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y;
  const dx =
    3 * mt * mt * (p1.x - p0.x) +
    6 * mt * t * (p2.x - p1.x) +
    3 * t * t * (p3.x - p2.x);
  const dy =
    3 * mt * mt * (p1.y - p0.y) +
    6 * mt * t * (p2.y - p1.y) +
    3 * t * t * (p3.y - p2.y);
  return { x, y, dx, dy };
};

// Build an anatomically tapered realistic serpent polygon + dorsal scale diamonds + head angle
const buildRealisticSerpent = (sp: SnakeSpecies) => {
  const h = getSquareCenter(sp.head);
  const tailPt = getSquareCenter(sp.tail);
  const dx = tailPt.x - h.x;
  const dy = tailPt.y - h.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * sp.bend;
  const ny = (dx / len) * sp.bend;

  const p1 = { x: h.x + dx * 0.3 + nx, y: h.y + dy * 0.3 + ny };
  const p2 = { x: h.x + dx * 0.72 - nx * 0.95, y: h.y + dy * 0.72 - ny * 0.95 };

  const samples = 26;
  const leftEdge: string[] = [];
  const rightEdge: string[] = [];
  const centerLine: string[] = [];
  const diamonds: Array<{ x: number; y: number; angle: number; scale: number }> = [];

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pt = evalCubic(h, p1, p2, tailPt, t);
    const mag = Math.hypot(pt.dx, pt.dy) || 1;
    const px = -pt.dy / mag;
    const py = pt.dx / mag;

    // Anatomical width profile: slim neck -> muscular midbody -> tapered sharp tail tip
    const neckDip = t < 0.1 ? 0.72 + t * 2.8 : 1;
    const taper = Math.pow(1 - t, 0.72);
    const halfW = Math.max(1.2, 11.5 * neckDip * taper);

    leftEdge.push(`${(pt.x + px * halfW).toFixed(1)},${(pt.y + py * halfW).toFixed(1)}`);
    rightEdge.unshift(`${(pt.x - px * halfW).toFixed(1)},${(pt.y - py * halfW).toFixed(1)}`);
    centerLine.push(`${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);

    if (i >= 2 && i <= samples - 3 && i % 2 === 0) {
      diamonds.push({
        x: pt.x,
        y: pt.y,
        angle: (Math.atan2(pt.dy, pt.dx) * 180) / Math.PI,
        scale: Math.max(0.35, taper),
      });
    }
  }

  // Head faces slightly away from the outgoing neck curve
  const neck = evalCubic(h, p1, p2, tailPt, 0.04);
  const headAngle = (Math.atan2(h.y - neck.y, h.x - neck.x) * 180) / Math.PI;

  return {
    bodyPolygon: [...leftEdge, ...rightEdge].join(' '),
    spinePath: centerLine.join(' '),
    diamonds,
    headX: h.x,
    headY: h.y,
    headAngle,
    p0: h,
    p1,
    p2,
    p3: tailPt,
  };
};

// Crisp Vector 3D Pip Die
const DiceFace: React.FC<{ value: number; rolling: boolean }> = ({ value, rolling }) => {
  const pips: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const active = pips[value] || [4];
  return (
    <div
      className={`w-12 h-12 rounded-2xl bg-gradient-to-br from-[#232331] to-[#0a0a10] border border-white/20 shadow-[0_8px_20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.25)] grid grid-cols-3 grid-rows-3 place-items-center p-2 transition-transform ${
        rolling ? 'animate-dice-tumble border-red-500/70' : ''
      }`}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`w-2 h-2 rounded-full transition-all ${
            active.includes(idx)
              ? value === 6
                ? 'bg-[#ff2a3d] shadow-[0_0_8px_#ff2a3d]'
                : 'bg-white shadow-[0_0_6px_rgba(255,255,255,0.7)]'
              : 'bg-transparent'
          }`}
        />
      ))}
    </div>
  );
};

export const SnakesAndLadders: React.FC<GameProps> = ({
  mode,
  difficulty = 'medium',
  players,
  onGameOver,
  onTurnChange,
}) => {
  const activePlayers = players.slice(0, Math.max(2, players.length));
  const [positions, setPositions] = useState<number[]>(() => activePlayers.map(() => 1));
  const [customTokenCoords, setCustomTokenCoords] = useState<Record<number, { x: number; y: number }>>({});
  const [currentTurn, setCurrentTurn] = useState<number>(0);
  const [diceVal, setDiceVal] = useState<number>(6);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  const [hoppingIdx, setHoppingIdx] = useState<number | null>(null);
  const [eventNotice, setEventNotice] = useState<{ text: string; tone: 'neutral' | 'ladder' | 'snake' }>({
    text: `${activePlayers[0]?.name}'s turn — Roll to begin`,
    tone: 'neutral',
  });
  const [winner, setWinner] = useState<number | null>(null);
  const statsRef = useRef({ rolls: 0, ladders: 0, snakes: 0 });
  const mountedRef = useRef(true);

  const serpentGeoms = useRef(SNAKE_SPECIES.map(sp => ({ sp, geom: buildRealisticSerpent(sp) }))).current;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const currentPlayer = activePlayers[currentTurn];
  const isBotTurn = (mode === 'bot' && currentTurn > 0) || Boolean(currentPlayer?.isBot);
  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const executeRoll = useCallback(async () => {
    if (isAnimating || winner !== null) return;
    setIsAnimating(true);
    setIsRolling(true);
    sounds.playDiceRoll();
    statsRef.current.rolls += 1;

    for (let i = 0; i < 8; i++) {
      if (!mountedRef.current) return;
      setDiceVal(Math.floor(Math.random() * 6) + 1);
      await sleep(60);
    }

    const finalRoll = Math.floor(Math.random() * 6) + 1;
    if (!mountedRef.current) return;
    setDiceVal(finalRoll);
    setIsRolling(false);
    await sleep(200);

    const startPos = positions[currentTurn];
    let target = startPos + finalRoll;

    if (target > 100) {
      setEventNotice({
        text: `${currentPlayer.name} rolled ${finalRoll} — exact roll required for 100`,
        tone: 'neutral',
      });
      sounds.playInvalid();
      await sleep(520);
    } else {
      // Smooth step-by-step animated hopping
      setHoppingIdx(currentTurn);
      for (let step = startPos + 1; step <= target; step++) {
        if (!mountedRef.current) return;
        setPositions(prev => prev.map((pos, idx) => (idx === currentTurn ? step : pos)));
        sounds.playMove();
        await sleep(165);
      }
      setHoppingIdx(null);

      // Check Ladder or Realistic Serpent Slide!
      if (LADDERS[target]) {
        const dest = LADDERS[target];
        statsRef.current.ladders += 1;
        setEventNotice({
          text: `${currentPlayer.name} climbed the ladder from ${target} to ${dest}`,
          tone: 'ladder',
        });
        await sleep(220);
        if (!mountedRef.current) return;
        sounds.playScore();

        // Smooth climb interpolation along ladder vector
        const pStart = getSquareCenter(target);
        const pEnd = getSquareCenter(dest);
        for (let k = 1; k <= 8; k++) {
          if (!mountedRef.current) return;
          const t = k / 8;
          setCustomTokenCoords({
            [currentTurn]: {
              x: pStart.x + (pEnd.x - pStart.x) * t,
              y: pStart.y + (pEnd.y - pStart.y) * t,
            },
          });
          await sleep(55);
        }
        setCustomTokenCoords({});
        setPositions(prev => prev.map((pos, idx) => (idx === currentTurn ? dest : pos)));
        target = dest;
        await sleep(260);
      } else if (SNAKES[target]) {
        const dest = SNAKES[target];
        statsRef.current.snakes += 1;
        setEventNotice({
          text: `${currentPlayer.name} bitten by a viper — slid from ${target} to ${dest}`,
          tone: 'snake',
        });
        await sleep(240);
        if (!mountedRef.current) return;
        sounds.playCapture();

        // Smooth slither interpolation along the EXACT curved serpent spline!
        const match = serpentGeoms.find(x => x.sp.head === target);
        if (match) {
          for (let k = 1; k <= 12; k++) {
            if (!mountedRef.current) return;
            const pt = evalCubic(match.geom.p0, match.geom.p1, match.geom.p2, match.geom.p3, k / 12);
            setCustomTokenCoords({ [currentTurn]: { x: pt.x, y: pt.y } });
            await sleep(48);
          }
        }
        setCustomTokenCoords({});
        setPositions(prev => prev.map((pos, idx) => (idx === currentTurn ? dest : pos)));
        target = dest;
        await sleep(260);
      } else {
        setEventNotice({
          text: `${currentPlayer.name} rolled ${finalRoll} and moved to square ${target}`,
          tone: 'neutral',
        });
      }

      if (target === 100) {
        setWinner(currentTurn);
        setIsAnimating(false);
        sounds.playVictory();
        onGameOver({
          winnerId: currentPlayer.id,
          winnerName: currentPlayer.name,
          score: Math.max(200, 1200 - statsRef.current.rolls * 15),
          reason: `${currentPlayer.name} reached Square 100 on an exact roll of ${finalRoll}!`,
          stats: [
            { label: 'Total Rolls', value: statsRef.current.rolls },
            { label: 'Ladders / Vipers', value: `${statsRef.current.ladders} / ${statsRef.current.snakes}` },
          ],
        });
        return;
      }
    }

    if (finalRoll === 6 && target < 100) {
      setEventNotice({
        text: `${currentPlayer.name} rolled a 6 — bonus roll awarded`,
        tone: 'ladder',
      });
      onTurnChange?.(`${currentPlayer.name} (Bonus Roll)`);
      setIsAnimating(false);
      return;
    }

    const nextTurn = (currentTurn + 1) % activePlayers.length;
    setCurrentTurn(nextTurn);
    const nextName = activePlayers[nextTurn]?.name || `Player ${nextTurn + 1}`;
    onTurnChange?.(activePlayers[nextTurn]?.isBot ? `${nextName} Thinking` : `${nextName}'s Turn`);
    setIsAnimating(false);
  }, [activePlayers, currentPlayer, currentTurn, isAnimating, onGameOver, onTurnChange, positions, serpentGeoms, winner]);

  useEffect(() => {
    if (isBotTurn && !isAnimating && winner === null) {
      onTurnChange?.(`${currentPlayer?.name} Thinking`);
      const timer = setTimeout(() => {
        executeRoll();
      }, getBotThinkDelay(difficulty, 'standard'));
      return () => clearTimeout(timer);
    }
  }, [currentPlayer?.name, difficulty, executeRoll, isAnimating, isBotTurn, onTurnChange, winner]);

  return (
    <div className="flex flex-col items-center w-full max-w-xl mx-auto select-none gap-3 px-1">
      {/* Players & Dice Glass Command Bar */}
      <div className="w-full glass-panel rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {activePlayers.map((p, idx) => {
            const isActive = currentTurn === idx && winner === null;
            return (
              <div
                key={p.id}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-red-950/50 border-red-500/50 text-white shadow-[0_0_16px_rgba(255,42,61,0.2)]'
                    : 'bg-black/40 border-white/[0.07] text-slate-400'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                  style={{ backgroundColor: p.color }}
                />
                <span className="truncate max-w-[85px]">{p.name}</span>
                <span className="font-mono text-[11px] font-bold text-slate-200 bg-white/[0.06] px-1.5 py-0.5 rounded-md">
                  {positions[idx]}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-3 ml-auto">
          <DiceFace value={diceVal} rolling={isRolling} />
          <button
            onClick={executeRoll}
            disabled={isAnimating || isBotTurn || winner !== null}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all ${
              !isAnimating && !isBotTurn && winner === null
                ? 'bg-gradient-to-b from-[#ff2a3d] to-[#d91e30] hover:from-[#ff3b4d] text-white shadow-lg shadow-red-600/35 active:scale-95 cursor-pointer'
                : 'bg-white/[0.06] border border-white/[0.08] text-slate-400 cursor-not-allowed'
            }`}
          >
            {isBotTurn && winner === null ? (
              <>
                <span className="inline-flex gap-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 thinking-dot" />
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 thinking-dot" />
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 thinking-dot" />
                </span>
                <span>Thinking</span>
              </>
            ) : (
              <>
                <Dices className="w-4 h-4" />
                <span>{isRolling ? 'Rolling' : 'Roll'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Telemetry Notice */}
      <div
        className={`w-full px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
          eventNotice.tone === 'ladder'
            ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-300'
            : eventNotice.tone === 'snake'
            ? 'bg-red-950/50 border-red-500/40 text-red-300'
            : 'bg-white/[0.04] border-white/[0.08] text-slate-300'
        }`}
      >
        {eventNotice.tone === 'ladder' && <ArrowUpRight className="w-4 h-4 shrink-0" />}
        {eventNotice.tone === 'snake' && <ArrowDownRight className="w-4 h-4 shrink-0" />}
        <span>{eventNotice.text}</span>
      </div>

      {/* 10x10 Board + Realistic Illustrated Serpents & Architectural Ladders */}
      <div className="relative w-full aspect-square max-w-[500px] p-2 sm:p-2.5 rounded-3xl arena-frame">
        <div className="relative w-full h-full rounded-2xl overflow-hidden border border-white/10 bg-[#08080c]">
          {/* Base 10x10 Tile Grid */}
          <div className="grid grid-cols-10 grid-rows-10 w-full h-full">
            {Array.from({ length: 100 }).map((_, idx) => {
              const r = Math.floor(idx / 10);
              const c = idx % 10;
              const rFromBottom = 9 - r;
              const sq = rFromBottom * 10 + (rFromBottom % 2 === 0 ? c + 1 : 10 - c);
              const isHundred = sq === 100;
              const isLadderBase = LADDERS[sq] !== undefined;
              const isSnakeHead = SNAKES[sq] !== undefined;

              return (
                <div
                  key={sq}
                  className={`relative border-[0.5px] border-white/[0.05] p-0.5 sm:p-1 flex flex-col justify-between ${
                    isHundred
                      ? 'bg-gradient-to-br from-amber-500/35 via-red-600/30 to-amber-700/20 border-amber-400/50'
                      : isLadderBase
                      ? 'bg-emerald-950/25'
                      : isSnakeHead
                      ? 'bg-red-950/30'
                      : (r + c) % 2 === 0
                      ? 'bg-[#12121a]'
                      : 'bg-[#0b0b11]'
                  }`}
                >
                  <span
                    className={`text-[8px] sm:text-[10px] font-mono font-bold leading-none ${
                      isHundred
                        ? 'text-amber-300'
                        : isLadderBase
                        ? 'text-emerald-400'
                        : isSnakeHead
                        ? 'text-red-400'
                        : 'text-slate-500'
                    }`}
                  >
                    {sq}
                  </span>
                  {isHundred && (
                    <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 m-auto drop-shadow-[0_0_6px_rgba(250,204,21,0.7)]" />
                  )}
                </div>
              );
            })}
          </div>

          {/* High-Detail SVG Ladders & Anatomically Realistic Serpents */}
          <svg viewBox="0 0 1000 1000" className="absolute inset-0 w-full h-full pointer-events-none">
            <defs>
              <linearGradient id="woodLadderRail" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="50%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#78350f" />
              </linearGradient>
              <filter id="realDropShadow" x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="0" dy="5" stdDeviation="4.5" floodColor="#000000" floodOpacity="0.82" />
              </filter>
            </defs>

            {/* 3D Brass-Wood Architectural Ladders */}
            {Object.entries(LADDERS).map(([fromStr, to]) => {
              const p1 = getSquareCenter(Number(fromStr));
              const p2 = getSquareCenter(to);
              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const len = Math.hypot(dx, dy) || 1;
              const nx = (-dy / len) * 14;
              const ny = (dx / len) * 14;
              const steps = Math.max(4, Math.floor(len / 40));

              return (
                <g key={`lad-${fromStr}`} filter="url(#realDropShadow)" opacity="0.92">
                  {/* Side Rails */}
                  <line x1={p1.x + nx} y1={p1.y + ny} x2={p2.x + nx} y2={p2.y + ny} stroke="url(#woodLadderRail)" strokeWidth="7" strokeLinecap="round" />
                  <line x1={p1.x - nx} y1={p1.y - ny} x2={p2.x - nx} y2={p2.y - ny} stroke="url(#woodLadderRail)" strokeWidth="7" strokeLinecap="round" />
                  {/* Highlight bevels */}
                  <line x1={p1.x + nx} y1={p1.y + ny} x2={p2.x + nx} y2={p2.y + ny} stroke="#fef9c3" strokeWidth="1.5" strokeOpacity="0.55" strokeLinecap="round" />
                  <line x1={p1.x - nx} y1={p1.y - ny} x2={p2.x - nx} y2={p2.y - ny} stroke="#fef9c3" strokeWidth="1.5" strokeOpacity="0.55" strokeLinecap="round" />
                  {/* Rungs */}
                  {Array.from({ length: steps - 1 }).map((_, sIdx) => {
                    const t = (sIdx + 1) / steps;
                    const rx = p1.x + dx * t;
                    const ry = p1.y + dy * t;
                    return (
                      <line
                        key={sIdx}
                        x1={rx + nx}
                        y1={ry + ny}
                        x2={rx - nx}
                        y2={ry - ny}
                        stroke="#fde047"
                        strokeWidth="4.2"
                        strokeLinecap="round"
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* Anatomically Tapered Realistic Serpents with Diamond Scales, Viper Heads & Forked Tongues */}
            {serpentGeoms.map(({ sp, geom }) => (
              <g key={`serpent-${sp.head}`} filter="url(#realDropShadow)">
                {/* Tapered Serpent Body Silhouette */}
                <polygon
                  points={geom.bodyPolygon}
                  fill={sp.bodyMain}
                  stroke={sp.bodyDark}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />

                {/* Dorsal Specular Spine Highlight */}
                <path
                  d={geom.spinePath}
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="4"
                  strokeLinecap="round"
                />

                {/* Naturalistic Viper Diamond Scales along the curved back */}
                {geom.diamonds.map((dm, i) => (
                  <g
                    key={i}
                    transform={`translate(${dm.x.toFixed(1)}, ${dm.y.toFixed(1)}) rotate(${dm.angle.toFixed(1)}) scale(${dm.scale.toFixed(2)})`}
                  >
                    <polygon
                      points="-6,0 0,-5.5 6,0 0,5.5"
                      fill={sp.pattern}
                      fillOpacity="0.82"
                      stroke={sp.bodyDark}
                      strokeWidth="1.2"
                    />
                  </g>
                ))}

                {/* Sculpted Triangular Viper Head + Slit Eyes + Forked Crimson Tongue */}
                <g transform={`translate(${geom.headX.toFixed(1)}, ${geom.headY.toFixed(1)}) rotate(${geom.headAngle.toFixed(1)})`}>
                  {/* Flicking Forked Crimson Tongue */}
                  <path
                    d="M 18 0 L 29 0 M 29 0 L 36 -5 M 29 0 L 36 5"
                    stroke="#ff2a3d"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {/* Sculpted Viper Head Shield */}
                  <path
                    d="M -11 -10 C -4 -14, 8 -11, 20 0 C 8 11, -4 14, -11 10 C -15 4, -15 -4, -11 -10 Z"
                    fill={sp.bodyMain}
                    stroke={sp.bodyDark}
                    strokeWidth="2.6"
                  />
                  {/* Crown Scale Ridge */}
                  <polygon points="-6,0 3,-4.5 11,0 3,4.5" fill={sp.pattern} fillOpacity="0.45" />
                  {/* Glowing Slit Viper Eyes */}
                  <ellipse cx="4" cy="-6.2" rx="3.4" ry="2.2" fill={sp.eye} stroke="#000" strokeWidth="1" />
                  <line x1="4" y1="-8.2" x2="4" y2="-4.2" stroke="#000" strokeWidth="1.4" />
                  <ellipse cx="4" cy="6.2" rx="3.4" ry="2.2" fill={sp.eye} stroke="#000" strokeWidth="1" />
                  <line x1="4" y1="4.2" x2="4" y2="8.2" stroke="#000" strokeWidth="1.4" />
                  {/* Nostrils */}
                  <circle cx="13" cy="-2.5" r="1" fill={sp.bodyDark} />
                  <circle cx="13" cy="2.5" r="1" fill={sp.bodyDark} />
                </g>
              </g>
            ))}
          </svg>

          {/* Smoothly Animated Sculpted Tokens */}
          {activePlayers.map((p, idx) => {
            const override = customTokenCoords[idx];
            const center = override || getSquareCenter(positions[idx]);
            const offsetX = override ? 0 : idx % 2 === 0 ? -1.4 : 1.4;
            const offsetY = override ? 0 : idx < 2 ? -1.4 : 1.4;
            const isActive = currentTurn === idx && winner === null;
            const isHopping = hoppingIdx === idx;

            return (
              <div
                key={p.id}
                style={{
                  left: `${center.x / 10 + offsetX}%`,
                  top: `${center.y / 10 + offsetY}%`,
                  transition: override
                    ? 'left 50ms linear, top 50ms linear'
                    : 'left 260ms cubic-bezier(0.34, 1.56, 0.64, 1), top 260ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
              >
                <div
                  className={`w-5 h-5 sm:w-7 sm:h-7 rounded-full border-2 border-white flex items-center justify-center text-[9px] sm:text-[11px] font-black text-white shadow-[0_6px_14px_rgba(0,0,0,0.85)] ${
                    isHopping ? 'animate-piece-hop' : ''
                  } ${isActive ? 'ring-2 ring-amber-400 scale-110' : ''}`}
                  style={{
                    background: `radial-gradient(circle at 32% 32%, #ffffff66, ${p.color} 55%, #000000aa 100%)`,
                    backgroundColor: p.color,
                  }}
                >
                  {idx + 1}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
