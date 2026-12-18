import * as THREE from 'three';
import { clamp, mulberry32 } from '../utils.js';

const TAU = Math.PI * 2;

function makeMeteorTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  const cy = c.height / 2;
  const tail = ctx.createLinearGradient(18, cy, 448, cy);
  tail.addColorStop(0, 'rgba(200,225,255,0)');
  tail.addColorStop(0.28, 'rgba(205,228,255,0.08)');
  tail.addColorStop(0.68, 'rgba(246,244,232,0.55)');
  tail.addColorStop(0.92, 'rgba(255,250,234,0.96)');
  tail.addColorStop(1, 'rgba(255,255,255,1)');
  ctx.strokeStyle = tail;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(20, cy); ctx.lineTo(430, cy); ctx.stroke();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(255,246,218,0.92)';
  ctx.beginPath(); ctx.moveTo(150, cy); ctx.lineTo(462, cy); ctx.stroke();
  const g = ctx.createRadialGradient(460, cy, 0, 460, cy, 42);
  g.addColorStop(0, 'rgba(255,255,247,1)');
  g.addColorStop(0.2, 'rgba(255,242,203,0.86)');
  g.addColorStop(0.55, 'rgba(214,231,255,0.25)');
  g.addColorStop(1, 'rgba(190,220,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(460, cy, 42, 0, TAU); ctx.fill();
  // a few drifting sparks behind the head
  for (let i = 0; i < 12; i += 1) {
    const x = 120 + Math.random() * 285;
    const y = cy + (Math.random() - 0.5) * (6 + (x - 120) * 0.05);
    ctx.fillStyle = `rgba(255,241,207,${0.2 + Math.random() * 0.45})`;
    ctx.beginPath(); ctx.arc(x, y, 0.6 + Math.random() * 1.3, 0, TAU); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Sparse, soft shooting stars in the camera-facing sky. The whole field lives
 * in a tiny camera-child group, so it stays behind the scene while the camera
 * orbits / rises during the car→tree shot.
 */
export class MeteorField {
  constructor(camera, { reduced = false } = {}) {
    this.enabled = !reduced;
    this.group = new THREE.Group();
    this.group.name = 'shooting-stars';
    this.group.position.set(0, 0, -44);
    this.group.renderOrder = -12;
    camera.add(this.group);
    this.rng = mulberry32(251225);
    this.slots = [];
    this.nextSpawn = 2.4 + this.rng() * 2.2;
    const map = makeMeteorTexture();
    for (let i = 0; i < 4; i += 1) {
      const material = new THREE.SpriteMaterial({
        map, transparent: true, opacity: 0, depthWrite: false, depthTest: true,
        blending: THREE.AdditiveBlending, fog: false,
        color: new THREE.Color(1.65, 1.58, 1.36),
      });
      const sprite = new THREE.Sprite(material);
      sprite.visible = false;
      sprite.renderOrder = -11;
      this.group.add(sprite);
      this.slots.push({ sprite, active: false, t: 0, dur: 1, x0: 0, y0: 0, dx: 0, dy: 0, len: 1 });
    }
  }

  _spawn(camera) {
    const slot = this.slots.find((s) => !s.active);
    if (!slot) return false;
    const rng = this.rng;
    const hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 44;
    const hw = hh * (camera.aspect || 1);
    const toRight = rng() < 0.68;
    const angle = 0.18 + rng() * 0.3; // 10°–28° below horizontal
    const dx = (toRight ? 1 : -1) * Math.cos(angle);
    const dy = -Math.sin(angle);
    slot.x0 = (rng() * 1.25 - 0.72) * hw;
    slot.y0 = (0.32 + rng() * 0.48) * hh;
    slot.dx = dx; slot.dy = dy;
    slot.t = 0;
    slot.dur = 0.85 + rng() * 0.55;
    slot.len = hw * (0.36 + rng() * 0.26);
    slot.travel = hw * (0.9 + rng() * 0.62);
    slot.active = true;
    slot.sprite.visible = true;
    slot.sprite.scale.set(slot.len, slot.len * 0.22, 1);
    slot.sprite.material.rotation = Math.atan2(dy, dx);
    slot.sprite.material.opacity = 0;
    return true;
  }

  update(dt, time, camera) {
    if (!this.enabled) return;
    for (const slot of this.slots) {
      if (!slot.active) continue;
      slot.t += dt;
      const u = clamp(slot.t / slot.dur, 0, 1);
      const ease = u * u * (3 - 2 * u);
      slot.sprite.position.set(
        slot.x0 + slot.dx * slot.travel * ease,
        slot.y0 + slot.dy * slot.travel * ease,
        0,
      );
      const fade = Math.pow(Math.sin(Math.PI * u), 0.8);
      slot.sprite.material.opacity = fade * 1.0;
      if (u >= 1) { slot.active = false; slot.sprite.visible = false; }
    }
    if (time >= this.nextSpawn) {
      const spawned = this._spawn(camera);
      if (spawned) this.nextSpawn = time + 2.6 + this.rng() * 3.8;
      else this.nextSpawn = time + 0.5;
    }
  }
}

const SNOW_BURST_VERTEX = /* glsl */ `
  attribute float aSize, aAlpha, aPhase;
  attribute vec3 aColor;
  uniform float uScale, uPixelRatio;
  varying vec3 vColor; varying float vAlpha, vPhase;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uScale * uPixelRatio / max(0.8, -mv.z), 0.0, 80.0);
    vColor = aColor; vAlpha = aAlpha; vPhase = aPhase;
  }
`;
const SNOW_BURST_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColor; varying float vAlpha, vPhase;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0) discard;
    float a = atan(p.y, p.x);
    float spokes = pow(abs(cos(a * 3.0 + vPhase)), 8.0);
    float core = exp(-r * r * 9.0);
    float flake = clamp(core * 0.7 + spokes * (1.0 - r) * 0.85, 0.0, 1.0);
    flake *= smoothstep(1.0, 0.84, r);
    float alpha = flake * vAlpha;
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(vColor * (1.0 + core * 0.45), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * A burst of decorative six-spoke snow flake particles thrown out from the
 * tree when 「圣诞快乐」 explodes into being, then drifting down like snow.
 */
export class SnowBurst {
  constructor(scene, { reduced = false } = {}) {
    this.reduced = reduced;
    this.count = reduced ? 260 : 900;
    this.pos = new Float32Array(this.count * 3);
    this.vel = new Float32Array(this.count * 3);
    this.size = new Float32Array(this.count);
    this.alpha = new Float32Array(this.count);
    this.baseAlpha = new Float32Array(this.count);
    this.phase = new Float32Array(this.count);
    this.life = new Float32Array(this.count);
    this.rng = mulberry32(88991125);

    this.geometry = new THREE.BufferGeometry();
    this.positionAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.alphaAttr = new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage);
    const color = new Float32Array(this.count * 3);
    const colors = ['#f5fbff', '#e4f7ff', '#fff4d9', '#d7ecff', '#fffdf4'].map((h) => new THREE.Color(h));
    for (let i = 0; i < this.count; i += 1) {
      const c = colors[i % colors.length];
      color[i * 3] = c.r; color[i * 3 + 1] = c.g; color[i * 3 + 2] = c.b;
      this.phase[i] = this.rng() * TAU;
      this.size[i] = 0.022 + Math.pow(this.rng(), 1.4) * 0.06;
    }
    this.geometry.setAttribute('position', this.positionAttr);
    this.geometry.setAttribute('aAlpha', this.alphaAttr);
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(this.phase, 1));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.5, 0), 30);
    this.material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: true, fog: false,
      blending: THREE.AdditiveBlending,
      vertexShader: SNOW_BURST_VERTEX, fragmentShader: SNOW_BURST_FRAGMENT,
      uniforms: { uScale: { value: 2000 }, uPixelRatio: { value: 1 } },
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.name = 'christmas-snow-burst';
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
    this.points.visible = false;
    scene.add(this.points);
    this.active = false;
    this.age = 0;
    this.maxLife = 0;
    this.fade = 0;
  }

  setScale(scale, pixelRatio = 1) {
    this.material.uniforms.uScale.value = scale;
    this.material.uniforms.uPixelRatio.value = pixelRatio;
  }

  /** Throw flake particles out from the middle of the tree; they settle to a drift. */
  burst(center = new THREE.Vector3(0, 2.55, 0)) {
    const rng = this.rng;
    const count = this.count;
    for (let i = 0; i < count; i += 1) {
      const u = rng() * 2 - 1;
      const th = rng() * TAU;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      const dx = s * Math.cos(th), dy = u, dz = s * Math.sin(th);
      const j = i * 3;
      const r = 0.15 + Math.pow(rng(), 1.5) * 1.3;
      this.pos[j] = center.x + dx * r * 1.15;
      this.pos[j + 1] = center.y + dy * r * 1.25;
      this.pos[j + 2] = center.z + dz * r * 0.8;
      const speed = 0.45 + rng() * 2.2;
      this.vel[j] = dx * speed * 0.67;
      this.vel[j + 1] = 0.35 + rng() * 2.0 + Math.max(0, dy) * 0.6;
      this.vel[j + 2] = dz * speed * 0.55;
      this.baseAlpha[i] = 0.5 + rng() * 0.48;
      this.alpha[i] = 0;
      this.life[i] = 2.7 + rng() * 2.8;
    }
    this.age = 0;
    this.maxLife = 5.6;
    this.fade = 0;
    this.active = true;
    this.points.visible = true;
    this.positionAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
  }

  fadeOut(seconds = 0.45) { if (this.active) this.fade = seconds; }

  update(dt, time) {
    if (!this.active) return;
    this.age += dt;
    if (this.fade > 0) {
      this.fade -= dt;
      if (this.fade <= 0) { this.active = false; this.points.visible = false; return; }
    }
    const count = this.count;
    const pos = this.pos, vel = this.vel;
    const drag = Math.exp(-dt * 1.15);
    for (let i = 0; i < count; i += 1) {
      const j = i * 3;
      vel[j] *= drag; vel[j + 2] *= drag;
      vel[j + 1] = Math.max(-1.15, vel[j + 1] - 0.9 * dt);
      // gentle lateral sway after the initial burst
      const sway = Math.sin(this.age * 1.1 + this.phase[i]) * 0.35;
      pos[j] += (vel[j] + sway * 0.42) * dt;
      pos[j + 1] += vel[j + 1] * dt;
      pos[j + 2] += (vel[j + 2] + Math.cos(this.age * 0.9 + this.phase[i]) * 0.2) * dt;
      const a = this.baseAlpha[i]
        * clamp(this.age / 0.12, 0, 1)
        * clamp((this.life[i] - this.age) / 1.0, 0, 1)
        * (this.fade > 0 ? clamp(this.fade / 0.45, 0, 1) : 1);
      this.alpha[i] = Math.max(0, a * (0.72 + 0.28 * Math.sin(time * 1.7 + this.phase[i])));
    }
    this.positionAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
    if (this.age > this.maxLife) { this.active = false; this.points.visible = false; }
  }
}

/* ───────────── V10 · the wish bursts into bright falling meteor sparks ───────── */
const STAR_SHOWER_VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize, aPhase, aAlpha;
  uniform float uScale, uPixelRatio, uTime;
  varying vec3 vColor; varying float vAlpha, vPhase;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uScale * uPixelRatio / max(0.9, -mv.z), 0.0, 96.0);
    vColor = aColor; vAlpha = aAlpha; vPhase = aPhase + uTime * 4.2;
  }
`;
const STAR_SHOWER_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uOpacity;
  varying vec3 vColor; varying float vAlpha, vPhase;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    // A hot little head sits low in the sprite with a soft trail behind it.
    float head = exp(-(p.x * p.x * 70.0 + (p.y + 0.29) * (p.y + 0.29) * 120.0));
    float tail = exp(-p.x * p.x * 95.0) * exp(-max(p.y + 0.28, 0.0) * 4.3)
      * smoothstep(-0.2, -0.05, p.y);
    float tw = 0.78 + 0.22 * sin(vPhase);
    float shape = head + tail * 0.58;
    float a = clamp(shape, 0.0, 1.0) * vAlpha * uOpacity * tw;
    if (a < 0.006) discard;
    vec3 c = vColor * (0.92 + head * 1.65 + tail * 0.44) + vec3(0.12, 0.07, 0.025) * head;
    gl_FragColor = vec4(c, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * V10 · Text explosion embers. They pop out of the middle of the hero tree,
 * hang in the air for a beat, then gravity takes over and each bright head
 * leaves a short meteor-like tail as it falls toward the snow.
 */
export class StarShower {
  constructor(scene, { reduced = false } = {}) {
    this.reduced = reduced;
    this.count = reduced ? 130 : 420;
    const count = this.count;
    this.rng = mulberry32(12182025);
    this.pos = new Float32Array(count * 3);
    this.vel = new Float32Array(count * 3);
    this.col = new Float32Array(count * 3);
    this.size = new Float32Array(count);
    this.phase = new Float32Array(count);
    this.alpha = new Float32Array(count);
    this.baseAlpha = new Float32Array(count);
    this.delay = new Float32Array(count);
    this.life = new Float32Array(count);
    this.geometry = new THREE.BufferGeometry();
    this.positionAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.alphaAttr = new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', this.positionAttr);
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(this.phase, 1));
    this.geometry.setAttribute('aAlpha', this.alphaAttr);
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.5, 0), 30);
    this.material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: true, fog: false,
      blending: THREE.AdditiveBlending,
      vertexShader: STAR_SHOWER_VERTEX, fragmentShader: STAR_SHOWER_FRAGMENT,
      uniforms: {
        uScale: { value: 2000 }, uPixelRatio: { value: 1 }, uTime: { value: 0 }, uOpacity: { value: 1 },
      },
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.name = 'wish-star-shower';
    this.points.renderOrder = 11;
    this.points.frustumCulled = false;
    this.points.visible = false;
    scene.add(this.points);
    this.active = false;
    this.age = 0;
    this.maxLife = 6.2;
    this.fade = 0;
  }

  setScale(scale, pixelRatio = 1) {
    this.material.uniforms.uScale.value = scale;
    this.material.uniforms.uPixelRatio.value = pixelRatio;
  }

  burst(center = new THREE.Vector3(0, 2.55, 0)) {
    const rng = this.rng;
    const colors = ['#fff2cc', '#ffe0a4', '#ffc96b', '#ffb36b', '#ffe9d0'].map((h) => new THREE.Color(h));
    for (let i = 0; i < this.count; i += 1) {
      const u = rng() * 2 - 1;
      const th = rng() * TAU;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      const dx = s * Math.cos(th), dy = u, dz = s * Math.sin(th);
      const j = i * 3;
      const r = 0.12 + Math.pow(rng(), 1.6) * 1.1;
      this.pos[j] = center.x + dx * r * 1.15;
      this.pos[j + 1] = center.y + dy * r * 0.55;
      this.pos[j + 2] = center.z + dz * r * 0.8;
      const speed = 2.0 + rng() * 4.4;
      this.vel[j] = dx * speed * 0.85;
      this.vel[j + 1] = Math.abs(dy) * speed * 0.55 + 1.5 + rng() * 1.3;
      this.vel[j + 2] = dz * speed * 0.55;
      const c = colors[Math.floor(rng() * colors.length)];
      const b = 0.85 + rng() * 0.5;
      this.col[j] = c.r * b; this.col[j + 1] = c.g * b; this.col[j + 2] = c.b * b;
      this.size[i] = 0.055 + Math.pow(rng(), 1.4) * 0.16;
      this.phase[i] = rng() * TAU;
      this.baseAlpha[i] = 0.62 + rng() * 0.38;
      this.alpha[i] = 0;
      this.delay[i] = rng() * 0.32;
      this.life[i] = 3.2 + rng() * 2.6;
    }
    this.age = 0;
    this.maxLife = 6.2;
    this.fade = 0;
    this.active = true;
    this.points.visible = true;
    this.positionAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;
  }

  fadeOut(seconds = 0.35) { if (this.active) this.fade = seconds; }

  update(dt, time) {
    if (!this.active) return;
    this.material.uniforms.uTime.value = time;
    this.age += dt;
    if (this.fade > 0) {
      this.fade -= dt;
      if (this.fade <= 0) { this.active = false; this.points.visible = false; return; }
    }
    const drag = Math.exp(-dt * 0.62);
    const count = this.count;
    const pos = this.pos, vel = this.vel;
    for (let i = 0; i < count; i += 1) {
      const la = this.age - this.delay[i];
      if (la < 0) { this.alpha[i] = 0; continue; }
      const j = i * 3;
      if (la <= this.life[i] && pos[j + 1] > 0.12) {
        vel[j] *= drag; vel[j + 2] *= drag;
        vel[j + 1] = Math.max(-3.6, vel[j + 1] - 2.8 * dt);
        pos[j] += vel[j] * dt;
        pos[j + 1] += vel[j + 1] * dt;
        pos[j + 2] += vel[j + 2] * dt;
        this.alpha[i] = this.baseAlpha[i]
          * clamp(la / 0.08, 0, 1)
          * clamp((this.life[i] - la) / 0.7, 0, 1)
          * clamp((pos[j + 1] - 0.1) / 0.35, 0, 1)
          * (this.fade > 0 ? clamp(this.fade / 0.35, 0, 1) : 1);
      } else {
        this.alpha[i] = 0;
      }
    }
    this.positionAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
    if (this.age > this.maxLife) { this.active = false; this.points.visible = false; }
  }
}

const FESTIVE_DUST_VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize, aPhase, aKind, aSpeed;
  uniform float uTime, uScale, uPixelRatio, uOpacity;
  varying vec3 vColor; varying float vAlpha, vKind;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.28 + aPhase * 1.7 + p.y * 0.55) * 0.20;
    p.y += sin(uTime * 0.42 + aPhase) * 0.10;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uScale * uPixelRatio / max(0.8, -mv.z), 1.0, 48.0);
    float tw = 0.58 + 0.42 * sin(uTime * (0.7 + fract(aPhase) * 1.5) + aPhase * 6.3);
    vColor = aColor; vAlpha = tw; vKind = aKind;
  }
`;
const FESTIVE_DUST_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uOpacity;
  varying vec3 vColor; varying float vAlpha, vKind;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0) discard;
    float dotShape = exp(-r * r * 7.0);
    float cross = exp(-abs(p.x) * 36.0 - p.y * p.y * 160.0)
      + exp(-abs(p.y) * 36.0 - p.x * p.x * 160.0);
    float shape = vKind > 0.5 ? cross * 1.15 + dotShape * 0.3 : dotShape;
    float a = clamp(shape, 0.0, 1.0) * vAlpha * uOpacity;
    if (a < 0.008) discard;
    gl_FragColor = vec4(vColor * (1.0 + dotShape * 0.35), a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * A rich, always-on field of gold / emerald / warm-white stardust. Most of it
 * sits low around the snowfield like the particle carpet in the reference,
 * with a lighter layer floating over the forest to re-light the night.
 */
export class FestiveDust {
  constructor(scene, { reduced = false } = {}) {
    this.count = reduced ? 900 : 2800;
    const count = this.count;
    const rng = mulberry32(311225);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const kind = new Float32Array(count);
    const speed = new Float32Array(count);
    const colors = ['#ffe3a0', '#ffd07c', '#fff4d8', '#ffe0b7', '#ffc2b8', '#b8ecd0', '#fff8e6'].map((h) => new THREE.Color(h));
    for (let i = 0; i < count; i += 1) {
      const a = rng() * TAU;
      const ground = i < count * 0.58;
      let r, y;
      if (ground) {
        r = 1.4 + Math.sqrt(rng()) * 9.5;
        y = 0.06 + Math.pow(rng(), 2.4) * 0.8;
      } else {
        r = 2.0 + Math.sqrt(rng()) * 14.0;
        y = 0.45 + Math.pow(rng(), 1.05) * 5.2;
      }
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * r * 0.72 - 0.8;
      const c = colors[Math.floor(rng() * colors.length)];
      const b = 0.82 + rng() * 0.6;
      col[i * 3] = c.r * b; col[i * 3 + 1] = c.g * b; col[i * 3 + 2] = c.b * b;
      const big = rng() < 0.09;
      size[i] = big ? 0.055 + rng() * 0.085 : 0.010 + rng() * 0.026;
      phase[i] = rng() * TAU;
      kind[i] = rng() < 0.22 ? 1 : 0;
      speed[i] = 0.4 + rng() * 1.4;
    }
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    this.geometry.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
    this.geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.5, 0), 30);
    this.material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: true, fog: false,
      blending: THREE.AdditiveBlending,
      vertexShader: FESTIVE_DUST_VERTEX, fragmentShader: FESTIVE_DUST_FRAGMENT,
      uniforms: { uTime: { value: 0 }, uScale: { value: 1000 }, uPixelRatio: { value: 1 }, uOpacity: { value: 1.0 } },
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.name = 'festive-stardust';
    this.points.frustumCulled = false;
    this.points.renderOrder = 7;
    scene.add(this.points);
  }

  setScale(scale, pixelRatio = 1) {
    this.material.uniforms.uScale.value = scale;
    this.material.uniforms.uPixelRatio.value = pixelRatio;
  }
}

const AMBIENT_FLAKE_VERTEX = /* glsl */ `
  attribute float aSize, aPhase, aSpeed;
  uniform float uTime, uScale, uPixelRatio, uOpacity;
  varying float vAlpha, vPhase;
  void main() {
    vec3 p = position;
    p.y = mod(p.y - uTime * aSpeed, 9.0);
    p.x += sin(uTime * 0.34 + aPhase) * 0.5;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uScale * uPixelRatio / max(0.8, -mv.z), 1.5, 70.0);
    vAlpha = uOpacity * (0.58 + 0.42 * sin(uTime * 0.7 + aPhase));
    vPhase = aPhase + uTime * 0.14;
  }
`;
const AMBIENT_FLAKE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform float uOpacity;
  varying float vAlpha, vPhase;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0) discard;
    float a = atan(p.y, p.x);
    float spokes = pow(abs(cos(a * 3.0 + vPhase)), 8.0);
    float core = exp(-r * r * 9.0);
    float flake = clamp(core * 0.62 + spokes * (1.0 - r) * 0.95, 0.0, 1.0);
    flake *= smoothstep(1.0, 0.84, r);
    float alpha = flake * vAlpha;
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(vec3(0.88, 0.95, 1.0) * (1.0 + core * 0.35), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Always-on six-armed snowflakes drifting through the forest, like the reference. */
export class AmbientSnowflakes {
  constructor(scene, { reduced = false } = {}) {
    this.count = reduced ? 22 : 58;
    const count = this.count;
    const rng = mulberry32(250726);
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const speed = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (rng() - 0.5) * 25;
      pos[i * 3 + 1] = rng() * 9.0;
      pos[i * 3 + 2] = (rng() - 0.5) * 17 - 1.0;
      size[i] = 0.06 + Math.pow(rng(), 1.6) * 0.11;
      phase[i] = rng() * TAU;
      speed[i] = 0.3 + rng() * 0.5;
    }
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    this.geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, 0), 30);
    this.material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: true, fog: false,
      blending: THREE.AdditiveBlending,
      vertexShader: AMBIENT_FLAKE_VERTEX, fragmentShader: AMBIENT_FLAKE_FRAGMENT,
      uniforms: { uTime: { value: 0 }, uScale: { value: 1000 }, uPixelRatio: { value: 1 }, uOpacity: { value: 0.9 } },
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.name = 'ambient-snowflakes';
    this.points.frustumCulled = false;
    this.points.renderOrder = 12;
    scene.add(this.points);
  }

  setScale(scale, pixelRatio = 1) {
    this.material.uniforms.uScale.value = scale;
    this.material.uniforms.uPixelRatio.value = pixelRatio;
  }
}
