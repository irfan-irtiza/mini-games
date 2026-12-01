import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';

interface Lane {
  row: number; // world row index (0 is start, increases upward)
  type: 'safe' | 'road' | 'river';
  speed: number;
  items: Array<{ x: number; w: number; color: string }>;
  gemX?: number;
}

const COLS = 9;
const TILE = 44;
const W = COLS * TILE;
const H = 11 * TILE;

export const CrossyDash: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [gems, setGems] = useState(0);
  const [running, setRunning] = useState(false);

  const sim = useRef({
    lanes: new Map<number, Lane>(),
    px: 4 * TILE + TILE / 2,
    prow: 0,
    maxRow: 0,
    gems: 0,
    score: 0,
    running: false,
  });

  const createLane = (row: number): Lane => {
    if (row <= 1) return { row, type: 'safe', speed: 0, items: [] };
    const r = Math.random();
    const type: Lane['type'] = r < 0.22 ? 'safe' : r < 0.72 ? 'road' : 'river';
    const dir = Math.random() < 0.5 ? 1 : -1;
    const baseSpd = (1.3 + Math.min(2.6, row * 0.04) + Math.random() * 1.1) * dir;
    const items: Lane['items'] = [];

    if (type === 'road') {
      const count = 2 + (Math.random() < 0.35 ? 1 : 0);
      const spacing = W / count;
      for (let i = 0; i < count; i++) {
        items.push({
          x: i * spacing + Math.random() * 35,
          w: 44 + Math.random() * 20,
          color: Math.random() < 0.5 ? '#ff2a3d' : '#f59e0b',
        });
      }
    } else if (type === 'river') {
      const count = 3;
      const spacing = W / count;
      for (let i = 0; i < count; i++) {
        items.push({
          x: i * spacing,
          w: 76 + Math.random() * 18,
          color: '#0ea5e9',
        });
      }
    }

    const gemX = type === 'safe' && Math.random() < 0.45 ? Math.floor(Math.random() * COLS) * TILE + TILE / 2 : undefined;
    return { row, type, speed: baseSpd, items, gemX };
  };

  const ensureLanes = (upTo: number) => {
    for (let r = -2; r <= upTo + 14; r++) {
      if (!sim.current.lanes.has(r)) {
        sim.current.lanes.set(r, createLane(r));
      }
    }
  };

  const startGame = () => {
    sounds.playClick();
    sim.current = {
      lanes: new Map(),
      px: 4 * TILE + TILE / 2,
      prow: 0,
      maxRow: 0,
      gems: 0,
      score: 0,
      running: true,
    };
    ensureLanes(0);
    setScore(0);
    setGems(0);
    setRunning(true);
    onScoreUpdate?.(0);
  };

  const hop = (dr: number, dc: number) => {
    const s = sim.current;
    if (!s.running) return;
    const nextRow = Math.max(s.maxRow - 3, s.prow + dr);
    const nextX = Math.max(TILE / 2, Math.min(W - TILE / 2, s.px + dc * TILE));
    s.prow = nextRow;
    s.px = nextX;
    sounds.playMove();

    if (nextRow > s.maxRow) {
      s.maxRow = nextRow;
      s.score = s.maxRow * 10 + s.gems * 35;
      setScore(s.score);
      onScoreUpdate?.(s.score);
      ensureLanes(s.maxRow);
    }

    const lane = s.lanes.get(s.prow);
    if (lane?.gemX !== undefined && Math.abs(lane.gemX - s.px) < 24) {
      lane.gemX = undefined;
      s.gems += 1;
      s.score = s.maxRow * 10 + s.gems * 35;
      setGems(s.gems);
      setScore(s.score);
      onScoreUpdate?.(s.score);
      sounds.playScore();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!sim.current.running) return;
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        hop(1, 0);
      } else if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        hop(-1, 0);
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        hop(0, -1);
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        hop(0, 1);
      }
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

    const endRun = (reason: string) => {
      const s = sim.current;
      s.running = false;
      setRunning(false);
      sounds.playExplosion();
      onGameOver({
        score: s.score,
        reason,
        stats: [
          { label: 'Lanes Crossed', value: s.maxRow },
          { label: 'Gems Collected', value: s.gems },
        ],
      });
    };

    const tick = () => {
      const s = sim.current;
      const baseViewRow = Math.max(0, s.prow - 2);

      if (s.running) {
        // Update moving lanes in view
        for (let r = baseViewRow - 2; r <= baseViewRow + 12; r++) {
          const lane = s.lanes.get(r);
          if (!lane) continue;
          for (const it of lane.items) {
            it.x += lane.speed;
            if (lane.speed > 0 && it.x > W + 20) it.x = -it.w - 10;
            if (lane.speed < 0 && it.x + it.w < -20) it.x = W + 10;
          }
        }

        const curLane = s.lanes.get(s.prow);
        if (curLane) {
          if (curLane.type === 'road') {
            for (const car of curLane.items) {
              if (s.px + 12 > car.x && s.px - 12 < car.x + car.w) {
                endRun(`Intercepted by neon highway traffic on Lane #${s.prow}!`);
                break;
              }
            }
          } else if (curLane.type === 'river') {
            let onRaft = false;
            for (const raft of curLane.items) {
              if (s.px >= raft.x - 4 && s.px <= raft.x + raft.w + 4) {
                onRaft = true;
                s.px += curLane.speed;
                break;
              }
            }
            if (!onRaft || s.px < 0 || s.px > W) {
              endRun(`Slipped off a plasma river raft on Lane #${s.prow}!`);
            }
          }
        }
      }

      // === RENDER ===
      ctx.fillStyle = '#06060a';
      ctx.fillRect(0, 0, W, H);

      for (let screenIdx = 0; screenIdx < 11; screenIdx++) {
        const worldRow = baseViewRow + screenIdx;
        const y = H - (screenIdx + 1) * TILE;
        const lane = s.lanes.get(worldRow);
        if (!lane) continue;

        if (lane.type === 'safe') {
          ctx.fillStyle = worldRow % 2 === 0 ? '#111119' : '#0d0d14';
          ctx.fillRect(0, y, W, TILE);
        } else if (lane.type === 'road') {
          ctx.fillStyle = '#09090e';
          ctx.fillRect(0, y, W, TILE);
          ctx.strokeStyle = 'rgba(255,255,255,0.08)';
          ctx.setLineDash([10, 10]);
          ctx.beginPath();
          ctx.moveTo(0, y + TILE / 2);
          ctx.lineTo(W, y + TILE / 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.fillStyle = '#061926';
          ctx.fillRect(0, y, W, TILE);
        }

        // Draw cars / rafts
        for (const it of lane.items) {
          ctx.fillStyle = it.color;
          ctx.beginPath();
          ctx.roundRect(it.x, y + 8, it.w, TILE - 16, 7);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(it.x + 6, y + 12, it.w - 12, 4);
        }

        // Draw Gold Prism Gem
        if (lane.gemX !== undefined) {
          ctx.save();
          ctx.fillStyle = '#facc15';
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(lane.gemX, y + 12);
          ctx.lineTo(lane.gemX + 9, y + TILE / 2);
          ctx.lineTo(lane.gemX, y + TILE - 12);
          ctx.lineTo(lane.gemX - 9, y + TILE / 2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw Player Cube Runner
      const py = H - (s.prow - baseViewRow + 1) * TILE + TILE / 2;
      ctx.save();
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(s.px - 13, py - 13, 26, 26, 7);
      ctx.fill();
      ctx.fillStyle = '#ff2a3d';
      ctx.fillRect(s.px - 6, py - 7, 12, 5);
      ctx.restore();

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
        <div className="text-xs font-bold text-amber-400 font-mono">Prisms: {gems}</div>
      </div>

      <div className="relative w-full aspect-[9/11] max-h-[460px] rounded-2xl overflow-hidden arena-frame touch-none">
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-full block" />
        {!running && (
          <div className="absolute inset-0 bg-black/82 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center">
            <h3 className="text-2xl font-extrabold text-white tracking-tight mb-1">Crossy Dash</h3>
            <p className="text-xs text-slate-300 max-w-xs mb-5">
              Hop across high-speed neon highway lanes and drifting cyan river rafts while collecting golden prisms.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded-xl bg-[#ff2a3d] hover:bg-[#e11d48] text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-red-600/35 cursor-pointer"
            >
              Start Crossing
            </button>
          </div>
        )}
      </div>

      {/* Tactile D-Pad */}
      <div className="grid grid-cols-3 gap-2 w-48">
        <div />
        <button onPointerDown={() => hop(1, 0)} className="h-11 rounded-xl bg-[#ff2a3d] active:scale-95 text-white flex items-center justify-center shadow-md cursor-pointer">
          <ArrowUp className="w-5 h-5" />
        </button>
        <div />
        <button onPointerDown={() => hop(0, -1)} className="h-11 rounded-xl glass-pill active:bg-red-600 text-white flex items-center justify-center cursor-pointer">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button onPointerDown={() => hop(-1, 0)} className="h-11 rounded-xl glass-pill active:bg-red-600 text-white flex items-center justify-center cursor-pointer">
          <ArrowDown className="w-5 h-5" />
        </button>
        <button onPointerDown={() => hop(0, 1)} className="h-11 rounded-xl glass-pill active:bg-red-600 text-white flex items-center justify-center cursor-pointer">
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
