import * as THREE from 'three';
import { clamp, mulberry32 } from '../utils.js';
import { createBurstShadeTexture } from './textures.js';
import { MI_STENCIL } from './mi-shape.js';

const DIST = 10;
const PALETTES = [
  ['#ffd37a', '#ff5d67', '#fff3d8', '#ffb24e'], // ember & gold
  ['#9af0ba', '#ffda85', '#fff5de', '#5bdd9a'], // emerald & gold
  ['#c3b4ff', '#ffe2aa', '#fff4e8', '#8ad9ff'], // frost violet
  ['#ff9fba', '#ffe1a5', '#fff1e9', '#d8b7ff'], // champagne rose
  ['#d5e8ff', '#fff4de', '#ffd38a', '#afc8ff'], // moon silver
  ['#ff5663', '#ffd782', '#fff3dc', '#ff8d88'], // cherry red
];
const PATTERNS = ['peony', 'willow', 'ring', 'star', 'ringPeony', 'mi', 'willow'];
export const FIREWORK_PATTERNS = Object.freeze([...PATTERNS]);
// Sampled from the supplied logo: Xiaomi orange, two warm highlights and ivory.
const MI_PALETTE = ['#ff6618', '#ffb24e', '#fff5df', '#ffd18a'];
// Keep the mi mark in the same visual weight class as the other bursts.
const MI_MAX_H = 0.285;
const MI_MAX_W = 0.56;
// At detonation the mark is 78% of its final size and visibly blooms to full
// size in 0.27 s. The coefficient below makes that peak land on the stencil.
const MI_BLOOM = 0.78;
const MI_PEAK_TIME = 0.27;
const MI_DRAG = 2.7;
const MI_GROW = (1 - MI_BLOOM) * MI_DRAG / (1 - Math.exp(-MI_DRAG * MI_PEAK_TIME));
const MI_END_SCALE = MI_BLOOM + MI_GROW / MI_DRAG;

const sparkVertex = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize, aLife, aSeed, aKind;
  uniform float uTime, uScale;
  varying vec3 vColor; varying float vAlpha, vKind, vTw;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float grow = 0.42 + 0.58 * aLife;
    float tw = 0.58 + 0.42 * sin(uTime * (9.0 + fract(aSeed) * 11.0) + aSeed * 37.0);
    float twSize = aKind > 0.5 ? (0.74 + 0.34 * tw) : 1.0;
    gl_PointSize = clamp(aSize * grow * twSize * uScale / max(0.9, -mv.z), 0.0, 96.0);
    vColor = aColor; vAlpha = pow(max(aLife, 0.0), 0.62); vKind = aKind; vTw = tw;
  }
`;
const sparkFragment = /* glsl */ `
  precision highp float;
  varying vec3 vColor; varying float vAlpha, vKind, vTw;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0) discard;
    float core = exp(-r * r * 21.0);
    float halo = exp(-r * r * 4.1) * 0.43;
    vec3 c; float a;
    if (vKind < 0.5) {
      a = (core + halo * 0.85) * vAlpha;
      c = vColor * 1.35;
    } else if (vKind < 1.5) {
      // four-point diamond spark with a hot core
      float cross = exp(-abs(p.x) * 72.0 - p.y * p.y * 185.0) + exp(-abs(p.y) * 72.0 - p.x * p.x * 185.0);
      a = clamp(cross * 1.25 + core * 0.8 + halo * 0.38, 0.0, 1.0) * vAlpha * (0.66 + 0.34 * vTw);
      c = vColor * 1.65;
    } else {
      // large bloom flash / ember
      float rays = exp(-abs(p.x) * 22.0 - p.y * p.y * 48.0) + exp(-abs(p.y) * 22.0 - p.x * p.x * 48.0);
      a = clamp(rays * 0.72 + core * 1.15 + halo * 0.75, 0.0, 1.0) * vAlpha;
      c = vColor * 1.6;
    }
    if (a < 0.006) discard;
    gl_FragColor = vec4(c, a);
    gl_FragColor.rgb *= 1.32;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function makeSparkMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: 1000 } },
    vertexShader: sparkVertex, fragmentShader: sparkFragment,
  });
}

class SparkPool {
  constructor(max, material) {
    this.max = max;
    this.material = material;
    this.count = 0;
    this.FIELDS = 16;
    this.data = new Float64Array(max * this.FIELDS);
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max);
    this.life = new Float32Array(max);
    this.seed = new Float32Array(max);
    this.kind = new Float32Array(max);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aLife', new THREE.BufferAttribute(this.life, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aSeed', new THREE.BufferAttribute(this.seed, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('aKind', new THREE.BufferAttribute(this.kind, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setDrawRange(0, 0);
    this.points = new THREE.Points(this.geo, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 30;
    this.rng = mulberry32(987654);
  }

  spark(x, y, z, vx, vy, vz, r, g, b, size, life, gravity, drag, kind) {
    if (this.count >= this.max) return;
    const i = this.count++;
    const o = i * this.FIELDS;
    const d = this.data;
    d[o] = x; d[o + 1] = y; d[o + 2] = z;
    d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz;
    d[o + 6] = r; d[o + 7] = g; d[o + 8] = b;
    d[o + 9] = size; d[o + 10] = life; d[o + 11] = life;
    d[o + 12] = gravity; d[o + 13] = drag; d[o + 14] = kind;
    d[o + 15] = this.rng();
  }

  update(dt, time) {
    const d = this.data, F = this.FIELDS;
    let w = 0;
    for (let i = 0; i < this.count; i++) {
      const o = i * F;
      let remaining = d[o + 10] - dt;
      if (remaining <= 0) continue;
      const dragFactor = Math.exp(-d[o + 13] * dt);
      let vx = d[o + 3] * dragFactor;
      let vy = d[o + 4] * dragFactor - d[o + 12] * dt;
      let vz = d[o + 5] * dragFactor;
      const x = d[o] + vx * dt, y = d[o + 1] + vy * dt, z = d[o + 2] + vz * dt;
      d[o] = x; d[o + 1] = y; d[o + 2] = z;
      d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + 10] = remaining;
      if (w !== i) {
        const wo = w * F;
        for (let k = 0; k < F; k++) d[wo + k] = d[o + k];
      }
      w++;
    }
    this.count = w;
    for (let i = 0; i < w; i++) {
      const o = i * F;
      this.pos[i * 3] = d[o]; this.pos[i * 3 + 1] = d[o + 1]; this.pos[i * 3 + 2] = d[o + 2];
      this.col[i * 3] = d[o + 6]; this.col[i * 3 + 1] = d[o + 7]; this.col[i * 3 + 2] = d[o + 8];
      this.size[i] = d[o + 9];
      this.life[i] = d[o + 10] / d[o + 11];
      this.seed[i] = d[o + 15];
      this.kind[i] = d[o + 14];
    }
    for (const attr of [this.geo.attributes.position, this.geo.attributes.aColor, this.geo.attributes.aSize, this.geo.attributes.aLife, this.geo.attributes.aSeed, this.geo.attributes.aKind]) {
      attr.needsUpdate = true;
    }
    this.geo.setDrawRange(0, w);
    this.material.uniforms.uTime.value = time;
  }
}

export class FireworkSystem {
  constructor({ camera, reducedMotion = false, onBurst = null, onWhoosh = null } = {}) {
    this.camera = camera;
    this.reduced = reducedMotion;
    this.onBurst = onBurst;
    this.onWhoosh = onWhoosh;
    this.group = new THREE.Group();
    this.group.name = 'fireworks-camera-rig';
    camera.add(this.group);
    this.rng = mulberry32(12250725);
    this.colorCache = new Map();
    this.material = makeSparkMaterial();
    this.pool = new SparkPool(reducedMotion ? 1800 : 3600, this.material);
    this.group.add(this.pool.points);
    this.rockets = [];
    this.stats = { launched: 0, bursts: 0, sparks: 0, userLaunches: 0, lastUserPattern: null };
    this.maxRockets = 5;
    this.time = 0;

    // Rocket heads (bright star points drawn above the spark pool).
    this.rocketMax = 8;
    this.rPos = new Float32Array(this.rocketMax * 3);
    this.rCol = new Float32Array(this.rocketMax * 3);
    this.rSize = new Float32Array(this.rocketMax);
    this.rLife = new Float32Array(this.rocketMax);
    this.rSeed = new Float32Array(this.rocketMax);
    this.rKind = new Float32Array(this.rocketMax);
    this.rocketGeo = new THREE.BufferGeometry();
    this.rocketGeo.setAttribute('position', new THREE.BufferAttribute(this.rPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.rocketGeo.setAttribute('aColor', new THREE.BufferAttribute(this.rCol, 3).setUsage(THREE.DynamicDrawUsage));
    this.rocketGeo.setAttribute('aSize', new THREE.BufferAttribute(this.rSize, 1).setUsage(THREE.DynamicDrawUsage));
    this.rocketGeo.setAttribute('aLife', new THREE.BufferAttribute(this.rLife, 1).setUsage(THREE.DynamicDrawUsage));
    this.rocketGeo.setAttribute('aSeed', new THREE.BufferAttribute(this.rSeed, 1).setUsage(THREE.DynamicDrawUsage));
    this.rocketGeo.setAttribute('aKind', new THREE.BufferAttribute(this.rKind, 1).setUsage(THREE.DynamicDrawUsage));
    this.rocketGeo.setDrawRange(0, 0);
    this.rocketMat = makeSparkMaterial();
    this.rocketPoints = new THREE.Points(this.rocketGeo, this.rocketMat);
    this.rocketPoints.frustumCulled = false;
    this.rocketPoints.renderOrder = 31;
    this.group.add(this.rocketPoints);

    // A quick, soft "smoke shadow" made of negative light: it briefly deepens
    // the forest behind each explosion so the sparks read clearly.
    this.shadeTexture = createBurstShadeTexture(256);
    this.halos = Array.from({ length: 5 }, () => {
      const mat = new THREE.SpriteMaterial({
        map: this.shadeTexture, color: new THREE.Color('#000000'), transparent: true, opacity: 0,
        depthTest: false, depthWrite: false, blending: THREE.NormalBlending, fog: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.z = -DIST - 0.12;
      sprite.visible = false;
      sprite.renderOrder = 28;
      this.group.add(sprite);
      return { sprite, active: false, life: 0, maxLife: 1.25, baseScale: 3 };
    });
  }

  _burstHalo(rocket, scale, width = null) {
    const h = this.halos.find((x) => !x.active) || this.halos[0];
    h.active = true; h.life = 0; h.maxLife = 1.25; h.baseScale = width ?? 2.65 * scale;
    h.sprite.position.set(rocket.tx, rocket.ty, -DIST - 0.12);
    h.sprite.scale.setScalar(h.baseScale * 0.6);
    h.sprite.visible = true;
    h.sprite.material.opacity = 0;
  }

  rgb(hex) {
    let v = this.colorCache.get(hex);
    if (!v) { const c = new THREE.Color(hex); v = [c.r, c.g, c.b]; this.colorCache.set(hex, v); }
    return v;
  }

  metrics() {
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * DIST;
    return { h, w: h * this.camera.aspect };
  }

  setScale(scale) {
    this.material.uniforms.uScale.value = scale;
    this.rocketMat.uniforms.uScale.value = scale;
  }

  /** Launch at an NDC x coordinate (from a click or auto show). Height is chosen in an attractive sky band. */
  launchAtNdcX(ndcX, { auto = false, targetNdcY = null, paletteIndex = null, pattern = null } = {}) {
    if (this.rockets.length >= this.maxRockets) return false;
    const rng = this.rng;
    const { h, w } = this.metrics();
    const scale = h / 4.8;
    const narrow = this.camera.aspect < 0.75;
    const x0 = clamp(ndcX, -0.96, 0.96) * w * 0.5;
    // On portrait screens explosions are large relative to the width, so drift
    // them gently toward the middle while the rocket still leaves from the tap.
    const xSpan = narrow ? 0.6 : 0.9;
    let tx = clamp(ndcX + (rng() - 0.5) * 0.11, -xSpan, xSpan) * w * 0.5;
    if (Math.abs(ndcX) > xSpan) tx = Math.sign(ndcX) * w * 0.5 * xSpan;
    const tyNdc = targetNdcY ?? (narrow ? (-0.08 + rng() * 0.30) : (0.34 + rng() * 0.27));
    const ty = clamp(tyNdc, -0.35, 0.55) * h * 0.5;
    const paletteIdx = Number.isInteger(paletteIndex)
      ? clamp(paletteIndex, 0, PALETTES.length - 1)
      : Math.floor(rng() * PALETTES.length);
    let palette = PALETTES[paletteIdx];
    let chosenPattern = pattern || PATTERNS[Math.floor(rng() * PATTERNS.length)];
    if (chosenPattern !== 'heart' && !PATTERNS.includes(chosenPattern)) {
      chosenPattern = PATTERNS[Math.floor(rng() * PATTERNS.length)];
    }
    if (this.reduced && chosenPattern !== 'mi') chosenPattern = 'peony';
    const isMi = chosenPattern === 'mi';
    if (isMi) palette = MI_PALETTE;
    if (chosenPattern === 'heart') palette = ['#ff496f', '#ff92ae', '#fff4de', '#ffd594'];
    const paletteBright = palette.map((hex) => { const c = this.rgb(hex); return [c[0], c[1], c[2]]; });

    let miWidth = 0;
    if (isMi) {
      // Keep the whole mark inside the viewport even after its bloom.
      miWidth = Math.min(h * MI_MAX_H, w * MI_MAX_W);
      const safeX = Math.max(0.12, 0.96 - (miWidth / w) * MI_END_SCALE);
      tx = clamp(tx / (w * 0.5), -safeX, safeX) * w * 0.5;
    }

    if (chosenPattern === 'heart') {
      const margin = Math.min(0.19 * h, 0.205 * w);
      tx = clamp(tx, -w * .5 + margin, w * .5 - margin);
    }
    const rocket = {
      x0, y0: -h * 0.58, tx, ty, t: 0, dur: 0.86 + rng() * 0.38,
      ndcX: clamp(ndcX, -1, 1), auto, pattern: chosenPattern, palette, paletteBright,
      scale: (0.68 + rng() * 0.17) * (chosenPattern === 'willow' ? 1.08 : 1) * (narrow ? 0.84 : 1),
      trailAcc: 0, seed: rng(), wobble: (rng() - 0.5) * 0.14, skyTilt: (rng() - 0.5) * 0.9,
      miWidth,
    };
    this.rockets.push(rocket);
    this.stats.launched += 1;
    if (!auto) {
      this.stats.userLaunches += 1;
      this.stats.lastUserPattern = chosenPattern;
    }
    this.onWhoosh?.({ pan: rocket.ndcX, auto });
    return true;
  }

  _spawnBurst(rocket) {
    const rng = this.rng;
    const P = rocket.paletteBright;
    const palHex = rocket.palette;
    const { h } = this.metrics();
    const S = (h / 4.8) * rocket.scale;
    const reduced = this.reduced;

    if (rocket.pattern === 'heart') {
      // A rose-gold outer contour and a staggered inner one. All sparks have
      // the same drag and gravity so the outline sinks together as it fades.
      const width = Math.min(h * .29, this.metrics().w * .34);
      for (let i = 0; i < 420; i++) {
        const a = i / 420 * Math.PI * 2;
        const k = width * ((i % 3 === 0 ? .8 : 1) + .05 * rng()) / 32;
        const x = 16 * Math.sin(a) ** 3 * k;
        const y = (13 * Math.cos(a) - 5 * Math.cos(2*a) - 2 * Math.cos(3*a) - Math.cos(4*a) + 2) * k;
        const color = P[i % 7 === 0 ? 2 : i % 3 === 0 ? 3 : i % 2];
        this.pool.spark(rocket.tx + x * .47, rocket.ty + y * .47, -DIST + (rng() - .5) * .16,
          x * 1.82, y * 1.82, 0, ...color, width * (.021 + .036 * rng()),
          1.25 + rng() * .9, .4, 2.85, i % 4 === 0 ? 1 : 0);
      }
      this._burstHalo(rocket, rocket.scale, width * 1.45);
      this.stats.bursts++;
      this.onBurst?.({ pan: rocket.ndcX, scale: rocket.scale, pattern: 'heart' });
      return;
    }

    if (rocket.pattern === 'mi') {
      this._spawnMi(rocket);
      this._burstHalo(rocket, rocket.scale, rocket.miWidth * 1.35);
      this.stats.bursts += 1;
      this.onBurst?.({ pan: rocket.ndcX, scale: rocket.scale, pattern: rocket.pattern });
      return;
    }

    const pickColor = (i = null) => {
      if (i !== null) return P[i % P.length];
      const idx = rng() < 0.58 ? 0 : rng() < 0.78 ? 1 : rng() < 0.9 ? 2 : 3;
      return P[idx % P.length];
    };
    const add = (dx, dy, dz, speed, colorIdx, size, life, gravity = 0.52, drag = 1.95, kind = 1) => {
      const r = rng();
      const ci = colorIdx === 'white' ? 2 : colorIdx === 'mix' ? (r < 0.6 ? 0 : r < 0.82 ? 1 : 3) : colorIdx;
      const c = P[ci % P.length];
      const sz = size * (0.72 + rng() * 0.56) * (0.9 + S * 0.1) * 1.48;
      this.pool.spark(
        rocket.tx + (rng() - 0.5) * 0.035, rocket.ty + (rng() - 0.5) * 0.035, -DIST + (rng() - 0.5) * 0.22,
        dx * speed * S, dy * speed * S, dz * speed * S,
        c[0], c[1], c[2],
        sz, life * (0.76 + rng() * 0.5), gravity, drag, kind
      );
    };
    const kindFor = (mixStar = 0.42) => (rng() < mixStar ? 1 : 0);

    if (rocket.pattern === 'peony' || rocket.pattern === 'ringPeony') {
      const n = reduced ? 70 : 185;
      for (let i = 0; i < n; i++) {
        const u = rng() * 2 - 1, a = rng() * Math.PI * 2, rr = Math.sqrt(Math.max(0, 1 - u * u));
        add(rr * Math.cos(a), u, rr * Math.sin(a), 1.55 + rng() * 0.75, 'mix', 0.045 + rng() * 0.034, 1.1 + rng() * 0.65, 0.56, 1.95, kindFor());
      }
      // bright-white inner pistil
      const inner = reduced ? 26 : 60;
      for (let i = 0; i < inner; i++) {
        const u = rng() * 2 - 1, a = rng() * Math.PI * 2, rr = Math.sqrt(Math.max(0, 1 - u * u));
        add(rr * Math.cos(a), u, rr * Math.sin(a), 0.78 + rng() * 0.45, 'white', 0.034 + rng() * 0.03, 0.95 + rng() * 0.5, 0.45, 2.15, 1);
      }
    }

    if (rocket.pattern === 'willow') {
      const n = reduced ? 82 : 210;
      for (let i = 0; i < n; i++) {
        const u = rng() * 2 - 1, a = rng() * Math.PI * 2, rr = Math.sqrt(Math.max(0, 1 - u * u));
        const downward = u * 0.55 + 0.4;
        add(rr * Math.cos(a), downward, rr * Math.sin(a), 1.2 + rng() * 0.85, rng() < 0.5 ? 0 : 1, 0.044 + rng() * 0.028, 1.65 + rng() * 0.85, 0.75, 1.38, rng() < 0.35 ? 1 : 0);
      }
      const inner = reduced ? 20 : 48;
      for (let i = 0; i < inner; i++) {
        const a = rng() * 6.283, e = (rng() - 0.3) * 1.6;
        add(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), 0.6 + rng() * 0.5, 'white', 0.032 + rng() * 0.03, 1.2 + rng() * 0.6, 0.55, 1.8, 1);
      }
    }

    if (rocket.pattern === 'ring' || rocket.pattern === 'ringPeony') {
      const n = reduced ? 70 : 150;
      const theta0 = rng() * 6.283;
      const tilt = (rng() - 0.5) * 1.15;
      const spin = rng() * 6.283;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rng() * 0.04;
        // tilted ring in billboard plane, varying cos/sin for a pleasing ellipse
        const rx = Math.cos(a), ry = Math.sin(a) * Math.cos(tilt) + Math.sin(a) * 0.06;
        const rz = Math.sin(a) * Math.sin(tilt);
        const cx = rx * Math.cos(spin) - ry * Math.sin(spin);
        const cy = rx * Math.sin(spin) + ry * Math.cos(spin);
        add(cx, cy, rz, 1.95 + rng() * 0.35, i % 2 === 0 ? 0 : 1, 0.048 + rng() * 0.028, 1.2 + rng() * 0.55, 0.42, 1.82, 1);
        if (!reduced && i % 5 === 0) add(cx, cy, rz, 1.1 + rng() * 0.4, 'white', 0.03, 1.5, 0.32, 1.65, 1);
      }
      if (rocket.pattern === 'ring' && !reduced) {
        for (let i = 0; i < 34; i++) {
          const u = rng() * 2 - 1, a = rng() * 6.283, rr = Math.sqrt(Math.max(0, 1 - u * u));
          add(rr * Math.cos(a), u, rr * Math.sin(a), 0.55 + rng() * 0.35, 'mix', 0.032 + rng() * 0.02, 0.85 + rng() * 0.35, 0.38, 2.1, 0);
        }
      }
    }

    if (rocket.pattern === 'star' || rocket.pattern === 'ringPeony') {
      if (rocket.pattern === 'star') {
        const n = reduced ? 78 : 240;
        const rot = rng() * 6.283;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const rr = 0.38 + 0.62 * Math.pow(Math.abs(Math.cos(2.5 * a)), 1.7);
          const x = Math.cos(a + rot) * rr, y = Math.sin(a + rot) * rr;
          add(x, y, (rng() - 0.5) * 0.10, 2.15 + rng() * 0.28, i % 7 === 0 ? 3 : i % 2 === 0 ? 0 : 2, 0.045 + rng() * 0.03, 1.25 + rng() * 0.5, 0.36, 1.9, 1);
        }
        for (let i = 0; i < (reduced ? 16 : 42); i++) {
          const a = rng() * 6.283, r = Math.sqrt(rng()) * 0.55;
          add(Math.cos(a) * r, Math.sin(a) * r, (rng() - 0.5) * 0.35, 0.55 + rng() * 0.4, rng() < 0.5 ? 0 : 1, 0.026 + rng() * 0.02, 0.9 + rng() * 0.4, 0.45, 2.0, 0);
        }
      }
    }

    // Fine glitter that hangs in the air and twinkles.
    const glitter = reduced ? 24 : 76;
    for (let i = 0; i < glitter; i++) {
      const u = rng() * 2 - 1, a = rng() * 6.283, rr = Math.sqrt(Math.max(0, 1 - u * u));
      const sp = 0.75 + rng() * 0.9;
      add(rr * Math.cos(a), u, rr * Math.sin(a), sp, rng() < 0.35 ? 2 : 'mix', 0.026 + rng() * 0.026, 1.65 + rng() * 0.8, 0.28, 1.55, rng() < 0.7 ? 1 : 0);
    }

    // A short, bright flash marks the moment of detonation.
    const white = this.rgb('#fff8e8');
    this.pool.spark(rocket.tx, rocket.ty, -DIST, 0, 0, 0, white[0], white[1], white[2], 0.85 * S, 0.26, 0, 3.0, 2);
    // Golden spill embers.
    const embers = reduced ? 10 : 26;
    for (let i = 0; i < embers; i++) {
      const a = rng() * 6.283, sp = (0.12 + rng() * 0.4) * S;
      add(Math.cos(a), -rng() * 0.45, Math.sin(a), sp, rng() < 0.4 ? 0 : 3, 0.036 + rng() * 0.02, 1.2 + rng() * 0.7, 0.42, 1.6, 1);
    }
    this._burstHalo(rocket, rocket.scale);
    this.stats.bursts += 1;
    this.onBurst?.({ pan: rocket.ndcX, scale: rocket.scale, pattern: rocket.pattern });
  }

  /**
   * A Xiaomi-inspired "mi" burst, sized like the other six shapes. The ivory
   * wordmark is built from the reference logo's proportions; sparks start at
   * 78% size and bloom into the stencil at 0.27 s, then slowly expand and sag.
   */
  _spawnMi(rocket) {
    const rng = this.rng;
    const P = rocket.paletteBright;
    const reduced = this.reduced;
    const { h, w } = this.metrics();
    const markW = Math.min(h * MI_MAX_H, w * MI_MAX_W);
    const stencil = reduced ? MI_STENCIL.reduced : MI_STENCIL.full;
    const white = this.rgb('#fff8e8');

    const emit = (p, role) => {
      const px = p.x * markW;
      const py = p.y * markW;
      const u = rng();
      let ci, size, life, gravity, kind;
      let bloom = MI_BLOOM;

      if (role === 'edge') {
        ci = u < 0.82 ? 2 : u < 0.92 ? 1 : 3;
        size = 0.035 + rng() * 0.016;
        life = 1.55 + rng() * 0.5;
        gravity = 0.22 + rng() * 0.06;
        // Mostly steady hot dots keep the contour solid; every few sparks is
        // a twinkling diamond so the mark still shimmers like fireworks.
        kind = rng() < 0.35 ? 1 : 0;
      } else if (role === 'fill') {
        ci = u < 0.58 ? 2 : u < 0.82 ? 1 : 0;
        size = 0.027 + rng() * 0.014;
        life = 1.4 + rng() * 0.5;
        gravity = 0.24 + rng() * 0.06;
        kind = rng() < 0.1 ? 1 : 0;
      }

      const c = P[ci];
      this.pool.spark(
        rocket.tx + px * bloom + (rng() - 0.5) * 0.016,
        rocket.ty + py * bloom + (rng() - 0.5) * 0.016,
        -DIST + (rng() - 0.5) * 0.18,
        px * MI_GROW, py * MI_GROW, (rng() - 0.5) * 0.18,
        c[0], c[1], c[2], size * 1.48, life, gravity, MI_DRAG, kind
      );
    };

    for (const p of stencil.edge) emit(p, 'edge');
    for (const p of stencil.fill) emit(p, 'fill');

    // A sparse dust crown around the mark keeps the silhouette feeling like a
    // firework rather than a flat sprite.
    const dust = reduced ? 14 : 28;
    for (let i = 0; i < dust; i++) {
      const a = rng() * Math.PI * 2;
      const rr = markW * (0.55 + rng() * 0.35);
      const dx = Math.cos(a), dy = Math.sin(a);
      const c = P[rng() < 0.45 ? 0 : rng() < 0.75 ? 1 : 2];
      const sz = (0.018 + rng() * 0.018) * 1.48;
      this.pool.spark(
        rocket.tx + dx * rr * 0.7, rocket.ty + dy * rr * 0.7, -DIST + (rng() - 0.5) * 0.35,
        dx * rr * 1.15, dy * rr * 1.15 - 0.08, (rng() - 0.5) * 0.3,
        c[0], c[1], c[2], sz, 1.15 + rng() * 0.7, 0.22, 1.85, rng() < 0.45 ? 1 : 0
      );
    }

    // Short, bright detonation flash before the stencil resolves.
    this.pool.spark(rocket.tx, rocket.ty, -DIST, 0, 0, 0, white[0], white[1], white[2], 0.64, 0.26, 0, 3.0, 2);
  }

  update(dt, time) {
    this.time = time;
    const { h } = this.metrics();
    // Advance rockets.
    let w = 0;
    for (let i = 0; i < this.rockets.length; i++) {
      const r = this.rockets[i];
      r.t += dt;
      const t = clamp(r.t / r.dur, 0, 1);
      const e = 1 - Math.pow(1 - t, 2.2);
      const x = r.x0 + (r.tx - r.x0) * e + Math.sin(t * Math.PI) * r.wobble * 0.18;
      const y = r.y0 + (r.ty - r.y0) * e;
      r.x = x; r.y = y;
      // trail emission
      r.trailAcc += dt;
      while (r.trailAcc > 0.02) {
        r.trailAcc -= 0.02;
        const c = r.paletteBright[Math.floor(this.rng() * 2)];
        const f = this.rng();
        this.pool.spark(x + (f - 0.5) * 0.04, y + (this.rng() - 0.5) * 0.04, -DIST + (this.rng() - 0.5) * 0.05,
          (this.rng() - 0.5) * 0.22, -(0.2 + this.rng() * 0.55) * (h / 4.8), (this.rng() - 0.5) * 0.08,
          c[0], c[1], c[2], 0.022 + this.rng() * 0.026, 0.3 + this.rng() * 0.35, 0.06, 1.7, this.rng() < 0.4 ? 1 : 0);
      }
      if (t >= 1) {
        this._spawnBurst(r);
        continue;
      }
      this.rockets[w++] = r;
    }
    this.rockets.length = w;

    // Draw active rocket heads.
    let n = 0;
    for (const r of this.rockets) {
      const c = r.paletteBright[0];
      this.rPos[n * 3] = r.x; this.rPos[n * 3 + 1] = r.y; this.rPos[n * 3 + 2] = -DIST;
      this.rCol[n * 3] = Math.min(1.4, c[0] * 1.25 + 0.2); this.rCol[n * 3 + 1] = Math.min(1.4, c[1] * 1.25 + 0.2); this.rCol[n * 3 + 2] = Math.min(1.4, c[2] * 1.25 + 0.2);
      this.rSize[n] = 0.19;
      this.rLife[n] = 1;
      this.rSeed[n] = r.seed;
      this.rKind[n] = 2;
      n++;
    }
    for (const attr of [this.rocketGeo.attributes.position, this.rocketGeo.attributes.aColor, this.rocketGeo.attributes.aSize, this.rocketGeo.attributes.aLife, this.rocketGeo.attributes.aSeed, this.rocketGeo.attributes.aKind]) attr.needsUpdate = true;
    this.rocketGeo.setDrawRange(0, n);
    this.rocketMat.uniforms.uTime.value = time;

    for (const h of this.halos) {
      if (!h.active) continue;
      h.life += dt;
      const q = clamp(h.life / h.maxLife, 0, 1);
      if (q >= 1) { h.active = false; h.sprite.visible = false; h.sprite.material.opacity = 0; continue; }
      h.sprite.scale.setScalar(h.baseScale * (0.62 + 0.62 * (1 - Math.pow(1 - q, 2))));
      h.sprite.material.opacity = Math.max(0, Math.sin(Math.PI * Math.min(1, q * 1.25))) * 0.56 * Math.pow(1 - q, 0.32);
    }

    this.pool.update(dt, time);
    this.stats.sparks = this.pool.count;
  }

  get activeRockets() { return this.rockets.length; }
  get sparkCount() { return this.pool.count; }
}
