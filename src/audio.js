import { SOUND_KEY, safeStorageGet, safeStorageSet } from './logic.js';
import { CHRISTMAS_TRACKS } from './audio/christmas-tracks.js';
import { FIREWORK_SAMPLES } from './audio/firework-samples.js';

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
const MUSIC_LEVEL = 0.78;
const SFX_LEVEL = 0.9;

export class Soundtrack {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.reverb = null;
    this.muted = safeStorageGet(SOUND_KEY) === 'muted';
    this.started = false;
    this.musicTimer = 0;
    this.currentTrackIdx = 0;
    this.noteStep = 0;
    this.windNodes = null;
    this._paused = false;
    this.noiseBuffer = null;
    this.sampleBuffers = { lift: [], burst: [], burstSmall: [], crackle: [], crackleSmall: [] };
    this._samplesPromise = null;
    this._lastLiftMs = 0;
    this._duckTimer = 0;
  }

  get currentTrack() { return CHRISTMAS_TRACKS[this.currentTrackIdx] || CHRISTMAS_TRACKS[0]; }
  get currentTrackName() { return this.currentTrack.name; }

  get supported() {
    return typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
  }

  ensure() {
    if (!this.supported) return false;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      if (typeof ctx.createDynamicsCompressor === 'function') {
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -10; comp.knee.value = 16; comp.ratio.value = 4;
        comp.attack.value = 0.003; comp.release.value = 0.18;
        comp.connect(ctx.destination);
        this.master.connect(comp);
        this.compressor = comp;
      } else {
        this.master.connect(ctx.destination);
      }

      this.reverb = ctx.createConvolver();
      this.reverb.buffer = this.makeImpulse(ctx, 2.8, 2.6);
      const wet = ctx.createGain(); wet.gain.value = 0.42;
      this.reverb.connect(wet); wet.connect(this.master);

      // Louder festive band than the old Silent Night set-up.
      this.musicBus = ctx.createGain(); this.musicBus.gain.value = MUSIC_LEVEL;
      this.musicBus.connect(this.master); this.musicBus.connect(this.reverb);
      this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = SFX_LEVEL;
      this.sfxBus.connect(this.master); this.sfxBus.connect(this.reverb);

      this.noiseBuffer = this.addNoiseBuffer(ctx, 0.25);
      this.preloadFireworkSamples();
      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  makeImpulse(ctx, seconds, decay) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const buffer = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Brown-ish diffusion, decaying tail -> a soft frozen hall.
        const white = Math.random() * 2 - 1;
        last = last * 0.72 + white * 0.28;
        data[i] = last * Math.pow(1 - t, decay) * (i < rate * 0.015 ? i / (rate * 0.015) : 1);
      }
    }
    return buffer;
  }

  addNoiseBuffer(ctx, seconds = 1) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  startMusic() {
    if (!this.ensure() || this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    this.started = true;
    this.currentTrackIdx = 0; this.noteStep = 0;
    this.startWind();
    this._scheduleLoop();
  }

  _scheduleLoop() {
    this.musicTimer = 0;
    if (!this.ctx || !this.started || this._paused) return;
    const track = this.currentTrack;
    const step = this.noteStep;
    const note = track.melody[step % track.melody.length];
    if (note > 0) this.playMusicBell(note, track.tempoMs / 1000 * 1.9, 0.14);
    if (step % 8 === 0) {
      const bar = Math.floor(step / 8);
      this.playWarmPad(track.chords[bar % track.chords.length], track.tempoMs * 8 / 1000, 0.045);
      this.playMusicBell(track.bass[bar % track.bass.length], track.tempoMs * 6 / 1000, 0.075);
    }
    if (track.sleighBell && step % 2 === 0) this.playSleighShaker();
    this.noteStep = step + 1;
    if (this.noteStep >= track.melody.length) {
      this.currentTrackIdx = (this.currentTrackIdx + 1) % CHRISTMAS_TRACKS.length;
      this.noteStep = 0;
    }
    this.musicTimer = window.setTimeout(() => this._scheduleLoop(), this.currentTrack.tempoMs);
  }

  playMusicBell(freq, duration, gainValue = 0.14) {
    if (!this.ctx) return;
    const ctx = this.ctx; const when = ctx.currentTime + 0.012;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainValue, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    g.connect(this.musicBus);
    const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.setValueAtTime(freq, when);
    osc.connect(g); osc.start(when); osc.stop(when + duration + 0.03);
    const top = ctx.createOscillator(); top.type = 'triangle'; top.frequency.setValueAtTime(freq * 2, when);
    const tg = ctx.createGain(); tg.gain.value = 0.24; top.connect(tg); tg.connect(g);
    top.start(when); top.stop(when + duration + 0.03);
  }

  playWarmPad(freqs, duration = 1.9, gainValue = 0.045) {
    if (!this.ctx || !freqs || !freqs.length) return;
    const ctx = this.ctx; const when = ctx.currentTime + 0.012;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(950, when);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainValue, when + Math.min(0.28, duration * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    lp.connect(g); g.connect(this.musicBus);
    for (const freq of freqs) {
      const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, when);
      osc.connect(lp); osc.start(when); osc.stop(when + duration + 0.03);
    }
  }

  playSleighShaker(length = 0.065, level = 0.045) {
    if (!this.ctx || !this.noiseBuffer) return;
    const ctx = this.ctx; const when = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.setValueAtTime(5800, when);
    const g = ctx.createGain(); g.gain.setValueAtTime(level, when); g.gain.exponentialRampToValueAtTime(0.0001, when + length);
    src.connect(hp); hp.connect(g); g.connect(this.musicBus);
    src.start(when); src.stop(when + length + 0.01);
  }

  nextTrack() {
    this.currentTrackIdx = (this.currentTrackIdx + 1) % CHRISTMAS_TRACKS.length;
    this.noteStep = 0;
    window.clearTimeout(this.musicTimer); this.musicTimer = 0;
    if (this.ctx && this.started && !this._paused) this._scheduleLoop();
    return this.currentTrack;
  }

  pauseMusic() {
    this._paused = true;
    window.clearTimeout(this.musicTimer); this.musicTimer = 0;
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
  }

  resumeMusic() {
    if (!this.ctx) return;
    this._paused = false;
    this.ctx.resume().catch(() => {});
    if (this.started && !this.musicTimer) this.musicTimer = window.setTimeout(() => this._scheduleLoop(), 140);
  }

  startWind() {
    if (!this.ctx || this.windNodes) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.addNoiseBuffer(ctx, 4); src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 620; filter.Q.value = 0.45;
    const gain = ctx.createGain(); gain.gain.value = 0.022;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.075;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.011;
    lfo.connect(lfoGain); lfoGain.connect(gain.gain);
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start(); lfo.start();
    this.windNodes = { src, lfo, gain };
  }

  playBell(freq, when, gainValue = 0.1, duration = 2.2) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gainValue, when + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    g.connect(this.musicBus);
    const partials = [
      { ratio: 1, gain: 1, type: 'sine', detune: 0 },
      { ratio: 2.005, gain: 0.24, type: 'sine', detune: 3 },
      { ratio: 3.01, gain: 0.07, type: 'sine', detune: -2 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = p.type; osc.frequency.value = freq * p.ratio; osc.detune.value = p.detune;
      const pg = ctx.createGain(); pg.gain.value = p.gain;
      osc.connect(pg); pg.connect(g);
      osc.start(when); osc.stop(when + duration + 0.08);
    }
  }

  playPad(freq, when, duration, gainValue) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gainValue, when + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration + 0.5);
    g.connect(this.musicBus);
    for (const [ratio, detune] of [[1, -4], [1.0, 5], [2, 0]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine'; osc.frequency.value = freq * ratio; osc.detune.value = detune;
      const pg = ctx.createGain(); pg.gain.value = ratio === 2 ? 0.18 : 0.5;
      osc.connect(pg); pg.connect(g);
      osc.start(when); osc.stop(when + duration + 0.7);
    }
  }

  preloadFireworkSamples() {
    if (this._samplesPromise) return this._samplesPromise;
    if (!this.ctx || typeof fetch !== 'function' || typeof this.ctx.decodeAudioData !== 'function') {
      return Promise.resolve(this.sampleBuffers);
    }
    const tasks = [];
    for (const [kind, urls] of Object.entries(FIREWORK_SAMPLES)) {
      for (const url of urls) {
        tasks.push(fetch(url)
          .then((res) => (res.ok ? res.arrayBuffer() : null))
          .then((buf) => (buf ? this.ctx.decodeAudioData(buf) : null))
          .then((decoded) => { if (decoded) this.sampleBuffers[kind].push(decoded); })
          .catch(() => {}));
      }
    }
    this._samplesPromise = Promise.all(tasks).then(() => this.sampleBuffers);
    return this._samplesPromise;
  }

  _playSample(kind, { pan = null, volume = 0.75, rateMin = 0.92, rateMax = 1.1, delay = 0 } = {}) {
    if (!this.ctx) return false;
    const list = this.sampleBuffers[kind];
    if (!list || !list.length) return false;
    const ctx = this.ctx;
    const buf = list[Math.floor(Math.random() * list.length)];
    const src = ctx.createBufferSource(); src.buffer = buf;
    if (src.playbackRate) src.playbackRate.value = rateMin + Math.random() * (rateMax - rateMin);
    const g = ctx.createGain(); g.gain.value = volume;
    src.connect(g);
    if (pan !== null) g.connect(this._pan(pan, this.sfxBus)); else g.connect(this.sfxBus);
    src.start(ctx.currentTime + delay);
    return true;
  }

  _duckMusic(seconds = 2.4) {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx; const now = ctx.currentTime;
    try {
      const gain = this.musicBus.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(gain.value, now);
      gain.linearRampToValueAtTime(MUSIC_LEVEL * 0.48, now + 0.14);
      window.clearTimeout(this._duckTimer);
      this._duckTimer = window.setTimeout(() => {
        if (!this.ctx || !this.musicBus) return;
        const n = this.ctx.currentTime;
        this.musicBus.gain.cancelScheduledValues(n);
        this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, n);
        this.musicBus.gain.linearRampToValueAtTime(MUSIC_LEVEL, n + 0.8);
      }, Math.max(300, seconds * 1000));
    } catch { /* ignore */ }
  }

  fireworkLaunch(pan = 0) {
    if (!this.ctx || this.muted) return false;
    if (!this._samplesPromise) this.preloadFireworkSamples();
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (now - this._lastLiftMs < 45) return false;
    this._lastLiftMs = now;
    const ok = this._playSample('lift', { pan, volume: 0.42, rateMin: 0.9, rateMax: 1.12 });
    if (ok) this._duckMusic(1.6);
    return ok || this.whoosh(pan);
  }

  fireworkBurst(pan = 0, scale = 1, pattern = '') {
    if (!this.ctx || this.muted) return;
    if (!this._samplesPromise) this.preloadFireworkSamples();
    const big = pattern === 'willow' || pattern === 'ringPeony' || pattern === 'mi' || scale > 0.86;
    const first = big ? 'burst' : 'burstSmall';
    const alt = big ? 'burstSmall' : 'burst';
    const params = { pan, volume: big ? 0.95 : 0.72, rateMin: 0.88, rateMax: 1.1 };
    const ok = this._playSample(first, params) || this._playSample(alt, params);
    if (!ok) { this._synthFireworkBurst(pan, scale); return; }
    this._duckMusic(big ? 1.8 : 1.2);
    if (big || Math.random() < 0.65) {
      const crackleKind = big ? 'crackle' : 'crackleSmall';
      const crackleAlt = big ? 'crackleSmall' : 'crackle';
      const delay = 0.14 + Math.random() * 0.12;
      const p = Math.max(-0.85, Math.min(0.85, pan + (Math.random() - 0.5) * 0.35));
      const opts = { pan: p, volume: big ? 0.52 : 0.34, rateMin: 0.92, rateMax: 1.08, delay };
      this._playSample(crackleKind, opts) || this._playSample(crackleAlt, opts);
    }
  }

  _synthFireworkBurst(pan = 0, scale = 1) {
    const ctx = this.ctx; const when = ctx.currentTime + 0.012;
    const out = this._pan(pan, this.sfxBus);
    // low boom
    const boomSrc = ctx.createBufferSource(); boomSrc.buffer = this.addNoiseBuffer(ctx, 1.3);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(520, when); lp.frequency.exponentialRampToValueAtTime(110, when + 0.6);
    const bg = ctx.createGain(); bg.gain.setValueAtTime(0.0001, when); bg.gain.exponentialRampToValueAtTime(0.28 * scale, when + 0.015); bg.gain.exponentialRampToValueAtTime(0.0001, when + 1.05);
    boomSrc.connect(lp); lp.connect(bg); bg.connect(out); boomSrc.start(when); boomSrc.stop(when + 1.3);
    const thump = ctx.createOscillator(); thump.type = 'sine'; thump.frequency.setValueAtTime(96, when); thump.frequency.exponentialRampToValueAtTime(36, when + 0.45);
    const tg = ctx.createGain(); tg.gain.setValueAtTime(0.0001, when); tg.gain.exponentialRampToValueAtTime(0.34 * scale, when + 0.02); tg.gain.exponentialRampToValueAtTime(0.0001, when + 0.65);
    thump.connect(tg); tg.connect(out); thump.start(when); thump.stop(when + 0.7);
    // crackle
    for (let i = 0; i < 10; i++) {
      const at = when + 0.38 + Math.random() * 0.95;
      const s = ctx.createBufferSource(); s.buffer = this.addNoiseBuffer(ctx, 0.09);
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900 + Math.random() * 1800;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.035 + Math.random() * 0.045, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.085);
      s.connect(hp); hp.connect(g); g.connect(out); s.start(at); s.stop(at + 0.1);
    }
  }

  whoosh(pan = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx; const when = ctx.currentTime + 0.01;
    const src = ctx.createBufferSource(); src.buffer = this.addNoiseBuffer(ctx, 1.1);
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(420, when);
    filter.frequency.exponentialRampToValueAtTime(2200, when + 0.95);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.065, when + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 1.05);
    src.connect(filter); filter.connect(g); g.connect(this._pan(pan, this.sfxBus));
    src.start(when); src.stop(when + 1.1);
  }

  _pan(pan, dest) {
    const ctx = this.ctx;
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(dest); return p;
    }
    return dest;
  }

  hello() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.playBell(midiToFreq(76), now + 0.15, 0.045, 0.68);
    this.playBell(midiToFreq(81), now + 0.67, 0.05, 1.15);
  }

  chime() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime + 0.01;
    this.playBell(midiToFreq([84, 88, 91, 96][Math.floor(Math.random() * 4)]), now, 0.055, 1.6);
  }

  /** Dry, feather-light pen touch for the typewriter rite (no reverb). */
  ritualTick(strength = 1) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const when = ctx.currentTime + 0.002;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1500 + Math.random() * 460, when);
    osc.frequency.exponentialRampToValueAtTime(820 + Math.random() * 160, when + 0.032);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.0065 * strength, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.046);
    osc.connect(gain); gain.connect(this.sfxBus);
    osc.start(when); osc.stop(when + 0.06);
  }

  setMuted(value) {
    this.muted = Boolean(value);
    safeStorageSet(SOUND_KEY, this.muted ? 'muted' : 'on');
    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.06);
    }
  }

  toggleMuted() { this.setMuted(!this.muted); return this.muted; }
}
