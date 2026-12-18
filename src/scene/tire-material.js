import * as THREE from 'three';

/**
 * The showroom mesh carries the tyres as bare, grey, metallic geometry: the
 * original configurator material has no maps and metalness 0.75. This module
 * turns those two materials into rubber and injects a small procedural tread /
 * sidewall system in object space (the tyres' atlas UVs are not usable for an
 * axial pattern).
 *
 * The wheel-split geometry is centred on each wheel's pivot (see
 * ChristmasStage._setupWheels), so vTirePos is (radialX, radialY, axialZ).
 */

let labelTexture = null;

function createTireLabelTexture() {
  if (labelTexture) return labelTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Full brand wordmark twice around the sidewall.
  ctx.font = '700 74px Manrope, "Helvetica Neue", Arial, sans-serif';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
  for (let i = 0; i < 2; i += 1) {
    ctx.fillText('XIAOMI EV', 256 + i * 512, 86);
  }

  // Model script four times around, just inside the shoulder.
  ctx.font = '600 34px Manrope, "Helvetica Neue", Arial, sans-serif';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
  for (let i = 0; i < 4; i += 1) {
    ctx.fillText('YU7 GT', 128 + i * 256, 182);
  }

  // Tiny registration ticks make it read as a real moulded sidewall even when
  // the lettering is sub-pixel.
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  for (let i = 0; i < 16; i += 1) {
    const x = i * 64 + 32;
    ctx.save();
    ctx.translate(x, 226);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-2.5, -2.5, 5, 5);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.name = 'tire-sidewall-lettering';
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  labelTexture = tex;
  return tex;
}

const TIRE_COMMON = /* glsl */ `
  uniform sampler2D uTireLabel;
  varying vec3 vTirePos;

  float tireRadiusNorm(vec3 p) {
    return clamp((length(p.xy) - 0.258) / 0.105, 0.0, 1.0);
  }

  float tireSideMask(vec3 p) {
    return smoothstep(0.095, 0.113, abs(p.z));
  }

  // 0 = raised rubber, 1 = a cut groove. Everything is periodic in the wheel
  // angle (integer sin/cos harmonics), so there is no seam when the wheel spins.
  float tireGroove(vec3 p) {
    float zs = p.z / 0.1;
    float as = abs(zs);
    float a = atan(p.y, p.x);
    float s = clamp(zs, -1.0, 1.0);
    float g = 0.0;
    // two circumferential rain channels on each side of the centre rib
    g = max(g, 1.0 - smoothstep(0.020, 0.062, abs(as - 0.28)));
    g = max(g, 1.0 - smoothstep(0.020, 0.062, abs(as - 0.63)));
    // staggered diagonal drainage slots on the intermediate ribs
    float lateral = 0.5 + 0.5 * sin(a * 38.0 + s * 4.6 + 0.35 * sin(a * 8.0));
    float lane = smoothstep(0.32, 0.40, as) * (1.0 - smoothstep(0.86, 0.95, as));
    g = max(g, smoothstep(0.84, 0.985, lateral) * lane);
    // fine zig-zag sipes in the centre rib
    float centre = 1.0 - smoothstep(0.16, 0.23, as);
    float zz = 0.5 + 0.5 * sin(a * 52.0 + s * 16.0 + 0.35 * sin(a * 7.0));
    g = max(g, smoothstep(0.82, 0.975, zz) * centre * 0.75);
    // short shoulder sipes
    float shoulder = smoothstep(0.66, 0.74, as) * (1.0 - smoothstep(1.0, 1.06, as));
    float shz = 0.5 + 0.5 * sin(a * 26.0 + s * 2.0);
    g = max(g, smoothstep(0.88, 0.99, shz) * shoulder * 0.85);
    return clamp(g * (1.0 - smoothstep(0.86, 1.02, as)), 0.0, 1.0);
  }

  float tireLabel(vec3 p) {
    float rn = tireRadiusNorm(p);
    float side = tireSideMask(p);
    if (side < 0.001) return 0.0;
    float au = atan(p.y, p.x) / 6.2831853 + 0.5;
    if (p.z < 0.0) au = 1.0 - au;
    float v = rn;
    float m = texture2D(uTireLabel, vec2(au, clamp(v, 0.0, 1.0))).r;
    m *= smoothstep(0.17, 0.26, rn) * (1.0 - smoothstep(0.72, 0.83, rn));
    return m * side;
  }

  float tireHeight(vec3 p) {
    float rn = tireRadiusNorm(p);
    float side = tireSideMask(p);
    float g = tireGroove(p);
    float label = tireLabel(p);
    float h = -0.012 * g;
    // raised rim-protection bead just inside the shoulder
    h += 0.0045 * side * (1.0 - smoothstep(0.0, 0.055, abs(rn - 0.86)));
    // two subtle concentric moulded rings on the sidewall
    float rings = (1.0 - smoothstep(0.0, 0.03, abs(rn - 0.24)))
      + (1.0 - smoothstep(0.0, 0.028, abs(rn - 0.56)));
    h += 0.0028 * side * min(rings, 1.0) * (1.0 - smoothstep(0.75, 0.86, rn));
    // embossed sidewall lettering
    h += 0.0030 * label;
    // very fine radial moulding ribs + micro rubber grain
    h += 0.0007 * side * sin(atan(p.y, p.x) * 84.0) * (1.0 - smoothstep(0.4, 0.8, rn));
    h += 0.00016 * sin(p.x * 391.0 + p.y * 257.0) * sin(p.y * 347.0 - p.z * 163.0);
    return h;
  }

  vec3 tirePerturbNormal(vec3 surfPos, vec3 surfNorm, vec2 dHdxy) {
    vec3 sx = dFdx(surfPos);
    vec3 sy = dFdy(surfPos);
    vec3 r1 = cross(sy, surfNorm);
    vec3 r2 = cross(surfNorm, sx);
    float det = dot(sx, r1);
    vec3 grad = sign(det) * (dHdxy.x * r1 + dHdxy.y * r2);
    return normalize(abs(det) * surfNorm - grad);
  }
`;

function enhanceTireMaterial(mat) {
  if (mat.userData?.tireEnhanced) return;
  mat.userData.tireEnhanced = true;

  // Real rubber: diffuse black, non-metallic, matte with a slight clean sheen.
  mat.color.set('#2f3231');
  mat.metalness = 0;
  mat.roughness = 0.68;
  mat.envMapIntensity = 0.9;
  mat.specularIntensity = 0.75;
  mat.clearcoat = 0.045;
  mat.clearcoatRoughness = 0.82;
  mat.sheen = 0.07;
  mat.sheenColor.set('#7f837d');
  mat.sheenRoughness = 0.82;
  mat.needsUpdate = true;

  const label = createTireLabelTexture();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTireLabel = { value: label };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTirePos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTirePos = position;');

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${TIRE_COMMON}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float tireG = tireGroove(vTirePos);
          float tireL = tireLabel(vTirePos);
          diffuseColor.rgb *= mix(1.0, 0.46, tireG);
          diffuseColor.rgb += vec3(0.024, 0.026, 0.025) * tireL;
          // faint cold sheen on the outer shoulder
          float tireShoulder = smoothstep(0.07, 0.12, abs(vTirePos.z));
          diffuseColor.rgb *= 1.0 + 0.10 * tireShoulder;
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        {
          float tireG = tireGroove(vTirePos);
          float tireL = tireLabel(vTirePos);
          roughnessFactor = mix(roughnessFactor, 0.95, tireG * 0.92);
          roughnessFactor -= 0.13 * tireL;
          roughnessFactor += 0.04 * sin(vTirePos.x * 213.0 + vTirePos.y * 171.0)
            * sin(vTirePos.y * 151.0 - vTirePos.z * 167.0);
          roughnessFactor = clamp(roughnessFactor, 0.45, 1.0);
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float tireH = tireHeight(vTirePos);
          normal = tirePerturbNormal(-vViewPosition, normal, vec2(dFdx(tireH), dFdy(tireH)));
        }`);
  };
  mat.customProgramCacheKey = () => 'yu7-tire-rubber-v1';
}

export function enhanceTireMaterials(materials) {
  for (const mat of materials) {
    if (/^轮胎/.test(mat.name || '')) enhanceTireMaterial(mat);
  }
}
