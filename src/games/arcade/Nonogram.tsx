import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Square, X } from 'lucide-react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

interface NonogramPuzzle {
  name: string;
  size: number;
  solution: number[][]; // 1 = filled, 0 = empty
}

const PUZZLES: NonogramPuzzle[] = [
  {
    name: 'Heart',
    size: 5,
    solution: [
      [0, 1, 0, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
    ],
  },
  {
    name: 'Star',
    size: 5,
    solution: [
      [0, 0, 1, 0, 0],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [1, 1, 0, 1, 1],
      [1, 0, 0, 0, 1],
    ],
  },
  {
    name: 'Duck',
    size: 5,
    solution: [
      [0, 1, 1, 0, 0],
      [1, 1, 1, 0, 0],
      [0, 1, 1, 1, 1],
      [0, 1, 1, 1, 1],
      [0, 0, 1, 1, 0],
    ],
  },
];

// Calculate clues for rows or columns
const getClues = (lines: number[][]): number[][] => {
  return lines.map(line => {
    const clues: number[] = [];
    let count = 0;
    line.forEach(val => {
      if (val === 1) count++;
      else if (count > 0) {
        clues.push(count);
        count = 0;
      }
    });
    if (count > 0) clues.push(count);
    return clues.length > 0 ? clues : [0];
  });
};

export const Nonogram: React.FC<GameProps> = ({ onGameOver }) => {
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const puzzle = PUZZLES[puzzleIndex];

  // Grid states: 0 = unselected, 1 = filled, 2 = crossed out
  const [grid, setGrid] = useState<number[][]>(() =>
    Array(puzzle.size).fill(0).map(() => Array(puzzle.size).fill(0))
  );
  const [mode, setMode] = useState<'fill' | 'cross'>('fill');
  const [isWon, setIsWon] = useState(false);

  // Reset grid on puzzle change
  useEffect(() => {
    setGrid(Array(puzzle.size).fill(0).map(() => Array(puzzle.size).fill(0)));
    setIsWon(false);
  }, [puzzle]);

  // Compute Row and Column clues
  const rowClues = useMemo(() => getClues(puzzle.solution), [puzzle]);
  const colClues = useMemo(() => {
    const cols: number[][] = [];
    for (let c = 0; c < puzzle.size; c++) {
      const colLine: number[] = [];
      for (let r = 0; r < puzzle.size; r++) {
        colLine.push(puzzle.solution[r][c]);
      }
      cols.push(colLine);
    }
    return getClues(cols);
  }, [puzzle]);

  // Check victory
  const checkVictory = useCallback((currentGrid: number[][]): boolean => {
    for (let r = 0; r < puzzle.size; r++) {
      for (let c = 0; c < puzzle.size; c++) {
        const expected = puzzle.solution[r][c] === 1;
        const actual = currentGrid[r][c] === 1;
        if (expected !== actual) return false;
      }
    }
    return true;
  }, [puzzle]);

  // Cell Click
  const handleCellClick = (r: number, c: number, rightClick = false) => {
    if (isWon) return;
    sounds.playMove();

    const targetMode = rightClick ? (grid[r][c] === 2 ? 0 : 2) : mode === 'fill' ? (grid[r][c] === 1 ? 0 : 1) : grid[r][c] === 2 ? 0 : 2;

    const nextGrid = grid.map(row => [...row]);
    nextGrid[r][c] = targetMode;
    setGrid(nextGrid);

    if (checkVictory(nextGrid)) {
      setIsWon(true);
      sounds.playVictory();
      onGameOver({ score: 500 });
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-2 max-w-md mx-auto w-full select-none">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2 w-full mb-3 px-2">
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
          {PUZZLES.map((p, idx) => (
            <button
              key={p.name}
              onClick={() => setPuzzleIndex(idx)}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                puzzleIndex === idx ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        {/* Fill vs Cross mode toggle */}
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setMode('fill')}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
              mode === 'fill' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Square className="w-3 h-3 fill-current" />
            <span>Fill</span>
          </button>
          <button
            onClick={() => setMode('cross')}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
              mode === 'cross' ? 'bg-rose-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <X className="w-3.5 h-3.5" />
            <span>Mark</span>
          </button>
        </div>
      </div>

      {/* Nonogram Grid with Clues */}
      <div className="p-3 sm:p-4 rounded-3xl bg-slate-900 border-4 border-slate-800 shadow-2xl flex flex-col items-center">
        {/* Top Column Clues — matches cell gap-1 */}
        <div className="flex gap-1 ml-12 sm:ml-16 mb-1">
          {colClues.map((clues, ci) => (
            <div
              key={ci}
              className="w-10 sm:w-12 flex flex-col items-center justify-end text-[10px] sm:text-xs font-bold text-slate-400 pb-1"
            >
              {clues.map((num, i) => (
                <span key={i} className="leading-tight">{num}</span>
              ))}
            </div>
          ))}
        </div>

        {/* Rows with Left Row Clues */}
        <div className="flex flex-col gap-1">
          {grid.map((row, ri) => (
            <div key={ri} className="flex items-center">
              {/* Row Clues on left */}
              <div className="w-12 sm:w-16 flex items-center justify-end gap-1 text-[10px] sm:text-xs font-bold text-slate-400 pr-2">
                {rowClues[ri].map((num, i) => (
                  <span key={i}>{num}</span>
                ))}
              </div>

              {/* Grid Cells */}
              <div className="flex gap-1">
                {row.map((cell, ci) => (
                  <button
                    key={ci}
                    onClick={() => handleCellClick(ri, ci)}
                    onContextMenu={e => {
                      e.preventDefault();
                      handleCellClick(ri, ci, true);
                    }}
                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl border-2 flex items-center justify-center font-black text-sm transition-all duration-150 cursor-pointer ${
                      cell === 1
                        ? 'bg-indigo-600 border-indigo-400 text-white shadow-md'
                        : cell === 2
                        ? 'bg-slate-950 border-slate-800 text-rose-400'
                        : 'bg-slate-800/70 hover:bg-slate-700/80 border-slate-700/80 text-transparent'
                    }`}
                  >
                    {cell === 2 ? <X className="w-4 h-4" /> : null}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {isWon && (
          <div className="mt-4 px-4 py-2 rounded-xl bg-emerald-950/80 border border-emerald-500 text-emerald-300 font-black text-xs uppercase animate-bounce">
            Solved: {puzzle.name}
          </div>
        )}
      </div>
    </div>
  );
};
