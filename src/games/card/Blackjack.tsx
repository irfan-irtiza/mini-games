import React, { useState, useEffect, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { storage } from '../../utils/storage';

type Suit = '♠' | '♥' | '♦' | '♣';
type CardRank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

interface Card {
  suit: Suit;
  rank: CardRank;
  value: number;
  hidden?: boolean;
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANKS: CardRank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const createShoe = (): Card[] => {
  const shoe: Card[] = [];
  for (let d = 0; d < 4; d++) {
    for (const s of SUITS) {
      for (const r of RANKS) {
        const val = r === 'A' ? 11 : ['J', 'Q', 'K'].includes(r) ? 10 : parseInt(r, 10);
        shoe.push({ suit: s, rank: r, value: val });
      }
    }
  }
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  return shoe;
};

const calculateScore = (cards: Card[]): { score: number; isSoft: boolean } => {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.hidden) continue;
    if (c.rank === 'A') {
      aces++;
      total += 11;
    } else {
      total += c.value;
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return { score: total, isSoft: aces > 0 };
};

export const Blackjack: React.FC<GameProps> = ({ onGameOver, onScoreUpdate, onTurnChange }) => {
  const [bankroll, setBankroll] = useState<number>(() => {
    const saved = storage.getBankroll();
    return saved < 10 ? 500 : saved;
  });
  const [placedBet, setPlacedBet] = useState<number>(0);
  const [deck, setDeck] = useState<Card[]>(createShoe);
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [dealerHand, setDealerHand] = useState<Card[]>([]);
  const [gameStage, setGameStage] = useState<'betting' | 'playerTurn' | 'dealerTurn' | 'roundOver'>('betting');
  const [gameMessage, setGameMessage] = useState<string>('Select chips and tap Deal');
  const [handsWon, setHandsWon] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    storage.setBankroll(bankroll);
    onScoreUpdate?.(bankroll);
  }, [bankroll, onScoreUpdate]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const startRound = () => {
    if (gameStage !== 'betting') return;
    if (placedBet === 0) {
      sounds.playInvalid();
      setGameMessage('Tap chips to place a wager first');
      return;
    }

    sounds.playCardFlip();
    const currentDeck = deck.length < 24 ? createShoe() : [...deck];
    const pCard1 = currentDeck.pop()!;
    const dCard1 = currentDeck.pop()!;
    const pCard2 = currentDeck.pop()!;
    const dCard2 = { ...currentDeck.pop()!, hidden: true };

    const initialPlayer = [pCard1, pCard2];
    const initialDealer = [dCard1, dCard2];
    setDeck(currentDeck);
    setPlayerHand(initialPlayer);
    setDealerHand(initialDealer);

    const pScore = calculateScore(initialPlayer).score;
    const dScore = calculateScore([dCard1, { ...dCard2, hidden: false }]).score;

    if (pScore === 21) {
      // Lock stage immediately so player cannot click Clear or re-deal during reveal!
      setGameStage('dealerTurn');
      setGameMessage('Natural Blackjack! Revealing dealer...');
      timerRef.current = window.setTimeout(() => {
        const revealed = initialDealer.map(c => ({ ...c, hidden: false }));
        setDealerHand(revealed);
        if (dScore === 21) {
          setBankroll(b => b + placedBet);
          setGameMessage('Both hit Blackjack — Push (bet returned)');
          sounds.playScore();
        } else {
          const winAmount = Math.floor(placedBet * 2.5);
          setBankroll(b => b + winAmount);
          setHandsWon(w => w + 1);
          setGameMessage(`Natural Blackjack! 3:2 Payout (+$${winAmount - placedBet})`);
          sounds.playVictory();
        }
        setGameStage('roundOver');
      }, 450);
      return;
    }

    setGameStage('playerTurn');
    setGameMessage(`Your Turn · Total ${pScore}`);
    onTurnChange?.(`Your Turn (${pScore})`);
  };

  const handleStand = (curPlayerHand = playerHand, betAmount = placedBet, activeDeck = deck) => {
    if (gameStage === 'dealerTurn' || gameStage === 'roundOver') return;
    setGameStage('dealerTurn');
    sounds.playCardFlip();

    const dRevealed: Card[] = dealerHand.map(c => ({ ...c, hidden: false }));
    setDealerHand(dRevealed);
    const pScore = calculateScore(curPlayerHand).score;

    timerRef.current = window.setTimeout(() => {
      const curDealer = [...dRevealed];
      const curDeck = activeDeck.length < 12 ? createShoe() : [...activeDeck];
      let dCalc = calculateScore(curDealer);

      while (dCalc.score < 17 || (dCalc.score === 17 && dCalc.isSoft)) {
        curDealer.push(curDeck.pop()!);
        dCalc = calculateScore(curDealer);
      }

      setDeck(curDeck);
      setDealerHand(curDealer);

      const finalDScore = dCalc.score;
      if (finalDScore > 21) {
        setBankroll(b => b + betAmount * 2);
        setHandsWon(w => w + 1);
        setGameMessage(`Dealer busts (${finalDScore}) — You win +$${betAmount}!`);
        sounds.playScore();
      } else if (pScore > finalDScore) {
        setBankroll(b => b + betAmount * 2);
        setHandsWon(w => w + 1);
        setGameMessage(`You win ${pScore} vs ${finalDScore} (+$${betAmount})`);
        sounds.playScore();
      } else if (pScore < finalDScore) {
        setGameMessage(`Dealer wins ${finalDScore} vs ${pScore}`);
        sounds.playDefeat();
      } else {
        setBankroll(b => b + betAmount);
        setGameMessage(`Push at ${pScore} — wager returned`);
        sounds.playClick();
      }
      setGameStage('roundOver');
    }, 520);
  };

  const handleHit = () => {
    if (gameStage !== 'playerTurn') return;
    sounds.playCardFlip();
    const currentDeck = deck.length < 10 ? createShoe() : [...deck];
    const nextCard = currentDeck.pop()!;
    const newHand = [...playerHand, nextCard];
    setDeck(currentDeck);
    setPlayerHand(newHand);

    const { score } = calculateScore(newHand);
    if (score > 21) {
      sounds.playDefeat();
      setDealerHand(prev => prev.map(c => ({ ...c, hidden: false })));
      setGameMessage(`Bust with ${score} — Dealer wins`);
      setGameStage('roundOver');
    } else if (score === 21) {
      handleStand(newHand, placedBet, currentDeck);
    } else {
      setGameMessage(`Your Turn · Total ${score}`);
      onTurnChange?.(`Your Turn (${score})`);
    }
  };

  const handleDoubleDown = () => {
    if (gameStage !== 'playerTurn' || playerHand.length !== 2 || bankroll < placedBet) {
      sounds.playInvalid();
      return;
    }
    sounds.playChipClink();
    const additional = placedBet;
    const newTotalBet = placedBet * 2;
    setBankroll(b => b - additional);
    setPlacedBet(newTotalBet);

    const currentDeck = deck.length < 10 ? createShoe() : [...deck];
    const newHand = [...playerHand, currentDeck.pop()!];
    setDeck(currentDeck);
    setPlayerHand(newHand);

    const { score } = calculateScore(newHand);
    if (score > 21) {
      sounds.playDefeat();
      setDealerHand(prev => prev.map(c => ({ ...c, hidden: false })));
      setGameMessage(`Bust (${score}) on Double Down`);
      setGameStage('roundOver');
    } else {
      handleStand(newHand, newTotalBet, currentDeck);
    }
  };

  const addBet = (amount: number) => {
    if (bankroll >= amount && gameStage === 'betting') {
      sounds.playChipClink();
      setBankroll(b => b - amount);
      setPlacedBet(p => p + amount);
    } else {
      sounds.playInvalid();
    }
  };

  const clearBet = () => {
    if (placedBet > 0 && gameStage === 'betting') {
      sounds.playClick();
      setBankroll(b => b + placedBet);
      setPlacedBet(0);
    }
  };

  const rebuyChips = () => {
    sounds.playChipClink();
    setBankroll(500);
    setPlacedBet(0);
    setPlayerHand([]);
    setDealerHand([]);
    setGameStage('betting');
    setGameMessage('Rebought $500 stack — place your wager');
  };

  const cashOutSession = () => {
    sounds.playVictory();
    onGameOver({
      winnerName: 'High Roller',
      score: bankroll,
      reason: `Cashed out from the Blackjack table with $${bankroll.toLocaleString()}!`,
      stats: [
        { label: 'Final Bankroll', value: `$${bankroll.toLocaleString()}` },
        { label: 'Hands Won', value: handsWon },
      ],
    });
  };

  const resetRound = () => {
    setPlayerHand([]);
    setDealerHand([]);
    setPlacedBet(0);
    setGameStage('betting');
    setGameMessage(bankroll < 10 ? 'Out of chips — tap Rebuy $500 to keep playing' : 'Place your bet to start');
  };

  const pScoreObj = calculateScore(playerHand);
  const dScoreObj = calculateScore(dealerHand);

  return (
    <div className="flex flex-col items-center gap-3.5 max-w-xl mx-auto w-full select-none">
      {/* Header */}
      <div className="glass-surface rounded-2xl px-3.5 py-2.5 flex items-center justify-between w-full gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">Bankroll</div>
          <div className="text-lg font-black text-emerald-400 font-mono">${bankroll}</div>
        </div>
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">Wager</div>
          <div className="text-lg font-black text-amber-400 font-mono">${placedBet}</div>
        </div>
        <button
          type="button"
          onClick={cashOutSession}
          disabled={gameStage === 'playerTurn' || gameStage === 'dealerTurn'}
          className="glass-btn px-3 py-1.5 rounded-xl text-[11px] font-bold text-zinc-200 disabled:opacity-40 cursor-pointer"
        >
          Cash Out
        </button>
      </div>

      {/* Casino Table */}
      <div className="arena-frame rounded-3xl p-4 w-full flex flex-col items-center gap-4">
        {/* Dealer */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="text-xs text-zinc-400 font-semibold">
            Dealer {dealerHand.length > 0 && !dealerHand.some(c => c.hidden) && `(${dScoreObj.score})`}
          </div>
          <div className="flex gap-2 min-h-[88px] items-center">
            {dealerHand.map((c, i) => (
              <div
                key={i}
                className={`w-14 sm:w-16 h-20 sm:h-24 rounded-xl border-2 flex flex-col justify-between p-1.5 shadow-xl ${
                  c.hidden
                    ? 'bg-gradient-to-br from-rose-950 to-zinc-950 border-[#ff2a3d]/50 items-center justify-center'
                    : 'bg-white border-slate-200'
                }`}
              >
                {c.hidden ? (
                  <div className="w-4 h-4 rotate-45 border-2 border-[#ff2a3d]/60" />
                ) : (
                  <>
                    <div className={`font-black text-xs leading-none ${c.suit === '♥' || c.suit === '♦' ? 'text-rose-600' : 'text-slate-950'}`}>
                      {c.rank}
                    </div>
                    <div className={`text-xl self-center ${c.suit === '♥' || c.suit === '♦' ? 'text-rose-600' : 'text-slate-950'}`}>
                      {c.suit}
                    </div>
                    <div className={`font-black text-xs leading-none self-end ${c.suit === '♥' || c.suit === '♦' ? 'text-rose-600' : 'text-slate-950'}`}>
                      {c.rank}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Status */}
        <div className="text-xs sm:text-sm font-bold text-amber-300 px-3.5 py-1.5 rounded-xl bg-black/55 border border-white/10 text-center">
          {gameMessage}
        </div>

        {/* Player */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="text-xs text-zinc-400 font-semibold">
            You {playerHand.length > 0 && `(${pScoreObj.score})`}
          </div>
          <div className="flex gap-2 min-h-[88px] items-center">
            {playerHand.map((c, i) => (
              <div
                key={i}
                className="w-14 sm:w-16 h-20 sm:h-24 rounded-xl border-2 bg-white border-slate-200 flex flex-col justify-between p-1.5 shadow-xl"
              >
                <div className={`font-black text-xs leading-none ${c.suit === '♥' || c.suit === '♦' ? 'text-rose-600' : 'text-slate-950'}`}>
                  {c.rank}
                </div>
                <div className={`text-xl self-center ${c.suit === '♥' || c.suit === '♦' ? 'text-rose-600' : 'text-slate-950'}`}>
                  {c.suit}
                </div>
                <div className={`font-black text-xs leading-none self-end ${c.suit === '♥' || c.suit === '♦' ? 'text-rose-600' : 'text-slate-950'}`}>
                  {c.rank}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="glass-surface w-full p-3 rounded-2xl flex flex-col gap-2.5">
        {gameStage === 'betting' ? (
          bankroll < 10 && placedBet === 0 ? (
            <button
              type="button"
              onClick={rebuyChips}
              className="w-full py-3 rounded-xl glass-btn-crimson text-white font-extrabold text-xs uppercase tracking-wider cursor-pointer"
            >
              Rebuy $500 Chips
            </button>
          ) : (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-5 gap-1.5">
                {[10, 25, 50, 100].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => addBet(val)}
                    disabled={bankroll < val}
                    className="py-2 rounded-xl glass-btn text-amber-300 font-mono font-extrabold text-xs disabled:opacity-35 cursor-pointer"
                  >
                    ${val}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearBet}
                  disabled={placedBet === 0}
                  className="py-2 rounded-xl glass-btn text-zinc-400 text-xs font-bold disabled:opacity-35 cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <button
                type="button"
                onClick={startRound}
                disabled={placedBet === 0}
                className="w-full py-3 rounded-xl glass-btn-crimson text-white font-extrabold text-xs uppercase tracking-wider disabled:opacity-40 cursor-pointer"
              >
                Deal Cards (${placedBet})
              </button>
            </div>
          )
        ) : gameStage === 'playerTurn' ? (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleHit}
              className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs uppercase cursor-pointer"
            >
              Hit
            </button>
            <button
              type="button"
              onClick={() => handleStand()}
              className="py-3 rounded-xl glass-btn-crimson text-white font-extrabold text-xs uppercase cursor-pointer"
            >
              Stand
            </button>
            <button
              type="button"
              onClick={handleDoubleDown}
              disabled={playerHand.length !== 2 || bankroll < placedBet}
              className="py-3 rounded-xl glass-btn text-amber-300 font-extrabold text-xs uppercase disabled:opacity-35 cursor-pointer"
            >
              Double 2x
            </button>
          </div>
        ) : gameStage === 'dealerTurn' ? (
          <div className="text-center text-xs font-semibold text-zinc-400 py-2">Dealer drawing...</div>
        ) : (
          <button
            type="button"
            onClick={resetRound}
            className="w-full py-3 rounded-xl glass-btn-crimson text-white font-extrabold text-xs uppercase tracking-wider cursor-pointer"
          >
            Play Next Hand
          </button>
        )}
      </div>
    </div>
  );
};
