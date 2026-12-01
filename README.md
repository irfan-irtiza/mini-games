# OmniPlay — 100% Offline 27-in-1 Mini-Game Hub

A modern, offline-first mini-game lounge web application built with **React**, **Vite**, **TypeScript**, **Tailwind CSS v4**, and **Vite PWA (`vite-plugin-pwa`)**.

Once loaded, the entire application, all 27 game modules, procedural audio synthesizer, and assets run **100% offline** with zero external network dependencies.

---

## 🎮 Complete 27-Game Collection

### 1. Board & Tabletop Games (14 Games)
1. **Ludo Classic** (`src/games/board/Ludo.tsx`): Full 4-player cross board, 1–4 players/bots, dice rolling, safe zones, capturing opponent tokens, and exact roll to enter home.
2. **Royal Chess** (`src/games/board/Chess.tsx`): Legal move validation, castling, en passant, pawn promotion, check/checkmate/stalemate detection, captured pieces display, and a Minimax Alpha-Beta AI.
3. **Checkers / Draughts** (`src/games/board/Checkers.tsx`): Forced captures, multi-jump hops, King promotion, and AI bot.
4. **Snakes & Ladders** (`src/games/board/SnakesAndLadders.tsx`): 100-square serpentine board, smooth token climbing ladders and sliding down snakes, 1–4 players/bots.
5. **Connect Four** (`src/games/board/ConnectFour.tsx`): Gravity drop physics, 4-in-a-row detection, winning line animations, and Minimax heuristic AI.
6. **Othello / Reversi** (`src/games/board/Othello.tsx`): Valid move highlights, disc-flipping animations, disc counts, and corner-prioritizing position-matrix AI.
7. **Mancala (Kalah)** (`src/games/board/Mancala.tsx`): Kalah rules, seed distribution animations, extra turn on landing in player store, opposite pit capture, and smart AI opponent.
8. **Dots and Boxes** (`src/games/board/DotsAndBoxes.tsx`): Configurable grid sizes (3x3, 4x4, 5x5 boxes), box completion claiming, extra turns, and heuristic safe-move AI.
9. **Backgammon Prime** (`src/games/board/Backgammon.tsx`): 24 points, 15 checkers per player, blot hits to the center Bar, re-entry, bearing off, and AI bot.
10. **Battleship: Sea Strike** (`src/games/board/Battleship.tsx`): 10x10 dual grid, 5 warships, ship placement phase, radar missile strikes, and hunt-and-target AI.
11. **Chinese Checkers** (`src/games/board/ChineseCheckers.tsx`): 10-pointed star Halma board, single steps and chain-hop jumps, forward-seeking AI.
12. **Nine Men's Morris** (`src/games/board/NineMensMorris.tsx`): 3 concentric squares with 24 points, placement phase, sliding phase, flying phase, Mill formation and piece removals.
13. **Ultimate Tic-Tac-Toe** (`src/games/board/TicTacToeUltimate.tsx`): 9 nested 3x3 boards in a macro grid with cell-routing logic and macro alignment detection.
14. **Gomoku (Five-in-a-Row)** (`src/games/board/Gomoku.tsx`): 15x15 Go intersection grid with strategic line-threat and fork detection AI.

### 2. Card & Casino Classics (3 Games)
15. **Blackjack (21)** (`src/games/card/Blackjack.tsx`): 4-deck shoe, Hit, Stand, Double Down, dealer AI (hits soft 17), natural 21 pays 3:2, and local bankroll persistence with chip betting ($10, $25, $50, $100).
16. **Klondike Solitaire** (`src/games/card/Solitaire.tsx`): 7 tableau columns, 4 foundation piles, 1-card / 3-card draw mode, smart tap-to-move, undo stack, and auto-complete.
17. **Color Clash UNO** (`src/games/card/UnoCardGame.tsx`): 0–9 cards in 4 colors, Action cards (Skip, Reverse, Draw Two, Wild, Wild Draw Four), color picker modal, and UNO shout button penalty mechanism.

### 3. Arcade & Action (5 Games)
18. **Brick Breaker (Arkanoid)** (`src/games/arcade/BrickBreaker.tsx`): 60fps canvas paddle physics, bouncing ball, power-ups (Wide Paddle, Multi-Ball, Extra Life), level progression.
19. **Pac-Maze Arcade** (`src/games/arcade/PacMaze.tsx`): Classic neon maze, waka-waka dots, power pellets, 4 wandering ghosts, frightened ghost hunting mode.
20. **Flappy Bird Retro** (`src/games/arcade/FlappyBird.tsx`): Flapping physics, moving pipe gates with gap clearance, score tracking, medal tiers (Bronze, Silver, Gold, Platinum).
21. **2048 Puzzle** (`src/games/arcade/Game2048.tsx`): Smooth tile sliding/merging, keyboard arrows/WASD + mobile touch swipe support, undo last move, best score persistence, and 2048 victory detection.
22. **Retro Arcade (Snake & Tetris Dual)** (`src/games/arcade/SnakeTetrisDual.tsx`):
    - **Classic Snake**: Grid-based, speed levels (Normal, Fast, Turbo), food + golden bonus stars.
    - **Full Tetris**: 7 tetrominoes, SRS wall kicks, ghost piece outline, hold box (C/Shift), next-piece preview, line-clear scoring.

### 4. Logic & Puzzles (5 Games)
23. **Memory Match (Pairs)** (`src/games/arcade/MemoryMatch.tsx`): 4x4 and 6x6 concentration card flips, pair matching, move counter, solo or Pass-and-Play.
24. **Wordle Guess** (`src/games/arcade/WordGuess.tsx`): 5-letter word guesser with 6 attempts, 600+ word offline dictionary, colored tile clues, on-screen keyboard color tracking.
25. **Nonogram (Picross)** (`src/games/arcade/Nonogram.tsx`): Row and column numerical clues, 5x5 picture puzzles (Heart, Star, Duck), Fill and Cross modes.
26. **Minesweeper Retro** (`src/games/arcade/Minesweeper.tsx`): Beginner (9x9), Intermediate (16x16), Expert (30x16) grids, 100% first-click safety, flood-fill cascade, chord clicking, mobile Flag Mode button.
27. **Sudoku Master** (`src/games/arcade/Sudoku.tsx`): Procedural puzzle generator with Easy/Medium/Hard, 9x9 grid, pencil-mark notes mode, conflict highlighting, hint system, timer.

---

## 🚀 Deployment (Firebase Hosting)

The project is pre-configured with `firebase.json` targeting the `dist` directory.

To deploy to Firebase Hosting:
```bash
# 1. Build the production package
npm run build

# 2. Deploy to Firebase
firebase deploy
```
*(If your project ID is `miniverse` or if you have a custom domain on Firebase Hosting, run `firebase deploy --project <your-project-id>`)*

---

## 🛠️ Architecture & Extensibility

### Modular Plugin Registry (`src/games/registry.ts`)
Every game is a self-contained module registering its metadata:
```typescript
export interface GameMetadata {
  id: string;
  title: string;
  subtitle: string;
  category: 'board' | 'card' | 'arcade' | 'logic' | 'word';
  categoryLabel: string;
  minPlayers: number;
  maxPlayers: number;
  supportsBot: boolean;
  difficultyLevels?: ('easy' | 'medium' | 'hard')[];
  rulesSummary: string[];
  icon: string;
  accentColor: string;
  component: React.ComponentType<GameProps>;
}
```
To add a new game in the future, simply create your component in `src/games/` and add one entry to `GAME_REGISTRY` in `src/games/registry.ts`. No hub or wrapper code changes required!

### Zero External Asset Synthesizer (`src/utils/audio.ts`)
All sound effects are procedurally generated via the **Web Audio API**:
- Tactile button clicks & taps
- Wood/stone board piece placements
- Dynamic piece captures & eating sounds
- Rattling dice roll sequences
- Swooshing card flips
- Arcade 8-bit blips & score arpeggios
- Grand victory fanfare chimes and defeat tones
- Global mute toggle persisted to `localStorage`

### Local Persistence (`src/utils/storage.ts`)
Completely offline persistence via `localStorage`:
- Multiple customizable player profiles (name, avatar color, avatar icon)
- Win/loss/draw records and win streaks per game
- High scores and best completion times
- Virtual casino chip bankroll
- Favorites & Recently Played lists

---

## 🚀 Running the App

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production with PWA precaching
npm run build

# Preview production build locally
npm run preview
```
