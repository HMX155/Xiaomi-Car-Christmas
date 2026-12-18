import { mulberry32 } from './utils.js';

/** Soft 2D snow drifting over the invitation lobby. Pauses when hidden or off-stage. */
export class LobbySnow {
  constructor(canvas, { reducedMotion = false, density = 1 } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.reduced = reducedMotion;
    this.density = density;
    this.active = true;
    this.raf = 0;
    this.last = 0;
    this.time = 0;
    this.w = 1; this.h = 1; this.dpr = 1;
    this.flakes = [];
    this.motes = [];
    this.seed = mulberry32(2501225);
    this.resize = this.resize.bind(this);
    this.frame = this.frame.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
    this.build();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) { this.last = performance.now(); this.loop(); }
    });
    this.loop();
  }

  build() {
    const rng = this.seed;
    const count = this.reduced ? 34 : Math.round(Math.min(190, Math.max(54, (this.w * this.h) / 16000) * this.density));
    this.flakes = Array.from({ length: count }, () => ({
      x: rng(), y: rng(), r: 0.7 + rng() * 2.2, speed: 0.012 + rng() * 0.036,
      drift: (rng() - 0.5) * 0.012, phase: rng() * Math.PI * 2, sway: 0.008 + rng() * 0.02,
      alpha: 0.16 + rng() * 0.52, blur: rng() > 0.84,
    }));
    this.motes = Array.from({ length: this.reduced ? 7 : Math.round(15 * this.density) }, () => ({
      x: rng(), y: rng(), r: 0.8 + rng() * 1.5, phase: rng() * Math.PI * 2,
      speed: 0.008 + rng() * 0.013, drift: (rng() - 0.5) * 0.005, alpha: 0.25 + rng() * 0.45,
    }));
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, Math.round(rect.width * this.dpr));
    this.h = Math.max(1, Math.round(rect.height * this.dpr));
    this.canvas.width = this.w; this.canvas.height = this.h;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.cssW = Math.max(1, rect.width); this.cssH = Math.max(1, rect.height);
    this.build();
  }

  setActive(active) {
    this.active = active;
    if (active) { this.last = performance.now(); this.loop(); }
    else { cancelAnimationFrame(this.raf); this.raf = 0; }
  }

  loop() {
    if (!this.active || this.reduced) {
      if (this.reduced) this.draw(0);
      return;
    }
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  frame(now) {
    this.raf = 0;
    if (!this.active) return;
    const dt = Math.min(48, now - this.last) / 1000;
    this.last = now; this.time += dt;
    this.draw(dt);
    this.raf = requestAnimationFrame(this.frame);
  }

  draw(dt) {
    const ctx = this.ctx, w = this.cssW, h = this.cssH;
    ctx.clearRect(0, 0, w, h);
    for (const f of this.flakes) {
      if (dt > 0) {
        f.y += f.speed * dt;
        f.x += (f.drift + Math.sin(this.time * 0.55 + f.phase) * f.sway * 0.28) * dt;
        if (f.y > 1.03) { f.y = -0.03; f.x = this.seed(); }
        if (f.x < -0.04) f.x = 1.04; if (f.x > 1.04) f.x = -0.04;
      }
      const px = f.x * w + Math.sin(this.time * 0.45 + f.phase) * f.sway * 42;
      const py = f.y * h;
      ctx.beginPath();
      const rad = f.r * (f.blur ? 1.5 : 1);
      ctx.fillStyle = `rgba(236,244,236,${f.alpha * (f.blur ? 0.5 : 1)})`;
      if (f.blur) {
        ctx.shadowColor = 'rgba(220,240,255,.35)'; ctx.shadowBlur = 8;
      } else { ctx.shadowBlur = 0; }
      ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    for (const m of this.motes) {
      if (dt > 0) {
        m.y -= m.speed * dt; m.x += (m.drift + Math.sin(this.time * 0.35 + m.phase) * 0.004) * dt;
        if (m.y < -0.03) { m.y = 1.03; m.x = this.seed(); }
      }
      const px = m.x * w + Math.sin(this.time * 0.3 + m.phase) * 14;
      const py = m.y * h;
      const a = m.alpha * (0.62 + 0.38 * Math.sin(this.time * 1.15 + m.phase));
      const grd = ctx.createRadialGradient(px, py, 0, px, py, m.r * 6);
      grd.addColorStop(0, `rgba(255,232,181,${a})`);
      grd.addColorStop(0.3, `rgba(255,211,138,${a * 0.42})`);
      grd.addColorStop(1, 'rgba(255,211,138,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(px, py, m.r * 6, 0, Math.PI * 2); ctx.fill();
    }
  }
}
