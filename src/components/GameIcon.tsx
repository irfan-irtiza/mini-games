import React from 'react';

interface GameIconProps {
  gameId: string;
  className?: string;
  fallback?: string;
}

export const GameIcon: React.FC<GameIconProps> = ({ gameId, className = 'w-14 h-14', fallback = 'G' }) => {
  switch (gameId) {
    // 1. LUDO
    case 'ludo':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="ludo-red" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#b91c1c" />
            </linearGradient>
            <linearGradient id="ludo-green" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>
            <linearGradient id="ludo-yellow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
            <linearGradient id="ludo-blue" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
            <filter id="ludo-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000" floodOpacity="0.4" />
            </filter>
          </defs>
          {/* Base rounded shield */}
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0f172a" stroke="#334155" strokeWidth="2" filter="url(#ludo-glow)" />
          {/* 4 Quadrants */}
          <rect x="8" y="8" width="22" height="22" rx="6" fill="url(#ludo-red)" />
          <rect x="34" y="8" width="22" height="22" rx="6" fill="url(#ludo-green)" />
          <rect x="8" y="34" width="22" height="22" rx="6" fill="url(#ludo-blue)" />
          <rect x="34" y="34" width="22" height="22" rx="6" fill="url(#ludo-yellow)" />
          {/* Central cross */}
          <rect x="26" y="6" width="12" height="52" fill="#1e293b" opacity="0.95" />
          <rect x="6" y="26" width="52" height="12" fill="#1e293b" opacity="0.95" />
          {/* Center die block */}
          <rect x="24" y="24" width="16" height="16" rx="4" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="28" cy="28" r="1.5" fill="#ef4444" />
          <circle cx="36" cy="36" r="1.5" fill="#ef4444" />
          <circle cx="32" cy="32" r="1.8" fill="#ef4444" />
          {/* 4 Colored Pawns in homes */}
          <circle cx="19" cy="19" r="4.5" fill="#ffffff" opacity="0.9" />
          <circle cx="19" cy="19" r="3" fill="#ef4444" />
          <circle cx="45" cy="19" r="4.5" fill="#ffffff" opacity="0.9" />
          <circle cx="45" cy="19" r="3" fill="#22c55e" />
          <circle cx="19" cy="45" r="4.5" fill="#ffffff" opacity="0.9" />
          <circle cx="19" cy="45" r="3" fill="#38bdf8" />
          <circle cx="45" cy="45" r="4.5" fill="#ffffff" opacity="0.9" />
          <circle cx="45" cy="45" r="3" fill="#facc15" />
        </svg>
      );

    // 2. CHESS
    case 'chess':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="chess-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id="chess-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#chess-bg)" stroke="#4338ca" strokeWidth="2" />
          {/* Angled Checker Floor */}
          <path d="M12 48 L22 40 L32 48 L22 56 Z" fill="#312e81" opacity="0.6" />
          <path d="M32 48 L42 40 L52 48 L42 56 Z" fill="#312e81" opacity="0.6" />
          <path d="M22 40 L32 32 L42 40 L32 48 Z" fill="#4338ca" opacity="0.5" />
          {/* Golden Staunton Knight Piece */}
          <path
            d="M32 14 C30 14 26 16 24 20 C22 24 21 28 22 31 C22 33 24 34 26 33 C26 30 28 28 30 28 C28 32 28 36 29 40 C27 41 23 43 23 47 C23 49 25 50 28 50 L36 50 C39 50 41 49 41 47 C41 43 38 35 39 30 C40 25 39 19 36 16 C34 14 33 14 32 14 Z"
            fill="url(#chess-gold)"
            stroke="#fef08a"
            strokeWidth="1.2"
          />
          {/* Knight eye & snout details */}
          <circle cx="28" cy="22" r="1.5" fill="#78350f" />
          <path d="M22 30 C24 30 25 31 25 32" stroke="#78350f" strokeWidth="1" strokeLinecap="round" />
          {/* Crown / Stars */}
          <path d="M32 8 L33.5 12 L37.5 12 L34.5 14.5 L35.5 18.5 L32 16 L28.5 18.5 L29.5 14.5 L26.5 12 L30.5 12 Z" fill="#fbbf24" />
        </svg>
      );

    // 3. CHECKERS
    case 'checkers':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="checkers-red" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f87171" />
              <stop offset="60%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
            <linearGradient id="checkers-black" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="60%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#090d16" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090d16" stroke="#334155" strokeWidth="2" />
          {/* Bottom Black Checker Piece */}
          <ellipse cx="28" cy="38" rx="18" ry="9" fill="url(#checkers-black)" stroke="#64748b" strokeWidth="1.5" />
          <ellipse cx="28" cy="36" rx="14" ry="7" fill="#1e293b" stroke="#475569" strokeWidth="1" />
          <ellipse cx="28" cy="36" rx="8" ry="4" fill="#0f172a" />
          {/* Top Red Crowned Checker Piece */}
          <ellipse cx="36" cy="24" rx="18" ry="9" fill="url(#checkers-red)" stroke="#fca5a5" strokeWidth="1.5" />
          <ellipse cx="36" cy="22" rx="14" ry="7" fill="#dc2626" stroke="#f87171" strokeWidth="1" />
          <ellipse cx="36" cy="22" rx="8" ry="4" fill="#991b1b" />
          {/* Golden King Crown */}
          <path d="M30 22 L32 18 L36 21 L40 18 L42 22 L30 22 Z" fill="#facc15" stroke="#eab308" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      );

    // 4. SNAKES & LADDERS
    case 'snakes-and-ladders':
    case 'snakes-ladders':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="snakes-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#064e3b" />
              <stop offset="100%" stopColor="#022c22" />
            </linearGradient>
            <linearGradient id="snake-body" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>
            <linearGradient id="ladder-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#snakes-bg)" stroke="#059669" strokeWidth="2" />
          {/* Golden Ladder */}
          <line x1="20" y1="52" x2="38" y2="12" stroke="url(#ladder-gold)" strokeWidth="3" strokeLinecap="round" />
          <line x1="26" y1="54" x2="44" y2="14" stroke="url(#ladder-gold)" strokeWidth="3" strokeLinecap="round" />
          <line x1="22" y1="47" x2="28" y2="49" stroke="url(#ladder-gold)" strokeWidth="2" />
          <line x1="26" y1="39" x2="32" y2="41" stroke="url(#ladder-gold)" strokeWidth="2" />
          <line x1="30" y1="31" x2="36" y2="33" stroke="url(#ladder-gold)" strokeWidth="2" />
          <line x1="34" y1="23" x2="40" y2="25" stroke="url(#ladder-gold)" strokeWidth="2" />
          <line x1="38" y1="15" x2="44" y2="17" stroke="url(#ladder-gold)" strokeWidth="2" />
          {/* Winding Green Cobra Snake */}
          <path
            d="M48 20 C42 16 38 24 32 26 C26 28 22 20 18 24 C14 28 16 38 22 40 C28 42 34 38 38 44 C42 50 36 54 32 54"
            fill="none"
            stroke="url(#snake-body)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Snake head */}
          <circle cx="50" cy="18" r="4.5" fill="#22c55e" stroke="#16a34a" strokeWidth="1" />
          <circle cx="51.5" cy="17" r="1.2" fill="#facc15" />
          <circle cx="51.5" cy="17" r="0.6" fill="#000" />
          <path d="M53 19 L56 20 M53 19 L56 18" stroke="#ef4444" strokeWidth="1" strokeLinecap="round" />
        </svg>
      );

    // 5. CONNECT FOUR
    case 'connect-four':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="c4-blue" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
            <linearGradient id="c4-red" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
            <linearGradient id="c4-yellow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#eab308" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090d16" stroke="#1e40af" strokeWidth="2" />
          {/* Blue Vertical Rack Frame */}
          <rect x="8" y="12" width="48" height="40" rx="8" fill="url(#c4-blue)" stroke="#60a5fa" strokeWidth="1.5" />
          {/* Disc Slots (4x3 array) */}
          <circle cx="16" cy="20" r="4" fill="url(#c4-red)" />
          <circle cx="26.6" cy="20" r="4" fill="url(#c4-yellow)" />
          <circle cx="37.3" cy="20" r="4" fill="#0f172a" />
          <circle cx="48" cy="20" r="4" fill="url(#c4-red)" />

          <circle cx="16" cy="32" r="4" fill="url(#c4-yellow)" />
          <circle cx="26.6" cy="32" r="4" fill="url(#c4-red)" />
          <circle cx="37.3" cy="32" r="4" fill="url(#c4-yellow)" />
          <circle cx="48" cy="32" r="4" fill="#0f172a" />

          <circle cx="16" cy="44" r="4" fill="url(#c4-red)" />
          <circle cx="26.6" cy="44" r="4" fill="url(#c4-red)" />
          <circle cx="37.3" cy="44" r="4" fill="url(#c4-red)" />
          <circle cx="48" cy="44" r="4" fill="url(#c4-red)" />
          {/* Winning streak trace line */}
          <line x1="12" y1="44" x2="52" y2="44" stroke="#fef08a" strokeWidth="1.5" strokeDasharray="2 2" />
        </svg>
      );

    // 6. OTHELLO
    case 'othello':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="othello-felt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#15803d" />
              <stop offset="100%" stopColor="#064e3b" />
            </linearGradient>
            <linearGradient id="othello-silver" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
            <linearGradient id="othello-black" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#othello-felt)" stroke="#22c55e" strokeWidth="2" />
          {/* Grid lines */}
          <line x1="8" y1="32" x2="56" y2="32" stroke="#14532d" strokeWidth="1.5" />
          <line x1="32" y1="8" x2="32" y2="56" stroke="#14532d" strokeWidth="1.5" />
          {/* Main Dual Flipping Disc */}
          <circle cx="32" cy="32" r="16" fill="url(#othello-black)" stroke="#64748b" strokeWidth="1.5" />
          {/* White half crescent reflection */}
          <path d="M32 16 A16 16 0 0 1 32 48 A16 16 0 0 0 32 16 Z" fill="url(#othello-silver)" />
          {/* Mini discs in corners */}
          <circle cx="20" cy="20" r="5" fill="url(#othello-silver)" stroke="#94a3b8" strokeWidth="1" />
          <circle cx="44" cy="44" r="5" fill="url(#othello-silver)" stroke="#94a3b8" strokeWidth="1" />
          <circle cx="44" cy="20" r="5" fill="url(#othello-black)" stroke="#475569" strokeWidth="1" />
          <circle cx="20" cy="44" r="5" fill="url(#othello-black)" stroke="#475569" strokeWidth="1" />
        </svg>
      );

    // 7. MANCALA
    case 'mancala':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="wood-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#9a3412" />
              <stop offset="100%" stopColor="#431407" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0f172a" stroke="#78350f" strokeWidth="2" />
          {/* Wooden Kalah Oval Board */}
          <rect x="8" y="16" width="48" height="32" rx="16" fill="url(#wood-grad)" stroke="#b45309" strokeWidth="2" />
          {/* Store Pits on Left & Right */}
          <ellipse cx="15" cy="32" rx="4" ry="10" fill="#271005" />
          <ellipse cx="49" cy="32" rx="4" ry="10" fill="#271005" />
          {/* Pit circles */}
          <circle cx="25" cy="26" r="3.5" fill="#271005" />
          <circle cx="32" cy="26" r="3.5" fill="#271005" />
          <circle cx="39" cy="26" r="3.5" fill="#271005" />
          <circle cx="25" cy="38" r="3.5" fill="#271005" />
          <circle cx="32" cy="38" r="3.5" fill="#271005" />
          <circle cx="39" cy="38" r="3.5" fill="#271005" />
          {/* Colorful Gemstones */}
          <circle cx="25" cy="26" r="1.5" fill="#38bdf8" />
          <circle cx="32" cy="26" r="1.5" fill="#f43f5e" />
          <circle cx="39" cy="26" r="1.5" fill="#22c55e" />
          <circle cx="25" cy="38" r="1.5" fill="#fbbf24" />
          <circle cx="32" cy="38" r="1.5" fill="#a855f7" />
          <circle cx="39" cy="38" r="1.5" fill="#38bdf8" />
          <circle cx="49" cy="32" r="2" fill="#fbbf24" />
          <circle cx="15" cy="32" r="2" fill="#f43f5e" />
        </svg>
      );

    // 8. DOTS AND BOXES
    case 'dots-and-boxes':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090d16" stroke="#4f46e5" strokeWidth="2" />
          {/* Claimed Box with Glow */}
          <rect x="18" y="18" width="16" height="16" rx="3" fill="#6366f1" opacity="0.4" />
          <text x="26" y="30" fill="#c7d2fe" fontSize="11" fontWeight="bold" textAnchor="middle">A</text>
          {/* Lines connecting dots */}
          <line x1="18" y1="18" x2="34" y2="18" stroke="#818cf8" strokeWidth="3" strokeLinecap="round" />
          <line x1="18" y1="18" x2="18" y2="34" stroke="#818cf8" strokeWidth="3" strokeLinecap="round" />
          <line x1="34" y1="18" x2="34" y2="34" stroke="#818cf8" strokeWidth="3" strokeLinecap="round" />
          <line x1="18" y1="34" x2="34" y2="34" stroke="#818cf8" strokeWidth="3" strokeLinecap="round" />
          <line x1="34" y1="34" x2="48" y2="34" stroke="#f43f5e" strokeWidth="3" strokeLinecap="round" />
          <line x1="48" y1="18" x2="48" y2="34" stroke="#334155" strokeWidth="2" strokeDasharray="2 2" strokeLinecap="round" />
          {/* 3x3 Dots */}
          {[18, 34, 48].map(x =>
            [18, 34, 48].map(y => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#38bdf8" stroke="#ffffff" strokeWidth="1" />
            ))
          )}
        </svg>
      );

    // 9. BACKGAMMON
    case 'backgammon':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="bg-amber" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#1e1b4b" stroke="#ca8a04" strokeWidth="2" />
          {/* Pips / Triangles */}
          <polygon points="12,8 18,28 24,8" fill="#dc2626" />
          <polygon points="24,8 30,28 36,8" fill="#facc15" />
          <polygon points="36,8 42,28 48,8" fill="#dc2626" />
          <polygon points="12,56 18,36 24,56" fill="#facc15" />
          <polygon points="24,56 30,36 36,56" fill="#dc2626" />
          <polygon points="36,56 42,36 48,56" fill="#facc15" />
          {/* Backgammon Checkers */}
          <circle cx="18" cy="14" r="4.5" fill="#ffffff" stroke="#94a3b8" strokeWidth="1" />
          <circle cx="18" cy="22" r="4.5" fill="#ffffff" stroke="#94a3b8" strokeWidth="1" />
          <circle cx="30" cy="50" r="4.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
          <circle cx="30" cy="42" r="4.5" fill="#0f172a" stroke="#64748b" strokeWidth="1" />
          {/* Pair of Dice in center */}
          <rect x="25" y="27" width="10" height="10" rx="2" fill="#f8fafc" stroke="#64748b" strokeWidth="1" />
          <circle cx="30" cy="32" r="1" fill="#ef4444" />
          <circle cx="27" cy="29" r="0.8" fill="#0f172a" />
          <circle cx="33" cy="35" r="0.8" fill="#0f172a" />
        </svg>
      );

    // 10. BATTLESHIP
    case 'battleship':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="radar-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#082f49" stopOpacity="0.9" />
            </radialGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#082f49" stroke="#0ea5e9" strokeWidth="2" />
          {/* Radar Circles */}
          <circle cx="32" cy="32" r="22" stroke="#0284c7" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
          <circle cx="32" cy="32" r="14" stroke="#0284c7" strokeWidth="1" opacity="0.8" />
          <circle cx="32" cy="32" r="6" stroke="#0284c7" strokeWidth="1" opacity="0.9" />
          <line x1="32" y1="8" x2="32" y2="56" stroke="#0284c7" strokeWidth="1" opacity="0.4" />
          <line x1="8" y1="32" x2="56" y2="32" stroke="#0284c7" strokeWidth="1" opacity="0.4" />
          {/* Armored Warship Silhouette */}
          <path
            d="M14 34 L18 28 L46 28 L50 34 L44 38 L20 38 Z"
            fill="#64748b"
            stroke="#e2e8f0"
            strokeWidth="1.2"
          />
          <rect x="26" y="22" width="12" height="6" rx="1" fill="#475569" stroke="#cbd5e1" strokeWidth="1" />
          <line x1="32" y1="18" x2="32" y2="22" stroke="#e2e8f0" strokeWidth="1.5" />
          {/* Explosion Hit Marker */}
          <circle cx="42" cy="28" r="3.5" fill="#f97316" />
          <circle cx="42" cy="28" r="2" fill="#fef08a" />
          {/* Water Splash */}
          <circle cx="20" cy="44" r="2" fill="#38bdf8" />
        </svg>
      );

    // 11. CHINESE CHECKERS
    case 'chinese-checkers':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0f172a" stroke="#ec4899" strokeWidth="2" />
          {/* Hexagram Star of David Outline */}
          <polygon points="32,8 48,36 16,36" stroke="#ec4899" strokeWidth="1.5" fill="#831843" fillOpacity="0.2" />
          <polygon points="32,56 48,28 16,28" stroke="#ec4899" strokeWidth="1.5" fill="#831843" fillOpacity="0.2" />
          {/* 6-Colored Marble Pins */}
          <circle cx="32" cy="12" r="3.5" fill="#ef4444" stroke="#ffffff" strokeWidth="0.8" />
          <circle cx="46" cy="22" r="3.5" fill="#f59e0b" stroke="#ffffff" strokeWidth="0.8" />
          <circle cx="46" cy="42" r="3.5" fill="#10b981" stroke="#ffffff" strokeWidth="0.8" />
          <circle cx="32" cy="52" r="3.5" fill="#06b6d4" stroke="#ffffff" strokeWidth="0.8" />
          <circle cx="18" cy="42" r="3.5" fill="#3b82f6" stroke="#ffffff" strokeWidth="0.8" />
          <circle cx="18" cy="22" r="3.5" fill="#a855f7" stroke="#ffffff" strokeWidth="0.8" />
          {/* Center marble */}
          <circle cx="32" cy="32" r="4" fill="#fbbf24" stroke="#ffffff" strokeWidth="1" />
        </svg>
      );

    // 12. NINE MEN'S MORRIS
    case 'nine-mens-morris':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0f172a" stroke="#8b5cf6" strokeWidth="2" />
          {/* 3 Concentric Squares */}
          <rect x="12" y="12" width="40" height="40" fill="none" stroke="#64748b" strokeWidth="1.5" />
          <rect x="19" y="19" width="26" height="26" fill="none" stroke="#64748b" strokeWidth="1.5" />
          <rect x="26" y="26" width="12" height="12" fill="none" stroke="#64748b" strokeWidth="1.5" />
          {/* Connecting Crosshairs */}
          <line x1="32" y1="12" x2="32" y2="26" stroke="#64748b" strokeWidth="1.5" />
          <line x1="32" y1="38" x2="32" y2="52" stroke="#64748b" strokeWidth="1.5" />
          <line x1="12" y1="32" x2="26" y2="32" stroke="#64748b" strokeWidth="1.5" />
          <line x1="38" y1="32" x2="52" y2="32" stroke="#64748b" strokeWidth="1.5" />
          {/* Mill Pieces */}
          <circle cx="12" cy="12" r="3" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
          <circle cx="32" cy="12" r="3" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
          <circle cx="52" cy="12" r="3" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
          <circle cx="19" cy="19" r="3" fill="#38bdf8" stroke="#ffffff" strokeWidth="1" />
          <circle cx="45" cy="45" r="3" fill="#38bdf8" stroke="#ffffff" strokeWidth="1" />
        </svg>
      );

    // 13. TIC-TAC-TOE ULTIMATE
    case 'tictactoe-ultimate':
    case 'tic-tac-toe-ultimate':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090d16" stroke="#06b6d4" strokeWidth="2" />
          {/* Heavy Macro Grid Lines */}
          <line x1="24" y1="10" x2="24" y2="54" stroke="#06b6d4" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="40" y1="10" x2="40" y2="54" stroke="#06b6d4" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="10" y1="24" x2="54" y2="24" stroke="#06b6d4" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="10" y1="40" x2="54" y2="40" stroke="#06b6d4" strokeWidth="2.5" strokeLinecap="round" />
          {/* Large X and O and Mini Elements */}
          {/* Big Neon Cyan X in top-left */}
          <line x1="13" y1="13" x2="21" y2="21" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="21" y1="13" x2="13" y2="21" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          {/* Big Neon Magenta O in center */}
          <circle cx="32" cy="32" r="5" stroke="#ec4899" strokeWidth="2.5" />
          {/* Winning Macro X in bottom-right */}
          <line x1="43" y1="43" x2="51" y2="51" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="51" y1="43" x2="43" y2="51" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          {/* Other mini markers */}
          <circle cx="47" cy="17" r="3" stroke="#ec4899" strokeWidth="1.5" />
          <circle cx="17" cy="47" r="3" stroke="#ec4899" strokeWidth="1.5" />
        </svg>
      );

    // 14. GOMOKU
    case 'gomoku':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="goban-wood" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
            <radialGradient id="black-stone" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="100%" stopColor="#090d16" />
            </radialGradient>
            <radialGradient id="white-stone" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#94a3b8" />
            </radialGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#goban-wood)" stroke="#b45309" strokeWidth="2" />
          {/* Goban Grid lines */}
          {[16, 24, 32, 40, 48].map(pos => (
            <React.Fragment key={pos}>
              <line x1={pos} y1="12" x2={pos} y2="52" stroke="#451a03" strokeWidth="1" />
              <line x1="12" y1={pos} x2="52" y2={pos} stroke="#451a03" strokeWidth="1" />
            </React.Fragment>
          ))}
          {/* Winning 5-in-a-row diagonal stones */}
          <circle cx="16" cy="16" r="4.5" fill="url(#black-stone)" stroke="#000" strokeWidth="0.5" />
          <circle cx="24" cy="24" r="4.5" fill="url(#black-stone)" stroke="#000" strokeWidth="0.5" />
          <circle cx="32" cy="32" r="4.5" fill="url(#black-stone)" stroke="#000" strokeWidth="0.5" />
          <circle cx="40" cy="40" r="4.5" fill="url(#black-stone)" stroke="#000" strokeWidth="0.5" />
          <circle cx="48" cy="48" r="4.5" fill="url(#black-stone)" stroke="#000" strokeWidth="0.5" />
          {/* White Opponent stones */}
          <circle cx="24" cy="40" r="4.5" fill="url(#white-stone)" stroke="#64748b" strokeWidth="0.5" />
          <circle cx="40" cy="24" r="4.5" fill="url(#white-stone)" stroke="#64748b" strokeWidth="0.5" />
          {/* Winning gold ray */}
          <line x1="14" y1="14" x2="50" y2="50" stroke="#fef08a" strokeWidth="1.5" strokeDasharray="2 2" />
        </svg>
      );

    // 15. BLACKJACK (21)
    case 'blackjack':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="bj-felt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#047857" />
              <stop offset="100%" stopColor="#064e3b" />
            </linearGradient>
            <linearGradient id="chip-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#bj-felt)" stroke="#10b981" strokeWidth="2" />
          {/* Card 1: Jack of Diamonds (Back/Tilted) */}
          <g transform="rotate(-12 28 32)">
            <rect x="14" y="14" width="22" height="32" rx="3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
            <text x="17" y="23" fill="#dc2626" fontSize="8" fontWeight="bold">J</text>
            <path d="M19 28 L21 25 L23 28 L21 31 Z" fill="#dc2626" />
          </g>
          {/* Card 2: Ace of Spades (Front/Straight) */}
          <g transform="rotate(8 36 32)">
            <rect x="24" y="14" width="22" height="32" rx="3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
            <text x="27" y="23" fill="#0f172a" fontSize="8" fontWeight="bold">A</text>
            {/* Spade symbol */}
            <path d="M35 28 C35 26 31 23 35 19 C39 23 35 26 35 28 Z M34 28 L36 28 L36 31 L34 31 Z" fill="#0f172a" />
          </g>
          {/* Casino Clay Chip ($100) */}
          <circle cx="44" cy="44" r="9" fill="url(#chip-gold)" stroke="#78350f" strokeWidth="1.5" />
          <circle cx="44" cy="44" r="6" fill="#0f172a" />
          <text x="44" y="47" fill="#fbbf24" fontSize="6" fontWeight="black" textAnchor="middle">21</text>
        </svg>
      );

    // 16. SOLITAIRE
    case 'solitaire':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
          {/* Cascading 3 Cards */}
          <rect x="12" y="10" width="22" height="30" rx="3" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1" />
          {/* Card 2 */}
          <rect x="20" y="18" width="22" height="30" rx="3" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <text x="23" y="27" fill="#dc2626" fontSize="7" fontWeight="bold">Q♥</text>
          {/* Card 3 (Top Front) */}
          <rect x="28" y="26" width="22" height="30" rx="3" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
          <text x="31" y="35" fill="#0f172a" fontSize="8" fontWeight="black">K♠</text>
          {/* Big King Crown & Spade */}
          <path d="M37 42 C37 40 33 37 37 34 C41 37 37 40 37 42 Z M36 42 L38 42 L38 45 L36 45 Z" fill="#0f172a" />
        </svg>
      );

    // 17. UNO
    case 'uno':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0f172a" stroke="#f43f5e" strokeWidth="2" />
          {/* Yellow Card (back left) */}
          <g transform="rotate(-15 24 32)">
            <rect x="12" y="14" width="22" height="32" rx="4" fill="#eab308" stroke="#fef08a" strokeWidth="1" />
            <ellipse cx="23" cy="30" rx="8" ry="12" fill="#ffffff" transform="rotate(25 23 30)" />
            <text x="23" y="34" fill="#ca8a04" fontSize="12" fontWeight="black" textAnchor="middle">7</text>
          </g>
          {/* Red Front Card (front right) */}
          <g transform="rotate(10 40 32)">
            <rect x="28" y="14" width="22" height="32" rx="4" fill="#ef4444" stroke="#fca5a5" strokeWidth="1" />
            <ellipse cx="39" cy="30" rx="8" ry="12" fill="#ffffff" transform="rotate(-25 39 30)" />
            <text x="39" y="34" fill="#dc2626" fontSize="11" fontWeight="black" textAnchor="middle">★</text>
          </g>
          {/* 4-Color Wild Disc in Corner */}
          <g transform="translate(10, 42)">
            <circle cx="8" cy="8" r="7" fill="#0f172a" stroke="#ffffff" strokeWidth="1" />
            <path d="M8 1 A7 7 0 0 1 15 8 L8 8 Z" fill="#ef4444" />
            <path d="M15 8 A7 7 0 0 1 8 15 L8 8 Z" fill="#3b82f6" />
            <path d="M8 15 A7 7 0 0 1 1 8 L8 8 Z" fill="#eab308" />
            <path d="M1 8 A7 7 0 0 1 8 1 L8 8 Z" fill="#22c55e" />
          </g>
        </svg>
      );

    // 18. 2048
    case '2048':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="tile-2048" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#ea580c" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#1e1b4b" stroke="#f59e0b" strokeWidth="2" />
          {/* Mini background tiles */}
          <rect x="8" y="8" width="14" height="14" rx="3" fill="#475569" opacity="0.6" />
          <rect x="42" y="8" width="14" height="14" rx="3" fill="#f97316" opacity="0.8" />
          <rect x="8" y="42" width="14" height="14" rx="3" fill="#eab308" opacity="0.8" />
          {/* Main Glowing 2048 Beveled Tile */}
          <rect x="14" y="16" width="36" height="32" rx="7" fill="url(#tile-2048)" stroke="#fef08a" strokeWidth="1.5" />
          <text x="32" y="37" fill="#ffffff" fontSize="13" fontWeight="900" textAnchor="middle" letterSpacing="-0.5">
            2048
          </text>
        </svg>
      );

    // 19. MINESWEEPER
    case 'minesweeper':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
          {/* Beveled 3D Button */}
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#475569" stroke="#64748b" strokeWidth="1" />
          {/* Spiked Mine */}
          <circle cx="28" cy="36" r="10" fill="#0f172a" stroke="#1e293b" strokeWidth="1.5" />
          {/* Spikes */}
          <line x1="28" y1="22" x2="28" y2="50" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="14" y1="36" x2="42" y2="36" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="18" y1="26" x2="38" y2="46" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="18" y1="46" x2="38" y2="26" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          {/* Mine highlight */}
          <circle cx="25" cy="33" r="2.5" fill="#ffffff" opacity="0.8" />
          {/* Red Flag on pole */}
          <line x1="42" y1="14" x2="42" y2="34" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" />
          <polygon points="42,16 52,21 42,26" fill="#ef4444" stroke="#dc2626" strokeWidth="1" />
        </svg>
      );

    // 20. SUDOKU
    case 'sudoku':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090d16" stroke="#3b82f6" strokeWidth="2" />
          {/* 3x3 Grid Matrix */}
          <rect x="10" y="10" width="44" height="44" rx="4" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.5" />
          <line x1="24.6" y1="10" x2="24.6" y2="54" stroke="#60a5fa" strokeWidth="1" />
          <line x1="39.3" y1="10" x2="39.3" y2="54" stroke="#60a5fa" strokeWidth="1" />
          <line x1="10" y1="24.6" x2="54" y2="24.6" stroke="#60a5fa" strokeWidth="1" />
          <line x1="10" y1="39.3" x2="54" y2="39.3" stroke="#60a5fa" strokeWidth="1" />
          {/* Highlighted cell */}
          <rect x="25" y="25" width="14" height="14" fill="#3b82f6" opacity="0.35" />
          {/* Digits in Cells */}
          <text x="17.3" y="21" fill="#f8fafc" fontSize="10" fontWeight="bold" textAnchor="middle">5</text>
          <text x="32" y="21" fill="#38bdf8" fontSize="10" fontWeight="black" textAnchor="middle">3</text>
          <text x="46.6" y="35" fill="#f8fafc" fontSize="10" fontWeight="bold" textAnchor="middle">7</text>
          <text x="17.3" y="50" fill="#f8fafc" fontSize="10" fontWeight="bold" textAnchor="middle">9</text>
          <text x="32" y="36" fill="#facc15" fontSize="11" fontWeight="900" textAnchor="middle">8</text>
        </svg>
      );

    // 21. SNAKE & TETRIS DUAL
    case 'tetris-snake':
    case 'snake-tetris':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090d16" stroke="#10b981" strokeWidth="2" />
          {/* Retro Pixel Snake (Left Side) */}
          <path
            d="M8 20 L24 20 L24 32 L16 32 L16 44 L28 44"
            fill="none"
            stroke="#22c55e"
            strokeWidth="5"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          {/* Apple */}
          <circle cx="28" cy="18" r="3.5" fill="#ef4444" />
          <path d="M28 14.5 C29 13 31 13 31 14" stroke="#22c55e" strokeWidth="1" />
          {/* Tetris Tetrominoes (Right Side) */}
          {/* Cyan I piece */}
          <rect x="46" y="12" width="6" height="24" rx="1" fill="#06b6d4" stroke="#22d3ee" strokeWidth="1" />
          {/* Purple T piece */}
          <path d="M34 38 H52 V44 H46 V50 H40 V44 H34 Z" fill="#a855f7" stroke="#c084fc" strokeWidth="1" />
        </svg>
      );

    // 22. BRICK BREAKER (Arkanoid)
    case 'brick-breaker':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090d16" stroke="#e11d48" strokeWidth="2" />
          {/* Bricks Array */}
          <rect x="10" y="12" width="12" height="5" rx="1" fill="#ef4444" />
          <rect x="26" y="12" width="12" height="5" rx="1" fill="#f59e0b" />
          <rect x="42" y="12" width="12" height="5" rx="1" fill="#10b981" />

          <rect x="10" y="20" width="12" height="5" rx="1" fill="#06b6d4" />
          <rect x="26" y="20" width="12" height="5" rx="1" fill="#8b5cf6" opacity="0.3" stroke="#8b5cf6" strokeDasharray="1 1" />
          <rect x="42" y="20" width="12" height="5" rx="1" fill="#ec4899" />
          {/* Plasma Bouncing Ball */}
          <circle cx="34" cy="34" r="3.5" fill="#ffffff" stroke="#38bdf8" strokeWidth="1.5" />
          <line x1="31" y1="37" x2="25" y2="43" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="2 2" />
          {/* Curved High-Tech Paddle */}
          <rect x="18" y="48" width="28" height="6" rx="3" fill="#38bdf8" stroke="#ffffff" strokeWidth="1" />
        </svg>
      );

    // 23. PAC-MAZE
    case 'pac-maze':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#000000" stroke="#3b82f6" strokeWidth="2" />
          {/* Blue Neon Maze Walls */}
          <path d="M8 18 H26 V28" fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
          <path d="M56 18 H38 V28" fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
          <path d="M16 46 H48" fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
          {/* Pac-Man Character */}
          <path
            d="M26 36 A12 12 0 1 1 26 24 L20 30 Z"
            fill="#facc15"
            stroke="#ca8a04"
            strokeWidth="1"
          />
          {/* Power Pellets */}
          <circle cx="30" cy="30" r="2" fill="#fed7aa" />
          <circle cx="38" cy="30" r="2" fill="#fed7aa" />
          {/* Scared Ghost (Blinky / Inky) */}
          <path
            d="M44 26 C44 21 52 21 52 26 V36 L50 34 L48 36 L46 34 L44 36 Z"
            fill="#38bdf8"
          />
          <circle cx="47" cy="27" r="1.5" fill="#ffffff" />
          <circle cx="50" cy="27" r="1.5" fill="#ffffff" />
        </svg>
      );

    // 24. FLAPPY BIRD
    case 'flappy-bird':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="flappy-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#bae6fd" />
            </linearGradient>
            <linearGradient id="pipe-green" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#15803d" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#flappy-sky)" stroke="#0284c7" strokeWidth="2" />
          {/* Green Obstacle Pipes */}
          {/* Top pipe */}
          <rect x="44" y="4" width="12" height="18" fill="url(#pipe-green)" stroke="#14532d" strokeWidth="1" />
          <rect x="42" y="18" width="16" height="6" rx="1" fill="url(#pipe-green)" stroke="#14532d" strokeWidth="1" />
          {/* Bottom pipe */}
          <rect x="42" y="38" width="16" height="6" rx="1" fill="url(#pipe-green)" stroke="#14532d" strokeWidth="1" />
          <rect x="44" y="44" width="12" height="16" fill="url(#pipe-green)" stroke="#14532d" strokeWidth="1" />
          {/* Flappy Yellow Bird */}
          <circle cx="24" cy="30" r="10" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" />
          {/* Eye */}
          <circle cx="29" cy="27" r="3.5" fill="#ffffff" stroke="#000" strokeWidth="0.8" />
          <circle cx="30" cy="27" r="1.5" fill="#000" />
          {/* Beak */}
          <path d="M32 29 L40 32 L32 35 Z" fill="#f97316" stroke="#c2410c" strokeWidth="0.8" />
          {/* Flapping Wing */}
          <ellipse cx="18" cy="32" rx="5" ry="3.5" fill="#ffffff" stroke="#eab308" strokeWidth="1" />
        </svg>
      );

    // 25. MEMORY MATCH
    case 'memory-match':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0f172a" stroke="#a855f7" strokeWidth="2" />
          {/* Left Matched Card (Revealed Diamond) */}
          <rect x="10" y="14" width="20" height="28" rx="4" fill="#6366f1" stroke="#a5b4fc" strokeWidth="1.5" />
          {/* Sparkling Diamond Gem */}
          <polygon points="20,20 26,27 20,35 14,27" fill="#38bdf8" stroke="#ffffff" strokeWidth="1" />
          {/* Right Matched Card (Revealed Diamond) */}
          <rect x="34" y="14" width="20" height="28" rx="4" fill="#6366f1" stroke="#a5b4fc" strokeWidth="1.5" />
          <polygon points="44,20 50,27 44,35 38,27" fill="#38bdf8" stroke="#ffffff" strokeWidth="1" />
          {/* Sparkles on Match */}
          <path d="M32 20 L33 24 L37 25 L33 26 L32 30 L31 26 L27 25 L31 24 Z" fill="#facc15" />
          {/* Bottom flipped card indicator */}
          <rect x="18" y="46" width="28" height="6" rx="3" fill="#334155" />
        </svg>
      );

    // 26. WORDLE WORD GUESS
    case 'word-guess':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090d16" stroke="#22c55e" strokeWidth="2" />
          {/* 5 Wordle Letter Tiles */}
          {/* Tile 1: W (Green - Correct) */}
          <rect x="7" y="22" width="9" height="18" rx="2" fill="#22c55e" stroke="#15803d" strokeWidth="1" />
          <text x="11.5" y="35" fill="#ffffff" fontSize="9" fontWeight="900" textAnchor="middle">W</text>
          {/* Tile 2: O (Green - Correct) */}
          <rect x="18" y="22" width="9" height="18" rx="2" fill="#22c55e" stroke="#15803d" strokeWidth="1" />
          <text x="22.5" y="35" fill="#ffffff" fontSize="9" fontWeight="900" textAnchor="middle">O</text>
          {/* Tile 3: R (Yellow - Present) */}
          <rect x="29" y="22" width="9" height="18" rx="2" fill="#eab308" stroke="#ca8a04" strokeWidth="1" />
          <text x="33.5" y="35" fill="#ffffff" fontSize="9" fontWeight="900" textAnchor="middle">R</text>
          {/* Tile 4: D (Green - Correct) */}
          <rect x="40" y="22" width="9" height="18" rx="2" fill="#22c55e" stroke="#15803d" strokeWidth="1" />
          <text x="44.5" y="35" fill="#ffffff" fontSize="9" fontWeight="900" textAnchor="middle">D</text>
          {/* Tile 5: S (Grey - Absent) */}
          <rect x="51" y="22" width="9" height="18" rx="2" fill="#475569" stroke="#334155" strokeWidth="1" />
          <text x="55.5" y="35" fill="#ffffff" fontSize="9" fontWeight="900" textAnchor="middle">S</text>
        </svg>
      );

    // 27. NONOGRAM (Picross)
    case 'nonogram':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090d16" stroke="#06b6d4" strokeWidth="2" />
          {/* Grid Background */}
          <rect x="16" y="16" width="38" height="38" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1" />
          {/* Clue Numbers */}
          <text x="22" y="13" fill="#38bdf8" fontSize="7" fontWeight="bold">1</text>
          <text x="31" y="13" fill="#38bdf8" fontSize="7" fontWeight="bold">3</text>
          <text x="40" y="13" fill="#38bdf8" fontSize="7" fontWeight="bold">1</text>
          <text x="11" y="24" fill="#38bdf8" fontSize="7" fontWeight="bold">1</text>
          <text x="11" y="33" fill="#38bdf8" fontSize="7" fontWeight="bold">3</text>
          <text x="11" y="42" fill="#38bdf8" fontSize="7" fontWeight="bold">1</text>
          {/* Filled Pixel Blocks forming heart / emblem */}
          <rect x="25" y="18" width="8" height="8" fill="#38bdf8" />
          <rect x="35" y="18" width="8" height="8" fill="#38bdf8" />
          <rect x="18" y="27" width="8" height="8" fill="#38bdf8" />
          <rect x="27" y="27" width="8" height="8" fill="#38bdf8" />
          <rect x="36" y="27" width="8" height="8" fill="#38bdf8" />
          <rect x="45" y="27" width="8" height="8" fill="#38bdf8" />
          <rect x="27" y="36" width="8" height="8" fill="#38bdf8" />
          <rect x="36" y="36" width="8" height="8" fill="#38bdf8" />
          <rect x="31" y="45" width="8" height="7" fill="#38bdf8" />
        </svg>
      );

    // 28. SPACE INVADERS
    case 'space-invaders':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090508" stroke="#ff2a3d" strokeWidth="2" />
          {/* Invader Pixels */}
          <rect x="20" y="16" width="4" height="4" fill="#ff2a3d" />
          <rect x="40" y="16" width="4" height="4" fill="#ff2a3d" />
          <rect x="24" y="20" width="4" height="4" fill="#ff2a3d" />
          <rect x="36" y="20" width="4" height="4" fill="#ff2a3d" />
          <rect x="16" y="24" width="32" height="4" fill="#ff2a3d" />
          <rect x="12" y="28" width="40" height="8" fill="#ff2a3d" />
          {/* Eyes */}
          <rect x="20" y="30" width="6" height="4" fill="#000000" />
          <rect x="38" y="30" width="6" height="4" fill="#000000" />
          {/* Tentacles */}
          <rect x="16" y="36" width="6" height="6" fill="#ff2a3d" />
          <rect x="42" y="36" width="6" height="6" fill="#ff2a3d" />
          <rect x="26" y="36" width="12" height="4" fill="#ff2a3d" />
          {/* Cannon at bottom */}
          <rect x="26" y="48" width="12" height="6" rx="2" fill="#22c55e" />
          <rect x="30" y="45" width="4" height="3" fill="#22c55e" />
        </svg>
      );

    // 29. PONG EXTREME
    case 'pong':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090508" stroke="#ff2a3d" strokeWidth="2" />
          {/* Center line */}
          <line x1="32" y1="10" x2="32" y2="54" stroke="#334155" strokeWidth="2" strokeDasharray="4 4" />
          {/* Left Paddle (Crimson) */}
          <rect x="12" y="20" width="5" height="22" rx="2" fill="#ff2a3d" />
          {/* Right Paddle (Cyan) */}
          <rect x="47" y="26" width="5" height="22" rx="2" fill="#38bdf8" />
          {/* Ball with speed trail */}
          <line x1="22" y1="28" x2="35" y2="33" stroke="#ff2a3d" strokeWidth="2" strokeOpacity="0.4" />
          <circle cx="36" cy="33" r="3.5" fill="#ffffff" />
        </svg>
      );

    // 30. AIR HOCKEY PRO
    case 'air-hockey':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090d16" stroke="#06b6d4" strokeWidth="2" />
          {/* Table markings */}
          <circle cx="32" cy="32" r="14" stroke="#1e293b" strokeWidth="2" />
          <line x1="8" y1="32" x2="56" y2="32" stroke="#1e293b" strokeWidth="2" />
          {/* Top Mallet (Cyan) */}
          <circle cx="32" cy="18" r="7" fill="#0284c7" stroke="#38bdf8" strokeWidth="2" />
          <circle cx="32" cy="18" r="3" fill="#bae6fd" />
          {/* Bottom Mallet (Red) */}
          <circle cx="32" cy="46" r="7" fill="#b91c1c" stroke="#ff2a3d" strokeWidth="2" />
          <circle cx="32" cy="46" r="3" fill="#fecaca" />
          {/* Puck */}
          <circle cx="32" cy="32" r="4.5" fill="#ffffff" stroke="#000000" strokeWidth="1.5" />
        </svg>
      );

    // 31. FREECELL SOLITAIRE
    case 'freecell':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090d12" stroke="#10b981" strokeWidth="2" />
          {/* 4 Top FreeCells */}
          <rect x="10" y="12" width="7" height="10" rx="1.5" fill="#064e3b" stroke="#10b981" strokeWidth="1" />
          <rect x="19" y="12" width="7" height="10" rx="1.5" fill="#064e3b" stroke="#10b981" strokeWidth="1" />
          <rect x="38" y="12" width="7" height="10" rx="1.5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1" />
          <rect x="47" y="12" width="7" height="10" rx="1.5" fill="#1e293b" stroke="#ef4444" strokeWidth="1" />
          {/* Center Cascades */}
          <rect x="14" y="27" width="16" height="24" rx="3" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="18" y="42" fill="#ef4444" fontSize="12" fontWeight="bold">♥</text>
          <rect x="28" y="29" width="16" height="24" rx="3" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="32" y="44" fill="#000000" fontSize="12" fontWeight="bold">♠</text>
        </svg>
      );

    // 32. SPIDER SOLITAIRE
    case 'spider-solitaire':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0d0914" stroke="#8b5cf6" strokeWidth="2" />
          {/* Web lines */}
          <line x1="12" y1="12" x2="52" y2="52" stroke="#4c1d95" strokeWidth="1.5" />
          <line x1="52" y1="12" x2="12" y2="52" stroke="#4c1d95" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="14" stroke="#4c1d95" strokeWidth="1.5" fill="none" />
          {/* Spider Center Emblem */}
          <circle cx="32" cy="32" r="7" fill="#8b5cf6" />
          <circle cx="32" cy="22" r="4.5" fill="#8b5cf6" />
          {/* Legs */}
          <path d="M26 28 L14 22 M26 32 L12 33 M26 36 L15 44" stroke="#a78bfa" strokeWidth="2" strokeLinecap="round" />
          <path d="M38 28 L50 22 M38 32 L52 33 M38 36 L49 44" stroke="#a78bfa" strokeWidth="2" strokeLinecap="round" />
          {/* Spade symbol on abdomen */}
          <text x="29" y="35" fill="#ffffff" fontSize="8" fontWeight="bold">♠</text>
        </svg>
      );

    // 33. CODEBREAKER MASTERMIND
    case 'codebreaker':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0f0c08" stroke="#f59e0b" strokeWidth="2" />
          {/* 4 Colored Secret Pegs */}
          <circle cx="16" cy="24" r="5" fill="#ef4444" stroke="#fca5a5" strokeWidth="1" />
          <circle cx="28" cy="24" r="5" fill="#3b82f6" stroke="#93c5fd" strokeWidth="1" />
          <circle cx="40" cy="24" r="5" fill="#22c55e" stroke="#86efac" strokeWidth="1" />
          <circle cx="52" cy="24" r="5" fill="#eab308" stroke="#fef08a" strokeWidth="1" />
          {/* Clue indicator pegs row */}
          <rect x="12" y="36" width="40" height="14" rx="4" fill="#1e1e2d" stroke="#374151" strokeWidth="1" />
          <circle cx="20" cy="43" r="2.5" fill="#ef4444" />
          <circle cx="28" cy="43" r="2.5" fill="#ef4444" />
          <circle cx="36" cy="43" r="2.5" fill="#ffffff" />
          <circle cx="44" cy="43" r="2.5" fill="#475569" />
        </svg>
      );

    // 34. TOWER OF HANOI
    case 'tower-of-hanoi':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0f0810" stroke="#ec4899" strokeWidth="2" />
          {/* Base */}
          <rect x="10" y="48" width="44" height="4" rx="2" fill="#475569" />
          {/* 3 Poles */}
          <rect x="17" y="20" width="3" height="28" rx="1.5" fill="#334155" />
          <rect x="31" y="20" width="3" height="28" rx="1.5" fill="#334155" />
          <rect x="45" y="20" width="3" height="28" rx="1.5" fill="#334155" />
          {/* Discs on middle pole */}
          <rect x="22" y="42" width="20" height="5" rx="2.5" fill="#ff2a3d" />
          <rect x="25" y="36" width="14" height="5" rx="2.5" fill="#eab308" />
          <rect x="27" y="30" width="10" height="5" rx="2.5" fill="#38bdf8" />
        </svg>
      );

    // 35. 15-PUZZLE SLIDING TILES
    case 'sliding-puzzle':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090508" stroke="#ff2a3d" strokeWidth="2" />
          {/* 4 Quadrants / Tiles */}
          <rect x="12" y="12" width="18" height="18" rx="4" fill="#181824" stroke="#ff2a3d" strokeWidth="1.5" />
          <text x="17" y="25" fill="#ffffff" fontSize="11" fontWeight="bold">1</text>
          <rect x="34" y="12" width="18" height="18" rx="4" fill="#181824" stroke="#ff2a3d" strokeWidth="1.5" />
          <text x="39" y="25" fill="#ffffff" fontSize="11" fontWeight="bold">2</text>
          <rect x="12" y="34" width="18" height="18" rx="4" fill="#181824" stroke="#ff2a3d" strokeWidth="1.5" />
          <text x="17" y="47" fill="#ffffff" fontSize="11" fontWeight="bold">3</text>
          {/* Empty quadrant with subtle slide arrow */}
          <rect x="34" y="34" width="18" height="18" rx="4" fill="#000000" stroke="#334155" strokeWidth="1" strokeDasharray="3 3" />
          <path d="M40 43 L46 43 M44 40 L47 43 L44 46" stroke="#ff2a3d" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    // 36. CARROM STRIKE
    case 'carrom':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#120b0c" stroke="#f59e0b" strokeWidth="2" />
          {/* 4 Corner pockets */}
          <circle cx="12" cy="12" r="4" fill="#000" stroke="#ff2a3d" strokeWidth="1.2" />
          <circle cx="52" cy="12" r="4" fill="#000" stroke="#ff2a3d" strokeWidth="1.2" />
          <circle cx="12" cy="52" r="4" fill="#000" stroke="#ff2a3d" strokeWidth="1.2" />
          <circle cx="52" cy="52" r="4" fill="#000" stroke="#ff2a3d" strokeWidth="1.2" />
          {/* Center compass ring */}
          <circle cx="32" cy="29" r="13" stroke="#ff2a3d" strokeWidth="1.2" strokeOpacity="0.6" />
          {/* Queen & Coins */}
          <circle cx="32" cy="29" r="4.5" fill="#ff2a3d" stroke="#fda4af" strokeWidth="1" />
          <circle cx="24" cy="24" r="3.5" fill="#f8fafc" />
          <circle cx="40" cy="24" r="3.5" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
          {/* Gold Striker */}
          <circle cx="32" cy="48" r="5.5" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.5" />
          <circle cx="32" cy="48" r="2" fill="#ff2a3d" />
        </svg>
      );

    // 37. HEX CONQUEST
    case 'hex-conquest':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#09070d" stroke="#ff2a3d" strokeWidth="2" />
          <polygon points="32,12 41,17 41,27 32,32 23,27 23,17" fill="#ff2a3d" stroke="#fda4af" strokeWidth="1.5" />
          <polygon points="22,28 31,33 31,43 22,48 13,43 13,33" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1.5" />
          <polygon points="42,28 51,33 51,43 42,48 33,43 33,33" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
          <circle cx="32" cy="22" r="2.5" fill="#ffffff" />
        </svg>
      );

    // 38. DOMINOES CLASSIC
    case 'dominoes':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090b12" stroke="#38bdf8" strokeWidth="2" />
          <rect x="19" y="10" width="26" height="44" rx="5" fill="#181826" stroke="#e2e8f0" strokeWidth="2" />
          <line x1="22" y1="32" x2="42" y2="32" stroke="#ff2a3d" strokeWidth="2" />
          {/* Top pips (3) */}
          <circle cx="25" cy="16" r="2.2" fill="#ffffff" />
          <circle cx="32" cy="21" r="2.2" fill="#ffffff" />
          <circle cx="39" cy="26" r="2.2" fill="#ffffff" />
          {/* Bottom pips (4) */}
          <circle cx="26" cy="39" r="2.2" fill="#38bdf8" />
          <circle cx="38" cy="39" r="2.2" fill="#38bdf8" />
          <circle cx="26" cy="48" r="2.2" fill="#38bdf8" />
          <circle cx="38" cy="48" r="2.2" fill="#38bdf8" />
        </svg>
      );

    // 39. TEXAS HOLD'EM POKER
    case 'texas-holdem':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#06140f" stroke="#10b981" strokeWidth="2" />
          {/* Ace of Spades & Ace of Hearts */}
          <rect x="12" y="14" width="22" height="32" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" transform="rotate(-10 23 30)" />
          <text x="16" y="34" fill="#0f172a" fontSize="14" fontWeight="bold" transform="rotate(-10 23 30)">A♠</text>
          <rect x="28" y="16" width="22" height="32" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" transform="rotate(8 39 32)" />
          <text x="31" y="37" fill="#dc2626" fontSize="14" fontWeight="bold" transform="rotate(8 39 32)">A♥</text>
          {/* Poker Chip */}
          <circle cx="46" cy="48" r="8" fill="#ff2a3d" stroke="#facc15" strokeWidth="2" strokeDasharray="3 2" />
        </svg>
      );

    // 40. TRIPEAKS SOLITAIRE
    case 'tripeaks':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0f0b07" stroke="#f59e0b" strokeWidth="2" />
          {/* Three Mountain Peaks */}
          <polygon points="10,46 21,20 32,46" fill="#ff2a3d" fillOpacity="0.85" />
          <polygon points="21,46 32,16 43,46" fill="#f59e0b" />
          <polygon points="32,46 43,20 54,46" fill="#dc2626" fillOpacity="0.9" />
          {/* Card Emblem at Base */}
          <rect x="24" y="36" width="16" height="19" rx="3" fill="#ffffff" stroke="#facc15" strokeWidth="1.5" />
          <text x="28" y="49" fill="#dc2626" fontSize="11" fontWeight="bold">♦</text>
        </svg>
      );

    // 41. VIDEO POKER (JACKS OR BETTER)
    case 'video-poker':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#120711" stroke="#ec4899" strokeWidth="2" />
          {/* Royal Crown + J/Q/K Cards */}
          <rect x="11" y="20" width="14" height="22" rx="3" fill="#fff" />
          <text x="14" y="35" fill="#0f172a" fontSize="11" fontWeight="bold">J</text>
          <rect x="25" y="16" width="14" height="24" rx="3" fill="#fff" stroke="#facc15" strokeWidth="1.5" />
          <text x="28" y="33" fill="#dc2626" fontSize="11" fontWeight="bold">Q</text>
          <rect x="39" y="20" width="14" height="22" rx="3" fill="#fff" />
          <text x="42" y="35" fill="#0f172a" fontSize="11" fontWeight="bold">K</text>
          <rect x="14" y="46" width="36" height="7" rx="3.5" fill="#facc15" />
          <text x="21" y="52" fill="#000" fontSize="6.5" fontWeight="900">JACKPOT</text>
        </svg>
      );

    // 42. ASTEROIDS BLITZ
    case 'asteroids':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#06060b" stroke="#ff2a3d" strokeWidth="2" />
          {/* Jagged Asteroid */}
          <polygon points="44,12 52,18 50,28 40,30 34,22 38,13" fill="#2b0c12" stroke="#ff2a3d" strokeWidth="2" />
          {/* Vector Ship */}
          <polygon points="28,32 14,48 22,44 30,52" fill="#ffffff" stroke="#ff2a3d" strokeWidth="1.5" />
          {/* Laser Shots */}
          <circle cx="34" cy="27" r="2.2" fill="#38bdf8" />
          <circle cx="39" cy="23" r="2.2" fill="#38bdf8" />
        </svg>
      );

    // 43. CRIMSON PINBALL
    case 'pinball':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#08070d" stroke="#ff2a3d" strokeWidth="2" />
          {/* Glowing Bumpers */}
          <circle cx="22" cy="20" r="6" fill="#ff2a3d" stroke="#fda4af" strokeWidth="1.5" />
          <circle cx="42" cy="20" r="6" fill="#facc15" stroke="#fef08a" strokeWidth="1.5" />
          <circle cx="32" cy="31" r="5" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1.5" />
          {/* Flippers */}
          <line x1="12" y1="45" x2="27" y2="51" stroke="#ff2a3d" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="52" y1="45" x2="37" y2="51" stroke="#ff2a3d" strokeWidth="4.5" strokeLinecap="round" />
          {/* Steel Ball */}
          <circle cx="34" cy="43" r="4" fill="#ffffff" />
        </svg>
      );

    // 44. BLADE RUSH
    case 'fruit-slice':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#120906" stroke="#f97316" strokeWidth="2" />
          {/* Sliced Orb Halves */}
          <path d="M18 32 A14 14 0 0 1 42 20 Z" fill="#ff2a3d" />
          <path d="M22 44 A14 14 0 0 0 46 32 Z" fill="#22c55e" />
          {/* Crimson Katana Slash */}
          <path d="M10 48 Q32 30 54 14" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M10 48 Q32 30 54 14" stroke="#ff2a3d" strokeWidth="7" strokeOpacity="0.4" strokeLinecap="round" />
        </svg>
      );

    // 45. CYBER RUNNER
    case 'dino-runner':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#070a12" stroke="#38bdf8" strokeWidth="2" />
          {/* Horizon Line */}
          <line x1="8" y1="48" x2="56" y2="48" stroke="#ff2a3d" strokeWidth="2.5" />
          {/* Leaping Cyber Runner */}
          <rect x="15" y="18" width="14" height="18" rx="4" fill="#ffffff" />
          <rect x="23" y="21" width="6" height="3.5" fill="#ff2a3d" />
          {/* Laser Spike */}
          <polygon points="38,48 45,28 52,48" fill="#ff2a3d" />
        </svg>
      );

    // 46. PHANTOM SMASH
    case 'whack-a-mole':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0d0714" stroke="#a855f7" strokeWidth="2" />
          {/* Pad Hole */}
          <ellipse cx="32" cy="48" rx="18" ry="6" fill="#1e1b2e" stroke="#a855f7" strokeWidth="2" />
          {/* Popping Phantom */}
          <path d="M20 46 V28 A12 12 0 0 1 44 28 V46 Z" fill="#ff2a3d" />
          <circle cx="27" cy="29" r="2.5" fill="#ffffff" />
          <circle cx="37" cy="29" r="2.5" fill="#ffffff" />
          {/* Impact Sparks */}
          <path d="M16 18 L21 21 M48 18 L43 21 M32 10 L32 15" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    // 47. STARFALL DODGE
    case 'meteor-dodge':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#08080e" stroke="#facc15" strokeWidth="2" />
          {/* Falling Meteors */}
          <circle cx="20" cy="20" r="6" fill="#ff2a3d" />
          <line x1="16" y1="12" x2="20" y2="20" stroke="#f97316" strokeWidth="2.5" />
          <circle cx="46" cy="24" r="5" fill="#ff2a3d" />
          {/* Golden Star */}
          <circle cx="34" cy="16" r="3.5" fill="#facc15" />
          {/* Shielded Ship */}
          <circle cx="32" cy="44" r="11" stroke="#38bdf8" strokeWidth="1.8" strokeDasharray="3 2" />
          <polygon points="32,35 39,49 32,46 25,49" fill="#ffffff" />
        </svg>
      );

    // 48. PULSE MEMORY
    case 'simon-says':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#070d0b" stroke="#10b981" strokeWidth="2" />
          <path d="M30 12 A20 20 0 0 0 12 30 H30 Z" fill="#ff2a3d" />
          <path d="M34 12 A20 20 0 0 1 52 30 H34 Z" fill="#38bdf8" />
          <path d="M12 34 A20 20 0 0 0 30 52 V34 Z" fill="#facc15" />
          <path d="M52 34 A20 20 0 0 1 34 52 V34 Z" fill="#10b981" />
          <circle cx="32" cy="32" r="8" fill="#09090d" stroke="#ffffff" strokeWidth="2" />
        </svg>
      );

    // 49. LIGHTS OUT GRID
    case 'lights-out':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0a0608" stroke="#ff2a3d" strokeWidth="2" />
          {/* 3x3 Glowing Plus Pattern */}
          <rect x="13" y="13" width="11" height="11" rx="3" fill="#181822" />
          <rect x="26.5" y="13" width="11" height="11" rx="3" fill="#ff2a3d" />
          <rect x="40" y="13" width="11" height="11" rx="3" fill="#181822" />
          <rect x="13" y="26.5" width="11" height="11" rx="3" fill="#ff2a3d" />
          <rect x="26.5" y="26.5" width="11" height="11" rx="3" fill="#facc15" />
          <rect x="40" y="26.5" width="11" height="11" rx="3" fill="#ff2a3d" />
          <rect x="13" y="40" width="11" height="11" rx="3" fill="#181822" />
          <rect x="26.5" y="40" width="11" height="11" rx="3" fill="#ff2a3d" />
          <rect x="40" y="40" width="11" height="11" rx="3" fill="#181822" />
        </svg>
      );

    // 50. CIPHER HANGMAN
    case 'hangman':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#070b12" stroke="#38bdf8" strokeWidth="2" />
          <path d="M14 50 H36 M20 50 V14 H44 V21" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="44" cy="26" r="5" stroke="#ff2a3d" strokeWidth="2.5" />
          <path d="M44 31 V43 M38 36 L44 34 L50 36 M39 49 L44 43 L49 49" stroke="#ff2a3d" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    // 51. BUBBLE POP ARENA
    case 'bubble-shooter':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#070b12" stroke="#38bdf8" strokeWidth="2" />
          <circle cx="22" cy="20" r="7" fill="#ff2a3d" stroke="#fda4af" strokeWidth="1.5" />
          <circle cx="36" cy="20" r="7" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1.5" />
          <circle cx="29" cy="31" r="7" fill="#facc15" stroke="#fef08a" strokeWidth="1.5" />
          <circle cx="43" cy="31" r="7" fill="#10b981" stroke="#a7f3d0" strokeWidth="1.5" />
          <line x1="32" y1="50" x2="32" y2="39" stroke="#ffffff" strokeWidth="2" strokeDasharray="3 3" />
          <circle cx="32" cy="51" r="5" fill="#ff2a3d" stroke="#ffffff" strokeWidth="1.5" />
        </svg>
      );

    // 52. 8-BALL POOL
    case 'billiards':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0c070a" stroke="#ff2a3d" strokeWidth="2" />
          <circle cx="32" cy="32" r="18" fill="#14141d" stroke="#ffffff" strokeWidth="2" />
          <circle cx="32" cy="32" r="8" fill="#ffffff" />
          <text x="28.5" y="36" fill="#000000" fontSize="11" fontWeight="900">8</text>
          <line x1="10" y1="54" x2="21" y2="43" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    // 53. COLOR FLOOD
    case 'color-flood':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0b0812" stroke="#a855f7" strokeWidth="2" />
          <rect x="12" y="12" width="13" height="13" rx="3" fill="#ff2a3d" />
          <rect x="26" y="12" width="13" height="13" rx="3" fill="#ff2a3d" />
          <rect x="40" y="12" width="12" height="13" rx="3" fill="#38bdf8" />
          <rect x="12" y="26" width="13" height="13" rx="3" fill="#ff2a3d" />
          <rect x="26" y="26" width="13" height="13" rx="3" fill="#facc15" />
          <rect x="40" y="26" width="12" height="13" rx="3" fill="#10b981" />
          <rect x="12" y="40" width="13" height="12" rx="3" fill="#a855f7" />
          <rect x="26" y="40" width="13" height="12" rx="3" fill="#38bdf8" />
          <rect x="40" y="40" width="12" height="12" rx="3" fill="#f97316" />
        </svg>
      );

    // 54. STACK TOWER
    case 'stack-tower':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0b0608" stroke="#ff2a3d" strokeWidth="2" />
          <rect x="12" y="44" width="40" height="8" rx="2.5" fill="#991b1b" />
          <rect x="16" y="34" width="32" height="8" rx="2.5" fill="#dc2626" />
          <rect x="20" y="24" width="24" height="8" rx="2.5" fill="#ff2a3d" />
          <rect x="26" y="14" width="20" height="8" rx="2.5" fill="#fb7185" stroke="#ffffff" strokeWidth="1.2" />
        </svg>
      );

    // 55. CROSSY DASH
    case 'crossy-dash':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#090a10" stroke="#facc15" strokeWidth="2" />
          <rect x="8" y="16" width="48" height="12" fill="#072235" />
          <rect x="14" y="19" width="20" height="6" rx="3" fill="#0ea5e9" />
          <rect x="8" y="34" width="48" height="12" fill="#14141d" />
          <rect x="34" y="37" width="16" height="6" rx="3" fill="#ff2a3d" />
          <rect x="26" y="44" width="12" height="12" rx="3" fill="#ffffff" />
          <rect x="29" y="46" width="6" height="2.5" fill="#ff2a3d" />
        </svg>
      );

    // 56. NEON RHYTHM TILES
    case 'neon-tiles':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#08060b" stroke="#ff2a3d" strokeWidth="2" />
          <rect x="12" y="12" width="8" height="16" rx="3" fill="#ff2a3d" />
          <rect x="23" y="24" width="8" height="16" rx="3" fill="#fb7185" />
          <rect x="34" y="14" width="8" height="16" rx="3" fill="#f59e0b" />
          <rect x="45" y="30" width="8" height="16" rx="3" fill="#38bdf8" />
          <line x1="10" y1="48" x2="54" y2="48" stroke="#ff2a3d" strokeWidth="2.5" />
        </svg>
      );

    // 57. FRUIT BLADE
    case 'fruit-blade':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0c0609" stroke="#ff2a3d" strokeWidth="2" />
          <path d="M16 38 A16 16 0 0 1 42 18 L29 31 Z" fill="#15803d" />
          <path d="M19 36 A13 13 0 0 1 40 21 L29 31 Z" fill="#f43f5e" />
          <path d="M48 26 A16 16 0 0 1 22 46 L35 33 Z" fill="#15803d" />
          <path d="M45 28 A13 13 0 0 1 24 43 L35 33 Z" fill="#f43f5e" />
          <path d="M12 50 L52 14" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
          <path d="M12 50 L52 14" stroke="#ff2a3d" strokeWidth="6" strokeOpacity="0.35" strokeLinecap="round" />
        </svg>
      );

    // 58. ARCHERY MASTER
    case 'archery-master':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0b0908" stroke="#eab308" strokeWidth="2" />
          <circle cx="32" cy="32" r="20" fill="#f8fafc" />
          <circle cx="32" cy="32" r="15" fill="#0284c7" />
          <circle cx="32" cy="32" r="10" fill="#dc2626" />
          <circle cx="32" cy="32" r="5" fill="#facc15" />
          <line x1="32" y1="32" x2="50" y2="14" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="52,12 45,14 50,19" fill="#ff2a3d" />
        </svg>
      );

    // 59. HEXA MERGE 2048
    case 'hexa-merge':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0c0814" stroke="#a855f7" strokeWidth="2" />
          <polygon points="32,12 42,18 42,30 32,36 22,30 22,18" fill="#ff2a3d" stroke="#ffffff" strokeWidth="1.5" />
          <polygon points="21,31 31,37 31,49 21,55 11,49 11,37" fill="#7c3aed" stroke="#ffffff" strokeWidth="1.2" />
          <polygon points="43,31 53,37 53,49 43,55 33,49 33,37" fill="#eab308" stroke="#ffffff" strokeWidth="1.2" />
        </svg>
      );

    // 60. PENALTY STRIKER
    case 'penalty-striker':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#07110b" stroke="#22c55e" strokeWidth="2" />
          <path d="M12 44 V18 H52 V44" stroke="#f8fafc" strokeWidth="3" strokeLinejoin="round" />
          <line x1="22" y1="18" x2="22" y2="44" stroke="#ffffff" strokeOpacity="0.2" />
          <line x1="32" y1="18" x2="32" y2="44" stroke="#ffffff" strokeOpacity="0.2" />
          <line x1="42" y1="18" x2="42" y2="44" stroke="#ffffff" strokeOpacity="0.2" />
          <circle cx="40" cy="28" r="8" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
          <polygon points="40,24 43.5,26.8 42.2,31 37.8,31 36.5,26.8" fill="#111827" />
          <path d="M18 48 Q28 38 35 32" stroke="#ff2a3d" strokeWidth="2.5" strokeDasharray="3 3" />
        </svg>
      );

    // 61. MINI GOLF
    case 'mini-golf':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#06120c" stroke="#10b981" strokeWidth="2" />
          <path d="M14 50 C14 38 48 40 48 24" stroke="#10b981" strokeWidth="12" strokeLinecap="round" strokeOpacity="0.28" />
          <ellipse cx="44" cy="22" rx="6" ry="3.5" fill="#020617" stroke="#34d399" strokeWidth="1.4" />
          <line x1="44" y1="10" x2="44" y2="22" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
          <polygon points="44,10 55,14 44,18" fill="#ff2a3d" />
          <path d="M22 44 Q32 34 40 25" stroke="#ffffff" strokeWidth="1.8" strokeDasharray="2.5 3" strokeOpacity="0.7" />
          <circle cx="20" cy="46" r="5" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.2" />
        </svg>
      );

    // 62. BASKETBALL HOOPS
    case 'basketball-hoops':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#140905" stroke="#f97316" strokeWidth="2" />
          <rect x="14" y="10" width="36" height="16" rx="3" fill="#ffffff" fillOpacity="0.08" stroke="#e2e8f0" strokeWidth="1.6" />
          <rect x="25" y="15" width="14" height="8" rx="1" stroke="#ff2a3d" strokeWidth="1.4" />
          <line x1="22" y1="26" x2="42" y2="26" stroke="#ff2a3d" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 26 L27 38 M32 26 L32 38 M40 26 L37 38 M26 32 L38 32" stroke="#e2e8f0" strokeWidth="1.2" strokeOpacity="0.7" />
          <circle cx="32" cy="46" r="8.5" fill="#f97316" stroke="#7c2d12" strokeWidth="1.4" />
          <path d="M24 46 H40 M32 37.5 V54.5" stroke="#431407" strokeWidth="1.2" />
        </svg>
      );

    // 63. NEON DRIFT RACER
    case 'neon-drift':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#07070f" stroke="#ff2a3d" strokeWidth="2" />
          <line x1="20" y1="10" x2="12" y2="54" stroke="#334155" strokeWidth="2" />
          <line x1="44" y1="10" x2="52" y2="54" stroke="#334155" strokeWidth="2" />
          <line x1="32" y1="12" x2="32" y2="22" stroke="#facc15" strokeWidth="2" strokeLinecap="round" />
          <line x1="32" y1="28" x2="32" y2="36" stroke="#facc15" strokeWidth="2" strokeLinecap="round" />
          {/* Sleek Neon Racer */}
          <rect x="24" y="28" width="16" height="24" rx="5" fill="#ff2a3d" stroke="#fda4af" strokeWidth="1.4" />
          <rect x="27" y="34" width="10" height="7" rx="2" fill="#0f172a" />
          <circle cx="27" cy="30" r="1.5" fill="#fef08a" />
          <circle cx="37" cy="30" r="1.5" fill="#fef08a" />
          <line x1="26" y1="53" x2="26" y2="58" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="38" y1="53" x2="38" y2="58" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    // 64. WATER SORT
    case 'water-sort':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#070b14" stroke="#06b6d4" strokeWidth="2" />
          {/* Vial 1 */}
          <rect x="13" y="16" width="11" height="34" rx="5.5" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.6" />
          <rect x="14.5" y="38" width="8" height="10" rx="3.5" fill="#ff2a3d" />
          <rect x="14.5" y="28" width="8" height="9" rx="1" fill="#22d3ee" />
          {/* Vial 2 (Lifted) */}
          <rect x="26.5" y="11" width="11" height="34" rx="5.5" fill="#0f172a" stroke="#ff2a3d" strokeWidth="1.8" />
          <rect x="28" y="33" width="8" height="10" rx="3.5" fill="#10b981" />
          <rect x="28" y="23" width="8" height="9" rx="1" fill="#fbbf24" />
          {/* Vial 3 */}
          <rect x="40" y="16" width="11" height="34" rx="5.5" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.6" />
          <rect x="41.5" y="38" width="8" height="10" rx="3.5" fill="#a855f7" />
        </svg>
      );

    // 65. MAHJONG SOLITAIRE
    case 'mahjong-solitaire':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0b0812" stroke="#eab308" strokeWidth="2" />
          {/* Back stacked tile */}
          <rect x="24" y="16" width="24" height="32" rx="5" fill="#1e1b2e" stroke="#64748b" strokeWidth="1.5" />
          {/* Front elevated tile */}
          <rect x="16" y="14" width="26" height="34" rx="5" fill="#16121f" stroke="#facc15" strokeWidth="1.8" />
          <path d="M29 21 C33 26 33 33 29 38 C25 33 25 26 29 21 Z" fill="#ff2a3d" />
          <path d="M29 38 C23 36 21 31 23 27 C26 28 28 32 29 38 Z" fill="#f43f5e" opacity="0.7" />
          <path d="M29 38 C35 36 37 31 35 27 C32 28 30 32 29 38 Z" fill="#f43f5e" opacity="0.7" />
          <circle cx="29" cy="41.5" r="1.6" fill="#facc15" />
        </svg>
      );

    // 66. HIGH-CARD WAR
    case 'card-war':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#120709" stroke="#ff2a3d" strokeWidth="2" />
          {/* Left Card */}
          <g transform="rotate(-12 24 34)">
            <rect x="11" y="16" width="20" height="30" rx="3.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="15" y="27" fill="#0f172a" fontSize="9" fontWeight="900">K</text>
            <text x="17" y="40" fill="#0f172a" fontSize="12" fontWeight="bold">♠</text>
          </g>
          {/* Right Card */}
          <g transform="rotate(12 40 34)">
            <rect x="33" y="16" width="20" height="30" rx="3.5" fill="#ffffff" stroke="#ff2a3d" strokeWidth="1.5" />
            <text x="37" y="27" fill="#dc2626" fontSize="9" fontWeight="900">A</text>
            <text x="39" y="40" fill="#dc2626" fontSize="12" fontWeight="bold">♥</text>
          </g>
          {/* Clash Crossed Blades Badge */}
          <circle cx="32" cy="46" r="7.5" fill="#ff2a3d" stroke="#ffffff" strokeWidth="1.4" />
          <path d="M28.5 42.5 L35.5 49.5 M35.5 42.5 L28.5 49.5" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    // 67. BOWLING PRO
    case 'bowling-pro':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#130a08" stroke="#ff2a3d" strokeWidth="2" />
          {/* 3 Pins */}
          <ellipse cx="26" cy="24" rx="4.5" ry="10" fill="#f8fafc" />
          <rect x="22" y="19" width="8" height="2.2" fill="#ff2a3d" />
          <ellipse cx="38" cy="24" rx="4.5" ry="10" fill="#f8fafc" />
          <rect x="34" y="19" width="8" height="2.2" fill="#ff2a3d" />
          <ellipse cx="32" cy="28" rx="5" ry="11" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.8" />
          <rect x="27.5" y="22" width="9" height="2.4" fill="#ff2a3d" />
          {/* Glossy Crimson Ball */}
          <circle cx="38" cy="43" r="11" fill="#e11d48" stroke="#fda4af" strokeWidth="1.4" />
          <circle cx="35" cy="40" r="1.5" fill="#18050a" />
          <circle cx="40" cy="40" r="1.5" fill="#18050a" />
          <circle cx="37.5" cy="44.5" r="1.7" fill="#18050a" />
        </svg>
      );

    // 68. SKY STRIKER
    case 'sky-striker':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#060a14" stroke="#38bdf8" strokeWidth="2" />
          {/* Twin Plasma Bolts */}
          <rect x="23" y="11" width="3" height="10" rx="1.5" fill="#38bdf8" />
          <rect x="38" y="11" width="3" height="10" rx="1.5" fill="#38bdf8" />
          {/* Delta Fighter Jet */}
          <polygon points="32,16 50,44 38,46 32,40 26,46 14,44" fill="#f8fafc" stroke="#ff2a3d" strokeWidth="1.5" strokeLinejoin="round" />
          <ellipse cx="32" cy="31" rx="3.5" ry="6.5" fill="#0ea5e9" />
          <ellipse cx="27" cy="49" rx="2.2" ry="4.5" fill="#ff2a3d" />
          <ellipse cx="37" cy="49" rx="2.2" ry="4.5" fill="#ff2a3d" />
        </svg>
      );

    // 69. KNIFE HIT
    case 'knife-hit':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#120c07" stroke="#f59e0b" strokeWidth="2" />
          {/* Target Wheel */}
          <circle cx="32" cy="24" r="14" fill="#181522" stroke="#f59e0b" strokeWidth="2.5" />
          <circle cx="32" cy="24" r="5" fill="#ff2a3d" />
          {/* Embedded Side Dagger */}
          <rect x="46" y="22.5" width="9" height="3" rx="1" fill="#e2e8f0" />
          {/* Ready Bottom Dagger */}
          <polygon points="32,37 35.5,47 28.5,47" fill="#ffffff" />
          <rect x="27" y="47" width="10" height="2.6" fill="#ff2a3d" />
          <rect x="30" y="49.5" width="4" height="7" rx="1.5" fill="#64748b" />
        </svg>
      );

    // 70. PIPE CONNECT
    case 'pipe-connect':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#061018" stroke="#22d3ee" strokeWidth="2" />
          <path d="M12 20 H32 V44 H52" stroke="#0891b2" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 20 H32 V44 H52" stroke="#67e8f9" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="14" cy="20" r="6" fill="#22d3ee" stroke="#ffffff" strokeWidth="1.5" />
          <circle cx="50" cy="44" r="6" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
        </svg>
      );

    // 71. DARTS 301
    case 'darts-301':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#07120c" stroke="#10b981" strokeWidth="2" />
          <circle cx="32" cy="32" r="20" fill="#11131a" stroke="#e2e8f0" strokeWidth="1.6" />
          <circle cx="32" cy="32" r="15" stroke="#10b981" strokeWidth="3.5" strokeDasharray="6 6" />
          <circle cx="32" cy="32" r="9.5" stroke="#ff2a3d" strokeWidth="2.5" strokeDasharray="4 4" />
          <circle cx="32" cy="32" r="4.5" fill="#ff2a3d" />
          {/* Embedded Dart */}
          <line x1="32" y1="32" x2="49" y2="15" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="52,12 45,14 50,19" fill="#facc15" />
        </svg>
      );

    // 72. BACCARAT ROYALE
    case 'baccarat':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#11080c" stroke="#eab308" strokeWidth="2" />
          <g transform="rotate(-10 24 32)">
            <rect x="12" y="14" width="20" height="30" rx="3.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
            <text x="16" y="27" fill="#0f172a" fontSize="11" fontWeight="900">9</text>
            <text x="17" y="40" fill="#0f172a" fontSize="11" fontWeight="bold">♣</text>
          </g>
          <g transform="rotate(10 40 32)">
            <rect x="30" y="16" width="20" height="30" rx="3.5" fill="#ffffff" stroke="#facc15" strokeWidth="1.6" />
            <text x="34" y="29" fill="#dc2626" fontSize="11" fontWeight="900">8</text>
            <text x="35" y="42" fill="#dc2626" fontSize="11" fontWeight="bold">♦</text>
          </g>
          <circle cx="46" cy="48" r="7.5" fill="#eab308" stroke="#fef08a" strokeWidth="1.4" />
          <text x="46" y="51" fill="#09090b" fontSize="7.5" fontWeight="900" textAnchor="middle">9</text>
        </svg>
      );

    default:
      return (
        <div className={`rounded-2xl bg-slate-900 border border-slate-700/60 flex items-center justify-center text-3xl shadow-lg ${className}`}>
          {fallback}
        </div>
      );
  }
};
