import React, { useState, useRef, useEffect } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

const PADS = [
  { id: 0, label: 'RED', freq: 329.63, activeClass: 'bg-[#ff2a3d] shadow-[0_0_35px_#ff2a3d] border-white scale-95', idleClass: 'bg-red-950/60 border-red-500/40 hover:border-red-400' },
  { id: 1, label: 'CYAN', freq: 440.0, activeClass: 'bg-[#38bdf8] shadow-[0_0_35px_#38bdf8] border-white scale-95', idleClass: 'bg-cyan-950/60 border-cyan-500/40 hover:border-cyan-400' },
  { id: 2, label: 'GOLD', freq: 554.37, activeClass: 'bg-[#facc15] shadow-[0_0_35px_#facc15] border-white scale-95', idleClass: 'bg-amber-950/60 border-amber-500/40 hover:border-amber-400' },
  { id: 3, label: 'EMERALD', freq: 659.25, activeClass: 'bg-[#10b981] shadow-[0_0_35px_#10b981] border-white scale-95', idleClass: 'bg-emerald-950/60 border-emerald-500/40 hover:border-emerald-400' },
];

let sharedPulseCtx: AudioContext | null = null;

const playPadTone = (freq: number) => {
  if (sounds.isMuted()) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!sharedPulseCtx || sharedPulseCtx.state === 'closed') {
      sharedPulseCtx = new AudioCtx();
    }
    if (sharedPulseCtx.state === 'suspended') {
      sharedPulseCtx.resume().catch(() => {});
    }
    const ctx = sharedPulseCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.24, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch {}
};

export const PulseMemory: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const [sequence, setSequence] = useState<number[]>([]);
  const [userStep, setUserStep] = useState(0);
  const [litPad, setLitPad] = useState<number | null>(null);
  const [phase, setPhase] = useState<'idle' | 'showing' | 'input'>('idle');
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const cancelRef = useRef(false);

  useEffect(() => {
    cancelRef.current = false;
    return () => {
      cancelRef.current = true;
    };
  }, []);

  const TARGET_ROUNDS = 12;

  const playSequence = async (seq: number[]) => {
    setPhase('showing');
    const stepDelay = Math.max(260, 520 - seq.length * 18);
    await new Promise(r => setTimeout(r, 450));
    for (const padId of seq) {
      if (cancelRef.current) return;
      setLitPad(padId);
      playPadTone(PADS[padId].freq);
      await new Promise(r => setTimeout(r, stepDelay * 0.65));
      setLitPad(null);
      await new Promise(r => setTimeout(r, stepDelay * 0.35));
    }
    if (!cancelRef.current) {
      setUserStep(0);
      setPhase('input');
    }
  };

  const startNewGame = () => {
    cancelRef.current = false;
    const first = [Math.floor(Math.random() * 4)];
    setSequence(first);
    setRound(1);
    setScore(0);
    onScoreUpdate?.(0);
    playSequence(first);
  };

  const handlePadTap = (padId: number) => {
    if (phase !== 'input') return;
    setLitPad(padId);
    playPadTone(PADS[padId].freq);
    setTimeout(() => setLitPad(null), 180);

    if (sequence[userStep] !== padId) {
      // Mistake!
      cancelRef.current = true;
      setPhase('idle');
      sounds.playDefeat();
      onGameOver({
        score,
        reason: `Missed note #${userStep + 1} during Round ${round} (completed ${round - 1} full sequences).`,
        stats: [
          { label: 'Rounds Cleared', value: round - 1 },
          { label: 'Sequence Length', value: sequence.length },
        ],
      });
      return;
    }

    const nextStep = userStep + 1;
    if (nextStep === sequence.length) {
      const nextScore = score + round * 50;
      setScore(nextScore);
      onScoreUpdate?.(nextScore);

      if (round >= TARGET_ROUNDS) {
        cancelRef.current = true;
        setPhase('idle');
        sounds.playVictory();
        onGameOver({
          score: nextScore + 500,
          reason: `Mastered all ${TARGET_ROUNDS} escalating memory pulse rounds without a single error!`,
          stats: [{ label: 'Max Sequence', value: `${TARGET_ROUNDS} tones` }],
        });
      } else {
        const nextSeq = [...sequence, Math.floor(Math.random() * 4)];
        setSequence(nextSeq);
        setRound(r => r + 1);
        playSequence(nextSeq);
      }
    } else {
      setUserStep(nextStep);
    }
  };

  return (
    <div className="flex flex-col items-center w-full max-w-sm mx-auto select-none gap-4">
      <div className="w-full flex items-center justify-between px-4 py-2.5 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div>
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Round</span>
          <span className="text-lg font-black font-mono text-white">{round} / {TARGET_ROUNDS}</span>
        </div>
        <div className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-black border border-white/10 text-amber-300">
          {phase === 'idle' ? 'Ready' : phase === 'showing' ? 'Watch Pattern...' : `Repeat (${userStep}/${sequence.length})`}
        </div>
        <div className="text-right">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">Score</span>
          <span className="text-lg font-black font-mono text-amber-400">{score}</span>
        </div>
      </div>

      {/* 4-Pad Circular Cyber Synth */}
      <div className="relative w-full aspect-square max-w-[340px] rounded-full p-4 arena-frame grid grid-cols-2 gap-3.5">
        {PADS.map(pad => {
          const isLit = litPad === pad.id;
          const cornerRadius =
            pad.id === 0
              ? 'rounded-tl-full rounded-2xl'
              : pad.id === 1
              ? 'rounded-tr-full rounded-2xl'
              : pad.id === 2
              ? 'rounded-bl-full rounded-2xl'
              : 'rounded-br-full rounded-2xl';

          return (
            <button
              key={pad.id}
              onPointerDown={() => handlePadTap(pad.id)}
              disabled={phase !== 'input'}
              className={`${cornerRadius} border-2 transition-all duration-100 flex items-center justify-center font-black text-xs tracking-widest cursor-pointer ${
                isLit ? pad.activeClass : pad.idleClass
              }`}
            >
              <span className={isLit ? 'text-black' : 'text-white/50'}>{pad.label}</span>
            </button>
          );
        })}

        {/* Center Core Button */}
        <button
          onClick={startNewGame}
          disabled={phase !== 'idle'}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full bg-[#07070b] border-4 border-[#ff2a3d] shadow-[0_0_25px_rgba(255,42,61,0.45)] flex flex-col items-center justify-center cursor-pointer disabled:cursor-default"
        >
          <span className="text-[10px] font-black uppercase tracking-widest text-red-400">
            {phase === 'idle' ? 'PLAY' : 'PULSE'}
          </span>
          <span className="text-xl font-black font-mono text-white">
            {phase === 'idle' ? '▶' : round}
          </span>
        </button>
      </div>
    </div>
  );
};
