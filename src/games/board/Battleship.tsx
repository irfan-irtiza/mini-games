import React, { useState, useEffect, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

interface ShipDef {
  name: string;
  size: number;
  coords: [number, number][];
}

const SHIP_TYPES = [
  { name: 'Carrier', size: 5 },
  { name: 'Battleship', size: 4 },
  { name: 'Cruiser', size: 3 },
  { name: 'Submarine', size: 3 },
  { name: 'Destroyer', size: 2 },
];

const BOARD_SIZE = 10;

// Randomly place all 5 ships on a 10x10 board
const placeRandomFleet = (): ShipDef[] => {
  const ships: ShipDef[] = [];
  const occupied = new Set<string>();

  SHIP_TYPES.forEach(({ name, size }) => {
    let placed = false;
    while (!placed) {
      const isHorizontal = Math.random() > 0.5;
      const r = Math.floor(Math.random() * (isHorizontal ? BOARD_SIZE : BOARD_SIZE - size + 1));
      const c = Math.floor(Math.random() * (isHorizontal ? BOARD_SIZE - size + 1 : BOARD_SIZE));

      const coords: [number, number][] = [];
      let collision = false;

      for (let i = 0; i < size; i++) {
        const cr = isHorizontal ? r : r + i;
        const cc = isHorizontal ? c + i : c;
        if (occupied.has(`${cr}-${cc}`)) {
          collision = true;
          break;
        }
        coords.push([cr, cc]);
      }

      if (!collision) {
        coords.forEach(([cr, cc]) => occupied.add(`${cr}-${cc}`));
        ships.push({ name, size, coords });
        placed = true;
      }
    }
  });

  return ships;
};

export const Battleship: React.FC<GameProps> = ({ mode = 'bot', players, onGameOver, onTurnChange }) => {
  const isPassAndPlay = mode !== 'bot';
  const [phase, setPhase] = useState<'placement' | 'placement2' | 'handoff' | 'battle' | 'gameOver'>('placement');
  const [playerShips, setPlayerShips] = useState<ShipDef[]>(placeRandomFleet);
  const [enemyShips, setEnemyShips] = useState<ShipDef[]>(placeRandomFleet);

  // Player 1's shots on Player 2's fleet
  const [enemyGridShots, setEnemyGridShots] = useState<Record<string, 'hit' | 'miss'>>({});
  // Player 2 / Bot's shots on Player 1's fleet
  const [playerGridShots, setPlayerGridShots] = useState<Record<string, 'hit' | 'miss'>>({});

  const [turn, setTurn] = useState<0 | 1>(0);
  const [combatLog, setCombatLog] = useState<string>('Deploy your fleet to commence battle');
  const [aiTargetQueue, setAiTargetQueue] = useState<[number, number][]>([]);

  const p1Name = players[0]?.name || 'Player 1';
  const p2Name = players[1]?.name || (isPassAndPlay ? 'Player 2' : 'Enemy Admiral');

  const startBattle = () => {
    sounds.playScore();
    if (isPassAndPlay && phase === 'placement') {
      setPhase('placement2');
      setCombatLog(`${p2Name}: Position your secret fleet`);
      return;
    }
    if (isPassAndPlay) {
      setTurn(0);
      setPhase('handoff');
      setCombatLog(`Pass device to ${p1Name}`);
      onTurnChange?.(`${p1Name}'s Turn`);
      return;
    }
    setPhase('battle');
    setCombatLog('Radar online. Fire missile at enemy coordinates.');
    onTurnChange?.(`${p1Name}'s Turn`);
  };

  const randomizeFleet = () => {
    sounds.playClick();
    if (phase === 'placement2') setEnemyShips(placeRandomFleet());
    else setPlayerShips(placeRandomFleet());
  };

  const isShipSunk = (ship: ShipDef, shots: Record<string, 'hit' | 'miss'>) =>
    ship.coords.every(([r, c]) => shots[`${r}-${c}`] === 'hit');

  // Active player fires on opponent grid
  const handleFireAtEnemy = useCallback(
    (r: number, c: number) => {
      if (phase !== 'battle') return;
      if (!isPassAndPlay && turn !== 0) return;

      const isP1Firing = turn === 0;
      const targetShips = isP1Firing ? enemyShips : playerShips;
      const currentShots = isP1Firing ? enemyGridShots : playerGridShots;
      const setTargetShots = isP1Firing ? setEnemyGridShots : setPlayerGridShots;

      const key = `${r}-${c}`;
      if (currentShots[key]) return;

      const hitShip = targetShips.find(s => s.coords.some(([sr, sc]) => sr === r && sc === c));

      if (hitShip) {
        sounds.playExplosion();
        const nextShots = { ...currentShots, [key]: 'hit' as const };
        setTargetShots(nextShots);

        if (isShipSunk(hitShip, nextShots)) {
          setCombatLog(`Direct Hit — Sunk ${isP1Firing ? p2Name : p1Name}'s ${hitShip.name}.`);
        } else {
          setCombatLog('Direct Hit on enemy vessel.');
        }

        const allSunk = targetShips.every(s => isShipSunk(s, nextShots));
        if (allSunk) {
          setPhase('gameOver');
          sounds.playVictory();
          onGameOver({
            winnerId: isP1Firing ? players[0]?.id : players[1]?.id || 'player_2',
            winnerName: isP1Firing ? p1Name : p2Name,
          });
          return;
        }
      } else {
        sounds.playWaterSplash();
        setTargetShots(prev => ({ ...prev, [key]: 'miss' }));
        setCombatLog('Splash — missile missed into open water.');
      }

      const nextTurn: 0 | 1 = isP1Firing ? 1 : 0;
      setTurn(nextTurn);
      if (isPassAndPlay) {
        setPhase('handoff');
        onTurnChange?.(`${nextTurn === 0 ? p1Name : p2Name}'s Turn`);
      } else {
        onTurnChange?.("Enemy Radar's Turn");
      }
    },
    [enemyGridShots, enemyShips, isPassAndPlay, onGameOver, onTurnChange, p1Name, p2Name, phase, playerGridShots, playerShips, players, turn]
  );

  // Enemy Bot Turn (only in bot mode)
  useEffect(() => {
    if (isPassAndPlay || phase !== 'battle' || turn !== 1) return;
    const timer = setTimeout(() => {
      let targetR = -1;
      let targetC = -1;
      const remainingQueue: [number, number][] = [];

      // Pull first unshot cell from deduplicated hunt queue
      for (let i = 0; i < aiTargetQueue.length; i++) {
        const [qr, qc] = aiTargetQueue[i];
        if (!playerGridShots[`${qr}-${qc}`]) {
          if (targetR === -1) {
            targetR = qr;
            targetC = qc;
          } else {
            remainingQueue.push([qr, qc]);
          }
        }
      }

      if (targetR === -1) {
        const unshot: [number, number][] = [];
        for (let rr = 0; rr < BOARD_SIZE; rr++) {
          for (let cc = 0; cc < BOARD_SIZE; cc++) {
            if (!playerGridShots[`${rr}-${cc}`]) unshot.push([rr, cc]);
          }
        }
        if (unshot.length === 0) return;
        const pick = unshot[Math.floor(Math.random() * unshot.length)];
        targetR = pick[0];
        targetC = pick[1];
      }

      const key = `${targetR}-${targetC}`;
      const hitShip = playerShips.find(s => s.coords.some(([sr, sc]) => sr === targetR && sc === targetC));

      if (hitShip) {
        sounds.playExplosion();
        const nextShots = { ...playerGridShots, [key]: 'hit' as const };
        setPlayerGridShots(nextShots);

        const existingKeys = new Set(remainingQueue.map(([qr, qc]) => `${qr}-${qc}`));
        const neighbors: [number, number][] = (
          [
            [targetR - 1, targetC],
            [targetR + 1, targetC],
            [targetR, targetC - 1],
            [targetR, targetC + 1],
          ] as [number, number][]
        ).filter(
          ([nr, nc]) =>
            nr >= 0 &&
            nr < BOARD_SIZE &&
            nc >= 0 &&
            nc < BOARD_SIZE &&
            !nextShots[`${nr}-${nc}`] &&
            !existingKeys.has(`${nr}-${nc}`)
        );

        setAiTargetQueue([...neighbors, ...remainingQueue]);

        if (isShipSunk(hitShip, nextShots)) {
          setCombatLog(`Enemy sank your ${hitShip.name}.`);
        } else {
          setCombatLog('Enemy hit your vessel.');
        }

        const allPlayerSunk = playerShips.every(s => isShipSunk(s, nextShots));
        if (allPlayerSunk) {
          setPhase('gameOver');
          sounds.playDefeat();
          onGameOver({ winnerId: players[1]?.id || 'bot_1', winnerName: p2Name });
          return;
        }
      } else {
        sounds.playWaterSplash();
        setAiTargetQueue(remainingQueue);
        setPlayerGridShots(prev => ({ ...prev, [key]: 'miss' }));
      }

      setTurn(0);
      onTurnChange?.(`${p1Name}'s Turn`);
    }, getBotThinkDelay('medium', 'standard'));

    return () => clearTimeout(timer);
  }, [aiTargetQueue, isPassAndPlay, onGameOver, onTurnChange, p1Name, p2Name, phase, playerGridShots, playerShips, players, turn]);

  const activeAttackShots = isPassAndPlay && turn === 1 ? playerGridShots : enemyGridShots;
  const activeOwnShips = isPassAndPlay && turn === 1 ? enemyShips : playerShips;
  const activeOwnShots = isPassAndPlay && turn === 1 ? enemyGridShots : playerGridShots;
  const placementShips = phase === 'placement2' ? enemyShips : playerShips;

  return (
    <div className="flex flex-col items-center justify-center p-2 max-w-2xl mx-auto w-full select-none">
      {/* Top Combat Log Status Banner */}
      <div className="text-xs font-bold text-amber-300 px-4 py-1.5 rounded-full bg-slate-900 border border-slate-700 shadow-md mb-4 text-center">
        {combatLog}
      </div>

      {phase === 'placement' || phase === 'placement2' ? (
        <div className="flex flex-col items-center gap-4">
          <h3 className="text-base font-black text-white">
            {phase === 'placement2' ? `${p2Name}: Position Your Fleet` : `${p1Name}: Position Your Fleet`}
          </h3>
          {/* Player Board Preview */}
          <div className="p-3 rounded-2xl bg-slate-900 border-2 border-slate-700 shadow-xl">
            <div className="grid grid-cols-10 gap-1 bg-slate-950 p-1.5 rounded-xl">
              {Array.from({ length: 100 }).map((_, idx) => {
                const r = Math.floor(idx / 10);
                const c = idx % 10;
                const isShip = placementShips.some(s => s.coords.some(([sr, sc]) => sr === r && sc === c));

                return (
                  <div
                    key={idx}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded flex items-center justify-center text-xs font-bold ${
                      isShip ? 'bg-indigo-600 border border-indigo-400 text-white' : 'bg-slate-900'
                    }`}
                  >
                    {isShip ? <span className="w-3 h-3 rounded-sm bg-white/80" /> : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={randomizeFleet}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase cursor-pointer"
            >
              Shuffle Layout
            </button>
            <button
              onClick={startBattle}
              className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase shadow-lg shadow-emerald-600/30 cursor-pointer"
            >
              {isPassAndPlay && phase === 'placement' ? `Confirm & Pass to ${p2Name}` : 'Engage Enemy Fleet'}
            </button>
          </div>
        </div>
      ) : phase === 'handoff' ? (
        <div className="glass-panel rounded-3xl p-6 max-w-sm w-full text-center flex flex-col items-center gap-4">
          <h3 className="text-lg font-black text-white">
            {turn === 0 ? p1Name : p2Name}&apos;s Command
          </h3>
          <p className="text-xs text-slate-400">
            Pass the device so your fleet stays hidden from the opponent.
          </p>
          <button
            onClick={() => {
              sounds.playClick();
              setPhase('battle');
            }}
            className="w-full py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            Reveal Radar &amp; Fire
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
          {/* Enemy Radar Grid (Targeting) */}
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
              <h4 className="text-xs font-black text-rose-400 uppercase tracking-wider">Enemy Radar (Attack Grid)</h4>
            </div>
            <div className="p-2.5 rounded-2xl bg-slate-900 border-2 border-rose-900/60 shadow-xl">
              <div className="grid grid-cols-10 gap-1 bg-slate-950 p-1 rounded-xl">
                {Array.from({ length: 100 }).map((_, idx) => {
                  const r = Math.floor(idx / 10);
                  const c = idx % 10;
                  const shot = activeAttackShots[`${r}-${c}`];

                  return (
                    <button
                      key={idx}
                      onClick={() => handleFireAtEnemy(r, c)}
                      disabled={(!isPassAndPlay && turn !== 0) || shot !== undefined}
                      className={`w-6 h-6 sm:w-8 sm:h-8 rounded flex items-center justify-center text-xs font-bold transition-all ${
                        shot === 'hit'
                          ? 'bg-rose-600 text-white shadow-md'
                          : shot === 'miss'
                          ? 'bg-slate-800 text-cyan-300'
                          : 'bg-slate-900 hover:bg-rose-950/60 cursor-pointer'
                      }`}
                    >
                      {shot === 'hit' ? (
                        <span className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_8px_#fff]" />
                      ) : shot === 'miss' ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-300/80" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Player Fleet Status Grid */}
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
              <h4 className="text-xs font-black text-indigo-400 uppercase tracking-wider">
                {isPassAndPlay ? `${turn === 0 ? p1Name : p2Name}'s Fleet` : 'Your Fleet Status'}
              </h4>
            </div>
            <div className="p-2.5 rounded-2xl bg-slate-900 border-2 border-indigo-900/60 shadow-xl">
              <div className="grid grid-cols-10 gap-1 bg-slate-950 p-1 rounded-xl">
                {Array.from({ length: 100 }).map((_, idx) => {
                  const r = Math.floor(idx / 10);
                  const c = idx % 10;
                  const isShip = activeOwnShips.some(s => s.coords.some(([sr, sc]) => sr === r && sc === c));
                  const shot = activeOwnShots[`${r}-${c}`];

                  return (
                    <div
                      key={idx}
                      className={`w-6 h-6 sm:w-8 sm:h-8 rounded flex items-center justify-center text-xs font-bold ${
                        shot === 'hit'
                          ? 'bg-rose-600 text-white animate-pulse'
                          : shot === 'miss'
                          ? 'bg-slate-800 text-cyan-300'
                          : isShip
                          ? 'bg-indigo-700 text-white'
                          : 'bg-slate-900'
                      }`}
                    >
                      {shot === 'hit' ? (
                        <span className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_8px_#fff]" />
                      ) : shot === 'miss' ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-300/80" />
                      ) : isShip ? (
                        <span className="w-2.5 h-2.5 rounded-sm bg-white/75" />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
