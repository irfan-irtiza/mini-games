import React, { useState, useEffect, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

interface DominoTile {
  id: string;
  a: number;
  b: number;
}

const createDoubleSixSet = (): DominoTile[] => {
  const set: DominoTile[] = [];
  for (let i = 0; i <= 6; i++) {
    for (let j = i; j <= 6; j++) {
      set.push({ id: `${i}-${j}`, a: i, b: j });
    }
  }
  for (let i = set.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [set[i], set[j]] = [set[j], set[i]];
  }
  return set;
};

const PipFace: React.FC<{ val: number; size?: 'sm' | 'md' }> = ({ val, size = 'md' }) => {
  const dot = size === 'sm' ? 'w-1 h-1' : 'w-1.5 h-1.5';
  const map: Record<number, number[]> = {
    0: [],
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const active = map[val] || [];
  return (
    <div className={`grid grid-cols-3 grid-rows-3 place-items-center ${size === 'sm' ? 'w-6 h-6 p-0.5' : 'w-8 h-8 p-1'}`}>
      {Array.from({ length: 9 }).map((_, i) => (
        <span
          key={i}
          className={`${dot} rounded-full ${active.includes(i) ? 'bg-white shadow-[0_0_4px_#fff]' : 'bg-transparent'}`}
        />
      ))}
    </div>
  );
};

export const DominoesClassic: React.FC<GameProps> = ({
  mode = 'bot',
  players,
  onGameOver,
  onTurnChange,
}) => {
  const isPassAndPlay = mode !== 'bot';
  const [pHand, setPHand] = useState<DominoTile[]>([]);
  const [bHand, setBHand] = useState<DominoTile[]>([]);
  const [boneyard, setBoneyard] = useState<DominoTile[]>([]);
  const [chain, setChain] = useState<DominoTile[]>([]);
  const [turn, setTurn] = useState<0 | 1>(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [handoffHidden, setHandoffHidden] = useState(false);
  const [notice, setNotice] = useState('Play any domino tile to open the chain!');
  const [gameOver, setGameOver] = useState(false);

  const p1Name = players[0]?.name || 'Player 1';
  const p2Name = players[1]?.name || (isPassAndPlay ? 'Player 2' : 'AI Bot');

  const initMatch = () => {
    const deck = createDoubleSixSet();
    setPHand(deck.slice(0, 7));
    setBHand(deck.slice(7, 14));
    setBoneyard(deck.slice(14));
    setChain([]);
    setTurn(0);
    setSelectedId(null);
    setNotice(`${p1Name}'s Turn — Click a tile to start the chain`);
    setGameOver(false);
    onTurnChange?.(`${p1Name}'s Turn`);
    sounds.playCardFlip();
  };

  useEffect(() => {
    initMatch();
  }, []);

  const leftEnd = chain.length > 0 ? chain[0].a : null;
  const rightEnd = chain.length > 0 ? chain[chain.length - 1].b : null;

  const canPlayTile = (tile: DominoTile): { left: boolean; right: boolean } => {
    if (chain.length === 0) return { left: true, right: true };
    return {
      left: tile.a === leftEnd || tile.b === leftEnd,
      right: tile.a === rightEnd || tile.b === rightEnd,
    };
  };

  const sumPips = (hand: DominoTile[]) => hand.reduce((acc, t) => acc + t.a + t.b, 0);

  const checkEndOrBlocked = useCallback(
    (nextP: DominoTile[], nextB: DominoTile[], nextBone: DominoTile[], nextChain: DominoTile[]) => {
      if (nextP.length === 0) {
        const oppPips = sumPips(nextB);
        setGameOver(true);
        sounds.playVictory();
        onGameOver({
          winnerId: players[0]?.id,
          winnerName: p1Name,
          score: oppPips * 10 + 100,
          reason: `${p1Name} dominoed by emptying all tiles while ${p2Name} still held ${oppPips} pips!`,
          stats: [
            { label: 'Chain Length', value: `${nextChain.length} tiles` },
            { label: 'Opponent Pips', value: oppPips },
          ],
        });
        return true;
      }
      if (nextB.length === 0) {
        const myPips = sumPips(nextP);
        setGameOver(true);
        sounds.playDefeat();
        onGameOver({
          winnerId: players[1]?.id || 'bot_1',
          winnerName: p2Name,
          score: 0,
          reason: `${p2Name} emptied its hand first, leaving ${p1Name} with ${myPips} pips.`,
          stats: [
            { label: 'Chain Length', value: `${nextChain.length} tiles` },
            { label: 'Your Pips Left', value: myPips },
          ],
        });
        return true;
      }

      if (nextBone.length === 0 && nextChain.length > 0) {
        const l = nextChain[0].a;
        const r = nextChain[nextChain.length - 1].b;
        const pCan = nextP.some(t => t.a === l || t.b === l || t.a === r || t.b === r);
        const bCan = nextB.some(t => t.a === l || t.b === l || t.a === r || t.b === r);
        if (!pCan && !bCan) {
          const pPips = sumPips(nextP);
          const bPips = sumPips(nextB);
          setGameOver(true);
          if (pPips < bPips) {
            sounds.playVictory();
            onGameOver({
              winnerId: players[0]?.id,
              winnerName: p1Name,
              score: (bPips - pPips) * 15 + 50,
              reason: `Board locked! ${p1Name} won by lower pip count (${pPips} vs ${bPips}).`,
              stats: [{ label: `${p1Name} Pips`, value: pPips }, { label: `${p2Name} Pips`, value: bPips }],
            });
          } else if (bPips < pPips) {
            sounds.playDefeat();
            onGameOver({
              winnerId: players[1]?.id || 'bot_1',
              winnerName: p2Name,
              score: 0,
              reason: `Board locked! ${p2Name} won with lower pip count (${bPips} vs ${pPips}).`,
              stats: [{ label: `${p1Name} Pips`, value: pPips }, { label: `${p2Name} Pips`, value: bPips }],
            });
          } else {
            sounds.playScore();
            onGameOver({
              isDraw: true,
              reason: `Board locked in a dead tie — both hands totaled ${pPips} pips!`,
            });
          }
          return true;
        }
      }
      return false;
    },
    [onGameOver, p1Name, p2Name, players]
  );

  const playTileOnSide = (tile: DominoTile, side: 'left' | 'right', isPlayer: boolean) => {
    let oriented: DominoTile = tile;
    let nextChain: DominoTile[];

    if (chain.length === 0) {
      nextChain = [tile];
    } else if (side === 'left') {
      const target = chain[0].a;
      oriented = tile.b === target ? tile : { ...tile, a: tile.b, b: tile.a };
      nextChain = [oriented, ...chain];
    } else {
      const target = chain[chain.length - 1].b;
      oriented = tile.a === target ? tile : { ...tile, a: tile.b, b: tile.a };
      nextChain = [...chain, oriented];
    }

    const nextP = isPlayer ? pHand.filter(t => t.id !== tile.id) : pHand;
    const nextB = !isPlayer ? bHand.filter(t => t.id !== tile.id) : bHand;

    setChain(nextChain);
    setPHand(nextP);
    setBHand(nextB);
    setSelectedId(null);
    sounds.playChipClink();

    if (!checkEndOrBlocked(nextP, nextB, boneyard, nextChain)) {
      const nextTurn: 0 | 1 = isPlayer ? 1 : 0;
      setTurn(nextTurn);
      if (isPassAndPlay) setHandoffHidden(true);
      onTurnChange?.(`${nextTurn === 0 ? p1Name : p2Name}'s Turn`);
      setNotice(
        isPassAndPlay
          ? `${nextTurn === 0 ? p1Name : p2Name}'s Turn`
          : nextTurn === 0
          ? `${p1Name}'s Turn`
          : `${p2Name} is thinking...`
      );
    }
  };

  const activeHumanHand = isPassAndPlay && turn === 1 ? bHand : pHand;
  const activeHumanIsP1 = !(isPassAndPlay && turn === 1);

  const handlePlayerTileClick = (tile: DominoTile) => {
    if (gameOver || (!isPassAndPlay && turn !== 0) || handoffHidden) return;
    const { left, right } = canPlayTile(tile);
    if (!left && !right) {
      sounds.playInvalid();
      return;
    }
    if (chain.length === 0 || (left && !right)) {
      playTileOnSide(tile, 'left', activeHumanIsP1);
    } else if (!left && right) {
      playTileOnSide(tile, 'right', activeHumanIsP1);
    } else {
      setSelectedId(tile.id);
      setNotice('Choose LEFT or RIGHT end to attach this domino');
      sounds.playClick();
    }
  };

  const handlePlayerDrawOrPass = () => {
    if (gameOver || (!isPassAndPlay && turn !== 0) || handoffHidden) return;
    if (boneyard.length > 0) {
      const drawn = boneyard[0];
      const nextBone = boneyard.slice(1);
      if (activeHumanIsP1) {
        const nextP = [...pHand, drawn];
        setBoneyard(nextBone);
        setPHand(nextP);
        sounds.playCardFlip();
        setNotice(`Drew [${drawn.a}|${drawn.b}] from boneyard`);
        checkEndOrBlocked(nextP, bHand, nextBone, chain);
      } else {
        const nextB = [...bHand, drawn];
        setBoneyard(nextBone);
        setBHand(nextB);
        sounds.playCardFlip();
        setNotice(`Drew [${drawn.a}|${drawn.b}] from boneyard`);
        checkEndOrBlocked(pHand, nextB, nextBone, chain);
      }
    } else {
      const nextTurn: 0 | 1 = activeHumanIsP1 ? 1 : 0;
      setTurn(nextTurn);
      if (isPassAndPlay) setHandoffHidden(true);
      const curName = activeHumanIsP1 ? p1Name : p2Name;
      const nextName = nextTurn === 0 ? p1Name : p2Name;
      setNotice(`${curName} passed — ${nextName}'s Turn`);
      onTurnChange?.(`${nextName}'s Turn`);
    }
  };

  // Bot AI Turn (only when mode === 'bot')
  useEffect(() => {
    if (isPassAndPlay || gameOver || turn !== 1) return;
    const timer = setTimeout(() => {
      // Find playable tiles, preferring highest pip sum
      const playable = bHand
        .map(t => ({ tile: t, ...canPlayTile(t) }))
        .filter(x => x.left || x.right)
        .sort((x, y) => y.tile.a + y.tile.b - (x.tile.a + x.tile.b));

      if (playable.length > 0) {
        const pick = playable[0];
        playTileOnSide(pick.tile, pick.left ? 'left' : 'right', false);
      } else if (boneyard.length > 0) {
        const drawn = boneyard[0];
        const nextBone = boneyard.slice(1);
        const nextB = [...bHand, drawn];
        setBoneyard(nextBone);
        setBHand(nextB);
        sounds.playCardFlip();
        setNotice(`${p2Name} drew from the boneyard...`);
        checkEndOrBlocked(pHand, nextB, nextBone, chain);
      } else {
        setTurn(0);
        setNotice(`${p2Name} passed! ${p1Name}'s Turn`);
        onTurnChange?.(`${p1Name}'s Turn`);
      }
    }, getBotThinkDelay('medium', 'standard'));

    return () => clearTimeout(timer);
  }, [turn, bHand, boneyard, chain, gameOver]);

  const playerHasMove = activeHumanHand.some(t => {
    const c = canPlayTile(t);
    return c.left || c.right;
  });

  return (
    <div className="flex flex-col items-center w-full max-w-xl mx-auto select-none gap-3">
      {/* Top Status Bar */}
      <div className="w-full flex items-center justify-between px-4 py-2.5 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div className="text-xs font-bold text-white">
          {p2Name}: <span className="font-mono text-cyan-400">{bHand.length} tiles</span>
        </div>
        <div className="text-[11px] font-bold text-amber-300">{notice}</div>
        <div className="text-xs font-bold text-slate-300">
          Boneyard: <span className="font-mono text-red-400">{boneyard.length}</span>
        </div>
      </div>

      {/* Domino Table Chain */}
      <div className="w-full min-h-[160px] rounded-2xl p-4 arena-frame flex flex-col items-center justify-center gap-3">
        {chain.length === 0 ? (
          <div className="text-xs text-slate-500 font-semibold">Board is clear — play your opening domino!</div>
        ) : (
          <>
            <div className="flex items-center justify-between w-full text-[10px] font-black uppercase tracking-wider text-slate-400">
              <span>Left Open: <strong className="text-red-400 text-xs">{leftEnd}</strong></span>
              <span>Chain ({chain.length})</span>
              <span>Right Open: <strong className="text-cyan-400 text-xs">{rightEnd}</strong></span>
            </div>
            <div className="w-full flex flex-wrap items-center justify-center gap-1.5 py-2">
              {chain.map((tile, idx) => (
                <div
                  key={`${tile.id}-${idx}`}
                  className="flex items-center bg-[#181822] border border-white/20 rounded-lg shadow-md overflow-hidden"
                >
                  <PipFace val={tile.a} size="sm" />
                  <div className="w-px h-5 bg-red-500/40" />
                  <PipFace val={tile.b} size="sm" />
                </div>
              ))}
            </div>
          </>
        )}

        {/* Dual-end selector when tile fits both ends */}
        {selectedId && (
          <div className="flex items-center gap-2 mt-1">
            <button
              onClick={() => {
                const t = activeHumanHand.find(x => x.id === selectedId);
                if (t) playTileOnSide(t, 'left', activeHumanIsP1);
              }}
              className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black uppercase cursor-pointer"
            >
              ← Attach Left ({leftEnd})
            </button>
            <button
              onClick={() => {
                const t = activeHumanHand.find(x => x.id === selectedId);
                if (t) playTileOnSide(t, 'right', activeHumanIsP1);
              }}
              className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black uppercase cursor-pointer"
            >
              Attach Right ({rightEnd}) →
            </button>
          </div>
        )}
      </div>

      {/* Active Player Hand */}
      <div className="w-full bg-[#0d0d12] border border-white/10 rounded-2xl p-3 flex flex-col gap-2.5">
        {handoffHidden && isPassAndPlay && !gameOver ? (
          <div className="py-4 flex flex-col items-center gap-2.5 text-center">
            <div className="text-xs font-bold text-slate-300">
              Pass device to <span className="text-white">{turn === 0 ? p1Name : p2Name}</span>
            </div>
            <button
              onClick={() => {
                sounds.playClick();
                setHandoffHidden(false);
              }}
              className="px-5 py-2 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white text-xs font-black uppercase cursor-pointer"
            >
              Reveal Hand
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">
                {isPassAndPlay ? `${turn === 0 ? p1Name : p2Name}'s Hand` : 'Your Hand'} ({activeHumanHand.length} tiles)
              </span>
              {(isPassAndPlay || turn === 0) && !playerHasMove && !gameOver && (
                <button
                  onClick={handlePlayerDrawOrPass}
                  className="px-3 py-1 rounded-lg bg-[#ff2a3d] hover:bg-[#e11d48] text-white text-xs font-black uppercase cursor-pointer animate-pulse"
                >
                  {boneyard.length > 0 ? 'Draw Tile' : 'Pass Turn'}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {activeHumanHand.map(tile => {
                const { left, right } = canPlayTile(tile);
                const playable = (isPassAndPlay || turn === 0) && (left || right);
                const isSel = selectedId === tile.id;
                return (
                  <button
                    key={tile.id}
                    onClick={() => handlePlayerTileClick(tile)}
                    className={`flex flex-col items-center rounded-xl border transition-all p-0.5 cursor-pointer ${
                      isSel
                        ? 'bg-amber-950/50 border-amber-400 ring-2 ring-amber-400 -translate-y-1.5'
                        : playable
                        ? 'bg-[#1a1a26] border-red-500/60 hover:-translate-y-1 shadow-[0_0_12px_rgba(255,42,61,0.22)]'
                        : 'bg-[#101016] border-white/10 opacity-45'
                    }`}
                  >
                    <PipFace val={tile.a} />
                    <div className="w-6 h-px bg-white/20" />
                    <PipFace val={tile.b} />
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
