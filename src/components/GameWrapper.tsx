import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  RotateCcw,
  BookOpen,
  Gamepad2,
  Target,
  Lightbulb,
  X,
  Volume2,
  VolumeX,
  Users,
  Bot,
  Trophy,
  Settings,
  Crown,
  Skull,
  Handshake,
  Sparkles,
  Clock,
  Award,
  LogOut,
} from 'lucide-react';
import { GameMetadata, GamePlayMode, GameDifficulty, GamePlayer, GameOverResult } from '../games/types';
import { getGameManual } from '../games/manuals';
import { sounds } from '../utils/audio';
import { pushNotifications } from '../utils/notifications';
import { storage, PlayerProfile } from '../utils/storage';
import { GameIcon } from './GameIcon';

interface GameWrapperProps {
  game: GameMetadata;
  activeProfile: PlayerProfile;
  historyView?: 'hub' | 'profile' | 'game' | 'game-active' | 'rules';
  onPushSubView?: (view: 'game-active' | 'rules', gameId: string) => void;
  onBackToHub: () => void;
}

const getFallbackReason = (
  game: GameMetadata,
  isDraw: boolean,
  winnerName: string,
  isDefeat: boolean,
  score?: number
): string => {
  if (isDraw) {
    return `Both sides finished evenly matched in ${game.title}.`;
  }
  const map: Record<string, string> = {
    chess: `${winnerName} delivered a decisive checkmate on the king.`,
    checkers: `${winnerName} captured or trapped all opposing checkers.`,
    'connect-four': `${winnerName} connected 4 matching discs in a row!`,
    othello: `${winnerName} controlled the majority of discs on the board.`,
    mancala: `${winnerName} collected more seeds in their Mancala store.`,
    'dots-and-boxes': `${winnerName} closed the highest number of territory boxes.`,
    gomoku: `${winnerName} aligned 5 consecutive stones in an unbroken line!`,
    battleship: `${winnerName} located and sank the entire enemy naval fleet!`,
    backgammon: `${winnerName} bore off all 15 checkers first.`,
    'chinese-checkers': `${winnerName} marched all marbles into the opposite star triangle.`,
    'nine-mens-morris': `${winnerName} reduced the opponent below 3 pieces or blocked all moves.`,
    'ultimate-ttt': `${winnerName} claimed 3 mini-boards in a macro-grid line!`,
    'snakes-and-ladders': `${winnerName} reached Square 100 first!`,
    ludo: `${winnerName} guided all 4 tokens safely into the center Home.`,
    uno: `${winnerName} emptied their entire hand first!`,
    pong: `${winnerName} reached the target match score first!`,
    'air-hockey': `${winnerName} scored the decisive winning goal!`,
    blackjack: isDefeat
      ? 'Dealer beat your hand or your hand busted over 21.'
      : `Beat the dealer to bank ${score ?? 0} chips!`,
    solitaire: 'Stacked all 52 cards Ace-through-King across all 4 foundations!',
    freecell: 'Cleared all cascades and built all 4 suit foundations to King!',
    'spider-solitaire': 'Completed all 8 King-to-Ace suit runs!',
    'game-2048': `Merged tiles to reach a final score of ${score ?? 0}.`,
    'tetris-snake': `Arcade run concluded with ${score ?? 0} points.`,
    'brick-breaker': `Smashed bricks for a total of ${score ?? 0} points.`,
    'pac-maze': `Cleared pellets across the maze for ${score ?? 0} points.`,
    'flappy-bird': `Navigated pipes to finish with ${score ?? 0} points.`,
    'space-invaders': `Defended the sector and scored ${score ?? 0} points.`,
    minesweeper: isDefeat
      ? 'Detonated a hidden mine on the grid.'
      : 'Disarmed the entire minefield without triggering a single mine!',
    sudoku: 'Solved all 81 cells across every row, column, and 3×3 block!',
    'memory-match': 'Matched every hidden icon pair on the board!',
    'word-guess': isDefeat
      ? 'Ran out of attempts before uncovering the secret 5-letter word.'
      : 'Decoded the hidden 5-letter word before running out of tries!',
    nonogram: 'Revealed the complete pixel artwork using row & column clues!',
    codebreaker: isDefeat
      ? 'Exhausted all 10 deduction rows before cracking the secret code.'
      : 'Cracked the exact 4-peg secret color sequence!',
    'tower-of-hanoi': 'Transferred the entire pyramid cleanly to Tower C!',
    'sliding-puzzle': 'Ordered all 15 tiles sequentially from 1 to 15!',
  };
  return (
    map[game.id] ||
    (isDefeat
      ? `Match concluded in ${game.title}. Ready for a rematch?`
      : `${winnerName} outplayed the challenge to win ${game.title}!`)
  );
};

const formatTime = (secs: number) => {
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
};

const MatchClock: React.FC<{
  active: boolean;
  resetTrigger: number;
  elapsedRef: React.MutableRefObject<number>;
}> = React.memo(({ active, resetTrigger, elapsedRef }) => {
  const [secs, setSecs] = useState(0);

  useEffect(() => {
    setSecs(0);
    elapsedRef.current = 0;
  }, [resetTrigger, elapsedRef]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      setSecs(prev => {
        const next = prev + 1;
        elapsedRef.current = next;
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [active, elapsedRef]);

  return (
    <div className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-xl glass-well text-[11px] sm:text-xs font-mono font-bold text-red-400 shrink-0">
      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
      <span>{formatTime(secs)}</span>
    </div>
  );
});

export const GameWrapper: React.FC<GameWrapperProps> = ({
  game,
  activeProfile,
  historyView = 'game',
  onPushSubView,
  onBackToHub,
}) => {
  // Pre-game setup modal states
  const [isConfigured, setIsConfigured] = useState(game.maxPlayers <= 1);
  const [playMode, setPlayMode] = useState<GamePlayMode>(game.supportsBot ? 'bot' : 'solo');
  const [difficulty, setDifficulty] = useState<GameDifficulty>('medium');
  const [playerCount, setPlayerCount] = useState<number>(Math.min(2, game.maxPlayers));

  const [players, setPlayers] = useState<GamePlayer[]>([
    { id: activeProfile.id, name: activeProfile.name, color: activeProfile.avatarColor, isBot: false },
    { id: 'bot_1', name: 'AI Bot', color: '#38bdf8', isBot: true },
  ]);

  // In-game states
  const [gameKey, setGameKey] = useState(1);
  const [clockResetKey, setClockResetKey] = useState(1);
  const [turnInfo, setTurnInfo] = useState<string>('');
  const [currentScore, setCurrentScore] = useState<number | null>(null);
  const [scorePulse, setScorePulse] = useState(false);
  const prevScoreRef = useRef<number | null>(null);
  const scorePulseTimerRef = useRef<number | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [isMuted, setIsMuted] = useState(() => sounds.isMuted());
  const [gameOverResult, setGameOverResult] = useState<GameOverResult | null>(null);
  const [isNewBestScore, setIsNewBestScore] = useState(false);

  const elapsedRef = useRef(0);
  const playersRef = useRef(players);
  playersRef.current = players;
  const prevHistoryViewRef = useRef(historyView);

  const showRulesModal = historyView === 'rules';

  const openRules = useCallback(() => {
    sounds.playClick();
    onPushSubView?.('rules', game.id);
  }, [game.id, onPushSubView]);

  const closeRules = useCallback(() => {
    sounds.playClick();
    if (historyView === 'rules') {
      window.history.back();
    }
  }, [historyView]);

  const resumeFromExitConfirm = useCallback(() => {
    sounds.playClick();
    setShowExitConfirm(false);
    if (isConfigured && historyView === 'game') {
      onPushSubView?.('game-active', game.id);
    }
  }, [game.id, historyView, isConfigured, onPushSubView]);

  // React cleanly when browser/hardware Back pops from 'game-active' -> 'game'
  useEffect(() => {
    const prev = prevHistoryViewRef.current;
    prevHistoryViewRef.current = historyView;

    if (prev === 'game-active' && historyView === 'game') {
      if (isConfigured && !gameOverResult && elapsedRef.current >= 4) {
        sounds.playClick();
        setShowExitConfirm(true);
      } else {
        onBackToHub();
      }
    } else if (historyView === 'game-active') {
      setShowExitConfirm(false);
    }
  }, [gameOverResult, historyView, isConfigured, onBackToHub]);

  // Escape key support for modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showRulesModal) {
        closeRules();
      } else if (showExitConfirm) {
        resumeFromExitConfirm();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeRules, resumeFromExitConfirm, showExitConfirm, showRulesModal]);

  const requestBackToHub = () => {
    sounds.playClick();
    if (isConfigured && !gameOverResult && elapsedRef.current >= 4) {
      if (historyView === 'game-active') {
        // Pop 'game-active' -> 'game' naturally so the state machine opens Exit Confirm!
        window.history.back();
      } else {
        setShowExitConfirm(true);
      }
    } else {
      onBackToHub();
    }
  };

  // Update players when setup parameters change
  useEffect(() => {
    const colors = ['#ff2a3d', '#38bdf8', '#f59e0b', '#10b981'];
    const newPlayers: GamePlayer[] = [];

    newPlayers.push({
      id: activeProfile.id,
      name: activeProfile.name,
      color: activeProfile.avatarColor || colors[0],
      isBot: false,
    });

    if (playMode === 'bot') {
      for (let i = 1; i < playerCount; i++) {
        newPlayers.push({
          id: `bot_${i}`,
          name: playerCount === 2 ? 'AI Bot' : `Bot ${i}`,
          color: colors[i % colors.length],
          isBot: true,
        });
      }
    } else {
      for (let i = 1; i < playerCount; i++) {
        newPlayers.push({
          id: `player_${i + 1}`,
          name: `Player ${i + 1}`,
          color: colors[i % colors.length],
          isBot: false,
        });
      }
    }

    setPlayers(newPlayers);
  }, [activeProfile, playerCount, playMode]);

  // Track recently played in storage
  useEffect(() => {
    storage.addRecentlyPlayed(game.id);
  }, [game.id]);

  // Launch multi-burst celebration confetti
  const triggerConfetti = () => {
    try {
      const palette = ['#ff2a3d', '#facc15', '#ffffff', '#fb7185', '#38bdf8'];
      confetti({
        particleCount: 75,
        spread: 75,
        origin: { y: 0.62 },
        colors: palette,
      });
      setTimeout(() => {
        try {
          confetti({
            particleCount: 45,
            angle: 60,
            spread: 55,
            origin: { x: 0.1, y: 0.65 },
            colors: palette,
          });
          confetti({
            particleCount: 45,
            angle: 120,
            spread: 55,
            origin: { x: 0.9, y: 0.65 },
            colors: palette,
          });
        } catch {}
      }, 220);
    } catch {}
  };

  const handleGameOver = useCallback(
    (result: GameOverResult) => {
      const finalTime = result.timeSeconds ?? elapsedRef.current;
      const prevStats = storage.getGameStats(game.id);
      const beatBest =
        result.score !== undefined &&
        result.score > 0 &&
        (prevStats.highScore === undefined || result.score > prevStats.highScore);
      setIsNewBestScore(beatBest);

      const resolvedResult: GameOverResult = { ...result, timeSeconds: finalTime };
      setGameOverResult(resolvedResult);

      const matchedWinner = playersRef.current.find(p => p.id === result.winnerId);
      const isPvpHumanWin = matchedWinner ? !matchedWinner.isBot : false;
      const isUserWin =
        result.winnerId === activeProfile.id ||
        (!result.winnerId && !result.isDraw && (result.score ?? 0) > 0);
      const isDraw = Boolean(result.isDraw);

      if (beatBest && result.score !== undefined) {
        pushNotifications.notifyHighScore(game.title, result.score);
      } else if (isUserWin || isPvpHumanWin) {
        pushNotifications.notifyVictory(
          game.title,
          result.reason || `${matchedWinner?.name || activeProfile.name} won the match.`
        );
      }

      if (isUserWin || isPvpHumanWin) {
        triggerConfetti();
      }

      if (isUserWin) {
        storage.recordGameResult(game.id, 'win', result.score, finalTime);
      } else if (isDraw) {
        storage.recordGameResult(game.id, 'draw', result.score, finalTime);
      } else {
        storage.recordGameResult(game.id, 'loss', result.score, finalTime);
      }
    },
    [activeProfile.id, game.id]
  );

  const handleScoreUpdate = useCallback((score: number) => {
    setCurrentScore(score);
    if (prevScoreRef.current !== null && score > prevScoreRef.current) {
      setScorePulse(true);
      if (scorePulseTimerRef.current) window.clearTimeout(scorePulseTimerRef.current);
      scorePulseTimerRef.current = window.setTimeout(() => setScorePulse(false), 360);
    }
    prevScoreRef.current = score;
  }, []);

  const handleTurnChange = useCallback((text: string) => {
    setTurnInfo(text);
  }, []);

  const restartGame = () => {
    sounds.playClick();
    setGameKey(k => k + 1);
    setClockResetKey(k => k + 1);
    setGameOverResult(null);
    setIsNewBestScore(false);
    setCurrentScore(null);
    setTurnInfo('');
  };

  const toggleSound = () => {
    const next = sounds.toggleMute();
    setIsMuted(next);
  };

  const GameComponent = game.component;
  const gameManual = getGameManual(game);

  return (
    <div className="flex flex-col min-h-screen studio-backdrop text-slate-100 pt-[62px] sm:pt-[72px]">
      {/* Fixed Floating iOS Liquid Glass Stage Bar */}
      <div className="fixed top-2 inset-x-2 sm:top-2.5 sm:inset-x-4 z-40 pointer-events-none">
        <header className="pointer-events-auto relative max-w-6xl mx-auto rounded-[20px] glass-panel px-2.5 sm:px-5 py-2 sm:py-2.5">
          <div className="relative z-10 flex items-center justify-between gap-1.5 sm:gap-2">
          {/* Back & Game Info */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink">
            <button
              onClick={requestBackToHub}
              className="w-8 h-8 sm:w-auto flex items-center justify-center gap-1.5 px-0 sm:px-3 py-1.5 rounded-xl glass-btn text-slate-200 hover:text-white text-xs font-bold cursor-pointer shrink-0"
              title="Back to Lounge"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Lounge</span>
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
              <div className="w-7 h-7 sm:w-9 sm:h-9 shrink-0">
                <GameIcon gameId={game.id} className="w-full h-full" fallback={game.icon} />
              </div>
              <div className="min-w-0">
                <h2 className="font-extrabold text-xs sm:text-base leading-tight text-white truncate max-w-[100px] xs:max-w-[150px] sm:max-w-none">{game.title}</h2>
                <span className="text-[9px] sm:text-[10px] text-slate-400 uppercase font-semibold hidden xs:inline">{game.categoryLabel}</span>
              </div>
            </div>
          </div>

          {/* Center Stage Info (Timer / Turn / Score) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <MatchClock
              active={isConfigured && !gameOverResult && !showRulesModal && !showExitConfirm}
              resetTrigger={clockResetKey}
              elapsedRef={elapsedRef}
            />

            {turnInfo && (() => {
              const isBotThinking = /bot|ai|thinking/i.test(turnInfo);
              return (
                <div
                  className={`hidden md:inline-flex items-center gap-2 text-xs font-semibold px-3 py-1 rounded-full border ${
                    isBotThinking
                      ? 'bg-red-950/45 border-red-500/40 text-red-200'
                      : 'bg-white/[0.05] border-white/10 text-slate-200'
                  }`}
                >
                  {isBotThinking && (
                    <span className="inline-flex items-center gap-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a3d] thinking-dot" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a3d] thinking-dot" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a3d] thinking-dot" />
                    </span>
                  )}
                  <span>{turnInfo}</span>
                </div>
              );
            })()}
            {currentScore !== null && (
              <div className="text-[11px] sm:text-xs font-black text-amber-400 px-2 sm:px-3 py-1 rounded-full bg-amber-950/40 border border-amber-500/40">
                Score: {currentScore}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {game.maxPlayers > 1 && (
              <button
                onClick={() => {
                  sounds.playClick();
                  setIsConfigured(false);
                }}
                className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl glass-btn text-slate-300 hover:text-white cursor-pointer shrink-0"
                title="Match Setup"
              >
                <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}

            <button
              onClick={openRules}
              className="w-8 h-8 sm:w-auto sm:px-2.5 sm:h-9 flex items-center justify-center gap-1.5 rounded-xl glass-btn text-slate-200 hover:text-white cursor-pointer shrink-0"
              title="Game Manual — How to Play"
              aria-label="Open Game Manual"
            >
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#ff2a3d]" />
              <span className="hidden sm:inline text-xs font-bold">Manual</span>
            </button>

            <button
              onClick={toggleSound}
              className={`w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl glass-btn cursor-pointer shrink-0 ${
                isMuted ? 'text-slate-500' : 'border-red-500/40 text-red-400'
              }`}
              title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
            </button>

            <button
              onClick={restartGame}
              className="w-8 h-8 sm:w-auto flex items-center justify-center gap-1.5 px-0 sm:px-3 py-1.5 rounded-xl glass-btn-crimson text-white font-bold text-xs uppercase tracking-wider cursor-pointer shrink-0"
              title="Restart Game"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </button>
          </div>
        </div>
      </header>
      </div>

      {/* Main Game Stage */}
      <main className="flex-1 flex flex-col items-center justify-center p-2 sm:p-4 overflow-x-hidden">
        {/* Pre-Game Configuration Modal (for multi-player / bot games before match start) */}
        {!isConfigured && game.maxPlayers > 1 ? (
          <div className="relative w-full max-w-md p-6 rounded-3xl glass-surface flex flex-col gap-5 animate-scale-up">
            {/* Top-Right Corner Manual Pill */}
            <button
              onClick={openRules}
              className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-pill text-[11px] font-bold text-slate-100 hover:text-white cursor-pointer"
              aria-label={`Open ${game.title} manual`}
            >
              <BookOpen className="w-3.5 h-3.5 text-[#ff2a3d]" />
              <span>Manual</span>
            </button>

            <div className="text-center pt-1">
              <div className="w-16 h-16 mx-auto mb-2 shrink-0">
                <GameIcon gameId={game.id} className="w-full h-full" fallback={game.icon} />
              </div>
              <h3 className="text-xl font-black text-white">{game.title} Setup</h3>
              <p className="text-xs text-slate-400 mt-1">{game.subtitle}</p>
            </div>

            {/* Mode selection */}
            <div>
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2">
                Game Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                {game.supportsBot && (
                  <button
                    onClick={() => {
                      sounds.playClick();
                      setPlayMode('bot');
                    }}
                    className={`flex items-center justify-center gap-2 p-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                      playMode === 'bot'
                        ? 'bg-[#ff2a3d] border-red-500 text-white shadow-lg shadow-red-600/30'
                        : 'bg-black border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Bot className="w-4 h-4" />
                    <span>Solo vs AI Bot</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    sounds.playClick();
                    setPlayMode('pass-and-play');
                  }}
                  className={`flex items-center justify-center gap-2 p-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                    playMode === 'pass-and-play'
                      ? 'bg-[#ff2a3d] border-red-500 text-white shadow-lg shadow-red-600/30'
                      : 'bg-black border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Pass & Play</span>
                </button>
              </div>
            </div>

            {/* AI Difficulty (if bot mode) */}
            {playMode === 'bot' && game.difficultyLevels && (
              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2">
                  Bot Difficulty
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {game.difficultyLevels.map(lvl => (
                    <button
                      key={lvl}
                      onClick={() => {
                        sounds.playClick();
                        setDifficulty(lvl);
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-bold uppercase transition-all cursor-pointer ${
                        difficulty === lvl
                          ? 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-600/30'
                          : 'bg-black border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Player Count Selection (for games supporting 3-4 players like Ludo, Snakes & Ladders, UNO) */}
            {game.maxPlayers > 2 && (
              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2">
                  Number of Players
                </label>
                <div className="flex gap-2">
                  {Array.from({ length: game.maxPlayers - game.minPlayers + 1 }).map((_, i) => {
                    const count = game.minPlayers + i;
                    if (count < 2) return null;
                    return (
                      <button
                        key={count}
                        onClick={() => {
                          sounds.playClick();
                          setPlayerCount(count);
                        }}
                        className={`flex-1 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          playerCount === count
                            ? 'bg-[#ff2a3d] border-red-500 text-white'
                            : 'bg-black border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {count} Players
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Start Match Button */}
            <button
              onClick={() => {
                sounds.playScore();
                setIsConfigured(true);
                onPushSubView?.('game-active', game.id);
              }}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#ff2a3d] to-[#dc2626] hover:from-[#e11d48] hover:to-[#b91c1c] text-white font-black text-sm uppercase tracking-wider shadow-xl shadow-red-600/30 transition-all active:scale-98 cursor-pointer mt-2"
            >
              Start Game Now
            </button>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center">
            {/* Universal Top-Right Corner Manual Bar on Every Game */}
            <div className="w-full max-w-2xl flex items-center justify-end px-1 mb-1.5">
              <button
                onClick={openRules}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill text-[11px] font-bold text-slate-100 hover:text-white cursor-pointer active:scale-95 transition-transform"
                aria-label={`Open ${game.title} manual`}
              >
                <BookOpen className="w-3.5 h-3.5 text-[#ff2a3d]" />
                <span>Manual</span>
              </button>
            </div>

            <div
              className={`game-studio-stage ${scorePulse ? 'score-pulse' : ''}`}
              data-category={game.category}
              style={{ '--game-accent': game.accentColor || '#ff2a3d' } as React.CSSProperties}
            >
              <GameComponent
                key={gameKey}
                mode={playMode}
                difficulty={difficulty}
                playerCount={playerCount}
                players={players}
                onGameOver={handleGameOver}
                onScoreUpdate={handleScoreUpdate}
                onTurnChange={handleTurnChange}
              />
            </div>
          </div>
        )}
      </main>

      {/* Leave Match Confirmation Modal */}
      {showExitConfirm && (
        <div
          onClick={resumeFromExitConfirm}
          className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="glass-surface p-6 rounded-3xl max-w-sm w-full flex flex-col items-center text-center gap-4 animate-scale-up"
          >
            <div className="w-12 h-12 rounded-2xl bg-red-950/60 border border-red-500/40 flex items-center justify-center text-[#ff2a3d]">
              <LogOut className="w-5 h-5" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-white tracking-tight">Leave Current Match?</h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Your active progress in <span className="text-white font-semibold">{game.title}</span> will not be saved if you return to the lounge now.
              </p>
            </div>

            <div className="flex flex-col gap-2 w-full mt-1">
              <button
                onClick={resumeFromExitConfirm}
                className="w-full py-2.5 rounded-xl bg-gradient-to-b from-[#ff2a3d] to-[#d91e30] hover:from-[#ff3b4d] text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-red-600/30 cursor-pointer"
              >
                Resume Match
              </button>
              <button
                onClick={() => {
                  sounds.playClick();
                  setShowExitConfirm(false);
                  onBackToHub();
                }}
                className="w-full py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-slate-200 font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                Leave to Lounge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comprehensive Game Manual Modal */}
      {showRulesModal && (
        <div
          onClick={closeRules}
          role="dialog"
          aria-modal="true"
          aria-label={`${game.title} Manual`}
          className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="glass-popover p-4 sm:p-5 rounded-3xl max-w-md w-full max-h-[85dvh] flex flex-col gap-3 animate-scale-up"
          >
            {/* Manual Header (pinned) */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 shrink-0">
                  <GameIcon gameId={game.id} className="w-full h-full" fallback={game.icon} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-black text-white truncate">{game.title}</h3>
                  <p className="text-[11px] font-semibold text-red-400 uppercase tracking-wider">
                    How to Play Manual
                  </p>
                </div>
              </div>
              <button
                onClick={closeRules}
                aria-label="Close manual"
                className="w-8 h-8 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Manual Body */}
            <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-0.5">
              {/* Objective */}
              <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-red-400 mb-1">
                  <Target className="w-3.5 h-3.5" />
                  <span>Objective</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{gameManual.objective}</p>
              </div>

              {/* Controls */}
              <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-400">
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>Controls</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  <span className="font-bold text-white">Touch / Mouse: </span>
                  {gameManual.touchControls}
                </p>
                {gameManual.keyboardControls && (
                  <p className="text-xs text-slate-300 leading-relaxed">
                    <span className="font-bold text-white">Keyboard: </span>
                    {gameManual.keyboardControls}
                  </p>
                )}
              </div>

              {/* Step-by-Step Rules */}
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                  <BookOpen className="w-3.5 h-3.5 text-slate-300" />
                  <span>Rules &amp; Gameplay</span>
                </div>
                <ol className="space-y-2 text-xs text-slate-200">
                  {gameManual.steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-red-500/20 border border-red-500/35 text-red-300 font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Pro Tip */}
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/25">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300 mb-1">
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Pro Tip</span>
                </div>
                <p className="text-xs text-amber-100/90 leading-relaxed">{gameManual.proTip}</p>
              </div>
            </div>

            {/* Pinned Footer Button */}
            <button
              onClick={closeRules}
              className="w-full py-2.5 rounded-xl glass-btn-crimson text-white font-bold text-xs uppercase tracking-wider cursor-pointer shrink-0"
            >
              Back to Game
            </button>
          </div>
        </div>
      )}

      {/* Epic Post-Match / Winning Scene Modal */}
      {gameOverResult && (() => {
        const isDraw = Boolean(gameOverResult.isDraw);
        const matchedWinner = gameOverResult.winnerId
          ? players.find(p => p.id === gameOverResult.winnerId)
          : undefined;
        const hasExplicitWinner = Boolean(gameOverResult.winnerId || gameOverResult.winnerName);
        const isBotWinner = Boolean(
          matchedWinner?.isBot ||
            (gameOverResult.winnerId && gameOverResult.winnerId.startsWith('bot'))
        );
        const isSoloScoreWin = !hasExplicitWinner && !isDraw && (gameOverResult.score ?? 0) > 0;
        const isHumanWin =
          !isDraw && (isSoloScoreWin || (hasExplicitWinner && !isBotWinner));
        const isDefeat = !isDraw && !isHumanWin;

        const winnerDisplayName = isDraw
          ? 'Tie Match'
          : gameOverResult.winnerName ||
            matchedWinner?.name ||
            (isBotWinner ? 'AI Bot' : activeProfile.name);

        const winnerAccent = isDraw
          ? '#f59e0b'
          : matchedWinner?.color || (isDefeat ? '#ff2a3d' : '#facc15');

        const howWonText =
          gameOverResult.reason ||
          getFallbackReason(game, isDraw, winnerDisplayName, isDefeat, gameOverResult.score);

        const headline = isDraw
          ? "IT'S A DRAW"
          : isHumanWin
          ? matchedWinner && matchedWinner.id !== activeProfile.id
            ? 'CHAMPION CROWNED'
            : 'VICTORY!'
          : 'DEFEAT';

        const telemetryStats: Array<{ label: string; value: string | number }> = [];
        if (gameOverResult.score !== undefined) {
          telemetryStats.push({ label: 'Final Score', value: gameOverResult.score.toLocaleString() });
        }
        if (gameOverResult.timeSeconds !== undefined) {
          telemetryStats.push({ label: 'Match Time', value: formatTime(gameOverResult.timeSeconds) });
        }
        if (gameOverResult.stats && gameOverResult.stats.length > 0) {
          gameOverResult.stats.slice(0, 4).forEach(st => telemetryStats.push(st));
        }

        return (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="relative glass-popover p-5 sm:p-6 rounded-3xl max-w-md w-full flex flex-col items-center text-center gap-4 overflow-hidden animate-victory-pop my-auto">
              {/* Top Glowing Banner Beam */}
              <div
                className="absolute top-0 inset-x-0 h-1.5"
                style={{
                  background: isDraw
                    ? 'linear-gradient(90deg, transparent, #f59e0b, transparent)'
                    : isHumanWin
                    ? 'linear-gradient(90deg, transparent, #facc15, #ff2a3d, #facc15, transparent)'
                    : 'linear-gradient(90deg, transparent, #ff2a3d, transparent)',
                }}
              />

              {/* Ambient Radial Aura */}
              <div
                className="absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-3xl pointer-events-none animate-aura-pulse"
                style={{
                  backgroundColor: isDraw
                    ? 'rgba(245, 158, 11, 0.22)'
                    : isHumanWin
                    ? 'rgba(250, 204, 21, 0.22)'
                    : 'rgba(255, 42, 61, 0.24)',
                }}
              />

              {/* Floating Emblem */}
              <div className="relative z-10 mt-1">
                <div
                  className={`w-20 h-20 rounded-3xl flex items-center justify-center shadow-2xl border-2 animate-trophy-float ${
                    isDraw
                      ? 'bg-amber-500/15 border-amber-400/50 shadow-amber-500/20'
                      : isHumanWin
                      ? 'bg-gradient-to-br from-amber-400/25 via-red-500/20 to-amber-600/20 border-amber-400/60 shadow-amber-500/30'
                      : 'bg-red-950/60 border-red-500/50 shadow-red-600/30'
                  }`}
                >
                  {isDraw ? (
                    <Handshake className="w-10 h-10 text-amber-400" />
                  ) : isHumanWin ? (
                    <Trophy className="w-10 h-10 text-amber-400 drop-shadow-[0_0_12px_rgba(250,204,21,0.7)]" />
                  ) : (
                    <Skull className="w-10 h-10 text-[#ff2a3d] drop-shadow-[0_0_12px_rgba(255,42,61,0.7)]" />
                  )}
                </div>
                {isHumanWin && (
                  <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#ff2a3d] border-2 border-[#0c0c11] flex items-center justify-center shadow-lg">
                    <Crown className="w-3.5 h-3.5 text-amber-300" />
                  </div>
                )}
              </div>

              {/* Headline & Game Label */}
              <div className="relative z-10 w-full">
                <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400 mb-1">
                  {game.title}
                </div>
                <h3
                  className={`text-3xl font-black tracking-tight uppercase ${
                    isDraw
                      ? 'text-amber-400'
                      : isHumanWin
                      ? 'bg-gradient-to-r from-amber-300 via-white to-amber-300 bg-clip-text text-transparent'
                      : 'text-[#ff2a3d]'
                  }`}
                >
                  {headline}
                </h3>

                {/* New Personal Best Ribbon */}
                {isNewBestScore && (
                  <div className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-black uppercase tracking-wider shadow-md">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>New Personal Best!</span>
                  </div>
                )}
              </div>

              {/* WHO WON Card */}
              <div className="relative z-10 w-full rounded-2xl bg-black/70 border border-white/10 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-base border border-white/20 shrink-0 shadow-inner"
                    style={{ backgroundColor: winnerAccent }}
                  >
                    {isDraw ? <Handshake className="w-5 h-5" /> : isBotWinner ? <Bot className="w-5 h-5" /> : <Award className="w-5 h-5" />}
                  </div>
                  <div className="text-left min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {isDraw ? 'Match Result' : 'Winner'}
                    </div>
                    <div className="text-sm sm:text-base font-black text-white truncate">
                      {isDraw
                        ? 'Evenly Matched'
                        : isDefeat && !hasExplicitWinner
                        ? 'House / Challenge'
                        : `${winnerDisplayName} Wins!`}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border shrink-0 ${
                    isDraw
                      ? 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                      : isHumanWin
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                      : 'bg-red-950/60 border-red-500/40 text-red-300'
                  }`}
                >
                  {isDraw ? 'DRAW' : isBotWinner ? 'AI BOT' : isHumanWin ? 'CHAMPION' : 'LOST'}
                </span>
              </div>

              {/* HOW THEY WON Spotlight */}
              <div className="relative z-10 w-full rounded-2xl bg-gradient-to-r from-red-950/35 via-[#12121a] to-red-950/35 border border-red-500/25 px-4 py-3 text-left">
                <div className="text-[10px] font-black uppercase tracking-widest text-[#ff2a3d] mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3" />
                  <span>How It Was Decided</span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-slate-100 leading-relaxed">
                  {howWonText}
                </p>
              </div>

              {/* Telemetry Stats Grid */}
              {telemetryStats.length > 0 && (
                <div
                  className={`relative z-10 w-full grid gap-2 ${
                    telemetryStats.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                  }`}
                >
                  {telemetryStats.map((st, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#111118] border border-white/[0.08] px-3 py-2 flex flex-col items-center justify-center"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        {st.label === 'Match Time' && <Clock className="w-3 h-3 text-red-400" />}
                        {st.label}
                      </span>
                      <span className="text-sm sm:text-base font-black font-mono text-white mt-0.5">
                        {st.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Action Buttons */}
              <div className="relative z-10 flex flex-col gap-2 w-full mt-1">
                <button
                  onClick={restartGame}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#ff2a3d] to-[#dc2626] hover:from-[#e11d48] hover:to-[#b91c1c] text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-red-600/35 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
                <div className="flex gap-2 w-full">
                  {game.maxPlayers > 1 && (
                    <button
                      onClick={() => {
                        sounds.playClick();
                        setGameOverResult(null);
                        setIsConfigured(false);
                        setClockResetKey(k => k + 1);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-[#161620] hover:bg-[#1e1e2c] border border-white/10 text-slate-200 font-bold text-xs uppercase cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Setup</span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      sounds.playClick();
                      onBackToHub();
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-[#161620] hover:bg-[#1e1e2c] border border-white/10 text-slate-200 font-bold text-xs uppercase cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Lounge</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
