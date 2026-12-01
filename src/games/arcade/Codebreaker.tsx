import React, { useState, useEffect } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Check, RotateCcw } from 'lucide-react';

const COLORS = [
  { name: 'Red', hex: '#ef4444' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'Green', hex: '#22c55e' },
  { name: 'Yellow', hex: '#eab308' },
  { name: 'Purple', hex: '#a855f7' },
  { name: 'Orange', hex: '#f97316' },
];

interface GuessRow {
  pegs: (string | null)[];
  exactHits: number;
  colorHits: number;
  submitted: boolean;
}

export const Codebreaker: React.FC<GameProps> = ({ onGameOver }) => {
  const [secretCode, setSecretCode] = useState<string[]>([]);
  const [rows, setRows] = useState<GuessRow[]>([]);
  const [currentRowIdx, setCurrentRowIdx] = useState(0);
  const [activePegIdx, setActivePegIdx] = useState<number>(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const initGame = () => {
    // Generate secret code of 4 colors (duplicates allowed)
    const code: string[] = [];
    for (let i = 0; i < 4; i++) {
      const c = COLORS[Math.floor(Math.random() * COLORS.length)].hex;
      code.push(c);
    }
    setSecretCode(code);

    // 10 guess rows
    const initialRows: GuessRow[] = Array.from({ length: 10 }, () => ({
      pegs: [null, null, null, null],
      exactHits: 0,
      colorHits: 0,
      submitted: false,
    }));
    setRows(initialRows);
    setCurrentRowIdx(0);
    setActivePegIdx(0);
    setIsGameOver(false);
    setWon(false);
    sounds.playClick();
  };

  useEffect(() => {
    initGame();
  }, []);

  const selectColor = (hex: string) => {
    if (isGameOver) return;
    sounds.playClick();
    setNotice(null);
    const newRows = [...rows];
    const currentRow = { ...newRows[currentRowIdx] };
    const currentPegs = [...currentRow.pegs];

    currentPegs[activePegIdx] = hex;
    currentRow.pegs = currentPegs;
    newRows[currentRowIdx] = currentRow;
    setRows(newRows);

    // Auto-advance to next empty peg in row
    const nextIdx = currentPegs.findIndex((p, idx) => idx > activePegIdx && p === null);
    if (nextIdx !== -1) {
      setActivePegIdx(nextIdx);
    } else {
      const firstEmpty = currentPegs.findIndex(p => p === null);
      if (firstEmpty !== -1) setActivePegIdx(firstEmpty);
    }
  };

  const submitGuess = () => {
    if (isGameOver) return;
    const currentRow = rows[currentRowIdx];
    if (currentRow.pegs.some(p => p === null)) {
      sounds.playInvalid();
      setNotice('Fill all 4 color slots before checking.');
      return;
    }
    setNotice(null);

    // Evaluate exact (Red) and color-only (White) hits
    let exact = 0;
    let colorOnly = 0;
    const secretUnmatched: string[] = [];
    const guessUnmatched: string[] = [];

    for (let i = 0; i < 4; i++) {
      if (currentRow.pegs[i] === secretCode[i]) {
        exact++;
      } else {
        secretUnmatched.push(secretCode[i]);
        guessUnmatched.push(currentRow.pegs[i] as string);
      }
    }

    // Evaluate partial matches
    for (const g of guessUnmatched) {
      const idx = secretUnmatched.indexOf(g);
      if (idx !== -1) {
        colorOnly++;
        secretUnmatched.splice(idx, 1);
      }
    }

    const newRows = [...rows];
    newRows[currentRowIdx] = {
      ...currentRow,
      exactHits: exact,
      colorHits: colorOnly,
      submitted: true,
    };
    setRows(newRows);

    if (exact === 4) {
      // Victory!
      sounds.playVictory();
      setIsGameOver(true);
      setWon(true);
      const score = Math.max(100, 1000 - currentRowIdx * 90);
      onGameOver({
        score,
        reason: `Cracked the exact 4-peg color code on attempt #${currentRowIdx + 1}!`,
        stats: [{ label: 'Attempts Used', value: `${currentRowIdx + 1}/10` }],
      });
    } else if (currentRowIdx === 9) {
      // Out of guesses - Loss
      sounds.playGameOver();
      setIsGameOver(true);
      setWon(false);
      onGameOver({
        score: 0,
        reason: 'All 10 deduction rows exhausted — the secret cipher stayed locked.',
        stats: [{ label: 'Attempts Used', value: '10/10' }],
      });
    } else {
      sounds.playChipClink();
      setCurrentRowIdx(r => r + 1);
      setActivePegIdx(0);
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto select-none">
      {/* Secret Code Header / Reveal */}
      <div className="w-full flex items-center justify-between px-4 py-3 mb-3 bg-[#0d0d12] border border-white/10 rounded-2xl shadow-lg">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-300">Secret Code:</span>
          <div className="flex items-center gap-1.5">
            {secretCode.map((c, i) => (
              <div
                key={i}
                className="w-6 h-6 rounded-full border border-white/20 flex items-center justify-center font-mono text-xs shadow"
                style={{ backgroundColor: isGameOver ? c : '#1e1e2d' }}
              >
                {!isGameOver && '?'}
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={initGame}
          className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-[#181820] text-slate-300 hover:text-white border border-white/10 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Restart
        </button>
      </div>

      {/* Board Rows */}
      <div className="w-full flex flex-col gap-1.5 p-3 bg-black/60 rounded-2xl border border-white/10 mb-4 shadow-xl">
        {rows.map((row, rowIdx) => {
          const isActive = rowIdx === currentRowIdx && !isGameOver;
          return (
            <div
              key={rowIdx}
              className={`flex items-center justify-between px-3 py-1.5 rounded-xl transition-all ${
                isActive
                  ? 'bg-red-950/30 border border-red-500/40 shadow-[0_0_12px_rgba(255,42,61,0.2)]'
                  : row.submitted
                  ? 'bg-[#121218] border border-white/5'
                  : 'opacity-40 border border-transparent'
              }`}
            >
              <div className="text-[11px] font-mono font-bold text-slate-500 w-5">
                {rowIdx + 1}
              </div>

              {/* 4 Guess Pegs */}
              <div className="flex items-center gap-2">
                {row.pegs.map((peg, pegIdx) => {
                  const isCurrent = isActive && activePegIdx === pegIdx;
                  return (
                    <button
                      key={pegIdx}
                      disabled={!isActive}
                      onClick={() => setActivePegIdx(pegIdx)}
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border transition-all cursor-pointer ${
                        isCurrent
                          ? 'ring-2 ring-yellow-400 scale-105 border-white'
                          : 'border-white/20 hover:border-white/50'
                      }`}
                      style={{ backgroundColor: peg || '#181822' }}
                    />
                  );
                })}
              </div>

              {/* Clue Pegs (Key Pegs) */}
              <div className="grid grid-cols-2 gap-1 w-12 justify-items-center">
                {row.submitted ? (
                  <>
                    {Array.from({ length: row.exactHits }).map((_, i) => (
                      <div key={`ex-${i}`} className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_4px_#ef4444]" title="Exact Match" />
                    ))}
                    {Array.from({ length: row.colorHits }).map((_, i) => (
                      <div key={`col-${i}`} className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_4px_#ffffff]" title="Color Match" />
                    ))}
                    {Array.from({ length: 4 - (row.exactHits + row.colorHits) }).map((_, i) => (
                      <div key={`emp-${i}`} className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                    ))}
                  </>
                ) : (
                  <div className="col-span-2 text-[10px] text-slate-600 font-mono">---</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Color Selection Palette & Submit Action */}
      {!isGameOver && (
        <div className="w-full flex flex-col items-center gap-3 p-3 bg-[#0d0d12] border border-white/10 rounded-2xl">
          <div className="flex items-center justify-center gap-3">
            {COLORS.map(c => (
              <button
                key={c.name}
                onClick={() => selectColor(c.hex)}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 border-white/20 active:scale-95 shadow-lg transition-transform cursor-pointer"
                style={{ backgroundColor: c.hex }}
                title={c.name}
              />
            ))}
          </div>

          {notice && (
            <div className="text-[11px] font-bold text-amber-300">{notice}</div>
          )}
          <button
            onClick={submitGuess}
            className="w-full py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md shadow-red-600/30 cursor-pointer"
          >
            <Check className="w-4 h-4" /> Check Code
          </button>
        </div>
      )}

      {/* Outcome banner */}
      {isGameOver && (
        <div className="w-full text-center p-3 rounded-xl bg-red-950/40 border border-red-500/40 mt-2">
          <div className="text-sm font-bold text-white">
            {won ? 'Code Cracked.' : 'Code uncracked. Try again.'}
          </div>
        </div>
      )}
    </div>
  );
};
