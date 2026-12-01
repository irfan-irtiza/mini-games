import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Swords, RotateCcw, Zap, Layers } from 'lucide-react';

type Suit = '♠' | '♥' | '♦' | '♣';

interface PlayingCard {
  id: string;
  rank: number; // 2..14 (14 = Ace)
  label: string;
  suit: Suit;
  red: boolean;
}

const RANKS: { rank: number; label: string }[] = [
  { rank: 2, label: '2' },
  { rank: 3, label: '3' },
  { rank: 4, label: '4' },
  { rank: 5, label: '5' },
  { rank: 6, label: '6' },
  { rank: 7, label: '7' },
  { rank: 8, label: '8' },
  { rank: 9, label: '9' },
  { rank: 10, label: '10' },
  { rank: 11, label: 'J' },
  { rank: 12, label: 'Q' },
  { rank: 13, label: 'K' },
  { rank: 14, label: 'A' },
];

const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];

function buildShuffledDecks(): [PlayingCard[], PlayingCard[]] {
  const deck: PlayingCard[] = [];
  for (const suit of SUITS) {
    const red = suit === '♥' || suit === '♦';
    for (const r of RANKS) {
      deck.push({ id: `${r.label}${suit}`, rank: r.rank, label: r.label, suit, red });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return [deck.slice(0, 26), deck.slice(26)];
}

const CardFace: React.FC<{ card: PlayingCard | null; winner?: boolean; war?: boolean }> = ({
  card,
  winner,
  war,
}) => {
  if (!card) {
    return (
      <div className="w-24 h-34 sm:w-28 sm:h-40 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] flex items-center justify-center text-[11px] uppercase tracking-widest text-zinc-600 font-semibold">
        Ready
      </div>
    );
  }
  return (
    <div
      className={`relative w-24 h-34 sm:w-28 sm:h-40 rounded-2xl bg-gradient-to-br from-white via-zinc-50 to-zinc-200 p-2.5 flex flex-col justify-between transition-all duration-200 ${
        winner
          ? 'ring-2 ring-emerald-400 shadow-[0_0_26px_rgba(16,185,129,0.45)] scale-105'
          : war
          ? 'ring-2 ring-[#ff2a3d] shadow-[0_0_26px_rgba(255,42,61,0.5)] scale-105'
          : 'ring-1 ring-white/40 shadow-xl'
      }`}
    >
      <div className={`flex flex-col items-start leading-none font-extrabold ${card.red ? 'text-[#dc2626]' : 'text-zinc-950'}`}>
        <span className="text-lg sm:text-xl">{card.label}</span>
        <span className="text-sm">{card.suit}</span>
      </div>
      <div
        className={`self-center text-4xl sm:text-5xl leading-none ${
          card.red ? 'text-[#dc2626]' : 'text-zinc-950'
        }`}
      >
        {card.suit}
      </div>
      <div className={`flex flex-col items-end leading-none font-extrabold rotate-180 ${card.red ? 'text-[#dc2626]' : 'text-zinc-950'}`}>
        <span className="text-lg sm:text-xl">{card.label}</span>
        <span className="text-sm">{card.suit}</span>
      </div>
    </div>
  );
};

export const CardWar: React.FC<GameProps> = ({ mode, players, onGameOver, onScoreUpdate }) => {
  const isPassAndPlay = mode !== 'bot';
  const p1Name = players[0]?.name || 'Player 1';
  const p2Name = isPassAndPlay ? players[1]?.name || 'Player 2' : 'Dealer AI';

  const [blitzMode, setBlitzMode] = useState(true);
  const maxRounds = blitzMode ? 15 : 999;

  const [p1Deck, setP1Deck] = useState<PlayingCard[]>(() => buildShuffledDecks()[0]);
  const [p2Deck, setP2Deck] = useState<PlayingCard[]>(() => buildShuffledDecks()[1]);
  const [p1Card, setP1Card] = useState<PlayingCard | null>(null);
  const [p2Card, setP2Card] = useState<PlayingCard | null>(null);
  const [warPot, setWarPot] = useState<PlayingCard[]>([]);
  const [inWar, setInWar] = useState(false);
  const [round, setRound] = useState(0);
  const [warsWon, setWarsWon] = useState(0);
  const [lastWinner, setLastWinner] = useState<'p1' | 'p2' | 'war' | null>(null);
  const [banner, setBanner] = useState('Press Flip Battle to draw the opening cards');
  const finishedRef = useRef(false);
  const startTimeRef = useRef(Date.now());

  const resetMatch = useCallback((useBlitz: boolean) => {
    sounds.playClick();
    const [d1, d2] = buildShuffledDecks();
    setBlitzMode(useBlitz);
    setP1Deck(d1);
    setP2Deck(d2);
    setP1Card(null);
    setP2Card(null);
    setWarPot([]);
    setInWar(false);
    setRound(0);
    setWarsWon(0);
    setLastWinner(null);
    setBanner('Fresh 52-card deck shuffled — ready for battle');
    finishedRef.current = false;
    startTimeRef.current = Date.now();
  }, []);

  // Ensure initial state uses one shared 52-card split (no duplicate cards!)
  useEffect(() => {
    const [d1, d2] = buildShuffledDecks();
    setP1Deck(d1);
    setP2Deck(d2);
  }, []);

  useEffect(() => {
    onScoreUpdate?.(p1Deck.length * 10);
  }, [p1Deck.length, onScoreUpdate]);

  const finishGame = useCallback(
    (finalP1: number, finalP2: number, finalRounds: number, finalWars: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const elapsed = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      const isDraw = finalP1 === finalP2;
      const p1Wins = finalP1 > finalP2;

      if (p1Wins || isDraw) sounds.playVictory();
      else sounds.playDefeat();

      setTimeout(() => {
        onGameOver({
          isDraw,
          winnerName: isDraw ? undefined : p1Wins ? p1Name : p2Name,
          score: finalP1 * 25 + finalWars * 100,
          timeSeconds: elapsed,
          reason: isDraw
            ? `Equal ${finalP1}-${finalP2} split after ${finalRounds} battles`
            : `${p1Wins ? p1Name : p2Name} dominated with ${Math.max(finalP1, finalP2)} cards!`,
          stats: [
            { label: p1Name, value: `${finalP1} cards` },
            { label: p2Name, value: `${finalP2} cards` },
            { label: 'Battles Fought', value: finalRounds },
            { label: 'Wars Resolved', value: finalWars },
          ],
        });
      }, 650);
    },
    [onGameOver, p1Name, p2Name]
  );

  const handleFlip = useCallback(() => {
    if (finishedRef.current) return;
    if (p1Deck.length === 0 || p2Deck.length === 0) {
      finishGame(p1Deck.length, p2Deck.length, round, warsWon);
      return;
    }

    const d1 = [...p1Deck];
    const d2 = [...p2Deck];
    const pot = [...warPot];

    if (inWar) {
      // Stake up to 3 face-down bounty cards from each side (leaving at least 1 for deciding flip)
      const stake1 = Math.min(3, Math.max(0, d1.length - 1));
      const stake2 = Math.min(3, Math.max(0, d2.length - 1));
      for (let i = 0; i < stake1; i++) pot.push(d1.shift()!);
      for (let i = 0; i < stake2; i++) pot.push(d2.shift()!);
    }

    const c1 = d1.shift();
    const c2 = d2.shift();

    if (!c1 || !c2) {
      finishGame(d1.length, d2.length, round, warsWon);
      return;
    }

    pot.push(c1, c2);
    setP1Card(c1);
    setP2Card(c2);

    if (c1.rank === c2.rank) {
      sounds.playCapture();
      setP1Deck(d1);
      setP2Deck(d2);
      setWarPot(pot);
      setInWar(true);
      setLastWinner('war');
      setBanner(`WAR! ${c1.label} ties ${c2.label} — ${pot.length} cards in pot`);

      if (d1.length === 0 || d2.length === 0) {
        finishGame(d1.length, d2.length, round + 1, warsWon);
      }
      return;
    }

    const nextRound = round + 1;
    const nextWars = inWar ? warsWon + 1 : warsWon;
    setRound(nextRound);
    setWarsWon(nextWars);
    setInWar(false);
    setWarPot([]);

    // Shuffle pot slightly before placing at bottom to prevent infinite deck loops
    const wonCards = Math.random() > 0.5 ? pot : [...pot].reverse();

    if (c1.rank > c2.rank) {
      sounds.playChipClink();
      const updatedP1 = [...d1, ...wonCards];
      setP1Deck(updatedP1);
      setP2Deck(d2);
      setLastWinner('p1');
      setBanner(`${p1Name} wins +${wonCards.length} cards (${c1.label}${c1.suit} beats ${c2.label}${c2.suit})`);
      if (d2.length === 0 || nextRound >= maxRounds) {
        finishGame(updatedP1.length, d2.length, nextRound, nextWars);
      }
    } else {
      sounds.playCardFlip();
      const updatedP2 = [...d2, ...wonCards];
      setP1Deck(d1);
      setP2Deck(updatedP2);
      setLastWinner('p2');
      setBanner(`${p2Name} wins +${wonCards.length} cards (${c2.label}${c2.suit} beats ${c1.label}${c1.suit})`);
      if (d1.length === 0 || nextRound >= maxRounds) {
        finishGame(d1.length, updatedP2.length, nextRound, nextWars);
      }
    }
  }, [p1Deck, p2Deck, warPot, inWar, round, warsWon, maxRounds, p1Name, p2Name, finishGame]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleFlip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleFlip]);

  const p1Pct = Math.round((p1Deck.length / 52) * 100);

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col gap-3.5 select-none">
      {/* Mode Selector + Round Counter */}
      <div className="glass-surface rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => resetMatch(true)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
              blitzMode ? 'glass-chip-active text-white' : 'glass-chip text-zinc-400'
            }`}
          >
            <Zap className="w-3 h-3" />
            15-Round Blitz
          </button>
          <button
            type="button"
            onClick={() => resetMatch(false)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
              !blitzMode ? 'glass-chip-active text-white' : 'glass-chip text-zinc-400'
            }`}
          >
            <Layers className="w-3 h-3" />
            Full 52
          </button>
        </div>

        <div className="text-right">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Round</div>
          <div className="text-sm font-extrabold text-white font-mono">
            {round}
            {blitzMode ? <span className="text-zinc-500"> / 15</span> : ''}
          </div>
        </div>
      </div>

      {/* Arena Table */}
      <div className="arena-frame rounded-3xl p-4 sm:p-6 flex flex-col gap-5">
        {/* Deck Control Bar */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-emerald-400">
              {p1Name}: {p1Deck.length}
            </span>
            <span className="text-zinc-500 text-[10px] uppercase tracking-widest">Deck Control</span>
            <span className="text-[#ff2a3d]">
              {p2Name}: {p2Deck.length}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden flex">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${p1Pct}%` }}
            />
            <div
              className="h-full bg-gradient-to-r from-[#ff2a3d] to-rose-700 transition-all duration-300"
              style={{ width: `${100 - p1Pct}%` }}
            />
          </div>
        </div>

        {/* Battle Mat */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2">
          {/* Player 1 Side */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              {p1Name}
            </span>
            <CardFace card={p1Card} winner={lastWinner === 'p1'} war={inWar} />
          </div>

          {/* Center Clash / Pot */}
          <div className="flex flex-col items-center justify-center gap-2 px-1">
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center border ${
                inWar
                  ? 'bg-[#ff2a3d]/25 border-[#ff2a3d] text-[#ff2a3d] animate-pulse'
                  : 'bg-white/5 border-white/15 text-zinc-400'
              }`}
            >
              <Swords className="w-5 h-5" />
            </div>
            {warPot.length > 0 && (
              <div className="px-2 py-0.5 rounded-full bg-[#ff2a3d] text-white text-[10px] font-extrabold tracking-wider">
                POT {warPot.length}
              </div>
            )}
          </div>

          {/* Opponent Side */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              {p2Name}
            </span>
            <CardFace card={p2Card} winner={lastWinner === 'p2'} war={inWar} />
          </div>
        </div>

        {/* Status Banner */}
        <div
          className={`text-center text-xs font-semibold px-3 py-2 rounded-xl border ${
            inWar
              ? 'bg-[#ff2a3d]/15 border-[#ff2a3d]/40 text-[#ff6b78]'
              : 'bg-white/[0.04] border-white/10 text-zinc-300'
          }`}
        >
          {banner}
        </div>
      </div>

      {/* Primary Action Controls */}
      <div className="flex gap-2.5">
        <button
          type="button"
          onClick={handleFlip}
          className="flex-1 glass-btn-crimson py-3.5 px-5 rounded-2xl text-sm font-extrabold uppercase tracking-wider text-white flex items-center justify-center gap-2 shadow-lg"
        >
          <Swords className="w-4 h-4" />
          {inWar ? 'Resolve War (3 Cards Down)' : 'Flip Battle'}
        </button>
        <button
          type="button"
          onClick={() => resetMatch(blitzMode)}
          aria-label="New Deal"
          className="glass-btn px-4 rounded-2xl text-zinc-300 flex items-center justify-center"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
