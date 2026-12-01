// GameFlayer Studio 2D Graphics Engine — HiDPI Retina Canvas, Volumetric Shading, Particles & Screen Shake

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  drag: number;
  shape: 'circle' | 'spark' | 'ring';
}

/**
 * Configures a canvas for crisp HiDPI (Retina / OLED) rendering while keeping logical drawing coordinates.
 * DPR is capped at 2 for consistent 60fps performance on mobile GPUs.
 */
export function setupHiDPICanvas(
  canvas: HTMLCanvasElement,
  logicalW: number,
  logicalH: number
): CanvasRenderingContext2D | null {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(logicalW * dpr);
  const targetH = Math.round(logicalH * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return ctx;
}

/**
 * Draws an obsidian studio arena backdrop with subtle volumetric lighting and fine grid lines.
 */
export function drawStudioBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accentHex = '#ff2a3d',
  gridStep = 36
): void {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0a0b12');
  bg.addColorStop(0.55, '#06070c');
  bg.addColorStop(1, '#040407');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle top volumetric spotlight
  const halo = ctx.createRadialGradient(w * 0.5, 0, 10, w * 0.5, h * 0.12, w * 0.85);
  halo.addColorStop(0, hexToRgba(accentHex, 0.18));
  halo.addColorStop(0.55, hexToRgba(accentHex, 0.04));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // Ultra-subtle precision studio grid
  if (gridStep > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.032)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = gridStep; x < w; x += gridStep) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = gridStep; y < h; y += gridStep) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Renders a 3D-shaded glossy orb with dual catchlight specular highlight and ambient rim glow.
 */
export function drawGlossyOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  highlightColor: string,
  baseColor: string,
  shadowColor: string,
  glowColor?: string
): void {
  ctx.save();
  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = r * 1.4;
  }

  const grad = ctx.createRadialGradient(x - r * 0.34, y - r * 0.34, r * 0.08, x, y, r);
  grad.addColorStop(0, highlightColor);
  grad.addColorStop(0.52, baseColor);
  grad.addColorStop(1, shadowColor);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Crisp top-left glass specular highlight
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.32, r * 0.28, r * 0.16, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(ch => ch + ch)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(255,42,61,${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

/**
 * Lightweight 60fps particle & shockwave manager with additive glow rendering.
 */
export class StudioFX {
  public particles: Particle[] = [];
  public shakeTime = 0;
  public shakeMagnitude = 0;

  public burst(
    x: number,
    y: number,
    color: string,
    count = 14,
    speed = 180,
    shape: Particle['shape'] = 'spark'
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = speed * (0.4 + Math.random() * 0.8);
      const maxLife = 0.28 + Math.random() * 0.34;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: maxLife,
        maxLife,
        size: shape === 'ring' ? 6 : 2 + Math.random() * 3,
        color,
        gravity: shape === 'spark' ? 240 : 80,
        drag: 0.94,
        shape,
      });
    }
  }

  public shockwave(x: number, y: number, color: string, size = 10): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.35,
      maxLife: 0.35,
      size,
      color,
      gravity: 0,
      drag: 1,
      shape: 'ring',
    });
  }

  public shake(magnitude = 6, duration = 0.18): void {
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  public update(dt: number): void {
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeMagnitude = 0;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.shape === 'ring') {
        p.size += 165 * dt;
      } else {
        p.vx *= Math.pow(p.drag, dt * 60);
        p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
  }

  public applyShake(ctx: CanvasRenderingContext2D): void {
    if (this.shakeTime > 0 && this.shakeMagnitude > 0) {
      const decay = Math.min(1, this.shakeTime / 0.18);
      const dx = (Math.random() - 0.5) * 2 * this.shakeMagnitude * decay;
      const dy = (Math.random() - 0.5) * 2 * this.shakeMagnitude * decay;
      ctx.translate(dx, dy);
    }
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    if (this.particles.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const t = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = t;
      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5 * t;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.85;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
