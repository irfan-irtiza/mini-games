import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

interface Marble {
  id: number;
  player: 0 | 1;
  r: number;
  c: number;
}

const generateStarHoles = (): { r: number; c: number }[] => {
  const holes: { r: number; c: number }[] = [];
  for (let r = 0; r < 17; r++) {
    let startC = 0;
    let count = 0;
    if (r === 0) { startC = 6; count = 1; }
    else if (r === 1) { startC = 6; count = 2; }
    else if (r === 2) { startC = 5; count = 3; }
    else if (r === 3) { startC = 5; count = 4; }
    else if (r === 4) { startC = 0; count = 13; }
    else if (r === 5) { startC = 1; count = 12; }
    else if (r === 6) { startC = 1; count = 11; }
    else if (r === 7) { startC = 2; count = 10; }
    else if (r === 8) { startC = 2; count = 9; }
    else if (r === 9) { startC = 2; count = 10; }
    else if (r === 10) { startC = 1; count = 11; }
    else if (r === 11) { startC = 1; count = 12; }
    else if (r === 12) { startC = 0; count = 13; }
    else if (r === 13) { startC = 5; count = 4; }
    else if (r === 14) { startC = 5; count = 3; }
    else if (r === 15) { startC = 6; count = 2; }
    else if (r === 16) { startC = 6; count = 1; }

    for (let c = startC; c < startC + count; c++) {
      holes.push({ r, c });
    }
  }
  return holes;
};

const STAR_HOLES = generateStarHoles();
const VALID_HOLE_SET = new Set(STAR_HOLES.map(h => `${h.r},${h.c}`));

// Odd-r offset grid matching cx = 230 + (c - 6) * 28 - (r % 2 === 1 ? 14 : 0)
// Direction order: 0=UL, 1=UR, 2=L, 3=R, 4=DL, 5=DR
const EVEN_ROW_DIRS: [number, number][] = [
  [-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1],
];
const ODD_ROW_DIRS: [number, number][] = [
  [-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0],
];

function stepInDirection(r: number, c: number, dirIdx: number): [number, number] {
  const [dr, dc] = (r % 2 === 0 ? EVEN_ROW_DIRS : ODD_ROW_DIRS)[dirIdx];
  return [r + dr, c + dc];
}

function holeCoords(r: number, c: number): [number, number] {
  return [230 + (c - 6) * 28 - (r % 2 === 1 ? 14 : 0), 35 + r * 28];
}

export const ChineseCheckers: React.FC<GameProps> = ({ mode, difficulty, players, onGameOver, onTurnChange }) => {
  const [marbles, setMarbles] = useState<Marble[]>(() => {
    const list: Marble[] = [];
    let id = 1;
    STAR_HOLES.filter(h => h.r <= 3).forEach(h => {
      list.push({ id: id++, player: 0, r: h.r, c: h.c });
    });
    STAR_HOLES.filter(h => h.r >= 13).forEach(h => {
      list.push({ id: id++, player: 1, r: h.r, c: h.c });
    });
    return list;
  });

  const [currentTurn, setCurrentTurn] = useState<0 | 1>(0);
  const [selectedMarbleId, setSelectedMarbleId] = useState<number | null>(null);
  const [gameOver, setGameOver] = useState(false);

  const isBotTurn = mode === 'bot' && currentTurn === 1 && !gameOver;

  const occupiedSet = useMemo(() => new Set(marbles.map(m => `${m.r},${m.c}`)), [marbles]);

  const getLegalMoves = useCallback(
    (m: Marble): { r: number; c: number; isHop: boolean }[] => {
      const moves: { r: number; c: number; isHop: boolean }[] = [];

      // 1. Single step in all 6 exact visual hex directions
      for (let d = 0; d < 6; d++) {
        const [nr, nc] = stepInDirection(m.r, m.c, d);
        const key = `${nr},${nc}`;
        if (VALID_HOLE_SET.has(key) && !occupiedSet.has(key)) {
          moves.push({ r: nr, c: nc, isHop: false });
        }
      }

      // 2. Chain jumps along collinear odd-r hex lines
      const visitedHops = new Set<string>([`${m.r},${m.c}`]);
      const queue: [number, number][] = [[m.r, m.c]];

      while (queue.length > 0) {
        const [cr, cc] = queue.shift()!;
        for (let d = 0; d < 6; d++) {
          const [jr, jc] = stepInDirection(cr, cc, d);
          const jKey = `${jr},${jc}`;
          if (!occupiedSet.has(jKey)) continue;

          const [lr, lc] = stepInDirection(jr, jc, d);
          const lKey = `${lr},${lc}`;
          if (VALID_HOLE_SET.has(lKey) && !occupiedSet.has(lKey) && !visitedHops.has(lKey)) {
            visitedHops.add(lKey);
            queue.push([lr, lc]);
            moves.push({ r: lr, c: lc, isHop: true });
          }
        }
      }

      return moves;
    },
    [occupiedSet]
  );

  const executeMove = useCallback(
    (marbleId: number, targetR: number, targetC: number) => {
      if (gameOver) return;
      sounds.playMove();

      const next = marbles.map(m => (m.id === marbleId ? { ...m, r: targetR, c: targetC } : m));
      setMarbles(next);
      setSelectedMarbleId(null);

      const p0Won = next.filter(m => m.player === 0).every(m => m.r >= 13);
      const p1Won = next.filter(m => m.player === 1).every(m => m.r <= 3);

      if (p0Won || p1Won) {
        const winIdx = p0Won ? 0 : 1;
        setGameOver(true);
        sounds.playVictory();
        onGameOver({
          winnerId: players[winIdx]?.id,
          winnerName: players[winIdx]?.name,
          reason: `${players[winIdx]?.name} filled the opposing star camp!`,
        });
        return;
      }

      const nextTurn = currentTurn === 0 ? 1 : 0;
      setCurrentTurn(nextTurn);
      onTurnChange?.(`${players[nextTurn]?.name}'s Turn`);
    },
    [currentTurn, gameOver, marbles, onGameOver, onTurnChange, players]
  );

  // Bot Turn Logic — optimizes visual distance to top goal apex (r=0, c=6)
  useEffect(() => {
    if (!isBotTurn || gameOver) return;
    const [goalX, goalY] = holeCoords(0, 6);
    const botMarbles = marbles.filter(m => m.player === 1);

    const timer = window.setTimeout(() => {
      const candidates: Array<{ marbleId: number; r: number; c: number; gain: number }> = [];
      for (const bm of botMarbles) {
        const [bx, by] = holeCoords(bm.r, bm.c);
        const curDist = Math.hypot(bx - goalX, by - goalY);
        for (const lm of getLegalMoves(bm)) {
          const [lx, ly] = holeCoords(lm.r, lm.c);
          const nextDist = Math.hypot(lx - goalX, ly - goalY);
          const centerBonus = Math.abs(bx - 230) - Math.abs(lx - 230);
          candidates.push({
            marbleId: bm.id,
            r: lm.r,
            c: lm.c,
            gain: curDist - nextDist + centerBonus * 0.25 + (bm.r > 3 && lm.r <= 3 ? 25 : 0),
          });
        }
      }

      if (candidates.length === 0) {
        setCurrentTurn(0);
        return;
      }

      candidates.sort((a, b) => b.gain - a.gain);
      const pool = difficulty === 'easy' ? candidates.slice(0, Math.min(5, candidates.length)) : [candidates[0]];
      const pick = pool[Math.floor(Math.random() * pool.length)];
      executeMove(pick.marbleId, pick.r, pick.c);
    }, getBotThinkDelay(difficulty, 'tactical'));

    return () => window.clearTimeout(timer);
  }, [difficulty, executeMove, gameOver, getLegalMoves, isBotTurn, marbles]);

  const selectedMarble = marbles.find(m => m.id === selectedMarbleId);
  const legalDestinations = useMemo(
    () => (selectedMarble ? getLegalMoves(selectedMarble) : []),
    [getLegalMoves, selectedMarble]
  );

  return (
    <div className="flex flex-col items-center justify-center gap-3 max-w-xl mx-auto w-full select-none">
      {/* Header */}
      <div className="glass-surface rounded-2xl px-3 py-2 flex items-center justify-between w-full gap-2">
        <div
          className={`flex items-center gap-2 px-2.5 py-1 rounded-xl border ${
            currentTurn === 0 ? 'bg-indigo-600/20 border-indigo-400' : 'border-white/10 opacity-70'
          }`}
        >
          <div className="w-3 h-3 rounded-full bg-indigo-500" />
          <span className="text-xs font-bold text-white truncate max-w-[90px]">{players[0]?.name}</span>
        </div>

        <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Star Halma</span>

        <div
          className={`flex items-center gap-2 px-2.5 py-1 rounded-xl border ${
            currentTurn === 1 ? 'bg-amber-500/20 border-amber-400' : 'border-white/10 opacity-70'
          }`}
        >
          <div className="w-3 h-3 rounded-full bg-amber-400" />
          <span className="text-xs font-bold text-white truncate max-w-[90px]">{players[1]?.name}</span>
        </div>
      </div>

      {/* SVG Star Board */}
      <div className="arena-frame p-2.5 sm:p-4 rounded-3xl w-full flex items-center justify-center">
        <svg viewBox="0 0 460 520" className="w-full max-w-[420px] h-auto">
          {STAR_HOLES.map(({ r, c }) => {
            const [cx, cy] = holeCoords(r, c);
            const marble = marbles.find(m => m.r === r && m.c === c);
            const isLegalDest = legalDestinations.some(d => d.r === r && d.c === c);
            const isSelected = Boolean(marble && marble.id === selectedMarbleId);

            return (
              <g
                key={`${r}-${c}`}
                onClick={() => {
                  if (isBotTurn || gameOver) return;
                  if (isLegalDest && selectedMarbleId !== null) {
                    executeMove(selectedMarbleId, r, c);
                    return;
                  }
                  if (marble && marble.player === currentTurn) {
                    setSelectedMarbleId(marble.id);
                    sounds.playClick();
                  } else {
                    setSelectedMarbleId(null);
                  }
                }}
                className="cursor-pointer"
              >
                {/* Generous invisible touch hit area */}
                <circle cx={cx} cy={cy} r={13} fill="transparent" />

                <circle
                  cx={cx}
                  cy={cy}
                  r={8.5}
                  fill={r <= 3 ? '#312e81' : r >= 13 ? '#78350f' : '#181a24'}
                  stroke={isLegalDest ? '#34d399' : '#334155'}
                  strokeWidth={isLegalDest ? 2 : 1.2}
                />

                {isLegalDest && (
                  <circle cx={cx} cy={cy} r={5.5} fill="#10b981" opacity="0.9" />
                )}

                {marble && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 11.5 : 9.5}
                    fill={marble.player === 0 ? '#6366f1' : '#f59e0b'}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? 2.5 : 1.5}
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
