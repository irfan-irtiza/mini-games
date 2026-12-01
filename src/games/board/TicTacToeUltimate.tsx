import React, { useState, useEffect, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

type Cell = 0 | 1 | null;
type MiniBoard = Cell[];
type MacroBoard = (0 | 1 | 'draw' | null)[];

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const checkBoardWinner = (cells: Cell[]): 0 | 1 | 'draw' | null => {
  for (const [a, b, c] of WIN_LINES) {
    if (cells[a] !== null && cells[a] === cells[b] && cells[a] === cells[c]) {
      return cells[a];
    }
  }
  if (cells.every(c => c !== null)) return 'draw';
  return null;
};

const checkMacroWinner = (macro: MacroBoard): 0 | 1 | 'draw' | null => {
  for (const [a, b, c] of WIN_LINES) {
    if (
      macro[a] !== null &&
      macro[a] !== 'draw' &&
      macro[a] === macro[b] &&
      macro[a] === macro[c]
    ) {
      return macro[a] as 0 | 1;
    }
  }
  if (macro.every(m => m !== null)) return 'draw';
  return null;
};

export const TicTacToeUltimate: React.FC<GameProps> = ({ mode, difficulty, players, onGameOver, onTurnChange }) => {
  const [boards, setBoards] = useState<MiniBoard[]>(() =>
    Array.from({ length: 9 }, () => Array(9).fill(null))
  );
  const [macroStatus, setMacroStatus] = useState<MacroBoard>(() => Array(9).fill(null));
  const [activeBoardIdx, setActiveBoardIdx] = useState<number | null>(null);
  const [turn, setTurn] = useState<0 | 1>(0);
  const [winner, setWinner] = useState<0 | 1 | 'draw' | null>(null);

  const isBotTurn = mode === 'bot' && turn === 1 && winner === null;

  const handleCellClick = useCallback(
    (boardIdx: number, cellIdx: number) => {
      if (winner !== null) return;
      if (activeBoardIdx !== null && activeBoardIdx !== boardIdx) {
        sounds.playInvalid();
        return;
      }
      if (macroStatus[boardIdx] !== null || boards[boardIdx][cellIdx] !== null) {
        sounds.playInvalid();
        return;
      }

      sounds.playMove();

      const nextBoards = boards.map((b, bi) => (bi === boardIdx ? [...b] : b));
      nextBoards[boardIdx][cellIdx] = turn;
      setBoards(nextBoards);

      const miniWin = checkBoardWinner(nextBoards[boardIdx]);
      const nextMacro = [...macroStatus];

      if (miniWin !== null) {
        nextMacro[boardIdx] = miniWin;
        setMacroStatus(nextMacro);
        sounds.playScore();

        const macroWin = checkMacroWinner(nextMacro);
        if (macroWin !== null) {
          setWinner(macroWin);
          if (macroWin === 'draw') {
            sounds.playScore();
            onGameOver({ isDraw: true, reason: 'All 9 mini-boards completed with no 3-in-a-row!' });
          } else {
            sounds.playVictory();
            onGameOver({
              winnerId: players[macroWin]?.id,
              winnerName: players[macroWin]?.name,
              reason: `${players[macroWin]?.name} claimed 3 mini-boards in a line!`,
            });
          }
          return;
        }
      }

      setActiveBoardIdx(nextMacro[cellIdx] !== null ? null : cellIdx);
      const nextTurn = turn === 0 ? 1 : 0;
      setTurn(nextTurn);
      onTurnChange?.(`${players[nextTurn]?.name}'s Turn`);
    },
    [activeBoardIdx, boards, macroStatus, onGameOver, onTurnChange, players, turn, winner]
  );

  // Tactical Bot Turn Logic
  useEffect(() => {
    if (!isBotTurn) return;
    const timer = window.setTimeout(() => {
      const validBoards =
        activeBoardIdx !== null && macroStatus[activeBoardIdx] === null
          ? [activeBoardIdx]
          : macroStatus.map((m, i) => (m === null ? i : -1)).filter(i => i !== -1);

      if (validBoards.length === 0) return;

      let bestMove: { b: number; c: number; score: number } | null = null;
      for (const b of validBoards) {
        const empty = boards[b].map((c, i) => (c === null ? i : -1)).filter(i => i !== -1);
        for (const c of empty) {
          let sc = Math.random() * 4;
          if (difficulty !== 'easy') {
            const sim = [...boards[b]];
            sim[c] = 1;
            if (checkBoardWinner(sim) === 1) sc += 100;
            const simBlock = [...boards[b]];
            simBlock[c] = 0;
            if (checkBoardWinner(simBlock) === 0) sc += 70;
            if (c === 4) sc += 12;
            if (macroStatus[c] !== null) sc -= 10; // Avoid gifting free choice
          }
          if (!bestMove || sc > bestMove.score) bestMove = { b, c, score: sc };
        }
      }

      if (bestMove) handleCellClick(bestMove.b, bestMove.c);
    }, getBotThinkDelay(difficulty, 'standard'));

    return () => window.clearTimeout(timer);
  }, [activeBoardIdx, boards, difficulty, handleCellClick, isBotTurn, macroStatus]);

  const p1 = players[0] || { name: 'Player 1', color: '#6366f1' };
  const p2 = players[1] || { name: 'Player 2', color: '#f59e0b' };

  return (
    <div className="flex flex-col items-center justify-center gap-3 max-w-lg mx-auto w-full select-none">
      {/* Compact Header */}
      <div className="glass-surface rounded-2xl px-3 py-2 flex flex-wrap items-center justify-between w-full gap-2">
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs ${
            turn === 0 && winner === null ? 'bg-indigo-600/20 border-indigo-400' : 'border-white/10 opacity-70'
          }`}
        >
          <span className="font-black text-indigo-400">X</span>
          <span className="font-bold text-white truncate max-w-[80px]">{p1.name}</span>
        </div>

        <div className="text-[11px] text-zinc-300 font-semibold">
          {activeBoardIdx !== null ? `Play Board #${activeBoardIdx + 1}` : 'Any Open Board'}
        </div>

        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs ${
            turn === 1 && winner === null ? 'bg-amber-500/20 border-amber-400' : 'border-white/10 opacity-70'
          }`}
        >
          <span className="font-black text-amber-400">O</span>
          <span className="font-bold text-white truncate max-w-[80px]">{p2.name}</span>
        </div>
      </div>

      {/* 3x3 Macro Grid of Mini Boards */}
      <div className="arena-frame p-2.5 sm:p-3 rounded-3xl grid grid-cols-3 gap-2 max-w-[400px] w-full aspect-square">
        {boards.map((mini, bIdx) => {
          const mStatus = macroStatus[bIdx];
          const isActive = activeBoardIdx === null || activeBoardIdx === bIdx;

          return (
            <div
              key={bIdx}
              className={`relative rounded-2xl p-1 border-2 transition-all flex flex-col items-center justify-center ${
                mStatus !== null
                  ? 'bg-slate-950/80 border-slate-700'
                  : isActive
                  ? 'bg-indigo-950/40 border-[#ff2a3d] shadow-[0_0_16px_rgba(255,42,61,0.22)]'
                  : 'bg-slate-950/40 border-white/10 opacity-55'
              }`}
            >
              {mStatus !== null && (
                <div className="absolute inset-0 flex items-center justify-center font-black text-4xl sm:text-5xl rounded-xl bg-black/85 z-10">
                  <span className={mStatus === 0 ? 'text-indigo-400' : mStatus === 1 ? 'text-amber-400' : 'text-zinc-500'}>
                    {mStatus === 0 ? 'X' : mStatus === 1 ? 'O' : '—'}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-0.5 sm:gap-1 w-full h-full">
                {mini.map((cell, cIdx) => (
                  <button
                    key={cIdx}
                    type="button"
                    onClick={() => handleCellClick(bIdx, cIdx)}
                    disabled={cell !== null || mStatus !== null || isBotTurn || winner !== null || !isActive}
                    className={`rounded-md flex items-center justify-center font-black text-xs sm:text-sm cursor-pointer ${
                      cell === 0
                        ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                        : cell === 1
                        ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40'
                        : 'bg-white/[0.04] hover:bg-white/[0.1] border border-white/10'
                    }`}
                  >
                    {cell === 0 ? 'X' : cell === 1 ? 'O' : ''}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
