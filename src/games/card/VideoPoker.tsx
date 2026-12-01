import React, { useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

type Suit = '♠' | '♥' | '♦' | '♣';
interface Card {
  rank: number; // 2..14
  suit: Suit;
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANK_TEXT: Record<number, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
  11: 'J', 12: 'Q', 13: 'K', 14: 'A',
};

const PAYOUTS = [
  { name: 'Royal Flush', mult: 250 },
  { name: 'Straight Flush', mult: 50 },
  { name: 'Four of a Kind', mult: 25 },
  { name: 'Full House', mult: 9 },
  { name: 'Flush', mult: 6 },
  { name: 'Straight', mult: 4 },
  { name: 'Three of a Kind', mult: 3 },
  { name: 'Two Pair', mult: 2 },
  { name: 'Jacks or Better', mult: 1 },
];

const buildDeck = (): Card[] => {
  const d: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank++) d.push({ rank, suit });
  }
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
};

const evaluateJacksOrBetter = (cards: Card[]): { name: string; mult: number } => {
  const ranks = cards.map(c => c.rank).sort((a, b) => b - a);
  const counts: Record<number, number> = {};
  ranks.forEach(r => (counts[r] = (counts[r] || 0) + 1));
  const groups = Object.entries(counts)
    .map(([r, c]) => ({ rank: Number(r), count: c }))
    .sort((a, b) => b.count - a.count || b.rank - a.rank);

  const isFlush = cards.every(c => c.suit === cards[0].suit);
  const uniq = [...new Set(ranks)];
  const isStraight =
    uniq.length === 5 &&
    (uniq[0] - uniq[4] === 4 || (uniq[0] === 14 && uniq[1] === 5 && uniq[4] === 2));

  if (isFlush && isStraight) {
    if (uniq[0] === 14 && uniq[1] === 13) return { name: 'Royal Flush', mult: 250 };
    return { name: 'Straight Flush', mult: 50 };
  }
  if (groups[0].count === 4) return { name: 'Four of a Kind', mult: 25 };
  if (groups[0].count === 3 && groups[1]?.count === 2) return { name: 'Full House', mult: 9 };
  if (isFlush) return { name: 'Flush', mult: 6 };
  if (isStraight) return { name: 'Straight', mult: 4 };
  if (groups[0].count === 3) return { name: 'Three of a Kind', mult: 3 };
  if (groups[0].count === 2 && groups[1]?.count === 2) return { name: 'Two Pair', mult: 2 };
  if (groups[0].count === 2 && groups[0].rank >= 11) return { name: 'Jacks or Better', mult: 1 };
  return { name: 'No Win', mult: 0 };
};

export const VideoPoker: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [credits, setCredits] = useState(500);
  const [bet, setBet] = useState(25);
  const [hand, setHand] = useState<Card[]>([]);
  const [deck, setDeck] = useState<Card[]>([]);
  const [held, setHeld] = useState<boolean[]>([false, false, false, false, false]);
  const [phase, setPhase] = useState<'bet' | 'hold'>('bet');
  const [lastResult, setLastResult] = useState<string>('Place bet & press DEAL to begin!');
  const [activeWinName, setActiveWinName] = useState<string>('');
  const [handsPlayed, setHandsPlayed] = useState(0);
  const [bestHandName, setBestHandName] = useState('None');
  const [bestMult, setBestMult] = useState(0);

  const TARGET_CREDITS = 1000;

  const handleDeal = () => {
    if (credits < bet) {
      sounds.playInvalid();
      return;
    }
    const d = buildDeck();
    setHand(d.slice(0, 5));
    setDeck(d.slice(5));
    setHeld([false, false, false, false, false]);
    setCredits(c => c - bet);
    setPhase('hold');
    setActiveWinName('');
    setLastResult('Tap cards you want to HOLD, then press DRAW!');
    sounds.playCardFlip();
  };

  const toggleHold = (idx: number) => {
    if (phase !== 'hold') return;
    sounds.playClick();
    setHeld(h => h.map((v, i) => (i === idx ? !v : v)));
  };

  const handleDraw = () => {
    if (phase !== 'hold') return;
    const curDeck = [...deck];
    const nextHand = hand.map((c, idx) => (held[idx] ? c : curDeck.pop()!));
    setHand(nextHand);
    setDeck(curDeck);
    setPhase('bet');
    sounds.playCardFlip();

    const evalRes = evaluateJacksOrBetter(nextHand);
    const payout = evalRes.mult * bet;
    const nextCredits = credits + payout;
    const nextHands = handsPlayed + 1;
    setHandsPlayed(nextHands);

    let nextBestName = bestHandName;
    if (evalRes.mult > bestMult) {
      setBestMult(evalRes.mult);
      setBestHandName(evalRes.name);
      nextBestName = evalRes.name;
    }

    setCredits(nextCredits);
    onScoreUpdate?.(nextCredits);

    if (payout > 0) {
      setActiveWinName(evalRes.name);
      setLastResult(`${evalRes.name} — Won +${payout} credits`);
      sounds.playScore();
    } else {
      setActiveWinName('');
      setLastResult('No qualifying pair (Jacks or Better needed).');
    }

    if (nextCredits >= TARGET_CREDITS) {
      sounds.playVictory();
      onGameOver({
        score: nextCredits,
        reason: `Hit the ${TARGET_CREDITS}-credit casino jackpot with ${evalRes.name}!`,
        stats: [
          { label: 'Hands Played', value: nextHands },
          { label: 'Best Hand', value: nextBestName },
        ],
      });
    } else if (nextCredits < 10) {
      sounds.playDefeat();
      onGameOver({
        score: 0,
        reason: `Bankroll depleted after ${nextHands} hands (Best hand: ${nextBestName}).`,
        stats: [{ label: 'Hands Played', value: nextHands }, { label: 'Best Hand', value: nextBestName }],
      });
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-lg mx-auto select-none gap-3">
      {/* Payout Table */}
      <div className="w-full rounded-2xl bg-[#0b0b11] border border-red-500/30 p-3 grid grid-cols-3 gap-1.5 text-[10px] sm:text-xs">
        {PAYOUTS.map(p => {
          const hit = activeWinName === p.name;
          return (
            <div
              key={p.name}
              className={`flex items-center justify-between px-2 py-1 rounded-lg border ${
                hit
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-black animate-pulse'
                  : 'bg-black/40 border-white/5 text-slate-300'
              }`}
            >
              <span className="truncate pr-1">{p.name}</span>
              <span className="font-mono font-bold text-amber-400">{p.mult * bet}</span>
            </div>
          );
        })}
      </div>

      {/* Credits & Target */}
      <div className="w-full flex items-center justify-between px-4 py-2 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div>
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Credits</span>
          <span className="text-xl font-black font-mono text-emerald-400">{credits}</span>
        </div>
        <div className="text-center">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Jackpot Goal</span>
          <span className="text-sm font-black font-mono text-amber-400">{TARGET_CREDITS}</span>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Wager</span>
          <div className="flex items-center gap-1 mt-0.5">
            {[10, 25, 50].map(amt => (
              <button
                key={amt}
                disabled={phase === 'hold'}
                onClick={() => { sounds.playClick(); setBet(amt); }}
                className={`px-2 py-0.5 rounded text-xs font-bold cursor-pointer ${
                  bet === amt ? 'bg-[#ff2a3d] text-white' : 'bg-[#181822] text-slate-400'
                }`}
              >
                {amt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 5-Card Machine Stage */}
      <div className="w-full rounded-2xl p-4 arena-frame flex flex-col items-center gap-3">
        <div className="text-xs font-bold text-amber-300 text-center">{lastResult}</div>

        <div className="w-full grid grid-cols-5 gap-2">
          {Array.from({ length: 5 }).map((_, idx) => {
            const card = hand[idx];
            const isHeld = held[idx];
            const isRed = card && (card.suit === '♥' || card.suit === '♦');
            return (
              <button
                key={idx}
                onClick={() => toggleHold(idx)}
                className={`flex flex-col items-center gap-1 cursor-pointer transition-transform ${
                  isHeld ? '-translate-y-1.5' : ''
                }`}
              >
                <span
                  className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                    isHeld ? 'bg-amber-400 text-black' : 'bg-transparent text-transparent'
                  }`}
                >
                  HOLD
                </span>
                <div
                  className={`w-full aspect-[2/3] rounded-xl p-1.5 sm:p-2 flex flex-col justify-between border-2 shadow-xl ${
                    card
                      ? isHeld
                        ? 'bg-white border-amber-400 shadow-amber-500/25'
                        : 'bg-white border-slate-300'
                      : 'bg-gradient-to-br from-[#2a0a12] to-[#0e0407] border-red-500/30'
                  }`}
                >
                  {card ? (
                    <>
                      <div className={`text-xs sm:text-sm font-black leading-none ${isRed ? 'text-red-600' : 'text-slate-900'}`}>
                        {RANK_TEXT[card.rank]}
                      </div>
                      <div className={`text-xl sm:text-2xl text-center leading-none ${isRed ? 'text-red-600' : 'text-slate-900'}`}>
                        {card.suit}
                      </div>
                      <div className={`text-xs sm:text-sm font-black text-right leading-none ${isRed ? 'text-red-600' : 'text-slate-900'}`}>
                        {RANK_TEXT[card.rank]}
                      </div>
                    </>
                  ) : (
                    <span className="m-auto text-red-500/40 text-xl font-black">♠</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Deal / Draw Action */}
      <button
        onClick={phase === 'bet' ? handleDeal : handleDraw}
        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#ff2a3d] to-[#dc2626] hover:from-[#e11d48] text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-red-600/35 active:scale-98 cursor-pointer"
      >
        {phase === 'bet' ? `Deal Hand (-${bet} Credits)` : 'Draw Replacement Cards'}
      </button>
    </div>
  );
};
