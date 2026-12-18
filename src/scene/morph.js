import * as THREE from 'three';
import { clamp, easeInOutCubic, mulberry32 } from '../utils.js';

const TAU = Math.PI * 2;

/**
 * V7 · YU7 → 圣诞树 → 「圣诞快乐」的粒子变形。
 *
 * One Points cloud carries three pre-computed target poses:
 *   • car  — surface samples of the official YU7 mesh (desktop detail)
 *   • tree — a hero particle fir layered from the same recipe as the forest
 *   • text — “圣诞快乐” sampled from a handwritten canvas
 * A transition is a straightforward CPU interpolation over 15 k points, with
 * per-particle delay + a radial burst term for the (sin πt) mid-flight bulge.
 */
const TREE_HEIGHT = 5.4;
const TREE_RADIUS = 1.8;
const TREE_GREETING = '圣诞快乐';

// V9 · warm champagne starlight. The old emerald mist drowned the tree in
// mint; the reference is mostly honey gold / ivory with only a breath of
// olive-green in the deepest foliage.
const foliagePalette = ['#a36a21', '#c58a30', '#dba33e', '#edbd61', '#825a20', '#b98646', '#c7b261'].map((h) => new THREE.Color(h));
const fringePalette = ['#ffe4a1', '#fff4d4', '#ffda84', '#ffedc0'].map((h) => new THREE.Color(h));
const ribbonPalette = ['#fff0b9', '#ffdc90', '#fff7dc', '#ffc966', '#ffe7ab', '#ffeec4'].map((h) => new THREE.Color(h));
const ornamentPalette = ['#ff7361', '#ffc65e', '#fff0c8', '#ff9d5a', '#ff8d61', '#ffdd94'].map((h) => new THREE.Color(h));
const dustPalette = ['#ffe0a0', '#ffedc6', '#ffc68a', '#ffd491'].map((h) => new THREE.Color(h));
const starColor = new THREE.Color('#ffe6a0');
const carPalette = ['#fff1d0', '#ffe2a8', '#fffaf0', '#ffd6a6', '#ffdb92'].map((h) => new THREE.Color(h));
const textPalette = ['#fff6dd', '#ffe6ad', '#ffd688', '#fffdf6', '#ffd2b0', '#ffe9b3'].map((h) => new THREE.Color(h));

export const MORPH_VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize, aPhase, aKind;
  uniform float uTime, uScale, uPixelRatio, uOpacity, uSizeMul, uSway, uWishSpace;
  uniform vec3 uPulseOrigin;
  uniform float uPulseAge, uPulseStrength;
  varying vec3 vColor; varying float vAlpha, vKind, vSeed, vPulse;
  void main() {
    vec3 p = position;
    if (uSway > 0.00001) {
      p.x += sin(uTime * 0.9 + p.y * 1.6 + p.z * 0.3) * uSway;
      p.z += cos(uTime * 0.8 + p.y * 1.3 + p.x * 0.3) * uSway;
      p.y += sin(uTime * 1.15 + p.x * 1.7) * uSway * 0.35;
    }
    // V9 click pulse: a warm 3D wave travels out from where the tower was
    // tapped while the whole particle cloud gives a small elastic bounce.
    float clickWave = 0.0;
    if (uPulseStrength > 0.0001) {
      vec3 pd = p - uPulseOrigin;
      float pdLen = max(length(pd), 0.0001);
      float band = exp(-pow((pdLen - uPulseAge * 3.3) * 2.0, 2.0));
      float wave = band * exp(-uPulseAge * 1.35) * uPulseStrength;
      p += pd / pdLen * wave * 0.16;
      float jump = exp(-uPulseAge * 2.2) * sin(uPulseAge * 17.0) * uPulseStrength;
      p.y += jump * 0.085;
      p.xz *= 1.0 - jump * 0.045;
      clickWave = wave * 1.35 + max(jump, 0.0) * 0.45;
      vPulse = clickWave;
    } else {
      vPulse = 0.0;
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float rate = aKind > 2.5 ? 1.35 : (aKind > 0.5 ? 2.0 : 0.85);
    float tw = 0.55 + 0.45 * sin(uTime * rate + aPhase);
    float twSize = aKind > 0.5 ? (0.78 + 0.3 * tw) : 1.0;
    float sz = aSize * twSize * uSizeMul * uScale * uPixelRatio / max(0.9, -mv.z);
    gl_PointSize = clamp(sz, 0.0, 64.0);
    vColor = aColor; vKind = aKind; vSeed = fract(aPhase);
    vAlpha = (0.68 + 0.32 * tw) * uOpacity;
    // Clear a soft band in the fir, preserving the star and lowest branches.
    if (uWishSpace > 0.) {
      float y = gl_Position.y / gl_Position.w;
      vAlpha *= 1. - uWishSpace * (1. - smoothstep(.22, .46, abs(y + .05)));
    }
  }
`;

export const MORPH_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColor; varying float vAlpha, vKind, vSeed, vPulse;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0 || vAlpha < 0.004) discard;
    float soft = smoothstep(1.0, 0.08, r);
    float core = exp(-r * r * 20.0);
    float halo = exp(-r * r * 4.2) * 0.4;
    vec3 c; float a;
    if (vKind < 0.5) {
      a = soft * 0.62 * vAlpha;
      c = vColor * (0.68 + 0.46 * core) * (0.82 + 0.3 * vSeed);
    } else if (vKind < 1.5) {
      a = clamp(core * 1.25 + halo * 0.85, 0.0, 1.0) * vAlpha * 0.95;
      c = vColor * (1.25 + 1.55 * core);
    } else if (vKind < 2.5) {
      float cross = exp(-abs(p.x) * 65.0 - p.y * p.y * 140.0) + exp(-abs(p.y) * 65.0 - p.x * p.x * 140.0);
      a = clamp(cross * 1.35 + core * 0.55 + halo * 0.35, 0.0, 1.0) * vAlpha * 0.9;
      c = vColor * 1.6;
    } else {
      a = clamp(core * 1.15 + halo * 0.42, 0.0, 1.0) * vAlpha;
      c = vColor * (1.2 + 0.95 * core);
    }
    if (a < 0.006) discard;
    // Make the ripple read as warm light, not another cold/white glow.
    c *= 1.0 + vPulse * 1.15;
    c += vec3(0.42, 0.25, 0.1) * vPulse;
    gl_FragColor = vec4(c, a);
    gl_FragColor.rgb *= 1.34;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Sample `count` area-weighted points from the visible triangles below `root`
 * and return them in the morph group's local frame (origin at originY).
 * `root.updateMatrixWorld(true)` must have been called by the caller for the
 * pose that represents the parked YU7.
 */
export function sampleCarSurface(root, count, originY = 1.2) {
  const meshes = [];
  const visit = (object) => {
    if (!object.visible) return;
    if (object.isMesh) meshes.push(object);
    for (const child of object.children) visit(child);
  };
  // Do not gate on root.visible: the caller temporarily poses a hidden car.
  visit(root.children.length ? { visible: true, children: root.children } : root);

  const entries = [];
  let total = 0;
  for (const mesh of meshes) {
    const geometry = mesh.geometry;
    const attr = geometry?.attributes?.position;
    const index = geometry?.index;
    if (!attr || !index) continue;
    const pos = attr.array;
    const idx = index.array;
    const triCount = Math.floor(idx.length / 3);
    const cum = new Float64Array(triCount);
    let area = 0;
    for (let t = 0; t < triCount; t += 1) {
      const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3;
      const abx = pos[b] - pos[a], aby = pos[b + 1] - pos[a + 1], abz = pos[b + 2] - pos[a + 2];
      const acx = pos[c] - pos[a], acy = pos[c + 1] - pos[a + 1], acz = pos[c + 2] - pos[a + 2];
      const cx = aby * acz - abz * acy;
      const cy = abz * acx - abx * acz;
      const cz = abx * acy - aby * acx;
      area += Math.sqrt(cx * cx + cy * cy + cz * cz) * 0.5;
      cum[t] = area;
    }
    if (area > 0) {
      entries.push({ mesh, pos, idx, cum, area });
      total += area;
    }
  }
  if (!entries.length || total <= 0) return new Float32Array(count * 3);

  const meshCum = new Float64Array(entries.length);
  let acc = 0;
  for (let i = 0; i < entries.length; i += 1) { acc += entries[i].area; meshCum[i] = acc; }

  const rng = mulberry32(20261225);
  const out = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i += 1) {
    const r = rng() * total;
    let lo = 0, hi = meshCum.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (meshCum[mid] < r) lo = mid + 1; else hi = mid; }
    const entry = entries[lo];
    const r2 = rng() * entry.area;
    let l2 = 0, h2 = entry.cum.length - 1;
    while (l2 < h2) { const mid = (l2 + h2) >> 1; if (entry.cum[mid] < r2) l2 = mid + 1; else h2 = mid; }
    const a = entry.idx[l2 * 3] * 3, b = entry.idx[l2 * 3 + 1] * 3, c = entry.idx[l2 * 3 + 2] * 3;
    const s = Math.sqrt(rng());
    const u = rng();
    const wa = 1 - s, wb = s * (1 - u), wc = s * u;
    v.set(
      entry.pos[a] * wa + entry.pos[b] * wb + entry.pos[c] * wc,
      entry.pos[a + 1] * wa + entry.pos[b + 1] * wb + entry.pos[c + 1] * wc,
      entry.pos[a + 2] * wa + entry.pos[b + 2] * wb + entry.pos[c + 2] * wc,
    ).applyMatrix4(entry.mesh.matrixWorld);
    const j = i * 3;
    out[j] = v.x;
    out[j + 1] = v.y - originY;
    out[j + 2] = v.z;
  }
  return out;
}

export class CarTreeMorph {
  constructor(scene, { count = 15000, reduced = false, originY = 1.2 } = {}) {
    this.count = count;
    this.reduced = reduced;
    this.originY = originY;
    this.rng = mulberry32(12251225);
    this._glyphCache = null;
    this.billboard = null;
    this.active = false;
    this.progress = 0;
    this.elapsed = 0;
    this.duration = 1;
    this.burstMul = 1;
    this.hold = 0;
    this.swirl = 0;
    this.helix = 0;
    this.grow = false;
    this.targetName = 'car';
    this.hasTree = false;
    this.textReady = false;

    this.group = new THREE.Group();
    this.group.name = 'yu7-particle-morph';
    this.group.position.set(0, originY, 0);
    this.group.visible = false;
    scene.add(this.group);

    const n = count;
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.from = new Float32Array(n * 3);
    this.fromCol = new Float32Array(n * 3);
    this.car = new Float32Array(n * 3);
    this.carCol = new Float32Array(n * 3);
    this.tree = new Float32Array(n * 3);
    this.treeCol = new Float32Array(n * 3);
    this.text = new Float32Array(n * 3);
    this.textCol = new Float32Array(n * 3);
    this.size = new Float32Array(n);
    this.phase = new Float32Array(n);
    this.kind = new Float32Array(n);
    this.delay = new Float32Array(n);
    this.burstDir = new Float32Array(n * 3);
    this.burstAmp = new Float32Array(n);

    this.geometry = new THREE.BufferGeometry();
    this.positionAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.colorAttr = new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', this.positionAttr);
    this.geometry.setAttribute('aColor', this.colorAttr);
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(this.phase, 1));
    this.geometry.setAttribute('aKind', new THREE.BufferAttribute(this.kind, 1));
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 30);

    this.material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: true, fog: false,
      blending: THREE.AdditiveBlending, vertexShader: MORPH_VERTEX, fragmentShader: MORPH_FRAGMENT,
      uniforms: {
        uTime: { value: 0 }, uScale: { value: 2000 }, uPixelRatio: { value: 1 },
        uOpacity: { value: 1 }, uSizeMul: { value: 1 }, uSway: { value: 0 }, uWishSpace: { value: 0 },
        uPulseOrigin: { value: new THREE.Vector3() }, uPulseAge: { value: 10 }, uPulseStrength: { value: 0 },
      },
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 8;
    this.points.name = 'yu7-morph-particles';
    this.group.add(this.points);

    // Per-particle timing + burst vectors are shared by every transition.
    const rng = mulberry32(97991225);
    for (let i = 0; i < n; i += 1) {
      this.delay[i] = rng();
      const u = rng() * 2 - 1;
      const theta = rng() * TAU;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      const j = i * 3;
      this.burstDir[j] = s * Math.cos(theta);
      this.burstDir[j + 1] = u * 0.55 + 0.28;
      this.burstDir[j + 2] = s * Math.sin(theta);
      this.burstAmp[i] = 0.5 + rng() * 1.35;
    }
  }

  setScale(scale, pixelRatio = 1) {
    this.material.uniforms.uScale.value = scale;
    this.material.uniforms.uPixelRatio.value = pixelRatio;
  }

  setOpacity(v) { this.material.uniforms.uOpacity.value = v; }
  setSizeMul(v) { this.material.uniforms.uSizeMul.value = v; }

  /** Start the warm click ripple; `worldPoint` is in world space. */
  triggerPulse(worldPoint) {
    const u = this.material.uniforms;
    u.uPulseOrigin.value.copy(worldPoint);
    this.group.worldToLocal(u.uPulseOrigin.value);
    u.uPulseAge.value = 0;
    u.uPulseStrength.value = 1;
  }

  cancelPulse() {
    this.material.uniforms.uPulseAge.value = 10;
    this.material.uniforms.uPulseStrength.value = 0;
  }

  /** Copy the sampled car surface into the car pose and colour it. */
  setCarTargets(points, accent = null) {
    if (!points || points.length !== this.car.length) return;
    this.car.set(points);
    const rng = mulberry32(777333);
    for (let i = 0; i < this.count; i += 1) {
      const roll = rng();
      let color = carPalette[Math.floor(rng() * carPalette.length)];
      if (roll > 0.91) color = accent || carPalette[0];
      const b = 0.72 + rng() * 0.5;
      const j = i * 3;
      this.carCol[j] = color.r * b; this.carCol[j + 1] = color.g * b; this.carCol[j + 2] = color.b * b;
    }
  }

  /** Hero tree built from the same layered fir recipe as the background forest. */
  buildTree() {
    if (this.hasTree) return;
    this.hasTree = true;
    const n = this.count;
    const rng = mulberry32(11712025);
    const h = TREE_HEIGHT;
    const rBase = TREE_RADIUS;
    const tiers = 8;
    const base = -this.originY;
    const tree = this.tree; const col = this.treeCol;
    let i = 0;

    const pick = (arr) => arr[Math.floor(rng() * arr.length)];
    const put = (x, y, z, color, size, kind, bright = 1) => {
      if (i >= n) return;
      const j = i * 3;
      tree[j] = x; tree[j + 1] = base + y; tree[j + 2] = z;
      col[j] = color.r * bright; col[j + 1] = color.g * bright; col[j + 2] = color.b * bright;
      this.size[i] = size; this.kind[i] = kind; this.phase[i] = rng() * TAU;
      i += 1;
    };
    const radiusAt = (hn, angle) => {
      const taper = Math.pow(Math.max(0, 1 - hn), 0.9);
      const tierPos = hn * tiers;
      const local = tierPos - Math.floor(tierPos);
      const skirt = 0.8 + 0.2 * (1 - local);
      const wave = 1 + 0.045 * Math.sin(angle * 5 + hn * 20)
        + 0.025 * Math.sin(angle * 3 - hn * 11);
      return rBase * taper * skirt * wave;
    };

    // 1 · Volumetric emerald pine mist
    const foliageEnd = Math.round(n * 0.40);
    while (i < foliageEnd) {
      const hn = 0.035 + Math.pow(rng(), 0.78) * 0.9;
      const angle = rng() * TAU;
      const rad = radiusAt(hn, angle) * (0.16 + 0.84 * Math.sqrt(rng()));
      put(Math.cos(angle) * rad, 0.02 + hn * h * 0.95 + (rng() - 0.5) * h * 0.012,
        Math.sin(angle) * rad, pick(foliagePalette), 0.016 + rng() * 0.022, 0, 0.55 + rng() * 0.55);
    }

    // 2 · Frosted tier rims
    const rimEnd = Math.min(n, foliageEnd + Math.round(n * 0.2));
    while (i < rimEnd) {
      const tier = Math.floor(rng() * tiers);
      const local = Math.pow(rng(), 1.9) * 0.27;
      const hn = clamp((tier + local) / tiers, 0.02, 0.93);
      const angle = rng() * TAU;
      const rad = radiusAt(hn, angle) * (0.945 + rng() * 0.085);
      const glint = rng() < 0.13;
      put(Math.cos(angle) * rad, 0.02 + hn * h * 0.95 + (rng() - 0.5) * h * 0.014,
        Math.sin(angle) * rad, glint ? pick(ribbonPalette) : pick(fringePalette),
        glint ? 0.032 + rng() * 0.03 : 0.014 + rng() * 0.024, glint ? 2 : 0, 0.82 + rng() * 0.42);
    }

    // 3 · Four luminous garlands twisting up the tree
    const garlandEnd = Math.min(n, rimEnd + Math.round(n * 0.19));
    const garlandTarget = garlandEnd - i;
    const perArm = Math.max(1, Math.ceil(garlandTarget / 4));
    for (let arm = 0; arm < 4 && i < garlandEnd; arm += 1) {
      for (let j = 0; j < perArm && i < garlandEnd; j += 1) {
        const tt = clamp((j + rng()) / perArm, 0, 1);
        const hn = 0.07 + tt * 0.86;
        const angle = arm * TAU / 4 + hn * TAU * 1.16
          + 0.05 * Math.sin(hn * 22) + (rng() - 0.5) * 0.045;
        const rad = radiusAt(hn, angle) * (1.018 + (rng() - 0.5) * 0.05);
        put(Math.cos(angle) * rad, 0.02 + hn * h * 0.95 + (rng() - 0.5) * h * 0.017,
          Math.sin(angle) * rad, pick(ribbonPalette), 0.016 + rng() * 0.03, 3, 0.86 + rng() * 0.34);
      }
    }

    // 4 · Warm bulbs & glass ornaments
    const ornamentEnd = Math.min(n, garlandEnd + Math.round(n * 0.035));
    while (i < ornamentEnd) {
      const hn = 0.07 + Math.pow(rng(), 0.82) * 0.79;
      const angle = rng() * TAU;
      const rad = radiusAt(hn, angle) * (0.83 + rng() * 0.14);
      put(Math.cos(angle) * rad, 0.02 + hn * h * 0.95, Math.sin(angle) * rad,
        pick(ornamentPalette), 0.032 + rng() * 0.04, 1, 0.72 + rng() * 0.3);
    }

    // 5 · Four-point diamond glints
    const glintEnd = Math.min(n, ornamentEnd + Math.round(n * 0.04));
    while (i < glintEnd) {
      const hn = 0.045 + Math.pow(rng(), 0.9) * 0.86;
      const angle = rng() * TAU;
      const rad = radiusAt(hn, angle) * (0.88 + rng() * 0.16);
      put(Math.cos(angle) * rad, 0.02 + hn * h * 0.95, Math.sin(angle) * rad,
        pick(rng() < 0.35 ? fringePalette : ribbonPalette), 0.028 + rng() * 0.048, 2, 0.8 + rng() * 0.35);
    }

    // 6 · Base snow skirt + crown spire
    const skirtEnd = Math.min(n, glintEnd + Math.round(n * 0.02));
    while (i < skirtEnd) {
      const angle = rng() * TAU;
      const rad = radiusAt(rng() * 0.075, angle) * (0.82 + rng() * 0.48);
      put(Math.cos(angle) * rad, 0.012 + rng() * 0.08, Math.sin(angle) * rad,
        pick(fringePalette), 0.013 + rng() * 0.023, rng() < 0.1 ? 2 : 0, 0.7 + rng() * 0.4);
    }
    const crownEnd = Math.min(n, skirtEnd + Math.round(n * 0.025));
    while (i < crownEnd) {
      const hn = 0.86 + Math.pow(rng(), 0.72) * 0.13;
      const angle = rng() * TAU;
      const rad = radiusAt(hn, angle) * (0.28 + 0.72 * Math.sqrt(rng()));
      put(Math.cos(angle) * rad, 0.02 + hn * h * 0.95, Math.sin(angle) * rad,
        pick(rng() < 0.45 ? fringePalette : foliagePalette), 0.014 + rng() * 0.022,
        rng() < 0.12 ? 2 : 0, 0.72 + rng() * 0.35);
    }

    // 7 · A five-point starlight topper (still the same particle cloud)
    const starCount = Math.min(n - i, Math.round(n * 0.03));
    const starVertices = [];
    for (let k = 0; k < 10; k += 1) {
      const a = -Math.PI / 2 + k * Math.PI / 5;
      const rad = k % 2 === 0 ? 0.24 : 0.102;
      starVertices.push([Math.cos(a) * rad, Math.sin(a) * rad]);
    }
    const insideStar = (x, y) => {
      let inside = false;
      for (let a = 0, b = starVertices.length - 1; a < starVertices.length; b = a, a += 1) {
        const [xa, ya] = starVertices[a]; const [xb, yb] = starVertices[b];
        if ((ya > y) !== (yb > y)
          && x < (xb - xa) * (y - ya) / (yb - ya || 1e-9) + xa) inside = !inside;
      }
      return inside;
    };
    let starAdded = 0; let tries = 0;
    while (starAdded < starCount && tries < starCount * 80) {
      tries += 1;
      const sx = (rng() * 2 - 1) * 0.24;
      const sy = (rng() * 2 - 1) * 0.24;
      if (!insideStar(sx, sy)) continue;
      put(sx, h + 0.17 + sy, (rng() - 0.5) * 0.035, starColor,
        0.016 + rng() * 0.024, rng() < 0.3 ? 2 : 1, 1.0 + rng() * 0.4);
      starAdded += 1;
    }

    // 8 · Loose stardust outside the silhouette, then fill any rounding rest
    const dustCount = Math.round(n * 0.055);
    for (let k = 0; k < dustCount && i < n; k += 1) {
      const a = rng() * TAU;
      const rad = rBase * (1.0 + rng() * 1.25);
      put(Math.cos(a) * rad, 0.16 + rng() * h * 1.04, Math.sin(a) * rad,
        pick(dustPalette), 0.024 + rng() * 0.04, rng() < 0.2 ? 2 : 0, 0.62 + rng() * 0.35);
    }
    while (i < n) {
      const a = rng() * TAU;
      const rad = rBase * (0.9 + rng() * 1.15);
      put(Math.cos(a) * rad, 0.16 + rng() * h * 1.04, Math.sin(a) * rad,
        pick(dustPalette), 0.022 + rng() * 0.036, rng() < 0.2 ? 2 : 0, 0.62 + rng() * 0.35);
    }
  }

  /** Create the “圣诞快乐” glyph point cache (once). */
  _ensureGlyphs() {
    if (this._glyphCache) return this._glyphCache;
    const canvas = document.createElement('canvas');
    canvas.width = 1500; canvas.height = 520;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '400 250px "Ma Shan Zheng", "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(TREE_GREETING, canvas.width / 2, canvas.height / 2);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const xs = []; const ys = [];
    let minX = canvas.width, minY = canvas.height, maxX = 0, maxY = 0;
    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = 0; x < canvas.width; x += 2) {
        if (data[(y * canvas.width + x) * 4 + 3] > 80) {
          xs.push(x); ys.push(y);
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
    this._glyphCache = {
      xs: Float32Array.from(xs), ys: Float32Array.from(ys),
      minX, minY, maxX, maxY, width: maxX - minX + 2, height: maxY - minY + 2,
    };
    return this._glyphCache;
  }

  /**
   * Rebuild the text pose for the current camera. Local X/Y follow the camera
   * right/up axes once the group is billboarded; the composition is fit to
   * the live viewport so it reads on both desktop and a phone.
   */
  buildText(camera) {
    const g = this._ensureGlyphs();
    const n = this.count;
    const rng = mulberry32(991225);
    const dist = camera.position.distanceTo(this.group.position);
    const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
    const aspect = camera.aspect || 1;
    const viewW = viewH * aspect;
    const widthWorld = viewW * (aspect < 0.8 ? 0.84 : 0.70);
    const s = widthWorld / g.width;
    const cx = (g.minX + g.maxX) / 2;
    const cy = (g.minY + g.maxY) / 2;
    const yShift = -0.14;
    for (let i = 0; i < n; i += 1) {
      const k = Math.floor(rng() * g.xs.length);
      const jx = (rng() - 0.5) * 1.8;
      const jy = (rng() - 0.5) * 1.8;
      const j = i * 3;
      this.text[j] = (g.xs[k] + jx - cx) * s;
      this.text[j + 1] = (cy - (g.ys[k] + jy)) * s + yShift;
      this.text[j + 2] = (rng() - 0.5) * 0.03;
      const c = textPalette[Math.floor(rng() * textPalette.length)];
      const b = 0.85 + rng() * 0.45;
      this.textCol[j] = c.r * b; this.textCol[j + 1] = c.g * b; this.textCol[j + 2] = c.b * b;
    }
    this.textReady = true;
  }

  /** Put the cloud back on the car pose (before the first transition). */
  snapToCar() {
    this.pos.set(this.car);
    this.col.set(this.carCol);
    this.positionAttr.needsUpdate = true;
    this.colorAttr.needsUpdate = true;
    this.active = false; this.progress = 0; this.elapsed = 0;
    this.targetName = 'car';
    this.billboard = null;
    this.group.quaternion.identity();
    this.group.visible = true;
  }

  /** Bake the current group orientation into every point (no visible jump). */
  bakeOrientation() {
    const q = this.group.quaternion;
    if (Math.abs(Math.abs(q.w) - 1) < 1e-6) { this.group.quaternion.identity(); return; }
    const rot = q.clone();
    const v = new THREE.Vector3();
    for (let i = 0; i < this.count; i += 1) {
      const j = i * 3;
      v.fromArray(this.pos, j).applyQuaternion(rot).toArray(this.pos, j);
    }
    this.group.quaternion.identity();
    this.positionAttr.needsUpdate = true;
  }

  /** Rotate the local frame back to world-identity without moving any point. */
  resetOrientation() {
    if (!this.billboard) return;
    const rot = this.group.quaternion.clone();
    const v = new THREE.Vector3();
    for (let i = 0; i < this.count; i += 1) {
      const j = i * 3;
      v.fromArray(this.pos, j).applyQuaternion(rot).toArray(this.pos, j);
    }
    this.group.quaternion.identity();
    this.billboard = null;
    this.positionAttr.needsUpdate = true;
  }

  begin(name, {
    duration = 1.5, burst = 1, billboardCamera = null, hold = 0, swirl = 0,
    helix = 0, grow = false,
  } = {}) {
    this.targetName = name;
    this.from.set(this.pos);
    this.fromCol.set(this.col);
    this.target = name === 'car' ? this.car : name === 'tree' ? this.tree : this.text;
    this.targetCol = name === 'car' ? this.carCol : name === 'tree' ? this.treeCol : this.textCol;
    this.duration = duration;
    this.elapsed = 0;
    this.progress = 0;
    this.burstMul = burst;
    this.hold = hold;
    this.swirl = swirl;
    this.helix = helix;
    this.grow = grow;
    this.active = true;
    this.billboard = billboardCamera;
    if (billboardCamera) this.group.quaternion.copy(billboardCamera.quaternion);
    this.group.visible = true;
  }

  hide() { this.group.visible = false; }

  /**
   * Advance the active tween. Returns true when a transition just completed.
   * `time` drives the twinkle; the stage calls this every frame.
   */
  update(dt, time, camera) {
    const pulseU = this.material.uniforms;
    if (pulseU.uPulseStrength.value > 0.0001) {
      pulseU.uPulseAge.value += dt;
      if (pulseU.uPulseAge.value > 2.8) pulseU.uPulseStrength.value = 0;
    }
    pulseU.uTime.value = time;
    if (this.billboard && camera) this.group.quaternion.copy(camera.quaternion);
    if (!this.active) return false;
    this.elapsed += dt;
    const e = clamp(this.elapsed / Math.max(0.01, this.duration), 0, 1);
    const motion = clamp((e - this.hold) / Math.max(0.001, 1 - this.hold), 0, 1);
    const n = this.count;
    const target = this.target; const targetCol = this.targetCol;
    const from = this.from; const fromCol = this.fromCol;
    const pos = this.pos; const col = this.col;
    const dir = this.burstDir; const amp = this.burstAmp; const delay = this.delay;
    const growing = this.grow && this.targetName === 'tree';
    for (let i = 0; i < n; i += 1) {
      const j = i * 3;
      // V10 · tree growth is a bottom-up helix: low particles leave first and
      // every particle winds around the trunk on its way up.
      const h = growing ? clamp((target[j + 1] + this.originY) / TREE_HEIGHT, 0, 1) : 0;
      let q;
      if (growing) {
        // Bottom tiers start immediately and finish by motion 0.62; the crown
        // starts at 0.5 and closes last, so the fir visibly climbs upward.
        const start = h * 0.5 + delay[i] * 0.04;
        const end = 0.62 + h * 0.38;
        q = clamp((motion - start) / Math.max(0.001, end - start), 0, 1);
      } else {
        const delayScaled = delay[i] * 0.26;
        q = clamp((motion - delayScaled) / Math.max(0.001, 1 - delayScaled), 0, 1);
      }
      const ee = easeInOutCubic(q);
      const pulse = Math.sin(Math.PI * q) * amp[i] * this.burstMul;
      if (growing && this.helix > 0) {
        const fx = from[j], fz = from[j + 2];
        const tx = target[j], tz = target[j + 2];
        const fr = Math.hypot(fx, fz), tr = Math.hypot(tx, tz);
        const a0 = Math.atan2(fz, fx), a1 = Math.atan2(tz, tx);
        let da = a1 - a0;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        const turns = (0.34 + 0.82 * h) * this.helix;
        const ang = a0 + (da + turns * TAU) * ee;
        const rad = fr + (tr - fr) * ee;
        pos[j] = Math.cos(ang) * rad + dir[j] * pulse;
        pos[j + 1] = from[j + 1] + (target[j + 1] - from[j + 1]) * ee + dir[j + 1] * pulse
          + Math.sin(Math.PI * q) * (0.16 + 0.1 * h) * this.helix;
        pos[j + 2] = Math.sin(ang) * rad + dir[j + 2] * pulse;
      } else {
        pos[j] = from[j] + (target[j] - from[j]) * ee + dir[j] * pulse;
        pos[j + 1] = from[j + 1] + (target[j + 1] - from[j + 1]) * ee + dir[j + 1] * pulse;
        pos[j + 2] = from[j + 2] + (target[j + 2] - from[j + 2]) * ee + dir[j + 2] * pulse;
      }
      if (!growing && this.swirl) {
        const ang = Math.sin(Math.PI * q) * this.swirl;
        const c = Math.cos(ang), s = Math.sin(ang);
        const px = pos[j], pz = pos[j + 2];
        pos[j] = px * c - pz * s;
        pos[j + 2] = px * s + pz * c;
      }
      col[j] = fromCol[j] + (targetCol[j] - fromCol[j]) * ee;
      col[j + 1] = fromCol[j + 1] + (targetCol[j + 1] - fromCol[j + 1]) * ee;
      col[j + 2] = fromCol[j + 2] + (targetCol[j + 2] - fromCol[j + 2]) * ee;
    }
    this.positionAttr.needsUpdate = true;
    this.colorAttr.needsUpdate = true;
    this.progress = e;
    if (e >= 1) {
      pos.set(target); col.set(targetCol);
      this.positionAttr.needsUpdate = true; this.colorAttr.needsUpdate = true;
      this.active = false;
      this.elapsed = this.duration;
      return true;
    }
    return false;
  }
}

/**
 * V7.1 · 留在树上的「圣诞快乐」
 *
 * A second, independent 3D point cloud. It is born from points in the middle
 * band of the hero tree, blooms into the four glyphs in the current camera
 * plane, and then simply stays in world space — no billboarding, so dragging
 * the camera reveals its real depth (as in the reference shot).
 */
export class TextMorph {
  constructor(scene, { count = 9000 } = {}) {
    this.wish = TREE_GREETING;
    this.count = count;
    this.group = new THREE.Group();
    this.group.name = 'christmas-wish-text';
    scene.add(this.group);

    const n = count;
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.from = new Float32Array(n * 3);
    this.fromCol = new Float32Array(n * 3);
    this.target = new Float32Array(n * 3);
    this.targetCol = new Float32Array(n * 3);
    this.carWorld = new Float32Array(n * 3);
    this.carWorldCol = new Float32Array(n * 3);
    this.size = new Float32Array(n);
    this.phase = new Float32Array(n);
    this.kind = new Float32Array(n);
    this.delay = new Float32Array(n);
    this.burstDir = new Float32Array(n * 3);
    this.burstAmp = new Float32Array(n);

    this.geometry = new THREE.BufferGeometry();
    this.positionAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.colorAttr = new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', this.positionAttr);
    this.geometry.setAttribute('aColor', this.colorAttr);
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(this.phase, 1));
    this.geometry.setAttribute('aKind', new THREE.BufferAttribute(this.kind, 1));
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.5, 0), 30);

    this.material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: true, fog: false,
      blending: THREE.AdditiveBlending, vertexShader: MORPH_VERTEX, fragmentShader: MORPH_FRAGMENT,
      uniforms: {
        uTime: { value: 0 }, uScale: { value: 2000 }, uPixelRatio: { value: 1 },
        uOpacity: { value: 1 }, uSizeMul: { value: 1.14 }, uSway: { value: 0 }, uWishSpace: { value: 0 },
        uPulseOrigin: { value: new THREE.Vector3() }, uPulseAge: { value: 10 }, uPulseStrength: { value: 0 },
      },
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 9;
    this.points.name = 'christmas-wish-particles';
    this.points.visible = false;
    this.group.add(this.points);

    this.active = false;
    this.progress = 0;
    this.elapsed = 0;
    this.duration = 1;
    this.burstMul = 1;
    this._glyphCache = null;

    const rng = mulberry32(55331125);
    for (let i = 0; i < n; i += 1) {
      const roll = rng();
      if (roll < 0.2) { this.kind[i] = 2; this.size[i] = 0.026 + rng() * 0.03; }
      else if (roll < 0.62) { this.kind[i] = 1; this.size[i] = 0.025 + rng() * 0.03; }
      else { this.kind[i] = 0; this.size[i] = 0.022 + rng() * 0.026; }
      this.phase[i] = rng() * TAU;
      this.delay[i] = rng();
      const u = rng() * 2 - 1;
      const th = rng() * TAU;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      const j = i * 3;
      this.burstDir[j] = s * Math.cos(th);
      this.burstDir[j + 1] = u * 0.5 + 0.25;
      this.burstDir[j + 2] = s * Math.sin(th);
      this.burstAmp[i] = 0.22 + rng() * 0.62;
    }
  }

  setScale(scale, pixelRatio = 1) {
    this.material.uniforms.uScale.value = scale;
    this.material.uniforms.uPixelRatio.value = pixelRatio;
  }

  triggerPulse(worldPoint) {
    const u = this.material.uniforms;
    u.uPulseOrigin.value.copy(worldPoint);
    u.uPulseAge.value = 0;
    u.uPulseStrength.value = 1;
  }

  cancelPulse() {
    this.material.uniforms.uPulseAge.value = 10;
    this.material.uniforms.uPulseStrength.value = 0;
  }

  hide() {
    this.active = false;
    this.points.visible = false;
  }

  setNickname(nickname) {
    this.nickname = nickname;
    this._glyphCache = null;
  }

  _ensureGlyphs() {
    if (this._glyphCache) return this._glyphCache;
    const canvas = document.createElement('canvas');
    canvas.width = 1500; canvas.height = 520;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '400 250px "Ma Shan Zheng", "Noto Serif SC", "Songti SC", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.wish, canvas.width / 2, this.nickname ? 334 : 260);
    if (this.nickname) {
      // Keep long names within the four-character dedication.
      ctx.font = '600 132px "Noto Serif SC", "PingFang SC", sans-serif';
      ctx.fillText(this.nickname, canvas.width / 2, 94, 820);
    }
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const xs = []; const ys = [];
    let minX = canvas.width, minY = canvas.height, maxX = 0, maxY = 0;
    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = 0; x < canvas.width; x += 2) {
        if (data[(y * canvas.width + x) * 4 + 3] > 80) {
          xs.push(x); ys.push(y);
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
    this._glyphCache = {
      xs: Float32Array.from(xs), ys: Float32Array.from(ys),
      minX, minY, maxX, maxY, width: maxX - minX + 2, height: maxY - minY + 2,
    };
    return this._glyphCache;
  }

  /**
   * Grow the wish out of the middle of the tree. `tree`/`treeCol` are the hero
   * tree's local arrays (add originY for world Y); `camera` supplies the 3D
   * plane orientation at the moment of birth — after that it never re-orients.
   */
  startFromTree({ camera, tree, treeCol, originY, duration = 1.55, burst = 0.9 }) {
    const g = this._ensureGlyphs();
    const n = this.count;
    const rng = mulberry32(981225);
    const q = camera.quaternion;
    const center = new THREE.Vector3(0, 2.55, 0);
    const towardCamera = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    center.addScaledVector(towardCamera, 0.42);

    const dist = camera.position.distanceTo(center);
    const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
    const viewW = viewH * (camera.aspect || 1);
    const worldW = viewW * ((camera.aspect || 1) < 0.8 ? 0.56 : 0.44);
    const scale = worldW / g.width;
    const cx = (g.minX + g.maxX) / 2;
    const cy = (g.minY + g.maxY) / 2;

    // Seed candidates: the middle band of the hero tree only.
    const treeCount = tree.length / 3;
    const candidates = [];
    for (let i = 0; i < treeCount; i += 1) {
      const wy = tree[i * 3 + 1] + originY;
      if (wy > 1.35 && wy < 3.9) candidates.push(i);
    }
    if (!candidates.length) candidates.push(0);
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i += 1) {
      const j = i * 3;
      const k = Math.floor(rng() * g.xs.length);
      const jx = (rng() - 0.5) * 1.7;
      const jy = (rng() - 0.5) * 1.7;
      const lx = (g.xs[k] + jx - cx) * scale;
      const ly = (cy - (g.ys[k] + jy)) * scale;
      // Real depth — the glyphs are a 3D spray, not a camera-facing card.
      const lz = (rng() - 0.5) * 0.26 + 0.045 * Math.sin(lx * 1.7 + ly * 2.2);
      v.set(lx, ly, lz).applyQuaternion(q).add(center);
      this.target[j] = v.x; this.target[j + 1] = v.y; this.target[j + 2] = v.z;
      const c = textPalette[Math.floor(rng() * textPalette.length)];
      const b = 0.9 + rng() * 0.55;
      this.targetCol[j] = c.r * b; this.targetCol[j + 1] = c.g * b; this.targetCol[j + 2] = c.b * b;

      const si = candidates[Math.floor(rng() * candidates.length)];
      this.pos[j] = tree[si * 3]; this.pos[j + 1] = tree[si * 3 + 1] + originY; this.pos[j + 2] = tree[si * 3 + 2];
      this.col[j] = treeCol[si * 3]; this.col[j + 1] = treeCol[si * 3 + 1]; this.col[j + 2] = treeCol[si * 3 + 2];
    }
    this.from.set(this.pos);
    this.fromCol.set(this.col);
    this.active = true;
    this.elapsed = 0;
    this.duration = duration;
    this.burstMul = burst;
    this.progress = 0;
    this.points.visible = true;
    this.positionAttr.needsUpdate = true;
    this.colorAttr.needsUpdate = true;
  }

  /** On the way back, the text particles also stream into the parked car. */
  beginToCar({ car, carCol, originY, duration = 2.4, burst = 0.5 }) {
    const n = this.count;
    const mainCount = car.length / 3;
    const rng = mulberry32(749925);
    for (let i = 0; i < n; i += 1) {
      const k = Math.floor(rng() * mainCount);
      const j = i * 3, s = k * 3;
      this.carWorld[j] = car[s]; this.carWorld[j + 1] = car[s + 1] + originY; this.carWorld[j + 2] = car[s + 2];
      this.carWorldCol[j] = carCol[s]; this.carWorldCol[j + 1] = carCol[s + 1]; this.carWorldCol[j + 2] = carCol[s + 2];
    }
    this.from.set(this.pos);
    this.fromCol.set(this.col);
    this.target = this.carWorld;
    this.targetCol = this.carWorldCol;
    this.active = true;
    this.elapsed = 0;
    this.duration = duration;
    this.burstMul = burst;
    this.progress = 0;
    this.points.visible = true;
    this.positionAttr.needsUpdate = true;
    this.colorAttr.needsUpdate = true;
  }

  update(dt, time) {
    const pulseU = this.material.uniforms;
    if (pulseU.uPulseStrength.value > 0.0001) {
      pulseU.uPulseAge.value += dt;
      if (pulseU.uPulseAge.value > 2.8) pulseU.uPulseStrength.value = 0;
    }
    pulseU.uTime.value = time;
    if (!this.active) return false;
    this.elapsed += dt;
    const e = clamp(this.elapsed / Math.max(0.01, this.duration), 0, 1);
    const n = this.count;
    const pos = this.pos, col = this.col;
    const from = this.from, fromCol = this.fromCol;
    const target = this.target, targetCol = this.targetCol;
    const dir = this.burstDir, amp = this.burstAmp, delay = this.delay;
    for (let i = 0; i < n; i += 1) {
      const delayScaled = delay[i] * 0.28;
      const q = clamp((e - delayScaled) / Math.max(0.001, 1 - delayScaled), 0, 1);
      const ee = easeInOutCubic(q);
      const pulse = Math.sin(Math.PI * q) * amp[i] * this.burstMul;
      const j = i * 3;
      pos[j] = from[j] + (target[j] - from[j]) * ee + dir[j] * pulse;
      pos[j + 1] = from[j + 1] + (target[j + 1] - from[j + 1]) * ee + dir[j + 1] * pulse;
      pos[j + 2] = from[j + 2] + (target[j + 2] - from[j + 2]) * ee + dir[j + 2] * pulse;
      col[j] = fromCol[j] + (targetCol[j] - fromCol[j]) * ee;
      col[j + 1] = fromCol[j + 1] + (targetCol[j + 1] - fromCol[j + 1]) * ee;
      col[j + 2] = fromCol[j + 2] + (targetCol[j + 2] - fromCol[j + 2]) * ee;
    }
    this.positionAttr.needsUpdate = true;
    this.colorAttr.needsUpdate = true;
    this.progress = e;
    if (e >= 1) {
      pos.set(target); col.set(targetCol);
      this.positionAttr.needsUpdate = true; this.colorAttr.needsUpdate = true;
      this.active = false;
      this.elapsed = this.duration;
      return true;
    }
    return false;
  }
}
