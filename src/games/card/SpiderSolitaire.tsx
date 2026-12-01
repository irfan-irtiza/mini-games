import React, { useState, useEffect, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { RotateCcw, Layers, Undo2 } from 'lucide-react';

interface SpiderCard {
  id: string;
  suit: '♠' | '♥';
  rank: number; // 1 (A) to 13 (K)
  faceUp: boolean;
}

const RANK_LABELS: Record<number, string> = {
  1: 'A', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7',
  8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K',
};

interface SpiderSnapshot {
  columns: SpiderCard[][];
  stock: SpiderCard[][];
  completedSuits: number;
  moves: number;
}

function isValidTailRun(col: SpiderCard[], startIdx: number): boolean {
  if (startIdx < 0 || startIdx >= col.length || !col[startIdx].faceUp) return false;
  for (let i = startIdx; i < col.length - 1; i++) {
    const a = col[i];
    const b = col[i + 1];
    if (!b.faceUp || a.suit !== b.suit || a.rank !== b.rank + 1) return false;
  }
  return true;
}

export const SpiderSolitaire: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [suitsMode, setSuitsMode] = useState<1 | 2>(1);
  const [columns, setColumns] = useState<SpiderCard[][]>([]);
  const [stock, setStock] = useState<SpiderCard[][]>([]);
  const [completedSuits, setCompletedSuits] = useState(0);
  const [selected, setSelected] = useState<{ colIdx: number; cardIdx: number } | null>(null);
  const [moves, setMoves] = useState(0);
  const [history, setHistory] = useState<SpiderSnapshot[]>([]);
  const [notice, setNotice] = useState('Tap any card in a same-suit run, then tap a target column');

  const initGame = useCallback((mode: 1 | 2) => {
    const deck: SpiderCard[] = [];
    const suits: ('♠' | '♥')[] = mode === 1 ? ['♠'] : ['♠', '♥'];

    for (let d = 0; d < 8; d++) {
      const s = suits[d % suits.length];
      for (let r = 1; r <= 13; r++) {
        deck.push({ id: `sp-${d}-${s}-${r}`, suit: s, rank: r, faceUp: false });
      }
    }

    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    const newCols: SpiderCard[][] = Array.from({ length: 10 }, () => []);
    let idx = 0;
    for (let c = 0; c < 10; c++) {
      const count = c < 4 ? 6 : 5;
      for (let k = 0; k < count; k++) {
        const card = deck[idx++];
        if (k === count - 1) card.faceUp = true;
        newCols[c].push(card);
      }
    }

    const newStock: SpiderCard[][] = [];
    for (let s = 0; s < 5; s++) {
      const deal: SpiderCard[] = [];
      for (let k = 0; k < 10; k++) {
        deal.push({ ...deck[idx++], faceUp: true });
      }
      newStock.push(deal);
    }

    setColumns(newCols);
    setStock(newStock);
    setCompletedSuits(0);
    setSelected(null);
    setMoves(0);
    setHistory([]);
    setNotice('Build K-to-A same-suit runs to clear all 8 suits');
    sounds.playCardFlip();
  }, []);

  useEffect(() => {
    initGame(suitsMode);
  }, [suitsMode, initGame]);

  useEffect(() => {
    onScoreUpdate?.(completedSuits * 150);
  }, [completedSuits, onScoreUpdate]);

  const saveUndo = () => {
    setHistory(prev => [
      ...prev.slice(-20),
      {
        columns: columns.map(c => c.map(card => ({ ...card }))),
        stock: stock.map(d => d.map(card => ({ ...card }))),
        completedSuits,
        moves,
      },
    ]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    sounds.playClick();
    const prev = history[history.length - 1];
    setHistory(h => h.slice(0, -1));
    setColumns(prev.columns);
    setStock(prev.stock);
    setCompletedSuits(prev.completedSuits);
    setMoves(prev.moves);
    setSelected(null);
    setNotice('Move undone');
  };

  const checkSequences = (cols: SpiderCard[][], nextMoves: number) => {
    let gained = 0;
    const updated = cols.map(col => {
      if (col.length < 13) return col;
      const last13 = col.slice(-13);
      const isSeq = last13.every((c, idx) => c.faceUp && c.rank === 13 - idx && c.suit === last13[0].suit);
      if (isSeq) {
        gained++;
        const rem = col.slice(0, -13).map(c => ({ ...c }));
        if (rem.length > 0 && !rem[rem.length - 1].faceUp) {
          rem[rem.length - 1].faceUp = true;
        }
        return rem;
      }
      return col;
    });

    if (gained > 0) {
      const nextCompleted = completedSuits + gained;
      setCompletedSuits(nextCompleted);
      setColumns(updated);
      sounds.playScore();
      setNotice(`Completed ${nextCompleted}/8 full K-A suits!`);

      if (nextCompleted >= 8) {
        sounds.playVictory();
        const finalScore = 1200 + Math.max(0, 600 - nextMoves * 3);
        onGameOver({
          winnerName: 'Spider Master',
          score: finalScore,
          reason: `Cleared all 8 King-to-Ace runs in ${nextMoves} moves!`,
        });
      }
    }
  };

  const dealStock = () => {
    if (stock.length === 0) return;
    if (columns.some(col => col.length === 0)) {
      sounds.playInvalid();
      setNotice('Fill every empty column with at least one card before dealing');
      return;
    }

    saveUndo();
    sounds.playCardFlip();
    const deal = stock[stock.length - 1];
    const newStock = stock.slice(0, -1);
    const newCols = columns.map((col, idx) => [...col, deal[idx]]);
    const nextMoves = moves + 1;

    setStock(newStock);
    setColumns(newCols);
    setMoves(nextMoves);
    setSelected(null);
    setNotice('Dealt 10 cards across columns');
    checkSequences(newCols, nextMoves);
  };

  const tryMoveToColumn = (targetColIdx: number) => {
    if (!selected) return;
    if (selected.colIdx === targetColIdx) {
      setSelected(null);
      return;
    }

    const srcCol = columns[selected.colIdx];
    const dstCol = columns[targetColIdx];
    const movingCards = srcCol.slice(selected.cardIdx);
    const topMoving = movingCards[0];
    const targetTop = dstCol.length > 0 ? dstCol[dstCol.length - 1] : null;
    const canMove = !targetTop || targetTop.rank === topMoving.rank + 1;

    if (!canMove) {
      sounds.playInvalid();
      setSelected(null);
      return;
    }

    saveUndo();
    const newCols = columns.map(c => c.map(card => ({ ...card })));
    const remainingSrc = newCols[selected.colIdx].slice(0, selected.cardIdx);
    if (remainingSrc.length > 0 && !remainingSrc[remainingSrc.length - 1].faceUp) {
      remainingSrc[remainingSrc.length - 1].faceUp = true;
    }
    newCols[selected.colIdx] = remainingSrc;
    newCols[targetColIdx] = [...newCols[targetColIdx], ...movingCards];
    const nextMoves = moves + 1;

    setColumns(newCols);
    setMoves(nextMoves);
    setSelected(null);
    sounds.playCardFlip();
    checkSequences(newCols, nextMoves);
  };

  const handleCardClick = (colIdx: number, cardIdx: number) => {
    if (selected) {
      if (selected.colIdx === colIdx && selected.cardIdx === cardIdx) {
        setSelected(null);
        sounds.playClick();
        return;
      }
      if (selected.colIdx !== colIdx) {
        tryMoveToColumn(colIdx);
        return;
      }
    }

    if (isValidTailRun(columns[colIdx], cardIdx)) {
      setSelected({ colIdx, cardIdx });
      sounds.playClick();
    } else {
      sounds.playInvalid();
      setNotice('Only descending same-suit runs can be lifted together');
    }
  };

  return (
    <div className="flex flex-col items-center gap-2.5 w-full max-w-3xl mx-auto select-none">
      {/* Header */}
      <div className="glass-surface w-full flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl">
        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="text-white">
            Moves <span className="font-mono text-amber-400">{moves}</span>
          </span>
          <span className="text-zinc-300">
            Suits <span className="font-mono text-[#ff2a3d]">{completedSuits}/8</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center glass-well rounded-lg p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setSuitsMode(1)}
              className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                suitsMode === 1 ? 'bg-[#ff2a3d] text-white' : 'text-zinc-400'
              }`}
            >
              1-Suit
            </button>
            <button
              type="button"
              onClick={() => setSuitsMode(2)}
              className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                suitsMode === 2 ? 'bg-[#ff2a3d] text-white' : 'text-zinc-400'
              }`}
            >
              2-Suit
            </button>
          </div>
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="glass-btn px-2 py-1 text-xs font-bold rounded-lg text-zinc-200 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => initGame(suitsMode)}
            className="glass-btn px-2 py-1 text-xs font-bold rounded-lg text-zinc-200 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Stock + Notice */}
      <div className="w-full flex items-center justify-between gap-2 px-1">
        <button
          type="button"
          onClick={dealStock}
          disabled={stock.length === 0}
          className="glass-btn-crimson flex items-center gap-1.5 px-3 py-1.5 rounded-xl disabled:opacity-35 cursor-pointer text-white text-xs font-bold shrink-0"
        >
          <Layers className="w-3.5 h-3.5" />
          Deal ({stock.length})
        </button>
        <div className="text-[11px] text-zinc-400 text-right truncate">{notice}</div>
      </div>

      {/* 10 Readable Mobile-Safe Tableau Columns */}
      <div className="arena-frame w-full rounded-2xl p-1.5 sm:p-3 grid grid-cols-10 gap-0.5 sm:gap-1.5 pb-10">
        {columns.map((col, colIdx) => (
          <div
            key={colIdx}
            onClick={() => {
              if (col.length === 0 && selected) tryMoveToColumn(colIdx);
            }}
            className="flex flex-col items-center min-h-[150px] rounded-md bg-black/35 border border-white/5 p-0.5 cursor-pointer"
          >
            {col.length === 0 ? (
              <div className="w-full h-12 rounded border border-dashed border-white/15 flex items-center justify-center text-[8px] text-zinc-600">
                —
              </div>
            ) : (
              col.map((card, idx) => {
                const isSel = selected?.colIdx === colIdx && idx >= selected.cardIdx;
                return (
                  <div
                    key={card.id}
                    onClick={e => {
                      e.stopPropagation();
                      handleCardClick(colIdx, idx);
                    }}
                    style={{
                      marginTop: idx === 0 ? 0 : card.faceUp ? '-24px' : '-34px',
                    }}
                    className={`w-full h-[46px] sm:h-[62px] rounded-md flex flex-col justify-between p-0.5 sm:p-1 text-[9px] sm:text-xs font-black border shadow transition-all ${
                      card.faceUp
                        ? isSel
                          ? 'bg-amber-50 border-[#ff2a3d] ring-2 ring-[#ff2a3d] z-20'
                          : 'bg-white border-slate-300 z-10'
                        : 'bg-gradient-to-br from-rose-950 to-zinc-950 border-rose-800/70'
                    } ${card.faceUp ? (card.suit === '♥' ? 'text-rose-600' : 'text-slate-950') : ''}`}
                  >
                    {card.faceUp ? (
                      <>
                        <div className="leading-none flex items-center justify-between">
                          <span>{RANK_LABELS[card.rank]}</span>
                          <span>{card.suit}</span>
                        </div>
                        <div className="text-center text-xs sm:text-sm leading-none opacity-85">{card.suit}</div>
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center opacity-25 text-rose-300 text-[8px]">
                        ◆
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
