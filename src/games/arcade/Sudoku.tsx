import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Clock } from 'lucide-react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

type Difficulty = 'easy' | 'medium' | 'hard';
type Board = number[][];

// Valid check for backtracking generator
const isValid = (grid: Board, r: number, c: number, num: number): boolean => {
  for (let i = 0; i < 9; i++) {
    if (grid[r][i] === num && i !== c) return false;
    if (grid[i][c] === num && i !== r) return false;
  }
  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (grid[br + i][bc + j] === num && (br + i !== r || bc + j !== c)) return false;
    }
  }
  return true;
};

// Solve Sudoku with backtracking
const solve = (grid: Board): boolean => {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0) {
        const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
        for (const n of nums) {
          if (isValid(grid, r, c, n)) {
            grid[r][c] = n;
            if (solve(grid)) return true;
            grid[r][c] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
};

// Generate a valid Sudoku puzzle
const generateSudoku = (difficulty: Difficulty): { puzzle: Board; solution: Board } => {
  const full: Board = Array(9).fill(0).map(() => Array(9).fill(0));
  solve(full);

  const solution = full.map(row => [...row]);
  const puzzle = full.map(row => [...row]);

  // Remove numbers based on difficulty
  const removals = difficulty === 'easy' ? 32 : difficulty === 'medium' ? 44 : 52;
  let count = 0;

  while (count < removals) {
    const r = Math.floor(Math.random() * 9);
    const c = Math.floor(Math.random() * 9);
    if (puzzle[r][c] !== 0) {
      puzzle[r][c] = 0;
      count++;
    }
  }

  return { puzzle, solution };
};

export const Sudoku: React.FC<GameProps> = ({ onGameOver }) => {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [initialBoard, setInitialBoard] = useState<Board>(() => Array(9).fill(0).map(() => Array(9).fill(0)));
  const [board, setBoard] = useState<Board>(() => Array(9).fill(0).map(() => Array(9).fill(0)));
  const [solution, setSolution] = useState<Board>(() => Array(9).fill(0).map(() => Array(9).fill(0)));
  const [notes, setNotes] = useState<Record<string, number[]>>({});
  const [isNoteMode, setIsNoteMode] = useState(false);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>([0, 0]);
  const [seconds, setSeconds] = useState(0);
  const [isWon, setIsWon] = useState(false);

  // New Game
  const startNewGame = useCallback((diff = difficulty) => {
    const { puzzle, solution: sol } = generateSudoku(diff);
    setInitialBoard(puzzle.map(r => [...r]));
    setBoard(puzzle.map(r => [...r]));
    setSolution(sol);
    setNotes({});
    setSelectedCell([0, 0]);
    setSeconds(0);
    setIsWon(false);
  }, [difficulty]);

  useEffect(() => {
    startNewGame();
  }, [startNewGame]);

  // Timer
  useEffect(() => {
    if (!isWon) {
      const interval = setInterval(() => setSeconds(s => s + 1), 1000);
      return () => clearInterval(interval);
    }
  }, [isWon]);

  // Check conflicts
  const conflicts = useMemo(() => {
    const set = new Set<string>();
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = board[r][c];
        if (val !== 0) {
          if (!isValid(board, r, c, val)) {
            set.add(`${r}-${c}`);
          }
        }
      }
    }
    return set;
  }, [board]);

  const checkBoardWin = useCallback(
    (nextBoard: Board) => {
      const isFilled = nextBoard.every(row => row.every(val => val !== 0));
      if (!isFilled) return;
      for (let i = 0; i < 9; i++) {
        for (let j = 0; j < 9; j++) {
          if (!isValid(nextBoard, i, j, nextBoard[i][j])) return;
        }
      }
      setIsWon(true);
      sounds.playVictory();
      onGameOver({ score: Math.max(50, 1500 - seconds * 3), timeSeconds: seconds });
    },
    [onGameOver, seconds]
  );

  // Input number
  const handleInputNumber = useCallback((num: number) => {
    if (!selectedCell || isWon) return;
    const [r, c] = selectedCell;
    if (initialBoard[r][c] !== 0) return; // Fixed starter cell

    const key = `${r}-${c}`;

    if (isNoteMode) {
      sounds.playClick();
      setNotes(prev => {
        const current = prev[key] || [];
        const next = current.includes(num) ? current.filter(n => n !== num) : [...current, num];
        return { ...prev, [key]: next };
      });
      return;
    }

    sounds.playMove();
    const nextBoard = board.map(row => [...row]);
    nextBoard[r][c] = nextBoard[r][c] === num ? 0 : num; // Toggle
    setBoard(nextBoard);

    // Clear notes for this cell
    if (nextBoard[r][c] === num) {
      setNotes(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }

    checkBoardWin(nextBoard);
  }, [board, checkBoardWin, initialBoard, isNoteMode, isWon, selectedCell]);

  // Erase cell
  const handleErase = useCallback(() => {
    if (!selectedCell || isWon) return;
    const [r, c] = selectedCell;
    if (initialBoard[r][c] !== 0) return;

    sounds.playClick();
    const nextBoard = board.map(row => [...row]);
    nextBoard[r][c] = 0;
    setBoard(nextBoard);

    const key = `${r}-${c}`;
    setNotes(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, [board, initialBoard, isWon, selectedCell]);

  // Hint
  const handleHint = () => {
    if (!selectedCell || isWon) return;
    const [r, c] = selectedCell;
    if (initialBoard[r][c] !== 0) return;

    sounds.playScore();
    const correctVal = solution[r][c];
    const nextBoard = board.map(row => [...row]);
    nextBoard[r][c] = correctVal;
    setBoard(nextBoard);
    const key = `${r}-${c}`;
    setNotes(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    checkBoardWin(nextBoard);
  };

  // Keyboard navigation & numbers (including Numpad)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (/^[1-9]$/.test(e.key)) {
        handleInputNumber(parseInt(e.key, 10));
      } else if (['Backspace', 'Delete', 'Digit0', 'Numpad0'].includes(e.code)) {
        handleErase();
      } else if (['ArrowUp', 'KeyW'].includes(e.code) && selectedCell) {
        if (e.code === 'ArrowUp') e.preventDefault();
        setSelectedCell([Math.max(0, selectedCell[0] - 1), selectedCell[1]]);
      } else if (['ArrowDown', 'KeyS'].includes(e.code) && selectedCell) {
        if (e.code === 'ArrowDown') e.preventDefault();
        setSelectedCell([Math.min(8, selectedCell[0] + 1), selectedCell[1]]);
      } else if (['ArrowLeft', 'KeyA'].includes(e.code) && selectedCell) {
        if (e.code === 'ArrowLeft') e.preventDefault();
        setSelectedCell([selectedCell[0], Math.max(0, selectedCell[1] - 1)]);
      } else if (['ArrowRight', 'KeyD'].includes(e.code) && selectedCell) {
        if (e.code === 'ArrowRight') e.preventDefault();
        setSelectedCell([selectedCell[0], Math.min(8, selectedCell[1] + 1)]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleErase, handleInputNumber, selectedCell]);

  const selectedVal = selectedCell ? board[selectedCell[0]][selectedCell[1]] : 0;

  return (
    <div className="flex flex-col items-center justify-center p-2 sm:p-4 max-w-lg mx-auto w-full select-none">
      {/* Top Header: Difficulty & Timer */}
      <div className="flex items-center justify-between w-full mb-3 px-2 flex-wrap gap-2">
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
          {(['easy', 'medium', 'hard'] as Difficulty[]).map(d => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={`px-3 py-1 text-xs font-bold rounded-lg uppercase transition-colors cursor-pointer ${
                difficulty === d ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-slate-900 border border-slate-800 px-3 py-1 rounded-xl font-mono text-xs font-bold text-amber-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>{Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, '0')}</span>
          </div>

          <button
            onClick={handleHint}
            className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-indigo-300 cursor-pointer"
          >
            Hint
          </button>

          <button
            onClick={() => startNewGame(difficulty)}
            className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
          >
            New
          </button>
        </div>
      </div>

      {/* 9x9 Sudoku Grid */}
      <div className="p-2 sm:p-3 rounded-3xl bg-slate-900 border-4 border-slate-800 shadow-2xl w-full max-w-[390px] aspect-square">
        <div className="grid grid-cols-9 grid-rows-9 gap-0 h-full w-full border-2 border-indigo-400 rounded-xl overflow-hidden bg-slate-950">
          {board.map((row, r) =>
            row.map((val, c) => {
              const isInitial = initialBoard[r][c] !== 0;
              const isSelected = selectedCell && selectedCell[0] === r && selectedCell[1] === c;
              const isConflict = conflicts.has(`${r}-${c}`);
              const isMatchingNumber = val > 0 && selectedVal > 0 && val === selectedVal;
              const cellNotes = notes[`${r}-${c}`] || [];

              const borderBottom = (r + 1) % 3 === 0 && r !== 8 ? 'border-b-2 border-indigo-400/80' : 'border-b border-slate-800/80';
              const borderRight = (c + 1) % 3 === 0 && c !== 8 ? 'border-r-2 border-indigo-400/80' : 'border-r border-slate-800/80';

              return (
                <div
                  key={`${r}-${c}`}
                  onClick={() => setSelectedCell([r, c])}
                  className={`flex items-center justify-center relative cursor-pointer font-bold transition-colors ${borderBottom} ${borderRight} ${
                    isSelected && isConflict
                      ? 'bg-rose-600/55 text-rose-100 ring-2 ring-inset ring-rose-400'
                      : isSelected
                      ? 'bg-indigo-600/50 text-white'
                      : isConflict
                      ? 'bg-rose-950/60 text-rose-300'
                      : isMatchingNumber
                      ? 'bg-indigo-950/80 text-indigo-200'
                      : isInitial
                      ? 'bg-slate-900/60 text-slate-100 font-black'
                      : 'bg-transparent text-indigo-400'
                  }`}
                >
                  {val > 0 ? (
                    <span className="text-base sm:text-xl leading-none">{val}</span>
                  ) : cellNotes.length > 0 ? (
                    <div className="grid grid-cols-3 grid-rows-3 w-full h-full p-0.5 pointer-events-none">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                        <div key={n} className="flex items-center justify-center text-[7px] text-slate-400 leading-none">
                          {cellNotes.includes(n) ? n : ''}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Controls & Numpad */}
      <div className="flex flex-col items-center gap-2 mt-4 w-full max-w-[390px]">
        {/* Toggle Mode & Erase */}
        <div className="flex items-center justify-between w-full px-2">
          <button
            onClick={() => setIsNoteMode(!isNoteMode)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
              isNoteMode
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            Notes {isNoteMode ? 'ON' : 'OFF'}
          </button>

          <button
            onClick={handleErase}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-400 text-xs font-bold flex items-center gap-1"
          >
            Erase
          </button>
        </div>

        {/* 1-9 Number Buttons */}
        <div className="grid grid-cols-9 gap-1.5 w-full">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
            <button
              key={num}
              onClick={() => handleInputNumber(num)}
              className="h-10 rounded-xl bg-slate-800 hover:bg-indigo-600 hover:text-white text-slate-200 font-black text-sm flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
            >
              {num}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
