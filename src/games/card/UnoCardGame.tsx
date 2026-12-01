import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Ban, RefreshCw, RotateCw, RotateCcw, Layers, Sparkles, ArrowUpDown, Eye } from 'lucide-react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

type UnoColor = 'red' | 'blue' | 'green' | 'yellow' | 'wild';
type PlayColor = 'red' | 'blue' | 'green' | 'yellow';
type UnoValue =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | 'skip' | 'reverse' | 'draw2'
  | 'wild' | 'wild4';

interface UnoCard {
  id: string;
  color: UnoColor;
  value: UnoValue;
  tilt: number;
}

const PLAY_COLORS: PlayColor[] = ['red', 'blue', 'green', 'yellow'];

const COLOR_HEX: Record<PlayColor, { main: string; deep: string; glow: string; label: string }> = {
  red: { main: '#e11d48', deep: '#881337', glow: 'rgba(225,29,72,0.42)', label: 'Crimson Red' },
  blue: { main: '#2563eb', deep: '#1e3a8a', glow: 'rgba(37,99,235,0.42)', label: 'Sapphire Blue' },
  green: { main: '#16a34a', deep: '#14532d', glow: 'rgba(22,163,74,0.42)', label: 'Emerald Green' },
  yellow: { main: '#eab308', deep: '#854d0e', glow: 'rgba(234,179,8,0.42)', label: 'Solar Gold' },
};

const COLOR_ORDER: Record<UnoColor, number> = { red: 0, blue: 1, green: 2, yellow: 3, wild: 4 };

const cardPoints = (c: UnoCard): number => {
  if (c.color === 'wild') return 50;
  if (c.value === 'skip' || c.value === 'reverse' || c.value === 'draw2') return 20;
  return parseInt(c.value, 10) || 0;
};

const createUnoDeck = (): UnoCard[] => {
  const deck: UnoCard[] = [];
  let id = 1;
  const randTilt = () => Math.round((Math.random() * 14 - 7) * 10) / 10;

  for (const c of PLAY_COLORS) {
    deck.push({ id: `u-${id++}`, color: c, value: '0', tilt: randTilt() });
    for (let i = 1; i <= 9; i++) {
      deck.push({ id: `u-${id++}`, color: c, value: String(i) as UnoValue, tilt: randTilt() });
      deck.push({ id: `u-${id++}`, color: c, value: String(i) as UnoValue, tilt: randTilt() });
    }
    for (let k = 0; k < 2; k++) {
      deck.push({ id: `u-${id++}`, color: c, value: 'skip', tilt: randTilt() });
      deck.push({ id: `u-${id++}`, color: c, value: 'reverse', tilt: randTilt() });
      deck.push({ id: `u-${id++}`, color: c, value: 'draw2', tilt: randTilt() });
    }
  }

  for (let i = 0; i < 4; i++) {
    deck.push({ id: `u-${id++}`, color: 'wild', value: 'wild', tilt: randTilt() });
    deck.push({ id: `u-${id++}`, color: 'wild', value: 'wild4', tilt: randTilt() });
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
};

const shortCornerLabel = (value: UnoValue): string => {
  if (value === 'draw2') return '+2';
  if (value === 'wild4') return '+4';
  if (value === 'wild') return 'W';
  if (value === 'skip') return '⊘';
  if (value === 'reverse') return '⇄';
  return value;
};

interface UnoCardFaceProps {
  card: UnoCard;
  size?: 'sm' | 'md' | 'lg';
  playable?: boolean;
  dimmed?: boolean;
  animateDrop?: boolean;
  onClick?: () => void;
  disabled?: boolean;
}

const UnoCardFace: React.FC<UnoCardFaceProps> = ({
  card,
  size = 'md',
  playable = false,
  dimmed = false,
  animateDrop = false,
  onClick,
  disabled = false,
}) => {
  const isWild = card.color === 'wild';
  const palette = !isWild ? COLOR_HEX[card.color as PlayColor] : null;
  const corner = shortCornerLabel(card.value);

  const dims =
    size === 'lg'
      ? 'w-[86px] h-[128px] sm:w-[100px] sm:h-[148px] rounded-[16px] p-1.5'
      : size === 'sm'
      ? 'w-[54px] h-[82px] rounded-[11px] p-1'
      : 'w-[62px] h-[94px] sm:w-[74px] sm:h-[112px] rounded-[13px] p-1.5';

  const bgStyle: React.CSSProperties = isWild
    ? {
        background: 'radial-gradient(circle at 30% 20%, #27272f 0%, #0f0f15 65%, #050508 100%)',
      }
    : {
        background: `radial-gradient(circle at 28% 18%, ${palette!.main} 0%, ${palette!.deep} 100%)`,
      };

  const renderCenter = () => {
    if (card.value === 'wild') {
      return (
        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full overflow-hidden grid grid-cols-2 grid-rows-2 border-2 border-white shadow-inner rotate-12">
          <div className="bg-[#e11d48]" />
          <div className="bg-[#2563eb]" />
          <div className="bg-[#eab308]" />
          <div className="bg-[#16a34a]" />
        </div>
      );
    }
    if (card.value === 'wild4') {
      return (
        <div className="flex flex-col items-center">
          <div className="relative w-10 h-6 flex items-center justify-center">
            <span className="absolute left-0.5 top-1 w-3.5 h-5 rounded-[3px] bg-[#e11d48] border border-white -rotate-12 shadow" />
            <span className="absolute left-2.5 top-0 w-3.5 h-5 rounded-[3px] bg-[#2563eb] border border-white -rotate-3 shadow" />
            <span className="absolute left-4.5 top-0.5 w-3.5 h-5 rounded-[3px] bg-[#16a34a] border border-white rotate-6 shadow" />
            <span className="absolute left-6 top-1.5 w-3.5 h-5 rounded-[3px] bg-[#eab308] border border-white rotate-12 shadow" />
          </div>
          <span className="text-xs sm:text-sm font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)] mt-0.5">
            +4
          </span>
        </div>
      );
    }
    if (card.value === 'draw2') {
      return (
        <div className="flex flex-col items-center">
          <div className="relative w-7 h-5 flex items-center justify-center">
            <span
              className="absolute left-0.5 top-0.5 w-3.5 h-5 rounded-[3px] border border-white -rotate-12 shadow"
              style={{ backgroundColor: palette?.main }}
            />
            <span
              className="absolute left-3 top-0 w-3.5 h-5 rounded-[3px] border border-white rotate-6 shadow"
              style={{ backgroundColor: palette?.main }}
            />
          </div>
          <span
            className="text-sm sm:text-base font-black leading-none mt-0.5"
            style={{ color: palette?.deep }}
          >
            +2
          </span>
        </div>
      );
    }
    if (card.value === 'skip') {
      return <Ban className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.8]" style={{ color: palette?.main }} />;
    }
    if (card.value === 'reverse') {
      return <RefreshCw className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.8]" style={{ color: palette?.main }} />;
    }
    return (
      <span
        className={`${
          size === 'lg' ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'
        } font-black leading-none tracking-tighter`}
        style={{
          color: palette?.main,
          textShadow: '0 2px 0 rgba(0,0,0,0.18)',
        }}
      >
        {card.value}
      </span>
    );
  };

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      style={bgStyle}
      className={`relative shrink-0 ${dims} border-[2.5px] border-white/95 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.85),inset_0_1px_1px_rgba(255,255,255,0.45)] flex flex-col justify-between select-none overflow-hidden transition-all duration-200 ${
        animateDrop ? 'animate-piece-hop' : ''
      } ${
        playable
          ? 'cursor-pointer -translate-y-2.5 hover:-translate-y-4 active:scale-95 ring-2 ring-white shadow-[0_14px_28px_-4px_rgba(255,255,255,0.28)]'
          : dimmed
          ? 'opacity-45 saturate-75 cursor-not-allowed'
          : ''
      }`}
    >
      {/* Glossy diagonal glass sheen */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(135deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 36%, transparent 55%)',
        }}
      />

      {/* Tilted signature Uno white oval */}
      <div
        className="absolute inset-x-1.5 inset-y-3 rounded-[999px] -rotate-[26deg] pointer-events-none border border-white/30"
        style={{
          background: isWild
            ? 'radial-gradient(circle, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.05) 100%)'
            : 'linear-gradient(160deg, #ffffff 0%, #f1f5f9 100%)',
          boxShadow: isWild ? 'none' : 'inset 0 2px 5px rgba(0,0,0,0.16)',
        }}
      />

      {/* Top-Left Corner Index */}
      <span
        className="relative z-10 text-[11px] sm:text-xs font-black leading-none self-start text-white"
        style={{ textShadow: '0 1.5px 2px rgba(0,0,0,0.65)' }}
      >
        {corner}
      </span>

      {/* Center Emblem */}
      <div className="relative z-10 flex items-center justify-center flex-1">{renderCenter()}</div>

      {/* Bottom-Right Corner Index */}
      <span
        className="relative z-10 text-[11px] sm:text-xs font-black leading-none self-end rotate-180 text-white"
        style={{ textShadow: '0 1.5px 2px rgba(0,0,0,0.65)' }}
      >
        {corner}
      </span>
    </Tag>
  );
};

export const UnoCardGame: React.FC<GameProps> = ({
  mode,
  difficulty,
  players,
  onGameOver,
  onTurnChange,
}) => {
  const activePlayersCount = Math.max(2, Math.min(4, players.length));
  const activePlayers = useMemo(() => players.slice(0, activePlayersCount), [players, activePlayersCount]);

  const [drawPile, setDrawPile] = useState<UnoCard[]>([]);
  const [discardPile, setDiscardPile] = useState<UnoCard[]>([]);
  const [playerHands, setPlayerHands] = useState<UnoCard[][]>(() =>
    Array.from({ length: activePlayersCount }, () => [])
  );
  const [currentTurn, setCurrentTurn] = useState<number>(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [activeColor, setActiveColor] = useState<PlayColor>('red');
  const [showColorPicker, setShowColorPicker] = useState<UnoCard | null>(null);
  const [drawnPlayableCard, setDrawnPlayableCard] = useState<UnoCard | null>(null);
  const [calledUno, setCalledUno] = useState<Record<number, boolean>>({});
  const [winner, setWinner] = useState<number | null>(null);
  const [actionNotice, setActionNotice] = useState<string>('Match started — Match color or symbol!');
  const [passCurtainFor, setPassCurtainFor] = useState<number | null>(null);

  const currentPlayer = activePlayers[currentTurn];
  const isBotTurn = (mode === 'bot' && currentTurn > 0) || Boolean(currentPlayer?.isBot);
  const isPvpLocal = mode !== 'bot' && activePlayers.filter(p => !p.isBot).length > 1;
  const viewingPlayerIdx = isPvpLocal ? currentTurn : 0;

  // Initial Deal
  useEffect(() => {
    const deck = createUnoDeck();
    const hands: UnoCard[][] = Array.from({ length: activePlayersCount }, () => []);
    for (let i = 0; i < 7; i++) {
      for (let p = 0; p < activePlayersCount; p++) {
        const card = deck.pop();
        if (card) hands[p].push(card);
      }
    }
    // Starting card should be a clean number card
    let startCard = deck.pop()!;
    while (startCard.color === 'wild' || startCard.value === 'draw2' || startCard.value === 'skip' || startCard.value === 'reverse') {
      deck.unshift(startCard);
      startCard = deck.pop()!;
    }
    setDrawPile(deck);
    setPlayerHands(hands);
    setDiscardPile([startCard]);
    setActiveColor(startCard.color as PlayColor);
    onTurnChange?.(`${activePlayers[0]?.name}'s Turn`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const topCard = discardPile[discardPile.length - 1];

  const isPlayable = useCallback(
    (card: UnoCard): boolean => {
      if (!topCard) return false;
      if (card.color === 'wild') return true;
      if (card.color === activeColor) return true;
      if (card.value === topCard.value) return true;
      return false;
    },
    [activeColor, topCard]
  );

  const pullFromDeck = useCallback(
    (count: number, deckSnapshot: UnoCard[], discardSnapshot: UnoCard[]) => {
      let curDeck = [...deckSnapshot];
      let curDiscard = [...discardSnapshot];
      const drawn: UnoCard[] = [];

      for (let i = 0; i < count; i++) {
        if (curDeck.length === 0 && curDiscard.length > 1) {
          const recycled = curDiscard.slice(0, -1);
          curDiscard = [curDiscard[curDiscard.length - 1]];
          for (let j = recycled.length - 1; j > 0; j--) {
            const k = Math.floor(Math.random() * (j + 1));
            [recycled[j], recycled[k]] = [recycled[k], recycled[j]];
          }
          curDeck = recycled;
        }
        if (curDeck.length > 0) {
          drawn.push(curDeck.pop()!);
        }
      }
      return { drawn, nextDeck: curDeck, nextDiscard: curDiscard };
    },
    []
  );

  const finishTurnTo = useCallback(
    (nextIdx: number) => {
      setCurrentTurn(nextIdx);
      setDrawnPlayableCard(null);
      onTurnChange?.(`${activePlayers[nextIdx]?.name}'s Turn`);
      if (isPvpLocal && !activePlayers[nextIdx]?.isBot) {
        setPassCurtainFor(nextIdx);
      }
    },
    [activePlayers, isPvpLocal, onTurnChange]
  );

  const playCard = useCallback(
    (card: UnoCard, chosenWildColor?: PlayColor, autoCalledUno = false) => {
      if (winner !== null || !isPlayable(card)) {
        sounds.playInvalid();
        return;
      }

      if (card.color === 'wild' && !chosenWildColor && !isBotTurn) {
        sounds.playClick();
        setShowColorPicker(card);
        return;
      }

      sounds.playCardFlip();
      setShowColorPicker(null);
      setDrawnPlayableCard(null);

      const newHands = playerHands.map(h => [...h]);
      newHands[currentTurn] = newHands[currentTurn].filter(c => c.id !== card.id);
      let nextDeck = [...drawPile];
      let nextDiscard = [...discardPile, card];
      let notice = `${currentPlayer.name} played ${
        card.color === 'wild' ? (card.value === 'wild4' ? 'Wild +4' : 'Wild') : `${card.color.toUpperCase()} ${shortCornerLabel(card.value)}`
      }`;

      // UNO call check (cleanly honors autoCalledUno for bots or button press)
      const didCallUno = autoCalledUno || Boolean(calledUno[currentTurn]);
      if (newHands[currentTurn].length === 1) {
        if (didCallUno) {
          notice = `${currentPlayer.name} shouted UNO! 1 card left!`;
          sounds.playScore();
        } else {
          const pen = pullFromDeck(2, nextDeck, nextDiscard);
          nextDeck = pen.nextDeck;
          nextDiscard = pen.nextDiscard;
          newHands[currentTurn].push(...pen.drawn);
          notice = `${currentPlayer.name} forgot to call UNO — +2 penalty!`;
          sounds.playInvalid();
        }
      }
      setCalledUno(prev => ({ ...prev, [currentTurn]: false }));

      // Victory check
      if (newHands[currentTurn].length === 0) {
        setPlayerHands(newHands);
        setDrawPile(nextDeck);
        setDiscardPile(nextDiscard);
        setWinner(currentTurn);
        sounds.playVictory();

        const totalPoints = newHands.reduce(
          (sum, h) => sum + h.reduce((acc, c) => acc + cardPoints(c), 0),
          0
        );
        onGameOver({
          winnerId: currentPlayer.id,
          winnerName: currentPlayer.name,
          score: Math.max(100, totalPoints),
          reason: `${currentPlayer.name} emptied their hand and scored ${Math.max(100, totalPoints)} UNO points.`,
        });
        return;
      }

      // Color & Action effects
      const nextColor: PlayColor =
        card.color === 'wild' ? chosenWildColor || 'red' : (card.color as PlayColor);
      setActiveColor(nextColor);

      let nextDir = direction;
      let step = 1;

      if (card.value === 'reverse') {
        sounds.playScore();
        nextDir = (direction * -1) as 1 | -1;
        setDirection(nextDir);
        if (activePlayersCount === 2) {
          step = 2;
          notice = `${currentPlayer.name} reversed — plays again!`;
        } else {
          notice = `${currentPlayer.name} reversed turn direction!`;
        }
      } else if (card.value === 'skip') {
        sounds.playScore();
        const skipped = (currentTurn + direction + activePlayersCount) % activePlayersCount;
        step = 2;
        notice = `${activePlayers[skipped].name} was skipped!`;
      } else if (card.value === 'draw2') {
        sounds.playCapture();
        const target = (currentTurn + direction + activePlayersCount) % activePlayersCount;
        const extra = pullFromDeck(2, nextDeck, nextDiscard);
        nextDeck = extra.nextDeck;
        nextDiscard = extra.nextDiscard;
        newHands[target].push(...extra.drawn);
        step = 2;
        notice = `${activePlayers[target].name} draws +2 and loses their turn!`;
      } else if (card.value === 'wild4') {
        sounds.playCapture();
        const target = (currentTurn + direction + activePlayersCount) % activePlayersCount;
        const extra = pullFromDeck(4, nextDeck, nextDiscard);
        nextDeck = extra.nextDeck;
        nextDiscard = extra.nextDiscard;
        newHands[target].push(...extra.drawn);
        step = 2;
        notice = `${activePlayers[target].name} draws +4 • Color set to ${COLOR_HEX[nextColor].label}`;
      } else if (card.value === 'wild') {
        sounds.playScore();
        notice = `${currentPlayer.name} switched color to ${COLOR_HEX[nextColor].label}`;
      }

      setPlayerHands(newHands);
      setDrawPile(nextDeck);
      setDiscardPile(nextDiscard);
      setActionNotice(notice);

      const nextIdx = (currentTurn + step * nextDir + activePlayersCount * 10) % activePlayersCount;
      finishTurnTo(nextIdx);
    },
    [
      activePlayers,
      activePlayersCount,
      calledUno,
      currentPlayer?.id,
      currentPlayer?.name,
      currentTurn,
      direction,
      discardPile,
      drawPile,
      finishTurnTo,
      isBotTurn,
      isPlayable,
      onGameOver,
      playerHands,
      pullFromDeck,
      winner,
    ]
  );

  // Human Draw Card — lets you immediately play the drawn card if playable!
  const handlePlayerDraw = () => {
    if (isBotTurn || winner !== null || drawnPlayableCard) return;
    sounds.playCardFlip();
    const { drawn, nextDeck, nextDiscard } = pullFromDeck(1, drawPile, discardPile);
    if (drawn.length === 0) return;

    const card = drawn[0];
    setDrawPile(nextDeck);
    setDiscardPile(nextDiscard);
    setPlayerHands(prev => {
      const next = prev.map(h => [...h]);
      next[currentTurn].push(card);
      return next;
    });

    if (isPlayable(card)) {
      setDrawnPlayableCard(card);
      setActionNotice('You drew a playable card — play it now or pass!');
    } else {
      setActionNotice(`${currentPlayer.name} drew a card and passed.`);
      const nextIdx = (currentTurn + direction + activePlayersCount * 10) % activePlayersCount;
      finishTurnTo(nextIdx);
    }
  };

  const handlePassAfterDraw = () => {
    if (!drawnPlayableCard) return;
    sounds.playClick();
    setActionNotice(`${currentPlayer.name} kept the drawn card.`);
    const nextIdx = (currentTurn + direction + activePlayersCount * 10) % activePlayersCount;
    finishTurnTo(nextIdx);
  };

  const sortMyHand = () => {
    sounds.playClick();
    setPlayerHands(prev => {
      const next = prev.map(h => [...h]);
      next[viewingPlayerIdx].sort((a, b) => {
        if (COLOR_ORDER[a.color] !== COLOR_ORDER[b.color]) {
          return COLOR_ORDER[a.color] - COLOR_ORDER[b.color];
        }
        return a.value.localeCompare(b.value);
      });
      return next;
    });
  };

  // Smart Bot AI Turn with human-like pacing
  useEffect(() => {
    if (!isBotTurn || winner !== null || !topCard) return;

    const botHand = playerHands[currentTurn] || [];
    const timer = setTimeout(() => {
      const playableCards = botHand.filter(isPlayable);
      if (playableCards.length > 0) {
        // Choose best card: action/non-wild first, save wilds for last
        const sorted = [...playableCards].sort((a, b) => {
          const scoreCard = (c: UnoCard) => {
            if (c.color === 'wild') return c.value === 'wild4' ? 1 : 2;
            if (c.value === 'draw2') return 10;
            if (c.value === 'skip' || c.value === 'reverse') return 8;
            return 5 + (parseInt(c.value, 10) || 0) * 0.1;
          };
          return scoreCard(b) - scoreCard(a);
        });
        const chosen = sorted[0];

        // Pick bot's most frequent remaining color for wilds
        const counts: Record<PlayColor, number> = { red: 0, blue: 0, green: 0, yellow: 0 };
        botHand.forEach(c => {
          if (c.id !== chosen.id && c.color !== 'wild') {
            counts[c.color as PlayColor]++;
          }
        });
        const bestColor = PLAY_COLORS.reduce((best, c) => (counts[c] > counts[best] ? c : best), 'red');
        const autoUno = botHand.length === 2;
        playCard(chosen, bestColor, autoUno);
      } else {
        // Draw 1 card; if playable, bot plays it!
        sounds.playCardFlip();
        const { drawn, nextDeck, nextDiscard } = pullFromDeck(1, drawPile, discardPile);
        if (drawn.length > 0) {
          const card = drawn[0];
          const updatedHand = [...botHand, card];
          setDrawPile(nextDeck);
          setDiscardPile(nextDiscard);
          setPlayerHands(prev => {
            const next = prev.map(h => [...h]);
            next[currentTurn] = updatedHand;
            return next;
          });
          setActionNotice(`${currentPlayer.name} drew a card.`);
        }
        const nextIdx = (currentTurn + direction + activePlayersCount * 10) % activePlayersCount;
        finishTurnTo(nextIdx);
      }
    }, getBotThinkDelay(difficulty || 'medium', 'standard'));

    return () => clearTimeout(timer);
  }, [
    activePlayersCount,
    currentPlayer?.name,
    currentTurn,
    difficulty,
    direction,
    discardPile,
    drawPile,
    finishTurnTo,
    isBotTurn,
    isPlayable,
    playCard,
    playerHands,
    pullFromDeck,
    topCard,
    winner,
  ]);

  const myHand = playerHands[viewingPlayerIdx] || [];
  const hasPlayableInHand = currentTurn === viewingPlayerIdx && !isBotTurn && myHand.some(isPlayable);
  const canShoutUno =
    currentTurn === viewingPlayerIdx && !isBotTurn && myHand.length === 2 && !calledUno[viewingPlayerIdx];
  const colorMeta = COLOR_HEX[activeColor];
  const opponents = activePlayers
    .map((p, idx) => ({ player: p, idx }))
    .filter(({ idx }) => idx !== viewingPlayerIdx);

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-3 select-none">
      {/* Opponents Glass Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full">
        {opponents.map(({ player, idx }) => {
          const count = playerHands[idx]?.length ?? 0;
          const isTurn = currentTurn === idx && winner === null;
          return (
            <div
              key={player.id}
              className={`glass-card rounded-2xl px-3 py-2 flex items-center justify-between gap-2 transition-all ${
                isTurn ? 'ring-1 ring-[#ff2a3d]/70 shadow-[0_0_20px_rgba(255,42,61,0.22)]' : 'opacity-80'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black text-white border border-white/20 shrink-0"
                  style={{ backgroundColor: player.color }}
                >
                  {player.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{player.name}</div>
                  <div className="text-[10px] text-slate-400 font-medium">
                    {isTurn ? (
                      <span className="text-[#ff2a3d] font-bold animate-pulse">Thinking...</span>
                    ) : count === 1 ? (
                      <span className="text-amber-400 font-extrabold">UNO! 1 Card</span>
                    ) : (
                      `${count} cards`
                    )}
                  </div>
                </div>
              </div>

              {/* Miniature Fanned Card Backs */}
              <div className="flex items-center -space-x-2.5 pr-1 shrink-0">
                {Array.from({ length: Math.min(count, 5) }).map((_, i) => (
                  <div
                    key={i}
                    className="w-4 h-6 rounded-[4px] bg-gradient-to-br from-[#231015] to-[#08080c] border border-red-500/50 shadow"
                    style={{ transform: `rotate(${(i - 2) * 5}deg)` }}
                  />
                ))}
                {count > 5 && (
                  <span className="ml-3 text-[10px] font-mono font-bold text-slate-300">+{count - 5}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Studio Tabletop Arena */}
      <div
        className="arena-frame rounded-3xl p-4 sm:p-6 relative overflow-hidden flex flex-col items-center justify-between gap-4"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 45%, ${colorMeta.glow}, rgba(8,8,13,0.94) 68%)`,
        }}
      >
        {/* Top Arena HUD: Active Color + Direction + Notice */}
        <div className="w-full flex items-center justify-between gap-2 flex-wrap">
          <div className="glass-pill px-3 py-1.5 rounded-full flex items-center gap-2 text-[11px] font-bold text-white">
            <span
              className="w-3 h-3 rounded-full border border-white/60 shadow-sm"
              style={{ backgroundColor: colorMeta.main, boxShadow: `0 0 10px ${colorMeta.main}` }}
            />
            <span>{colorMeta.label}</span>
          </div>

          <div className="glass-pill px-3 py-1.5 rounded-full flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
            {direction === 1 ? (
              <RotateCw className="w-3.5 h-3.5 text-[#ff2a3d]" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
            )}
            <span>{direction === 1 ? 'Clockwise' : 'Reverse'}</span>
          </div>
        </div>

        {/* Center Draw Stack & Discard Pile */}
        <div className="flex items-center justify-center gap-6 sm:gap-10 py-2">
          {/* Draw Pile Stack */}
          <button
            type="button"
            onClick={handlePlayerDraw}
            disabled={isBotTurn || winner !== null || Boolean(drawnPlayableCard)}
            className={`relative w-[86px] h-[128px] sm:w-[100px] sm:h-[148px] rounded-[16px] bg-gradient-to-br from-[#1f1016] via-[#0e0a0e] to-[#050508] border-[2.5px] border-white/80 shadow-[0_14px_30px_-6px_rgba(0,0,0,0.92)] flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
              !hasPlayableInHand && currentTurn === viewingPlayerIdx && !isBotTurn && !drawnPlayableCard
                ? 'ring-2 ring-[#ff2a3d] shadow-[0_0_28px_rgba(255,42,61,0.5)] scale-105 animate-pulse'
                : 'hover:scale-105 active:scale-95'
            }`}
          >
            {/* Stacked Deck Depth Edge */}
            <div className="absolute -bottom-1.5 inset-x-1 h-2 rounded-b-xl bg-white/25 -z-10" />
            <div className="w-14 h-20 sm:w-16 sm:h-24 rounded-full bg-gradient-to-br from-[#ff2a3d] to-[#991b1b] -rotate-[24deg] border border-white/40 flex items-center justify-center shadow-inner">
              <span className="font-black text-base sm:text-lg tracking-tight text-white rotate-[24deg] drop-shadow">
                UNO
              </span>
            </div>
            <div className="absolute bottom-2 inset-x-0 flex items-center justify-center gap-1 text-[9px] font-mono font-bold text-slate-300 uppercase">
              <Layers className="w-2.5 h-2.5 text-[#ff2a3d]" />
              <span>{drawPile.length}</span>
            </div>
          </button>

          {/* Discard Pile Stack */}
          <div className="relative w-[86px] h-[128px] sm:w-[100px] sm:h-[148px] flex items-center justify-center">
            {discardPile.slice(-3, -1).map((prevCard, idx) => (
              <div
                key={prevCard.id}
                className="absolute inset-0 pointer-events-none opacity-65"
                style={{
                  transform: `rotate(${prevCard.tilt + (idx === 0 ? -6 : 5)}deg) translateY(2px)`,
                }}
              >
                <UnoCardFace card={prevCard} size="lg" />
              </div>
            ))}
            {topCard && (
              <div
                key={topCard.id}
                className="relative z-10"
                style={{ transform: `rotate(${topCard.tilt * 0.45}deg)` }}
              >
                <UnoCardFace card={topCard} size="lg" animateDrop />
              </div>
            )}
          </div>
        </div>

        {/* Action Banner */}
        <div className="glass-pill px-3.5 py-1.5 rounded-full text-[11px] font-semibold text-slate-100 text-center max-w-full truncate">
          {actionNotice}
        </div>
      </div>

      {/* Drawn Playable Card Quick Choice Bar */}
      {drawnPlayableCard && (
        <div className="glass-surface rounded-2xl p-3 flex items-center justify-between gap-3 animate-scale-up">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-[#ff2a3d] shrink-0" />
            <span className="text-xs font-bold text-white">Drawn card is playable!</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => playCard(drawnPlayableCard)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-b from-[#ff2a3d] to-[#d91e30] text-white font-bold text-xs uppercase tracking-wider shadow-md cursor-pointer"
            >
              Play It
            </button>
            <button
              type="button"
              onClick={handlePassAfterDraw}
              className="px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-slate-200 font-semibold text-xs cursor-pointer"
            >
              Keep &amp; Pass
            </button>
          </div>
        </div>
      )}

      {/* Active Player Controls + Fanned Hand */}
      <div className="glass-surface rounded-3xl p-3.5 sm:p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                currentTurn === viewingPlayerIdx && !isBotTurn
                  ? 'bg-emerald-400 animate-pulse'
                  : 'bg-slate-600'
              }`}
            />
            <span className="text-xs font-extrabold text-white">
              {activePlayers[viewingPlayerIdx]?.name} ({myHand.length})
            </span>
            {currentTurn === viewingPlayerIdx && !isBotTurn && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/35">
                Your Move
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={sortMyHand}
              className="px-2.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
              title="Sort cards by color"
            >
              <ArrowUpDown className="w-3 h-3 text-slate-400" />
              <span>Sort</span>
            </button>

            <button
              type="button"
              onClick={() => {
                sounds.playScore();
                setCalledUno(prev => ({ ...prev, [viewingPlayerIdx]: true }));
                setActionNotice(`${activePlayers[viewingPlayerIdx]?.name} called UNO!`);
              }}
              disabled={!canShoutUno}
              className={`px-4 py-1.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
                canShoutUno
                  ? 'bg-gradient-to-b from-[#ff2a3d] to-[#b91c1c] text-white shadow-[0_0_20px_rgba(255,42,61,0.55)] animate-bounce cursor-pointer'
                  : calledUno[viewingPlayerIdx]
                  ? 'bg-emerald-600/30 border border-emerald-500/50 text-emerald-300'
                  : 'bg-white/[0.04] border border-white/[0.07] text-slate-500 cursor-not-allowed'
              }`}
            >
              {calledUno[viewingPlayerIdx] ? 'UNO Armed' : 'Call UNO!'}
            </button>
          </div>
        </div>

        {/* Interactive Scrollable Card Fan */}
        <div className="flex items-end gap-1.5 sm:gap-2 overflow-x-auto pt-4 pb-2 px-1 scrollbar-none justify-start sm:justify-center">
          {myHand.map(card => {
            const canPlayNow =
              currentTurn === viewingPlayerIdx &&
              !isBotTurn &&
              winner === null &&
              isPlayable(card) &&
              (!drawnPlayableCard || drawnPlayableCard.id === card.id);
            return (
              <UnoCardFace
                key={card.id}
                card={card}
                size="md"
                playable={canPlayNow}
                dimmed={!canPlayNow}
                disabled={!canPlayNow}
                onClick={() => playCard(card)}
              />
            );
          })}
        </div>
      </div>

      {/* Wild Color Picker Glass Modal */}
      {showColorPicker && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-[90] flex items-center justify-center p-4 animate-fade-in">
          <div className="glass-popover rounded-3xl p-6 max-w-xs w-full flex flex-col items-center gap-4 animate-victory-pop">
            <div className="text-center">
              <h3 className="font-black text-lg text-white tracking-tight">Choose Active Color</h3>
              <p className="text-xs text-slate-400 mt-0.5">Select the next suit for the table</p>
            </div>
            <div className="grid grid-cols-2 gap-3 w-full">
              {PLAY_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => playCard(showColorPicker, c)}
                  style={{
                    background: `radial-gradient(circle at 30% 25%, ${COLOR_HEX[c].main}, ${COLOR_HEX[c].deep})`,
                    boxShadow: `0 10px 24px -6px ${COLOR_HEX[c].glow}`,
                  }}
                  className="h-20 rounded-2xl border-2 border-white/80 font-black text-xs uppercase tracking-wider text-white hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                >
                  {COLOR_HEX[c].label.split(' ')[1]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Local Pass-and-Play Privacy Curtain */}
      {passCurtainFor !== null && winner === null && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-xl z-[85] flex items-center justify-center p-4">
          <div className="glass-popover rounded-3xl p-6 max-w-xs w-full text-center flex flex-col items-center gap-4 animate-scale-up">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-white border border-white/25 shadow-lg"
              style={{ backgroundColor: activePlayers[passCurtainFor]?.color || '#ff2a3d' }}
            >
              <Eye className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Pass Device</h3>
              <p className="text-xs text-slate-300 mt-1">
                Hand the screen to{' '}
                <span className="font-bold text-white">{activePlayers[passCurtainFor]?.name}</span> to reveal their hand.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setPassCurtainFor(null);
              }}
              className="w-full py-3 rounded-2xl bg-gradient-to-b from-[#ff2a3d] to-[#d91e30] text-white font-extrabold text-xs uppercase tracking-wider cursor-pointer"
            >
              Reveal My Hand
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
