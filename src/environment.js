import * as THREE from 'three';

/**
 * A small procedural HDR studio built from softbox-like bands of light.
 * Feeding it through PMREM gives the YU7 clearcoat and metal real, crisp
 * highlights while keeping the whole project asset-free and reliable offline.
 */
export function createStudioEnvironment(renderer) {
  const W = 1024, H = 512;
  const data = new Float32Array(W * H * 4);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const addPanel = (arr, u, v, u0, v0, hu, hv, intensity, color) => {
    // u wraps around the panorama.
    let du = u - u0;
    while (du > 0.5) du -= 1;
    while (du < -0.5) du += 1;
    const dv = v - v0;
    const fx = Math.exp(-Math.pow(du / hu, 2) * 2.2);
    const fy = Math.exp(-Math.pow(dv / hv, 2) * 2.2);
    const s = fx * fy * intensity;
    arr[0] += color[0] * s; arr[1] += color[1] * s; arr[2] += color[2] * s;
  };

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const elev = (0.5 - v) * Math.PI; // top = +pi/2, horizon = 0
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1);
      const i = (y * W + x) * 4;
      // Smooth midnight sky and snow bounce.
      const above = smooth(-0.08, 0.22, elev);
      const horizon = Math.exp(-Math.pow(elev / 0.2, 2));
      let r = 0.012 + above * 0.009 + horizon * 0.022;
      let g = 0.021 + above * 0.016 + horizon * 0.036;
      let b = 0.038 + above * 0.032 + horizon * 0.045;
      // A broad moonlit lift opposite the warm key.
      const moonSide = Math.exp(-Math.pow((((u - 0.28 + 0.5) % 1) - 0.5) / 0.25, 2) * 2);
      b += moonSide * above * 0.10; g += moonSide * above * 0.055;
      const c = [r, g, b];

      // Warm horizontal softbox (front-left), the main paint highlight.
      addPanel(c, u, v, 0.15, 0.43, 0.085, 0.035, 8.8, [1.0, 0.77, 0.50]);
      addPanel(c, u, v, 0.21, 0.40, 0.04, 0.02, 3.2, [1.0, 0.88, 0.68]);
      // Tall cool strip (right-rear) — gives the silhouette a clean rim.
      addPanel(c, u, v, 0.66, 0.44, 0.03, 0.13, 6.4, [0.48, 0.72, 1.0]);
      addPanel(c, u, v, 0.72, 0.42, 0.022, 0.09, 2.6, [0.75, 0.88, 1.0]);
      // Long overhead silk for the roof, bonnet and shoulders.
      addPanel(c, u, v, 0.44, 0.10, 0.28, 0.035, 2.3, [1.0, 0.87, 0.71]);
      // Two small festive accents reflected in the flanks.
      addPanel(c, u, v, 0.89, 0.49, 0.025, 0.035, 1.4, [0.95, 0.18, 0.19]);
      addPanel(c, u, v, 0.40, 0.48, 0.028, 0.035, 1.0, [0.28, 0.85, 0.55]);
      addPanel(c, u, v, 0.02, 0.46, 0.018, 0.03, 1.25, [1.0, 0.72, 0.36]);
      // Soft snow floor bounce.
      if (elev < 0) {
        const k = smooth(0, -0.22, elev);
        c[0] = r * (1 - k * 0.55) + 0.025 * k;
        c[1] = g * (1 - k * 0.55) + 0.034 * k;
        c[2] = b * (1 - k * 0.55) + 0.042 * k;
      }
      data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 1;
    }
  }

  const equirect = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.LinearSRGBColorSpace;
  equirect.minFilter = THREE.LinearFilter;
  equirect.magFilter = THREE.LinearFilter;
  equirect.generateMipmaps = false;
  equirect.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const target = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();
  return target.texture;
}
