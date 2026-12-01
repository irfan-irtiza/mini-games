import React, { useState, useEffect, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Coins, Sparkles, RotateCcw } from 'lucide-react';

type Suit = '♠' | '♥' | '♦' | '♣';
type BetSide = 'player' | 'banker' | 'tie';

interface Card {
  rank: number; // 1..13
  label: string;
  suit: Suit;
  red: boolean;
  val: number; // Baccarat value 0..9
}

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
const LABELS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function drawCard(): Card {
  const rank = 1 + Math.floor(Math.random() * 13);
  const suit = SUITS[Math.floor(Math.random() * 4)];
  return {
    rank,
    label: LABELS[rank - 1],
    suit,
    red: suit === '♥' || suit === '♦',
    val: rank >= 10 ? 0 : rank,
  };
}

function handTotal(cards: Card[]): number {
  return cards.reduce((s, c) => s + c.val, 0) % 10;
}

const MiniCard: React.FC<{ card: Card }> = ({ card }) => (
  <div className="w-16 h-24 sm:w-20 sm:h-28 rounded-xl bg-gradient-to-br from-white via-zinc-50 to-zinc-200 p-1.5 flex flex-col justify-between shadow-xl ring-1 ring-white/40 animate-scale-up">
    <div className={`text-xs sm:text-sm font-black leading-none ${card.red ? 'text-red-600' : 'text-zinc-950'}`}>
      {card.label}
      <span className="ml-0.5 text-[11px]">{card.suit}</span>
    </div>
    <div className={`self-center text-2xl sm:text-3xl leading-none ${card.red ? 'text-red-600' : 'text-zinc-950'}`}>
      {card.suit}
    </div>
    <div className={`self-end text-xs sm:text-sm font-black leading-none rotate-180 ${card.red ? 'text-red-600' : 'text-zinc-950'}`}>
      {card.label}
    </div>
  </div>
);

export const BaccaratRoyale: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [bankroll, setBankroll] = useState(1000);
  const [betSide, setBetSide] = useState<BetSide>('player');
  const [wager, setWager] = useState(100);
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [bankerHand, setBankerHand] = useState<Card[]>([]);
  const [history, setHistory] = useState<('P' | 'B' | 'T')[]>([]);
  const [status, setStatus] = useState('Choose Player, Banker, or Tie and tap Deal');
  const [handsPlayed, setHandsPlayed] = useState(0);
  const [wins, setWins] = useState(0);
  const [dealing, setDealing] = useState(false);
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  useEffect(() => {
    onScoreUpdate?.(bankroll);
  }, [bankroll, onScoreUpdate]);

  const dealHand = () => {
    if (dealing || finishedRef.current) return;
    const effectiveBet = Math.min(wager, bankroll);
    if (effectiveBet <= 0) return;

    setDealing(true);
    sounds.playCardFlip();

    const pCards = [drawCard(), drawCard()];
    const bCards = [drawCard(), drawCard()];

    const pInit = handTotal(pCards);
    const bInit = handTotal(bCards);

    // Official Punto Banco third-card tableau
    if (pInit < 8 && bInit < 8) {
      let pThird: Card | null = null;
      if (pInit <= 5) {
        pThird = drawCard();
        pCards.push(pThird);
      }

      if (!pThird) {
        if (bInit <= 5) bCards.push(drawCard());
      } else {
        const pt = pThird.val;
        const bankerDraws =
          bInit <= 2 ||
          (bInit === 3 && pt !== 8) ||
          (bInit === 4 && pt >= 2 && pt <= 7) ||
          (bInit === 5 && pt >= 4 && pt <= 7) ||
          (bInit === 6 && (pt === 6 || pt === 7));
        if (bankerDraws) bCards.push(drawCard());
      }
    }

    setPlayerHand(pCards);
    setBankerHand(bCards);

    const pTot = handTotal(pCards);
    const bTot = handTotal(bCards);
    const outcome: BetSide = pTot > bTot ? 'player' : bTot > pTot ? 'banker' : 'tie';
    const bead: 'P' | 'B' | 'T' = outcome === 'player' ? 'P' : outcome === 'banker' ? 'B' : 'T';

    let delta = -effectiveBet;
    let won = false;
    if (outcome === betSide) {
      won = true;
      if (betSide === 'player') delta = effectiveBet;
      else if (betSide === 'banker') delta = Math.round(effectiveBet * 0.95);
      else delta = effectiveBet * 8;
    } else if (outcome === 'tie' && betSide !== 'tie') {
      // Push on Tie for Player/Banker bets
      delta = 0;
    }

    const nextBankroll = Math.max(0, bankroll + delta);
    const nextHands = handsPlayed + 1;
    const nextWins = wins + (won ? 1 : 0);

    setBankroll(nextBankroll);
    setHandsPlayed(nextHands);
    setWins(nextWins);
    setHistory(prev => [...prev.slice(-11), bead]);

    if (delta > 0) {
      sounds.playChipClink();
      setStatus(`${outcome.toUpperCase()} wins (${pTot} vs ${bTot}) · Won +$${delta}!`);
    } else if (delta === 0) {
      sounds.playClick();
      setStatus(`TIE (${pTot}-${bTot}) · Bet pushed`);
    } else {
      sounds.playMove();
      setStatus(`${outcome.toUpperCase()} takes it (${pTot} vs ${bTot}) · -$${effectiveBet}`);
    }

    window.setTimeout(() => {
      setDealing(false);
      if (nextBankroll >= 2500 || nextBankroll === 0) {
        finishedRef.current = true;
        const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        if (nextBankroll >= 2500) sounds.playVictory();
        else sounds.playDefeat();
        onGameOver({
          winnerName: nextBankroll >= 2500 ? 'VIP High Roller' : undefined,
          score: nextBankroll,
          timeSeconds: elapsed,
          reason:
            nextBankroll >= 2500
              ? `Reached the $2,500 VIP salon goal in ${nextHands} hands!`
              : `Bankroll depleted after ${nextHands} hands at the Baccarat table.`,
          stats: [
            { label: 'Final Bankroll', value: `$${nextBankroll}` },
            { label: 'Hands Dealt', value: nextHands },
            { label: 'Winning Bets', value: nextWins },
          ],
        });
      }
    }, 420);
  };

  const resetTable = () => {
    sounds.playClick();
    finishedRef.current = false;
    setBankroll(1000);
    setPlayerHand([]);
    setBankerHand([]);
    setHistory([]);
    setHandsPlayed(0);
    setWins(0);
    setStatus('Fresh shoe ready — target $2,500 VIP bankroll');
  };

  const pTotal = playerHand.length > 0 ? handTotal(playerHand) : null;
  const bTotal = bankerHand.length > 0 ? handTotal(bankerHand) : null;

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col gap-3.5 select-none">
      {/* Bankroll & Bead Road */}
      <div className="glass-surface rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Bankroll</div>
          <div className="text-xl font-black text-emerald-400 font-mono flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-400" />
            ${bankroll.toLocaleString()}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">
            Target $2,500
          </div>
          <div className="flex items-center gap-1">
            {history.length === 0 ? (
              <span className="text-[10px] text-zinc-500 font-mono">No shoes yet</span>
            ) : (
              history.map((h, i) => (
                <span
                  key={i}
                  className={`w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center ${
                    h === 'P'
                      ? 'bg-sky-500 text-black'
                      : h === 'B'
                      ? 'bg-[#ff2a3d] text-white'
                      : 'bg-emerald-400 text-black'
                  }`}
                >
                  {h}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Velvet Casino Felt */}
      <div className="arena-frame rounded-3xl p-4 sm:p-5 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          {/* Player Zone */}
          <div className="glass-well rounded-2xl p-3 flex flex-col items-center gap-2.5 min-h-[164px]">
            <div className="w-full flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-400">Player</span>
              <span className="text-sm font-black font-mono text-white">{pTotal ?? '—'}</span>
            </div>
            <div className="flex items-center justify-center -space-x-5 pt-1">
              {playerHand.length === 0 ? (
                <div className="w-16 h-24 rounded-xl border border-dashed border-white/15 flex items-center justify-center text-[10px] text-zinc-600 uppercase">
                  Shoe
                </div>
              ) : (
                playerHand.map((c, idx) => <MiniCard key={idx} card={c} />)
              )}
            </div>
          </div>

          {/* Banker Zone */}
          <div className="glass-well rounded-2xl p-3 flex flex-col items-center gap-2.5 min-h-[164px]">
            <div className="w-full flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#ff2a3d]">Banker</span>
              <span className="text-sm font-black font-mono text-white">{bTotal ?? '—'}</span>
            </div>
            <div className="flex items-center justify-center -space-x-5 pt-1">
              {bankerHand.length === 0 ? (
                <div className="w-16 h-24 rounded-xl border border-dashed border-white/15 flex items-center justify-center text-[10px] text-zinc-600 uppercase">
                  Shoe
                </div>
              ) : (
                bankerHand.map((c, idx) => <MiniCard key={idx} card={c} />)
              )}
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="text-center text-xs font-semibold text-zinc-200 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10">
          {status}
        </div>

        {/* Bet Side Selector */}
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'player', label: 'Player', odds: '1:1' },
              { id: 'tie', label: 'Tie', odds: '8:1' },
              { id: 'banker', label: 'Banker', odds: '0.95:1' },
            ] as const
          ).map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                sounds.playClick();
                setBetSide(opt.id);
              }}
              className={`py-2.5 px-2 rounded-xl text-center transition-all cursor-pointer ${
                betSide === opt.id ? 'glass-chip-active text-white' : 'glass-chip text-zinc-300'
              }`}
            >
              <div className="text-xs font-extrabold uppercase">{opt.label}</div>
              <div className="text-[10px] font-mono opacity-80">{opt.odds}</div>
            </button>
          ))}
        </div>

        {/* Chip Denominations */}
        <div className="grid grid-cols-4 gap-2">
          {[25, 100, 250, 500].map(chip => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                sounds.playChipClink();
                setWager(chip);
              }}
              className={`py-2 rounded-xl text-xs font-mono font-extrabold cursor-pointer ${
                wager === chip ? 'glass-btn-crimson text-white' : 'glass-btn text-amber-300'
              }`}
            >
              ${chip}
            </button>
          ))}
        </div>
      </div>

      {/* Deal CTA */}
      <div className="flex gap-2.5">
        <button
          type="button"
          onClick={dealHand}
          disabled={dealing || bankroll <= 0}
          className="flex-1 glass-btn-crimson py-3.5 px-5 rounded-2xl text-sm font-extrabold uppercase tracking-wider text-white flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4" />
          Deal Hand (${Math.min(wager, bankroll)})
        </button>
        <button
          type="button"
          onClick={resetTable}
          aria-label="Reset Bankroll"
          className="glass-btn px-4 rounded-2xl text-zinc-300 flex items-center justify-center"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
