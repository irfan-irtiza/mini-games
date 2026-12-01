import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Lightbulb, Shuffle, RotateCcw } from 'lucide-react';

interface TileSlot {
  id: number;
  x: number; // grid half-units (0..10)
  y: number; // grid half-units (0..6)
  z: number; // layer 0, 1, 2
}

interface MahjongTile extends TileSlot {
  suit: number; // 0..8
  removed: boolean;
}

const SUITS = [
  { id: 0, label: 'Lotus', color: '#ff2a3d', bg: '#240b10' },
  { id: 1, label: 'Wave', color: '#38bdf8', bg: '#091a26' },
  { id: 2, label: 'Bamboo', color: '#10b981', bg: '#071f17' },
  { id: 3, label: 'Solar', color: '#f59e0b', bg: '#241807' },
  { id: 4, label: 'Prism', color: '#a855f7', bg: '#1b0d26' },
  { id: 5, label: 'Crown', color: '#eab308', bg: '#241e06' },
  { id: 6, label: 'Seal', color: '#f43f5e', bg: '#240a14' },
  { id: 7, label: 'Lunar', color: '#e2e8f0', bg: '#171c26' },
  { id: 8, label: 'Compass', color: '#3b82f6', bg: '#0a162b' },
];

// 36-tile 3-tier pyramid (18 pairs):
// Layer 0: 6 cols x 4 rows = 24 tiles (x: 0,2,4,6,8,10; y: 0,2,4,6)
// Layer 1: 4 cols x 2 rows = 8 tiles  (x: 2,4,6,8; y: 2,4)
// Layer 2: 2 cols x 2 rows = 4 tiles  (x: 4,6; y: 2,4)
function buildSlots(): TileSlot[] {
  const slots: TileSlot[] = [];
  let id = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      slots.push({ id: id++, x: c * 2, y: r * 2, z: 0 });
    }
  }
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      slots.push({ id: id++, x: 2 + c * 2, y: 2 + r * 2, z: 1 });
    }
  }
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      slots.push({ id: id++, x: 4 + c * 2, y: 2 + r * 2, z: 2 });
    }
  }
  return slots;
}

function isSlotFree(slot: TileSlot, active: TileSlot[]): boolean {
  // Blocked from above?
  for (const other of active) {
    if (other.id === slot.id) continue;
    if (other.z === slot.z + 1 && Math.abs(other.x - slot.x) < 2 && Math.abs(other.y - slot.y) < 2) {
      return false;
    }
  }
  let leftBlocked = false;
  let rightBlocked = false;
  for (const other of active) {
    if (other.id === slot.id || other.z !== slot.z) continue;
    if (Math.abs(other.y - slot.y) < 2) {
      if (other.x === slot.x - 2) leftBlocked = true;
      if (other.x === slot.x + 2) rightBlocked = true;
    }
  }
  return !(leftBlocked && rightBlocked);
}

// Constructive reverse-deal guarantees 100% solvable board with zero vertically-stacked same-suit deadlocks
function assignSolvableSuits(slots: TileSlot[], suitPairs: number[]): MahjongTile[] {
  for (let attempt = 0; attempt < 30; attempt++) {
    const remaining = [...slots];
    const assigned = new Map<number, number>();
    const shuffledPairs = [...suitPairs].sort(() => Math.random() - 0.5);
    let deadlocked = false;

    let pairIdx = 0;
    while (remaining.length >= 2 && pairIdx < shuffledPairs.length) {
      const free = remaining.filter((s) => isSlotFree(s, remaining));
      if (free.length < 2) {
        deadlocked = true;
        break;
      }
      const i1 = Math.floor(Math.random() * free.length);
      const a = free[i1];
      const free2 = free.filter((s) => s.id !== a.id);
      const i2 = Math.floor(Math.random() * free2.length);
      const b = free2[i2];

      const suit = shuffledPairs[pairIdx++];
      assigned.set(a.id, suit);
      assigned.set(b.id, suit);

      const removeSet = new Set([a.id, b.id]);
      for (let k = remaining.length - 1; k >= 0; k--) {
        if (removeSet.has(remaining[k].id)) remaining.splice(k, 1);
      }
    }

    if (!deadlocked && remaining.length === 0) {
      return slots.map((s) => ({
        ...s,
        suit: assigned.get(s.id) ?? 0,
        removed: false,
      }));
    }
  }

  // Fallback: always pair tiles strictly within the same z-layer (top-down) so no tile ever locks its own match
  const byZ = [...slots].sort((a, b) => b.z - a.z || a.y - b.y || a.x - b.x);
  const assigned = new Map<number, number>();
  for (let i = 0; i + 1 < byZ.length; i += 2) {
    const suit = suitPairs[Math.floor(i / 2) % suitPairs.length] ?? 0;
    assigned.set(byZ[i].id, suit);
    assigned.set(byZ[i + 1].id, suit);
  }
  return slots.map((s) => ({
    ...s,
    suit: assigned.get(s.id) ?? 0,
    removed: false,
  }));
}

function createBoard(): MahjongTile[] {
  const slots = buildSlots();
  // 9 suits x 2 pairs each = 18 pairs = 36 tiles
  const pairs: number[] = [];
  for (let s = 0; s < SUITS.length; s++) {
    pairs.push(s, s);
  }
  return assignSolvableSuits(slots, pairs);
}

const TileGlyph: React.FC<{ suit: number; color: string }> = ({ suit, color }) => {
  switch (suit) {
    case 0: // Lotus
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6 sm:w-7 sm:h-7" fill="none">
          <path d="M16 5 C20 11 20 19 16 25 C12 19 12 11 16 5 Z" fill={color} opacity="0.9" />
          <path d="M16 25 C9 23 6 17 8 11 C12 13 15 18 16 25 Z" fill={color} opacity="0.6" />
          <path d="M16 25 C23 23 26 17 24 11 C20 13 17 18 16 25 Z" fill={color} opacity="0.6" />
          <circle cx="16" cy="26.5" r="1.5" fill={color} />
        </svg>
      );
    case 1: // Wave
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6 sm:w-7 sm:h-7" fill="none">
          <path d="M5 12 Q10 7 16 12 T27 12" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M5 18 Q10 13 16 18 T27 18" stroke={color} strokeWidth="2.8" strokeLinecap="round" opacity="0.8" />
          <path d="M7 24 Q11.5 20 16 24 T25 24" stroke={color} strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
        </svg>
      );
    case 2: // Bamboo
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6 sm:w-7 sm:h-7" fill="none">
          <rect x="9" y="6" width="3.5" height="20" rx="1.7" fill={color} />
          <rect x="19.5" y="6" width="3.5" height="20" rx="1.7" fill={color} />
          <line x1="8" y1="13" x2="13.5" y2="13" stroke="#050505" strokeWidth="1.5" />
          <line x1="8" y1="19" x2="13.5" y2="19" stroke="#050505" strokeWidth="1.5" />
          <line x1="18.5" y1="13" x2="24" y2="13" stroke="#050505" strokeWidth="1.5" />
          <line x1="18.5" y1="19" x2="24" y2="19" stroke="#050505" strokeWidth="1.5" />
          <path d="M13 11 L18 8 M19 21 L14 18" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 3: // Solar
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6 sm:w-7 sm:h-7" fill="none">
          <circle cx="16" cy="16" r="6" fill={color} />
          <circle cx="16" cy="16" r="9.5" stroke={color} strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M16 3 V6 M16 26 V29 M3 16 H6 M26 16 H29" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 4: // Prism
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6 sm:w-7 sm:h-7" fill="none">
          <polygon points="16,4 26,16 16,28 6,16" stroke={color} strokeWidth="2.4" fill={color} fillOpacity="0.22" />
          <polygon points="16,10 21,16 16,22 11,16" fill={color} />
        </svg>
      );
    case 5: // Crown
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6 sm:w-7 sm:h-7" fill="none">
          <path d="M6 23 L8 11 L13 16 L16 8 L19 16 L24 11 L26 23 Z" fill={color} stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="7" y="25" width="18" height="2.4" rx="1.2" fill={color} opacity="0.7" />
        </svg>
      );
    case 6: // Seal
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6 sm:w-7 sm:h-7" fill="none">
          <rect x="6" y="6" width="20" height="20" rx="4" stroke={color} strokeWidth="2.4" />
          <path d="M11 11 H21 V21 H11 Z" stroke={color} strokeWidth="2" />
          <circle cx="16" cy="16" r="2.2" fill={color} />
        </svg>
      );
    case 7: // Lunar
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6 sm:w-7 sm:h-7" fill="none">
          <path d="M21 7 A10 10 0 1 0 25 22 A8 8 0 1 1 21 7 Z" fill={color} />
          <circle cx="22" cy="11" r="1.8" fill={color} />
        </svg>
      );
    default: // Compass
      return (
        <svg viewBox="0 0 32 32" className="w-6 h-6 sm:w-7 sm:h-7" fill="none">
          <circle cx="16" cy="16" r="10" stroke={color} strokeWidth="2" />
          <polygon points="16,8 19,16 16,24 13,16" fill={color} />
          <circle cx="16" cy="16" r="2" fill="#050505" />
        </svg>
      );
  }
};

export const MahjongSolitaire: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [tiles, setTiles] = useState<MahjongTile[]>(() => createBoard());
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [hintIds, setHintIds] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [shuffles, setShuffles] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [status, setStatus] = useState('Match free pairs — open on top and at least one side');
  const lastMatchRef = useRef<number>(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!finishedRef.current) setElapsed((e) => e + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    onScoreUpdate?.(score);
  }, [score, onScoreUpdate]);

  const activeTiles = useMemo(() => tiles.filter((t) => !t.removed), [tiles]);

  const freeIds = useMemo(() => {
    const set = new Set<number>();
    for (const t of activeTiles) {
      if (isSlotFree(t, activeTiles)) set.add(t.id);
    }
    return set;
  }, [activeTiles]);

  const availablePairs = useMemo(() => {
    const freeList = activeTiles.filter((t) => freeIds.has(t.id));
    const pairs: [number, number][] = [];
    for (let i = 0; i < freeList.length; i++) {
      for (let j = i + 1; j < freeList.length; j++) {
        if (freeList[i].suit === freeList[j].suit) {
          pairs.push([freeList[i].id, freeList[j].id]);
        }
      }
    }
    return pairs;
  }, [activeTiles, freeIds]);

  const handleTileClick = (tile: MahjongTile) => {
    if (tile.removed || finishedRef.current) return;
    if (!freeIds.has(tile.id)) {
      sounds.playInvalid();
      setStatus('Tile is locked — clear covering or side tiles first');
      return;
    }

    setHintIds(null);

    if (selectedId === null) {
      sounds.playClick();
      setSelectedId(tile.id);
      setStatus(`Selected ${SUITS[tile.suit].label} — tap a matching free tile`);
      return;
    }

    if (selectedId === tile.id) {
      sounds.playClick();
      setSelectedId(null);
      return;
    }

    const first = tiles.find((t) => t.id === selectedId);
    if (!first || first.removed) {
      setSelectedId(tile.id);
      return;
    }

    if (first.suit === tile.suit) {
      const now = Date.now();
      const nextCombo = now - lastMatchRef.current < 4500 ? combo + 1 : 1;
      lastMatchRef.current = now;
      setCombo(nextCombo);

      const pts = 100 + (nextCombo - 1) * 25;
      const nextScore = score + pts;
      setScore(nextScore);

      const nextTiles = tiles.map((t) =>
        t.id === first.id || t.id === tile.id ? { ...t, removed: true } : t
      );
      setTiles(nextTiles);
      setSelectedId(null);

      const remainingCount = nextTiles.filter((t) => !t.removed).length;
      if (remainingCount === 0) {
        finishedRef.current = true;
        const timeBonus = Math.max(0, 600 - elapsed * 3);
        const finalScore = nextScore + timeBonus;
        setScore(finalScore);
        sounds.playVictory();
        setTimeout(() => {
          onGameOver({
            winnerName: 'Grandmaster',
            score: finalScore,
            timeSeconds: elapsed,
            reason: 'Cleared the entire 36-tile Mahjong pyramid!',
            stats: [
              { label: 'Pairs Cleared', value: '18 / 18' },
              { label: 'Shuffles Used', value: shuffles },
              { label: 'Time Bonus', value: `+${timeBonus}` },
            ],
          });
        }, 450);
      } else {
        sounds.playTileMerge();
        setStatus(
          nextCombo > 1
            ? `${SUITS[tile.suit].label} matched! ${nextCombo}x Combo (+${pts})`
            : `${SUITS[tile.suit].label} pair cleared (+${pts})`
        );
      }
    } else {
      sounds.playClick();
      setSelectedId(tile.id);
      setCombo(0);
      setStatus(`Switched selection to ${SUITS[tile.suit].label}`);
    }
  };

  const handleHint = () => {
    if (availablePairs.length > 0) {
      sounds.playArcadeBlip(true);
      setHintIds(availablePairs[0]);
      setSelectedId(availablePairs[0][0]);
      setStatus('Highlighted a matching free pair');
    } else {
      sounds.playInvalid();
      setStatus('No free pairs available — tap Shuffle');
    }
  };

  const handleShuffle = useCallback(() => {
    if (activeTiles.length < 2 || finishedRef.current) return;
    sounds.playMove();
    const counts = new Map<number, number>();
    for (const t of activeTiles) counts.set(t.suit, (counts.get(t.suit) ?? 0) + 1);
    const pairs: number[] = [];
    counts.forEach((cnt, suit) => {
      for (let i = 0; i < Math.floor(cnt / 2); i++) pairs.push(suit);
    });
    const reshuffledActive = assignSolvableSuits(activeTiles, pairs);
    const mapById = new Map(reshuffledActive.map((t) => [t.id, t.suit]));
    setTiles((prev) =>
      prev.map((t) => (t.removed ? t : { ...t, suit: mapById.get(t.id) ?? t.suit }))
    );
    setSelectedId(null);
    setHintIds(null);
    setCombo(0);
    setShuffles((s) => s + 1);
    setStatus('Remaining tiles reshuffled into a solvable layout');
  }, [activeTiles]);

  const handleRestart = () => {
    sounds.playClick();
    finishedRef.current = false;
    setTiles(createBoard());
    setSelectedId(null);
    setHintIds(null);
    setScore(0);
    setCombo(0);
    setShuffles(0);
    setElapsed(0);
    setStatus('Fresh pyramid dealt');
  };

  // Board geometry: 6 cols x 4 rows -> base 324 x 272 virtual space scaled smoothly
  const cellW = 52;
  const cellH = 64;
  const padX = 12;
  const padY = 14;
  const boardW = 6 * cellW + padX * 2;
  const boardH = 4 * cellH + padY * 2;

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col gap-3.5 select-none">
      {/* HUD */}
      <div className="glass-surface rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Remaining</div>
          <div className="text-lg font-extrabold text-white font-mono">
            {activeTiles.length} <span className="text-zinc-500 text-xs">tiles</span>
          </div>
        </div>
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Moves</div>
          <div className={`text-lg font-extrabold font-mono ${availablePairs.length === 0 ? 'text-amber-400' : 'text-cyan-400'}`}>
            {availablePairs.length}
          </div>
        </div>
        <div className="text-center">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Time</div>
          <div className="text-lg font-extrabold text-white font-mono">
            {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold">Score</div>
          <div className="text-lg font-extrabold text-[#ff2a3d] font-mono">{score}</div>
        </div>
      </div>

      {/* Layered Pyramid Stage */}
      <div className="arena-frame rounded-3xl p-3 sm:p-5 flex flex-col items-center gap-3 overflow-hidden">
        <div className="text-xs font-medium text-zinc-400 text-center min-h-[18px]">
          {availablePairs.length === 0 && activeTiles.length > 0
            ? 'No open pairs left — press Shuffle to continue'
            : status}
        </div>

        <div className="w-full flex justify-center overflow-hidden">
          <div
            className="relative"
            style={{
              width: '100%',
              maxWidth: `${boardW}px`,
              aspectRatio: `${boardW} / ${boardH}`,
            }}
          >
            {tiles
              .filter((t) => !t.removed)
              .sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x)
              .map((tile) => {
                const free = freeIds.has(tile.id);
                const isSelected = selectedId === tile.id;
                const isHinted = hintIds !== null && (hintIds[0] === tile.id || hintIds[1] === tile.id);
                const suit = SUITS[tile.suit];

                const leftPct = ((padX + (tile.x / 2) * cellW - tile.z * 3.5) / boardW) * 100;
                const topPct = ((padY + (tile.y / 2) * cellH - tile.z * 4.5) / boardH) * 100;
                const widthPct = ((cellW - 4) / boardW) * 100;
                const heightPct = ((cellH - 5) / boardH) * 100;

                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => handleTileClick(tile)}
                    aria-label={`${suit.label} tile`}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      width: `${widthPct}%`,
                      height: `${heightPct}%`,
                      zIndex: tile.z * 20 + (isSelected ? 15 : 0),
                      background: free
                        ? `linear-gradient(160deg, ${suit.bg} 0%, #0b0c12 100%)`
                        : 'linear-gradient(160deg, #111219 0%, #08080c 100%)',
                      boxShadow: isSelected
                        ? `0 0 0 2px #ff2a3d, 0 8px 20px rgba(255,42,61,0.45), 3px 4px 0 #1f1014`
                        : isHinted
                        ? `0 0 0 2px #facc15, 0 6px 18px rgba(250,204,21,0.4), 3px 4px 0 #1f1c0f`
                        : free
                        ? `inset 0 1px 0 rgba(255,255,255,0.22), 3px 4px 0 #181a24, 0 6px 12px rgba(0,0,0,0.6)`
                        : `3px 4px 0 #0c0d12`,
                    }}
                    className={`absolute rounded-xl border flex flex-col items-center justify-center transition-transform duration-150 ${
                      isSelected
                        ? 'border-[#ff2a3d] -translate-y-1.5 scale-[1.04]'
                        : isHinted
                        ? 'border-amber-400 -translate-y-1'
                        : free
                        ? 'border-white/25 hover:-translate-y-0.5 cursor-pointer'
                        : 'border-white/10 opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <TileGlyph suit={tile.suit} color={suit.color} />
                    <span
                      className="text-[7px] sm:text-[8px] font-bold uppercase tracking-wider mt-0.5 opacity-80"
                      style={{ color: suit.color }}
                    >
                      {suit.label}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={handleHint}
          className="glass-btn py-2.5 px-3 rounded-xl text-xs font-semibold text-amber-300 flex items-center justify-center gap-1.5"
        >
          <Lightbulb className="w-4 h-4" />
          Hint
        </button>
        <button
          type="button"
          onClick={handleShuffle}
          className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 ${
            availablePairs.length === 0 && activeTiles.length > 0
              ? 'glass-btn-crimson text-white'
              : 'glass-btn text-zinc-200'
          }`}
        >
          <Shuffle className="w-4 h-4" />
          Shuffle
        </button>
        <button
          type="button"
          onClick={handleRestart}
          className="glass-btn py-2.5 px-3 rounded-xl text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          New Deal
        </button>
      </div>
    </div>
  );
};
