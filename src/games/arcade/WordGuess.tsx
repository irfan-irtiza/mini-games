import React, { useState, useEffect, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';

// Built-in offline strictly 5-letter dictionary
const WORD_LIST = [
  'APPLE', 'BEACH', 'BRAIN', 'BREAD', 'CHESS', 'CLOUD', 'CROWN', 'DANCE', 'DREAM', 'EARTH',
  'FLAME', 'FRUIT', 'GHOST', 'GRAPE', 'HEART', 'HOUSE', 'LIGHT', 'MAGIC', 'MONEY', 'MUSIC',
  'NIGHT', 'OCEAN', 'PAINT', 'PIZZA', 'PLANT', 'QUEEN', 'RIVER', 'SMILE', 'SPACE', 'STORM',
  'TIGER', 'TRAIN', 'WATER', 'WORLD', 'YOUTH', 'ZEBRA', 'ALBUM', 'ANGEL', 'ARROW', 'BEAST',
  'BLAST', 'BLOOM', 'BRAVE', 'BRICK', 'CANDY', 'CHAMP', 'CHARM', 'CHIEF', 'CLOCK', 'COMET',
  'CORAL', 'CRANE', 'CRISP', 'DEVIL', 'DISCO', 'DRIVE', 'EAGLE', 'FABLE', 'FAIRY', 'FEAST',
  'FIBER', 'FIELD', 'FLASH', 'FROST', 'GIANT', 'GLOBE', 'GRACE', 'GRAIN', 'GRAVE', 'GREEN',
  'GUARD', 'HAPPY', 'HAVEN', 'HONEY', 'HOTEL', 'IMAGE', 'JEWEL', 'JOKER', 'JUDGE', 'KNIFE',
  'ARMOR', 'LEMON', 'BEARS', 'LUCKY', 'LUNAR', 'MANGO', 'MARCH', 'MEDAL', 'METAL', 'GLASS',
  'MODEL', 'MOTOR', 'NOBLE', 'NORTH', 'NOVEL', 'OLIVE', 'ORBIT', 'PANEL', 'PEARL', 'EMBER',
  'PILOT', 'POWER', 'PRIDE', 'PULSE', 'QUEST', 'RADAR', 'RADIO', 'RAVEN', 'ROBOT', 'ROYAL',
  'SHARK', 'BLADE', 'SHINE', 'SKULL', 'SMART', 'SOLAR', 'SPARK', 'SPEED', 'SPICE', 'SPIRE',
  'STEEL', 'SUGAR', 'SWORD', 'SABLE', 'TOWER', 'VALOR', 'VAPOR', 'VIPER', 'VIVID', 'WAGON',
].filter(w => w.length === 5);

type LetterStatus = 'correct' | 'present' | 'absent' | 'empty';

export const WordGuess: React.FC<GameProps> = ({ onGameOver }) => {
  const [targetWord, setTargetWord] = useState<string>(() => {
    return WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)];
  });

  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [gameStatus, setGameStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [invalidNotice, setInvalidNotice] = useState<string | null>(null);

  // New Game
  const startNewWord = () => {
    const next = WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)];
    setTargetWord(next);
    setGuesses([]);
    setCurrentGuess('');
    setGameStatus('playing');
    setInvalidNotice(null);
  };

  // Evaluate colors for a submitted guess row
  const getRowStatuses = (guess: string, target: string): LetterStatus[] => {
    const statuses: LetterStatus[] = Array(5).fill('absent');
    const targetArr = target.split('');
    const guessArr = guess.split('');

    // First pass: Greens
    guessArr.forEach((char, i) => {
      if (char === targetArr[i]) {
        statuses[i] = 'correct';
        targetArr[i] = '#'; // Mark consumed
      }
    });

    // Second pass: Yellows
    guessArr.forEach((char, i) => {
      if (statuses[i] !== 'correct') {
        const foundIdx = targetArr.indexOf(char);
        if (foundIdx !== -1) {
          statuses[i] = 'present';
          targetArr[foundIdx] = '#';
        }
      }
    });

    return statuses;
  };

  // Keyboard letter input
  const handleKeyInput = useCallback((key: string) => {
    if (gameStatus !== 'playing') return;

    if (key === 'ENTER') {
      if (currentGuess.length < 5) {
        sounds.playInvalid();
        setInvalidNotice('Must be 5 letters!');
        setTimeout(() => setInvalidNotice(null), 1500);
        return;
      }

      sounds.playMove();
      const newGuesses = [...guesses, currentGuess];
      setGuesses(newGuesses);
      setCurrentGuess('');

      if (currentGuess === targetWord) {
        // Victory!
        sounds.playVictory();
        setGameStatus('won');
        onGameOver({
          score: (7 - newGuesses.length) * 100,
          reason: `Cracked the hidden word "${targetWord}" in ${newGuesses.length} ${newGuesses.length === 1 ? 'attempt' : 'attempts'}!`,
          stats: [{ label: 'Secret Word', value: targetWord }, { label: 'Guesses Used', value: `${newGuesses.length}/6` }],
        });
      } else if (newGuesses.length === 6) {
        // Lost
        sounds.playDefeat();
        setGameStatus('lost');
        onGameOver({
          score: 0,
          reason: `Ran out of guesses — the secret word was "${targetWord}".`,
          stats: [{ label: 'Secret Word', value: targetWord }, { label: 'Guesses Used', value: '6/6' }],
        });
      }
    } else if (key === 'BACKSPACE') {
      sounds.playClick();
      setCurrentGuess(prev => prev.slice(0, -1));
    } else if (/^[A-Z]$/.test(key) && currentGuess.length < 5) {
      sounds.playClick();
      setCurrentGuess(prev => prev + key);
    }
  }, [currentGuess, gameStatus, guesses, onGameOver, targetWord]);

  // Physical keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      if (key === 'ENTER' || key === 'BACKSPACE') {
        e.preventDefault();
        handleKeyInput(key);
      } else if (/^[A-Z]$/.test(key)) {
        handleKeyInput(key);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKeyInput]);

  // Map keyboard key status
  const keyStatuses: Record<string, LetterStatus> = {};
  guesses.forEach(guess => {
    const statuses = getRowStatuses(guess, targetWord);
    guess.split('').forEach((char, i) => {
      const cur = keyStatuses[char];
      const next = statuses[i];
      if (next === 'correct') keyStatuses[char] = 'correct';
      else if (next === 'present' && cur !== 'correct') keyStatuses[char] = 'present';
      else if (!cur) keyStatuses[char] = 'absent';
    });
  });

  const KEYBOARD_ROWS = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE'],
  ];

  return (
    <div className="flex flex-col items-center justify-center p-2 max-w-md mx-auto w-full select-none">
      {/* Target Word Toast if lost */}
      {gameStatus === 'lost' && (
        <div className="text-xs font-bold text-rose-300 px-4 py-1.5 rounded-full bg-rose-950/60 border border-rose-500/40 mb-3 animate-bounce">
          The word was: <span className="text-white font-black">{targetWord}</span>
        </div>
      )}

      {invalidNotice && (
        <div className="text-xs font-bold text-amber-300 px-3 py-1 rounded-full bg-amber-950/60 border border-amber-500/40 mb-2 animate-pulse">
          {invalidNotice}
        </div>
      )}

      {/* 6x5 Letter Grid */}
      <div className="grid grid-rows-6 gap-1.5 mb-4 p-3 rounded-3xl bg-slate-900 border-4 border-slate-800 shadow-2xl">
        {Array.from({ length: 6 }).map((_, rIdx) => {
          const isCurrentRow = rIdx === guesses.length;
          const guess = guesses[rIdx] || (isCurrentRow ? currentGuess : '');
          const rowStatuses = guesses[rIdx] ? getRowStatuses(guesses[rIdx], targetWord) : [];

          return (
            <div key={rIdx} className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 5 }).map((_, cIdx) => {
                const char = guess[cIdx] || '';
                const status = rowStatuses[cIdx];

                return (
                  <div
                    key={cIdx}
                    className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl border-2 flex items-center justify-center font-black text-lg transition-all duration-300 ${
                      status === 'correct'
                        ? 'bg-emerald-600 border-emerald-500 text-white shadow-md'
                        : status === 'present'
                        ? 'bg-amber-500 border-amber-400 text-slate-950 shadow-md'
                        : status === 'absent'
                        ? 'bg-slate-800 border-slate-700 text-slate-400'
                        : char
                        ? 'bg-slate-800/90 border-indigo-500 text-white scale-105'
                        : 'bg-slate-950 border-slate-800 text-transparent'
                    }`}
                  >
                    {char}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* On-Screen Virtual Keyboard */}
      <div className="flex flex-col gap-1.5 w-full max-w-[380px]">
        {KEYBOARD_ROWS.map((row, ri) => (
          <div key={ri} className="flex justify-center gap-1">
            {row.map(k => {
              const status = keyStatuses[k];
              const isAction = k === 'ENTER' || k === 'BACKSPACE';

              return (
                <button
                  key={k}
                  onClick={() => handleKeyInput(k)}
                  className={`h-11 rounded-lg font-bold text-xs uppercase flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer ${
                    isAction ? 'px-2.5 sm:px-3 text-[10px]' : 'w-8 sm:w-9'
                  } ${
                    status === 'correct'
                      ? 'bg-emerald-600 text-white'
                      : status === 'present'
                      ? 'bg-amber-500 text-slate-950 font-black'
                      : status === 'absent'
                      ? 'bg-slate-900/90 text-slate-600 border border-white/5'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {k === 'BACKSPACE' ? '⌫' : k}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {gameStatus !== 'playing' && (
        <button
          onClick={startNewWord}
          className="mt-4 px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase shadow-lg shadow-indigo-600/30 cursor-pointer"
        >
          Guess Another Word
        </button>
      )}
    </div>
  );
};
