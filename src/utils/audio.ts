// Studio-Grade Procedural Web Audio API sound synthesizer with mobile haptic feedback
// 100% offline with zero external audio assets, pristine latency, and zero broken links

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    this.muted = localStorage.getItem('omniplay_sound_muted') === 'true';
  }

  private triggerHaptic(duration = 10): void {
    if (typeof window !== 'undefined' && 'vibrate' in navigator && !this.muted) {
      try {
        navigator.vibrate(duration);
      } catch {}
    }
  }

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    localStorage.setItem('omniplay_sound_muted', String(mute));
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  // 1. Subtle UI click / tap with tactile haptic
  public playClick(): void {
    this.triggerHaptic(8);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.025);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.025);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.03);
  }

  // 2. Board piece placement / move (solid wood/stone thud)
  public playMove(): void {
    this.triggerHaptic(12);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    // Body tone
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.06);

    gain.gain.setValueAtTime(0.28, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);

    // Click transient
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(900, ctx.currentTime);
    clickOsc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.015);

    clickGain.gain.setValueAtTime(0.15, ctx.currentTime);
    clickGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.015);

    osc.connect(gain);
    clickOsc.connect(clickGain);
    gain.connect(ctx.destination);
    clickGain.connect(ctx.destination);

    osc.start();
    clickOsc.start();
    osc.stop(ctx.currentTime + 0.07);
    clickOsc.stop(ctx.currentTime + 0.02);
  }

  // 3. Piece capture / hit / punch (punchy impact with sub-bass)
  public playCapture(): void {
    this.triggerHaptic(25);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const gain = ctx.createGain();
    const subGain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.12);

    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(150, ctx.currentTime);
    subOsc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.14);

    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

    subGain.gain.setValueAtTime(0.35, ctx.currentTime);
    subGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);

    osc.connect(gain);
    subOsc.connect(subGain);
    gain.connect(ctx.destination);
    subGain.connect(ctx.destination);

    osc.start();
    subOsc.start();
    osc.stop(ctx.currentTime + 0.13);
    subOsc.stop(ctx.currentTime + 0.15);
  }

  // 4. Procedural Dice Roll (authentic tumbling dice against wooden rim)
  public playDiceRoll(): void {
    this.triggerHaptic(18);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const rattleTimes = [0, 0.04, 0.09, 0.15, 0.23, 0.33, 0.46];
    rattleTimes.forEach((t, i) => {
      const isFinal = i === rattleTimes.length - 1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const freq = 280 + Math.random() * 320 + (isFinal ? 80 : 0);

      osc.type = isFinal ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.5, ctx.currentTime + t + 0.04);

      const amp = isFinal ? 0.28 : 0.11;
      gain.gain.setValueAtTime(amp, ctx.currentTime + t);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + (isFinal ? 0.08 : 0.035));

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + t);
      osc.stop(ctx.currentTime + t + (isFinal ? 0.09 : 0.04));
    });
  }

  // 5. Card flip / deal sound (crisp paper friction)
  public playCardFlip(): void {
    this.triggerHaptic(10);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const bufferSize = Math.floor(ctx.sampleRate * 0.06);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.05);
    filter.Q.setValueAtTime(3.0, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.06);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start();
  }

  // 6. Casino Poker Chip Clink
  public playChipClink(): void {
    this.triggerHaptic(12);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    [1800, 2400].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + idx * 0.015;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.7, t + 0.04);

      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.05);
    });
  }

  // 7. Arcade Blip / Eat Pellet
  public playArcadeBlip(high = false): void {
    this.triggerHaptic(8);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const startFreq = high ? 780 : 520;
    const endFreq = high ? 1100 : 720;

    osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + 0.06);

    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.07);
  }

  // 8. Brick Breaker: Paddle Deflection
  public playPaddleBounce(): void {
    this.triggerHaptic(10);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(620, ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.07);
  }

  // 9. Brick Breaker: Brick Shatter
  public playBrickBreak(): void {
    this.triggerHaptic(15);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(750, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  }

  // 10. Flappy Bird: Wing Flap
  public playFlap(): void {
    this.triggerHaptic(10);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(560, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  }

  // 11. Explosive Blast (Minesweeper / Battleship)
  public playExplosion(): void {
    this.triggerHaptic(40);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const bufferSize = Math.floor(ctx.sampleRate * 0.3);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-3 * (i / bufferSize));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.28);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start();
  }

  // 12. Battleship Water Splash
  public playWaterSplash(): void {
    this.triggerHaptic(15);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(450, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.16);
  }

  // 13. Tile Merge / 2048 Combo
  public playTileMerge(): void {
    this.triggerHaptic(15);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    [440, 660, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + idx * 0.035;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  // 14. Score / Sparkling Celestial Chime
  public playScore(): void {
    this.triggerHaptic(18);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + idx * 0.055;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  // 15. Victory Fanfare (Rich Multi-Voice Triumph)
  public playVictory(): void {
    this.triggerHaptic(45);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const chord = [
      { f: 523.25, d: 0.12 }, // C5
      { f: 659.25, d: 0.12 }, // E5
      { f: 783.99, d: 0.12 }, // G5
      { f: 1046.5, d: 0.45 }, // C6
      { f: 1318.51, d: 0.75 }, // E6 sustained
    ];

    let tOffset = 0;
    chord.forEach((item, idx) => {
      const t = ctx.currentTime + tOffset;
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(item.f, t);

      harm.type = 'sine';
      harm.frequency.setValueAtTime(item.f * 2, t);

      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + item.d);

      osc.connect(gain);
      harm.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      harm.start(t);
      osc.stop(t + item.d + 0.05);
      harm.stop(t + item.d + 0.05);

      tOffset += idx === chord.length - 2 ? 0.16 : 0.08;
    });
  }

  // 16. Defeat / Game Over
  public playDefeat(): void {
    this.triggerHaptic(30);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const notes = [440, 392, 349.23, 261.63];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + idx * 0.14;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playGameOver(): void {
    this.playDefeat();
  }

  // 17. Invalid move / warning
  public playInvalid(): void {
    this.triggerHaptic(20);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, ctx.currentTime);

    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.11);
  }
  // 18. Signature GameFlayer Studio Notification Chime (crystalline glass marimba + harmonic shimmer)
  public playNotification(kind: 'update' | 'milestone' | 'info' | 'test' = 'info'): void {
    this.triggerHaptic(16);
    if (this.muted) return;
    const ctx = this.initContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4200, now);
    filter.Q.setValueAtTime(0.8, now);
    filter.connect(ctx.destination);

    // Distinct musical signatures per alert kind
    const sequence =
      kind === 'milestone'
        ? [
            { f: 659.25, t: 0, d: 0.28, a: 0.16 }, // E5
            { f: 830.61, t: 0.085, d: 0.3, a: 0.16 }, // G#5
            { f: 987.77, t: 0.17, d: 0.36, a: 0.15 }, // B5
            { f: 1318.51, t: 0.25, d: 0.55, a: 0.14 }, // E6 shimmer
          ]
        : kind === 'update'
        ? [
            { f: 587.33, t: 0, d: 0.32, a: 0.16 }, // D5
            { f: 880.0, t: 0.1, d: 0.42, a: 0.17 }, // A5
            { f: 1174.66, t: 0.21, d: 0.62, a: 0.15 }, // D6 crystalline
          ]
        : [
            { f: 523.25, t: 0, d: 0.3, a: 0.16 }, // C5
            { f: 783.99, t: 0.095, d: 0.48, a: 0.17 }, // G5
            { f: 1046.5, t: 0.19, d: 0.52, a: 0.13 }, // C6 glass bell
          ];

    sequence.forEach(({ f, t, d, a }) => {
      const start = now + t;
      // Primary glass sine voice
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(a, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + d);

      // Subtle detuned harmonic overtone (2x + 3 cents) for real bell shimmer
      const shimmer = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmer.type = 'triangle';
      shimmer.frequency.setValueAtTime(f * 2.003, start);

      shimmerGain.gain.setValueAtTime(0.0001, start);
      shimmerGain.gain.linearRampToValueAtTime(a * 0.26, start + 0.008);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0005, start + d * 0.58);

      osc.connect(gain);
      shimmer.connect(shimmerGain);
      gain.connect(filter);
      shimmerGain.connect(filter);

      osc.start(start);
      shimmer.start(start);
      osc.stop(start + d + 0.04);
      shimmer.stop(start + d * 0.65);
    });
  }
}

export const sounds = new SoundManager();
