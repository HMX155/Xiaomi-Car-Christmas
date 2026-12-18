import * as THREE from 'three';
import { clamp, mulberry32 } from '../utils.js';
import { createMoonTexture, createBlobShadowTexture } from './textures.js';

/* ───────────────────────────── Sky dome ───────────────────────────── */

export function createSkyDome(scene) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uTop: { value: new THREE.Color('#010403') },
      uHorizon: { value: new THREE.Color('#041b15') },
      uLow: { value: new THREE.Color('#010705') },
      uNebulaA: { value: new THREE.Color('#377e62') },
      uNebulaB: { value: new THREE.Color('#b18a48') },
      uAccent: { value: new THREE.Color('#77d8b3') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vDir;
      uniform float uTime;
      uniform vec3 uTop, uHorizon, uLow, uNebulaA, uNebulaB, uAccent;
      float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x), mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x), f.y); }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        float az = atan(d.z, d.x);
        // Deep-space blue instead of the old warm horizon.
        vec3 col = mix(uLow, uHorizon, smoothstep(-0.14, 0.10, h));
        col = mix(col, uTop, smoothstep(0.01, 0.70, h));

        // Milky-Way band: all azimuth terms use cos/sin (or period-2π sin)
        // so there is no colour seam when the camera orbits around ±π.
        vec2 q = vec2(cos(az), sin(az));
        float bandH = 0.30 + 0.14 * sin(az + 0.4) + 0.055 * sin(az * 2.0 - 0.8);
        float band = exp(-pow((h - bandH) / 0.20, 2.0));
        float n1 = noise(q * 2.5 + vec2(h * 2.2, 1.3) + uTime * 0.006);
        float n2 = noise(q * 5.3 + vec2(-h * 3.7, 4.1) + vec2(uTime * 0.004));
        float cloud = smoothstep(0.28, 0.82, n1 * 0.65 + n2 * 0.5);
        float wisps = smoothstep(0.45, 0.95, noise(q * 3.9 + vec2(h * 1.3, -2.0)));
        col += mix(uNebulaA, uNebulaB, n2) * band * (0.075 + cloud * 0.30);
        col += mix(uNebulaB, uNebulaA, n1) * band * wisps * 0.10;

        // A whisper of emerald / champagne airglow above the tree line.
        float glowBand = exp(-pow((h - 0.16) / 0.10, 2.0));
        col += vec3(0.035, 0.085, 0.05) * glowBand * 0.03 * (0.7 + 0.3 * sin(az * 3.0 + uTime * 0.05));
        col += vec3(0.10, 0.065, 0.025) * exp(-pow(h / 0.13, 2.0)) * 0.022 * (0.55 + 0.45 * sin(az * 2.0 + 0.5));

        // The chosen paint colour only tints the mist a little.
        col += uAccent * 0.018 * exp(-pow((h - 0.16) / 0.13, 2.0)) * (0.5 + 0.5 * cos(az + 0.9));
        // Micro-dithering hides 8-bit banding in the tall gradient.
        col += (hash21(gl_FragCoord.xy) - 0.5) * 0.0009;
        gl_FragColor = vec4(max(col, 0.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(110, 48, 24), material);
  mesh.name = 'sky-dome';
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, material };
}

/* ───────────────────────────── Stars ───────────────────────────── */

export function createStars(scene, { reduced = false } = {}) {
  const rng = mulberry32(122501);
  const count = reduced ? 380 : 1100;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const kinds = new Float32Array(count);
  const palette = ['#ffffff', '#fff4c8', '#ffe29c', '#ffd6b0', '#ffecc9', '#e4f4ff'];
  for (let i = 0; i < count; i++) {
    const el = -0.03 + Math.pow(rng(), 0.72) * 1.42;
    const az = rng() * Math.PI * 2;
    const r = 75 + rng() * 22;
    positions[i * 3] = Math.cos(el) * Math.cos(az) * r;
    positions[i * 3 + 1] = Math.sin(el) * r;
    positions[i * 3 + 2] = Math.cos(el) * Math.sin(az) * r;
    const c = new THREE.Color(palette[Math.floor(rng() * palette.length)]);
    c.multiplyScalar(0.45 + rng() * 0.7);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    sizes[i] = 1.0 + Math.pow(rng(), 2.1) * 4.2;
    phases[i] = rng() * 20;
    kinds[i] = rng() > 0.86 ? 1 : 0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) } },
    vertexShader: /* glsl */ `
      attribute vec3 aColor; attribute float aSize; attribute float aPhase; attribute float aKind;
      uniform float uTime, uPixelRatio;
      varying vec3 vColor; varying float vAlpha; varying float vKind;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.55 + 0.45 * sin(uTime * (0.7 + fract(aPhase) * 1.8) + aPhase * 7.0);
        gl_PointSize = aSize * uPixelRatio * (0.85 + tw * 0.35);
        vColor = aColor; vAlpha = (0.35 + 0.65 * tw); vKind = aKind;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vColor; varying float vAlpha; varying float vKind;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float r = length(p) * 2.0;
        float dotShape = exp(-r * r * 6.0);
        float crossShape = exp(-abs(p.x) * 46.0 - p.y * p.y * 190.0) + exp(-abs(p.y) * 46.0 - p.x * p.x * 190.0);
        float shape = vKind > 0.5 ? crossShape * 1.5 + dotShape * 0.35 : dotShape;
        float a = clamp(shape, 0.0, 1.0) * vAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor * (1.0 + dotShape * 0.7), a);
        gl_FragColor.rgb *= 1.22;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const points = new THREE.Points(geo, material);
  points.name = 'stars';
  points.frustumCulled = false;
  points.renderOrder = -900;
  scene.add(points);
  material.uniforms.uPixelRatio.value = 1; // we set the real value from resize via stage.
  return { points, material };
}

export function createMoon(scene, position) {
  const tex = createMoonTexture(512);
  const material = new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, depthTest: false,
    blending: THREE.AdditiveBlending, color: new THREE.Color('#fff1d6'), opacity: 0.72,
    fog: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.position.copy(position);
  sprite.scale.setScalar(4.6);
  sprite.renderOrder = -880;
  sprite.name = 'crescent-moon';
  scene.add(sprite);
  return sprite;
}

/* ───────────────────────────── Snowfield ───────────────────────────── */

export function createGround(scene) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uGlow: { value: 0 },
      uDeep: { value: new THREE.Color('#071b18') },
      uFar: { value: new THREE.Color('#132825') },
      uCenter: { value: new THREE.Color('#0a231b') },
      uAccent: { value: new THREE.Color('#8fd8bd') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vWorld;
      uniform float uTime, uGlow;
      uniform vec3 uDeep, uFar, uCenter, uAccent;
      float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x), mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x), f.y); }
      void main() {
        vec2 p = vWorld;
        // Light pool shaped around the car (its long axis is world X).
        float r = length(p * vec2(0.55, 0.92));
        float pool = exp(-r * r * 0.09);
        float poolWide = exp(-r * r * 0.022);
        vec3 col = uDeep + uCenter * poolWide * 0.75 + uCenter * pool * 0.35;
        col += uAccent * pool * 0.075 * uGlow;
        // A long, diffuse sheen under the car that reads like a wet-ice reflection.
        float refl = exp(-pow(p.x / 2.25, 2.0) - pow(p.y / 0.58, 2.0));
        col += uAccent * refl * 0.06 * uGlow;
        // Sparse sparkle crystals.
        vec2 g = p * 1.85;
        vec2 id = floor(g); vec2 f = fract(g) - 0.5;
        float h = hash21(id);
        float glint = step(0.962, h) * exp(-dot(f, f) * 42.0) * (0.55 + 0.45 * sin(uTime * (1.0 + h * 3.0) + h * 51.0));
        float near = 0.25 + 0.75 * poolWide;
        col += vec3(0.56, 0.72, 0.8) * glint * 0.42 * near * uGlow;
        // Slow frozen-lake ripples around the light pool.
        float wave = pow(0.5 + 0.5 * sin(r * 10.0 - uTime * 0.48), 8.0);
        col += uAccent * wave * 0.012 * poolWide * uGlow;
        // Snow drift grain.
        float grain = noise(p * 2.6 + vec2(uTime * 0.006, 0.0));
        col *= 0.86 + grain * 0.28;
        // Fade the far rim into midnight.
        float far = smoothstep(7.0, 25.0, length(vWorld));
        col = mix(col, uFar, far);
        gl_FragColor = vec4(max(col, 0.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(100, 100, 1, 1), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0;
  mesh.name = 'frozen-snow-ground';
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, material };
}

/* ───────────────────────────── Falling snow ───────────────────────────── */

export function createSnow(scene, { reduced = false } = {}) {
  const rng = mulberry32(1225);
  const count = reduced ? 420 : 1250;
  const pos = new Float32Array(count * 3);
  const speed = new Float32Array(count);
  const phase = new Float32Array(count);
  const size = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rng() - 0.5) * 30;
    pos[i * 3 + 1] = rng() * 18;
    pos[i * 3 + 2] = (rng() - 0.5) * 28;
    speed[i] = 0.45 + rng() * 1.15;
    phase[i] = rng() * Math.PI * 2;
    size[i] = 0.006 + Math.pow(rng(), 1.8) * 0.023;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, fog: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 }, uScale: { value: 1000 }, uPixelRatio: { value: 1 },
      uColor: { value: new THREE.Color('#dfeaf7') }, uOpacity: { value: 0.72 },
    },
    vertexShader: /* glsl */ `
      attribute float aSpeed, aPhase, aSize;
      uniform float uTime, uScale, uPixelRatio;
      varying float vAlpha;
      void main() {
        float y = mod(position.y - uTime * aSpeed * 0.75, 18.0) - 0.5;
        vec3 p = vec3(
          position.x + sin(uTime * 0.26 * aSpeed + aPhase) * 0.65 + sin(uTime * 0.07 + position.z * 0.2) * 0.55,
          y,
          position.z + cos(uTime * 0.22 * aSpeed + aPhase) * 0.45
        );
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * uScale / max(0.8, -mv.z), 0.8, 9.0);
        vAlpha = 0.42 + 0.4 * sin(aPhase * 2.0 + aSpeed * 9.0);
        vAlpha *= smoothstep(0.2, 1.3, y);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uColor; uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.15, r) * vAlpha * uOpacity;
        if (a < 0.008) discard;
        gl_FragColor = vec4(uColor, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const points = new THREE.Points(geo, material);
  points.name = 'snowfall';
  points.frustumCulled = false;
  points.renderOrder = 6;
  scene.add(points);
  return { points, material };
}

export function createForegroundSnow(camera, { reduced = false } = {}) {
  const rng = mulberry32(4112);
  const count = reduced ? 12 : 32;
  const pos = new Float32Array(count * 3);
  const speed = new Float32Array(count);
  const phase = new Float32Array(count);
  const size = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rng() - 0.5) * 11;
    pos[i * 3 + 1] = (rng() - 0.5) * 8;
    pos[i * 3 + 2] = -4.5 - rng() * 4.5;
    speed[i] = 0.35 + rng() * 0.8;
    phase[i] = rng() * Math.PI * 2;
    size[i] = 0.012 + Math.pow(rng(), 1.5) * 0.035;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, fog: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 }, uScale: { value: 1000 }, uPixelRatio: { value: 1 },
      uColor: { value: new THREE.Color('#e8f0fb') }, uOpacity: { value: 0.26 },
    },
    vertexShader: /* glsl */ `
      attribute float aSpeed, aPhase, aSize;
      uniform float uTime, uScale, uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y = mod(p.y + 4.2 - uTime * aSpeed * 0.32, 8.4) - 4.2;
        p.x += sin(uTime * 0.18 + aPhase) * 0.55;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * uScale / max(0.7, -mv.z), 2.0, 44.0);
        vAlpha = 0.55 + 0.45 * sin(aPhase + uTime * 0.2);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uColor; uniform float uOpacity;
      varying float vAlpha;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float r = length(q) * 2.0;
        float disc = smoothstep(1.0, 0.68, r);
        float halo = exp(-r * r * 4.0) * 0.22;
        // Slightly flattened bokeh shape.
        disc *= smoothstep(0.02, 0.12, 0.5 - abs(gl_PointCoord.x - 0.5) * 0.2 - abs(gl_PointCoord.y - 0.5));
        float a = (disc + halo) * uOpacity * vAlpha * (0.55 + 0.25 * r);
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const points = new THREE.Points(geo, material);
  points.name = 'foreground-snow';
  points.frustumCulled = false;
  points.renderOrder = 50;
  camera.add(points);
  return { points, material };
}

/* ───────────────────────────── Floating motes ───────────────────────────── */

export function createMotes(scene, { reduced = false } = {}) {
  const rng = mulberry32(12525);
  const count = reduced ? 48 : 110;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const size = new Float32Array(count);
  const colors = ['#ffe2a6', '#ffcf88', '#fff0d1', '#ffd8b0', '#fff3dc', '#ffe8b8'];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = 1.4 + Math.pow(rng(), 0.7) * 5.2;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = 0.22 + rng() * 3.2;
    pos[i * 3 + 2] = Math.sin(a) * r * 0.8 - 0.7;
    const c = new THREE.Color(colors[Math.floor(rng() * colors.length)]);
    c.multiplyScalar(0.5 + rng() * 0.45);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    phase[i] = rng() * Math.PI * 2;
    size[i] = 0.015 + Math.pow(rng(), 2.2) * 0.045;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uScale: { value: 1000 }, uPixelRatio: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec3 aColor; attribute float aPhase, aSize;
      uniform float uTime, uScale, uPixelRatio;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.28 + aPhase) * 0.55;
        p.y += sin(uTime * 0.36 + aPhase * 1.7) * 0.28 + 0.08 * sin(uTime * 0.11 + aPhase);
        p.z += cos(uTime * 0.24 + aPhase * 1.3) * 0.45;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (0.8 + fract(aPhase) * 1.3) + aPhase * 5.0), 2.0);
        gl_PointSize = clamp(aSize * uScale / max(1.0, -mv.z), 1.0, 22.0);
        vColor = aColor; vAlpha = tw;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uOpacity;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0;
        float core = exp(-r * r * 16.0);
        float halo = exp(-r * r * 4.0) * 0.35;
        float a = (core + halo) * vAlpha * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(vColor * (1.0 + core * 1.2), a);
        gl_FragColor.rgb *= 1.2;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const points = new THREE.Points(geo, material);
  points.name = 'ambient-motes';
  points.frustumCulled = false;
  points.renderOrder = 8;
  scene.add(points);
  return { points, material };
}

/* ───────────────────────────── World-space sparks ───────────────────────────── */

export function createWorldSparks(scene, { max = 480 } = {}) {
  const pos = new Float32Array(max * 3);
  const col = new Float32Array(max * 3);
  const size = new Float32Array(max);
  const life = new Float32Array(max);
  const seed = new Float32Array(max);
  const kind = new Float32Array(max);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aLife', new THREE.BufferAttribute(life, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setDrawRange(0, 0);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: 1000 }, uPixelRatio: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec3 aColor; attribute float aSize, aLife, aSeed, aKind;
      uniform float uTime, uScale, uPixelRatio;
      varying vec3 vColor; varying float vAlpha, vKind, vTw;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float fade = pow(max(aLife, 0.0), 0.6);
        float tw = 0.55 + 0.45 * sin(uTime * 15.0 + aSeed * 30.0);
        float grow = 0.45 + 0.55 * aLife;
        gl_PointSize = clamp(aSize * grow * uScale / max(0.8, -mv.z), 0.0, 70.0);
        vColor = aColor; vAlpha = fade; vKind = aKind; vTw = tw;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vColor; varying float vAlpha, vKind, vTw;
      void main() {
        vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 18.0);
        float halo = exp(-r * r * 4.5) * 0.38;
        float a; vec3 c;
        if (vKind < 0.5) { a = (core + halo) * vAlpha; c = vColor * 1.35; }
        else if (vKind < 1.5) {
          float cross = exp(-abs(p.x) * 65.0 - p.y * p.y * 160.0) + exp(-abs(p.y) * 65.0 - p.x * p.x * 160.0);
          a = clamp(cross * 1.25 + core * 0.8 + halo * 0.4, 0.0, 1.0) * vAlpha * (0.65 + 0.35 * vTw); c = vColor * 1.7;
        } else {
          float rays = exp(-abs(p.x) * 35.0 - p.y * p.y * 70.0) + exp(-abs(p.y) * 35.0 - p.x * p.x * 70.0);
          a = clamp(rays * 1.2 + core + halo, 0.0, 1.0) * vAlpha; c = vColor * 1.6;
        }
        if (a < 0.006) discard;
        gl_FragColor = vec4(c, a);
        gl_FragColor.rgb *= 1.32;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const points = new THREE.Points(geo, material);
  points.name = 'world-sparks';
  points.frustumCulled = false;
  points.renderOrder = 12;
  scene.add(points);
  const active = [];
  const rng = mulberry32(9090);
  const colorCache = new Map();

  return {
    points, material,
    emit({ x, y, z, vx = 0, vy = 0, vz = 0, color = '#ffe0a0', size = 0.06, life = 1, gravity = 0.4, drag = 0.7, kind = 0 }) {
      if (active.length >= max) active.shift();
      // Reuse colour objects: tree-lit and entry-trail bursts can emit dozens of
      // sparks in one frame; allocating a fresh Color per spark invited GC to
      // land right when the forest began to grow.
      let c = color;
      if (!(color instanceof THREE.Color)) {
        c = colorCache.get(color);
        if (!c) { c = new THREE.Color(color); colorCache.set(color, c); }
      }
      active.push({ x, y, z, vx, vy, vz, r: c.r, g: c.g, b: c.b, size, life, maxLife: life, gravity, drag, kind, seed: rng() });
    },
    burst({ x, y, z, count = 14, colors = ['#ffe0a0', '#ffc574'], speed = 1.4, upBias = 0.8, life = 0.9, size = 0.05, gravity = 0.6, kind = 1 }) {
      for (let i = 0; i < count; i++) {
        const a = rng() * Math.PI * 2;
        const el = (rng() - 0.3) * Math.PI;
        const sp = speed * (0.35 + rng() * 0.65);
        this.emit({
          x, y, z,
          vx: Math.cos(a) * Math.cos(el) * sp,
          vy: Math.abs(Math.sin(el)) * sp + upBias * (0.3 + rng() * 0.7),
          vz: Math.sin(a) * Math.cos(el) * sp,
          color: colors[Math.floor(rng() * colors.length)],
          size: size * (0.6 + rng() * 0.8), life: life * (0.6 + rng() * 0.6),
          gravity, drag: 1.3, kind,
        });
      }
    },
    update(dt, time) {
      material.uniforms.uTime.value = time;
      let n = 0;
      for (let i = 0; i < active.length; i++) {
        const p = active[i];
        p.life -= dt;
        if (p.life <= 0) continue;
        const d = Math.exp(-p.drag * dt);
        p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.gravity * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.01) { p.y = 0.01; p.vy = Math.abs(p.vy) * 0.25; }
        active[n++] = p;
      }
      active.length = n;
      for (let i = 0; i < n; i++) {
        const p = active[i];
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        col[i * 3] = p.r; col[i * 3 + 1] = p.g; col[i * 3 + 2] = p.b;
        size[i] = p.size; life[i] = p.life / p.maxLife; seed[i] = p.seed; kind[i] = p.kind;
      }
      for (const [name, attr] of Object.entries({ position: geo.attributes.position, aColor: geo.attributes.aColor, aSize: geo.attributes.aSize, aLife: geo.attributes.aLife, aSeed: geo.attributes.aSeed, aKind: geo.attributes.aKind })) {
        attr.needsUpdate = true;
      }
      geo.setDrawRange(0, n);
      geo.attributes.position.updateRanges?.length && geo.attributes.position.clearUpdateRanges?.();
    },
    get count() { return active.length; },
  };
}

/* ───────────────────────────── Car shadow ───────────────────────────── */

export function createCarShadow(carRig) {
  const tex = createBlobShadowTexture(256);
  const mat = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity: 0.82, depthWrite: false,
    color: new THREE.Color('#000000'), toneMapped: false, fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(6.15, 2.65), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(-0.08, 0.014, 0);
  mesh.renderOrder = 1;
  mesh.name = 'car-contact-shadow';
  carRig.add(mesh);
  return mesh;
}
