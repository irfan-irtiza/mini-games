import React, { useState, useEffect, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

export const DotsAndBoxes: React.FC<GameProps> = ({ mode, difficulty, players, onGameOver, onTurnChange }) => {
  const [gridSize, setGridSize] = useState<number>(3); // 3x3 boxes (4x4 dots)
  const [hLines, setHLines] = useState<Record<string, number>>({}); // "r-c" -> playerIndex
  const [vLines, setVLines] = useState<Record<string, number>>({}); // "r-c" -> playerIndex
  const [boxes, setBoxes] = useState<Record<string, number>>({}); // "r-c" -> playerIndex
  const [turn, setTurn] = useState<number>(0);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [gameOver, setGameOver] = useState(false);

  const isBotTurn = mode === 'bot' && turn === 1 && !gameOver;
  const numDots = gridSize + 1;
  const totalBoxes = gridSize * gridSize;

  // Reset when gridSize changes
  useEffect(() => {
    setHLines({});
    setVLines({});
    setBoxes({});
    setTurn(0);
    setScores([0, 0]);
    setGameOver(false);
  }, [gridSize]);

  // Check box sides count
  const getBoxSidesCount = useCallback((r: number, c: number, currentH: Record<string, number>, currentV: Record<string, number>): number => {
    let count = 0;
    if (currentH[`${r}-${c}`] !== undefined) count++;
    if (currentH[`${r + 1}-${c}`] !== undefined) count++;
    if (currentV[`${r}-${c}`] !== undefined) count++;
    if (currentV[`${r}-${c + 1}`] !== undefined) count++;
    return count;
  }, []);

  // Claim a line
  const handleLineClick = useCallback((type: 'h' | 'v', r: number, c: number) => {
    if (gameOver) return;
    const key = `${r}-${c}`;
    if (type === 'h' && hLines[key] !== undefined) return;
    if (type === 'v' && vLines[key] !== undefined) return;

    sounds.playMove();

    const newHLines = { ...hLines };
    const newVLines = { ...vLines };

    if (type === 'h') {
      newHLines[key] = turn;
      setHLines(newHLines);
    } else {
      newVLines[key] = turn;
      setVLines(newVLines);
    }

    // Check newly completed boxes
    const newBoxes = { ...boxes };
    let completedCount = 0;

    for (let br = 0; br < gridSize; br++) {
      for (let bc = 0; bc < gridSize; bc++) {
        const bKey = `${br}-${bc}`;
        if (newBoxes[bKey] === undefined) {
          if (getBoxSidesCount(br, bc, newHLines, newVLines) === 4) {
            newBoxes[bKey] = turn;
            completedCount++;
          }
        }
      }
    }

    if (completedCount > 0) {
      sounds.playScore();
      setBoxes(newBoxes);
      const newScores: [number, number] = [
        scores[0] + (turn === 0 ? completedCount : 0),
        scores[1] + (turn === 1 ? completedCount : 0),
      ];
      setScores(newScores);

      const totalClaimed = Object.keys(newBoxes).length;
      if (totalClaimed === totalBoxes) {
        setGameOver(true);
        if (newScores[0] > newScores[1]) {
          sounds.playVictory();
          onGameOver({
            winnerId: players[0]?.id,
            score: newScores[0],
            reason: `${players[0]?.name} captured ${newScores[0]} territory boxes to ${newScores[1]}!`,
            stats: [{ label: players[0]?.name || 'P1', value: `${newScores[0]} boxes` }, { label: players[1]?.name || 'P2', value: `${newScores[1]} boxes` }],
          });
        } else if (newScores[1] > newScores[0]) {
          sounds.playVictory();
          onGameOver({
            winnerId: players[1]?.id,
            score: newScores[1],
            reason: `${players[1]?.name} captured ${newScores[1]} territory boxes to ${newScores[0]}!`,
            stats: [{ label: players[1]?.name || 'P2', value: `${newScores[1]} boxes` }, { label: players[0]?.name || 'P1', value: `${newScores[0]} boxes` }],
          });
        } else {
          sounds.playScore();
          onGameOver({
            isDraw: true,
            score: newScores[0],
            reason: `Grid split evenly at ${newScores[0]} boxes each!`,
          });
        }
      }
      // Extra turn on completing a box!
    } else {
      // Switch turn
      const nextTurn = turn === 0 ? 1 : 0;
      setTurn(nextTurn);
      onTurnChange?.(`${players[nextTurn]?.name}'s Turn`);
    }
  }, [boxes, gameOver, getBoxSidesCount, gridSize, hLines, onGameOver, onTurnChange, players, scores, totalBoxes, turn, vLines]);

  // AI Decision Logic
  useEffect(() => {
    if (isBotTurn) {
      // Gather all available moves
      const availableMoves: { type: 'h' | 'v'; r: number; c: number }[] = [];
      for (let r = 0; r <= gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
          if (hLines[`${r}-${c}`] === undefined) {
            availableMoves.push({ type: 'h', r, c });
          }
        }
      }
      for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c <= gridSize; c++) {
          if (vLines[`${r}-${c}`] === undefined) {
            availableMoves.push({ type: 'v', r, c });
          }
        }
      }

      if (availableMoves.length === 0) return;

      const timer = setTimeout(() => {
        let chosen = availableMoves[0];

        if (difficulty === 'easy') {
          chosen = availableMoves[Math.floor(Math.random() * availableMoves.length)];
        } else {
          // Check if any move completes a box (3-sided -> 4-sided)
          const boxCompletingMoves = availableMoves.filter(m => {
            const testH = { ...hLines, ...(m.type === 'h' ? { [`${m.r}-${m.c}`]: 1 } : {}) };
            const testV = { ...vLines, ...(m.type === 'v' ? { [`${m.r}-${m.c}`]: 1 } : {}) };

            for (let br = 0; br < gridSize; br++) {
              for (let bc = 0; bc < gridSize; bc++) {
                if (boxes[`${br}-${bc}`] === undefined && getBoxSidesCount(br, bc, testH, testV) === 4) {
                  return true;
                }
              }
            }
            return false;
          });

          if (boxCompletingMoves.length > 0) {
            chosen = boxCompletingMoves[0];
          } else {
            // Find "safe" moves that do NOT give opponent a 3-sided box
            const safeMoves = availableMoves.filter(m => {
              const testH = { ...hLines, ...(m.type === 'h' ? { [`${m.r}-${m.c}`]: 1 } : {}) };
              const testV = { ...vLines, ...(m.type === 'v' ? { [`${m.r}-${m.c}`]: 1 } : {}) };

              for (let br = 0; br < gridSize; br++) {
                for (let bc = 0; bc < gridSize; bc++) {
                  if (boxes[`${br}-${bc}`] === undefined && getBoxSidesCount(br, bc, testH, testV) === 3) {
                    return false; // Created a 3-sided box that opp can claim!
                  }
                }
              }
              return true;
            });

            if (safeMoves.length > 0) {
              chosen = safeMoves[Math.floor(Math.random() * safeMoves.length)];
            } else {
              // Forced to give away: pick random
              chosen = availableMoves[Math.floor(Math.random() * availableMoves.length)];
            }
          }
        }

        handleLineClick(chosen.type, chosen.r, chosen.c);
      }, getBotThinkDelay(difficulty, 'standard'));

      return () => clearTimeout(timer);
    }
  }, [boxes, difficulty, getBoxSidesCount, gridSize, hLines, handleLineClick, isBotTurn, vLines]);

  const p1 = players[0] || { name: 'Player 1', color: '#6366f1' };
  const p2 = players[1] || { name: 'Player 2', color: '#f59e0b' };

  return (
    <div className="flex flex-col items-center justify-center p-3 max-w-lg mx-auto w-full select-none">
      {/* Grid Size selector and Scoreboard */}
      <div className="flex items-center justify-between w-full mb-3 px-2">
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
            turn === 0 && !gameOver ? 'bg-indigo-500/20 border-indigo-500 shadow-md' : 'border-slate-800 opacity-70'
          }`}
        >
          <div className="w-3.5 h-3.5 rounded-full bg-indigo-500" />
          <span className="text-xs font-semibold text-slate-200">{p1.name}</span>
          <span className="text-xs font-bold text-indigo-400">({scores[0]})</span>
        </div>

        {/* Grid size toggle buttons */}
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
          {[3, 4, 5].map(s => (
            <button
              key={s}
              onClick={() => setGridSize(s)}
              className={`px-2 py-0.5 text-xs font-medium rounded-lg transition-colors ${
                gridSize === s ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {s}x{s}
            </button>
          ))}
        </div>

        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all ${
            turn === 1 && !gameOver ? 'bg-amber-500/20 border-amber-500 shadow-md' : 'border-slate-800 opacity-70'
          }`}
        >
          <div className="w-3.5 h-3.5 rounded-full bg-amber-400" />
          <span className="text-xs font-semibold text-slate-200">{p2.name}</span>
          <span className="text-xs font-bold text-amber-400">({scores[1]})</span>
        </div>
      </div>

      {/* Dots & Boxes Playfield */}
      <div className="p-4 sm:p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl flex flex-col items-center justify-center">
        {Array.from({ length: numDots }).map((_, r) => (
          <React.Fragment key={`row-${r}`}>
            {/* Dot & Horizontal Line row */}
            <div className="flex items-center">
              {Array.from({ length: numDots }).map((_, c) => {
                const isLastCol = c === gridSize;
                const hKey = `${r}-${c}`;
                const hOwner = hLines[hKey];
                return (
                  <React.Fragment key={`dot-h-${r}-${c}`}>
                    {/* The Dot */}
                    <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-slate-300 shadow-md ring-2 ring-slate-800 z-10" />
                    {/* Horizontal Line between dots */}
                    {!isLastCol && (
                      <button
                        onClick={() => handleLineClick('h', r, c)}
                        disabled={hOwner !== undefined || isBotTurn || gameOver}
                        className={`h-2.5 sm:h-3 w-12 sm:w-16 rounded transition-all cursor-pointer ${
                          hOwner !== undefined
                            ? hOwner === 0
                              ? 'bg-indigo-500 shadow-sm shadow-indigo-500/50'
                              : 'bg-amber-400 shadow-sm shadow-amber-400/50'
                            : 'bg-slate-800 hover:bg-slate-700/80'
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Vertical Lines & Box Cells row */}
            {r < gridSize && (
              <div className="flex items-center">
                {Array.from({ length: numDots }).map((_, c) => {
                  const isLastCol = c === gridSize;
                  const vKey = `${r}-${c}`;
                  const vOwner = vLines[vKey];
                  const bKey = `${r}-${c}`;
                  const boxOwner = boxes[bKey];

                  return (
                    <React.Fragment key={`v-box-${r}-${c}`}>
                      {/* Vertical Line */}
                      <button
                        onClick={() => handleLineClick('v', r, c)}
                        disabled={vOwner !== undefined || isBotTurn || gameOver}
                        className={`w-2.5 sm:w-3 h-12 sm:h-16 rounded transition-all cursor-pointer ${
                          vOwner !== undefined
                            ? vOwner === 0
                              ? 'bg-indigo-500 shadow-sm shadow-indigo-500/50'
                              : 'bg-amber-400 shadow-sm shadow-amber-400/50'
                            : 'bg-slate-800 hover:bg-slate-700/80'
                        }`}
                      />
                      {/* Box Cell Area */}
                      {!isLastCol && (
                        <div
                          className={`w-12 sm:w-16 h-12 sm:h-16 flex items-center justify-center rounded-lg transition-all ${
                            boxOwner !== undefined
                              ? boxOwner === 0
                                ? 'bg-indigo-500/20 text-indigo-400 font-black text-lg border border-indigo-500/40 animate-pulse'
                                : 'bg-amber-400/20 text-amber-300 font-black text-lg border border-amber-400/40 animate-pulse'
                              : 'bg-slate-950/40'
                          }`}
                        >
                          {boxOwner !== undefined && (boxOwner === 0 ? p1.name[0] : p2.name[0])}
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
