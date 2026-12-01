import React, { useState, useEffect, useRef } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Ghost, Crown, Bomb, Flame } from 'lucide-react';

type PadEntity = 'empty' | 'phantom' | 'golden' | 'bomb';

export const PhantomSmash: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [pads, setPads] = useState<PadEntity[]>(Array(9).fill('empty'));
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(40);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [running, setRunning] = useState(false);

  const statsRef = useRef({ score: 0, bestCombo: 0, hits: 0 });
  const timeLeftRef = useRef(40);

  const startGame = () => {
    sounds.playClick();
    setPads(Array(9).fill('empty'));
    setScore(0);
    setTimeLeft(40);
    timeLeftRef.current = 40;
    setCombo(0);
    setBestCombo(0);
    setHits(0);
    statsRef.current = { score: 0, bestCombo: 0, hits: 0 };
    setRunning(true);
    onScoreUpdate?.(0);
  };

  // Clean countdown clock (zero state setters or onGameOver inside React updater)
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const next = timeLeftRef.current - 1;
      timeLeftRef.current = Math.max(0, next);
      setTimeLeft(timeLeftRef.current);

      if (next <= 0) {
        window.clearInterval(timer);
        setRunning(false);
        setPads(Array(9).fill('empty'));
        const st = statsRef.current;
        sounds.playVictory();
        onGameOver({
          score: st.score,
          reason: `40-second blitz complete! Smashed ${st.hits} phantoms with a peak ${st.bestCombo}× combo streak!`,
          stats: [
            { label: 'Phantoms Hit', value: st.hits },
            { label: 'Best Combo', value: `${st.bestCombo}×` },
          ],
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, onGameOver]);

  // Self-paced spawner loop (never torn down on timeLeft changes!)
  useEffect(() => {
    if (!running) return;
    let active = true;
    let tid = 0;

    const spawnWave = () => {
      if (!active) return;
      const tLeft = timeLeftRef.current;
      const next: PadEntity[] = Array(9).fill('empty');
      const count = tLeft < 15 ? 3 : 2;
      const used = new Set<number>();
      for (let i = 0; i < count; i++) {
        let idx = Math.floor(Math.random() * 9);
        while (used.has(idx)) idx = Math.floor(Math.random() * 9);
        used.add(idx);
        const r = Math.random();
        next[idx] = r < 0.17 ? 'bomb' : r < 0.34 ? 'golden' : 'phantom';
      }
      setPads(next);
      const delay = Math.max(460, 780 - (40 - tLeft) * 8);
      tid = window.setTimeout(spawnWave, delay);
    };

    tid = window.setTimeout(spawnWave, 250);
    return () => {
      active = false;
      window.clearTimeout(tid);
    };
  }, [running]);

  const whackPad = (idx: number) => {
    if (!running) return;
    const entity = pads[idx];
    if (entity === 'empty') {
      setCombo(0);
      return;
    }

    setPads(prev => prev.map((v, i) => (i === idx ? 'empty' : v)));

    if (entity === 'bomb') {
      sounds.playExplosion();
      setCombo(0);
      const nextScore = Math.max(0, score - 50);
      setScore(nextScore);
      statsRef.current.score = nextScore;
      onScoreUpdate?.(nextScore);
      return;
    }

    const nextCombo = combo + 1;
    const nextBest = Math.max(bestCombo, nextCombo);
    const pts = (entity === 'golden' ? 75 : 25) + Math.min(50, nextCombo * 5);
    const nextScore = score + pts;
    const nextHits = hits + 1;

    setCombo(nextCombo);
    setBestCombo(nextBest);
    setScore(nextScore);
    setHits(nextHits);
    statsRef.current = { score: nextScore, bestCombo: nextBest, hits: nextHits };
    onScoreUpdate?.(nextScore);
    sounds.playScore();
  };

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto select-none gap-3">
      {/* HUD */}
      <div className="w-full flex items-center justify-between px-4 py-2.5 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div>
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Score</span>
          <span className="text-xl font-black font-mono text-amber-400">{score}</span>
        </div>
        <div className="text-center">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Combo</span>
          <span className="text-lg font-black text-red-400 inline-flex items-center gap-1">
            {combo}× {combo >= 5 && <Flame className="w-4 h-4 text-amber-400" />}
          </span>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Timer</span>
          <span className={`text-xl font-black font-mono ${timeLeft <= 8 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
            {timeLeft}s
          </span>
        </div>
      </div>

      {/* 3x3 Neon Reflex Arena */}
      <div className="relative w-full aspect-square rounded-3xl p-4 arena-frame grid grid-cols-3 gap-3">
        {pads.map((entity, idx) => (
          <button
            key={idx}
            onPointerDown={() => whackPad(idx)}
            className={`rounded-2xl border-2 flex flex-col items-center justify-center transition-all active:scale-90 cursor-pointer ${
              entity === 'phantom'
                ? 'bg-red-950/70 border-[#ff2a3d] shadow-[0_0_20px_rgba(255,42,61,0.45)] scale-105 animate-tile-pop'
                : entity === 'golden'
                ? 'bg-amber-950/70 border-amber-400 shadow-[0_0_22px_rgba(250,204,21,0.5)] scale-105 animate-tile-pop'
                : entity === 'bomb'
                ? 'bg-slate-900 border-red-600/80 shadow-[0_0_16px_rgba(239,68,68,0.4)] animate-tile-pop'
                : 'bg-[#0b0b11] border-white/10'
            }`}
          >
            {entity === 'phantom' && <Ghost className="w-10 h-10 sm:w-12 sm:h-12 text-[#ff2a3d] drop-shadow-[0_0_10px_#ff2a3d]" />}
            {entity === 'golden' && <Crown className="w-10 h-10 sm:w-12 sm:h-12 text-amber-400 drop-shadow-[0_0_10px_#facc15]" />}
            {entity === 'bomb' && <Bomb className="w-9 h-9 sm:w-11 sm:h-11 text-slate-300" />}
            {entity === 'empty' && <div className="w-8 h-1.5 rounded-full bg-white/10" />}
          </button>
        ))}

        {!running && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-md rounded-3xl flex flex-col items-center justify-center p-5 text-center">
            <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-1">Phantom Smash</h3>
            <p className="text-xs text-slate-300 max-w-xs mb-4">
              Strike crimson Phantoms (+25) and Golden Crowns (+75) before they vanish. Avoid Mine Decoys (-50).
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-red-600/40 cursor-pointer"
            >
              Start 40s Blitz
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
