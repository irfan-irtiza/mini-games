import React, { useState, useEffect } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Layers, RotateCcw } from 'lucide-react';

type Suit = '♠' | '♥' | '♦' | '♣';
interface PeakCard {
  id: string;
  suit: Suit;
  rank: number; // 1..13
  row: number; // 0..3
  col: number; // position index in layout
  removed: boolean;
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANK_LABEL: Record<number, string> = {
  1: 'A', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7',
  8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K',
};

// Standard 28-card TriPeaks layout coordinates (x in 0..9 half-steps, row 0..3)
const LAYOUT: Array<{ row: number; x: number; coveredBy: number[] }> = [
  // Row 0: 3 peaks (indices 0,1,2)
  { row: 0, x: 1.5, coveredBy: [3, 4] },
  { row: 0, x: 4.5, coveredBy: [5, 6] },
  { row: 0, x: 7.5, coveredBy: [7, 8] },
  // Row 1: 6 cards (indices 3..8)
  { row: 1, x: 1.0, coveredBy: [9, 10] },
  { row: 1, x: 2.0, coveredBy: [10, 11] },
  { row: 1, x: 4.0, coveredBy: [12, 13] },
  { row: 1, x: 5.0, coveredBy: [13, 14] },
  { row: 1, x: 7.0, coveredBy: [15, 16] },
  { row: 1, x: 8.0, coveredBy: [16, 17] },
  // Row 2: 9 cards (indices 9..17)
  { row: 2, x: 0.5, coveredBy: [18, 19] },
  { row: 2, x: 1.5, coveredBy: [19, 20] },
  { row: 2, x: 2.5, coveredBy: [20, 21] },
  { row: 2, x: 3.5, coveredBy: [21, 22] },
  { row: 2, x: 4.5, coveredBy: [22, 23] },
  { row: 2, x: 5.5, coveredBy: [23, 24] },
  { row: 2, x: 6.5, coveredBy: [24, 25] },
  { row: 2, x: 7.5, coveredBy: [25, 26] },
  { row: 2, x: 8.5, coveredBy: [26, 27] },
  // Row 3: 10 base cards (indices 18..27)
  ...Array.from({ length: 10 }, (_, i) => ({ row: 3, x: i, coveredBy: [] })),
];

const isAdjacentRank = (a: number, b: number) => {
  const diff = Math.abs(a - b);
  return diff === 1 || diff === 12; // A wraps with K
};

export const TriPeaksSolitaire: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [tableau, setTableau] = useState<PeakCard[]>([]);
  const [stock, setStock] = useState<PeakCard[]>([]);
  const [waste, setWaste] = useState<PeakCard | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [ended, setEnded] = useState(false);

  const initGame = () => {
    const deck: PeakCard[] = [];
    for (const suit of SUITS) {
      for (let rank = 1; rank <= 13; rank++) {
        deck.push({ id: `${suit}-${rank}`, suit, rank, row: 0, col: 0, removed: false });
      }
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    const tab = deck.slice(0, 28).map((c, idx) => ({
      ...c,
      row: LAYOUT[idx].row,
      col: idx,
      removed: false,
    }));
    const startWaste = deck[28];
    const restStock = deck.slice(29);

    setTableau(tab);
    setWaste(startWaste);
    setStock(restStock);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setEnded(false);
    onScoreUpdate?.(0);
    sounds.playCardFlip();
  };

  useEffect(() => {
    initGame();
  }, []);

  const isCardOpen = (idx: number, cards: PeakCard[]) => {
    if (cards[idx].removed) return false;
    return LAYOUT[idx].coveredBy.every(childIdx => cards[childIdx].removed);
  };

  const checkStuckOrWin = (nextTab: PeakCard[], nextStock: PeakCard[], nextWaste: PeakCard | null, nextScore: number, nextBest: number) => {
    const remaining = nextTab.filter(c => !c.removed).length;
    if (remaining === 0) {
      const bonus = nextStock.length * 50;
      const finalScore = nextScore + bonus;
      setScore(finalScore);
      setEnded(true);
      sounds.playVictory();
      onGameOver({
        score: finalScore,
        reason: `Cleared all 3 peaks with ${nextStock.length} stock cards to spare (Max Streak: ${nextBest}×)!`,
        stats: [
          { label: 'Max Streak', value: `${nextBest}×` },
          { label: 'Stock Bonus', value: `+${bonus}` },
        ],
      });
      return;
    }

    if (nextStock.length === 0 && nextWaste) {
      const anyPlayable = nextTab.some(
        (c, idx) => isCardOpen(idx, nextTab) && isAdjacentRank(c.rank, nextWaste.rank)
      );
      if (!anyPlayable) {
        setEnded(true);
        sounds.playDefeat();
        onGameOver({
          score: 0,
          reason: `No valid ±1 moves remaining with ${remaining} peak cards left on the table.`,
          stats: [
            { label: 'Cards Cleared', value: `${28 - remaining}/28` },
            { label: 'Best Streak', value: `${nextBest}×` },
          ],
        });
      }
    }
  };

  const handleCardClick = (idx: number) => {
    if (ended || !waste) return;
    if (!isCardOpen(idx, tableau)) return;
    const card = tableau[idx];
    if (!isAdjacentRank(card.rank, waste.rank)) {
      sounds.playInvalid();
      return;
    }

    const nextTab = tableau.map((c, i) => (i === idx ? { ...c, removed: true } : c));
    const nextStreak = streak + 1;
    const nextBest = Math.max(bestStreak, nextStreak);
    const pts = 20 * nextStreak + (LAYOUT[idx].row === 0 ? 150 : 0);
    const nextScore = score + pts;

    setTableau(nextTab);
    setWaste(card);
    setStreak(nextStreak);
    setBestStreak(nextBest);
    setScore(nextScore);
    onScoreUpdate?.(nextScore);
    sounds.playScore();

    checkStuckOrWin(nextTab, stock, card, nextScore, nextBest);
  };

  const drawFromStock = () => {
    if (ended || stock.length === 0) return;
    const drawn = stock[stock.length - 1];
    const nextStock = stock.slice(0, -1);
    setWaste(drawn);
    setStock(nextStock);
    setStreak(0);
    sounds.playCardFlip();
    checkStuckOrWin(tableau, nextStock, drawn, score, bestStreak);
  };

  return (
    <div className="flex flex-col items-center w-full max-w-xl mx-auto select-none gap-3">
      {/* HUD */}
      <div className="w-full flex items-center justify-between px-4 py-2 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div className="text-xs font-bold text-white">
          Score: <span className="font-mono text-amber-400">{score}</span>
        </div>
        <div className="text-xs font-black text-red-400">
          Streak: {streak}×
        </div>
        <button
          onClick={initGame}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#181822] text-slate-300 hover:text-white text-xs font-bold border border-white/10 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Deal
        </button>
      </div>

      {/* Three Peaks Tableau */}
      <div className="relative w-full aspect-[16/10] max-h-[340px] rounded-2xl arena-frame overflow-hidden p-2">
        {tableau.map((card, idx) => {
          if (card.removed) return null;
          const open = isCardOpen(idx, tableau);
          const playable = open && waste && isAdjacentRank(card.rank, waste.rank);
          const isRed = card.suit === '♥' || card.suit === '♦';
          const leftPct = 4 + LAYOUT[idx].x * 9.1;
          const topPct = 6 + LAYOUT[idx].row * 21;

          return (
            <button
              key={card.id}
              onClick={() => handleCardClick(idx)}
              style={{ left: `${leftPct}%`, top: `${topPct}%`, zIndex: LAYOUT[idx].row + 1 }}
              className={`absolute w-[10.5%] aspect-[2/3] rounded-md sm:rounded-lg flex flex-col justify-between p-1 border text-[10px] sm:text-xs font-black transition-all ${
                open
                  ? playable
                    ? 'bg-white border-amber-400 ring-2 ring-amber-400/70 -translate-y-0.5 cursor-pointer shadow-lg'
                    : 'bg-slate-100 border-slate-300 cursor-pointer shadow-md'
                  : 'bg-gradient-to-br from-[#2a0a12] to-[#120408] border-red-900/60 cursor-default'
              } ${open ? (isRed ? 'text-red-600' : 'text-slate-900') : 'text-transparent'}`}
            >
              {open ? (
                <>
                  <span className="leading-none">{RANK_LABEL[card.rank]}</span>
                  <span className="text-center text-xs sm:text-base leading-none">{card.suit}</span>
                </>
              ) : (
                <span className="m-auto text-red-500/40 text-xs">❖</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Stock & Active Waste Card */}
      <div className="flex items-center justify-center gap-6 py-2">
        <button
          onClick={drawFromStock}
          disabled={stock.length === 0 || ended}
          className="flex flex-col items-center justify-center w-16 h-24 rounded-xl bg-gradient-to-br from-[#ff2a3d] to-[#991b1b] border-2 border-red-300/40 shadow-lg hover:scale-105 active:scale-95 disabled:opacity-30 cursor-pointer transition-transform"
        >
          <Layers className="w-5 h-5 text-white mb-1" />
          <span className="text-xs font-black text-white font-mono">{stock.length}</span>
          <span className="text-[9px] uppercase font-bold text-red-100">Stock</span>
        </button>

        {waste && (
          <div className="flex flex-col items-center gap-1">
            <div className="w-16 h-24 rounded-xl bg-white border-2 border-amber-400 shadow-[0_0_20px_rgba(250,204,21,0.3)] p-2 flex flex-col justify-between">
              <div className={`text-sm font-black leading-none ${waste.suit === '♥' || waste.suit === '♦' ? 'text-red-600' : 'text-slate-900'}`}>
                {RANK_LABEL[waste.rank]}
              </div>
              <div className={`text-2xl text-center leading-none ${waste.suit === '♥' || waste.suit === '♦' ? 'text-red-600' : 'text-slate-900'}`}>
                {waste.suit}
              </div>
              <div className={`text-sm font-black text-right leading-none ${waste.suit === '♥' || waste.suit === '♦' ? 'text-red-600' : 'text-slate-900'}`}>
                {RANK_LABEL[waste.rank]}
              </div>
            </div>
            <span className="text-[10px] font-bold uppercase text-amber-300">Match ±1</span>
          </div>
        )}
      </div>
    </div>
  );
};
