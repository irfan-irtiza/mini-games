import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';
import { useNetworkStatus } from '../../utils/network';
import { Maximize2, Minimize2, ExternalLink, RefreshCw, Dices, Star, Crown, Layers, WifiOff } from 'lucide-react';

const LUDOVERSE_URL = 'https://ludoverse-game.web.app';

// Standard 15x15 Ludo 52-step clockwise perimeter track coordinates [row, col]
const TRACK_COORDS: [number, number][] = [
  // Red arm bottom-left going right (0..4)
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  // Up into Green arm (5..10)
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  // Top turn (11..12)
  [0, 7], [0, 8],
  // Down Green arm (13..17)
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  // Right into Yellow arm (18..23)
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  // Right turn (24..25)
  [7, 14], [8, 14],
  // Left from Yellow arm (26..30)
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  // Down into Blue arm (31..36)
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  // Bottom turn (37..38)
  [14, 7], [14, 6],
  // Up Blue arm (39..43)
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  // Left into Red arm (44..49)
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  // Left turn (50..51)
  [7, 0], [6, 0],
];

// Home stretch lanes (5 cells leading to center triangle [7,7])
const HOME_LANES: Record<number, [number, number][]> = {
  0: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]], // Red (left -> center)
  1: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]], // Green (top -> center)
  2: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]], // Yellow (right -> center)
  3: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]], // Blue (bottom -> center)
};

// Yard base token coordinates [row, col] for each of 4 players
const YARD_SLOTS: Record<number, [number, number][]> = {
  0: [[1.6, 1.6], [1.6, 3.6], [3.6, 1.6], [3.6, 3.6]],
  1: [[1.6, 10.6], [1.6, 12.6], [3.6, 10.6], [3.6, 12.6]],
  2: [[10.6, 10.6], [10.6, 12.6], [12.6, 10.6], [12.6, 12.6]],
  3: [[10.6, 1.6], [10.6, 3.6], [12.6, 1.6], [12.6, 3.6]],
};

const START_TRACK_INDEX = [0, 13, 26, 39];
const SAFE_TRACK_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

const PLAYER_THEMES = [
  { name: 'Crimson', hex: '#ff2a3d', soft: 'rgba(255, 42, 61, 0.22)' },
  { name: 'Emerald', hex: '#10b981', soft: 'rgba(16, 185, 129, 0.22)' },
  { name: 'Gold', hex: '#f59e0b', soft: 'rgba(245, 158, 11, 0.22)' },
  { name: 'Cobalt', hex: '#38bdf8', soft: 'rgba(56, 189, 248, 0.22)' },
];

// Token progress: -1 = yard, 0..50 = steps along outer track, 51..55 = home lane, 56 = Home!
interface LudoToken {
  id: number;
  steps: number;
}

const getTokenBoardCoords = (playerIdx: number, token: LudoToken): { x: number; y: number } => {
  if (token.steps === -1) {
    const [r, c] = YARD_SLOTS[playerIdx][token.id];
    return { x: ((c + 0.5) / 15) * 100, y: ((r + 0.5) / 15) * 100 };
  }
  if (token.steps >= 56) {
    const offsets = [
      [6.8, 6.8],
      [6.8, 7.2],
      [7.2, 6.8],
      [7.2, 7.2],
    ];
    const [r, c] = offsets[playerIdx];
    return { x: ((c + 0.5) / 15) * 100, y: ((r + 0.5) / 15) * 100 };
  }
  if (token.steps >= 51) {
    const laneIdx = token.steps - 51;
    const [r, c] = HOME_LANES[playerIdx][laneIdx];
    return { x: ((c + 0.5) / 15) * 100, y: ((r + 0.5) / 15) * 100 };
  }
  const trackIdx = (START_TRACK_INDEX[playerIdx] + token.steps) % 52;
  const [r, c] = TRACK_COORDS[trackIdx];
  return { x: ((c + 0.5) / 15) * 100, y: ((r + 0.5) / 15) * 100 };
};

const PipDie: React.FC<{ val: number | null; rolling: boolean }> = ({ val, rolling }) => {
  const pips: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const active = val ? pips[val] : [4];
  return (
    <div
      className={`w-11 h-11 rounded-xl bg-gradient-to-br from-[#20202c] to-[#0a0a10] border border-white/20 grid grid-cols-3 grid-rows-3 place-items-center p-1.5 shadow-lg ${
        rolling ? 'animate-dice-tumble border-red-500/70' : ''
      }`}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`w-1.5 h-1.5 rounded-full ${
            val && active.includes(idx)
              ? val === 6
                ? 'bg-[#ff2a3d] shadow-[0_0_6px_#ff2a3d]'
                : 'bg-white'
              : 'bg-transparent'
          }`}
        />
      ))}
    </div>
  );
};

export const Ludo: React.FC<GameProps> = ({
  mode = 'bot',
  difficulty = 'medium',
  players,
  onGameOver,
  onTurnChange,
}) => {
  // Default to our upgraded, smooth offline native studio board with optional Ludoverse Live tab
  const net = useNetworkStatus();
  const [activeEngine, setActiveEngine] = useState<'native' | 'ludoverse'>('native');

  // Auto-fallback to Studio Offline Ludo whenever network drops or becomes weak/slow
  useEffect(() => {
    if (net.isOfflineMode && activeEngine === 'ludoverse') {
      setActiveEngine('native');
    }
  }, [net.isOfflineMode, activeEngine]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeKey, setIframeKey] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const iframeContainerRef = useRef<HTMLDivElement>(null);

  // Use 2 or 4 active seats (opposite corners 0 & 2 for 2-player matches!)
  const count = Math.max(2, Math.min(4, players.length));
  const seatIndices = count === 2 ? [0, 2] : count === 3 ? [0, 1, 2] : [0, 1, 2, 3];

  const [tokens, setTokens] = useState<Record<number, LudoToken[]>>(() => {
    const init: Record<number, LudoToken[]> = {};
    seatIndices.forEach(seat => {
      init[seat] = [
        { id: 0, steps: -1 },
        { id: 1, steps: -1 },
        { id: 2, steps: -1 },
        { id: 3, steps: -1 },
      ];
    });
    return init;
  });

  const [activeSeatCursor, setActiveSeatCursor] = useState(0);
  const [dice, setDice] = useState<number | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [isAnimatingMove, setIsAnimatingMove] = useState(false);
  const [hasRolled, setHasRolled] = useState(false);
  const [hoppingKey, setHoppingKey] = useState<string | null>(null);
  const [statusText, setStatusText] = useState('Roll the dice — roll a 6 to deploy a token from your yard');
  const [winnerSeat, setWinnerSeat] = useState<number | null>(null);
  const capturesRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const currentSeat = seatIndices[activeSeatCursor];
  const currentPlayerObj = players[activeSeatCursor] || {
    id: `seat_${currentSeat}`,
    name: PLAYER_THEMES[currentSeat].name,
    color: PLAYER_THEMES[currentSeat].hex,
    isBot: activeSeatCursor > 0 && mode === 'bot',
  };
  const isBotTurn = (mode === 'bot' && activeSeatCursor > 0) || Boolean(currentPlayerObj.isBot);

  const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

  const getMovableIds = useCallback(
    (seat: number, roll: number, curTokens = tokens): number[] => {
      const list = curTokens[seat] || [];
      return list
        .filter(t => {
          if (t.steps === -1) return roll === 6;
          if (t.steps >= 56) return false;
          return t.steps + roll <= 56;
        })
        .map(t => t.id);
    },
    [tokens]
  );

  const advanceTurn = useCallback(
    (keepTurn: boolean) => {
      setHasRolled(false);
      setDice(null);
      if (keepTurn) {
        onTurnChange?.(`${currentPlayerObj.name} (Bonus Turn)`);
        return;
      }
      const nextCursor = (activeSeatCursor + 1) % seatIndices.length;
      setActiveSeatCursor(nextCursor);
      const nextP = players[nextCursor];
      onTurnChange?.(nextP?.isBot ? `${nextP.name} Thinking` : `${nextP?.name || PLAYER_THEMES[seatIndices[nextCursor]].name}'s Turn`);
    },
    [activeSeatCursor, currentPlayerObj.name, onTurnChange, players, seatIndices]
  );

  const moveToken = useCallback(
    async (tokenId: number, rollOverride?: number) => {
      const activeRoll = rollOverride ?? dice;
      if (activeRoll === null || isAnimatingMove || winnerSeat !== null) return;
      const token = tokens[currentSeat]?.find(t => t.id === tokenId);
      if (!token) return;

      setIsAnimatingMove(true);
      const tokenKey = `${currentSeat}-${tokenId}`;
      setHoppingKey(tokenKey);

      let finalSteps = token.steps;
      if (token.steps === -1 && activeRoll === 6) {
        finalSteps = 0;
        setTokens(prev => ({
          ...prev,
          [currentSeat]: prev[currentSeat].map(t => (t.id === tokenId ? { ...t, steps: 0 } : t)),
        }));
        sounds.playScore();
        setStatusText(`${currentPlayerObj.name} deployed Token #${tokenId + 1} onto the track`);
        await sleep(320);
      } else {
        const targetSteps = token.steps + activeRoll;
        for (let s = token.steps + 1; s <= targetSteps; s++) {
          if (!mountedRef.current) return;
          finalSteps = s;
          setTokens(prev => ({
            ...prev,
            [currentSeat]: prev[currentSeat].map(t => (t.id === tokenId ? { ...t, steps: s } : t)),
          }));
          sounds.playMove();
          await sleep(165);
        }
      }

      setHoppingKey(null);

      // Check capture synchronously BEFORE setTokens so React 19 batching never swallows the bonus roll!
      let capturedEnemy = false;
      if (finalSteps >= 0 && finalSteps <= 50) {
        const landedTrack = (START_TRACK_INDEX[currentSeat] + finalSteps) % 52;
        if (!SAFE_TRACK_INDICES.has(landedTrack)) {
          let captureCount = 0;
          Object.keys(tokens).forEach(k => {
            const sIdx = Number(k);
            if (sIdx === currentSeat) return;
            tokens[sIdx]?.forEach(ot => {
              if (ot.steps >= 0 && ot.steps <= 50) {
                const enemyTrack = (START_TRACK_INDEX[sIdx] + ot.steps) % 52;
                if (enemyTrack === landedTrack) captureCount += 1;
              }
            });
          });

          if (captureCount > 0) {
            capturedEnemy = true;
            capturesRef.current += captureCount;
            setTokens(prev => {
              const copy: Record<number, LudoToken[]> = {};
              Object.keys(prev).forEach(k => {
                const sIdx = Number(k);
                copy[sIdx] = prev[sIdx].map(ot => {
                  if (sIdx !== currentSeat && ot.steps >= 0 && ot.steps <= 50) {
                    const enemyTrack = (START_TRACK_INDEX[sIdx] + ot.steps) % 52;
                    if (enemyTrack === landedTrack) {
                      return { ...ot, steps: -1 };
                    }
                  }
                  return ot;
                });
              });
              return copy;
            });
          }
        }
      }

      if (capturedEnemy) {
        sounds.playCapture();
        setStatusText(`${currentPlayerObj.name} captured an opponent token — bonus roll!`);
        await sleep(350);
      } else if (finalSteps === 56) {
        sounds.playScore();
        setStatusText(`${currentPlayerObj.name} guided Token #${tokenId + 1} into Home!`);
        await sleep(320);
      }

      // Check Victory (all 4 tokens at steps === 56)
      const allHome = tokens[currentSeat].every(t => (t.id === tokenId ? finalSteps === 56 : t.steps === 56));
      if (allHome) {
        setWinnerSeat(currentSeat);
        setIsAnimatingMove(false);
        sounds.playVictory();
        onGameOver({
          winnerId: currentPlayerObj.id,
          winnerName: currentPlayerObj.name,
          score: 600 + capturesRef.current * 80,
          reason: `${currentPlayerObj.name} guided all 4 ${PLAYER_THEMES[currentSeat].name} tokens safely into the center sanctuary!`,
          stats: [
            { label: 'Team Color', value: PLAYER_THEMES[currentSeat].name },
            { label: 'Captures', value: capturesRef.current },
          ],
        });
        return;
      }

      setIsAnimatingMove(false);
      const earnedBonus = activeRoll === 6 || capturedEnemy || finalSteps === 56;
      advanceTurn(earnedBonus);
    },
    [advanceTurn, currentPlayerObj, currentSeat, dice, isAnimatingMove, onGameOver, tokens, winnerSeat]
  );

  const rollDice = useCallback(async () => {
    if (isRolling || hasRolled || isAnimatingMove || winnerSeat !== null) return;
    setIsRolling(true);
    sounds.playDiceRoll();

    for (let i = 0; i < 7; i++) {
      if (!mountedRef.current) return;
      setDice(Math.floor(Math.random() * 6) + 1);
      await sleep(65);
    }

    const finalRoll = Math.floor(Math.random() * 6) + 1;
    if (!mountedRef.current) return;
    setDice(finalRoll);
    setIsRolling(false);
    setHasRolled(true);

    const movables = getMovableIds(currentSeat, finalRoll);
    if (movables.length === 0) {
      setStatusText(`${currentPlayerObj.name} rolled ${finalRoll} — no legal moves`);
      await sleep(900);
      if (!mountedRef.current) return;
      advanceTurn(false);
    } else if (isBotTurn) {
      // Smart AI token picker with realistic human deliberation pause
      setStatusText(`${currentPlayerObj.name} rolled ${finalRoll} — evaluating move...`);
      await sleep(getBotThinkDelay(difficulty, 'quick'));
      if (!mountedRef.current) return;

      // Priority: reach Home (56) > capture enemy > deploy on 6 > advance farthest token
      const candidates = tokens[currentSeat].filter(t => movables.includes(t.id));
      let bestId = candidates[0].id;
      let bestScore = -999;

      for (const c of candidates) {
        let sc = 0;
        if (c.steps === -1 && finalRoll === 6) sc += 55;
        else {
          const nextSteps = c.steps + finalRoll;
          if (nextSteps === 56) sc += 120;
          else if (nextSteps >= 51) sc += 70;
          else {
            const land = (START_TRACK_INDEX[currentSeat] + nextSteps) % 52;
            if (SAFE_TRACK_INDICES.has(land)) sc += 30;
            // Check capture opportunity
            seatIndices.forEach(s => {
              if (s !== currentSeat) {
                tokens[s]?.forEach(et => {
                  if (et.steps >= 0 && et.steps <= 50) {
                    if ((START_TRACK_INDEX[s] + et.steps) % 52 === land && !SAFE_TRACK_INDICES.has(land)) {
                      sc += 95;
                    }
                  }
                });
              }
            });
            sc += nextSteps * 0.6;
          }
        }
        if (sc > bestScore) {
          bestScore = sc;
          bestId = c.id;
        }
      }
      moveToken(bestId, finalRoll);
    } else if (movables.length === 1) {
      setStatusText(`${currentPlayerObj.name} rolled ${finalRoll} — advancing Token #${movables[0] + 1}`);
      await sleep(280);
      if (!mountedRef.current) return;
      moveToken(movables[0], finalRoll);
    } else {
      setStatusText(`${currentPlayerObj.name} rolled ${finalRoll} — select a highlighted token to move`);
    }
  }, [
    advanceTurn,
    currentPlayerObj.name,
    currentSeat,
    difficulty,
    getMovableIds,
    hasRolled,
    isAnimatingMove,
    isBotTurn,
    isRolling,
    moveToken,
    seatIndices,
    tokens,
    winnerSeat,
  ]);

  // Bot automatic turn trigger with human-like pacing
  useEffect(() => {
    if (activeEngine !== 'native' || !isBotTurn || hasRolled || isRolling || isAnimatingMove || winnerSeat !== null) {
      return;
    }
    onTurnChange?.(`${currentPlayerObj.name} Thinking`);
    const timer = setTimeout(() => {
      rollDice();
    }, getBotThinkDelay(difficulty, 'standard'));
    return () => clearTimeout(timer);
  }, [activeEngine, currentPlayerObj.name, difficulty, hasRolled, isAnimatingMove, isBotTurn, isRolling, onTurnChange, rollDice, winnerSeat]);

  const toggleFullscreen = () => {
    sounds.playClick();
    if (!document.fullscreenElement) {
      iframeContainerRef.current?.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFs);
    return () => document.removeEventListener('fullscreenchange', handleFs);
  }, []);

  const movableNow = hasRolled && dice !== null && !isBotTurn ? getMovableIds(currentSeat, dice) : [];

  // Build 15x15 cell styling helper
  const getCellStyle = (r: number, c: number) => {
    // 4 Corner Yards (6x6)
    if (r < 6 && c < 6) return 'yard-0';
    if (r < 6 && c > 8) return 'yard-1';
    if (r > 8 && c > 8) return 'yard-2';
    if (r > 8 && c < 6) return 'yard-3';
    // Center 3x3 Home Sanctuary
    if (r >= 6 && r <= 8 && c >= 6 && c <= 8) return 'center';
    // Colored home lanes
    if (r === 7 && c >= 1 && c <= 5) return 'lane-0';
    if (c === 7 && r >= 1 && r <= 5) return 'lane-1';
    if (r === 7 && c >= 9 && c <= 13) return 'lane-2';
    if (c === 7 && r >= 9 && r <= 13) return 'lane-3';
    return 'track';
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-2xl mx-auto px-1 select-none">
      {/* Engine Switcher Glass Bar */}
      <div className="w-full glass-panel rounded-2xl p-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-black/60 border border-white/[0.08]">
          <button
            onClick={() => {
              sounds.playClick();
              setActiveEngine('native');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeEngine === 'native'
                ? 'bg-[#ff2a3d] text-white shadow-md shadow-red-600/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Studio Offline</span>
          </button>

          <button
            onClick={() => {
              if (net.isOfflineMode) {
                sounds.playInvalid();
                return;
              }
              sounds.playClick();
              setActiveEngine('ludoverse');
            }}
            disabled={net.isOfflineMode}
            title={net.isOfflineMode ? 'Requires fast internet — Studio Offline active' : 'Play Ludoverse Live'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              net.isOfflineMode
                ? 'text-slate-500 cursor-not-allowed opacity-60'
                : activeEngine === 'ludoverse'
                ? 'bg-[#ff2a3d] text-white shadow-md shadow-red-600/30 cursor-pointer'
                : 'text-slate-400 hover:text-white cursor-pointer'
            }`}
          >
            {net.isOfflineMode ? <WifiOff className="w-3.5 h-3.5 text-amber-400" /> : <Crown className="w-3.5 h-3.5" />}
            <span>{net.isOfflineMode ? 'Live (Offline)' : 'Ludoverse Live'}</span>
          </button>
        </div>

        {activeEngine === 'ludoverse' && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                sounds.playClick();
                setIsLoading(true);
                setIframeKey(k => k + 1);
              }}
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-300 cursor-pointer"
              title="Reload Ludoverse"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-300 cursor-pointer"
              title="Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
            <a
              href={LUDOVERSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs text-slate-300"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#ff2a3d]" />
            </a>
          </div>
        )}
      </div>

      {activeEngine === 'ludoverse' ? (
        <div
          ref={iframeContainerRef}
          className="relative w-full h-[74vh] sm:h-[80vh] rounded-3xl overflow-hidden arena-frame flex flex-col"
        >
          {isLoading && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#07070c]/90 backdrop-blur-md">
              <div className="w-10 h-10 rounded-xl border-2 border-[#ff2a3d] border-t-transparent animate-spin mb-3" />
              <span className="text-xs font-bold text-white uppercase tracking-widest">
                Loading Ludoverse Live
              </span>
            </div>
          )}
          <iframe
            key={iframeKey}
            src={LUDOVERSE_URL}
            onLoad={() => setIsLoading(false)}
            allow="autoplay; fullscreen; clipboard-read; clipboard-write"
            className="w-full h-full border-0"
            title="Ludoverse Live"
          />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto">
          {/* Turn HUD & Dice Bar */}
          <div className="w-full glass-panel rounded-2xl p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-4 h-4 rounded-full border-2 border-white/60 shrink-0 shadow"
                style={{ backgroundColor: PLAYER_THEMES[currentSeat].hex }}
              />
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-white truncate">{currentPlayerObj.name}</div>
                <div className="text-[10px] font-semibold text-slate-400">
                  {PLAYER_THEMES[currentSeat].name} Squad
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <PipDie val={dice} rolling={isRolling} />
              <button
                onClick={rollDice}
                disabled={isRolling || hasRolled || isAnimatingMove || isBotTurn || winnerSeat !== null}
                className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                  !isRolling && !hasRolled && !isAnimatingMove && !isBotTurn && winnerSeat === null
                    ? 'bg-gradient-to-b from-[#ff2a3d] to-[#d91e30] hover:from-[#ff3b4d] text-white shadow-lg shadow-red-600/35 active:scale-95 cursor-pointer'
                    : 'bg-white/[0.06] border border-white/[0.08] text-slate-400 cursor-not-allowed'
                }`}
              >
                {isBotTurn && winnerSeat === null ? (
                  <>
                    <span className="inline-flex gap-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-400 thinking-dot" />
                      <span className="w-1.5 h-1.5 rounded-full bg-red-400 thinking-dot" />
                      <span className="w-1.5 h-1.5 rounded-full bg-red-400 thinking-dot" />
                    </span>
                    <span>Thinking</span>
                  </>
                ) : (
                  <>
                    <Dices className="w-4 h-4" />
                    <span>Roll</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Status Strip */}
          <div className="w-full text-center text-[11px] font-semibold text-slate-300 bg-white/[0.04] border border-white/[0.07] rounded-xl px-3 py-1.5">
            {statusText}
          </div>

          {/* Authentic 15x15 Full Cross-Track Ludo Board */}
          <div className="relative w-full aspect-square max-w-[480px] p-2 rounded-3xl arena-frame">
            <div className="relative w-full h-full rounded-2xl overflow-hidden border border-white/15 bg-[#0a0a0f]">
              <div
                className="grid w-full h-full"
                style={{
                  gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
                  gridTemplateRows: 'repeat(15, minmax(0, 1fr))',
                }}
              >
                {Array.from({ length: 225 }).map((_, idx) => {
                  const r = Math.floor(idx / 15);
                  const c = idx % 15;
                  const kind = getCellStyle(r, c);
                  const trackPosIdx = TRACK_COORDS.findIndex(([tr, tc]) => tr === r && tc === c);
                  const isSafe = trackPosIdx !== -1 && SAFE_TRACK_INDICES.has(trackPosIdx);
                  const startSeat = START_TRACK_INDEX.indexOf(trackPosIdx);

                  let bgClass = 'bg-[#12121a] border-[0.5px] border-white/[0.06]';
                  let customBg: string | undefined;

                  if (kind.startsWith('yard-')) {
                    const s = Number(kind.split('-')[1]);
                    bgClass = '';
                    customBg = PLAYER_THEMES[s].soft;
                  } else if (kind === 'center') {
                    bgClass = 'bg-black/80';
                  } else if (kind.startsWith('lane-')) {
                    const s = Number(kind.split('-')[1]);
                    bgClass = 'border-[0.5px] border-white/10';
                    customBg = `${PLAYER_THEMES[s].hex}55`;
                  } else if (startSeat !== -1) {
                    bgClass = 'border-[0.5px] border-white/20';
                    customBg = `${PLAYER_THEMES[startSeat].hex}65`;
                  }

                  return (
                    <div
                      key={idx}
                      style={customBg ? { backgroundColor: customBg } : undefined}
                      className={`relative flex items-center justify-center ${bgClass}`}
                    >
                      {isSafe && (
                        <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white/60" />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Crisp Corner Yard Inner Glass Panels */}
              {[
                { seat: 0, pos: 'top-[4%] left-[4%]' },
                { seat: 1, pos: 'top-[4%] right-[4%]' },
                { seat: 2, pos: 'bottom-[4%] right-[4%]' },
                { seat: 3, pos: 'bottom-[4%] left-[4%]' },
              ].map(({ seat, pos }) => (
                <div
                  key={seat}
                  className={`absolute ${pos} w-[32%] h-[32%] rounded-2xl bg-[#0b0b12]/90 border-2 pointer-events-none flex items-center justify-center`}
                  style={{ borderColor: `${PLAYER_THEMES[seat].hex}90` }}
                >
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    {[0, 1, 2, 3].map(slot => (
                      <div
                        key={slot}
                        className="w-4 h-4 sm:w-5 sm:h-5 rounded-full border border-white/15 bg-black/60"
                      />
                    ))}
                  </div>
                </div>
              ))}

              {/* Center 4-Triangle Home Sanctuary SVG */}
              <svg
                viewBox="0 0 100 100"
                className="absolute top-[40%] left-[40%] w-[20%] h-[20%] pointer-events-none border border-white/25"
              >
                <polygon points="0,0 50,50 0,100" fill={PLAYER_THEMES[0].hex} fillOpacity="0.85" />
                <polygon points="0,0 100,0 50,50" fill={PLAYER_THEMES[1].hex} fillOpacity="0.85" />
                <polygon points="100,0 100,100 50,50" fill={PLAYER_THEMES[2].hex} fillOpacity="0.85" />
                <polygon points="0,100 100,100 50,50" fill={PLAYER_THEMES[3].hex} fillOpacity="0.85" />
                <circle cx="50" cy="50" r="14" fill="#08080c" stroke="#ffffff" strokeWidth="2.5" />
              </svg>

              {/* Animated Floating Tokens */}
              {seatIndices.map(seat =>
                (tokens[seat] || []).map(token => {
                  const coords = getTokenBoardCoords(seat, token);
                  const canClick = seat === currentSeat && movableNow.includes(token.id);
                  const isHopping = hoppingKey === `${seat}-${token.id}`;

                  return (
                    <button
                      key={`${seat}-${token.id}`}
                      onClick={() => canClick && moveToken(token.id)}
                      disabled={!canClick}
                      style={{
                        left: `${coords.x}%`,
                        top: `${coords.y}%`,
                        transition:
                          'left 200ms cubic-bezier(0.34, 1.56, 0.64, 1), top 200ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 ${
                        canClick ? 'cursor-pointer z-30' : 'pointer-events-none'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 sm:w-5.5 sm:h-5.5 rounded-full border-2 border-white flex items-center justify-center text-[8px] sm:text-[9px] font-black text-white shadow-[0_4px_10px_rgba(0,0,0,0.85)] ${
                          isHopping ? 'animate-piece-hop' : ''
                        } ${
                          canClick
                            ? 'ring-2 ring-amber-400 scale-125 animate-pulse shadow-[0_0_16px_rgba(250,204,21,0.85)]'
                            : ''
                        }`}
                        style={{
                          background: `radial-gradient(circle at 30% 30%, #ffffff77, ${PLAYER_THEMES[seat].hex} 58%, #000000aa 100%)`,
                          backgroundColor: PLAYER_THEMES[seat].hex,
                        }}
                      >
                        {token.id + 1}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
