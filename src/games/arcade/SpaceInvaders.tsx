import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { Play } from 'lucide-react';

interface Invader {
  x: number;
  y: number;
  row: number;
  col: number;
  type: number; // 0: 30pts, 1: 20pts, 2: 10pts
  alive: boolean;
}

interface Bullet {
  x: number;
  y: number;
  vy: number;
  isAlien: boolean;
}

interface Bunker {
  x: number;
  y: number;
  hp: number; // 0..4
}

export const SpaceInvaders: React.FC<GameProps> = ({ onGameOver, onScoreUpdate, onTurnChange }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const [gameState, setGameState] = useState<'ready' | 'playing' | 'gameOver' | 'won'>('ready');

  const stateRef = useRef({
    playerX: 240,
    playerW: 36,
    playerH: 18,
    invaders: [] as Invader[],
    bullets: [] as Bullet[],
    bunkers: [] as Bunker[],
    invaderDir: 1,
    invaderSpeed: 1.2,
    ufo: null as { x: number; y: number; vx: number; points: number } | null,
    score: 0,
    lives: 3,
    wave: 1,
    gameState: 'ready' as 'ready' | 'playing' | 'gameOver' | 'won',
    leftPressed: false,
    rightPressed: false,
    canShoot: true,
  });

  const initWave = useCallback((w: number) => {
    const invaders: Invader[] = [];
    const rows = 4;
    const cols = 8;
    const startX = 40;
    const startY = 50;
    const spacingX = 48;
    const spacingY = 32;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        invaders.push({
          x: startX + c * spacingX,
          y: startY + r * spacingY,
          row: r,
          col: c,
          type: r === 0 ? 0 : r <= 2 ? 1 : 2,
          alive: true,
        });
      }
    }

    // 3 Bunkers
    const bunkers: Bunker[] = [
      { x: 90, y: 390, hp: 4 },
      { x: 230, y: 390, hp: 4 },
      { x: 370, y: 390, hp: 4 },
    ];

    stateRef.current.invaders = invaders;
    stateRef.current.bullets = [];
    stateRef.current.bunkers = bunkers;
    stateRef.current.invaderDir = 1;
    stateRef.current.invaderSpeed = 1.0 + (w - 1) * 0.3;
    stateRef.current.ufo = null;
    stateRef.current.playerX = 240;
  }, []);

  const startGame = () => {
    sounds.playScore();
    stateRef.current.score = 0;
    stateRef.current.lives = 3;
    stateRef.current.wave = 1;
    stateRef.current.gameState = 'playing';
    setScore(0);
    setLives(3);
    setWave(1);
    setGameState('playing');
    initWave(1);
    onTurnChange?.('Defend Earth!');
  };

  const shootPlayerLaser = useCallback(() => {
    if (stateRef.current.gameState !== 'playing') return;
    const s = stateRef.current;
    if (!s.canShoot) return;

    // Limit active player bullets
    const playerBullets = s.bullets.filter(b => !b.isAlien);
    if (playerBullets.length >= 2) return;

    sounds.playArcadeBlip(true);
    s.bullets.push({
      x: s.playerX + s.playerW / 2,
      y: 440,
      vy: -7,
      isAlien: false,
    });

    s.canShoot = false;
    setTimeout(() => {
      stateRef.current.canShoot = true;
    }, 280);
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        stateRef.current.leftPressed = true;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        stateRef.current.rightPressed = true;
      }
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        shootPlayerLaser();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        stateRef.current.leftPressed = false;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        stateRef.current.rightPressed = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [shootPlayerLaser]);

  // Main Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();
    let alienBombTimer = 0;
    let ufoSpawnTimer = 0;

    const gameLoop = (now: number) => {
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;
      const scale = dt * 60;
      const s = stateRef.current;

      if (s.gameState === 'playing') {
        // Move player (dt-normalized)
        if (s.leftPressed) s.playerX = Math.max(10, s.playerX - 5 * scale);
        if (s.rightPressed) s.playerX = Math.min(canvas.width - s.playerW - 10, s.playerX + 5 * scale);

        // Move bullets
        let waveReset = false;
        for (let i = s.bullets.length - 1; i >= 0; i--) {
          const b = s.bullets[i];
          if (!b) continue;
          b.y += b.vy * scale;

          // Out of canvas
          if (b.y < 0 || b.y > canvas.height) {
            s.bullets.splice(i, 1);
            continue;
          }

          // Bullet vs Bunkers
          let hitBunker = false;
          for (const bunker of s.bunkers) {
            if (bunker.hp > 0 && b.x >= bunker.x && b.x <= bunker.x + 40 && b.y >= bunker.y && b.y <= bunker.y + 24) {
              bunker.hp--;
              sounds.playPaddleBounce();
              s.bullets.splice(i, 1);
              hitBunker = true;
              break;
            }
          }
          if (hitBunker) continue;

          // Player bullet vs Invaders
          if (!b.isAlien) {
            let hitAlien = false;
            for (const inv of s.invaders) {
              if (inv.alive && b.x >= inv.x && b.x <= inv.x + 32 && b.y >= inv.y && b.y <= inv.y + 24) {
                inv.alive = false;
                s.bullets.splice(i, 1);
                hitAlien = true;

                const pts = inv.type === 0 ? 30 : inv.type === 1 ? 20 : 10;
                s.score += pts;
                setScore(s.score);
                onScoreUpdate?.(s.score);
                sounds.playBrickBreak();

                const aliveCount = s.invaders.filter(inv => inv.alive).length;
                s.invaderSpeed = 1.0 + (32 - aliveCount) * 0.12 + (s.wave - 1) * 0.3;

                if (aliveCount === 0) {
                  sounds.playVictory();
                  s.wave++;
                  setWave(s.wave);
                  initWave(s.wave);
                  waveReset = true;
                }
                break;
              }
            }
            if (waveReset) break;
            if (hitAlien) continue;

            // Player bullet vs UFO
            if (s.ufo && b.x >= s.ufo.x && b.x <= s.ufo.x + 44 && b.y >= s.ufo.y && b.y <= s.ufo.y + 20) {
              sounds.playTileMerge();
              s.score += s.ufo.points;
              setScore(s.score);
              onScoreUpdate?.(s.score);
              s.ufo = null;
              s.bullets.splice(i, 1);
              continue;
            }
          } else {
            // Alien bomb vs Player
            if (b.x >= s.playerX && b.x <= s.playerX + s.playerW && b.y >= 440 && b.y <= 460) {
              sounds.playExplosion();
              s.bullets.splice(i, 1);
              s.lives--;
              setLives(s.lives);

              if (s.lives <= 0) {
                s.gameState = 'gameOver';
                setGameState('gameOver');
                sounds.playDefeat();
                onGameOver({ score: s.score });
                break;
              } else {
                s.playerX = 240;
              }
              continue;
            }
          }
        }

        // Move Invaders (dt-normalized)
        let hitWall = false;
        const aliveInvaders = s.invaders.filter(inv => inv.alive);
        for (const inv of aliveInvaders) {
          inv.x += s.invaderDir * s.invaderSpeed * scale;
          if (inv.x + 32 >= canvas.width - 10 || inv.x <= 10) {
            hitWall = true;
          }
          if (inv.y + 24 >= 420) {
            s.gameState = 'gameOver';
            setGameState('gameOver');
            sounds.playDefeat();
            onGameOver({ score: s.score });
            break;
          }
        }

        if (hitWall) {
          s.invaderDir *= -1;
          for (const inv of s.invaders) {
            inv.y += 14;
          }
        }

        // Alien bombs dropping (dt-normalized)
        alienBombTimer += scale;
        if (alienBombTimer > Math.max(35, 80 - s.wave * 8)) {
          alienBombTimer = 0;
          if (aliveInvaders.length > 0) {
            const shooter = aliveInvaders[Math.floor(Math.random() * aliveInvaders.length)];
            s.bullets.push({
              x: shooter.x + 16,
              y: shooter.y + 24,
              vy: 3.5 + s.wave * 0.4,
              isAlien: true,
            });
          }
        }

        // Random UFO spawn (dt-normalized)
        ufoSpawnTimer += scale;
        if (!s.ufo && ufoSpawnTimer > 600) {
          ufoSpawnTimer = 0;
          s.ufo = {
            x: 0,
            y: 20,
            vx: 2.2,
            points: [100, 150, 200, 300][Math.floor(Math.random() * 4)],
          };
        }

        if (s.ufo) {
          s.ufo.x += s.ufo.vx * scale;
          if (s.ufo.x > canvas.width) {
            s.ufo = null;
          }
        }
      }

      // --- RENDERING ---
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Starfield background
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 40; i++) {
        const sx = ((i * 37) % canvas.width);
        const sy = ((i * 47) % canvas.height);
        ctx.fillRect(sx, sy, 1.2, 1.2);
      }

      // Draw Bunkers
      for (const bunker of s.bunkers) {
        if (bunker.hp > 0) {
          const alpha = bunker.hp / 4;
          ctx.fillStyle = `rgba(16, 185, 129, ${alpha})`;
          ctx.beginPath();
          ctx.roundRect(bunker.x, bunker.y, 40, 24, 6);
          ctx.fill();
          // Inner core
          ctx.fillStyle = '#050505';
          ctx.beginPath();
          ctx.roundRect(bunker.x + 12, bunker.y + 12, 16, 12, 3);
          ctx.fill();
        }
      }

      // Draw Invaders
      for (const inv of s.invaders) {
        if (!inv.alive) continue;

        ctx.fillStyle = inv.type === 0 ? '#ff2a3d' : inv.type === 1 ? '#38bdf8' : '#facc15';

        // Pixel alien drawing
        const x = inv.x;
        const y = inv.y;
        if (inv.type === 0) {
          // Top Squid
          ctx.fillRect(x + 8, y + 2, 16, 6);
          ctx.fillRect(x + 4, y + 8, 24, 8);
          ctx.fillRect(x + 6, y + 16, 4, 6);
          ctx.fillRect(x + 22, y + 16, 4, 6);
        } else if (inv.type === 1) {
          // Crab
          ctx.fillRect(x + 4, y + 4, 24, 10);
          ctx.fillRect(x + 8, y + 2, 16, 4);
          ctx.fillRect(x + 2, y + 14, 6, 8);
          ctx.fillRect(x + 24, y + 14, 6, 8);
          ctx.fillRect(x + 12, y + 14, 8, 6);
        } else {
          // Octopus
          ctx.fillRect(x + 6, y + 2, 20, 12);
          ctx.fillRect(x + 2, y + 10, 28, 6);
          ctx.fillRect(x + 4, y + 16, 6, 6);
          ctx.fillRect(x + 14, y + 16, 4, 6);
          ctx.fillRect(x + 22, y + 16, 6, 6);
        }
      }

      // Draw UFO (Saucer)
      if (s.ufo) {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.ellipse(s.ufo.x + 22, s.ufo.y + 10, 20, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.ellipse(s.ufo.x + 22, s.ufo.y + 6, 10, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Bullets
      for (const b of s.bullets) {
        ctx.fillStyle = b.isAlien ? '#facc15' : '#ff2a3d';
        ctx.shadowColor = b.isAlien ? '#facc15' : '#ff2a3d';
        ctx.shadowBlur = 6;
        ctx.fillRect(b.x - 2, b.y - 4, 4, 10);
        ctx.shadowBlur = 0;
      }

      // Draw Player Cannon
      ctx.fillStyle = '#22c55e';
      ctx.shadowColor = '#22c55e';
      ctx.shadowBlur = 8;
      // Cannon Base
      ctx.beginPath();
      ctx.roundRect(s.playerX, 444, s.playerW, 14, 4);
      ctx.fill();
      // Cannon Nozzle
      ctx.fillRect(s.playerX + s.playerW / 2 - 3, 436, 6, 10);
      ctx.shadowBlur = 0;

      // Ground defense line
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 464);
      ctx.lineTo(canvas.width, 464);
      ctx.stroke();

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [initWave, onGameOver, onScoreUpdate]);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-[min(96vw,500px)] mx-auto select-none">
      {/* Top HUD */}
      <div className="w-full flex items-center justify-between px-3 py-2 rounded-2xl bg-[#0e0e13] border border-white/10 shadow-lg text-xs font-mono font-bold">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">SCORE:</span>
          <span className="text-amber-400 text-sm font-black">{score}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-400">WAVE:</span>
          <span className="text-cyan-400 font-bold">{wave}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-slate-400">SHIPS:</span>
          <span className="text-emerald-400 font-mono tracking-widest">{'● '.repeat(Math.max(0, lives)).trim()}</span>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-red-950/60 shadow-2xl bg-black w-full aspect-[480/480]">
        <canvas
          ref={canvasRef}
          width={480}
          height={480}
          className="w-full h-full block"
        />

        {/* Start / Game Over Overlay */}
        {gameState !== 'playing' && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center gap-4">
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#ff2a3d]">Defense Ready</span>
            <h3 className="text-2xl font-black text-white uppercase tracking-wider font-sans">
              {gameState === 'ready' ? 'Space Invaders' : 'Earth Defense Failed'}
            </h3>
            <p className="text-xs text-slate-400 max-w-xs">
              {gameState === 'ready'
                ? 'Destroy marching alien fleets and mystery UFOs before they breach our defense perimeter!'
                : `Final Score: ${score} points on Wave ${wave}`}
            </p>

            <button
              onClick={startGame}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#ff2a3d] to-[#dc2626] hover:from-[#e11d48] hover:to-[#b91c1c] text-white font-black text-sm uppercase tracking-wider shadow-xl shadow-red-600/30 active:scale-95 transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{gameState === 'ready' ? 'Engage Fleet' : 'Play Again'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Mobile Touch Action Controls */}
      <div className="w-full flex items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2 flex-1">
          <button
            onPointerDown={() => { stateRef.current.leftPressed = true; }}
            onPointerUp={() => { stateRef.current.leftPressed = false; }}
            onPointerLeave={() => { stateRef.current.leftPressed = false; }}
            onPointerCancel={() => { stateRef.current.leftPressed = false; }}
            className="flex-1 py-3.5 rounded-xl glass-btn active:bg-red-950 text-white font-bold text-lg touch-none"
          >
            ◀
          </button>
          <button
            onPointerDown={() => { stateRef.current.rightPressed = true; }}
            onPointerUp={() => { stateRef.current.rightPressed = false; }}
            onPointerLeave={() => { stateRef.current.rightPressed = false; }}
            onPointerCancel={() => { stateRef.current.rightPressed = false; }}
            className="flex-1 py-3.5 rounded-xl glass-btn active:bg-red-950 text-white font-bold text-lg touch-none"
          >
            ▶
          </button>
        </div>

        <button
          onPointerDown={shootPlayerLaser}
          className="flex-1 py-3.5 rounded-xl glass-btn-crimson text-white font-black text-sm uppercase tracking-wider touch-none"
        >
          FIRE
        </button>
      </div>
    </div>
  );
};
