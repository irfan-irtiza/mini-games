import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

interface PointStack {
  count: number;
  player: 0 | 1; // 0 = White (P1: 23 -> 0), 1 = Black (P2/Bot: 0 -> 23)
}

const initPoints = (): (PointStack | null)[] => {
  const pts: (PointStack | null)[] = Array(24).fill(null);
  // White (0) moves 23 -> 0
  pts[23] = { count: 2, player: 0 };
  pts[12] = { count: 5, player: 0 };
  pts[7] = { count: 3, player: 0 };
  pts[5] = { count: 5, player: 0 };

  // Black (1) moves 0 -> 23
  pts[0] = { count: 2, player: 1 };
  pts[11] = { count: 5, player: 1 };
  pts[16] = { count: 3, player: 1 };
  pts[18] = { count: 5, player: 1 };
  return pts;
};

function getDestination(from: number | 'bar', die: number, player: 0 | 1): number {
  if (from === 'bar') return player === 0 ? 24 - die : die - 1;
  return player === 0 ? from - die : from + die;
}

function canBearOffCheck(
  pts: (PointStack | null)[],
  bars: [number, number],
  player: 0 | 1
): boolean {
  if (bars[player] > 0) return false;
  for (let i = 0; i < 24; i++) {
    const pt = pts[i];
    if (pt && pt.player === player) {
      if (player === 0 && i > 5) return false;
      if (player === 1 && i < 18) return false;
    }
  }
  return true;
}

function isMoveLegalCheck(
  pts: (PointStack | null)[],
  bars: [number, number],
  from: number | 'bar',
  die: number,
  player: 0 | 1
): boolean {
  if (bars[player] > 0 && from !== 'bar') return false;

  if (from === 'bar') {
    const dest = getDestination('bar', die, player);
    const destPt = pts[dest];
    return !destPt || destPt.player === player || destPt.count === 1;
  }

  const fromPt = pts[from];
  if (!fromPt || fromPt.player !== player) return false;

  const dest = getDestination(from, die, player);

  if (dest < 0 || dest > 23) {
    if (!canBearOffCheck(pts, bars, player)) return false;
    // Exact bear-off is always legal; overshoot only legal if no checker on a farther home point
    if (player === 0) {
      if (from - die === -1) return true;
      for (let higher = from + 1; higher <= 5; higher++) {
        if (pts[higher]?.player === 0) return false;
      }
      return true;
    } else {
      if (from + die === 24) return true;
      for (let higher = 18; higher < from; higher++) {
        if (pts[higher]?.player === 1) return false;
      }
      return true;
    }
  }

  const destPt = pts[dest];
  return !destPt || destPt.player === player || destPt.count === 1;
}

function collectAllLegalMoves(
  pts: (PointStack | null)[],
  bars: [number, number],
  diceList: number[],
  player: 0 | 1
): Array<{ from: number | 'bar'; die: number; dest: number }> {
  const uniqueDice = Array.from(new Set(diceList));
  const list: Array<{ from: number | 'bar'; die: number; dest: number }> = [];
  const sources: Array<number | 'bar'> = bars[player] > 0 ? ['bar'] : Array.from({ length: 24 }, (_, i) => i);

  for (const die of uniqueDice) {
    for (const from of sources) {
      if (isMoveLegalCheck(pts, bars, from, die, player)) {
        list.push({ from, die, dest: getDestination(from, die, player) });
      }
    }
  }
  return list;
}

export const Backgammon: React.FC<GameProps> = ({ mode, players, onGameOver, onTurnChange }) => {
  const [points, setPoints] = useState<(PointStack | null)[]>(initPoints);
  const [bar, setBar] = useState<[number, number]>([0, 0]);
  const [borneOff, setBorneOff] = useState<[number, number]>([0, 0]);
  const [currentTurn, setCurrentTurn] = useState<0 | 1>(0);
  const [remainingMoves, setRemainingMoves] = useState<number[]>([]);
  const [selectedPoint, setSelectedPoint] = useState<number | 'bar' | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [notice, setNotice] = useState('Roll the dice to start your turn');
  const [gameOver, setGameOver] = useState(false);

  const isBotTurn = mode === 'bot' && currentTurn === 1 && !gameOver;

  const endTurn = useCallback(
    (fromPlayer: 0 | 1, msg?: string) => {
      const nextTurn = fromPlayer === 0 ? 1 : 0;
      setSelectedPoint(null);
      setRemainingMoves([]);
      setCurrentTurn(nextTurn);
      const nextName = players[nextTurn]?.name || (nextTurn === 0 ? 'Player 1' : 'Player 2');
      setNotice(msg || `${nextName}'s turn — tap Roll`);
      onTurnChange?.(`${nextName}'s Turn`);
    },
    [onTurnChange, players]
  );

  const rollDice = useCallback(() => {
    if (isRolling || remainingMoves.length > 0 || gameOver) return;
    setIsRolling(true);
    sounds.playDiceRoll();

    window.setTimeout(() => {
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const moves = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
      setRemainingMoves(moves);
      setIsRolling(false);
      setSelectedPoint(bar[currentTurn] > 0 ? 'bar' : null);
      setNotice(
        bar[currentTurn] > 0
          ? `Rolled ${d1} & ${d2} — re-enter from Bar first`
          : `Rolled ${d1} & ${d2} — select a checker, then tap a green destination`
      );
    }, 400);
  }, [bar, currentTurn, gameOver, isRolling, remainingMoves.length]);

  const executeMove = useCallback(
    (from: number | 'bar', die: number) => {
      if (gameOver) return;
      if (!isMoveLegalCheck(points, bar, from, die, currentTurn)) {
        sounds.playInvalid();
        return;
      }

      const newPoints = points.map(p => (p ? { ...p } : null));
      const newBar = [...bar] as [number, number];
      const newBorne = [...borneOff] as [number, number];
      const player = currentTurn;

      if (from === 'bar') {
        newBar[player] -= 1;
      } else {
        const srcPt = newPoints[from]!;
        srcPt.count -= 1;
        if (srcPt.count === 0) newPoints[from] = null;
      }

      const dest = getDestination(from, die, player);
      if (dest < 0 || dest > 23) {
        newBorne[player] += 1;
        sounds.playScore();
      } else {
        const destPt = newPoints[dest];
        if (destPt && destPt.player !== player && destPt.count === 1) {
          sounds.playCapture();
          const opp = player === 0 ? 1 : 0;
          newBar[opp] += 1;
          newPoints[dest] = { count: 1, player };
        } else if (destPt) {
          sounds.playMove();
          destPt.count += 1;
        } else {
          sounds.playMove();
          newPoints[dest] = { count: 1, player };
        }
      }

      const dieIdx = remainingMoves.indexOf(die);
      const newRemaining = [...remainingMoves];
      if (dieIdx !== -1) newRemaining.splice(dieIdx, 1);

      setPoints(newPoints);
      setBar(newBar);
      setBorneOff(newBorne);
      setSelectedPoint(newBar[player] > 0 && newRemaining.length > 0 ? 'bar' : null);

      if (newBorne[player] >= 15) {
        setGameOver(true);
        setRemainingMoves([]);
        sounds.playVictory();
        onGameOver({
          winnerId: players[player]?.id,
          winnerName: players[player]?.name,
          reason: `${players[player]?.name} bore off all 15 checkers!`,
        });
        return;
      }

      if (newRemaining.length === 0) {
        endTurn(player);
      } else {
        setRemainingMoves(newRemaining);
      }
    },
    [bar, borneOff, currentTurn, endTurn, gameOver, onGameOver, players, points, remainingMoves]
  );

  // Auto-pass whenever the active player has rolled dice but zero legal moves exist (prevents 100% of soft-locks!)
  useEffect(() => {
    if (gameOver || isRolling || remainingMoves.length === 0) return;
    const legal = collectAllLegalMoves(points, bar, remainingMoves, currentTurn);
    if (legal.length === 0) {
      const pName = players[currentTurn]?.name || (currentTurn === 0 ? 'Player 1' : 'Player 2');
      setNotice(`${pName} has no legal moves — passing turn`);
      const timer = window.setTimeout(() => {
        endTurn(currentTurn);
      }, 950);
      return () => window.clearTimeout(timer);
    }
  }, [bar, currentTurn, endTurn, gameOver, isRolling, players, points, remainingMoves]);

  // Bot Turn Logic (scores hits, safe anchors & progress; never loops endlessly)
  useEffect(() => {
    if (!isBotTurn || gameOver) return;

    if (remainingMoves.length === 0 && !isRolling) {
      const timer = window.setTimeout(() => rollDice(), getBotThinkDelay('medium', 'quick'));
      return () => window.clearTimeout(timer);
    }

    if (remainingMoves.length > 0) {
      const legal = collectAllLegalMoves(points, bar, remainingMoves, 1);
      if (legal.length === 0) return; // Handled by auto-pass effect cleanly

      const timer = window.setTimeout(() => {
        let best = legal[0];
        let bestScore = -Infinity;
        for (const m of legal) {
          let sc = 0;
          if (m.dest > 23) sc += 80; // Bear off priority
          else {
            const target = points[m.dest];
            if (target && target.player === 0 && target.count === 1) sc += 55; // Hit opponent blot
            if (target && target.player === 1 && target.count === 1) sc += 30; // Make safe point
            sc += m.dest * 1.2; // Advance toward home
          }
          if (m.from === 'bar') sc += 90;
          if (sc > bestScore) {
            bestScore = sc;
            best = m;
          }
        }
        executeMove(best.from, best.die);
      }, getBotThinkDelay('medium', 'standard'));

      return () => window.clearTimeout(timer);
    }
  }, [bar, executeMove, gameOver, isBotTurn, isRolling, points, remainingMoves, rollDice]);

  // Compute legal destinations for the currently selected point across all remaining dice
  const legalDestinations = useMemo(() => {
    const map = new Map<number, number>(); // destIndex (-1 for bearOff) -> die
    if (selectedPoint === null || remainingMoves.length === 0 || isBotTurn || gameOver) return map;
    for (const die of Array.from(new Set(remainingMoves))) {
      if (isMoveLegalCheck(points, bar, selectedPoint, die, currentTurn)) {
        const dest = getDestination(selectedPoint, die, currentTurn);
        const key = dest < 0 || dest > 23 ? -1 : dest;
        if (!map.has(key)) map.set(key, die);
      }
    }
    return map;
  }, [bar, currentTurn, gameOver, isBotTurn, points, remainingMoves, selectedPoint]);

  const handlePointClick = (ptIdx: number) => {
    if (isBotTurn || gameOver || remainingMoves.length === 0) return;

    // 1. If clicking a highlighted legal destination for the selected checker, move there!
    if (selectedPoint !== null && legalDestinations.has(ptIdx)) {
      executeMove(selectedPoint, legalDestinations.get(ptIdx)!);
      return;
    }

    // 2. Must re-enter from bar first if player has checkers on bar
    if (bar[currentTurn] > 0) {
      setSelectedPoint('bar');
      sounds.playInvalid();
      setNotice('Re-enter your checker from the Bar first');
      return;
    }

    // 3. Select/deselect own checker stack
    const pt = points[ptIdx];
    if (pt?.player === currentTurn) {
      if (selectedPoint === ptIdx) {
        setSelectedPoint(null);
      } else {
        setSelectedPoint(ptIdx);
      }
      sounds.playClick();
    } else {
      setSelectedPoint(null);
    }
  };

  const renderPointColumn = (ptIdx: number, isTop: boolean) => {
    const pt = points[ptIdx];
    const isSelected = selectedPoint === ptIdx;
    const isDest = legalDestinations.has(ptIdx);
    const hasMovable =
      !isBotTurn &&
      remainingMoves.length > 0 &&
      pt?.player === currentTurn &&
      bar[currentTurn] === 0 &&
      remainingMoves.some(d => isMoveLegalCheck(points, bar, ptIdx, d, currentTurn));

    return (
      <button
        key={ptIdx}
        type="button"
        onClick={() => handlePointClick(ptIdx)}
        className={`h-24 sm:h-28 ${
          isTop ? 'rounded-b-xl justify-start' : 'rounded-t-xl justify-end'
        } flex flex-col items-center p-0.5 sm:p-1 cursor-pointer transition-all relative ${
          ptIdx % 2 === 0 ? 'bg-amber-900/75' : 'bg-amber-950/85'
        } ${
          isSelected
            ? 'ring-2 ring-[#ff2a3d] bg-[#ff2a3d]/15'
            : isDest
            ? 'ring-2 ring-emerald-400 bg-emerald-500/20'
            : hasMovable
            ? 'ring-1 ring-white/25'
            : ''
        }`}
      >
        {isTop && <span className="text-[7px] text-amber-400/60 font-mono">{ptIdx + 1}</span>}
        {pt && (
          <div
            className={`flex ${
              isTop ? 'flex-col' : 'flex-col-reverse'
            } items-center -space-y-2.5 my-0.5`}
          >
            {Array.from({ length: Math.min(5, pt.count) }).map((_, ci) => (
              <div
                key={ci}
                className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full shadow-md border ${
                  pt.player === 0
                    ? 'bg-gradient-to-br from-white to-slate-300 border-slate-400'
                    : 'bg-gradient-to-br from-zinc-700 to-zinc-950 border-zinc-500'
                }`}
              />
            ))}
            {pt.count > 5 && (
              <span className="text-[9px] font-black text-amber-300 z-10 bg-black/70 px-1 rounded">
                {pt.count}
              </span>
            )}
          </div>
        )}
        {isDest && (
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] my-auto" />
        )}
        {!isTop && <span className="text-[7px] text-amber-400/60 font-mono">{ptIdx + 1}</span>}
      </button>
    );
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-xl mx-auto select-none">
      {/* Compact Responsive Header */}
      <div className="glass-surface rounded-2xl p-2.5 w-full flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs ${
              currentTurn === 0 ? 'border-[#ff2a3d] bg-[#ff2a3d]/15' : 'border-white/10 opacity-70'
            }`}
          >
            <div className="w-3 h-3 rounded-full bg-white shrink-0" />
            <span className="font-bold text-white truncate max-w-[64px]">{players[0]?.name}</span>
            <span className="font-mono text-[11px] text-emerald-400">{15 - borneOff[0]}</span>
          </div>
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs ${
              currentTurn === 1 ? 'border-amber-400 bg-amber-500/15' : 'border-white/10 opacity-70'
            }`}
          >
            <div className="w-3 h-3 rounded-full bg-zinc-900 border border-zinc-500 shrink-0" />
            <span className="font-bold text-white truncate max-w-[64px]">{players[1]?.name}</span>
            <span className="font-mono text-[11px] text-amber-400">{15 - borneOff[1]}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {remainingMoves.map((d, i) => (
            <div
              key={`${d}-${i}`}
              className="w-7 h-7 rounded-lg bg-zinc-900 border border-[#ff2a3d]/60 flex items-center justify-center text-xs font-black text-white font-mono"
            >
              {d}
            </div>
          ))}
          <button
            type="button"
            onClick={rollDice}
            disabled={remainingMoves.length > 0 || isRolling || isBotTurn || gameOver}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs uppercase ${
              remainingMoves.length === 0 && !isRolling && !isBotTurn && !gameOver
                ? 'glass-btn-crimson text-white cursor-pointer'
                : 'glass-btn text-zinc-500 opacity-50 cursor-not-allowed'
            }`}
          >
            {isRolling ? '...' : 'Roll'}
          </button>
        </div>
      </div>

      {/* Board */}
      <div className="arena-frame rounded-3xl p-2.5 sm:p-4 w-full flex flex-col gap-2">
        <div className="text-[11px] font-semibold text-zinc-300 text-center min-h-[16px]">{notice}</div>

        {/* Top Half (Points 12 to 23) */}
        <div className="grid grid-cols-12 gap-0.5 sm:gap-1">
          {Array.from({ length: 12 }).map((_, i) => renderPointColumn(12 + i, true))}
        </div>

        {/* Center Bar & Bear-Off Action */}
        <div className="w-full min-h-[34px] rounded-xl bg-black/50 border border-white/10 flex flex-wrap items-center justify-center gap-2 px-2 py-1">
          {bar[0] > 0 && (
            <button
              type="button"
              onClick={() => {
                if (!isBotTurn && currentTurn === 0 && remainingMoves.length > 0) {
                  setSelectedPoint('bar');
                  sounds.playClick();
                }
              }}
              className={`px-2.5 py-0.5 rounded-lg bg-white text-zinc-950 font-black text-[11px] cursor-pointer ${
                selectedPoint === 'bar' && currentTurn === 0 ? 'ring-2 ring-[#ff2a3d]' : ''
              }`}
            >
              White Bar: {bar[0]}
            </button>
          )}
          {bar[1] > 0 && (
            <button
              type="button"
              onClick={() => {
                if (!isBotTurn && currentTurn === 1 && remainingMoves.length > 0) {
                  setSelectedPoint('bar');
                  sounds.playClick();
                }
              }}
              className={`px-2.5 py-0.5 rounded-lg bg-zinc-900 text-white font-black text-[11px] border border-zinc-600 cursor-pointer ${
                selectedPoint === 'bar' && currentTurn === 1 ? 'ring-2 ring-amber-400' : ''
              }`}
            >
              Black Bar: {bar[1]}
            </button>
          )}
          {legalDestinations.has(-1) && selectedPoint !== null && (
            <button
              type="button"
              onClick={() => executeMove(selectedPoint, legalDestinations.get(-1)!)}
              className="px-3 py-1 rounded-lg bg-emerald-500 text-black font-black text-[11px] uppercase cursor-pointer"
            >
              Bear Off Checker (Die {legalDestinations.get(-1)})
            </button>
          )}
          {bar[0] === 0 && bar[1] === 0 && !legalDestinations.has(-1) && (
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
              Borne Off · W:{borneOff[0]} / B:{borneOff[1]}
            </span>
          )}
        </div>

        {/* Bottom Half (Points 11 down to 0) */}
        <div className="grid grid-cols-12 gap-0.5 sm:gap-1">
          {Array.from({ length: 12 }).map((_, i) => renderPointColumn(11 - i, false))}
        </div>
      </div>
    </div>
  );
};
