import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Heart } from 'lucide-react';

interface RhythmTile {
  id: number;
  lane: number; // 0..3
  y: number;
  h: number;
  hit: boolean;
}

const LANE_KEYS = ['D', 'F', 'J', 'K'];
const LANE_FREQS = [293.66, 349.23, 440.0, 523.25]; // D minor pentatonic chord
const LANE_COLORS = ['#ff2a3d', '#fb7185', '#f59e0b', '#38bdf8'];
const W = 360;
const H = 480;
const HIT_Y = 408;

let sharedRhythmCtx: AudioContext | null = null;

const playChordNote = (freq: number) => {
  if (sounds.isMuted()) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!sharedRhythmCtx || sharedRhythmCtx.state === 'closed') {
      sharedRhythmCtx = new AudioCtx();
    }
    if (sharedRhythmCtx.state === 'suspended') {
      sharedRhythmCtx.resume().catch(() => {});
    }
    const ctx = sharedRhythmCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.24, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {}
};

export const NeonTiles: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(4);
  const [rating, setRating] = useState<string>('');
  const [running, setRunning] = useState(false);

  const sim = useRef({
    tiles: [] as RhythmTile[],
    nextId: 1,
    spawnCd: 25,
    laneFlash: [0, 0, 0, 0],
    score: 0,
    combo: 0,
    bestCombo: 0,
    hits: 0,
    lives: 4,
    speed: 4.1,
    running: false,
  });

  const startGame = () => {
    sounds.playClick();
    sim.current = {
      tiles: [],
      nextId: 1,
      spawnCd: 16,
      laneFlash: [0, 0, 0, 0],
      score: 0,
      combo: 0,
      bestCombo: 0,
      hits: 0,
      lives: 4,
      speed: 4.1,
      running: true,
    };
    setScore(0);
    setCombo(0);
    setLives(4);
    setRating('');
    setRunning(true);
    onScoreUpdate?.(0);
  };

  const triggerLane = (lane: number) => {
    const s = sim.current;
    if (!s.running) return;
    s.laneFlash[lane] = 1;

    // Find closest unhit tile in this lane near HIT_Y
    let bestTile: RhythmTile | null = null;
    let bestDist = Infinity;
    for (const t of s.tiles) {
      if (t.lane === lane && !t.hit) {
        const center = t.y + t.h / 2;
        const d = Math.abs(center - HIT_Y);
        if (d < bestDist) {
          bestDist = d;
          bestTile = t;
        }
      }
    }

    if (bestTile && bestDist <= 58) {
      bestTile.hit = true;
      const isPerfect = bestDist <= 26;
      playChordNote(LANE_FREQS[lane]);
      s.combo += 1;
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      s.hits += 1;
      const pts = (isPerfect ? 50 : 25) + Math.min(40, s.combo * 2);
      s.score += pts;
      setScore(s.score);
      setCombo(s.combo);
      setRating(isPerfect ? 'PERFECT' : 'GREAT');
      onScoreUpdate?.(s.score);
    } else {
      s.combo = 0;
      setCombo(0);
      setRating('MISS');
      sounds.playInvalid();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const idx = LANE_KEYS.indexOf(e.key.toUpperCase());
      if (idx !== -1) triggerLane(idx);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();
    const laneW = W / 4;

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const scale = dt * 60;

      const s = sim.current;
      if (s.running) {
        s.speed = Math.min(8.2, 4.1 + s.hits * 0.045);
        s.spawnCd -= scale;
        if (s.spawnCd <= 0) {
          const lane = Math.floor(Math.random() * 4);
          s.tiles.push({ id: s.nextId++, lane, y: -74, h: 68, hit: false });
          s.spawnCd = Math.max(18, 38 - s.hits * 0.2);
        }

        for (let i = s.tiles.length - 1; i >= 0; i--) {
          const t = s.tiles[i];
          t.y += s.speed * scale;
          if (t.hit) {
            s.tiles.splice(i, 1);
            continue;
          }
          if (t.y > H) {
            s.tiles.splice(i, 1);
            s.combo = 0;
            s.lives -= 1;
            setCombo(0);
            setLives(s.lives);
            setRating('MISSED');
            sounds.playInvalid();
            if (s.lives <= 0) {
              s.running = false;
              setRunning(false);
              sounds.playDefeat();
              onGameOver({
                score: s.score,
                reason: `Completed ${s.hits} musical rhythm hits with a peak ${s.bestCombo}× combo streak!`,
                stats: [
                  { label: 'Notes Hit', value: s.hits },
                  { label: 'Peak Combo', value: `${s.bestCombo}×` },
                ],
              });
              break;
            }
          }
        }
      }

      for (let i = 0; i < 4; i++) {
        if (s.laneFlash[i] > 0) s.laneFlash[i] = Math.max(0, s.laneFlash[i] - 0.1 * scale);
      }

      // === RENDER ===
      ctx.fillStyle = '#06060b';
      ctx.fillRect(0, 0, W, H);

      // Lane backgrounds & dividers
      for (let i = 0; i < 4; i++) {
        if (s.laneFlash[i] > 0) {
          ctx.fillStyle = `rgba(255, 42, 61, ${s.laneFlash[i] * 0.22})`;
          ctx.fillRect(i * laneW, 0, laneW, H);
        }
        if (i > 0) {
          ctx.strokeStyle = 'rgba(255,255,255,0.08)';
          ctx.beginPath();
          ctx.moveTo(i * laneW, 0);
          ctx.lineTo(i * laneW, H);
          ctx.stroke();
        }
      }

      // Hit target zone bar
      ctx.fillStyle = 'rgba(255, 42, 61, 0.14)';
      ctx.fillRect(0, HIT_Y - 22, W, 44);
      ctx.strokeStyle = '#ff2a3d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, HIT_Y);
      ctx.lineTo(W, HIT_Y);
      ctx.stroke();

      // Falling Neon Chord Tiles
      for (const t of s.tiles) {
        const x = t.lane * laneW + 8;
        const col = LANE_COLORS[t.lane];
        ctx.save();
        ctx.shadowColor = col;
        ctx.shadowBlur = 14;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(x, t.y, laneW - 16, t.h, 10);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x + 6, t.y + 6, laneW - 28, 6);
        ctx.restore();
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [onGameOver]);

  return (
    <div className="flex flex-col items-center w-full max-w-sm mx-auto select-none gap-2.5">
      <div className="w-full glass-panel rounded-2xl px-4 py-2.5 flex items-center justify-between">
        <div className="text-xs font-bold text-slate-300">
          Score <span className="font-mono text-white text-base ml-1">{score}</span>
        </div>
        <div className="text-xs font-black font-mono text-amber-400">
          {rating || `${combo}× COMBO`}
        </div>
        <div className="flex items-center gap-1">
          {Array.from({ length: Math.max(0, lives) }).map((_, i) => (
            <Heart key={i} className="w-3.5 h-3.5 text-[#ff2a3d] fill-[#ff2a3d]" />
          ))}
        </div>
      </div>

      <div className="relative w-full max-w-[336px] aspect-[3/4] rounded-2xl overflow-hidden arena-frame touch-none">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={e => {
            const rect = canvasRef.current!.getBoundingClientRect();
            const lane = Math.min(3, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * 4)));
            triggerLane(lane);
          }}
          className="w-full h-full block cursor-pointer"
        />
        {!running && (
          <div className="absolute inset-0 bg-black/82 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center">
            <h3 className="text-2xl font-extrabold text-white tracking-tight mb-1">Neon Rhythm Tiles</h3>
            <p className="text-xs text-slate-300 max-w-xs mb-5">
              Tap the 4 glass lanes (or press D, F, J, K) right as glowing bars cross the crimson pulse line.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-red-600/35 cursor-pointer"
            >
              Drop the Beat
            </button>
          </div>
        )}
      </div>

      {/* 4 Lane Pads */}
      <div className="w-full grid grid-cols-4 gap-2">
        {LANE_KEYS.map((k, idx) => (
          <button
            key={k}
            onPointerDown={() => triggerLane(idx)}
            className="py-3 rounded-xl glass-pill active:bg-[#ff2a3d] text-white font-mono font-black text-sm cursor-pointer"
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
};
