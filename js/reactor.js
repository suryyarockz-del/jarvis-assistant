/**
 * Canvas-based Arc Reactor Visualizer.
 * Calm orbital geometry reacting smoothly to assistant state and voice amplitude.
 */
export class ArcReactor {
  constructor(canvas, getLevel) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.getLevel = typeof getLevel === 'function' ? getLevel : () => 0;
    this.state = 'standby'; // 'standby' | 'listening' | 'thinking' | 'speaking'
    this.phase = 0;
    this.energy = 0;
    this.rafId = null;
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
    this.lastTs = 0;

    if (this.canvas && this.ctx) {
      this.resize();
      window.addEventListener('resize', () => this.resize());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.stop();
        else this.start();
      });
      this.start();
    }
  }

  setState(state) {
    this.state = state || 'standby';
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.size = rect.width;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start() {
    if (this.rafId || !this.ctx) return;
    this.lastTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.draw(dt, ts / 1000);
      if (!this.reducedMotion) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.rafId = null;
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  draw(dt, elapsed) {
    const ctx = this.ctx;
    const s = this.size || 240;
    const cx = s / 2;
    const cy = s / 2;
    const R = s * 0.44;

    ctx.clearRect(0, 0, s, s);

    // State speeds & target energy
    let speed = 0.28;
    let targetEnergy = 0.14 + Math.sin(elapsed * 1.4) * 0.04;
    if (this.state === 'listening') {
      speed = 0.9;
      const mic = this.getLevel();
      targetEnergy = 0.42 + (mic > 0.02 ? mic * 0.9 : Math.abs(Math.sin(elapsed * 5.2)) * 0.28);
    } else if (this.state === 'thinking') {
      speed = 1.65;
      targetEnergy = 0.56 + Math.sin(elapsed * 6.0) * 0.14;
    } else if (this.state === 'speaking') {
      speed = 0.72;
      targetEnergy = 0.48 + Math.abs(Math.sin(elapsed * 8.4) * Math.cos(elapsed * 3.1)) * 0.36;
    }

    this.energy += (targetEnergy - this.energy) * Math.min(1, dt * 8);
    this.phase += dt * speed;

    // 1. Deep atmospheric radial glow
    const halo = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.12);
    halo.addColorStop(0, `rgba(0, 212, 255, ${0.28 + this.energy * 0.26})`);
    halo.addColorStop(0.55, `rgba(2, 132, 199, ${0.12 + this.energy * 0.1})`);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.12, 0, Math.PI * 2);
    ctx.fill();

    // 2. Outer subtle calibration ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.stroke();

    // 3. Outer tick marks
    ctx.rotate(this.phase * 0.35);
    const ticks = 48;
    for (let i = 0; i < ticks; i++) {
      const a = (i / ticks) * Math.PI * 2;
      const major = i % 4 === 0;
      const inner = R - (major ? 9 : 4);
      ctx.strokeStyle = major ? 'rgba(125, 211, 252, 0.65)' : 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = major ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * (R - 1), Math.sin(a) * (R - 1));
      ctx.stroke();
    }
    ctx.restore();

    // 4. Segmented heavy arc ring (counter-rotating)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-this.phase * 0.72);
    const rSeg = R * 0.82;
    const segCount = 6;
    const segGap = 0.22;
    const segSpan = (Math.PI * 2) / segCount - segGap;
    ctx.strokeStyle = `rgba(0, 212, 255, ${0.58 + this.energy * 0.36})`;
    ctx.lineWidth = Math.max(3, s * 0.018);
    ctx.shadowColor = 'rgba(0, 212, 255, 0.85)';
    ctx.shadowBlur = 12 + this.energy * 10;
    for (let i = 0; i < segCount; i++) {
      const start = i * ((Math.PI * 2) / segCount);
      ctx.beginPath();
      ctx.arc(0, 0, rSeg, start, start + segSpan);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Audio-reactive radial bars
    ctx.save();
    ctx.translate(cx, cy);
    const bars = 36;
    const rBarBase = R * 0.64;
    for (let i = 0; i < bars; i++) {
      const a = (i / bars) * Math.PI * 2 + this.phase * 0.25;
      const wave =
        this.state === 'standby'
          ? 2 + Math.sin(elapsed * 2 + i * 0.5) * 1.6
          : 4 + Math.abs(Math.sin(elapsed * 6.5 + i * 0.7)) * (16 * this.energy);
      ctx.strokeStyle =
        this.state === 'listening'
          ? 'rgba(165, 243, 252, 0.85)'
          : 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rBarBase, Math.sin(a) * rBarBase);
      ctx.lineTo(Math.cos(a) * (rBarBase + wave), Math.sin(a) * (rBarBase + wave));
      ctx.stroke();
    }
    ctx.restore();

    // 6. Inner luminous core housing
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.phase * 0.5);
    const rInner = R * 0.54;
    ctx.strokeStyle = `rgba(186, 230, 253, ${0.55 + this.energy * 0.35})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, rInner, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 7. Subtle triangular Mark-VI frame
    const triR = rInner * 0.82;
    ctx.strokeStyle = `rgba(224, 249, 255, ${0.32 + this.energy * 0.38})`;
    ctx.lineWidth = 1.4;
    ctx.shadowColor = 'rgba(0, 212, 255, 0.7)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      const x = Math.cos(a) * triR;
      const y = Math.sin(a) * triR;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // 8. Center core glow (leaves clean readability for center overlay label)
    const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, R * 0.48);
    core.addColorStop(0, `rgba(230, 251, 255, ${0.22 + this.energy * 0.2})`);
    core.addColorStop(0.65, `rgba(0, 175, 235, ${0.14 + this.energy * 0.14})`);
    core.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }
}
