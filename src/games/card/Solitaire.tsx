import React, { useState, useEffect, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

type Suit = '♠' | '♥' | '♦' | '♣';
type CardRank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

interface SolitaireCard {
  id: string;
  suit: Suit;
  rank: CardRank;
  value: number;
  isRed: boolean;
  faceUp: boolean;
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANKS: CardRank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const createShuffledDeck = (): SolitaireCard[] => {
  const deck: SolitaireCard[] = [];
  for (const s of SUITS) {
    for (let i = 0; i < RANKS.length; i++) {
      const r = RANKS[i];
      deck.push({
        id: `${s}-${r}`,
        suit: s,
        rank: r,
        value: i + 1,
        isRed: s === '♥' || s === '♦',
        faceUp: false,
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
};

interface GameState {
  stock: SolitaireCard[];
  waste: SolitaireCard[];
  foundations: Record<Suit, SolitaireCard[]>;
  tableau: SolitaireCard[][];
}

type Selection =
  | { source: 'waste' }
  | { source: 'tableau'; colIdx: number; cardIdx: number };

const setupInitialGame = (): GameState => {
  const deck = createShuffledDeck();
  const tableau: SolitaireCard[][] = Array.from({ length: 7 }, () => []);
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = deck.pop()!;
      if (row === col) card.faceUp = true;
      tableau[col].push(card);
    }
  }
  return {
    stock: deck,
    waste: [],
    foundations: { '♠': [], '♥': [], '♦': [], '♣': [] },
    tableau,
  };
};

const cloneState = (s: GameState): GameState => ({
  stock: s.stock.map(c => ({ ...c })),
  waste: s.waste.map(c => ({ ...c })),
  foundations: {
    '♠': s.foundations['♠'].map(c => ({ ...c })),
    '♥': s.foundations['♥'].map(c => ({ ...c })),
    '♦': s.foundations['♦'].map(c => ({ ...c })),
    '♣': s.foundations['♣'].map(c => ({ ...c })),
  },
  tableau: s.tableau.map(col => col.map(c => ({ ...c }))),
});

export const Solitaire: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [gameState, setGameState] = useState<GameState>(setupInitialGame);
  const [history, setHistory] = useState<GameState[]>([]);
  const [selected, setSelected] = useState<Selection | null>(null);
  const [drawThree, setDrawThree] = useState(false);
  const [score, setScore] = useState(0);
  const [movesCount, setMovesCount] = useState(0);
  const [isWon, setIsWon] = useState(false);

  useEffect(() => {
    onScoreUpdate?.(score);
  }, [score, onScoreUpdate]);

  useEffect(() => {
    const totalFoundations = Object.values(gameState.foundations).reduce((acc, f) => acc + f.length, 0);
    if (totalFoundations === 52 && !isWon) {
      setIsWon(true);
      sounds.playVictory();
      onGameOver({ score: score + 500, reason: 'Completed all 4 Ace-to-King suit foundations!' });
    }
  }, [gameState.foundations, isWon, onGameOver, score]);

  const pushHistory = useCallback((snapshot: GameState) => {
    setHistory(prev => [...prev.slice(-24), cloneState(snapshot)]);
  }, []);

  const handleDrawStock = () => {
    setSelected(null);
    const { stock, waste } = gameState;
    if (stock.length === 0 && waste.length === 0) return;
    pushHistory(gameState);
    sounds.playCardFlip();

    if (stock.length === 0) {
      const recycled = waste.map(c => ({ ...c, faceUp: false })).reverse();
      setGameState(prev => ({ ...prev, stock: recycled, waste: [] }));
      setMovesCount(m => m + 1);
      return;
    }

    const drawCount = drawThree ? Math.min(3, stock.length) : 1;
    const newStock = stock.map(c => ({ ...c }));
    const drawn: SolitaireCard[] = [];
    for (let i = 0; i < drawCount; i++) {
      const c = newStock.pop()!;
      c.faceUp = true;
      drawn.push(c);
    }
    setGameState(prev => ({
      ...prev,
      stock: newStock,
      waste: [...prev.waste, ...drawn],
    }));
    setMovesCount(m => m + 1);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    sounds.playClick();
    const last = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    setGameState(last);
    setSelected(null);
    setScore(s => Math.max(0, s - 10));
  };

  const tryMoveToFoundation = (sel: Selection, targetSuit?: Suit): boolean => {
    let card: SolitaireCard | undefined;
    if (sel.source === 'waste') {
      card = gameState.waste[gameState.waste.length - 1];
    } else {
      const col = gameState.tableau[sel.colIdx];
      // Strictly only the exposed bottom-most card can move to a foundation!
      if (sel.cardIdx !== col.length - 1) return false;
      card = col[sel.cardIdx];
    }
    if (!card || !card.faceUp) return false;
    if (targetSuit && card.suit !== targetSuit) return false;

    const pile = gameState.foundations[card.suit];
    const ok =
      (pile.length === 0 && card.value === 1) ||
      (pile.length > 0 && pile[pile.length - 1].value === card.value - 1);
    if (!ok) return false;

    pushHistory(gameState);
    const next = cloneState(gameState);
    let movedCard: SolitaireCard;
    if (sel.source === 'waste') {
      movedCard = next.waste.pop()!;
    } else {
      movedCard = next.tableau[sel.colIdx].pop()!;
      const rem = next.tableau[sel.colIdx];
      if (rem.length > 0) rem[rem.length - 1].faceUp = true;
    }
    next.foundations[movedCard.suit].push(movedCard);
    setGameState(next);
    setSelected(null);
    setScore(s => s + 15);
    setMovesCount(m => m + 1);
    sounds.playScore();
    return true;
  };

  const tryMoveToTableau = (sel: Selection, targetCol: number): boolean => {
    if (sel.source === 'tableau' && sel.colIdx === targetCol) return false;

    let leadCard: SolitaireCard | undefined;
    if (sel.source === 'waste') {
      leadCard = gameState.waste[gameState.waste.length - 1];
    } else {
      leadCard = gameState.tableau[sel.colIdx][sel.cardIdx];
    }
    if (!leadCard || !leadCard.faceUp) return false;

    const dst = gameState.tableau[targetCol];
    const ok =
      dst.length === 0
        ? leadCard.value === 13
        : dst[dst.length - 1].faceUp &&
          dst[dst.length - 1].isRed !== leadCard.isRed &&
          dst[dst.length - 1].value === leadCard.value + 1;
    if (!ok) return false;

    pushHistory(gameState);
    const next = cloneState(gameState);
    let moving: SolitaireCard[] = [];
    if (sel.source === 'waste') {
      moving = [next.waste.pop()!];
    } else {
      moving = next.tableau[sel.colIdx].splice(sel.cardIdx);
      const rem = next.tableau[sel.colIdx];
      if (rem.length > 0) rem[rem.length - 1].faceUp = true;
    }
    next.tableau[targetCol].push(...moving);
    setGameState(next);
    setSelected(null);
    setScore(s => s + 5);
    setMovesCount(m => m + 1);
    sounds.playMove();
    return true;
  };

  const autoMoveSelection = (sel: Selection): boolean => {
    if (tryMoveToFoundation(sel)) return true;
    for (let c = 0; c < 7; c++) {
      if (tryMoveToTableau(sel, c)) return true;
    }
    return false;
  };

  const handleWasteClick = () => {
    if (gameState.waste.length === 0) return;
    if (selected?.source === 'waste') {
      if (!autoMoveSelection({ source: 'waste' })) {
        setSelected(null);
        sounds.playInvalid();
      }
      return;
    }
    setSelected({ source: 'waste' });
    sounds.playClick();
  };

  const handleTableauCardClick = (colIdx: number, cardIdx: number) => {
    const col = gameState.tableau[colIdx];
    const card = col[cardIdx];
    if (!card) return;

    if (!card.faceUp) {
      if (cardIdx === col.length - 1) {
        pushHistory(gameState);
        const next = cloneState(gameState);
        next.tableau[colIdx][cardIdx].faceUp = true;
        setGameState(next);
        setScore(s => s + 5);
        sounds.playCardFlip();
      }
      return;
    }

    // If something is already selected, try placing it onto this column first
    if (selected) {
      const sameCard =
        selected.source === 'tableau' && selected.colIdx === colIdx && selected.cardIdx === cardIdx;
      if (sameCard) {
        // Second tap on same card -> smart auto-move!
        if (!autoMoveSelection(selected)) {
          setSelected(null);
          sounds.playInvalid();
        }
        return;
      }
      if (tryMoveToTableau(selected, colIdx)) return;
    }

    // Otherwise select this face-up card (and its sub-stack)
    setSelected({ source: 'tableau', colIdx, cardIdx });
    sounds.playClick();
  };

  const handleEmptyColClick = (colIdx: number) => {
    if (!selected) return;
    if (!tryMoveToTableau(selected, colIdx)) {
      setSelected(null);
      sounds.playInvalid();
    }
  };

  const handleFoundationClick = (suit: Suit) => {
    if (!selected) return;
    if (!tryMoveToFoundation(selected, suit)) {
      setSelected(null);
      sounds.playInvalid();
    }
  };

  // Auto-Complete is ONLY allowed when stock & waste are empty AND every tableau card is face-up!
  const canAutoComplete =
    gameState.stock.length === 0 &&
    gameState.waste.length === 0 &&
    gameState.tableau.every(col => col.every(c => c.faceUp)) &&
    !isWon;

  const handleAutoComplete = () => {
    if (!canAutoComplete) return;
    sounds.playVictory();
    setGameState(prev => {
      const nextFound = { ...prev.foundations };
      SUITS.forEach(s => {
        nextFound[s] = RANKS.map((r, i) => ({
          id: `${s}-${r}`,
          suit: s,
          rank: r,
          value: i + 1,
          isRed: s === '♥' || s === '♦',
          faceUp: true,
        }));
      });
      return { stock: [], waste: [], foundations: nextFound, tableau: Array.from({ length: 7 }, () => []) };
    });
    setScore(s => s + 500);
  };

  const maxStackLen = Math.max(5, ...gameState.tableau.map(c => c.length));

  return (
    <div className="flex flex-col items-center justify-start gap-3 max-w-2xl mx-auto w-full select-none">
      {/* Header */}
      <div className="glass-surface rounded-2xl px-3 py-2 flex items-center justify-between w-full flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="text-xs font-bold text-slate-300">
            Score: <span className="text-emerald-400 font-mono">{score}</span>
          </div>
          <div className="text-xs font-bold text-slate-400 font-mono">Moves: {movesCount}</div>
        </div>

        <div className="flex items-center gap-1.5">
          {canAutoComplete && (
            <button
              type="button"
              onClick={handleAutoComplete}
              className="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase cursor-pointer"
            >
              Auto Finish
            </button>
          )}
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="glass-btn px-2.5 py-1 rounded-xl text-xs font-bold text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={() => setDrawThree(d => !d)}
            className="glass-btn px-2.5 py-1 rounded-xl text-slate-200 text-xs font-semibold cursor-pointer"
          >
            {drawThree ? 'Draw 3' : 'Draw 1'}
          </button>
        </div>
      </div>

      {/* Arena Felt */}
      <div className="arena-frame rounded-3xl p-2.5 sm:p-4 w-full flex flex-col gap-3">
        <div className="text-[11px] text-zinc-400 text-center">
          Tap a card to select, then tap a destination (or double-tap to auto-move)
        </div>

        {/* Stock, Waste, and 4 Foundations */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2 w-full">
          <button
            type="button"
            onClick={handleDrawStock}
            className="aspect-[2.5/3.5] rounded-xl bg-gradient-to-br from-indigo-900 to-slate-950 border border-indigo-400/50 flex flex-col items-center justify-center text-indigo-200 font-bold cursor-pointer"
          >
            {gameState.stock.length > 0 ? (
              <span className="text-xs font-mono">{gameState.stock.length}</span>
            ) : (
              <span className="text-slate-400 text-base">↺</span>
            )}
          </button>

          <button
            type="button"
            onClick={handleWasteClick}
            className={`aspect-[2.5/3.5] rounded-xl border bg-black/40 flex items-center justify-center relative cursor-pointer ${
              selected?.source === 'waste' ? 'ring-2 ring-[#ff2a3d] border-[#ff2a3d]' : 'border-white/10'
            }`}
          >
            {gameState.waste.length > 0 && (() => {
              const c = gameState.waste[gameState.waste.length - 1];
              return (
                <div className="w-full h-full rounded-xl bg-white p-1 flex flex-col justify-between">
                  <span className={`text-[10px] sm:text-xs font-black leading-none text-left ${c.isRed ? 'text-rose-600' : 'text-slate-950'}`}>
                    {c.rank}{c.suit}
                  </span>
                  <span className={`text-base sm:text-lg self-center leading-none ${c.isRed ? 'text-rose-600' : 'text-slate-950'}`}>
                    {c.suit}
                  </span>
                </div>
              );
            })()}
          </button>

          <div />

          {SUITS.map(s => {
            const cards = gameState.foundations[s];
            const top = cards[cards.length - 1];
            const isRed = s === '♥' || s === '♦';
            return (
              <button
                key={s}
                type="button"
                onClick={() => handleFoundationClick(s)}
                className="aspect-[2.5/3.5] rounded-xl border border-white/15 bg-black/45 flex items-center justify-center cursor-pointer"
              >
                {top ? (
                  <div className="w-full h-full rounded-xl bg-white p-1 flex flex-col justify-between">
                    <span className={`text-[10px] sm:text-xs font-black leading-none text-left ${isRed ? 'text-rose-600' : 'text-slate-950'}`}>
                      {top.rank}{top.suit}
                    </span>
                    <span className={`text-base sm:text-lg self-center leading-none ${isRed ? 'text-rose-600' : 'text-slate-950'}`}>
                      {top.suit}
                    </span>
                  </div>
                ) : (
                  <span className={`font-bold text-base opacity-40 ${isRed ? 'text-rose-400' : 'text-slate-400'}`}>{s}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* 7 Tableau Columns */}
        <div
          className="grid grid-cols-7 gap-1 sm:gap-2 w-full"
          style={{ minHeight: `${Math.max(240, maxStackLen * 22 + 86)}px` }}
        >
          {gameState.tableau.map((col, colIdx) => (
            <div
              key={colIdx}
              onClick={() => {
                if (col.length === 0) handleEmptyColClick(colIdx);
              }}
              className="relative rounded-xl border border-dashed border-white/10 min-h-[120px] cursor-pointer"
            >
              {col.map((card, cardIdx) => {
                const isSelected =
                  selected?.source === 'tableau' &&
                  selected.colIdx === colIdx &&
                  cardIdx >= selected.cardIdx;
                return (
                  <div
                    key={card.id}
                    onClick={e => {
                      e.stopPropagation();
                      handleTableauCardClick(colIdx, cardIdx);
                    }}
                    style={{ top: `${cardIdx * 21}px` }}
                    className={`absolute inset-x-0 aspect-[2.5/3.5] rounded-lg border shadow-md flex flex-col justify-between p-1 cursor-pointer transition-transform ${
                      card.faceUp
                        ? isSelected
                          ? 'bg-amber-50 border-[#ff2a3d] ring-2 ring-[#ff2a3d] z-20'
                          : 'bg-white border-slate-300'
                        : 'bg-gradient-to-br from-indigo-800 to-slate-950 border-indigo-500/60 items-center justify-center'
                    }`}
                  >
                    {card.faceUp ? (
                      <>
                        <div className={`text-[10px] sm:text-xs font-black leading-none flex items-center justify-between ${card.isRed ? 'text-rose-600' : 'text-slate-950'}`}>
                          <span>{card.rank}</span>
                          <span>{card.suit}</span>
                        </div>
                        <span className={`text-sm sm:text-base self-center leading-none ${card.isRed ? 'text-rose-600' : 'text-slate-950'}`}>
                          {card.suit}
                        </span>
                      </>
                    ) : (
                      <div className="w-3 h-3 rounded-sm rotate-45 border border-indigo-400/40" />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
