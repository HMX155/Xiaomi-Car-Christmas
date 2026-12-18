import { LobbySnow } from './lobby-snow.js';
import { mulberry32 } from './utils.js';

/**
 * V4 · 雪夜仪式
 *
 * The greeting is written onto the night one ink stroke at a time (the actual
 * copy lives in the journey's `.journey-copy`; here we only choreograph it),
 * holds for a breath, then folds itself into the top-right corner. The stage
 * is handed back while the copy is still flying, so the car starts its drive
 * the instant the last character lands.
 */
export class RitualCeremony {
  constructor({
    root, snowCanvas, copy, flakes = null,
    reducedMotion = false,
    onBeat = () => {}, onHandoff = () => {}, onDone = () => {},
  }) {
    this.root = root;
    this.copy = copy;
    this.quill = copy?.querySelector('.rite-quill') || null;
    this.reduced = reducedMotion;
    this.onBeat = onBeat;
    this.onHandoff = onHandoff;
    this.onDone = onDone;

    this.snow = new LobbySnow(snowCanvas, { reducedMotion, density: 1.7 });
    this.snow.setActive(false);

    this.timers = new Set();
    this.active = false;
    this.phase = 'idle'; // idle | writing | hold | waiting | leaving | done
    this.tokens = [];
    this.k = 1;
    this.anim = null;
    this.skipped = false;

    this._buildFlakes(flakes);
    // Touching the ritual (or pressing Space/Enter) skips it in one beat.
    this.root.addEventListener('click', () => this.skip());
  }

  _buildFlakes(container) {
    if (!container) return;
    const rng = mulberry32(251225);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 12; i += 1) {
      const f = document.createElement('i');
      f.className = 'rite-flake';
      const size = 4 + rng() * 14;
      f.style.width = `${size.toFixed(1)}px`;
      f.style.height = `${size.toFixed(1)}px`;
      f.style.left = `${(rng() * 100).toFixed(2)}%`;
      f.style.setProperty('--dur', `${(13 + rng() * 13).toFixed(2)}s`);
      f.style.setProperty('--delay', `${(-rng() * 26).toFixed(2)}s`);
      f.style.setProperty('--drift', `${(rng() * 140 - 70).toFixed(0)}px`);
      f.style.setProperty('--spin', `${(rng() * 240 - 120).toFixed(0)}deg`);
      f.style.setProperty('--blur', `${(rng() * 1.8).toFixed(2)}px`);
      f.style.setProperty('--o', `${(0.18 + rng() * 0.42).toFixed(2)}`);
      frag.appendChild(f);
    }
    container.appendChild(frag);
  }

  _later(ms, fn) {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      if (this.active) fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  _clearTimers() {
    for (const id of this.timers) window.clearTimeout(id);
    this.timers.clear();
  }

  play() {
    if (this.active || !this.copy) return;
    this._clearTimers();
    this.active = true;
    this.stageReady = false;
    this.phase = 'writing';
    this.skipped = false;

    this.tokens = [...this.copy.querySelectorAll('.ink-char, .ink-atomic')];
    for (const t of this.tokens) t.classList.remove('is-inked');

    this.root.hidden = false;
    this.root.classList.remove('is-active', 'is-leaving', 'is-complete');
    // The snow canvas was created while `#rite` was display:none, so its first
    // measurement was 1×1. Re-measure now that the stage finally has a size.
    this.snow.resize();
    this.copy.classList.remove('is-revealed', 'is-intro', 'is-complete', 'is-riting', 'is-settled');
    this.copy.classList.add('is-rite', 'is-moving');
    this.copy.style.setProperty('--rite-k', '1');

    // Measure the unscaled greeting in its centred position; derive the
    // largest scale that leaves air around it on this viewport.
    const base = this.copy.getBoundingClientRect();
    const vw = window.innerWidth || 1440;
    const vh = window.innerHeight || 1000;
    const k = Math.min(
      2.65,
      Math.max(0.92, Math.min((vw * 0.92) / Math.max(1, base.width), (vh * 0.7) / Math.max(1, base.height))),
    );
    this.k = k;
    this.copy.style.setProperty('--rite-k', k.toFixed(3));

    void this.root.offsetWidth;
    this.root.classList.add('is-active');
    this.snow.setActive(true);
    this.onBeat('open');

    this._later(170, () => {
      if (this.phase !== 'writing') return;
      this.copy.classList.add('is-intro');
      this.onBeat('intro');
    });

    // Compose the writing rhythm: each glyph gets its own little breath,
    // punctuation lingers, and the big numeral lands with a longer pause.
    let at = 760;
    let prevLine = null;
    for (let i = 0; i < this.tokens.length; i += 1) {
      const token = this.tokens[i];
      const line = token.closest('.greet-line, .greet-count');
      if (prevLine && line !== prevLine) at += 240;
      const atomic = token.classList.contains('ink-atomic');
      if (atomic) at += 150;
      if (i === 0) this._later(at, () => this._setWriting(true));
      this._later(at, () => this._ink(token, i));
      let step = 92;
      if (token.closest('.greet-name')) step = 125;
      if (atomic) step = 420;
      else if (/[，。、；：！？,.!?]/.test(token.textContent || '')) step += 150;
      at += step;
      prevLine = line;
    }
    this._later(at + 30, () => this._writingDone());
  }

  _setWriting(on) {
    if (!this.active) return;
    this.copy.classList.toggle('is-riting', on);
  }

  _ink(token, index) {
    if (!this.active || this.phase !== 'writing') return;
    token.classList.add('is-inked');
    this._moveQuill(token);
    this.onBeat('ink', { index, atomic: token.classList.contains('ink-atomic') });
  }

  _moveQuill(token) {
    if (!this.quill) return;
    const cr = this.copy.getBoundingClientRect();
    const r = token.getBoundingClientRect();
    const k = this.k || 1;
    const x = (r.right - cr.left) / k - 5;
    const y = (r.top - cr.top) / k + (r.height / k) * 0.12;
    this.quill.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }

  _writingDone() {
    if (!this.active || this.phase !== 'writing') return;
    this.phase = 'hold';
    this._clearTimers();
    this.copy.classList.remove('is-riting');
    this.copy.classList.add('is-complete');
    this.root.classList.add('is-complete');
    this.onBeat('complete');
    this._later(1080, () => this._leave());
  }

  skip() {
    if (!this.active || this.phase === 'waiting' || this.phase === 'leaving') return;
    if (this.skipped) return;
    this.skipped = true;
    this._clearTimers();
    this.copy.classList.add('is-intro', 'is-complete');
    this.copy.classList.remove('is-riting');
    this.copy.classList.add('is-settled');
    for (const t of this.tokens) t.classList.add('is-inked');
    this.root.classList.add('is-complete');
    this.phase = 'hold';
    this.onBeat('skip');
    this._later(120, () => this._leave());
  }

  setStageReady() {
    this.stageReady = true;
    if (this.phase === 'waiting') this._leave();
  }

  _leave() {
    if (!this.active || this.phase === 'leaving') return;
    // A skip or a slow connection can finish the letter before WebGL is ready.
    // Keep the completed letter and snow visible until the drive can start.
    if (!this.stageReady) {
      this.phase = 'waiting';
      this.onBeat('waiting');
      return;
    }
    this.phase = 'leaving';
    this._clearTimers();
    // Freeze the finished ink animation before we toggle is-rite for the FLIP
    // measurement; otherwise removing/adding the class would rewrite the copy.
    this.copy.classList.add('is-settled');
    this.copy.classList.remove('is-riting');
    this.root.classList.add('is-leaving');

    // FLIP: measure where the uncentred greeting will live, then play the
    // whole thing back as a single transform (same DOM, same layout, no reflow).
    const from = this.copy.getBoundingClientRect();
    this.copy.classList.remove('is-rite');
    this.copy.classList.add('is-revealed');
    const to = this.copy.getBoundingClientRect();
    this.copy.classList.remove('is-revealed');
    this.copy.classList.add('is-rite');

    const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
    const dy = (to.top + to.height / 2) - (from.top + from.height / 2);
    const duration = 1100;
    this.duration = duration;

    this.anim = this.copy.animate([
      { transform: `translate(-50%, -50%) scale(${this.k})` },
      { transform: `translate(calc(-50% + ${dx.toFixed(2)}px), calc(-50% + ${dy.toFixed(2)}px)) scale(1)` },
    ], { duration, easing: 'cubic-bezier(0.45, 0.02, 0.2, 1)', fill: 'forwards' });

    // The stage starts rendering its snowy intro immediately (with a negative
    // time), so the car pulls away exactly as the letter reaches its corner.
    this.onHandoff(duration);
    // Wait on the animation itself, not a wall-clock timer: the first WebGL
    // render can block the main thread for a moment (shader warm-up), which
    // would make a setTimeout fire before the FLIP has actually advanced.
    this.anim.finished.then(() => this._finish()).catch(() => {});
  }

  _finish() {
    if (this.phase !== 'leaving') return;
    this._clearTimers();
    if (this.anim) { this.anim.cancel(); this.anim = null; }
    this.copy.style.removeProperty('--rite-k');
    this.copy.classList.remove('is-rite', 'is-intro', 'is-complete', 'is-riting', 'is-settled');
    this.copy.classList.add('is-revealed');
    void this.copy.offsetWidth;
    requestAnimationFrame(() => this.copy.classList.remove('is-moving'));

    this.root.classList.remove('is-active', 'is-leaving', 'is-complete');
    this.root.hidden = true;
    this.snow.setActive(false);
    this.active = false;
    this.phase = 'done';
    this.onDone();
  }

  cancel() {
    this._clearTimers();
    if (this.anim) { this.anim.cancel(); this.anim = null; }
    this.active = false;
    this.phase = 'idle';
    this.root.hidden = true;
    this.root.classList.remove('is-active', 'is-leaving', 'is-complete');
    this.snow.setActive(false);
    if (this.copy) {
      this.copy.style.removeProperty('--rite-k');
      this.copy.classList.remove('is-rite', 'is-moving', 'is-intro', 'is-complete', 'is-riting', 'is-settled');
    }
  }
}
