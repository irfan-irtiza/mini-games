import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { getBotThinkDelay } from '../../utils/botPacing';

type PieceColor = 'w' | 'b';
type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

interface ChessPiece {
  type: PieceType;
  color: PieceColor;
  hasMoved?: boolean;
}

type BoardState = (ChessPiece | null)[][];

interface Move {
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  promotion?: PieceType;
  isEnPassant?: boolean;
  isCastling?: boolean;
}

// Piece Values for AI
const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece Square Tables for positional awareness
const PAWN_TABLE = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5,  5, 10, 25, 25, 10,  5,  5],
  [0,  0,  0, 20, 20,  0,  0,  0],
  [5, -5,-10,  0,  0,-10, -5,  5],
  [5, 10, 10,-20,-20, 10, 10,  5],
  [0,  0,  0,  0,  0,  0,  0,  0]
];

const KNIGHT_TABLE = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-30,  0, 10, 15, 15, 10,  0,-30],
  [-30,  5, 15, 20, 20, 15,  5,-30],
  [-30,  0, 15, 20, 20, 15,  0,-30],
  [-30,  5, 10, 15, 15, 10,  5,-30],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50]
];

// Initial board setup
const createInitialBoard = (): BoardState => {
  const grid: BoardState = Array(8).fill(null).map(() => Array(8).fill(null));
  const backRow: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

  for (let c = 0; c < 8; c++) {
    grid[0][c] = { type: backRow[c], color: 'b' };
    grid[1][c] = { type: 'p', color: 'b' };
    grid[6][c] = { type: 'p', color: 'w' };
    grid[7][c] = { type: backRow[c], color: 'w' };
  }
  return grid;
};

// Luxury Bespoke Staunton Vector Chess Pieces
const PieceIcon: React.FC<{ piece: ChessPiece; sizeClass?: string; animate?: boolean }> = ({
  piece,
  sizeClass = 'w-8 h-8 sm:w-11 sm:h-11',
  animate = false,
}) => {
  const isW = piece.color === 'w';
  const fill = isW ? '#f8fafc' : '#14141d';
  const stroke = isW ? '#1e293b' : '#e2e8f0';
  const accent = isW ? '#cbd5e1' : '#ff2a3d';

  return (
    <svg
      viewBox="0 0 45 45"
      className={`${sizeClass} select-none drop-shadow-[0_3px_5px_rgba(0,0,0,0.65)] transition-transform duration-200 ${
        animate ? 'animate-piece-hop' : ''
      }`}
    >
      {piece.type === 'p' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22.5" cy="13.5" r="4.8" />
          <path d="M16.5 22 C16.5 18.5, 28.5 18.5, 28.5 22 C26.5 26, 29 31.5, 32 34.5 L13 34.5 C16 31.5, 18.5 26, 16.5 22 Z" />
          <rect x="11" y="34.5" width="23" height="4.5" rx="2" />
          <line x1="16" y1="31.5" x2="29" y2="31.5" stroke={accent} strokeWidth="1.4" />
        </g>
      )}
      {piece.type === 'r' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 10 L16 10 L16 14 L20 14 L20 10 L25 10 L25 14 L29 14 L29 10 L33 10 L33 17 L29.5 20 L29.5 32 L33 35 L12 35 L15.5 32 L15.5 20 L12 17 Z" />
          <rect x="10" y="35" width="25" height="4.5" rx="2" />
          <line x1="15.5" y1="20" x2="29.5" y2="20" stroke={accent} strokeWidth="1.5" />
          <line x1="15.5" y1="32" x2="29.5" y2="32" stroke={accent} strokeWidth="1.5" />
        </g>
      )}
      {piece.type === 'n' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 34.5 C15 27, 20 24, 21 20 C17 20.5, 14 23, 12 20.5 C11 19, 13.5 15, 16 13 L18 9.5 L21.5 12 C27 12, 32 17, 32 25 C32 29, 30 32.5, 32 34.5 Z" />
          <rect x="10.5" y="34.5" width="24" height="4.5" rx="2" />
          <circle cx="18.5" cy="15.8" r="1.3" fill={accent} stroke="none" />
          <path d="M23 15 C27 17, 29 22, 28.5 29" fill="none" stroke={accent} strokeWidth="1.5" />
        </g>
      )}
      {piece.type === 'b' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22.5" cy="8.5" r="2.6" />
          <path d="M22.5 11.5 C16.5 15, 15 22, 17 28 L28 28 C30 22, 28.5 15, 22.5 11.5 Z" />
          <path d="M15 28 L30 28 L32 34.5 L13 34.5 Z" />
          <rect x="10.5" y="34.5" width="24" height="4.5" rx="2" />
          <path d="M19.5 19.5 L25.5 19.5 M22.5 16.5 L22.5 22.5" stroke={accent} strokeWidth="1.8" />
        </g>
      )}
      {piece.type === 'q' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="10" cy="14" r="2.2" fill={accent} />
          <circle cx="16.5" cy="10.5" r="2.2" fill={accent} />
          <circle cx="22.5" cy="9" r="2.4" fill={accent} />
          <circle cx="28.5" cy="10.5" r="2.2" fill={accent} />
          <circle cx="35" cy="14" r="2.2" fill={accent} />
          <path d="M11 16.5 L16 25 L17 13 L21 24 L22.5 12 L24 24 L28 13 L29 25 L34 16.5 L31 34.5 L14 34.5 Z" />
          <rect x="10.5" y="34.5" width="24" height="4.5" rx="2" />
          <line x1="14.5" y1="30.5" x2="30.5" y2="30.5" stroke={accent} strokeWidth="1.5" />
        </g>
      )}
      {piece.type === 'k' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 6.5 L22.5 14 M19 9.5 L26 9.5" stroke={accent} strokeWidth="2.4" />
          <path d="M15 19 C15 14, 21 14, 22.5 17.5 C24 14, 30 14, 30 19 C30 24, 28 28.5, 31 34.5 L14 34.5 C17 28.5, 15 24, 15 19 Z" />
          <rect x="10.5" y="34.5" width="24" height="4.5" rx="2" />
          <line x1="15.5" y1="30.5" x2="29.5" y2="30.5" stroke={accent} strokeWidth="1.6" />
        </g>
      )}
    </svg>
  );
};

export const Chess: React.FC<GameProps> = ({ mode, difficulty, players, onGameOver, onTurnChange }) => {
  const [board, setBoard] = useState<BoardState>(createInitialBoard);
  const [currentTurn, setCurrentTurn] = useState<PieceColor>('w');
  const [selectedSquare, setSelectedSquare] = useState<[number, number] | null>(null);
  const [lastMove, setLastMove] = useState<{ fromR: number; fromC: number; toR: number; toC: number } | null>(null);
  const [enPassantTarget, setEnPassantTarget] = useState<[number, number] | null>(null);
  const [capturedWhite, setCapturedWhite] = useState<ChessPiece[]>([]);
  const [capturedBlack, setCapturedBlack] = useState<ChessPiece[]>([]);
  const [inCheck, setInCheck] = useState<PieceColor | null>(null);
  const [gameOver, setGameOver] = useState(false);

  const isBotTurn = mode === 'bot' && currentTurn === 'b' && !gameOver;

  // Find King Position
  const findKing = (grid: BoardState, color: PieceColor): [number, number] => {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (grid[r][c]?.type === 'k' && grid[r][c]?.color === color) {
          return [r, c];
        }
      }
    }
    return [0, 0];
  };

  // Check if a square is attacked by opponent
  const isSquareAttacked = useCallback((grid: BoardState, r: number, c: number, attackerColor: PieceColor): boolean => {
    // Pawns
    const pDir = attackerColor === 'w' ? 1 : -1;
    if (r + pDir >= 0 && r + pDir < 8) {
      if (c - 1 >= 0 && grid[r + pDir][c - 1]?.type === 'p' && grid[r + pDir][c - 1]?.color === attackerColor) return true;
      if (c + 1 < 8 && grid[r + pDir][c + 1]?.type === 'p' && grid[r + pDir][c + 1]?.color === attackerColor) return true;
    }

    // Knights
    const knightMoves = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of knightMoves) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = grid[nr][nc];
        if (p?.type === 'n' && p.color === attackerColor) return true;
      }
    }

    // Kings
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const p = grid[nr][nc];
          if (p?.type === 'k' && p.color === attackerColor) return true;
        }
      }
    }

    // Rooks / Queens (Orthogonal)
    const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of ortho) {
      let step = 1;
      while (true) {
        const nr = r + dr * step;
        const nc = c + dc * step;
        if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) break;
        const p = grid[nr][nc];
        if (p) {
          if (p.color === attackerColor && (p.type === 'r' || p.type === 'q')) return true;
          break;
        }
        step++;
      }
    }

    // Bishops / Queens (Diagonal)
    const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diag) {
      let step = 1;
      while (true) {
        const nr = r + dr * step;
        const nc = c + dc * step;
        if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) break;
        const p = grid[nr][nc];
        if (p) {
          if (p.color === attackerColor && (p.type === 'b' || p.type === 'q')) return true;
          break;
        }
        step++;
      }
    }

    return false;
  }, []);

  // Generate pseudolegal moves for a piece
  const getPseudoMoves = useCallback((grid: BoardState, r: number, c: number, epTarget: [number, number] | null): Move[] => {
    const piece = grid[r][c];
    if (!piece) return [];
    const moves: Move[] = [];
    const color = piece.color;
    const opp = color === 'w' ? 'b' : 'w';

    if (piece.type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRank = color === 'w' ? 6 : 1;
      const promoRank = color === 'w' ? 0 : 7;

      // 1 square forward
      const f1R = r + dir;
      if (f1R >= 0 && f1R < 8 && !grid[f1R][c]) {
        if (f1R === promoRank) {
          moves.push({ fromR: r, fromC: c, toR: f1R, toC: c, promotion: 'q' });
        } else {
          moves.push({ fromR: r, fromC: c, toR: f1R, toC: c });
          // 2 squares forward
          const f2R = r + dir * 2;
          if (r === startRank && !grid[f2R][c]) {
            moves.push({ fromR: r, fromC: c, toR: f2R, toC: c });
          }
        }
      }

      // Captures
      for (const dc of [-1, 1]) {
        const capC = c + dc;
        if (f1R >= 0 && f1R < 8 && capC >= 0 && capC < 8) {
          if (grid[f1R][capC]?.color === opp) {
            if (f1R === promoRank) {
              moves.push({ fromR: r, fromC: c, toR: f1R, toC: capC, promotion: 'q' });
            } else {
              moves.push({ fromR: r, fromC: c, toR: f1R, toC: capC });
            }
          } else if (epTarget && epTarget[0] === f1R && epTarget[1] === capC) {
            // En passant
            moves.push({ fromR: r, fromC: c, toR: f1R, toC: capC, isEnPassant: true });
          }
        }
      }
    } else if (piece.type === 'n') {
      const knightOffsets = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ];
      for (const [dr, dc] of knightOffsets) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && grid[nr][nc]?.color !== color) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
        }
      }
    } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
      const directions: [number, number][] = [];
      if (piece.type === 'b' || piece.type === 'q') {
        directions.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      }
      if (piece.type === 'r' || piece.type === 'q') {
        directions.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      }

      for (const [dr, dc] of directions) {
        let step = 1;
        while (true) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) break;
          const target = grid[nr][nc];
          if (!target) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
          } else {
            if (target.color === opp) {
              moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
            }
            break;
          }
          step++;
        }
      }
    } else if (piece.type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && grid[nr][nc]?.color !== color) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
          }
        }
      }

      // Castling
      if (!piece.hasMoved) {
        // Kingside
        const rk = grid[r][7];
        if (rk?.type === 'r' && !rk.hasMoved && !grid[r][5] && !grid[r][6]) {
          if (!isSquareAttacked(grid, r, 4, opp) && !isSquareAttacked(grid, r, 5, opp) && !isSquareAttacked(grid, r, 6, opp)) {
            moves.push({ fromR: r, fromC: c, toR: r, toC: 6, isCastling: true });
          }
        }
        // Queenside
        const rq = grid[r][0];
        if (rq?.type === 'r' && !rq.hasMoved && !grid[r][1] && !grid[r][2] && !grid[r][3]) {
          if (!isSquareAttacked(grid, r, 4, opp) && !isSquareAttacked(grid, r, 3, opp) && !isSquareAttacked(grid, r, 2, opp)) {
            moves.push({ fromR: r, fromC: c, toR: r, toC: 2, isCastling: true });
          }
        }
      }
    }

    return moves;
  }, [isSquareAttacked]);

  // Filter legal moves (cannot leave own King in check)
  const getLegalMoves = useCallback((grid: BoardState, r: number, c: number, epTarget: [number, number] | null): Move[] => {
    const piece = grid[r][c];
    if (!piece) return [];
    const color = piece.color;
    const opp = color === 'w' ? 'b' : 'w';
    const pseudos = getPseudoMoves(grid, r, c, epTarget);

    return pseudos.filter(m => {
      // Simulate move
      const sim = grid.map(row => [...row]);
      sim[m.toR][m.toC] = { ...piece, hasMoved: true, ...(m.promotion ? { type: m.promotion } : {}) };
      sim[m.fromR][m.fromC] = null;

      if (m.isEnPassant) {
        sim[m.fromR][m.toC] = null;
      }
      if (m.isCastling) {
        if (m.toC === 6) {
          sim[m.toR][5] = sim[m.toR][7];
          sim[m.toR][7] = null;
        } else if (m.toC === 2) {
          sim[m.toR][3] = sim[m.toR][0];
          sim[m.toR][0] = null;
        }
      }

      const [kr, kc] = findKing(sim, color);
      return !isSquareAttacked(sim, kr, kc, opp);
    });
  }, [getPseudoMoves, isSquareAttacked]);

  // Get all legal moves for current color
  const getAllLegalMoves = useCallback((grid: BoardState, color: PieceColor, epTarget: [number, number] | null): Move[] => {
    let all: Move[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (grid[r][c]?.color === color) {
          all = all.concat(getLegalMoves(grid, r, c, epTarget));
        }
      }
    }
    return all;
  }, [getLegalMoves]);

  // Execute Move
  const executeMove = useCallback((move: Move) => {
    if (gameOver) return;

    const nextGrid = board.map(row => [...row]);
    const piece = nextGrid[move.fromR][move.fromC]!;
    const targetPiece = nextGrid[move.toR][move.toC];

    // Capture tracking
    if (targetPiece) {
      if (targetPiece.color === 'w') setCapturedWhite(prev => [...prev, targetPiece]);
      else setCapturedBlack(prev => [...prev, targetPiece]);
      sounds.playCapture();
    } else if (move.isEnPassant) {
      const epCap = nextGrid[move.fromR][move.toC];
      if (epCap) {
        if (epCap.color === 'w') setCapturedWhite(prev => [...prev, epCap]);
        else setCapturedBlack(prev => [...prev, epCap]);
      }
      nextGrid[move.fromR][move.toC] = null;
      sounds.playCapture();
    } else {
      sounds.playMove();
    }

    // Castling rook move
    if (move.isCastling) {
      if (move.toC === 6) {
        nextGrid[move.toR][5] = { ...nextGrid[move.toR][7]!, hasMoved: true };
        nextGrid[move.toR][7] = null;
      } else if (move.toC === 2) {
        nextGrid[move.toR][3] = { ...nextGrid[move.toR][0]!, hasMoved: true };
        nextGrid[move.toR][0] = null;
      }
    }

    // Move piece & promotion
    nextGrid[move.toR][move.toC] = {
      ...piece,
      hasMoved: true,
      ...(move.promotion ? { type: move.promotion } : {}),
    };
    nextGrid[move.fromR][move.fromC] = null;

    // Set new en passant target if double pawn step
    let nextEp: [number, number] | null = null;
    if (piece.type === 'p' && Math.abs(move.toR - move.fromR) === 2) {
      nextEp = [(move.fromR + move.toR) / 2, move.fromC];
    }
    setEnPassantTarget(nextEp);

    // Check check / checkmate / stalemate for opponent
    const nextTurnColor: PieceColor = currentTurn === 'w' ? 'b' : 'w';
    const [oppKr, oppKc] = findKing(nextGrid, nextTurnColor);
    const oppInCheck = isSquareAttacked(nextGrid, oppKr, oppKc, currentTurn);
    setInCheck(oppInCheck ? nextTurnColor : null);

    const oppLegals = getAllLegalMoves(nextGrid, nextTurnColor, nextEp);

    setBoard(nextGrid);
    setSelectedSquare(null);
    setLastMove({ fromR: move.fromR, fromC: move.fromC, toR: move.toR, toC: move.toC });

    if (oppLegals.length === 0) {
      setGameOver(true);
      if (oppInCheck) {
        // Checkmate!
        sounds.playVictory();
        const winnerIndex = currentTurn === 'w' ? 0 : 1;
        const winColorName = currentTurn === 'w' ? 'White' : 'Black';
        const loseColorName = currentTurn === 'w' ? 'Black' : 'White';
        onGameOver({
          winnerId: players[winnerIndex]?.id,
          reason: `Checkmate! ${players[winnerIndex]?.name} (${winColorName}) trapped the ${loseColorName} King with no legal escape.`,
          stats: [{ label: 'Winning Side', value: winColorName }, { label: 'Ending', value: 'Checkmate' }],
        });
      } else {
        // Stalemate!
        sounds.playScore();
        onGameOver({
          isDraw: true,
          reason: `Stalemate — ${nextTurnColor === 'w' ? 'White' : 'Black'} has no legal moves and is not in check.`,
          stats: [{ label: 'Ending', value: 'Stalemate' }],
        });
      }
    } else {
      setCurrentTurn(nextTurnColor);
      const nextPlayer = nextTurnColor === 'w' ? players[0]?.name : players[1]?.name;
      onTurnChange?.(`${nextPlayer}'s Turn${oppInCheck ? ' (CHECK!)' : ''}`);
    }
  }, [board, currentTurn, getAllLegalMoves, gameOver, isSquareAttacked, onGameOver, onTurnChange, players]);

  // AI Evaluation
  const evaluateBoard = (grid: BoardState): number => {
    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = grid[r][c];
        if (!p) continue;
        const val = PIECE_VALUES[p.type];
        let posVal = 0;
        if (p.type === 'p') posVal = p.color === 'w' ? PAWN_TABLE[r][c] : PAWN_TABLE[7 - r][c];
        if (p.type === 'n') posVal = p.color === 'w' ? KNIGHT_TABLE[r][c] : KNIGHT_TABLE[7 - r][c];

        if (p.color === 'b') score += val + posVal;
        else score -= val + posVal;
      }
    }
    return score;
  };

  // Bot Turn Logic
  useEffect(() => {
    if (isBotTurn) {
      const legals = getAllLegalMoves(board, 'b', enPassantTarget);
      if (legals.length === 0) return;

      const timer = setTimeout(() => {
        let chosen = legals[0];

        if (difficulty === 'easy') {
          chosen = legals[Math.floor(Math.random() * legals.length)];
        } else {
          // 2-ply minimax evaluation
          let bestScore = -Infinity;
          for (const m of legals) {
            const sim = board.map(row => [...row]);
            sim[m.toR][m.toC] = { ...sim[m.fromR][m.fromC]!, hasMoved: true };
            sim[m.fromR][m.fromC] = null;
            const evalScore = evaluateBoard(sim);
            if (evalScore > bestScore) {
              bestScore = evalScore;
              chosen = m;
            }
          }
        }

        executeMove(chosen);
      }, getBotThinkDelay(difficulty, 'tactical'));

      return () => clearTimeout(timer);
    }
  }, [board, difficulty, enPassantTarget, executeMove, getAllLegalMoves, isBotTurn]);

  // Legal moves for currently selected square
  const selectedLegalMoves = useMemo(() => {
    if (!selectedSquare) return [];
    return getLegalMoves(board, selectedSquare[0], selectedSquare[1], enPassantTarget);
  }, [board, enPassantTarget, getLegalMoves, selectedSquare]);

  const p1 = players[0] || { name: 'White', color: '#ffffff' };
  const p2 = players[1] || { name: 'Black', color: '#0f172a' };

  const whiteCapturedPts = Math.round(capturedBlack.reduce((a, p) => a + PIECE_VALUES[p.type], 0) / 100);
  const blackCapturedPts = Math.round(capturedWhite.reduce((a, p) => a + PIECE_VALUES[p.type], 0) / 100);
  const whiteAdv = whiteCapturedPts - blackCapturedPts;
  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  return (
    <div className="flex flex-col items-center justify-center p-1 sm:p-2 max-w-lg mx-auto w-full select-none gap-2.5">
      {/* Top Player Bar (Black / Opponent) */}
      <div className="w-full glass-panel rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-7 h-7 rounded-xl bg-[#14141d] border flex items-center justify-center shrink-0 ${
              currentTurn === 'b' && !gameOver ? 'border-red-500 shadow-[0_0_12px_rgba(255,42,61,0.4)]' : 'border-white/15'
            }`}
          >
            <PieceIcon piece={{ type: 'k', color: 'b' }} sizeClass="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-white truncate flex items-center gap-2">
              <span>{p2.name}</span>
              {whiteAdv < 0 && (
                <span className="text-[10px] font-mono font-bold text-emerald-400">+{Math.abs(whiteAdv)}</span>
              )}
            </div>
            <div className="flex items-center gap-0.5 mt-0.5 min-h-[14px]">
              {capturedWhite.slice(-8).map((pc, i) => (
                <PieceIcon key={i} piece={pc} sizeClass="w-3.5 h-3.5" />
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {inCheck === 'b' && !gameOver && (
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-red-950/80 border border-red-500 text-red-300 animate-pulse">
              Check
            </span>
          )}
          {isBotTurn && !gameOver && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-red-300 bg-red-950/50 border border-red-500/35 px-2.5 py-1 rounded-lg">
              <span className="inline-flex gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a3d] thinking-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a3d] thinking-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff2a3d] thinking-dot" />
              </span>
              Thinking
            </span>
          )}
        </div>
      </div>

      {/* Luxury 8x8 Obsidian & Marble Grandmaster Board */}
      <div className="w-full aspect-square max-w-[480px] p-2 sm:p-2.5 rounded-3xl arena-frame">
        <div className="grid grid-cols-8 grid-rows-8 w-full h-full rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
          {board.map((row, r) =>
            row.map((cell, c) => {
              const isDark = (r + c) % 2 === 1;
              const isSelected = selectedSquare && selectedSquare[0] === r && selectedSquare[1] === c;
              const isLegalDest = selectedLegalMoves.find(m => m.toR === r && m.toC === c);
              const isLastFrom = lastMove && lastMove.fromR === r && lastMove.fromC === c;
              const isLastTo = lastMove && lastMove.toR === r && lastMove.toC === c;
              const isKingChecked = Boolean(cell && cell.type === 'k' && inCheck === cell.color);

              let bgStyle = isDark ? 'bg-[#26242f]' : 'bg-[#dcd8e0]';
              if (isSelected) bgStyle = 'bg-amber-400/75';
              else if (isLastFrom || isLastTo) {
                bgStyle = isDark ? 'bg-[#4b3828]' : 'bg-[#f1dca7]';
              }

              return (
                <div
                  key={`${r}-${c}`}
                  onClick={() => {
                    if (isBotTurn || gameOver) return;
                    if (isLegalDest) {
                      executeMove(isLegalDest);
                      return;
                    }
                    if (cell && cell.color === currentTurn) {
                      setSelectedSquare([r, c]);
                      sounds.playClick();
                    } else {
                      setSelectedSquare(null);
                    }
                  }}
                  className={`relative flex items-center justify-center cursor-pointer select-none transition-colors duration-150 ${bgStyle}`}
                >
                  {/* Algebraic Coordinates on Left & Bottom Edges */}
                  {c === 0 && (
                    <span
                      className={`absolute top-0.5 left-1 text-[8px] sm:text-[9px] font-mono font-bold pointer-events-none ${
                        isDark ? 'text-slate-400/70' : 'text-slate-600/70'
                      }`}
                    >
                      {8 - r}
                    </span>
                  )}
                  {r === 7 && (
                    <span
                      className={`absolute bottom-0.5 right-1 text-[8px] sm:text-[9px] font-mono font-bold pointer-events-none ${
                        isDark ? 'text-slate-400/70' : 'text-slate-600/70'
                      }`}
                    >
                      {FILES[c]}
                    </span>
                  )}

                  {/* King in Check Radial Crimson Alarm */}
                  {isKingChecked && (
                    <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(255,42,61,0.85)_0%,rgba(255,42,61,0)_74%)] animate-pulse pointer-events-none" />
                  )}

                  {/* Legal Move Target Dot / Capture Ring */}
                  {isLegalDest && (
                    <div
                      className={`absolute pointer-events-none z-10 ${
                        cell
                          ? 'inset-1 rounded-full border-[3px] border-[#ff2a3d] shadow-[0_0_10px_rgba(255,42,61,0.7)]'
                          : 'w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-black/35 ring-2 ring-white/40'
                      }`}
                    />
                  )}

                  {/* Staunton Vector Piece */}
                  {cell && (
                    <div className="relative z-10 flex items-center justify-center">
                      <PieceIcon piece={cell} animate={Boolean(isLastTo)} />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Player Bar (White / Player 1) */}
      <div className="w-full glass-panel rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-7 h-7 rounded-xl bg-slate-100 border flex items-center justify-center shrink-0 ${
              currentTurn === 'w' && !gameOver ? 'border-red-500 shadow-[0_0_12px_rgba(255,42,61,0.4)]' : 'border-white/25'
            }`}
          >
            <PieceIcon piece={{ type: 'k', color: 'w' }} sizeClass="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-white truncate flex items-center gap-2">
              <span>{p1.name}</span>
              {whiteAdv > 0 && (
                <span className="text-[10px] font-mono font-bold text-emerald-400">+{whiteAdv}</span>
              )}
            </div>
            <div className="flex items-center gap-0.5 mt-0.5 min-h-[14px]">
              {capturedBlack.slice(-8).map((pc, i) => (
                <PieceIcon key={i} piece={pc} sizeClass="w-3.5 h-3.5" />
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {inCheck === 'w' && !gameOver && (
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-red-950/80 border border-red-500 text-red-300 animate-pulse">
              Check
            </span>
          )}
          {currentTurn === 'w' && !gameOver && (
            <span className="text-[11px] font-bold text-slate-200 bg-white/[0.06] border border-white/10 px-2.5 py-1 rounded-lg">
              Your Move
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
