import React, { useState, useEffect } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

type Suit = '♠' | '♥' | '♦' | '♣';
interface Card {
  rank: number; // 2..14 (14 = Ace)
  suit: Suit;
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const RANK_TEXT: Record<number, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
  11: 'J', 12: 'Q', 13: 'K', 14: 'A',
};

const createShuffledDeck = (): Card[] => {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank++) {
      deck.push({ rank, suit });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
};

// Evaluate best 5-card poker hand out of up to 7 cards
const evaluateFive = (cards: Card[]): { score: number; name: string } => {
  const ranks = cards.map(c => c.rank).sort((a, b) => b - a);
  const counts: Record<number, number> = {};
  ranks.forEach(r => (counts[r] = (counts[r] || 0) + 1));
  const groups = Object.entries(counts)
    .map(([r, c]) => ({ rank: Number(r), count: c }))
    .sort((a, b) => b.count - a.count || b.rank - a.rank);

  const isFlush = cards.every(c => c.suit === cards[0].suit);
  let isStraight = false;
  let straightHigh = ranks[0];
  const uniq = [...new Set(ranks)];
  if (uniq.length === 5) {
    if (uniq[0] - uniq[4] === 4) {
      isStraight = true;
      straightHigh = uniq[0];
    } else if (uniq[0] === 14 && uniq[1] === 5 && uniq[2] === 4 && uniq[3] === 3 && uniq[4] === 2) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  const tie = groups.reduce((acc, g, i) => acc + g.rank * Math.pow(15, 4 - i), 0);

  if (isStraight && isFlush) {
    return {
      score: 8_000_000 + straightHigh,
      name: straightHigh === 14 ? 'Royal Flush' : `Straight Flush (${RANK_TEXT[straightHigh]}-high)`,
    };
  }
  if (groups[0].count === 4) {
    return { score: 7_000_000 + tie, name: `Four of a Kind (${RANK_TEXT[groups[0].rank]}s)` };
  }
  if (groups[0].count === 3 && groups[1]?.count === 2) {
    return { score: 6_000_000 + tie, name: `Full House (${RANK_TEXT[groups[0].rank]}s full of ${RANK_TEXT[groups[1].rank]}s)` };
  }
  if (isFlush) {
    return { score: 5_000_000 + tie, name: `Flush (${RANK_TEXT[ranks[0]]}-high)` };
  }
  if (isStraight) {
    return { score: 4_000_000 + straightHigh, name: `Straight (${RANK_TEXT[straightHigh]}-high)` };
  }
  if (groups[0].count === 3) {
    return { score: 3_000_000 + tie, name: `Three of a Kind (${RANK_TEXT[groups[0].rank]}s)` };
  }
  if (groups[0].count === 2 && groups[1]?.count === 2) {
    return { score: 2_000_000 + tie, name: `Two Pair (${RANK_TEXT[groups[0].rank]}s & ${RANK_TEXT[groups[1].rank]}s)` };
  }
  if (groups[0].count === 2) {
    return { score: 1_000_000 + tie, name: `Pair of ${RANK_TEXT[groups[0].rank]}s` };
  }
  return { score: tie, name: `High Card (${RANK_TEXT[ranks[0]]})` };
};

const evaluateBestHand = (allCards: Card[]): { score: number; name: string } => {
  let best = { score: -1, name: 'High Card' };
  const n = allCards.length;
  if (n < 5) return best;
  for (let a = 0; a < n - 4; a++)
    for (let b = a + 1; b < n - 3; b++)
      for (let c = b + 1; c < n - 2; c++)
        for (let d = c + 1; d < n - 1; d++)
          for (let e = d + 1; e < n; e++) {
            const res = evaluateFive([allCards[a], allCards[b], allCards[c], allCards[d], allCards[e]]);
            if (res.score > best.score) best = res;
          }
  return best;
};

const PlayingCard: React.FC<{ card?: Card; hidden?: boolean }> = ({ card, hidden }) => {
  if (hidden || !card) {
    return (
      <div className="w-12 h-18 sm:w-14 sm:h-20 rounded-xl bg-gradient-to-br from-[#2a0910] to-[#110407] border border-red-500/40 flex items-center justify-center shadow-lg">
        <span className="text-red-500/50 text-lg font-black">♦</span>
      </div>
    );
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <div className="w-12 h-18 sm:w-14 sm:h-20 rounded-xl bg-gradient-to-b from-white to-slate-100 border border-slate-300 p-1.5 flex flex-col justify-between shadow-lg">
      <div className={`text-xs font-black leading-none ${isRed ? 'text-red-600' : 'text-slate-900'}`}>
        {RANK_TEXT[card.rank]}
      </div>
      <div className={`text-xl text-center leading-none ${isRed ? 'text-red-600' : 'text-slate-900'}`}>
        {card.suit}
      </div>
      <div className={`text-xs font-black text-right leading-none ${isRed ? 'text-red-600' : 'text-slate-900'}`}>
        {RANK_TEXT[card.rank]}
      </div>
    </div>
  );
};

export const TexasHoldem: React.FC<GameProps> = ({ players, onGameOver }) => {
  const [pChips, setPChips] = useState(1000);
  const [bChips, setBChips] = useState(1000);
  const [pot, setPot] = useState(0);
  const [deck, setDeck] = useState<Card[]>([]);
  const [pHand, setPHand] = useState<Card[]>([]);
  const [bHand, setBHand] = useState<Card[]>([]);
  const [board, setBoard] = useState<Card[]>([]);
  const [stage, setStage] = useState<'preflop' | 'flop' | 'turn' | 'river' | 'showdown'>('preflop');
  const [handNum, setHandNum] = useState(1);
  const [banner, setBanner] = useState('Welcome to Heads-Up Texas Hold\'em!');
  const [showBotCards, setShowBotCards] = useState(false);

  const p1Name = players[0]?.name || 'Player 1';
  const p2Name = players[1]?.name || 'Shark Bot';

  const startHand = (nextPChips: number, nextBChips: number, nextNum: number) => {
    if (nextBChips <= 0) {
      sounds.playVictory();
      onGameOver({
        winnerId: players[0]?.id,
        winnerName: p1Name,
        score: nextPChips,
        reason: `${p1Name} busted ${p2Name}'s entire stack across ${nextNum - 1} hands!`,
        stats: [{ label: 'Final Stack', value: `$${nextPChips}` }, { label: 'Hands Played', value: nextNum - 1 }],
      });
      return;
    }
    if (nextPChips <= 0) {
      sounds.playDefeat();
      onGameOver({
        winnerId: players[1]?.id || 'bot_1',
        winnerName: p2Name,
        score: 0,
        reason: `${p2Name} claimed all chips at the table after ${nextNum - 1} hands.`,
        stats: [{ label: 'Hands Survived', value: nextNum - 1 }],
      });
      return;
    }

    const d = createShuffledDeck();
    const ante = Math.min(40, nextPChips, nextBChips);
    setDeck(d.slice(4));
    setPHand([d[0], d[1]]);
    setBHand([d[2], d[3]]);
    setBoard([]);
    setPChips(nextPChips - ante);
    setBChips(nextBChips - ante);
    setPot(ante * 2);
    setStage('preflop');
    setShowBotCards(false);
    setHandNum(nextNum);
    setBanner(`Hand #${nextNum} — Antes posted ($${ante} each). Your action!`);
    sounds.playCardFlip();
  };

  useEffect(() => {
    startHand(1000, 1000, 1);
  }, []);

  const resolveShowdown = (finalBoard: Card[], curPot: number, curPChips: number, curBChips: number) => {
    setShowBotCards(true);
    setStage('showdown');
    const pEval = evaluateBestHand([...pHand, ...finalBoard]);
    const bEval = evaluateBestHand([...bHand, ...finalBoard]);

    if (pEval.score > bEval.score) {
      sounds.playScore();
      const updatedP = curPChips + curPot;
      setPChips(updatedP);
      setPot(0);
      setBanner(`${p1Name} wins $${curPot} with ${pEval.name} (beats ${bEval.name})`);
      if (curBChips <= 0) {
        setTimeout(() => {
          sounds.playVictory();
          onGameOver({
            winnerId: players[0]?.id,
            winnerName: p1Name,
            score: updatedP,
            reason: `${p1Name} knocked out ${p2Name} on a winning ${pEval.name}!`,
            stats: [{ label: 'Winning Hand', value: pEval.name }, { label: 'Final Stack', value: `$${updatedP}` }],
          });
        }, 1200);
      }
    } else if (bEval.score > pEval.score) {
      sounds.playDefeat();
      const updatedB = curBChips + curPot;
      setBChips(updatedB);
      setPot(0);
      setBanner(`${p2Name} wins $${curPot} with ${bEval.name} (beats ${pEval.name})`);
      if (curPChips <= 0) {
        setTimeout(() => {
          onGameOver({
            winnerId: players[1]?.id || 'bot_1',
            winnerName: p2Name,
            score: 0,
            reason: `${p2Name} busted your stack with ${bEval.name} vs your ${pEval.name}.`,
            stats: [{ label: 'Bot Hand', value: bEval.name }, { label: 'Your Hand', value: pEval.name }],
          });
        }, 1200);
      }
    } else {
      const half = Math.floor(curPot / 2);
      setPChips(curPChips + half);
      setBChips(curBChips + (curPot - half));
      setPot(0);
      setBanner(`Split Pot — Both hold ${pEval.name}`);
      sounds.playClick();
    }
  };

  const advanceStreet = (addedBet: number) => {
    if (stage === 'showdown') return;
    const actualBet = Math.min(addedBet, pChips, bChips);
    const nextP = pChips - actualBet;
    const nextB = bChips - actualBet;
    const nextPot = pot + actualBet * 2;
    if (actualBet > 0) sounds.playChipClink();

    // Dynamic bot decision on player bet: fold weak hands, call medium, counter-raise strong
    if (actualBet >= 50) {
      const botScore =
        board.length >= 3
          ? evaluateBestHand([...bHand, ...board]).score
          : (bHand[0]?.rank === bHand[1]?.rank ? 1_200_000 : (bHand[0]?.rank || 0) + (bHand[1]?.rank || 0) * 50_000);
      if (botScore < 950_000 && Math.random() < (actualBet >= 100 ? 0.36 : 0.18)) {
        const wonPot = pot + actualBet;
        setPChips(nextP + wonPot);
        setPot(0);
        setStage('showdown');
        setBanner(`${p2Name} folded to your $${actualBet} bet! You scoop $${wonPot}!`);
        sounds.playScore();
        return;
      }
    }

    setPChips(nextP);
    setBChips(nextB);
    setPot(nextPot);

    const curDeck = [...deck];
    if (stage === 'preflop') {
      const flop = curDeck.splice(0, 3);
      setBoard(flop);
      setDeck(curDeck);
      setStage('flop');
      setBanner('Flop dealt! Check, Bet, or Go All-In.');
      sounds.playCardFlip();
    } else if (stage === 'flop') {
      const turnCard = curDeck.splice(0, 1);
      setBoard([...board, ...turnCard]);
      setDeck(curDeck);
      setStage('turn');
      setBanner('Turn card revealed!');
      sounds.playCardFlip();
    } else if (stage === 'turn') {
      const riverCard = curDeck.splice(0, 1);
      setBoard([...board, ...riverCard]);
      setDeck(curDeck);
      setStage('river');
      setBanner('River card down — final betting round!');
      sounds.playCardFlip();
    } else if (stage === 'river') {
      resolveShowdown(board, nextPot, nextP, nextB);
    }
  };

  const handleAllIn = () => {
    if (stage === 'showdown') return;
    const shove = Math.min(pChips, bChips);
    const nextP = pChips - shove;
    const nextB = bChips - shove;
    const nextPot = pot + shove * 2;
    sounds.playChipClink();

    const curDeck = [...deck];
    const needed = 5 - board.length;
    const finalBoard = [...board, ...curDeck.splice(0, needed)];
    setBoard(finalBoard);
    setDeck(curDeck);
    setPChips(nextP);
    setBChips(nextB);
    setPot(nextPot);
    resolveShowdown(finalBoard, nextPot, nextP, nextB);
  };

  const handleFold = () => {
    if (stage === 'showdown') return;
    sounds.playDefeat();
    setBChips(b => b + pot);
    setPot(0);
    setStage('showdown');
    setBanner(`You folded. ${p2Name} claims the $${pot} pot.`);
  };

  const currentPlayerHandLabel =
    board.length >= 3 ? evaluateBestHand([...pHand, ...board]).name : 'Waiting for Flop';

  return (
    <div className="flex flex-col items-center w-full max-w-xl mx-auto select-none gap-3">
      {/* Bankrolls Header */}
      <div className="w-full flex items-center justify-between px-4 py-2.5 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div>
          <div className="text-[10px] font-bold uppercase text-slate-400">{p1Name}</div>
          <div className="text-lg font-black font-mono text-emerald-400">${pChips}</div>
        </div>
        <div className="px-4 py-1.5 rounded-xl bg-red-950/60 border border-red-500/40 text-center">
          <div className="text-[9px] font-black uppercase tracking-widest text-red-400">Table Pot</div>
          <div className="text-lg font-black font-mono text-amber-300">${pot}</div>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-bold uppercase text-slate-400">{p2Name}</div>
          <div className="text-lg font-black font-mono text-cyan-400">${bChips}</div>
        </div>
      </div>

      {/* Poker Table Felt */}
      <div className="w-full rounded-3xl p-4 sm:p-5 bg-gradient-to-b from-[#0b1f18] via-[#071510] to-[#050d0a] border-2 border-red-500/35 shadow-2xl flex flex-col items-center gap-4">
        {/* Bot Hand */}
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{p2Name}'s Cards</span>
          <div className="flex gap-2">
            {bHand.map((c, i) => (
              <PlayingCard key={i} card={c} hidden={!showBotCards} />
            ))}
          </div>
        </div>

        {/* Community Board (5 Slots) */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 py-2 px-3 rounded-2xl bg-black/40 border border-white/10">
          {Array.from({ length: 5 }).map((_, i) =>
            board[i] ? (
              <PlayingCard key={i} card={board[i]} />
            ) : (
              <div
                key={i}
                className="w-12 h-18 sm:w-14 sm:h-20 rounded-xl border border-dashed border-white/15 bg-black/30"
              />
            )
          )}
        </div>

        {/* Banner */}
        <div className="text-xs font-bold text-amber-300 text-center px-3 py-1 rounded-full bg-black/60 border border-white/10">
          {banner}
        </div>

        {/* Player Hand */}
        <div className="flex flex-col items-center gap-1">
          <div className="flex gap-2.5">
            {pHand.map((c, i) => (
              <PlayingCard key={i} card={c} />
            ))}
          </div>
          <span className="text-[11px] font-bold text-emerald-300 mt-1">
            Best Hand: {currentPlayerHandLabel}
          </span>
        </div>
      </div>

      {/* Action Controls */}
      {stage === 'showdown' ? (
        <button
          onClick={() => startHand(pChips, bChips, handNum + 1)}
          disabled={pChips <= 0 || bChips <= 0}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#ff2a3d] to-[#dc2626] hover:from-[#e11d48] text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-red-600/30 disabled:opacity-40 cursor-pointer"
        >
          {pChips <= 0 || bChips <= 0 ? 'Match Complete' : `Deal Next Hand (#${handNum + 1})`}
        </button>
      ) : (
        <div className="w-full grid grid-cols-4 gap-2">
          <button
            onClick={handleFold}
            className="py-2.5 rounded-xl bg-[#181822] hover:bg-slate-800 border border-white/10 text-slate-300 font-bold text-xs uppercase cursor-pointer"
          >
            Fold
          </button>
          <button
            onClick={() => advanceStreet(0)}
            className="py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-black text-xs uppercase cursor-pointer"
          >
            Check
          </button>
          <button
            onClick={() => advanceStreet(100)}
            disabled={pChips < 20 || bChips < 20}
            className="py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-black text-xs uppercase cursor-pointer"
          >
            Bet $100
          </button>
          <button
            onClick={handleAllIn}
            disabled={pChips <= 0 || bChips <= 0}
            className="py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] disabled:opacity-40 text-white font-black text-xs uppercase cursor-pointer shadow-md shadow-red-600/30"
          >
            All-In
          </button>
        </div>
      )}
    </div>
  );
};
