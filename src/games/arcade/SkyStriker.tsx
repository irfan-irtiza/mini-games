import React, { useEffect, useRef, useState } from 'react';
import { GameProps } from '../types';
import { sounds } from '../../utils/audio';
import { setupHiDPICanvas, drawStudioBackdrop, drawGlossyOrb, StudioFX } from '../../utils/graphics';
import { Shield, Zap } from 'lucide-react';

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromEnemy?: boolean;
}

interface Enemy {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  r: number;
  kind: 'scout' | 'ace' | 'boss';
  fireCd: number;
}

interface Powerup {
  x: number;
  y: number;
  kind: 'spread' | 'shield';
}

const W = 360;
const H = 480;

export const SkyStriker: React.FC<GameProps> = ({ onGameOver, onScoreUpdate }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [hp, setHp] = useState(3);
  const [hasSpread, setHasSpread] = useState(false);

  const simRef = useRef({
    px: W / 2,
    py: H - 68,
    targetX: W / 2,
    targetY: H - 68,
    hp: 3,
    invuln: 0,
    spreadTimer: 0,
    fireCd: 0,
    spawnCd: 0.7,
    score: 0,
    wave: 1,
    kills: 0,
    bullets: [] as Bullet[],
    enemies: [] as Enemy[],
    powerups: [] as Powerup[],
    stars: Array.from({ length: 42 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: 0.8 + Math.random() * 1.8,
      v: 40 + Math.random() * 110,
    })),
    fx: new StudioFX(),
    over: false,
    keys: { left: false, right: false, up: false, down: false },
    startTime: Date.now(),
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent, down: boolean) => {
      const k = simRef.current.keys;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') k.left = down;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') k.right = down;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') k.up = down;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') k.down = down;
    };
    const kd = (e: KeyboardEvent) => onKey(e, true);
    const ku = (e: KeyboardEvent) => onKey(e, false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let rafId = 0;
    let lastT = performance.now();

    const triggerGameOver = () => {
      const s = simRef.current;
      if (s.over) return;
      s.over = true;
      sounds.playDefeat();
      const elapsed = Math.max(1, Math.round((Date.now() - s.startTime) / 1000));
      window.setTimeout(() => {
        onGameOver({
          winnerName: s.score >= 1200 ? 'Ace Pilot' : undefined,
          score: s.score,
          timeSeconds: elapsed,
          reason: `Cleared ${s.kills} hostile fighters across Wave ${s.wave}!`,
          stats: [
            { label: 'Final Score', value: s.score },
            { label: 'Wave Reached', value: s.wave },
            { label: 'Fighters Downed', value: s.kills },
          ],
        });
      }, 550);
    };

    const step = (now: number) => {
      const dt = Math.min(0.033, (now - lastT) / 1000);
      lastT = now;
      const s = simRef.current;
      s.fx.update(dt);

      if (!s.over) {
        // Keyboard steering
        const moveSpd = 285 * dt;
        if (s.keys.left) s.targetX -= moveSpd;
        if (s.keys.right) s.targetX += moveSpd;
        if (s.keys.up) s.targetY -= moveSpd;
        if (s.keys.down) s.targetY += moveSpd;
        s.targetX = Math.max(24, Math.min(W - 24, s.targetX));
        s.targetY = Math.max(140, Math.min(H - 34, s.targetY));

        s.px += (s.targetX - s.px) * Math.min(1, dt * 16);
        s.py += (s.targetY - s.py) * Math.min(1, dt * 16);

        if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
        if (s.spreadTimer > 0) {
          s.spreadTimer = Math.max(0, s.spreadTimer - dt);
          if (s.spreadTimer === 0) setHasSpread(false);
        }

        // Auto-cannons
        s.fireCd -= dt;
        if (s.fireCd <= 0) {
          s.fireCd = s.spreadTimer > 0 ? 0.14 : 0.18;
          if (s.spreadTimer > 0) {
            s.bullets.push(
              { x: s.px, y: s.py - 18, vx: 0, vy: -520 },
              { x: s.px - 10, y: s.py - 12, vx: -95, vy: -500 },
              { x: s.px + 10, y: s.py - 12, vx: 95, vy: -500 }
            );
          } else {
            s.bullets.push(
              { x: s.px - 8, y: s.py - 14, vx: 0, vy: -520 },
              { x: s.px + 8, y: s.py - 14, vx: 0, vy: -520 }
            );
          }
        }

        // Wave progression & enemy spawning
        const nextWave = 1 + Math.floor(s.kills / 12);
        if (nextWave !== s.wave) {
          s.wave = nextWave;
          setWave(nextWave);
          sounds.playScore();
          // Spawn Boss every 2nd wave
          if (nextWave % 2 === 0 && !s.enemies.some(e => e.kind === 'boss')) {
            s.enemies.push({
              x: W / 2,
              y: -36,
              vx: 78,
              vy: 42,
              hp: 16 + nextWave * 4,
              maxHp: 16 + nextWave * 4,
              r: 26,
              kind: 'boss',
              fireCd: 1.0,
            });
          }
        }

        s.spawnCd -= dt;
        if (s.spawnCd <= 0) {
          s.spawnCd = Math.max(0.38, 1.08 - s.wave * 0.08);
          const isAce = Math.random() < Math.min(0.45, 0.16 + s.wave * 0.05);
          s.enemies.push({
            x: 34 + Math.random() * (W - 68),
            y: -22,
            vx: isAce ? (Math.random() - 0.5) * 110 : 0,
            vy: (isAce ? 125 : 105) + s.wave * 12,
            hp: isAce ? 3 : 1,
            maxHp: isAce ? 3 : 1,
            r: isAce ? 16 : 13,
            kind: isAce ? 'ace' : 'scout',
            fireCd: 0.9 + Math.random() * 1.1,
          });
        }

        // Update bullets
        for (let i = s.bullets.length - 1; i >= 0; i--) {
          const b = s.bullets[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.y < -20 || b.y > H + 20 || b.x < -20 || b.x > W + 20) {
            s.bullets.splice(i, 1);
            continue;
          }

          if (b.fromEnemy) {
            if (s.invuln <= 0 && Math.hypot(b.x - s.px, b.y - s.py) < 15) {
              s.bullets.splice(i, 1);
              s.hp--;
              setHp(s.hp);
              s.invuln = 1.4;
              s.fx.burst(s.px, s.py, '#ff2a3d', 20, 220, 'spark');
              s.fx.shake(7, 0.22);
              sounds.playExplosion();
              if (s.hp <= 0) triggerGameOver();
            }
          } else {
            for (let j = s.enemies.length - 1; j >= 0; j--) {
              const e = s.enemies[j];
              if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + 5) {
                s.bullets.splice(i, 1);
                e.hp--;
                s.fx.burst(b.x, b.y, '#38bdf8', 5, 110, 'spark');
                if (e.hp <= 0) {
                  const pts = e.kind === 'boss' ? 300 : e.kind === 'ace' ? 75 : 30;
                  s.score += pts;
                  s.kills++;
                  setScore(s.score);
                  onScoreUpdate?.(s.score);
                  s.fx.burst(e.x, e.y, e.kind === 'boss' ? '#facc15' : '#ff2a3d', e.kind === 'boss' ? 30 : 14, 210, 'spark');
                  s.fx.shockwave(e.x, e.y, e.kind === 'boss' ? '#facc15' : '#ff2a3d', 8);
                  s.fx.shake(e.kind === 'boss' ? 8 : 3, 0.14);
                  sounds.playBrickBreak();

                  if (e.kind === 'boss' || Math.random() < 0.16) {
                    s.powerups.push({
                      x: e.x,
                      y: e.y,
                      kind: Math.random() < 0.65 ? 'spread' : 'shield',
                    });
                  }
                  s.enemies.splice(j, 1);
                }
                break;
              }
            }
          }
        }

        // Update enemies
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const e = s.enemies[i];
          if (e.kind === 'boss') {
            if (e.y < 86) e.y += e.vy * dt;
            else {
              e.x += e.vx * dt;
              if (e.x < 44 || e.x > W - 44) e.vx *= -1;
            }
            e.fireCd -= dt;
            if (e.fireCd <= 0) {
              e.fireCd = 0.85;
              s.bullets.push(
                { x: e.x - 12, y: e.y + 18, vx: -55, vy: 220, fromEnemy: true },
                { x: e.x, y: e.y + 20, vx: 0, vy: 245, fromEnemy: true },
                { x: e.x + 12, y: e.y + 18, vx: 55, vy: 220, fromEnemy: true }
              );
            }
          } else {
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            if (e.x < 22 || e.x > W - 22) e.vx *= -1;
            if (e.kind === 'ace') {
              e.fireCd -= dt;
              if (e.fireCd <= 0 && e.y > 40 && e.y < H - 140) {
                e.fireCd = 1.65;
                s.bullets.push({ x: e.x, y: e.y + 12, vx: 0, vy: 245, fromEnemy: true });
              }
            }
          }

          if (e.y > H + 30) {
            s.enemies.splice(i, 1);
            continue;
          }

          if (s.invuln <= 0 && Math.hypot(e.x - s.px, e.y - s.py) < e.r + 13) {
            if (e.kind !== 'boss') s.enemies.splice(i, 1);
            s.hp--;
            setHp(s.hp);
            s.invuln = 1.4;
            s.fx.burst(s.px, s.py, '#ff2a3d', 22, 240, 'spark');
            s.fx.shake(8, 0.25);
            sounds.playExplosion();
            if (s.hp <= 0) triggerGameOver();
          }
        }

        // Update powerups
        for (let i = s.powerups.length - 1; i >= 0; i--) {
          const p = s.powerups[i];
          p.y += 110 * dt;
          if (p.y > H + 20) {
            s.powerups.splice(i, 1);
            continue;
          }
          if (Math.hypot(p.x - s.px, p.y - s.py) < 24) {
            if (p.kind === 'spread') {
              s.spreadTimer = 9;
              setHasSpread(true);
            } else {
              s.hp = Math.min(4, s.hp + 1);
              setHp(s.hp);
            }
            s.score += 50;
            setScore(s.score);
            onScoreUpdate?.(s.score);
            s.fx.shockwave(p.x, p.y, p.kind === 'spread' ? '#facc15' : '#38bdf8', 10);
            sounds.playScore();
            s.powerups.splice(i, 1);
          }
        }
      }

      // Starfield scroll
      for (const st of s.stars) {
        st.y += st.v * dt;
        if (st.y > H) {
          st.y = -4;
          st.x = Math.random() * W;
        }
      }

      // Render HiDPI Scene
      const ctx = setupHiDPICanvas(canvas, W, H);
      if (ctx) {
        ctx.save();
        s.fx.applyShake(ctx);
        drawStudioBackdrop(ctx, W, H, '#38bdf8', 40);

        // Starfield parallax
        for (const st of s.stars) {
          ctx.fillStyle = `rgba(226,232,240,${0.25 + (st.v / 150) * 0.55})`;
          ctx.fillRect(st.x, st.y, st.s, st.s * 2.2);
        }

        // Powerups
        for (const p of s.powerups) {
          drawGlossyOrb(
            ctx,
            p.x,
            p.y,
            10,
            '#ffffff',
            p.kind === 'spread' ? '#facc15' : '#38bdf8',
            p.kind === 'spread' ? '#b45309' : '#0369a1',
            p.kind === 'spread' ? '#facc15' : '#38bdf8'
          );
        }

        // Bullets
        for (const b of s.bullets) {
          ctx.save();
          ctx.shadowColor = b.fromEnemy ? '#ff2a3d' : '#38bdf8';
          ctx.shadowBlur = 10;
          ctx.fillStyle = b.fromEnemy ? '#ff4b5c' : '#7dd3fc';
          ctx.beginPath();
          ctx.roundRect(b.x - 2, b.y - 6, 4, 12, 2);
          ctx.fill();
          ctx.restore();
        }

        // Enemies
        for (const e of s.enemies) {
          ctx.save();
          ctx.translate(e.x, e.y);
          ctx.shadowColor = e.kind === 'boss' ? '#facc15' : '#ff2a3d';
          ctx.shadowBlur = e.kind === 'boss' ? 18 : 10;

          ctx.fillStyle = e.kind === 'boss' ? '#f59e0b' : e.kind === 'ace' ? '#f43f5e' : '#ef4444';
          ctx.beginPath();
          ctx.moveTo(0, e.r);
          ctx.lineTo(e.r * 0.95, -e.r * 0.55);
          ctx.lineTo(0, -e.r * 0.15);
          ctx.lineTo(-e.r * 0.95, -e.r * 0.55);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#090910';
          ctx.beginPath();
          ctx.arc(0, 0, e.r * 0.3, 0, Math.PI * 2);
          ctx.fill();

          if (e.maxHp > 1) {
            const bw = e.r * 2;
            ctx.shadowBlur = 0;
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(-bw / 2, -e.r - 10, bw, 4);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-bw / 2, -e.r - 10, bw * (e.hp / e.maxHp), 4);
          }
          ctx.restore();
        }

        // Player Interceptor
        if (!s.over && (s.invuln <= 0 || Math.floor(s.invuln * 14) % 2 === 0)) {
          ctx.save();
          ctx.translate(s.px, s.py);

          // Twin thruster flames
          ctx.fillStyle = '#38bdf8';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.ellipse(-6, 16, 2.8, 7 + Math.random() * 4, 0, 0, Math.PI * 2);
          ctx.ellipse(6, 16, 2.8, 7 + Math.random() * 4, 0, 0, Math.PI * 2);
          ctx.fill();

          // Sleek Delta Fuselage
          ctx.shadowColor = '#ff2a3d';
          ctx.shadowBlur = 14;
          const hull = ctx.createLinearGradient(0, -20, 0, 16);
          hull.addColorStop(0, '#ffffff');
          hull.addColorStop(0.55, '#cbd5e1');
          hull.addColorStop(1, '#ff2a3d');
          ctx.fillStyle = hull;
          ctx.beginPath();
          ctx.moveTo(0, -20);
          ctx.lineTo(18, 12);
          ctx.lineTo(6, 14);
          ctx.lineTo(0, 8);
          ctx.lineTo(-6, 14);
          ctx.lineTo(-18, 12);
          ctx.closePath();
          ctx.fill();

          // Glowing cockpit canopy
          ctx.fillStyle = '#0ea5e9';
          ctx.beginPath();
          ctx.ellipse(0, -4, 3.5, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        s.fx.draw(ctx);
        ctx.restore();
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [onGameOver, onScoreUpdate]);

  const updatePointerTarget = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    simRef.current.targetX = ((e.clientX - rect.left) / rect.width) * W;
    simRef.current.targetY = ((e.clientY - rect.top) / rect.height) * H - 22;
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-3 select-none">
      {/* HUD */}
      <div className="glass-surface rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Shield
              key={i}
              className={`w-4 h-4 ${i < hp ? 'text-[#ff2a3d] fill-[#ff2a3d]/30' : 'text-zinc-700'}`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          {hasSpread && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[10px]">
              <Zap className="w-3 h-3" /> SPREAD
            </span>
          )}
          <span className="text-zinc-400">Wave <span className="text-white font-mono">{wave}</span></span>
        </div>
        <div className="font-mono font-extrabold text-sm text-[#ff2a3d]">{score}</div>
      </div>

      {/* Arena Canvas */}
      <div className="arena-frame rounded-3xl p-2.5 flex flex-col items-center">
        <canvas
          ref={canvasRef}
          style={{ width: '100%', maxWidth: `${W}px`, aspectRatio: `${W} / ${H}`, touchAction: 'none' }}
          onPointerDown={e => {
            e.currentTarget.setPointerCapture(e.pointerId);
            updatePointerTarget(e);
          }}
          onPointerMove={e => {
            if (e.buttons > 0 || e.pointerType === 'touch') updatePointerTarget(e);
          }}
          className="cursor-crosshair"
        />
      </div>
    </div>
  );
};
