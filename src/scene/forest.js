import * as THREE from 'three';
import { clamp, easeOutCubic, mulberry32, smoothstep } from '../utils.js';
import { createStarTexture, createGlowTexture } from './textures.js';

const TAU = Math.PI * 2;

/**
 * A starry fir forest. Heights are deliberately uneven: tall hero trees in the
 * back, smaller ones stepping forward, plus a few seedlings in the snow. The
 * old layout made the middle trees almost the same height, which flattened the
 * skyline behind the car.
 */
const TREE_LAYOUT = [
  { x: -2.93, z: -1.11, h: 1.45, r: 0.64, delay: 1.18, tone: 2 },
  { x: -0.74, z: -4.58, h: 3.25, r: 1.06, delay: 0.24, tone: 1 },
  { x: 1.83, z: -6.95, h: 3.75, r: 1.19, delay: 0.00, tone: 0 },
  { x: 4.10, z: -7.52, h: 2.15, r: 0.82, delay: 0.62, tone: 2 },
  { x: 6.47, z: -6.57, h: 2.85, r: 0.96, delay: 0.34, tone: 0 },
  { x: 6.72, z: -4.22, h: 3.82, r: 1.15, delay: 0.10, tone: 1 },
  { x: 5.76, z: -1.66, h: 1.90, r: 0.76, delay: 0.88, tone: 2 },
  { x: 3.39, z: 0.91, h: 3.05, r: 0.96, delay: 0.50, tone: 0 },
  { x: 1.25, z: 2.60, h: 1.20, r: 0.58, delay: 1.32, tone: 1 },
].map((t) => ({ ...t, x: -t.x }));

const PALETTES = [
  {
    // V9 · honey champagne — warm ivory / gold, a breath of olive-sage left.
    foliage: ['#9d702d', '#b48535', '#c99a44', '#dcb05b', '#7c5a25', '#b09c57', '#cfd08a'],
    fringe: ['#fff1cc', '#fff9e8', '#ffe3ac', '#fff7e0'],
    ribbon: ['#fff5dc', '#ffe2a6', '#fffaf0', '#ffd08a', '#ffe8bb', '#fff0cf'],
    ornament: ['#ff6b5a', '#ffd27a', '#fff2d8', '#ffb067', '#ff8d61', '#ffe7b2'],
    dust: ['#ffe3a8', '#fff4d7', '#ffd0a2', '#ffcf9c'],
    star: '#ffeeb8',
  },
  {
    // rose gold — peach / blush highlights.
    foliage: ['#946744', '#ae7a4e', '#c5905d', '#dcab78', '#7a5334', '#c28d6e', '#e2b590'],
    fringe: ['#fff4e4', '#ffe6d1', '#fffaf3', '#ffdcc2'],
    ribbon: ['#fff7e9', '#ffe3b7', '#ffd2aa', '#fffdf3', '#ffd4b4', '#ffe7c8'],
    ornament: ['#ff6a62', '#ffd58c', '#fff3dc', '#ff9e79', '#ffb8a6', '#ffbf8f'],
    dust: ['#ffe6b5', '#fff4da', '#ffd1b0', '#ffbcb4'],
    star: '#ffe9c0',
  },
  {
    // honey & sage — old gold with pale olive-green dust.
    foliage: ['#7d6a32', '#9c8538', '#b89e47', '#d4b961', '#68561f', '#8d9151', '#b2c287'],
    fringe: ['#fff2cf', '#fff9e7', '#ffe6ad', '#f7f5dc'],
    ribbon: ['#fff5df', '#ffe4ac', '#fffbf0', '#ffda99', '#ffebbe', '#fff1d6'],
    ornament: ['#ff6c55', '#ffd582', '#fff2df', '#ffb06e', '#ff9869', '#ffe9b4'],
    dust: ['#ffe4a9', '#fff4d8', '#ffd3a0', '#ffe0bf'],
    star: '#ffedb7',
  },
];

const vertexShader = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize, aPhase, aThreshold, aKind;
  uniform float uTime, uProgress, uScale, uPixelRatio, uDim;
  varying vec3 vColor; varying float vAlpha, vKind, vSeed;
  void main() {
    float t = clamp((uProgress - aThreshold) / 0.2, 0.0, 1.0);
    float grow = 1.0 - pow(1.0 - t, 3.0);
    vec3 p = position;
    p.xz *= mix(0.10, 1.0, grow);
    p.y *= mix(0.28, 1.0, grow);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float rate = aKind > 2.5 ? 1.35 : (aKind > 0.5 ? 2.0 : 0.85);
    float tw = 0.55 + 0.45 * sin(uTime * rate + aPhase);
    float growSize = mix(0.4, 1.0, grow);
    float twSize = aKind > 0.5 ? (0.78 + 0.3 * tw) : 1.0;
    float sz = aSize * growSize * twSize * uScale * uPixelRatio / max(0.9, -mv.z);
    gl_PointSize = t > 0.0001 ? clamp(sz, 0.0, 64.0) : 0.0;
    vColor = aColor; vKind = aKind; vSeed = fract(aPhase);
    vAlpha = t > 0.0001 ? grow * uDim : 0.0;
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  varying vec3 vColor; varying float vAlpha, vKind, vSeed;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0 || vAlpha < 0.004) discard;
    float soft = smoothstep(1.0, 0.08, r);
    float core = exp(-r * r * 20.0);
    float halo = exp(-r * r * 4.2) * 0.4;
    vec3 c; float a;
    if (vKind < 0.5) {
      // Soft pine-needle bokeh.
      a = soft * 0.62 * vAlpha;
      c = vColor * (0.68 + 0.46 * core) * (0.82 + 0.3 * vSeed);
    } else if (vKind < 1.5) {
      // Warm bulbs & glass ornaments.
      a = clamp(core * 1.25 + halo * 0.85, 0.0, 1.0) * vAlpha * 0.95;
      c = vColor * (1.25 + 1.55 * core);
    } else if (vKind < 2.5) {
      // Four-point diamond glints.
      float cross = exp(-abs(p.x) * 65.0 - p.y * p.y * 140.0) + exp(-abs(p.y) * 65.0 - p.x * p.x * 140.0);
      a = clamp(cross * 1.35 + core * 0.55 + halo * 0.35, 0.0, 1.0) * vAlpha * 0.9;
      c = vColor * 1.6;
    } else {
      // Spiral garland: tight luminous ribbon dust.
      a = clamp(core * 1.15 + halo * 0.42, 0.0, 1.0) * vAlpha;
      c = vColor * (1.2 + 0.95 * core);
    }
    if (a < 0.006) discard;
    gl_FragColor = vec4(c, a);
    gl_FragColor.rgb *= 1.34;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class TreeForest {
  constructor(scene, { reduced = false } = {}) {
    this.scene = scene;
    this.reduced = reduced;
    this.group = new THREE.Group();
    this.group.name = 'christmas-forest';
    scene.add(this.group);
    this.trees = [];
    this.materials = [];
    this.onTreeLit = null;
    this.rng = mulberry32(20251225);
    this.starTexture = createStarTexture(256);
    this.glowTexture = createGlowTexture(128);
    this.totalPoints = 0;
    this._build();
    this.reset();
  }

  _build() {
    const rng = this.rng;
    const density = this.reduced ? 0.5 : 1;

    TREE_LAYOUT.forEach((cfg, index) => {
      const palette = PALETTES[cfg.tone % PALETTES.length];
      const foliageColors = palette.foliage.map((h) => new THREE.Color(h));
      const fringeColors = palette.fringe.map((h) => new THREE.Color(h));
      const ribbonColors = palette.ribbon.map((h) => new THREE.Color(h));
      const ornamentColors = palette.ornament.map((h) => new THREE.Color(h));
      const dustColors = palette.dust.map((h) => new THREE.Color(h));

      const h = cfg.h;
      const rBase = cfg.r;
      const phase = index * 1.73;
      const tree = {
        ...cfg, h, r: rBase, index, group: null, points: null, material: null,
        star: null, starHalo: null, ground: null, prevRaw: 0, lit: false,
        starPhase: rng() * TAU,
      };

      const treeGroup = new THREE.Group();
      treeGroup.position.set(cfg.x, 0, cfg.z);
      treeGroup.name = `particle-tree-${index}`;
      this.group.add(treeGroup);
      tree.group = treeGroup;

      const positions = [], colors = [], sizes = [], phases = [], thresholds = [], kinds = [];
      const add = (x, y, z, color, size, kind, bright = 1) => {
        positions.push(x, y, z);
        colors.push(color.r * bright, color.g * bright, color.b * bright);
        sizes.push(size); phases.push(rng() * TAU); kinds.push(kind);
        // Keep the last thresholds below 0.8: the vertex shader needs another
        // 0.2 of progress to finish a glyph, so the old 0.97 clamp meant the
        // top of every tree never fully grew (a flat, cut-off crown).
        thresholds.push(clamp((y / h) * 0.8, 0.02, 0.8));
      };

      // A continuous cone with soft tiered skirts: every tier flares out at its
      // base, then narrows up into the next one. An angular wobble keeps the
      // silhouette from looking like a perfect mathematical cone.
      const tierCount = clamp(Math.round(5.5 + h * 0.7 + (index % 3) * 0.35), 6, 10);
      const radiusAt = (hn, angle) => {
        const taper = Math.pow(Math.max(0, 1 - hn), 0.9);
        const tierPos = hn * tierCount;
        const local = tierPos - Math.floor(tierPos);
        const skirt = 0.8 + 0.2 * (1 - local);
        const wave = 1
          + 0.045 * Math.sin(angle * 5 + hn * 20 + phase)
          + 0.025 * Math.sin(angle * 3 - hn * 11 + phase * 0.6);
        return rBase * taper * skirt * wave;
      };

      const sizeFactor = Math.max(0.14, Math.pow(h / 3.2, 1.45) * Math.sqrt(rBase / 1.1));
      const count = (base) => Math.max(1, Math.round(base * sizeFactor * density));
      const pick = (arr) => arr[Math.floor(rng() * arr.length)];

      // 1 · Volumetric pine mist: tiny emerald lights filling the cone.
      const foliageCount = count(1750);
      for (let i = 0; i < foliageCount; i += 1) {
        const hn = 0.035 + Math.pow(rng(), 0.78) * 0.9;
        const angle = rng() * TAU;
        const rad = radiusAt(hn, angle) * (0.16 + 0.84 * Math.sqrt(rng()));
        add(
          Math.cos(angle) * rad,
          0.02 + hn * h * 0.95 + (rng() - 0.5) * h * 0.012,
          Math.sin(angle) * rad,
          pick(foliageColors), 0.017 + rng() * 0.021, 0, 0.55 + rng() * 0.6,
        );
      }

      // The tapering crown. Without this little spire the last tier ends in a
      // flat white ring and the star topper looks detached from the tree.
      const crownCount = count(85);
      for (let i = 0; i < crownCount; i += 1) {
        const hn = 0.86 + Math.pow(rng(), 0.72) * 0.13;
        const angle = rng() * TAU;
        const rad = radiusAt(hn, angle) * (0.28 + 0.72 * Math.sqrt(rng()));
        add(
          Math.cos(angle) * rad,
          0.02 + hn * h * 0.95,
          Math.sin(angle) * rad,
          pick(rng() < 0.45 ? fringeColors : foliageColors),
          0.014 + rng() * 0.022, rng() < 0.12 ? 2 : 0, 0.72 + rng() * 0.35,
        );
      }

      // 2 · Frosted tier rims: the crisp, bright scalloped edges.
      const rimCount = count(1420);
      for (let i = 0; i < rimCount; i += 1) {
        const tier = Math.floor(rng() * tierCount);
        const local = Math.pow(rng(), 1.9) * 0.27;
        const hn = clamp((tier + local) / tierCount, 0.02, 0.93);
        const angle = rng() * TAU;
        const rad = radiusAt(hn, angle) * (0.945 + rng() * 0.085);
        const glint = rng() < 0.13;
        add(
          Math.cos(angle) * rad,
          0.02 + hn * h * 0.95 + (rng() - 0.5) * h * 0.014,
          Math.sin(angle) * rad,
          glint ? pick(ribbonColors) : pick(fringeColors),
          glint ? 0.034 + rng() * 0.03 : 0.015 + rng() * 0.025,
          glint ? 2 : 0, 0.82 + rng() * 0.42,
        );
      }

      // 3 · Four luminous spiral garlands wrapping the whole tree.
      const ribbonPerArm = Math.max(8, Math.round(count(1950) / 4));
      for (let arm = 0; arm < 4; arm += 1) {
        for (let j = 0; j < ribbonPerArm; j += 1) {
          const t = clamp((j + rng()) / ribbonPerArm, 0, 1);
          const hn = 0.07 + t * 0.86;
          const angle = arm * TAU / 4 + hn * TAU * 1.16 + index * 0.57
            + 0.05 * Math.sin(hn * 22 + phase) + (rng() - 0.5) * 0.045;
          const rad = radiusAt(hn, angle) * (1.018 + (rng() - 0.5) * 0.05);
          add(
            Math.cos(angle) * rad,
            0.02 + hn * h * 0.95 + (rng() - 0.5) * h * 0.017,
            Math.sin(angle) * rad,
            pick(ribbonColors), 0.017 + rng() * 0.031, 3, 0.86 + rng() * 0.34,
          );
        }
      }

      // 4 · Glass ornaments and warm bulbs sitting just inside the branches.
      const ornamentCount = count(88) + Math.round(12 * density);
      for (let i = 0; i < ornamentCount; i += 1) {
        const hn = 0.07 + Math.pow(rng(), 0.82) * 0.79;
        const angle = rng() * TAU;
        const rad = radiusAt(hn, angle) * (0.83 + rng() * 0.14);
        add(
          Math.cos(angle) * rad,
          0.02 + hn * h * 0.95,
          Math.sin(angle) * rad,
          pick(ornamentColors), 0.033 + rng() * 0.042, 1, 0.72 + rng() * 0.3,
        );
      }

      // 5 · Four-point diamond glints catching the light on the surface.
      const glintCount = count(290);
      for (let i = 0; i < glintCount; i += 1) {
        const hn = 0.045 + Math.pow(rng(), 0.9) * 0.86;
        const angle = rng() * TAU;
        const rad = radiusAt(hn, angle) * (0.88 + rng() * 0.16);
        add(
          Math.cos(angle) * rad,
          0.02 + hn * h * 0.95,
          Math.sin(angle) * rad,
          pick(rng() < 0.35 ? fringeColors : ribbonColors),
          0.03 + rng() * 0.052, 2, 0.8 + rng() * 0.35,
        );
      }

      // 6 · Base snow skirt — cold sparkle where the branches meet the ground.
      const skirtCount = count(210);
      for (let i = 0; i < skirtCount; i += 1) {
        const angle = rng() * TAU;
        const hn = rng() * 0.075;
        const rad = radiusAt(hn, angle) * (0.82 + rng() * 0.48);
        add(
          Math.cos(angle) * rad, 0.012 + rng() * 0.08, Math.sin(angle) * rad,
          pick(fringeColors), 0.013 + rng() * 0.024, rng() < 0.1 ? 2 : 0, 0.7 + rng() * 0.4,
        );
      }

      // 7 · Loose stardust drifting outside the silhouette.
      const dustCount = count(125);
      for (let i = 0; i < dustCount; i += 1) {
        const a = rng() * TAU;
        const rad = rBase * (0.95 + rng() * 1.35);
        add(
          Math.cos(a) * rad,
          0.16 + rng() * (h * 1.04),
          Math.sin(a) * rad,
          pick(dustColors), 0.024 + rng() * 0.04, rng() < 0.2 ? 2 : 0, 0.62 + rng() * 0.35,
        );
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
      geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
      geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
      geo.setAttribute('aThreshold', new THREE.Float32BufferAttribute(thresholds, 1));
      geo.setAttribute('aKind', new THREE.Float32BufferAttribute(kinds, 1));
      const material = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: true, fog: false,
        blending: THREE.AdditiveBlending, vertexShader, fragmentShader,
        uniforms: {
          uTime: { value: 0 }, uProgress: { value: 0 }, uScale: { value: 1000 }, uPixelRatio: { value: 1 }, uDim: { value: 1 },
        },
      });
      const points = new THREE.Points(geo, material);
      points.frustumCulled = false;
      points.renderOrder = 5;
      points.name = `particle-tree-canopy-${index}`;
      treeGroup.add(points);
      tree.points = points; tree.material = material;
      this.materials.push(material);
      this.totalPoints += positions.length / 3;

      // Five-point star topper + a soft inner halo (the scene renders directly,
      // so this sprite pair does the job a bloom pass would normally do).
      const starMat = new THREE.SpriteMaterial({
        map: this.starTexture, transparent: true, depthWrite: false, depthTest: true, fog: false,
        blending: THREE.AdditiveBlending, color: new THREE.Color(palette.star), opacity: 0,
      });
      const star = new THREE.Sprite(starMat);
      const starBase = 0.24 + rBase * 0.17;
      star.scale.setScalar(starBase);
      star.position.set(0, h * 0.985 + 0.1, 0);
      star.renderOrder = 10;
      star.userData.baseScale = starBase;
      treeGroup.add(star);
      tree.star = star;

      const haloMat = new THREE.SpriteMaterial({
        map: this.glowTexture, transparent: true, depthWrite: false, depthTest: true, fog: false,
        blending: THREE.AdditiveBlending, color: new THREE.Color(palette.star), opacity: 0,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.position.copy(star.position);
      halo.scale.setScalar(starBase * 3.0);
      halo.renderOrder = 9;
      treeGroup.add(halo);
      tree.starHalo = halo;
      tree.starHaloBase = starBase * 3.0;

      // Soft pool of tinted light at the roots.
      const groundMat = new THREE.MeshBasicMaterial({
        map: this.glowTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        color: new THREE.Color('#ffbe6f'), opacity: 0, fog: false, toneMapped: true,
      });
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.scale.set(rBase * 4.8, rBase * 4.8, 1);
      ground.position.y = 0.022;
      ground.renderOrder = 2;
      treeGroup.add(ground);
      tree.ground = ground;

      this.trees.push(tree);
    });
  }

  reset() {
    for (const tree of this.trees) {
      tree.prevRaw = 0; tree.lit = false;
      tree.material.uniforms.uProgress.value = 0;
      tree.material.uniforms.uTime.value = 0;
      tree.star.material.opacity = 0;
      tree.star.scale.setScalar(tree.star.userData.baseScale);
      tree.starHalo.material.opacity = 0;
      tree.starHalo.scale.setScalar(tree.starHaloBase);
      tree.ground.material.opacity = 0;
      tree.group.rotation.y = 0;
    }
  }

  /** Called each frame. `time` is stage time; growth starts at `start`. */
  update(time, start, duration, delayScale = 1) {
    for (const tree of this.trees) {
      tree.material.uniforms.uTime.value = time;
      const raw = clamp((time - start - tree.delay * delayScale) / Math.max(duration, 0.001), 0, 1);
      const eased = easeOutCubic(raw);
      tree.material.uniforms.uProgress.value = eased;

      // A slow galaxy turn (alternating directions) lets the garlands catch the
      // light; the star and root pool stay on the same axis.
      tree.group.rotation.y = Math.sin(time * 0.21 + tree.starPhase) * 0.022
        + time * 0.017 * (tree.index % 2 ? 1 : -1);

      const tw = 0.82 + 0.18 * Math.sin(time * 2.0 + tree.starPhase);
      tree.star.material.opacity = smoothstep(0.7, 1.0, raw) * tw * 0.95;
      const ss = tree.star.userData.baseScale * (0.82 + 0.18 * eased + 0.03 * Math.sin(time * 2.7 + tree.starPhase));
      tree.star.scale.setScalar(ss);
      tree.starHalo.material.opacity = smoothstep(0.66, 1.0, raw) * (0.2 + 0.08 * tw);
      tree.starHalo.scale.setScalar(tree.starHaloBase * (0.84 + 0.16 * eased));
      tree.ground.material.opacity = 0.14 * eased;

      if (!tree.lit && raw >= 0.86) {
        tree.lit = true;
        this.onTreeLit?.(tree);
      }
      tree.prevRaw = raw;
    }
  }

  setTime(time) {
    for (const m of this.materials) {
      m.uniforms.uTime.value = time;
    }
  }

  setScale(scale, pixelRatio = 1) {
    for (const m of this.materials) {
      m.uniforms.uScale.value = scale;
      m.uniforms.uPixelRatio.value = pixelRatio;
    }
  }

  /** Dim the whole forest to let a hero morph tree take the stage. */
  setDim(value) {
    for (const m of this.materials) m.uniforms.uDim.value = value;
  }

  isFullyGrown(time, start, duration, delayScale = 1) {
    const last = this.trees.reduce((m, t) => Math.max(m, t.delay), 0);
    return time >= start + last * delayScale + duration;
  }
}

export { TREE_LAYOUT };
