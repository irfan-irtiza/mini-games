import { GameMetadata, GameCategory } from './types';

// Original 8 Board Games
import { Ludo } from './board/Ludo';
import { Chess } from './board/Chess';
import { Checkers } from './board/Checkers';
import { SnakesAndLadders } from './board/SnakesAndLadders';
import { ConnectFour } from './board/ConnectFour';
import { Othello } from './board/Othello';
import { Mancala } from './board/Mancala';
import { DotsAndBoxes } from './board/DotsAndBoxes';

// 6 New Board & Tabletop Games
import { Backgammon } from './board/Backgammon';
import { Battleship } from './board/Battleship';
import { ChineseCheckers } from './board/ChineseCheckers';
import { NineMensMorris } from './board/NineMensMorris';
import { TicTacToeUltimate } from './board/TicTacToeUltimate';
import { Gomoku } from './board/Gomoku';

// Card Games
import { Blackjack } from './card/Blackjack';
import { Solitaire } from './card/Solitaire';
import { UnoCardGame } from './card/UnoCardGame';

// Original Arcade & Logic Games
import { Game2048 } from './arcade/Game2048';
import { Minesweeper } from './arcade/Minesweeper';
import { Sudoku } from './arcade/Sudoku';
import { SnakeTetrisDual } from './arcade/SnakeTetrisDual';

// 6 New Arcade & Puzzle Games
import { BrickBreaker } from './arcade/BrickBreaker';
import { PacMaze } from './arcade/PacMaze';
import { FlappyBird } from './arcade/FlappyBird';
import { MemoryMatch } from './arcade/MemoryMatch';
import { WordGuess } from './arcade/WordGuess';
import { Nonogram } from './arcade/Nonogram';

// 8 Additional Games (Reaching 35-in-1 Lounge)
import { SpaceInvaders } from './arcade/SpaceInvaders';
import { PongExtreme } from './arcade/PongExtreme';
import { AirHockey } from './arcade/AirHockey';
import { FreeCell } from './card/FreeCell';
import { SpiderSolitaire } from './card/SpiderSolitaire';
import { Codebreaker } from './arcade/Codebreaker';
import { TowerOfHanoi } from './arcade/TowerOfHanoi';
import { SlidingPuzzle } from './arcade/SlidingPuzzle';

// 15 New Expansion Games (Reaching 50-in-1 Ultimate Lounge)
import { CarromStrike } from './board/CarromStrike';
import { HexConquest } from './board/HexConquest';
import { DominoesClassic } from './board/DominoesClassic';
import { TexasHoldem } from './card/TexasHoldem';
import { TriPeaksSolitaire } from './card/TriPeaksSolitaire';
import { VideoPoker } from './card/VideoPoker';
import { AsteroidsBlitz } from './arcade/AsteroidsBlitz';
import { CrimsonPinball } from './arcade/CrimsonPinball';
import { BladeRush } from './arcade/BladeRush';
import { CyberRunner } from './arcade/CyberRunner';
import { PhantomSmash } from './arcade/PhantomSmash';
import { StarfallDodge } from './arcade/StarfallDodge';
import { PulseMemory } from './arcade/PulseMemory';
import { LightsOutGrid } from './arcade/LightsOutGrid';
import { CipherHangman } from './arcade/CipherHangman';

// 6 New Playful Studio Expansion Games (56-in-1 Collection)
import { BubblePopArena } from './arcade/BubblePopArena';
import { PoolBilliards } from './board/PoolBilliards';
import { ColorFlood } from './arcade/ColorFlood';
import { StackTower } from './arcade/StackTower';
import { CrossyDash } from './arcade/CrossyDash';
import { NeonTiles } from './arcade/NeonTiles';

// 4 Studio Signature Arcade & Puzzle Additions (60-in-1 Collection)
import { FruitBlade } from './arcade/FruitBlade';
import { ArcheryMaster } from './arcade/ArcheryMaster';
import { HexaMerge } from './arcade/HexaMerge';
import { PenaltyStriker } from './arcade/PenaltyStriker';

// 6 Studio Expansion Games (66-in-1 Collection)
import { MiniGolf } from './arcade/MiniGolf';
import { BasketballHoops } from './arcade/BasketballHoops';
import { NeonDrift } from './arcade/NeonDrift';
import { WaterSort } from './arcade/WaterSort';
import { MahjongSolitaire } from './board/MahjongSolitaire';
import { CardWar } from './card/CardWar';

// 6 Next-Gen Studio Graphics Expansion Games (72-in-1 Collection)
import { BowlingPro } from './arcade/BowlingPro';
import { SkyStriker } from './arcade/SkyStriker';
import { KnifeHit } from './arcade/KnifeHit';
import { PipeConnect } from './arcade/PipeConnect';
import { Darts301 } from './board/Darts301';
import { BaccaratRoyale } from './card/BaccaratRoyale';

export const GAME_REGISTRY: GameMetadata[] = [
  // --- 1. Ludo ---
  {
    id: 'ludo',
    title: 'Ludoverse Supreme',
    subtitle: 'Integrated Ludoverse Edition (ludoverse-game.web.app) & Offline Classic',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 4,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Roll a 6 to bring a token out of the yard onto the track.',
      'Rolling a 6 grants an extra roll.',
      'Landing on an opponent token captures it and returns it to their yard!',
      'Safe zones with stars and your colored home stretch are immune to capture.',
      'Exact roll required to enter the center Home triangle.',
      'First player to guide all 4 tokens into Home wins!',
    ],
    icon: 'G',
    accentColor: '#ef4444',
    component: Ludo,
  },

  // --- 2. Chess ---
  {
    id: 'chess',
    title: 'Royal Chess',
    subtitle: 'Legal move validation, castling, en passant & Minimax AI',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Pawns move 1 square forward (or 2 from rank 2/7), capture diagonally.',
      'Special rules: Castling (O-O and O-O-O), En Passant, and Pawn Promotion.',
      'Kings cannot move into check or castle through check.',
      'Smart Minimax AI evaluates material and piece-square position tables.',
      'Checkmate ends the game; Stalemate or insufficient material yields a draw.',
    ],
    icon: 'G',
    accentColor: '#6366f1',
    component: Chess,
  },

  // --- 3. Checkers / Draughts ---
  {
    id: 'checkers',
    title: 'Checkers / Draughts',
    subtitle: 'Forced capture jumps, multi-hops & King promotion',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Standard pieces move diagonally forward 1 step on dark squares.',
      'Jumps over opponent pieces are MANDATORY (forced capture).',
      'If another jump is available after landing, multi-jump must be taken.',
      'Reaching the opposite back row crowns the piece as a King.',
      'Kings can move and jump both forwards and backwards.',
    ],
    icon: 'G',
    accentColor: '#f59e0b',
    component: Checkers,
  },

  // --- 4. Snakes and Ladders ---
  {
    id: 'snakes-and-ladders',
    title: 'Snakes & Ladders',
    subtitle: 'Animated 100-square serpentine board with 1–4 players',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 4,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Take turns rolling the dice to climb from square 1 to 100.',
      'Landing at the base of a ladder automatically climbs you to the top!',
      'Landing on the head of a snake slides you back down to its tail.',
      'Exact roll required to land squarely on 100 to win the championship.',
    ],
    icon: 'G',
    accentColor: '#10b981',
    component: SnakesAndLadders,
  },

  // --- 5. Connect Four ---
  {
    id: 'connect-four',
    title: 'Connect Four',
    subtitle: 'Vertical gravity drops with Alpha-Beta heuristic AI',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Drop discs into 7 vertical columns.',
      'Discs fall down to the lowest unoccupied space in that column.',
      'First player to connect 4 of their discs horizontally, vertically, or diagonally wins!',
      'Features full Alpha-Beta Minimax AI on Medium and Hard difficulties.',
    ],
    icon: 'G',
    accentColor: '#3b82f6',
    component: ConnectFour,
  },

  // --- 6. Othello / Reversi ---
  {
    id: 'othello',
    title: 'Othello / Reversi',
    subtitle: 'Valid move highlights, flipping discs & corner-control AI',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Place a disc to trap one or more opponent discs between your pieces.',
      'All trapped discs are flipped to your color.',
      'If you have no legal move, your turn is passed.',
      'Corners and edges are high-value strategic positions.',
      'Game ends when neither player has moves. Most discs wins!',
    ],
    icon: 'G',
    accentColor: '#14b8a6',
    component: Othello,
  },

  // --- 7. Mancala (Kalah) ---
  {
    id: 'mancala',
    title: 'Mancala (Kalah)',
    subtitle: 'Sowing mechanics, extra store turns & pit captures',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Pick up all seeds from a pit on your side and sow them counterclockwise.',
      'If the last seed lands in your store, you earn an extra turn!',
      'If the last seed lands in an empty pit on your side, you capture it and all seeds in the opposite pit!',
      'When one side clears all pits, remaining seeds are swept into the owner\'s store.',
      'Player with the most seeds in their store wins.',
    ],
    icon: 'G',
    accentColor: '#d97706',
    component: Mancala,
  },

  // --- 8. Dots and Boxes ---
  {
    id: 'dots-and-boxes',
    title: 'Dots and Boxes',
    subtitle: 'Grid claiming, box completion bonuses & AI',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Players take turns connecting two adjacent unjoined dots with a line.',
      'Completing the 4th wall of a 1x1 box claims it for your score!',
      'Claiming a box immediately awards an extra turn.',
      'Choose between 3x3, 4x4, or 5x5 box grid configurations.',
      'Most claimed boxes at game end wins.',
    ],
    icon: 'G',
    accentColor: '#8b5cf6',
    component: DotsAndBoxes,
  },

  // --- 9. Backgammon ---
  {
    id: 'backgammon',
    title: 'Backgammon Prime',
    subtitle: '24-point board, blot hits to the bar, dice & bearing off',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['medium'],
    rulesSummary: [
      'Roll 2 dice to advance your 15 checkers along the 24 points.',
      'Landing on an isolated enemy blot hits it to the center Bar!',
      'Checkers on the Bar must re-enter opponent\'s home board first.',
      'Once all 15 checkers enter your home board, you can bear them off.',
      'First player to bear off all 15 checkers wins!',
    ],
    icon: 'G',
    accentColor: '#b45309',
    component: Backgammon,
  },

  // --- 10. Battleship ---
  {
    id: 'battleship',
    title: 'Battleship: Sea Strike',
    subtitle: 'Deploy 5 naval ships, radar sonar & hunt-and-target AI',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['medium'],
    rulesSummary: [
      'Deploy your fleet of 5 warships (Carrier, Battleship, Cruiser, Sub, Destroyer).',
      'Take turns calling missile strikes on the enemy 10x10 radar grid.',
      'White peg = Splash miss; Red explosion = Direct hit!',
      'Sinking all 5 enemy vessels wins the naval war.',
    ],
    icon: 'G',
    accentColor: '#0284c7',
    component: Battleship,
  },

  // --- 11. Chinese Checkers ---
  {
    id: 'chinese-checkers',
    title: 'Chinese Checkers',
    subtitle: '10-pointed star Halma with chain-hopping mechanics',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium'],
    rulesSummary: [
      'Move your 10 marbles from your star camp to the opposite star triangle.',
      'Marbles can slide 1 step to any adjacent vacant hole.',
      'Hop over an adjacent marble into the empty hole beyond.',
      'Chain multiple jumps together in a single spectacular turn!',
    ],
    icon: 'G',
    accentColor: '#6366f1',
    component: ChineseCheckers,
  },

  // --- 12. Nine Men\'s Morris ---
  {
    id: 'nine-mens-morris',
    title: "Nine Men's Morris",
    subtitle: 'Mill formation, piece removal, sliding & flying phase',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['medium'],
    rulesSummary: [
      'Phase 1: Take turns placing 9 pieces on the 24 board points.',
      'Phase 2: Slide pieces to adjacent connected points.',
      'Forming a Mill (3 pieces in a straight line) lets you capture an enemy piece!',
      'Phase 3: When reduced to 3 pieces, your pieces can fly anywhere.',
      'Reduce opponent to 2 pieces or block all their moves to win.',
    ],
    icon: 'G',
    accentColor: '#d97706',
    component: NineMensMorris,
  },

  // --- 13. Tic-Tac-Toe Ultimate ---
  {
    id: 'tictactoe-ultimate',
    title: 'Ultimate Tic-Tac-Toe',
    subtitle: '9 nested 3x3 boards in a macro grid with cell-routing logic',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['medium'],
    rulesSummary: [
      '9 mini tic-tac-toe boards inside a 3x3 macro board.',
      'The square chosen in a mini-board sends your opponent to that macro board!',
      'Winning a mini-board claims that square on the macro board.',
      'Win 3 macro squares in a row to win the ultimate championship.',
    ],
    icon: 'G',
    accentColor: '#8b5cf6',
    component: TicTacToeUltimate,
  },

  // --- 14. Gomoku ---
  {
    id: 'gomoku',
    title: 'Gomoku (Five-in-a-Row)',
    subtitle: '15x15 Go intersection grid with strategic line-threat AI',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Take turns placing Black and White stones on the 15x15 intersection grid.',
      'First player to form an unbroken chain of 5 stones horizontally, vertically, or diagonally wins.',
      'Block opponent 3s and 4s before they become unblockable double threats!',
    ],
    icon: 'G',
    accentColor: '#1e293b',
    component: Gomoku,
  },

  // --- 15. Blackjack (21) ---
  {
    id: 'blackjack',
    title: 'Blackjack (21)',
    subtitle: 'Hit, Stand, Double Down, Dealer Soft-17 & offline bankroll',
    category: 'card',
    categoryLabel: 'Card Games',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: true,
    difficultyLevels: ['medium'],
    rulesSummary: [
      'Get hand value as close to 21 as possible without exceeding it (busting).',
      'Aces count as 1 or 11; face cards count as 10.',
      'Natural Blackjack pays 3:2.',
      'Double Down doubles your bet and draws exactly one additional card.',
      'Dealer hits on soft 17 or below 17 and stands on hard 17+.',
      'Chips and bankroll persist offline across play sessions.',
    ],
    icon: 'G',
    accentColor: '#ec4899',
    component: Blackjack,
  },

  // --- 16. Klondike Solitaire ---
  {
    id: 'solitaire',
    title: 'Klondike Solitaire',
    subtitle: 'Draw 1/3, smart tap-to-move, undo stack & auto-complete',
    category: 'card',
    categoryLabel: 'Card Games',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Build 4 foundation piles from Ace to King by suit (♠, ♥, ♦, ♣).',
      'Tableau columns build in descending sequence with alternating colors (Red on Black, Black on Red).',
      'Only Kings can be placed into empty tableau spaces.',
      'Smart tap automatically finds the best legal move for any card.',
      'Auto-complete button unlocks once all tableau cards are face up!',
    ],
    icon: 'G',
    accentColor: '#a855f7',
    component: Solitaire,
  },

  // --- 17. UNO-Style Card Game ---
  {
    id: 'uno',
    title: 'Color Clash UNO',
    subtitle: 'Skip, Reverse, Draw Two, Wild 4 & UNO Call penalties',
    category: 'card',
    categoryLabel: 'Card Games',
    minPlayers: 1,
    maxPlayers: 4,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Match cards by color or number with the top discard card.',
      'Action Cards: Skip, Reverse, and Draw Two (+2).',
      'Wild Cards: Choose any color; Wild Draw Four (+4) forces next player to draw 4!',
      'Must press Call UNO when holding only 1 card, or face a 2-card penalty!',
      'First player to shed all cards wins the match.',
    ],
    icon: 'G',
    accentColor: '#e11d48',
    component: UnoCardGame,
  },

  // --- 18. Brick Breaker ---
  {
    id: 'brick-breaker',
    title: 'Brick Breaker (Arkanoid)',
    subtitle: 'Smooth paddle physics, multi-ball, lasers & falling power-ups',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Use mouse, touch drag, or Arrow keys to steer the paddle.',
      'Bounce the ball to demolish colorful brick rows.',
      'Catch falling power-ups: Paddle Expander, Multi-Ball, and Extra Life!',
      'Clear all bricks to advance to higher levels.',
    ],
    icon: 'G',
    accentColor: '#f43f5e',
    component: BrickBreaker,
  },

  // --- 19. Pac-Maze ---
  {
    id: 'pac-maze',
    title: 'Pac-Maze Arcade',
    subtitle: 'Chomp dots, grab power pellets & hunt frightened ghosts',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Navigate the retro neon maze using Arrow keys or touch D-pad.',
      'Eat all dots while avoiding the 4 wandering ghosts.',
      'Chomp a glowing Power Pellet to turn ghosts blue and eat them for bonus points!',
      'Clear the entire maze to win.',
    ],
    icon: 'G',
    accentColor: '#facc15',
    component: PacMaze,
  },

  // --- 20. Flappy Bird ---
  {
    id: 'flappy-bird',
    title: 'Flappy Bird Retro',
    subtitle: 'Flap physics, pipe gaps, medals & arcade score chimes',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Tap screen, click, or press Spacebar to flap wings.',
      'Dodge moving green pipes and avoid hitting the ceiling or floor.',
      'Score 1 point for every pipe gate navigated.',
      'Unlock Bronze, Silver, Gold, and Platinum medals!',
    ],
    icon: 'G',
    accentColor: '#0284c7',
    component: FlappyBird,
  },

  // --- 21. 2048 ---
  {
    id: '2048',
    title: '2048 Puzzle',
    subtitle: 'Smooth tile sliding, keyboard + touch swipe & undo move',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Use Arrow keys, WASD, or swipe to slide all tiles across the 4x4 grid.',
      'Tiles with matching numbers merge into their sum when colliding.',
      'Merge up to the legendary 2048 tile to win, or keep playing for high scores!',
      'Undo button available if you make an unintended slide.',
    ],
    icon: 'G',
    accentColor: '#f97316',
    component: Game2048,
  },

  // --- 22. Snake & Tetris Dual Arcade ---
  {
    id: 'tetris-snake',
    title: 'Retro Arcade (Snake & Tetris)',
    subtitle: 'Full Tetris with Ghost Piece & Hold + Classic Grid Snake',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Tetris Mode: 7 standard tetrominoes, SRS rotation kicks, Hold box (C/Shift), Ghost piece, and Spacebar hard drop.',
      'Snake Mode: Classic serpentine navigation with Food, Gold Star bonus items, and 3 speed modes.',
      'Includes on-screen arcade buttons for smooth touch play on mobile devices.',
    ],
    icon: 'G',
    accentColor: '#10b981',
    component: SnakeTetrisDual,
  },

  // --- 23. Memory Match ---
  {
    id: 'memory-match',
    title: 'Memory Match (Pairs)',
    subtitle: 'Concentration card flips, 4x4 and 6x6 grids & Pass-and-Play',
    category: 'logic',
    categoryLabel: 'Logic & Puzzles',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['medium'],
    rulesSummary: [
      'Flip two cards on your turn to find matching pairs.',
      'Finding a match scores a point and awards another consecutive flip!',
      'Mismatched cards flip back over after a brief peek.',
      'Play solo against the clock or against a friend/bot in Pass-and-Play.',
    ],
    icon: 'G',
    accentColor: '#ec4899',
    component: MemoryMatch,
  },

  // --- 24. Word Guess (Wordle-style) ---
  {
    id: 'word-guess',
    title: 'Wordle Guess',
    subtitle: 'Offline 600+ word dictionary, colored hints & virtual keyboard',
    category: 'logic',
    categoryLabel: 'Logic & Puzzles',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Guess the mystery 5-letter word in 6 attempts or fewer.',
      'Green: Letter is in the word and in the exact correct position.',
      'Yellow: Letter is in the word but in the wrong spot.',
      'Gray: Letter is not in the secret word.',
      'Features a 100% offline built-in dictionary.',
    ],
    icon: 'G',
    accentColor: '#10b981',
    component: WordGuess,
  },

  // --- 25. Nonogram (Picross) ---
  {
    id: 'nonogram',
    title: 'Nonogram (Picross)',
    subtitle: 'Picture logic puzzles with row/column numerical clues',
    category: 'logic',
    categoryLabel: 'Logic & Puzzles',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Numbers beside each row and column indicate groups of consecutive filled squares.',
      'Switch between Fill and Mark Cross modes to deduce the secret image.',
      'Leave at least one empty square between consecutive runs of filled cells.',
      'Solve pixel art pictures including Hearts, Stars, and Ducks!',
    ],
    icon: 'G',
    accentColor: '#6366f1',
    component: Nonogram,
  },

  // --- 26. Minesweeper ---
  {
    id: 'minesweeper',
    title: 'Minesweeper Retro',
    subtitle: 'First-click safety, chord clicking & mobile flag mode',
    category: 'logic',
    categoryLabel: 'Logic & Puzzles',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'First click is 100% guaranteed safe and opens a clear cascade.',
      'Numbers indicate how many mines touch that specific cell.',
      'Flag Mode button lets mobile/touch users easily place flags without right-click.',
      'Chord clicking: click an already-opened number when neighbor flags match to reveal surrounding tiles!',
      'Clear all non-mine cells to disarm the minefield and win.',
    ],
    icon: 'G',
    accentColor: '#06b6d4',
    component: Minesweeper,
  },

  // --- 27. Sudoku ---
  {
    id: 'sudoku',
    title: 'Sudoku Master',
    subtitle: 'Procedural puzzle generator, pencil notes & hint system',
    category: 'logic',
    categoryLabel: 'Logic & Puzzles',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Fill the 9x9 grid so every row, column, and 3x3 box contains digits 1 through 9.',
      'Pencil-notes mode allows drafting candidate numbers inside any cell.',
      'Conflict highlighting alerts you if duplicate numbers clash.',
      'Hint button assists by filling the correct value if you get stuck.',
    ],
    icon: 'G',
    accentColor: '#3b82f6',
    component: Sudoku,
  },

  // --- 28. Space Invaders Retro ---
  {
    id: 'space-invaders',
    title: 'Space Invaders',
    subtitle: 'Classic arcade alien defense with destructible bunkers & UFO',
    category: 'arcade',
    categoryLabel: 'Arcade Classics',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Pilot your defense cannon and repel 4 waves of invading alien armadas.',
      'Hide behind 3 protective energy bunkers to shield against enemy plasma fire.',
      'Shoot the red mystery UFO cruising across the top for massive bonus points.',
      'Eliminate all alien invaders before they march down to the bottom.',
    ],
    icon: 'G',
    accentColor: '#ff2a3d',
    component: SpaceInvaders,
  },

  // --- 29. Pong Extreme ---
  {
    id: 'pong',
    title: 'Pong Extreme',
    subtitle: 'Cyberpunk paddle duel with ball curve spin and rally sparks',
    category: 'arcade',
    categoryLabel: 'Arcade Classics',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Control your paddle with W/S, arrow keys, or touch dragging.',
      'Hit the ball with paddle edges to impart high angular spin.',
      'Defend your goal line; each goal past the opponent scores 1 point.',
      'First to reach 7 points claims championship glory!',
    ],
    icon: 'G',
    accentColor: '#ff2a3d',
    component: PongExtreme,
  },

  // --- 30. Air Hockey Pro ---
  {
    id: 'air-hockey',
    title: 'Air Hockey Pro',
    subtitle: 'Rapid puck physics with reactive mallets and goal sensors',
    category: 'arcade',
    categoryLabel: 'Arcade Classics',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Drag your striker across the bottom half to slam the puck toward the opposing goal.',
      'Defend your goal crease from rebound ricochets.',
      'Utilize bank shots off side rails to bypass the bot striker.',
      'First to score 5 goals wins the match!',
    ],
    icon: 'G',
    accentColor: '#06b6d4',
    component: AirHockey,
  },

  // --- 31. FreeCell Solitaire ---
  {
    id: 'freecell',
    title: 'FreeCell Solitaire',
    subtitle: 'All cards dealt face-up with 4 temporary holding cells',
    category: 'card',
    categoryLabel: 'Card Games',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'All 52 cards are dealt face-up into 8 cascade columns.',
      'Build cascades downward in alternating red and black colors.',
      'Use 4 Free Cells to park blocking cards and maneuver deep sequences.',
      'Stack all cards Ace-through-King into their 4 foundation homes to win.',
    ],
    icon: 'G',
    accentColor: '#10b981',
    component: FreeCell,
  },

  // --- 32. Spider Solitaire ---
  {
    id: 'spider-solitaire',
    title: 'Spider Solitaire',
    subtitle: '10-column card arranger with 1-suit & 2-suit tactical modes',
    category: 'card',
    categoryLabel: 'Card Games',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Arrange 104 cards into descending King-to-Ace sequences of the same suit.',
      'Completed sequences automatically clear off the board into completed piles.',
      'Deal fresh 10-card batches from stock once all columns have cards.',
      'Clear all 8 full suits to triumph over the web!',
    ],
    icon: 'G',
    accentColor: '#8b5cf6',
    component: SpiderSolitaire,
  },

  // --- 33. Codebreaker Mastermind ---
  {
    id: 'codebreaker',
    title: 'Codebreaker',
    subtitle: 'Deductive color code cracking with precision clue pegs',
    category: 'logic',
    categoryLabel: 'Logic & Puzzles',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Guess the hidden 4-peg color combination within 10 attempts.',
      'Red clue pegs indicate a correct color in the exact correct position.',
      'White clue pegs indicate a correct color in the wrong position.',
      'Use logical deduction to crack the full code before guesses run out!',
    ],
    icon: 'G',
    accentColor: '#f59e0b',
    component: Codebreaker,
  },

  // --- 34. Tower of Hanoi ---
  {
    id: 'tower-of-hanoi',
    title: 'Tower of Hanoi',
    subtitle: 'Recursive tiered disc puzzle with optimal move calculation',
    category: 'logic',
    categoryLabel: 'Logic & Puzzles',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Transfer the entire pyramid of discs from Tower A to Tower C.',
      'Only one disc can be moved at a time.',
      'A larger disc can NEVER be placed on top of a smaller disc.',
      'Try to complete the transfer in the theoretical minimum moves (2^n - 1)!',
    ],
    icon: 'G',
    accentColor: '#ec4899',
    component: TowerOfHanoi,
  },

  // --- 35. 15-Puzzle Sliding Tiles ---
  {
    id: 'sliding-puzzle',
    title: '15-Puzzle Slider',
    subtitle: 'Solvable numbered tile sliding grid with move tracking',
    category: 'logic',
    categoryLabel: 'Logic & Puzzles',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Slide adjacent tiles into the empty space one by one.',
      'Reorder all numbers chronologically from 1 through 15.',
      'Leave the bottom-right corner slot empty to lock the solved state.',
      'All generated scrambles are mathematically guaranteed to be solvable.',
    ],
    icon: 'G',
    accentColor: '#ff2a3d',
    component: SlidingPuzzle,
  },

  // --- 36. Carrom Strike ---
  {
    id: 'carrom',
    title: 'Carrom Strike',
    subtitle: '2D physics tabletop carrom with striker aim, pocketing & crimson Queen',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Position your striker along the baseline slider, then pull back directly on the striker to aim & shoot.',
      'Player 1 pockets White coins; Player 2 / AI pockets Black coins.',
      'Pocketing your own coin grants an extra turn; the red Queen awards +3 bonus points!',
      'Avoid pocketing the striker (-1 foul penalty). First to clear all 6 of their coins wins!',
    ],
    icon: 'G',
    accentColor: '#f59e0b',
    component: CarromStrike,
  },

  // --- 37. Hex Conquest ---
  {
    id: 'hex-conquest',
    title: 'Hex Conquest',
    subtitle: 'Unbreakable hexagonal bridge-building strategy with 0-1 BFS AI',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Take turns placing colored tiles onto empty hexagons on the 7×7 diamond board.',
      'Crimson (Player 1) builds a continuous path connecting the Top and Bottom edges.',
      'Cyan (Player 2 / AI) builds a continuous path connecting the Left and Right edges.',
      'Draws are mathematically impossible — first to complete their bridge wins!',
    ],
    icon: 'G',
    accentColor: '#ff2a3d',
    component: HexConquest,
  },

  // --- 38. Dominoes Classic ---
  {
    id: 'dominoes',
    title: 'Dominoes Classic',
    subtitle: 'Double-Six tile chain duel with boneyard draws & pip tallying',
    category: 'board',
    categoryLabel: 'Board Games',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Match open pip values on either the Left or Right end of the domino chain.',
      'If a domino fits both ends, choose which side to attach it to.',
      'Draw from the boneyard if you have no playable tile.',
      'First player to empty their hand (or hold the lowest pips on a locked board) wins!',
    ],
    icon: 'G',
    accentColor: '#38bdf8',
    component: DominoesClassic,
  },

  // --- 39. Texas Hold'em Poker ---
  {
    id: 'texas-holdem',
    title: "Texas Hold'em",
    subtitle: 'Heads-up No-Limit poker vs Shark Bot with 7-card hand evaluator',
    category: 'card',
    categoryLabel: 'Card & Casino',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Each player receives 2 private hole cards and shares 5 community board cards (Flop, Turn, River).',
      'Check, Bet $100, Fold, or shove All-In across four betting streets.',
      'Best 5-card poker hand (Royal Flush down to High Card) scoops the entire pot at Showdown.',
      'Bust your rival’s $1,000 chip stack to claim the championship!',
    ],
    icon: 'G',
    accentColor: '#10b981',
    component: TexasHoldem,
  },

  // --- 40. TriPeaks Solitaire ---
  {
    id: 'tripeaks',
    title: 'TriPeaks Solitaire',
    subtitle: 'Chain ±1 cards across three glowing peaks for massive streak multipliers',
    category: 'card',
    categoryLabel: 'Card & Casino',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Tap any uncovered card that is 1 rank higher or lower than the active waste card (Ace wraps with King).',
      'Chain consecutive clears without drawing from stock to build escalating streak multipliers!',
      'Clear all 3 peak summits to earn bonus points for every unused stock card.',
    ],
    icon: 'G',
    accentColor: '#f59e0b',
    component: TriPeaksSolitaire,
  },

  // --- 41. Video Poker (Jacks or Better) ---
  {
    id: 'video-poker',
    title: 'Jacks or Better',
    subtitle: 'Classic 5-card draw video poker cabinet with Royal Flush 250× jackpot',
    category: 'card',
    categoryLabel: 'Card & Casino',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Select your wager (10, 25, or 50 credits) and press DEAL for 5 cards.',
      'Tap cards to HOLD them, then press DRAW to replace all unheld cards.',
      'Any pair of Jacks or higher pays out according to the neon cabinet ladder.',
      'Build your bankroll from 500 to 1,000 credits to hit the Jackpot Victory!',
    ],
    icon: 'G',
    accentColor: '#ec4899',
    component: VideoPoker,
  },

  // --- 42. Asteroids Blitz ---
  {
    id: 'asteroids',
    title: 'Asteroids Blitz',
    subtitle: 'Neon vector space interceptor with splitting asteroids & thruster drift',
    category: 'arcade',
    categoryLabel: 'Arcade Classics',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Rotate, fire thrusters, and blast splitting crimson/gold asteroids across wrap-around deep space.',
      'Large rocks split into medium and fast mini shards worth up to 100 points each.',
      'Clear every rock in the sector to advance to faster high-intensity waves!',
    ],
    icon: 'G',
    accentColor: '#ff2a3d',
    component: AsteroidsBlitz,
  },

  // --- 43. Crimson Pinball ---
  {
    id: 'pinball',
    title: 'Crimson Pinball',
    subtitle: '2D physics arcade pinball cabinet with live flippers & neon bumpers',
    category: 'arcade',
    categoryLabel: 'Arcade Classics',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Fire the Left (Z / ◀) and Right (M / ▶) flippers to keep the steel pinball airborne.',
      'Hammer glowing red, gold, and cyan bumpers for 100–250 point bursts and spark showers.',
      'You have 3 pinballs to set an unstoppable arcade high score!',
    ],
    icon: 'G',
    accentColor: '#ff2a3d',
    component: CrimsonPinball,
  },

  // --- 44. Blade Rush ---
  {
    id: 'fruit-slice',
    title: 'Blade Rush',
    subtitle: 'High-speed swipe slicer — cut arcing neon fruits & diamonds, dodge bombs',
    category: 'arcade',
    categoryLabel: 'Arcade Classics',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Drag your finger or mouse across the arena to unleash a crimson katana trail.',
      'Slice flying fruits (+20) and rare cyan diamonds (+50) before they drop off screen.',
      'Missing 3 fruits or slicing a ticking Bomb ends your run immediately!',
    ],
    icon: 'G',
    accentColor: '#f97316',
    component: BladeRush,
  },

  // --- 45. Cyber Runner ---
  {
    id: 'dino-runner',
    title: 'Cyber Runner',
    subtitle: 'Synthwave endless runner — leap laser spikes & slide beneath drones',
    category: 'arcade',
    categoryLabel: 'Arcade Classics',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Tap JUMP (Space / W) to clear crimson ground spikes along the neon highway.',
      'Hold DUCK (S / ▼) to crouch under hovering cyan security drones or fast-drop midair.',
      'Velocity continuously accelerates — sprint as many meters as your reflexes allow!',
    ],
    icon: 'G',
    accentColor: '#38bdf8',
    component: CyberRunner,
  },

  // --- 46. Phantom Smash ---
  {
    id: 'whack-a-mole',
    title: 'Phantom Smash',
    subtitle: '40-second 3×3 reflex frenzy with golden king bonuses & combo streaks',
    category: 'arcade',
    categoryLabel: 'Arcade Classics',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Tap glowing Phantoms (+25) and Golden Kings (+75) the instant they materialize.',
      'Chain consecutive hits without missing to stack bonus combo points.',
      'Avoid hitting Decoy Bombs (-50 points & resets combo) before the 40s clock expires!',
    ],
    icon: 'G',
    accentColor: '#a855f7',
    component: PhantomSmash,
  },

  // --- 47. Starfall Dodge ---
  {
    id: 'meteor-dodge',
    title: 'Starfall Dodge',
    subtitle: 'Weave through blazing meteor showers, harvest star cores & plasma shields',
    category: 'arcade',
    categoryLabel: 'Arcade Classics',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Drag anywhere on the screen (or use A/D / Arrows) to pilot your starfighter horizontally.',
      'Dodge relentless crimson meteor waves that accelerate over time.',
      'Collect Star Cores (+50) and cyan Shield Orbs to absorb a direct meteor hit!',
    ],
    icon: 'G',
    accentColor: '#facc15',
    component: StarfallDodge,
  },

  // --- 48. Pulse Memory ---
  {
    id: 'simon-says',
    title: 'Pulse Memory',
    subtitle: 'Musical 4-quadrant synth sequence memory challenge up to 12 rounds',
    category: 'logic',
    categoryLabel: 'Logic & Puzzles',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Watch and listen carefully as the 4 neon pads flash a musical sequence.',
      'Repeat the exact order by tapping each glowing quadrant.',
      'Each round appends one new tone and ramps tempo — survive all 12 rounds for Victory!',
    ],
    icon: 'G',
    accentColor: '#10b981',
    component: PulseMemory,
  },

  // --- 49. Lights Out Grid ---
  {
    id: 'lights-out',
    title: 'Lights Out Grid',
    subtitle: '5×5 tactical LED toggle puzzle across 3 guaranteed-solvable stages',
    category: 'logic',
    categoryLabel: 'Logic & Puzzles',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Clicking any cell flips the LED state of that cell and its 4 adjacent orthogonal neighbors.',
      'Turn every single crimson LED OFF to clear the matrix and advance to the next stage.',
      'Use the smart Hint button anytime to highlight an exact optimal toggle tile!',
    ],
    icon: 'G',
    accentColor: '#ff2a3d',
    component: LightsOutGrid,
  },

  // --- 50. Cipher Hangman ---
  {
    id: 'hangman',
    title: 'Cipher Hangman',
    subtitle: 'Themed word deduction with cyber-shield visualizer & smart clues',
    category: 'logic',
    categoryLabel: 'Logic & Puzzles',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Guess letters via the on-screen or physical keyboard to uncover the hidden themed word.',
      'Each incorrect letter drains one of your 6 shield segments.',
      'Need help? Reveal the optional Clue without losing a life!',
    ],
    icon: 'H',
    accentColor: '#38bdf8',
    component: CipherHangman,
  },

  // --- 51. Bubble Pop Arena ---
  {
    id: 'bubble-shooter',
    title: 'Bubble Pop Arena',
    subtitle: 'Bank glossy orbs off glass walls to pop clusters and trigger avalanches',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Aim along the laser guide and tap anywhere to launch the active sphere.',
      'Bank shots off left and right glass walls to reach high clusters.',
      'Match 3 or more same-colored orbs to pop them and drop floating clusters below.',
    ],
    icon: 'B',
    accentColor: '#38bdf8',
    component: BubblePopArena,
  },

  // --- 52. 8-Ball Pool Lounge ---
  {
    id: 'billiards',
    title: '8-Ball Pool',
    subtitle: 'Obsidian felt billiards with laser cue aiming, elastic physics & AI',
    category: 'board',
    categoryLabel: 'Board & Tabletop',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Drag back from the white cue ball to adjust angle and shot power.',
      'Player 1 sinks Crimson Solids; Player 2 / AI sinks Cyan Stripes.',
      'Clear all 4 balls in your group, then pocket the black 8-Ball to win.',
    ],
    icon: '8',
    accentColor: '#ff2a3d',
    component: PoolBilliards,
  },

  // --- 53. Color Flood ---
  {
    id: 'color-flood',
    title: 'Color Flood',
    subtitle: 'Unify a 12×12 jewel mosaic from the top-left corner within 22 moves',
    category: 'logic',
    categoryLabel: 'Logic & Puzzle',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Starting from the highlighted top-left tile, select a color swatch to flood adjacent matching tiles.',
      'Absorb surrounding color clusters strategically to cover all 144 tiles.',
      'Complete the flood in 22 moves or fewer for maximum score.',
    ],
    icon: 'F',
    accentColor: '#a855f7',
    component: ColorFlood,
  },

  // --- 54. Stack Tower ---
  {
    id: 'stack-tower',
    title: 'Stack Tower',
    subtitle: 'Precision slab stacker with overhang slicing & perfect drop shockwaves',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Tap anywhere or press Space right as the gliding slab aligns above the tower.',
      'Overhanging edges slice off and narrow your next target slab.',
      'Nail razor-sharp Perfect drops to trigger shockwaves and build streak bonuses.',
    ],
    icon: 'S',
    accentColor: '#ff2a3d',
    component: StackTower,
  },

  // --- 55. Crossy Dash ---
  {
    id: 'crossy-dash',
    title: 'Crossy Dash',
    subtitle: 'Leap across hover-traffic highways and plasma river rafts for gold prisms',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Hop forward and sideways using the D-pad or WASD / Arrow keys.',
      'Dodge oncoming neon highway vehicles and ride cyan river rafts across water lanes.',
      'Collect floating gold prisms on safe medians to boost your run score.',
    ],
    icon: 'C',
    accentColor: '#facc15',
    component: CrossyDash,
  },

  // --- 56. Neon Rhythm Tiles ---
  {
    id: 'neon-tiles',
    title: 'Neon Rhythm Tiles',
    subtitle: 'Four-lane musical falling tiles with harmonic synth chords & combos',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Tap the 4 glass lanes (or press D, F, J, K) as neon bars cross the crimson pulse line.',
      'Center hits trigger PERFECT bonuses and play harmonic pentatonic synth notes.',
      'Keep your combo alive as tempo smoothly accelerates.',
    ],
    icon: 'N',
    accentColor: '#ff2a3d',
    component: NeonTiles,
  },

  // --- 57. Fruit Blade ---
  {
    id: 'fruit-blade',
    title: 'Fruit Blade',
    subtitle: 'Katana fruit-slicing dojo with flying halves, blitz combos & bombs',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Swipe across arcing fruits to slice them into flying halves with a crimson katana trail.',
      'Slice 3 or more fruits in one stroke to trigger Blitz Combo bonus multipliers.',
      'Avoid spiked crimson bombs and do not let 3 fruits fall unsliced.',
    ],
    icon: 'B',
    accentColor: '#ff2a3d',
    component: FruitBlade,
  },

  // --- 58. Archery Master ---
  {
    id: 'archery-master',
    title: 'Archery Master',
    subtitle: 'Olympic target archery with live wind drift, bow tension & bullseye rings',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Hold anywhere on the range to draw your bow and steady the breathing reticle.',
      'Compensate for the live East/West wind indicator before releasing your arrow.',
      'Shoot 10 championship arrows and aim for the X-10 gold bullseye.',
    ],
    icon: 'A',
    accentColor: '#eab308',
    component: ArcheryMaster,
  },

  // --- 59. Hexa Merge 2048 ---
  {
    id: 'hexa-merge',
    title: 'Hexa Merge 2048',
    subtitle: 'Six-directional honeycomb gem merger with swipe, compass & undo',
    category: 'logic',
    categoryLabel: 'Logic & Puzzle',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Swipe in any of 6 honeycomb directions (or use the compass / Q, E, A, D, Z, C keys).',
      'Matching adjacent hexagonal gem tiles fuse and double in value.',
      'Build chain merges toward the 2048 crown gem before the hive fills up.',
    ],
    icon: 'H',
    accentColor: '#a855f7',
    component: HexaMerge,
  },

  // --- 60. Penalty Striker ---
  {
    id: 'penalty-striker',
    title: 'Penalty Striker',
    subtitle: 'Floodlit 5-kick stadium shootout against an animated diving keeper',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Tap anywhere inside the goal frame to aim and launch your penalty strike.',
      'Place shots into the top corners to beat the diving goalkeeper.',
      'Convert at least 3 of 5 kicks to win the championship shootout.',
    ],
    icon: 'P',
    accentColor: '#22c55e',
    component: PenaltyStriker,
  },

  // --- 61. Mini Golf ---
  {
    id: 'mini-golf',
    title: 'Mini Golf',
    subtitle: 'Six-hole precision putting tour with moving gates, bank walls & sand traps',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Drag backward from the golf ball to aim and control shot power, then release to putt.',
      'Bank shots off angled barriers, time moving crimson gates, and avoid sand bunkers.',
      'Complete all 6 courses under Par for the highest championship score.',
    ],
    icon: 'M',
    accentColor: '#10b981',
    component: MiniGolf,
  },

  // --- 62. Basketball Hoops ---
  {
    id: 'basketball-hoops',
    title: 'Basketball Hoops',
    subtitle: '60-second arcade shootout with glass backboard, moving rim & fire streaks',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Swipe upward from the basketball to arc shots toward the hoop.',
      'Chain clean swishes to ignite On Fire streak multipliers.',
      'Adapt to the moving hoop once you surpass 6 points before the 60-second buzzer.',
    ],
    icon: 'B',
    accentColor: '#f97316',
    component: BasketballHoops,
  },

  // --- 63. Neon Drift ---
  {
    id: 'neon-drift',
    title: 'Neon Drift',
    subtitle: 'High-speed 3-lane nocturnal highway racer with traffic dodging & turbo orbs',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Tap lanes, use on-screen arrows, or press A/D / Left-Right to switch lanes cleanly.',
      'Dodge accelerating neon highway traffic as speed climbs continuously.',
      'Collect glowing gold turbo orbs for instant bonus score bursts.',
    ],
    icon: 'N',
    accentColor: '#ff2a3d',
    component: NeonDrift,
  },

  // --- 64. Water Sort ---
  {
    id: 'water-sort',
    title: 'Water Sort',
    subtitle: 'Six-stage liquid alchemy puzzle across frosted glass vials with undo & hints',
    category: 'logic',
    categoryLabel: 'Logic & Puzzle',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Tap a vial to lift it, then tap an empty vial or one whose top liquid matches in color.',
      'Seal every color into its own single-color vial to clear the stage.',
      'Use Undo, Smart Hint, or Reset anytime across 6 progressively deeper stages.',
    ],
    icon: 'W',
    accentColor: '#06b6d4',
    component: WaterSort,
  },

  // --- 65. Mahjong Solitaire ---
  {
    id: 'mahjong-solitaire',
    title: 'Mahjong Solitaire',
    subtitle: 'Layered 3-tier pyramid tile matcher with guaranteed-solvable deals & combos',
    category: 'board',
    categoryLabel: 'Board & Tabletop',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Match pairs of identical tiles that are uncovered from above and open on at least one side.',
      'Clear rapid consecutive pairs to build combo score multipliers.',
      'Use Hint or Solvable Shuffle whenever you want a fresh angle on the remaining pyramid.',
    ],
    icon: 'M',
    accentColor: '#eab308',
    component: MahjongSolitaire,
  },

  // --- 66. High-Card War ---
  {
    id: 'card-war',
    title: 'High-Card War',
    subtitle: 'Luxury 52-card showdown with 3-card War tiebreakers, Blitz & Pass-and-Play',
    category: 'card',
    categoryLabel: 'Card & Casino',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    rulesSummary: [
      'Both players flip their top card simultaneously; the higher rank sweeps the pot (Ace is high).',
      'Equal ranks trigger War: each player stakes 3 facedown bounty cards plus a deciding showdown card.',
      'Play 15-Round Blitz for brisk matches or Full 52-Card endurance mode vs Dealer AI or a friend.',
    ],
    icon: 'W',
    accentColor: '#ff2a3d',
    component: CardWar,
  },

  // --- 67. Bowling Pro ---
  {
    id: 'bowling-pro',
    title: 'Bowling Pro',
    subtitle: 'Nocturnal 10-pin studio alley with spin hooks, chain physics & Strike scoring',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Position and swipe upward from the crimson bowling ball to set speed, angle, and curve spin.',
      'Knock down all 10 pins on Roll 1 for a Strike (+20) or clear the rack on Roll 2 for a Spare (+15).',
      'Bowl through 5 high-intensity championship frames for a top score.',
    ],
    icon: 'B',
    accentColor: '#ff2a3d',
    component: BowlingPro,
  },

  // --- 68. Sky Striker ---
  {
    id: 'sky-striker',
    title: 'Sky Striker',
    subtitle: 'Vertical arcade jet combat with twin plasma cannons, wave bosses & powerups',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Drag anywhere across the arena (or use WASD / Arrow keys) to pilot your delta interceptor.',
      'Auto-cannons shred hostile scouts, aces, and armored wave bosses.',
      'Collect gold Spread-Fire orbs and cyan Shield pickups to survive escalating waves.',
    ],
    icon: 'S',
    accentColor: '#38bdf8',
    component: SkyStriker,
  },

  // --- 69. Knife Hit ---
  {
    id: 'knife-hit',
    title: 'Knife Hit',
    subtitle: 'Precision blade throwing into rotating obsidian-gold wheels & orbiting cores',
    category: 'arcade',
    categoryLabel: 'Arcade & Action',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Tap anywhere or press Space to launch gleaming daggers into the spinning target wheel.',
      'Embed every blade cleanly without striking an already-planted knife.',
      'Slice orbiting gold cores for bonus points as wheel speeds shift and reverse each stage.',
    ],
    icon: 'K',
    accentColor: '#f59e0b',
    component: KnifeHit,
  },

  // --- 70. Pipe Connect ---
  {
    id: 'pipe-connect',
    title: 'Pipe Connect',
    subtitle: 'Six-stage plasma conduit puzzle with live flow illumination & auto-align hints',
    category: 'logic',
    categoryLabel: 'Logic & Puzzle',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Tap metallic pipe tiles to rotate them 90 degrees and link the cyan Source to the Receiver.',
      'Connected conduits illuminate live as plasma flows through valid joints.',
      'Complete all 6 escalating 5x5 and 6x6 networks in minimal rotations.',
    ],
    icon: 'P',
    accentColor: '#22d3ee',
    component: PipeConnect,
  },

  // --- 71. Darts 301 ---
  {
    id: 'darts-301',
    title: 'Darts 301',
    subtitle: 'Regulation 20-wedge HiDPI dartboard with breathing aim sway, AI & Pass-and-Play',
    category: 'board',
    categoryLabel: 'Board & Tabletop',
    minPlayers: 1,
    maxPlayers: 2,
    supportsBot: true,
    difficultyLevels: ['easy', 'medium', 'hard'],
    rulesSummary: [
      'Aim your reticle over the dartboard and release to throw 3 darts per visit.',
      'Count down from 301 to exactly 0; dropping below 0 busts the turn and restores your visit score.',
      'Target Triple 20 (60 pts) and Bullseye (50 pts) to outpace Dart Pro AI or a friend.',
    ],
    icon: 'D',
    accentColor: '#10b981',
    component: Darts301,
  },

  // --- 72. Baccarat Royale ---
  {
    id: 'baccarat',
    title: 'Baccarat Royale',
    subtitle: 'High-roller Punto Banco casino salon with live Bead Road & official 3rd-card rules',
    category: 'card',
    categoryLabel: 'Card & Casino',
    minPlayers: 1,
    maxPlayers: 1,
    supportsBot: false,
    rulesSummary: [
      'Select your chip denomination and wager on Player (1:1), Banker (0.95:1), or Tie (8:1).',
      'Closest hand total to 9 wins; face cards and tens count as 0, and official 3rd-card rules apply automatically.',
      'Grow your $1,000 stack to $2,500 to claim VIP Salon Victory.',
    ],
    icon: 'B',
    accentColor: '#eab308',
    component: BaccaratRoyale,
  },
];

export const getAllGames = (): GameMetadata[] => GAME_REGISTRY;

export const getGameById = (id: string): GameMetadata | undefined =>
  GAME_REGISTRY.find(g => g.id === id);

export const getGamesByCategory = (category: GameCategory): GameMetadata[] =>
  GAME_REGISTRY.filter(g => g.category === category);
