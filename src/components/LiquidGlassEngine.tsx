import React, { useEffect } from 'react';

/**
 * Apple iOS 26 / WWDC25 Liquid Glass Real-Time Optical Engine
 * - Mounts an SVG convex-bezel feDisplacementMap filter for genuine curved-edge optical magnification.
 * - Drives live 60fps specular rim rotation (--glass-angle) and light pooling (--glass-sheen-x)
 *   from scroll velocity/position, pointer/touch motion, and mobile gyroscope tilt (DeviceOrientation).
 */
export const LiquidGlassEngine: React.FC = () => {
  useEffect(() => {
    const root = document.documentElement;

    let targetAngle = 215;
    let currentAngle = 215;
    let targetSheenX = 50;
    let currentSheenX = 50;
    let scrollBase = 0;
    let tiltOffset = 0;
    let pointerOffset = 0;
    let scrollBoost = 0;
    let lastScrollY = window.scrollY || 0;
    let rafId = 0;
    let running = false;

    const scheduleFrame = () => {
      if (running) return;
      running = true;
      rafId = requestAnimationFrame(step);
    };

    const step = () => {
      targetAngle = 215 + scrollBase + tiltOffset + pointerOffset;
      const diffA = targetAngle - currentAngle;
      const diffX = targetSheenX - currentSheenX;

      currentAngle += diffA * 0.14;
      currentSheenX += diffX * 0.14;
      scrollBoost *= 0.88;

      root.style.setProperty('--glass-angle', `${currentAngle.toFixed(2)}deg`);
      root.style.setProperty('--glass-sheen-x', `${currentSheenX.toFixed(1)}%`);
      root.style.setProperty('--glass-glint', `${Math.min(1, 0.72 + scrollBoost * 0.28).toFixed(3)}`);

      if (Math.abs(diffA) > 0.08 || Math.abs(diffX) > 0.08 || scrollBoost > 0.01) {
        rafId = requestAnimationFrame(step);
      } else {
        running = false;
      }
    };

    const onScroll = () => {
      const y = window.scrollY || 0;
      const delta = y - lastScrollY;
      lastScrollY = y;

      // Smoothly sweep specular light around the curved glass edges as content scrolls underneath
      scrollBase = ((y * 0.18) % 360);
      targetSheenX = 50 + Math.sin(y * 0.008) * 28;
      scrollBoost = Math.min(1, scrollBoost + Math.min(0.45, Math.abs(delta) * 0.025));
      scheduleFrame();
    };

    const updateElementHighlight = (clientX: number, clientY: number, target: EventTarget | null) => {
      const w = window.innerWidth || 1;
      const nx = clientX / w - 0.5;
      pointerOffset = nx * 42;
      targetSheenX = Math.max(12, Math.min(88, (clientX / w) * 100));
      scheduleFrame();

      if (target instanceof Element) {
        const glassEl = target.closest(
          '.glass-card, .glass-surface, .glass-panel, .glass-pill, .glass-popover, .arena-frame'
        ) as HTMLElement | null;
        if (glassEl) {
          const rect = glassEl.getBoundingClientRect();
          const px = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
          const py = ((clientY - rect.top) / Math.max(1, rect.height)) * 100;
          glassEl.style.setProperty('--gx', `${Math.max(0, Math.min(100, px)).toFixed(1)}%`);
          glassEl.style.setProperty('--gy', `${Math.max(0, Math.min(100, py)).toFixed(1)}%`);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updateElementHighlight(e.clientX, e.clientY, e.target);
    };

    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) updateElementHighlight(t.clientX, t.clientY, e.target);
    };

    const onPointerDown = (e: PointerEvent) => {
      updateElementHighlight(e.clientX, e.clientY, e.target);
      if (!(e.target instanceof Element)) return;

      const interactiveGlass = e.target.closest(
        '.glass-card-hover, .glass-pill, .glass-btn, .glass-btn-crimson, .glass-chip, .glass-chip-active'
      ) as HTMLElement | null;

      if (interactiveGlass) {
        const rect = interactiveGlass.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.className = 'liquid-touch-ripple';
        ripple.style.left = `${(e.clientX - rect.left).toFixed(1)}px`;
        ripple.style.top = `${(e.clientY - rect.top).toFixed(1)}px`;
        interactiveGlass.appendChild(ripple);
        window.setTimeout(() => {
          ripple.remove();
        }, 500);
      }
    };

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma !== 'number') return;
      // Map phone left-right tilt (-45..45 deg) into specular edge rotation
      const clampedGamma = Math.max(-45, Math.min(45, e.gamma));
      const clampedBeta = typeof e.beta === 'number' ? Math.max(-30, Math.min(60, e.beta - 40)) : 0;
      tiltOffset = clampedGamma * 1.4 + clampedBeta * 0.5;
      targetSheenX = 50 + (clampedGamma / 45) * 34;
      scheduleFrame();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });

    // Seed initial CSS custom properties
    root.style.setProperty('--glass-angle', '215deg');
    root.style.setProperty('--glass-sheen-x', '50%');
    root.style.setProperty('--glass-glint', '0.78');

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
    };
  }, []);

  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{ position: 'fixed', width: 0, height: 0, pointerEvents: 'none', overflow: 'hidden' }}
    >
      <defs>
        {/* True Curved-Bezel Convex Optical Magnification Filter for Chromium/Android Chrome */}
        <filter
          id="ios-liquid-refract"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          primitiveUnits="objectBoundingBox"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href="/liquid-lens-map.png"
            x="0"
            y="0"
            width="1"
            height="1"
            preserveAspectRatio="none"
            result="lensMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="0.065"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
          <feColorMatrix
            in="refracted"
            type="saturate"
            values="1.35"
          />
        </filter>
      </defs>
    </svg>
  );
};
