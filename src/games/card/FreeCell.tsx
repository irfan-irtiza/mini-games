import React, { useState, useEffect } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { RotateCcw, Sparkles } from 'lucide-react';

type Suit = '♠' | '♥' | '♦' | '♣';
type CardColor = 'red' | 'black';

interface Card {
  id: string;
  suit: Suit;
  rank: number; // 1 (Ace) to 13 (King)
  color: CardColor;
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANK_LABELS: { [r: number]: string } = {
  1: 'A', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7',
  8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K'
};

const createDeck = (): Card[] => {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    const color: CardColor = (suit === '♥' || suit === '♦') ? 'red' : 'black';
    for (let r = 1; r <= 13; r++) {
      deck.push({ id: `${suit}-${r}`, suit, rank: r, color });
    }
  }
  // Shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
};

export const FreeCell: React.FC<GameProps> = ({ onGameOver }) => {
  const [cascades, setCascades] = useState<Card[][]>([]);
  const [freeCells, setFreeCells] = useState<(Card | null)[]>([null, null, null, null]);
  const [foundations, setFoundations] = useState<{ [suit in Suit]: number }>({
    '♠': 0, '♥': 0, '♦': 0, '♣': 0
  });
  const [selected, setSelected] = useState<{
    type: 'cascade' | 'freecell';
    index: number;
    cardIndex?: number;
  } | null>(null);
  const [moveCount, setMoveCount] = useState(0);
  const [history, setHistory] = useState<any[]>([]);

  const startNewGame = () => {
    const deck = createDeck();
    const newCascades: Card[][] = [[], [], [], [], [], [], [], []];
    deck.forEach((card, i) => {
      newCascades[i % 8].push(card);
    });
    setCascades(newCascades);
    setFreeCells([null, null, null, null]);
    setFoundations({ '♠': 0, '♥': 0, '♦': 0, '♣': 0 });
    setSelected(null);
    setMoveCount(0);
    setHistory([]);
    sounds.playCardFlip();
  };

  useEffect(() => {
    startNewGame();
  }, []);

  const saveStateForUndo = () => {
    setHistory(h => [
      ...h.slice(-15),
      {
        cascades: cascades.map(c => [...c]),
        freeCells: [...freeCells],
        foundations: { ...foundations },
        moveCount,
      }
    ]);
  };

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setCascades(prev.cascades);
    setFreeCells(prev.freeCells);
    setFoundations(prev.foundations);
    setMoveCount(prev.moveCount);
    setSelected(null);
    setHistory(h => h.slice(0, -1));
    sounds.playCardFlip();
  };

  // Check victory
  useEffect(() => {
    const totalInFoundations = Object.values(foundations).reduce((a, b) => a + b, 0);
    if (totalInFoundations === 52) {
      sounds.playVictory();
      onGameOver({ score: Math.max(100, 1000 - moveCount * 8) });
    }
  }, [foundations, moveCount, onGameOver]);

  // Try auto-moving safe cards to foundations (never prematurely buries cards needed for tableau)
  const autoMoveToFoundations = () => {
    let movedAny = false;
    const newCascades = cascades.map(c => [...c]);
    const newFreeCells = [...freeCells];
    const newFoundations = { ...foundations };

    const isSafeAuto = (card: Card): boolean => {
      if (card.rank <= 2) return true;
      const oppSuits: Suit[] = card.color === 'red' ? ['♠', '♣'] : ['♥', '♦'];
      const minOpp = Math.min(newFoundations[oppSuits[0]], newFoundations[oppSuits[1]]);
      return card.rank <= minOpp + 1;
    };

    let loop = true;
    while (loop) {
      loop = false;
      for (let i = 0; i < 4; i++) {
        const card = newFreeCells[i];
        if (card && card.rank === newFoundations[card.suit] + 1 && isSafeAuto(card)) {
          newFoundations[card.suit]++;
          newFreeCells[i] = null;
          loop = true;
          movedAny = true;
        }
      }
      for (let c = 0; c < 8; c++) {
        const col = newCascades[c];
        if (col.length > 0) {
          const card = col[col.length - 1];
          if (card.rank === newFoundations[card.suit] + 1 && isSafeAuto(card)) {
            newFoundations[card.suit]++;
            col.pop();
            loop = true;
            movedAny = true;
          }
        }
      }
    }

    if (movedAny) {
      saveStateForUndo();
      setCascades(newCascades);
      setFreeCells(newFreeCells);
      setFoundations(newFoundations);
      setMoveCount(m => m + 1);
      sounds.playScore();
    } else {
      sounds.playInvalid();
    }
  };

  // Card click / selection
  const handleFreeCellClick = (cellIdx: number) => {
    sounds.playClick();
    if (!selected) {
      if (freeCells[cellIdx]) {
        setSelected({ type: 'freecell', index: cellIdx });
      }
      return;
    }

    if (selected.type === 'freecell' && selected.index === cellIdx) {
      setSelected(null);
      return;
    }

    // Moving TO a freecell (single card only)
    if (freeCells[cellIdx] === null) {
      if (selected.type === 'cascade') {
        const srcCol = cascades[selected.index];
        if (selected.cardIndex !== undefined && selected.cardIndex !== srcCol.length - 1) {
          sounds.playInvalid();
          setSelected(null);
          return;
        }
      }
      saveStateForUndo();
      let movingCard: Card | null = null;
      const newCascades = cascades.map(c => [...c]);
      const newFreeCells = [...freeCells];

      if (selected.type === 'freecell') {
        movingCard = newFreeCells[selected.index];
        newFreeCells[selected.index] = null;
      } else if (selected.type === 'cascade') {
        movingCard = newCascades[selected.index].pop() || null;
      }

      if (movingCard) {
        newFreeCells[cellIdx] = movingCard;
        setCascades(newCascades);
        setFreeCells(newFreeCells);
        setMoveCount(m => m + 1);
        sounds.playCardFlip();
      }
      setSelected(null);
    } else {
      setSelected({ type: 'freecell', index: cellIdx });
    }
  };

  const isAlternatingRun = (col: Card[], startIdx: number): boolean => {
    for (let i = startIdx; i < col.length - 1; i++) {
      if (col[i].color === col[i + 1].color || col[i].rank !== col[i + 1].rank + 1) return false;
    }
    return true;
  };

  const handleCascadeClick = (colIdx: number, clickedCardIdx?: number) => {
    sounds.playClick();
    const col = cascades[colIdx];

    if (!selected) {
      if (col.length > 0) {
        const pickIdx =
          clickedCardIdx !== undefined && isAlternatingRun(col, clickedCardIdx)
            ? clickedCardIdx
            : col.length - 1;
        setSelected({ type: 'cascade', index: colIdx, cardIndex: pickIdx });
      }
      return;
    }

    if (selected.type === 'cascade' && selected.index === colIdx) {
      setSelected(null);
      return;
    }

    let movingCards: Card[] = [];
    if (selected.type === 'freecell') {
      const c = freeCells[selected.index];
      if (c) movingCards = [c];
    } else if (selected.type === 'cascade') {
      const srcCol = cascades[selected.index];
      const start = selected.cardIndex ?? srcCol.length - 1;
      movingCards = srcCol.slice(start);
    }

    if (movingCards.length === 0) {
      setSelected(null);
      return;
    }

    // Standard FreeCell supermove capacity: (emptyFreeCells + 1) * 2^(emptyNonTargetCascades)
    const emptyFC = freeCells.filter(c => c === null).length;
    const emptyCols = cascades.filter((c, i) => c.length === 0 && i !== colIdx).length;
    const maxMovable = (emptyFC + 1) * Math.pow(2, emptyCols);

    const leadCard = movingCards[0];
    const targetCard = col.length > 0 ? col[col.length - 1] : null;
    const isValid =
      movingCards.length <= maxMovable &&
      (!targetCard || (targetCard.color !== leadCard.color && targetCard.rank === leadCard.rank + 1));

    if (isValid) {
      saveStateForUndo();
      const newCascades = cascades.map(c => [...c]);
      const newFreeCells = [...freeCells];

      if (selected.type === 'freecell') {
        newFreeCells[selected.index] = null;
      } else {
        const start = selected.cardIndex ?? newCascades[selected.index].length - 1;
        newCascades[selected.index] = newCascades[selected.index].slice(0, start);
      }

      newCascades[colIdx].push(...movingCards);
      setCascades(newCascades);
      setFreeCells(newFreeCells);
      setMoveCount(m => m + 1);
      sounds.playCardFlip();
    } else {
      sounds.playInvalid();
    }
    setSelected(null);
  };

  const handleFoundationClick = (suit: Suit) => {
    if (!selected) return;
    let movingCard: Card | null = null;
    if (selected.type === 'freecell') {
      movingCard = freeCells[selected.index];
    } else if (selected.type === 'cascade') {
      const srcCol = cascades[selected.index];
      movingCard = srcCol[srcCol.length - 1];
    }

    if (movingCard && movingCard.suit === suit && movingCard.rank === foundations[suit] + 1) {
      saveStateForUndo();
      let newCascades = cascades.map(c => [...c]);
      let newFreeCells = [...freeCells];
      if (selected.type === 'freecell') {
        newFreeCells[selected.index] = null;
      } else {
        newCascades[selected.index].pop();
      }
      setFoundations(f => ({ ...f, [suit]: f[suit] + 1 }));
      setCascades(newCascades);
      setFreeCells(newFreeCells);
      setMoveCount(m => m + 1);
      sounds.playScore();
    }
    setSelected(null);
  };

  return (
    <div className="flex flex-col items-center w-full max-w-2xl mx-auto select-none">
      {/* Top Controls Bar */}
      <div className="w-full flex items-center justify-between px-3 py-2 mb-3 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="text-xs font-bold text-white">Moves: <span className="font-mono text-amber-400">{moveCount}</span></div>
          <button
            onClick={undo}
            disabled={history.length === 0}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-[#18181f] text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Undo
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={autoMoveToFoundations}
            className="flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-lg bg-red-950/60 border border-red-500/40 text-red-300 hover:text-white cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Auto-Stack
          </button>
          <button
            onClick={startNewGame}
            className="px-2.5 py-1 text-xs font-bold rounded-lg bg-red-600 hover:bg-red-500 text-white cursor-pointer"
          >
            New Game
          </button>
        </div>
      </div>

      {/* FreeCells & Foundations Header */}
      <div className="w-full grid grid-cols-8 gap-1.5 sm:gap-2 mb-3">
        {/* 4 Free Cells */}
        {freeCells.map((card, idx) => {
          const isSelected = selected?.type === 'freecell' && selected.index === idx;
          return (
            <div
              key={`fc-${idx}`}
              onClick={() => handleFreeCellClick(idx)}
              className={`aspect-[2/3] rounded-lg flex items-center justify-center font-bold text-xs sm:text-sm cursor-pointer transition-all border ${
                isSelected
                  ? 'border-yellow-400 ring-2 ring-yellow-400 bg-yellow-950/30'
                  : card
                  ? 'bg-slate-900 border-white/20 shadow-md'
                  : 'bg-black/60 border-dashed border-white/15 hover:border-red-500/40'
              }`}
            >
              {card ? (
                <span className={card.color === 'red' ? 'text-red-500' : 'text-slate-100'}>
                  {RANK_LABELS[card.rank]}{card.suit}
                </span>
              ) : (
                <span className="text-[10px] text-slate-600 font-mono">F{idx + 1}</span>
              )}
            </div>
          );
        })}

        {/* 4 Foundations */}
        {SUITS.map(suit => {
          const rank = foundations[suit];
          const color = (suit === '♥' || suit === '♦') ? 'text-red-500' : 'text-slate-100';
          return (
            <div
              key={`fd-${suit}`}
              onClick={() => handleFoundationClick(suit)}
              className="aspect-[2/3] rounded-lg flex flex-col items-center justify-center font-bold text-xs sm:text-sm cursor-pointer transition-all border border-red-500/30 bg-[#0d0d14] hover:border-red-500 shadow-md"
            >
              <span className={`text-sm sm:text-base ${color}`}>{suit}</span>
              <span className="text-[10px] sm:text-xs font-mono text-slate-300">
                {rank > 0 ? RANK_LABELS[rank] : '•'}
              </span>
            </div>
          );
        })}
      </div>

      {/* 8 Cascade Columns */}
      <div className="w-full grid grid-cols-8 gap-1 sm:gap-2 min-h-[360px] pb-8">
        {cascades.map((col, colIdx) => (
          <div
            key={`col-${colIdx}`}
            onClick={() => handleCascadeClick(colIdx)}
            className="flex flex-col items-center min-h-[120px] rounded-lg bg-black/40 border border-white/5 p-0.5 cursor-pointer"
          >
            {col.length === 0 ? (
              <div className="w-full aspect-[2/3] rounded border border-dashed border-white/10 flex items-center justify-center text-[10px] text-slate-600">
                Empty
              </div>
            ) : (
              col.map((card, cardIdx) => {
                const isSelected =
                  selected?.type === 'cascade' &&
                  selected.index === colIdx &&
                  cardIdx >= (selected.cardIndex ?? col.length - 1);
                return (
                  <div
                    key={card.id}
                    onClick={e => {
                      e.stopPropagation();
                      handleCascadeClick(colIdx, cardIdx);
                    }}
                    style={{ marginTop: cardIdx > 0 ? '-30px' : '0px' }}
                    className={`w-full h-[54px] sm:h-[68px] rounded-md flex flex-col justify-between p-1 text-[10px] sm:text-xs font-bold select-none border transition-all ${
                      isSelected
                        ? 'border-yellow-400 ring-2 ring-yellow-400 bg-yellow-950/50 z-20'
                        : 'bg-[#14141c] border-white/15 shadow-md z-10'
                    } ${card.color === 'red' ? 'text-red-500' : 'text-slate-100'}`}
                  >
                    <div className="leading-none flex items-center justify-between">
                      <span>{RANK_LABELS[card.rank]}</span>
                      <span>{card.suit}</span>
                    </div>
                    <div className="text-center text-xs sm:text-sm leading-none opacity-80">{card.suit}</div>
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
