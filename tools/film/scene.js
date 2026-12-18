import { titles } from './titles.js';
import { greeting } from './greeting.js';
import { FPS, SCENE_START, DRIVE_START, PARK_AT, TITLE_AT, SCORE_START, FIRST_CUT, frameAt, driveX } from './timeline.js';
import * as T from 'three';
import { mulberry32 as rng } from '/src/utils.js';
const { sin, cos, PI, min, exp } = Math,
  cl = (x) => Math.min(1, Math.max(0, x)),
  r = (t, a, b) => cl((t - a) / (b - a)),
  sm = (x) => cl(x) ** 2 * (3 - 2 * cl(x)),
  ease = (t, a, b) => sm((t - a) / (b - a));
const dt = 1 / FPS;
// Keep the road clear in the wide shot. The main forest resumes at the first cut.
const roadside = [
  [-14, 4.4], [-7.2, 5.4], [-18.5, -4.6], [-14.3, -3.5], [-8.6, -3.35],
  [-3.9, -5.6], [-1.48, -6.2], [0.8, -5.5], [3, -5.0],
];
export function restoreTrees() {
  for (const tr of s.forest.trees) tr.group.position.set(tr.x, 0, tr.z);
}
const fireworks = [
  [9.48, 0.63, 0.5, 'mi', 1, 0.9],
  [10.5, 0.36, 0.54, 'peony', 0, 0.61],
  [11.05, 0.67, 0.26, 'willow', 4, 0.63],
  [15.5, -0.61, 0.39, 'ringPeony', 0, 0.81],
  [16.01, 0.61, 0.5, 'willow', 4, 0.9],
  [18.27, 0.69, 0.19, 'peony', 5, 0.71],
  [18.62, -0.62, 0.52, 'willow', 3, 0.69],
  [19.52, 0.5, 0.52, 'star', 0, 0.72],
  [20.05, -0.71, 0.08, 'peony', 4, 0.57],
  [24.4, -0.69, 0.42, 'willow', 0, 0.71],
  [24.79, 0.68, 0.45, 'ringPeony', 3, 0.73],
  [25.95, -0.72, 0.23, 'peony', 5, 0.49],
  [26.28, 0.69, 0.18, 'willow', 4, 0.63],
];
function customize() {
  // Keep each model's own plate texture.
  const yu7 = s.model.modelId === 'yu7';

  if (yu7)
    for (const mat of s.model.materials)
      if (/玻璃|天幕/.test(mat.name) && !/车灯/.test(mat.name)) {
        mat.opacity = min(1, mat.opacity * 1.13);
        mat.depthWrite = true;
      }
  if (yu7)
    for (const mat of s.paintMaterials) {
      mat.envMapIntensity = 2.62;
      mat.roughness = 0.29;
      mat.clearcoatRoughness = 0.073;
    }
  const extra = new T.DirectionalLight(0xb8d8ff, 1.65);
  extra.position.set(2, 4, 2);
  s.scene.add(extra);
  const strip = new T.DirectionalLight(0xffc790, 1.15);
  strip.position.set(-1, 0.25, -0.3);
  s.scene.add(strip);
  s.renderer.toneMappingExposure = 1.13;
  s.tailSprites.forEach((sp) => (sp.visible = false));
  s.headSprites.forEach((sp) => (sp.visible = false));
  if (yu7) {
    const litGeo = s.model.meshes[9].geometry;
    const led = new T.ShaderMaterial({
      uniforms: { strength: { value: 1 }, tail: { value: 1 } },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      vertexShader: `varying vec2 v;varying vec3 pos; void main(){v=uv;pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float strength,tail;varying vec2 v;varying vec3 pos;
 void main(){if(pos.x>1.8&&pos.y>.89&&v.x>.729&&v.y>.833)gl_FragColor=vec4(1.,.024,.038,tail);else if(pos.x< -1.8&&v.y>.90&&v.x<.7)gl_FragColor=vec4(.69,.9,1.,strength);else discard;}`,
    });
    const ledMesh = new T.Mesh(litGeo, led);
    ledMesh.renderOrder = 19;
    s.model.group.add(ledMesh);
    s.led = led.uniforms;
    s.model.materials[6].opacity = 0.38;
    s.model.materials[14].opacity = 0.26;
    s.model.materials[9].color.setRGB(1.8, 1.8, 1.9);
    s.carShadow.scale.set(1.09, 1.14, 1);
    s.carShadow.material.opacity = 0.97;
    s.model.materials[6].envMapIntensity = 0.75;
  }

  s.ground.material.transparent = true;
  s.ground.mesh.renderOrder = -997;
  s.ground.material.depthWrite = false;
  const g = s.ground.material;
  g.uniforms.uDeep.value.set('#081c23');
  g.uniforms.uCenter.value.set('#113138');
  g.uniforms.uFar.value.set('#0a1b20');
  g.uniforms.uApproach = { value: new T.Vector2() };
  g.fragmentShader = 'uniform vec2 uApproach;\n' + g.fragmentShader
    .replace('vec2 p = vWorld;', 'vec2 p = vWorld - vec2(uApproach.x, 0.0);')
    .replace('col *= 0.86 + grain * 0.28;', `
      vec2 beam = vec2((p.x-4.32)*0.44, (abs(p.y)-0.78)*1.28);
      col += vec3(0.073,0.108,0.142) * exp(-dot(beam,beam)) * uApproach.y;
      col *= 0.86 + grain * 0.28;`)
    .replace('vec2 g = p * 1.85;', 'vec2 g = vWorld * 1.85;')
    .replace('grain = noise(p *', 'grain = noise(vWorld *')
    .replace('vec4(max(col, 0.0), 1.0)', 'vec4(max(col, 0.0), 1.0 - smoothstep(7.0, 27.0,length(p)))')
    .replace('0.075 * uGlow', '0.046 * uGlow')
    .replace('0.42 * near', '0.19 * near')
    .replace('wave * 0.012', 'wave * 0.005');
  // Opaque meshes occlude the floor. Keep the car's soft contact shadow over it.
  const sky = s.sky.material;
  for (const [k, c] of Object.entries({
    uHorizon: '#09232b',
    uTop: '#010713',
    uLow: '#061624',
    uNebulaA: '#167871',
    uNebulaB: '#936037',
  }))
    sky.uniforms[k].value.set(c);
  sky.fragmentShader = sky.fragmentShader
    .replace('0.075 + cloud * 0.30', '0.05 + cloud * 0.18')
    .replace('wisps * 0.10', 'wisps * 0.08')
    .replace('float bandH = 0.30', 'float bandH = 0.28');
  const forest = s.forest;
  const coords = [
    [-6.65, 3.8, 3.55],
    [-5.15, 5.4, 4.32],
    [-3.32, 6.1, 3.23],
    [-2.02, 7.8, 1.62],
    [0.77, 9.5, 2.27],
    [2.65, 7.7, 2.72],
    [4.3, 5.8, 3.95],
    [5.55, 4.1, 2.89],
    [6.65, 3.0, 1.89],
  ];
  forest.trees.forEach((tr, i) => {
    const [x, z, h] = coords[i];
    tr.group.position.set(x, 0, -z);
    tr.x = x;
    tr.z = -z;
    tr.group.scale.set((0.87 * h) / tr.h, h / tr.h, (0.87 * h) / tr.h);
    tr.h = h;
    const m = tr.material;
    m.uniforms.uBlur = { value: 3.2 };
    m.vertexShader =
      'uniform float uBlur; varying float vDefocus;\n' +
      m.vertexShader
        .replace(
          'gl_PointSize = t >',
          `float circle=uBlur*(.78+.4*fract(aPhase)); float factor=sqrt(sz*sz+circle*circle);vDefocus=circle/factor; float illumination=sz/factor; sz=factor; gl_PointSize = t >`,
        )
        .replace('grow * uDim', 'grow * uDim * illumination * illumination');
    m.fragmentShader =
      'varying float vDefocus;\n' +
      m.fragmentShader.replace(
        'if (a < 0.006)',
        `a=mix(a, (1.-smoothstep(.47,1.,r))*vAlpha*.38,vDefocus*vDefocus); c*=vec3(1.0,.70,.39); if (a < 0.002)`,
      );
  });
  // Keep a sprinkling of larger, softly out-of-focus lights in the distance.
  const pr = rng(76353),
    n = 560,
    ps = [],
    cs = [],
    ss = [],
    ph = [];
  for (let i = 0; i < n; i++) {
    let x = pr() * 24 - 12,
      y = pr() ** 1.6 * 4.2;
    ps.push(x, y, -8 - pr() * 8);
    const color = new T.Color([0xffb056, 0xffdb8e, 0xffeac0, 0xa0e2ff, 0xff8b60][Math.floor(pr() * 5)]);
    cs.push(...color.toArray());
    ss.push(0.038 + 0.185 * pr() ** 3);
    ph.push(pr() * 11);
  }
  const geo = new T.BufferGeometry();
  for (const [key, data, c] of [
    ['position', ps, 3],
    ['color', cs, 3],
    ['size', ss, 1],
    ['phase', ph, 1],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, c));
  const bokeh = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, uScale: { value: s.pointScale }, level: { value: 0.3 } },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 color;attribute float size,phase;uniform float uScale,time,level;varying vec4 c;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(size*uScale/-v.z,1.,170.);c=vec4(color,(.5+.45*cos(phase*8.+time*(.6+.05*phase)))*level*(.7+.3*fract(phase)));}`,
    fragmentShader: `varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.52,1.,r))*(.68+.32*smoothstep(.35,.67,r));gl_FragColor=c*vec4(1.,1.,1.,a);}`,
  });
  const bk = new T.Points(geo, bokeh);
  bk.renderOrder = 3;
  forest.group.add(bk);
  s.bokeh = bokeh.uniforms;
  // The final hand-lettered wish needs enough contrast over the centre of the tree.
  const mm = s.morph.material;
  mm.uniforms.uCut = { value: 0 };
  mm.fragmentShader =
    'uniform float uCut;\n' +
    mm.fragmentShader.replace(
      'vec4(c, a)',
      'vec4(c, a*(1.0-uCut*(1.-smoothstep(0.0,0.17,abs(gl_FragCoord.y/' +
        s.canvas.height.toFixed(1) +
        '-.47)))))',
    );

  mm.fragmentShader = mm.fragmentShader.replace(
    '#include <colorspace_fragment>',
    '#include <colorspace_fragment>\n gl_FragColor.rgb*=mix(vec3(1.,.74,.41),vec3(1.,.94,.77),smoothstep(.68,.97,vSeed));',
  );
  for (const mat of [s.firework.material, s.firework.rocketMat])
    mat.fragmentShader = mat.fragmentShader.replace(
      '#include <tonemapping_fragment>',
      'gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(1.65));\n #include <tonemapping_fragment>',
    );
  s.firework.setScale(s.pointScale * 1.1);
  mm.vertexShader = mm.vertexShader.replace(
    'aSize * twSize',
    'aSize * mix(1.32,.79,smoothstep(-1.2,4.2,p.y)) * twSize',
  );
  s.morph.setScale(s.pointScale, 1);
  s.festiveDust.material.uniforms.uOpacity.value = 0.54;
  s.autoTourEnabled = false;
  s._nextAutoAt = 1e6;
  s.treeStart = -7;
  s.forest.onTreeLit = () => {};
  s.meteors.nextSpawn = 3.62 + SCORE_START - SCENE_START;
  s.entering = false;
  s.inputReady = s.arrived = s.allGrown = true;
  s.time = 0;
  s.camera.fov = 27;
  s.camera.updateProjectionMatrix();
  s._updatePointScales();
  s._lastCarX = driveX(SCENE_START);
  s._applyCamera = () => {};
  s._updateCameraShot = () => {};
}
function camera(t) {
  let az,
    el,
    dist,
    y,
    tx = 0,
    tz = 0,
    off = 0,
    fa,
    dim = 0.47,
    blur = 3.25;
  const seconds = t + SCORE_START,
    v = r(t, 8, 12.5),
    p = ease(t, 12.5, 15.52),
    q = ease(t, 21.5, 24.1);
  if (seconds < FIRST_CUT) {
    // Look at the stopping mark, never at the moving car. A gentle pan opens
    // out the front three-quarter view, then a small lift makes room for the title.
    const near = ease(seconds, DRIVE_START, PARK_AT);
    const orbit = ease(seconds, TITLE_AT, FIRST_CUT);
    az = 1.22 - 0.44 * ease(seconds, 6.5, PARK_AT) - 0.14 * orbit;
    el = 0.082 + 0.023 * near + 0.02 * orbit;
    dist = 10.4 - 1.94 * near - 0.31 * orbit;
    y = 0.70 + 0.47 * ease(seconds, TITLE_AT - 0.15, TITLE_AT + 0.85);
    off = 0.026 * near - 0.09 * sin(PI * near);
    fa = 0;
    dim = 0.53 - 0.11 * near;
    blur = 1.4 + 2.6 * near;
  } else if (t < 6.5) {
    const w = r(t, 5, 6.5);
    az = -1.48 + 0.42 * w;
    el = 0.06 + 0.09 * w;
    dist = 2.95 + 0.53 * w;
    y = 0.89;
    tx = -2.04;
    tz = 0.05 + 0.11 * w;
    fa = -1.13;
    dim = 0.41;
    blur = 16;
  } else if (t < 8) {
    const w = r(t, 6.5, 8);
    az = 1.44 - 0.38 * w;
    el = 0.17 - 0.085 * w;
    dist = 3.13 + 0.74 * w;
    y = 0.799;
    tx = 1.88;
    tz = 0.34 + 0.12 * w;
    fa = 0.86;
    dim = 0.34;
    blur = 14;
  } else if (t < 12.5) {
    az = 1.19 - 0.66 * (0.85 * v + 0.15 * sm(v));
    el = 0.17 - 0.12 * v;
    dist = 8.65 - 0.77 * v;
    y = 1.156 - 0.091 * v;
    off = -0.133 * (1 - ease(t, 10.3, 12.5)) + 0.016;
    fa = 1.09 - 0.205 * v;
    dim = 0.37;
    blur = 4.5;
  } else {
    const drift = t - 12.5;
    az =
      0.53 +
      0.39 * (1 - exp(-0.37 * drift)) -
      0.28 * drift * exp(-3.2 * drift) +
      0.53 * p +
      0.034 * drift -
      0.96 * q -
      0.32 * r(t, 24.1, 28);
    el = 0.05 + 0.174 * p - 0.138 * q;
    dist = 7.88 + 7.33 * p - 0.62 * ease(t, 15.6, 21.45) - 6.38 * q + 0.45 * r(t, 24.1, 28);
    y = 1.065 + 1.75 * p - 1.63 * q;
    off = 0.016 * (1 - p) + 0.019 * q;
    fa = 0.885 + 0.36 * p - 0.22 * q;
    dim = 0.37 - 0.19 * p + 0.21 * q;
    blur = 4.5 - 2 * p + 1.6 * q;
  }
  if (s.model.isSkyNomad) {
    if (t >= 5 && t < 8) {
      y = t < 6.5 ? s.model.meta.lights.rear[1] : s.model.meta.lights.front[1];
    } else {
      dist += .55 * (1 - p + q);
    }
  }
  const cam = s.camera;
  cam.position.set(tx + dist * cos(el) * sin(az), y + dist * sin(el), tz + dist * cos(el) * cos(az));
  cam.lookAt(tx, y, tz);
  cam.setViewOffset(1920, 1080, 1920 * off, 0, 1920, 1080);
  cam.updateMatrixWorld(true);
  s.rig.az = s.rig.azTarget = az;
  s.rig.el = s.rig.elTarget = el;
  s.rig.radius = s.rig.radiusTarget = dist;
  s.viewTargetY = y;
  s.forest.group.rotation.y = fa;
  if (seconds < FIRST_CUT) {
    s.forest.trees.forEach((tr, i) => tr.group.position.set(roadside[i][0], 0, roadside[i][1]));
  } else if (seconds === FIRST_CUT) restoreTrees();
  s.firework.group.position.x = off * 2 * 10 * 1.777777 * Math.tan((27 * PI) / 360);
  s.ground.material.uniforms.uGlow.value = 0.88 - 0.69 * p + 0.69 * q;
  s.ground.material.uniforms.uAccent.value.copy(s.accent).lerp(new T.Color('#ff9b3b'), p - q);
  s.forest.setDim(dim);
  for (const tr of s.forest.trees) {
    const hide = seconds < FIRST_CUT
      ? (tr === s.forest.trees[5] ? 0.86 * ease(seconds, 7.9, PARK_AT) : 0)
      : ease(t, 8, 8.9) * (1 - ease(t, 10.1, 11.1)) * (tr.x > 0 ? 0.94 : 0.27);
    tr.material.uniforms.uDim.value *= 1 - hide;
    tr.star.material.opacity *= 1 - hide;
    tr.starHalo.material.opacity *= 1 - hide;
    tr.material.uniforms.uBlur.value = blur * s.dpr;
    tr.star.material.opacity *= dim * 0.92;
    tr.starHalo.material.opacity *= dim * 1.6;
    tr.ground.material.opacity *= 0.5;
  }
  s.bokeh.level.value = dim * 0.82;
  s.bokeh.uScale.value = s.pointScale;
  s.bokeh.time.value = t;
}

function tick(n) {
  const t = n / FPS, seconds = t + SCORE_START;
  s._nextAutoAt = 1e6;
  if (n === 750) {
    s.startMorphToTree();
    s.morph.duration = 3;
    s.morph.hold = 0.118;
  }
  if (s.morphState === 'tree' && n < 1020) s.morphClock = -1;
  if (n === 1020) {
    s._startMorphToText();
    s.textMorph.duration = 1.48;
  }
  if (n === 1290) {
    s._startMorphToCar();
    s.morph.duration = s.textMorph.duration = 2.7;
  }
  for (const [at, x, y, pattern, paletteIndex, size] of fireworks)
    if (n === frameAt(at - 0.83)) {
      s.firework.launchAtNdcX(x, { targetNdcY: y, pattern, paletteIndex });
      const rocket = s.firework.rockets.at(-1);
      rocket.dur = 0.84;
      rocket.scale = size * 1.36;
    }
  s.carRig.position.x = driveX(seconds);
  if (seconds > DRIVE_START && seconds < PARK_AT - 0.34) s._emitEntryTrail(dt, r(seconds, DRIVE_START, PARK_AT));
  s.ground.material.uniforms.uApproach.value.set(s.carRig.position.x, 1 - ease(seconds, 7.5, PARK_AT));
  s.update(dt);
  const brake = r(seconds, PARK_AT - 0.34, PARK_AT + 0.27);
  s.carRig.rotation.z = 0.007 * sin(PI * brake);
  s.carRig.position.y = s.carBaseY;
  s.motes.material.uniforms.uOpacity.value = 0.47;
  s.fgSnow.material.uniforms.uOpacity.value = 0.43;
  s.snow.material.uniforms.uOpacity.value *= 0.78;
  s.morph.material.uniforms.uCut.value = 0.91 * ease(t, 17.35, 18.5) * (1 - ease(t, 21.53, 22.25));
  s.textMorph.material.uniforms.uSizeMul.value = 1.31 - 0.69 * ease(t, 21.51, 23.4);
  if (t >= 12.5 && t < 13) {
    s.carRig.visible = t < 12.83;
    s.morph.setOpacity(ease(t, 12.5, 12.8));
  }
  if (s.led) {
    s.led.tail.value = 1.0;
    s.led.strength.value = 0.72 + 0.24 * ease(t, 6.52, 6.86);
  }
  s.morph.setSizeMul(
    0.79 - 0.04 * ease(t, 12.8, 13.5) + 0.22 * ease(t, 14.7, 15.5) - 0.22 * ease(t, 21.5, 23.3),
  );
  s.firework.setScale(s.pointScale * 1.35);
  camera(t);
}
export async function setup() {
  const face = new FontFace('Brush', 'url(/tools/film/ma.ttf)');
  document.fonts.add(await face.load());
  customize();
  const letter = greeting(user.christmasYear, user.model);
  const offset = frameAt(SCORE_START);
  let now = frameAt(SCENE_START) - offset - 1;
  const out = document.createElement('canvas');
  out.width = 1920;
  out.height = 1080;
  const c = out.getContext('2d', { alpha: false });
  c.imageSmoothingQuality = 'high';
  const low = document.createElement('canvas');
  low.width = 480;
  low.height = 270;
  let lc = low.getContext('2d');
  const v = c.createRadialGradient(960, 597, 300, 960, 560, 1140);
  v.addColorStop(0, '#01041000');
  v.addColorStop(0.6, '#0105111a');
  v.addColorStop(1, '#01041190');
  const flash = new T.Vector3();
  return function frame(outputFrame) {
    const seconds = outputFrame / FPS;
    if (seconds < SCENE_START) {
      letter(c, seconds);
      return out;
    }
    const n = outputFrame - offset;
    while (now < n) tick(++now);
    const t = n / FPS,
      car = 1 - ease(t, 12.6, 12.97) + ease(t, 23.78, 24.15);
    s.carRig.visible = car > 0.9999;
    draw();
    c.drawImage(s.canvas, 0, 0, 1920, 1080);
    if (car > 0.0001 && car <= 0.9999) {
      s.carRig.visible = true;
      draw();
      c.save();
      c.globalAlpha = car;
      c.drawImage(s.canvas, 0, 0, 1920, 1080);
      c.restore();
    }
    if (seconds < PARK_AT) {
      // Soft paired lights and a pool on the ice make the distant car readable.
      const [x, y, z] = s.model.meta.lights?.front ?? [-2.132, 0.757, 0.648];
      c.save();
      c.globalCompositeOperation = 'screen';
      c.globalAlpha = 0.95 * (1 - ease(seconds, 7.45, PARK_AT));
      for (const sign of [-1, 1]) {
        flash.set(x, y, z * sign);
        s.model.group.localToWorld(flash);
        const radius = 1240 / flash.distanceTo(s.camera.position);
        flash.project(s.camera);
        const cx = (1 + flash.x) * 960, cy = (1 - flash.y) * 540;
        const glow = c.createRadialGradient(cx, cy, 0, cx, cy, radius);
        glow.addColorStop(0, '#ffffff');
        glow.addColorStop(0.09, '#e3f7ffed');
        glow.addColorStop(0.25, '#9acaff74');
        glow.addColorStop(1, '#5083dc00');
        c.fillStyle = glow;
        c.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      }
      c.restore();
    }
    if ((t > 6.5 && t < 8) || (t > 2.4 && t < 3.8) || (t > 24 && t < 26.2)) {
      const f =
        Math.exp(-(((t - 7.09) / 0.21) ** 2)) +
        0.62 * Math.exp(-(((t - 3.14) / 0.23) ** 2)) +
        0.68 * Math.exp(-(((t - 24.97) / 0.28) ** 2));
      const [x, y, z] = s.model.meta.lights?.front ?? [-2.132, 0.757, 0.648];
      flash.set(x, y, -z);
      s.model.group.localToWorld(flash);
      flash.project(s.camera);
      c.save();
      c.translate((1 + flash.x) * 960, (1 - flash.y) * 540);
      c.globalCompositeOperation = 'screen';
      c.globalAlpha = f;
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 120);
      g.addColorStop(0, '#f2feff');
      g.addColorStop(0.12, '#91c4f1a0');
      g.addColorStop(0.43, '#64bbff35');
      g.addColorStop(1, '#3da1ff00');
      c.fillStyle = g;
      c.fillRect(-120, -120, 240, 240);
      c.rotate(0.065);
      c.scale(2.75, 0.041);
      c.fillRect(-120, -120, 240, 240);
      c.restore();
    }
    lc.drawImage(out, 0, 0, 480, 270);
    c.save();
    c.globalCompositeOperation = 'screen';
    c.globalAlpha = 0.24;
    c.filter = 'blur(12px) brightness(1.15) contrast(1.32)';
    c.drawImage(low, 0, 0, 1920, 1080);
    c.restore();
    c.fillStyle = v;
    c.fillRect(0, 0, 1920, 1080);
    titles(c, t);
    if (seconds < DRIVE_START + 0.25) letter(c, seconds);
    return out;
  };
}
