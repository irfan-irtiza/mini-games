import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Bomb, Flag, Pickaxe, RotateCcw, Clock, Trophy, Skull } from 'lucide-react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

type Difficulty = 'beginner' | 'intermediate' | 'expert';

interface DiffConfig {
  rows: number;
  cols: number;
  mines: number;
}

const CONFIGS: Record<Difficulty, DiffConfig> = {
  beginner: { rows: 9, cols: 9, mines: 10 },
  intermediate: { rows: 16, cols: 16, mines: 40 },
  expert: { rows: 16, cols: 30, mines: 99 },
};

interface CellData {
  r: number;
  c: number;
  isMine: boolean;
  isRevealed: boolean;
  isFlagged: boolean;
  neighborMines: number;
}

const NUMBER_COLORS = [
  '',
  'text-blue-400 font-bold',
  'text-emerald-400 font-bold',
  'text-rose-400 font-bold',
  'text-purple-400 font-black',
  'text-amber-400 font-black',
  'text-cyan-400 font-black',
  'text-pink-400 font-black',
  'text-red-500 font-black',
];

export const Minesweeper: React.FC<GameProps> = ({ onGameOver }) => {
  const [difficulty, setDifficulty] = useState<Difficulty>('beginner');
  const [board, setBoard] = useState<CellData[][]>([]);
  const [firstClick, setFirstClick] = useState(true);
  const [isFlagMode, setIsFlagMode] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [isWon, setIsWon] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const { rows, cols, mines } = CONFIGS[difficulty];

  // Initialize board
  const initBoard = useCallback(() => {
    const grid: CellData[][] = [];
    for (let r = 0; r < rows; r++) {
      const row: CellData[] = [];
      for (let c = 0; c < cols; c++) {
        row.push({
          r,
          c,
          isMine: false,
          isRevealed: false,
          isFlagged: false,
          neighborMines: 0,
        });
      }
      grid.push(row);
    }
    setBoard(grid);
    setFirstClick(true);
    setSeconds(0);
    setIsActive(false);
    setGameOver(false);
    setIsWon(false);
    if (timerRef.current) clearInterval(timerRef.current);
  }, [cols, rows]);

  useEffect(() => {
    initBoard();
  }, [initBoard]);

  // Timer
  useEffect(() => {
    if (isActive && !gameOver && !isWon) {
      timerRef.current = setInterval(() => {
        setSeconds(s => s + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, gameOver, isWon]);

  // Generate mines with First Click Safety
  const generateMines = (startR: number, startC: number): CellData[][] => {
    const newBoard = board.map(r => r.map(c => ({ ...c })));
    let placed = 0;

    while (placed < mines) {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);

      // Avoid first clicked cell & immediate neighbors
      if (Math.abs(r - startR) <= 1 && Math.abs(c - startC) <= 1) continue;
      if (!newBoard[r][c].isMine) {
        newBoard[r][c].isMine = true;
        placed++;
      }
    }

    // Calculate neighbor mine counts
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (newBoard[r][c].isMine) continue;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && newBoard[nr][nc].isMine) {
              count++;
            }
          }
        }
        newBoard[r][c].neighborMines = count;
      }
    }

    return newBoard;
  };

  // Reveal cell cascade
  const revealCell = useCallback((grid: CellData[][], r: number, c: number) => {
    if (r < 0 || r >= rows || c < 0 || c >= cols) return;
    const cell = grid[r][c];
    if (cell.isRevealed || cell.isFlagged) return;

    cell.isRevealed = true;

    if (cell.neighborMines === 0 && !cell.isMine) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr !== 0 || dc !== 0) {
            revealCell(grid, r + dr, c + dc);
          }
        }
      }
    }
  }, [cols, rows]);

  // Check Win condition
  const checkWinCondition = (grid: CellData[][]): boolean => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (!cell.isMine && !cell.isRevealed) return false;
      }
    }
    return true;
  };

  // Flag toggle
  const toggleFlag = (r: number, c: number, e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (gameOver || isWon) return;

    const cell = board[r][c];
    if (cell.isRevealed) return;

    sounds.playClick();
    const newBoard = board.map(row => row.map(cell => ({ ...cell })));
    newBoard[r][c].isFlagged = !newBoard[r][c].isFlagged;
    setBoard(newBoard);
  };

  // Primary Click handler (Dig or Chord)
  const handleCellClick = (r: number, c: number) => {
    if (gameOver || isWon) return;

    if (isFlagMode) {
      toggleFlag(r, c);
      return;
    }

    let currentBoard = board;

    if (firstClick) {
      currentBoard = generateMines(r, c);
      setFirstClick(false);
      setIsActive(true);
    }

    const cell = currentBoard[r][c];
    if (cell.isFlagged) return;

    // Chord Click: clicking already revealed numbered cell
    if (cell.isRevealed && cell.neighborMines > 0) {
      // Count flagged neighbors
      let flaggedCount = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && currentBoard[nr][nc].isFlagged) {
            flaggedCount++;
          }
        }
      }

      if (flaggedCount === cell.neighborMines) {
        // Chord reveal unflagged neighbors!
        const nextBoard = currentBoard.map(row => row.map(cell => ({ ...cell })));
        let hitMine = false;

        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
              const neighbor = nextBoard[nr][nc];
              if (!neighbor.isRevealed && !neighbor.isFlagged) {
                if (neighbor.isMine) {
                  hitMine = true;
                }
                revealCell(nextBoard, nr, nc);
              }
            }
          }
        }

        if (hitMine) {
          sounds.playExplosion();
          sounds.playDefeat();
          for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
              if (nextBoard[row][col].isMine) {
                nextBoard[row][col].isRevealed = true;
              }
            }
          }
          setBoard(nextBoard);
          setGameOver(true);
          onGameOver({ score: 0, reason: 'Detonated a hidden mine while chording.', timeSeconds: seconds });
        } else {
          sounds.playMove();
          setBoard(nextBoard);
          if (checkWinCondition(nextBoard)) {
            setIsWon(true);
            sounds.playVictory();
            onGameOver({ score: Math.max(10, 1000 - seconds * 2), timeSeconds: seconds });
          }
        }
      }
      return;
    }

    if (cell.isRevealed) return;

    // Normal Click on unrevealed cell
    const nextBoard = currentBoard.map(row => row.map(cell => ({ ...cell })));

    if (cell.isMine) {
      // Exploded!
      sounds.playExplosion();
      sounds.playDefeat();
      // Reveal all mines
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          if (nextBoard[row][col].isMine) {
            nextBoard[row][col].isRevealed = true;
          }
        }
      }
      setBoard(nextBoard);
      setGameOver(true);
      onGameOver({ score: 0, reason: 'Stepped on a hidden mine.', timeSeconds: seconds });
      return;
    }

    sounds.playMove();
    revealCell(nextBoard, r, c);

    if (checkWinCondition(nextBoard)) {
      setIsWon(true);
      sounds.playVictory();
      onGameOver({ score: Math.max(10, 1000 - seconds * 2), timeSeconds: seconds });
    }

    setBoard(nextBoard);
  };

  const flaggedCount = board.reduce((acc, row) => acc + row.filter(c => c.isFlagged).length, 0);
  const remainingMines = mines - flaggedCount;

  return (
    <div className="flex flex-col items-center justify-center p-2 sm:p-4 max-w-2xl mx-auto w-full select-none">
      {/* Top Controls: Difficulty, Counter, Timer */}
      <div className="flex items-center justify-between w-full mb-3 px-2 flex-wrap gap-2">
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
          {(['beginner', 'intermediate', 'expert'] as Difficulty[]).map(d => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg uppercase transition-colors ${
                difficulty === d ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {d === 'beginner' ? '9x9' : d === 'intermediate' ? '16x16' : 'Expert'}
            </button>
          ))}
        </div>

        {/* Reset, Mine Counter & Timer */}
        <div className="flex items-center gap-2.5">
          <div className="glass-well px-2.5 py-1 rounded-xl font-mono text-xs sm:text-sm font-black text-rose-400 flex items-center gap-1.5">
            <Bomb className="w-3.5 h-3.5" />
            <span>{String(remainingMines).padStart(2, '0')}</span>
          </div>

          <button
            onClick={initBoard}
            className="w-9 h-9 rounded-xl glass-btn flex items-center justify-center cursor-pointer"
            title="Reset board"
          >
            {gameOver ? (
              <Skull className="w-4 h-4 text-[#ff2a3d]" />
            ) : isWon ? (
              <Trophy className="w-4 h-4 text-amber-400" />
            ) : (
              <RotateCcw className="w-4 h-4 text-slate-200" />
            )}
          </button>

          <div className="glass-well px-2.5 py-1 rounded-xl font-mono text-xs sm:text-sm font-black text-amber-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{String(seconds).padStart(3, '0')}</span>
          </div>

          {/* Mobile Flag Mode Toggle */}
          <button
            onClick={() => setIsFlagMode(!isFlagMode)}
            className={`px-3 py-1.5 rounded-xl font-bold text-xs uppercase flex items-center gap-1.5 cursor-pointer ${
              isFlagMode ? 'glass-chip-active text-white' : 'glass-chip text-slate-300'
            }`}
          >
            {isFlagMode ? (
              <>
                <Flag className="w-3.5 h-3.5" />
                <span>Flag</span>
              </>
            ) : (
              <>
                <Pickaxe className="w-3.5 h-3.5" />
                <span>Dig</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Grid Container */}
      <div className="overflow-auto max-w-full p-2.5 rounded-3xl arena-frame">
        <div
          className="grid gap-1 bg-black/75 p-2 rounded-2xl"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {board.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                onClick={() => handleCellClick(r, c)}
                onContextMenu={e => toggleFlag(r, c, e)}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-xs font-black shadow-sm transition-transform active:scale-95 cursor-pointer ${
                  cell.isRevealed
                    ? cell.isMine
                      ? 'bg-rose-700 text-white'
                      : 'bg-white/[0.04] text-slate-100 border border-white/[0.06]'
                    : 'bg-white/[0.1] hover:bg-white/[0.16] border border-white/[0.12] text-white'
                }`}
              >
                {cell.isRevealed ? (
                  cell.isMine ? (
                    <Bomb className="w-3.5 h-3.5 text-white" />
                  ) : cell.neighborMines > 0 ? (
                    <span className={NUMBER_COLORS[cell.neighborMines]}>{cell.neighborMines}</span>
                  ) : (
                    ''
                  )
                ) : cell.isFlagged ? (
                  <Flag className="w-3.5 h-3.5 text-[#ff2a3d]" />
                ) : (
                  ''
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
