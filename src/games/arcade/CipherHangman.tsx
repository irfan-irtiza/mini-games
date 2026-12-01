import React, { useState, useEffect } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Lightbulb } from 'lucide-react';

const WORD_BANK: Array<{ word: string; category: string; clue: string }> = [
  { word: 'PHOENIX', category: 'Mythology', clue: 'Immortal crimson bird reborn from ashes' },
  { word: 'NEBULA', category: 'Space', clue: 'Giant glowing cloud of interstellar dust & gas' },
  { word: 'CYBORG', category: 'Sci-Fi', clue: 'Being with both organic and mechanical parts' },
  { word: 'QUANTUM', category: 'Science', clue: 'Subatomic physics of probability & superposition' },
  { word: 'SAMURAI', category: 'History', clue: 'Legendary blade-wielding warrior of feudal Japan' },
  { word: 'VOLCANO', category: 'Nature', clue: 'Rupture in planetary crust venting molten magma' },
  { word: 'GLACIER', category: 'Nature', clue: 'Slow-moving river of dense ancient ice' },
  { word: 'FALCON', category: 'Animals', clue: 'Fastest diving bird of prey on Earth' },
  { word: 'PANTHER', category: 'Animals', clue: 'Stealthy melanistic big cat of the jungle' },
  { word: 'ECLIPSE', category: 'Space', clue: 'Astronomical alignment casting cosmic shadow' },
  { word: 'CIPHER', category: 'Tech', clue: 'Algorithm used to encrypt secret messages' },
  { word: 'TITANIUM', category: 'Science', clue: 'Ultra-strong lightweight silver-gray metal' },
  { word: 'VORTEX', category: 'Physics', clue: 'Whirling mass of fluid or plasma pulling inward' },
  { word: 'LABYRINTH', category: 'Mythology', clue: 'Intricate maze built to house the Minotaur' },
  { word: 'COMPASS', category: 'Exploration', clue: 'Magnetic instrument pointing reliably north' },
  { word: 'EMERALD', category: 'Gems', clue: 'Precious vivid green gemstone' },
  { word: 'HORIZON', category: 'Nature', clue: 'Line where earth or sea appears to meet sky' },
  { word: 'SYMPHONY', category: 'Music', clue: 'Elaborate multi-movement orchestral composition' },
];

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const MAX_WRONG = 6;

export const CipherHangman: React.FC<GameProps> = ({ onGameOver }) => {
  const [entry, setEntry] = useState(WORD_BANK[0]);
  const [guessed, setGuessed] = useState<string[]>([]);
  const [showClue, setShowClue] = useState(false);
  const [ended, setEnded] = useState(false);

  const initRound = () => {
    const pick = WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)];
    setEntry(pick);
    setGuessed([]);
    setShowClue(false);
    setEnded(false);
    sounds.playClick();
  };

  useEffect(() => {
    initRound();
  }, []);

  const wrongLetters = guessed.filter(ch => !entry.word.includes(ch));
  const wrongCount = wrongLetters.length;

  const guessLetter = (letter: string) => {
    if (ended || guessed.includes(letter)) return;
    const nextGuessed = [...guessed, letter];
    setGuessed(nextGuessed);

    const isHit = entry.word.includes(letter);
    if (isHit) {
      sounds.playScore();
      const allRevealed = entry.word.split('').every(ch => nextGuessed.includes(ch));
      if (allRevealed) {
        setEnded(true);
        sounds.playVictory();
        const score = Math.max(100, (MAX_WRONG - wrongCount) * 150 + (showClue ? 0 : 150));
        onGameOver({
          score,
          reason: `Decoded "${entry.word}" (${entry.category}) with ${MAX_WRONG - wrongCount} lives remaining!`,
          stats: [
            { label: 'Word Cracked', value: entry.word },
            { label: 'Misses', value: `${wrongCount} / ${MAX_WRONG}` },
          ],
        });
      }
    } else {
      const nextWrong = wrongCount + 1;
      sounds.playInvalid();
      if (nextWrong >= MAX_WRONG) {
        setEnded(true);
        sounds.playDefeat();
        onGameOver({
          score: 0,
          reason: `Signal lost after ${MAX_WRONG} wrong letters — the secret word was "${entry.word}".`,
          stats: [
            { label: 'Hidden Word', value: entry.word },
            { label: 'Category', value: entry.category },
          ],
        });
      }
    }
  };

  // Physical keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toUpperCase();
      if (/^[A-Z]$/.test(k)) guessLetter(k);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="flex flex-col items-center w-full max-w-md mx-auto select-none gap-3">
      {/* Category & Lives Header */}
      <div className="w-full flex items-center justify-between px-4 py-2.5 bg-[#0d0d12] border border-white/10 rounded-2xl">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-red-950/60 border border-red-500/40 text-red-300">
            {entry.category}
          </span>
        </div>
        <div className="text-xs font-bold text-slate-300">
          Shields: <span className="font-mono text-amber-400">{MAX_WRONG - wrongCount}/{MAX_WRONG}</span>
        </div>
        <button
          onClick={() => {
            sounds.playClick();
            setShowClue(true);
          }}
          disabled={showClue}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:text-amber-200 disabled:opacity-40 cursor-pointer"
        >
          <Lightbulb className="w-3.5 h-3.5" />
          <span>{showClue ? 'Clue Active' : 'Hint'}</span>
        </button>
      </div>

      {/* Cyber Gallows SVG Visualizer */}
      <div className="w-full rounded-2xl p-4 arena-frame flex flex-col items-center gap-3">
        <svg viewBox="0 0 200 155" className="w-44 h-36">
          {/* Gallows Frame */}
          <line x1="25" y1="145" x2="105" y2="145" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
          <line x1="55" y1="145" x2="55" y2="15" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
          <line x1="55" y1="15" x2="135" y2="15" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
          <line x1="135" y1="15" x2="135" y2="34" stroke="#ff2a3d" strokeWidth="2.5" />

          {/* 1. Head */}
          {wrongCount >= 1 && (
            <circle cx="135" cy="48" r="14" stroke="#ff2a3d" strokeWidth="3" fill="rgba(255,42,61,0.12)" />
          )}
          {/* 2. Body */}
          {wrongCount >= 2 && (
            <line x1="135" y1="62" x2="135" y2="102" stroke="#ff2a3d" strokeWidth="3" strokeLinecap="round" />
          )}
          {/* 3. Left Arm */}
          {wrongCount >= 3 && (
            <line x1="135" y1="72" x2="112" y2="90" stroke="#ff2a3d" strokeWidth="3" strokeLinecap="round" />
          )}
          {/* 4. Right Arm */}
          {wrongCount >= 4 && (
            <line x1="135" y1="72" x2="158" y2="90" stroke="#ff2a3d" strokeWidth="3" strokeLinecap="round" />
          )}
          {/* 5. Left Leg */}
          {wrongCount >= 5 && (
            <line x1="135" y1="102" x2="116" y2="128" stroke="#ff2a3d" strokeWidth="3" strokeLinecap="round" />
          )}
          {/* 6. Right Leg */}
          {wrongCount >= 6 && (
            <line x1="135" y1="102" x2="154" y2="128" stroke="#ff2a3d" strokeWidth="3" strokeLinecap="round" />
          )}
        </svg>

        {showClue && (
          <div className="text-[11px] font-semibold text-amber-300 bg-amber-950/40 border border-amber-500/30 px-3 py-1 rounded-lg text-center">
            Clue: {entry.clue}
          </div>
        )}

        {/* Word Letter Slots */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 py-1">
          {entry.word.split('').map((ch, idx) => {
            const revealed = guessed.includes(ch) || ended;
            return (
              <div
                key={idx}
                className={`w-8 h-10 sm:w-9 sm:h-11 rounded-lg border-b-2 flex items-center justify-center font-mono text-lg sm:text-xl font-black ${
                  revealed
                    ? guessed.includes(ch)
                      ? 'bg-[#161622] border-emerald-400 text-white'
                      : 'bg-red-950/50 border-red-500 text-red-400'
                    : 'bg-black/50 border-white/25 text-transparent'
                }`}
              >
                {revealed ? ch : '_'}
              </div>
            );
          })}
        </div>
      </div>

      {/* QWERTY Virtual Keyboard */}
      <div className="w-full flex flex-col gap-1.5">
        {ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex items-center justify-center gap-1">
            {row.split('').map(ch => {
              const used = guessed.includes(ch);
              const hit = used && entry.word.includes(ch);
              return (
                <button
                  key={ch}
                  disabled={used || ended}
                  onClick={() => guessLetter(ch)}
                  className={`h-10 min-w-[28px] sm:min-w-[34px] flex-1 max-w-[38px] rounded-lg font-black text-xs border transition-all cursor-pointer ${
                    hit
                      ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300'
                      : used
                      ? 'bg-red-950/40 border-red-900/50 text-slate-600 line-through'
                      : 'bg-[#151520] hover:bg-[#ff2a3d] border-white/10 text-white active:scale-90'
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
