import * as THREE from 'three';
import { createStudioEnvironment } from '../environment.js';
import {
  createSkyDome, createStars, createGround, createSnow, createForegroundSnow,
  createMotes, createWorldSparks, createCarShadow,
} from './atmosphere.js';
import { TreeForest } from './forest.js';
import { FireworkSystem } from './fireworks.js';
import { CarTreeMorph, TextMorph, sampleCarSurface } from './morph.js';
import { createGlowTexture, createSoftRingTexture } from './textures.js';
import { MeteorField, SnowBurst, StarShower, FestiveDust, AmbientSnowflakes } from './sky-extras.js';
import { WelcomeLights } from './welcome.js';
import { enhanceTireMaterials } from './tire-material.js';
import { clamp, lerp, smoothstep, easeOutCubic, easeOutQuart, easeInOutCubic, mulberry32 } from '../utils.js';

const TAU = Math.PI * 2;
const DRAG_AZ = 0.0032; // radians per CSS pixel — a touch quicker than V3
const DRAG_EL = 0.0024;

export class ChristmasStage {
  constructor({ canvas, reducedMotion = false, callbacks = {} }) {
    this.canvas = canvas;
    this.reduced = reducedMotion;
    this.callbacks = callbacks;
    this.started = false;
    this.entering = false;
    this.arrived = false;
    this.inputReady = false;
    this.allGrown = false;
    // Post-arrival cinematic: a 7s slow orbit, then the car becomes a tree.
    // Legacy interaction / packaging tests can opt out with this init flag.
    this.autoTourEnabled = !reducedMotion && !(typeof window !== 'undefined' && window.__YU7_DISABLE_AUTO);
    this._arrivalOrbit = null;
    this._tourCancelled = false;
    this.audioReady = false;

    this.time = 0;
    this.entryDur = reducedMotion ? 0.32 : 3.3;
    this.treeStart = Math.max(0, this.entryDur - 0.05);
    this.growDur = reducedMotion ? 0.35 : 1.65;
    this.delayScale = reducedMotion ? 0.22 : 0.86;
    this.rng = mulberry32(1251225);

    this.azVel = 0;
    this.dragging = false;
    this.pointers = new Map();
    this.dragState = null;
    this.pinchStart = null;
    this._raf = 0;
    this._lastTs = 0;
    this.fps = 60;
    this._fpsTime = 0;
    this._fpsFrames = 0;
    this.autoQueue = [];
    this._nextAutoAt = Infinity;
    this.userFireworks = 0;
    this.autoFireworks = 0;
    this.trailAcc = 0;

    this.renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, powerPreference: 'high-performance',
      alpha: false, stencil: false, depth: true,
    });
    this.maxDpr = 1.25;
    this.dpr = 1;
    this.quality = 2;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setClearColor('#020a08', 1);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#020a08');
    this.scene.environment = createStudioEnvironment(this.renderer);

    this.camera = new THREE.PerspectiveCamera(27, 1, 0.1, 260);
    this.scene.add(this.camera);

    this.scene.add(new THREE.HemisphereLight(new THREE.Color('#bcd4ff'), new THREE.Color('#07160f'), 0.3));
    const key = new THREE.DirectionalLight(new THREE.Color('#ffe4bf'), 2.15);
    key.position.set(-4, 6.5, 5);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(new THREE.Color('#9cc9ff'), 2.35);
    rim.position.set(5, 4.5, -6);
    this.scene.add(rim);
    const lift = new THREE.DirectionalLight(new THREE.Color('#ffd59b'), 0.55);
    lift.position.set(-2.5, 2.2, 4.5);
    this.scene.add(lift);
    this.studioLights = [key, rim, lift];

    this.sky = createSkyDome(this.scene);
    this.stars = createStars(this.scene, { reduced: reducedMotion });
    this.ground = createGround(this.scene);
    this.snow = createSnow(this.scene, { reduced: reducedMotion });
    this.fgSnow = createForegroundSnow(this.camera, { reduced: reducedMotion });
    this.motes = createMotes(this.scene, { reduced: reducedMotion });
    this.sparks = createWorldSparks(this.scene, { max: reducedMotion ? 180 : 380 });

    this.forest = new TreeForest(this.scene, { reduced: reducedMotion });
    this.forest.onTreeLit = (tree) => this._celebrateTree(tree);

    // V7 — car ⇄ particle tree ⇄ “圣诞快乐” morph cloud.
    const morphCount = reducedMotion ? 8000 : (window.innerWidth < 700 ? 22000 : 42000);
    this.morph = new CarTreeMorph(this.scene, { count: morphCount, reduced: reducedMotion, originY: 1.2 });
    const textCount = reducedMotion ? 2500 : (window.innerWidth < 700 ? 5000 : 10000);
    this.textMorph = new TextMorph(this.scene, { count: textCount });
    this.morphState = 'car'; // car | toTree | tree | toText | text | toCar
    this.morphClock = 0;
    this._morphReady = false;
    this._forestDim = 1; this._forestDimTarget = 1;
    this._morphRigSaved = null;
    this._raycaster = new THREE.Raycaster();
    this._carBox = new THREE.Box3();
    this._tmpNdc = new THREE.Vector2();
    this._tmpVec = new THREE.Vector3();
    this._pulsePlane = new THREE.Plane();
    this._pulseCenter = new THREE.Vector3();
    this._pulseDir = new THREE.Vector3();
    this._pulsePoint = new THREE.Vector3();
    this.morphStar = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.forest.starTexture, transparent: true, depthWrite: false, depthTest: true, fog: false,
      blending: THREE.AdditiveBlending, color: new THREE.Color('#fff1c8'), opacity: 0,
    }));
    this.morphStar.renderOrder = 11;
    this.morphStar.visible = false;
    this.morphStarOpacity = 0;
    this.morphStar.position.set(0, 5.58, 0);
    this.morphStar.scale.setScalar(0.95);
    this.scene.add(this.morphStar);
    // V9 · a broad, honey-coloured light bloom behind the golden fir — gives
    // the dense particles the warm "glowing" body of the reference screenshot.
    this.heroGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: createGlowTexture(128), transparent: true, depthWrite: false, depthTest: true,
      fog: false, blending: THREE.AdditiveBlending, color: new THREE.Color('#ffb45c'), opacity: 0,
    }));
    this.heroGlow.position.set(0, 2.55, 0.05);
    this.heroGlow.scale.set(7.0, 8.4, 1);
    this.heroGlow.renderOrder = 7;
    this.heroGlow.visible = false;
    this.heroGlowOpacity = 0;
    this.scene.add(this.heroGlow);
    this._camShot = null;
    this.viewTargetY = 1.16;
    this.meteors = new MeteorField(this.camera, { reduced: reducedMotion });
    this.snowBurst = new SnowBurst(this.scene, { reduced: reducedMotion });
    this.starShower = new StarShower(this.scene, { reduced: reducedMotion });
    this.festiveDust = new FestiveDust(this.scene, { reduced: reducedMotion });
    this.ambientFlakes = new AmbientSnowflakes(this.scene, { reduced: reducedMotion });
    this._snowLevel = 1;
    this._textBurstAge = -1;
    const ringMaterial = new THREE.SpriteMaterial({
      map: createSoftRingTexture(128), color: new THREE.Color('#ffe2a4'),
      transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    });
    this.textBurstRing = new THREE.Sprite(ringMaterial);
    this.textBurstRing.visible = false; this.textBurstRing.renderOrder = 12;
    this.scene.add(this.textBurstRing);
    const flashMaterial = new THREE.SpriteMaterial({
      map: createGlowTexture(128), color: new THREE.Color('#fff3d2'),
      transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    });
    this.textBurstFlash = new THREE.Sprite(flashMaterial);
    this.textBurstFlash.visible = false; this.textBurstFlash.renderOrder = 12;
    this.scene.add(this.textBurstFlash);

    this.firework = new FireworkSystem({
      camera: this.camera, reducedMotion,
      onBurst: ({ pan, scale, pattern }) => this.callbacks.onBurst?.({ pan, scale, pattern }),
      onWhoosh: ({ pan, auto }) => this.callbacks.onWhoosh?.({ pan, auto }),
    });
    this.scene.add(this.camera); // already added; keeps camera-child fireworks in graph

    this.carRig = new THREE.Group();
    this.carRig.name = 'yu7-car-rig';
    this.scene.add(this.carRig);
    this.carRig.rotation.y = Math.PI;
    this.startX = -8.1;
    this.carBaseY = 0.012;
    this.carRig.position.set(this.startX, this.carBaseY, 0);
    this.carRig.visible = false;

    this.hero = { az: 0.78, el: 0.16, radius: 10.12, fov: 27, targetY: 1.16, targetZ: 0 };
    this.intro = this._makeIntro(this.hero);
    this.rig = { az: this.hero.az, el: this.hero.el, radius: this.hero.radius, azTarget: this.hero.az, elTarget: this.hero.el, radiusTarget: this.hero.radius };

    this.model = null;
    this.paintMaterials = [];
    this.paintFrom = new THREE.Color('#9ea2a7');
    this.paintTo = new THREE.Color('#9ea2a7');
    this.paintMix = 1;
    this.paintMixDur = 0.72;
    this.accentFrom = new THREE.Color('#dfe7ff');
    this.accentTo = new THREE.Color('#dfe7ff');
    this.accent = new THREE.Color('#dfe7ff');
    this.headSprites = [];
    this.wheelGlowSprites = [];
    this.wheelPivots = [];
    this.wheelAngle = 0;
    this.wheelRadius = 0.363;
    this._lastCarX = this.startX;

    this._onResize = this._onResize.bind(this);
    this._frame = this._frame.bind(this);
    this._bindPointer();
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibility);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', this._onResize);

    this._refreshSize(true);
    this._applyCamera(0, true);
    this._disposeListenersBound = false;
  }

  /* ─────────────────────────────── Setup helpers ─────────────────────────────── */

  _makeIntro(hero) {
    return {
      ...hero,
      az: hero.az - 0.32,
      el: hero.el + 0.07,
      radius: hero.radius * 1.55,
      fov: hero.fov - 2.6,
    };
  }

  _refreshSize(initial = false) {
    const w = Math.max(320, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(480, this.canvas.clientHeight || window.innerHeight);
    const aspect = w / h;
    this.cssW = w; this.cssH = h;
    this.camera.aspect = aspect;

    if (aspect < 0.72) {
      this.hero = { az: 0.98, el: 0.18, radius: 15.9, fov: 37, targetY: 1.62, targetZ: 0 };
    } else if (aspect < 1.12) {
      this.hero = { az: 0.88, el: 0.17, radius: 12.4, fov: 31, targetY: 1.3, targetZ: 0 };
    } else {
      this.hero = { az: 0.78, el: 0.16, radius: 10.12, fov: 27, targetY: 1.16, targetZ: 0 };
    }
    // Leave room for the tall cabin and the full side profile on narrow phones.
    if (this.model?.isSkyNomad) {
      this.hero.targetY += .17;
      const span = this.model.bounds.size[0] + .6;
      const halfFov = THREE.MathUtils.degToRad(this.hero.fov / 2);
      this.hero.radius = Math.max(this.hero.radius, span / (2 * aspect * Math.tan(halfFov)));
    }
    this.intro = this._makeIntro(this.hero);
    this.camera.fov = this.hero.fov;
    this.camera.updateProjectionMatrix();

    // Performance first: 1.25× is enough for soft snow and metallic paint, while
    // 1.5–2× on Retina panels costs ~2× the pixel fill for very little gain.
    this.maxDpr = Math.min(window.devicePixelRatio || 1, aspect < 0.82 ? 1.0 : 1.25);
    if (initial) {
      this.dpr = Math.min(this.maxDpr, this.reduced ? 0.85 : this.maxDpr);
      this.quality = 2;
    } else {
      this.dpr = Math.min(this.dpr, this.maxDpr);
    }

    if (initial || !this.started) {
      this.rig = { az: this.hero.az, el: this.hero.el, radius: this.hero.radius, azTarget: this.hero.az, elTarget: this.hero.el, radiusTarget: this.hero.radius };
      this.viewTargetY = this.hero.targetY;
    } else if (!this.entering && this.morphState === 'car') {
      this.rig.az = this.hero.az; this.rig.el = this.hero.el; this.rig.radius = this.hero.radius;
      this.rig.azTarget = this.hero.az; this.rig.elTarget = this.hero.el; this.rig.radiusTarget = this.hero.radius;
      this.azVel = 0;
      this.viewTargetY = this.hero.targetY;
    }
    this._applyRendererSize();
  }

  _applyRendererSize() {
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.cssW, this.cssH, false);
    this._updatePointScales();
  }

  _updatePointScales() {
    const bufferH = this.cssH * this.dpr;
    const scale = bufferH / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    this.pointScale = scale;
    for (const key of ['snow', 'fgSnow', 'motes']) {
      const m = this[key]?.material;
      if (m) m.uniforms.uScale.value = scale;
    }
    this.sparks.material.uniforms.uScale.value = scale;
    this.forest.setScale(scale, 1);
    this.morph?.setScale(scale, 1);
    this.textMorph?.setScale(scale, 1);
    this.snowBurst?.setScale(scale, 1);
    this.starShower?.setScale(scale, 1);
    this.festiveDust?.setScale(scale, 1);
    this.ambientFlakes?.setScale(scale, 1);
    this.firework.setScale(scale);
    this.stars.material.uniforms.uPixelRatio.value = this.dpr;
    for (const key of ['snow', 'fgSnow', 'motes', 'sky', 'ground']) {
      const m = this[key]?.material;
      if (m?.uniforms?.uTime) m.uniforms.uTime.value = this.time;
    }
  }

  /* ─────────────────────────────── Model / paint ─────────────────────────────── */

  setModel(model) {
    this.model = model;
    if (model.isSkyNomad) this._refreshSize();
    if (model.modelId !== 'yu7') {
      // Reduce the warm/cool split across the doors and hood without changing
      // the colour of the forest, ground or the HDR reflection panels.
      const neutral = new THREE.Color(0.7, 0.7, 0.7);
      for (const light of this.studioLights) light.color.lerp(neutral, 0.5);
    }
    this.carRig.name = `${model.modelId}-car-rig`;
    this.paintMaterials = model.paintMaterials || [];
    this.carRig.add(model.root);
    this.hiddenInterior = 0;
    this.visibleTris = 0;
    for (const mesh of model.meshes) {
      mesh.castShadow = false; mesh.receiveShadow = false;
      const tris = mesh.geometry.index ? mesh.geometry.index.count / 3 : 0;
      // The tinted cabin glass hides most interior detail anyway. Skipping these
      // 15 meshes removes ~292k triangles and 15 draw calls with almost no visual loss.
      if (/^内饰/.test(mesh.name)) {
        mesh.visible = false;
        this.hiddenInterior += tris;
      } else {
        this.visibleTris += tris;
      }
    }
    // Combine the tiny baked highlights with our HDR studio: keep details, tame the
    // baked light map so the custom night lighting reads cleanly.
    for (const mat of model.materials) {
      if (mat.userData?.isPaint) {
        mat.lightMapIntensity = 0.35;
        mat.specularIntensity = 1.1;
        mat.needsUpdate = true;
      }
      if (mat.name === '前后车灯' && mat.isMeshBasicMaterial) {
        mat.userData.isHeadlight = true;
      }
    }
    this.carShadow = createCarShadow(this.carRig);
    this._addCarGlow();
    // SkyNomad tyres carry their own sidewall lettering and tread atlas.
    if (model.modelId === 'yu7') enhanceTireMaterials(model.materials);
    this._setupWheels(model);
    if (model.isSkyNomad) {
      this.carShadow.scale.set(1.12, 1.24, 1);
      this.carShadow.material.opacity = .98;
      for (const pivot of this.wheelPivots) {
        const contact = this.carShadow.clone();
        contact.position.copy(pivot.position).add(model.group.position);
        contact.position.y = .006;
        contact.scale.set(.14, .24, 1);
        this.carRig.add(contact);
      }
    }
    this._initMorph();
    this.carRig.visible = false;
  }

  /**
   * The showroom bundle merges all tyres / rims by material, so a wheel spin is
   * impossible on the source meshes. Split the wheel-related triangles into
   * four pivots (front/rear × left/right), leaving calipers untouched, and
   * roll those pivots around their local Z axle.
   */
  _setupWheels(model) {
    const sources = model.meshes.filter((m) => /轮胎|轮辋|轮毂螺丝|刹车盘/.test(m.name));
    if (!sources.length) return;
    const keys = ['F-', 'F+', 'R-', 'R+'];
    const subsets = new Map(keys.map((k) => [k, new Map()]));
    const tireBounds = new Map();
    for (const mesh of sources) {
      const geo = mesh.geometry;
      const pos = geo.attributes.position.array;
      const index = geo.index.array;
      const isTire = /^轮胎/.test(mesh.name);
      for (let i = 0; i < index.length; i += 3) {
        const a = index[i], b = index[i + 1], c = index[i + 2];
        const cx = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3;
        const cz = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
        const key = (cx < 0 ? 'F' : 'R') + (cz < 0 ? '-' : '+');
        let bucket = subsets.get(key).get(mesh);
        if (!bucket) { bucket = []; subsets.get(key).set(mesh, bucket); }
        bucket.push(a, b, c);
        if (isTire) {
          let bd = tireBounds.get(key);
          if (!bd) { bd = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }; tireBounds.set(key, bd); }
          for (const vi of [a, b, c]) {
            for (let d = 0; d < 3; d += 1) {
              const v = pos[vi * 3 + d];
              if (v < bd.min[d]) bd.min[d] = v;
              if (v > bd.max[d]) bd.max[d] = v;
            }
          }
        }
      }
    }

    const centers = {};
    let radius = 0;
    for (const key of keys) {
      const bd = tireBounds.get(key);
      if (!bd || !Number.isFinite(bd.min[0])) continue;
      centers[key] = new THREE.Vector3(
        (bd.min[0] + bd.max[0]) / 2,
        (bd.min[1] + bd.max[1]) / 2,
        (bd.min[2] + bd.max[2]) / 2,
      );
      radius = Math.max(radius, (bd.max[1] - bd.min[1]) / 2);
    }
    if (radius > 0) this.wheelRadius = radius;

    const pivots = [];
    for (const key of keys) {
      const center = centers[key];
      if (!center) continue;
      const pivot = new THREE.Group();
      pivot.name = `wheel-pivot-${key}`;
      pivot.position.copy(center);
      for (const [src, tris] of subsets.get(key)) {
        const geo = new THREE.BufferGeometry();
        // Tyres need wheel-centred positions for the procedural rubber shader
        // (vTirePos is local: radial XY + axial Z). Other wheel parts keep the
        // original geometry and are offset by mesh.position instead.
        geo.setAttribute('normal', src.geometry.attributes.normal);
        geo.setAttribute('uv', src.geometry.attributes.uv);
        geo.setIndex(new THREE.BufferAttribute(new Uint32Array(tris), 1));
        let positionAttr = src.geometry.attributes.position;
        let meshOffset = center.clone().multiplyScalar(-1);
        if (/^轮胎/.test(src.name)) {
          const srcPos = src.geometry.attributes.position.array;
          const shifted = new Float32Array(srcPos.length);
          for (let i = 0; i < srcPos.length; i += 3) {
            shifted[i] = srcPos[i] - center.x;
            shifted[i + 1] = srcPos[i + 1] - center.y;
            shifted[i + 2] = srcPos[i + 2] - center.z;
          }
          positionAttr = new THREE.BufferAttribute(shifted, 3);
          meshOffset = new THREE.Vector3();
          geo.boundingSphere = null;
        } else {
          geo.boundingSphere = src.geometry.boundingSphere?.clone() || null;
        }
        geo.setAttribute('position', positionAttr);
        const mesh = new THREE.Mesh(geo, src.material);
        mesh.name = `${src.name} · ${key}`;
        mesh.userData.wheel = key;
        mesh.castShadow = false; mesh.receiveShadow = false;
        mesh.position.copy(meshOffset);
        pivot.add(mesh);
      }
      model.group.add(pivot);
      pivots.push(pivot);
    }
    for (const mesh of sources) mesh.visible = false;
    this.wheelPivots = pivots;
  }

  /**
   * Sample the parked YU7 from its visible triangles (wheels included) into
   * the morph cloud's local frame. Sampled once while the loader is still up.
   */
  _initMorph() {
    if (!this.morph || this._morphReady) return;
    const savedPos = this.carRig.position.clone();
    const savedRot = this.carRig.rotation.clone();
    this.carRig.position.set(0, this.carBaseY, 0);
    this.carRig.rotation.set(0, Math.PI, 0);
    this.carRig.updateMatrixWorld(true);
    let car = null;
    try {
      // model.root only — not the 6 m contact-shadow plane that also lives
      // under carRig (sampling it would smear the silhouette across the snow).
      car = sampleCarSurface(this.model.root, this.morph.count, this.morph.originY);
    } finally {
      this.carRig.position.copy(savedPos);
      this.carRig.rotation.copy(savedRot);
      this.carRig.updateMatrixWorld(true);
    }
    this.morph.setCarTargets(car, this.accent);
    // Axis-aligned click volume for the parked YU7 (the rig is only yawed π,
    // so a world AABB hugs the car far better than a huge sphere).
    const box = new THREE.Box3();
    for (let i = 0; i < car.length; i += 3) {
      box.expandByPoint(this._tmpVec.set(car[i], car[i + 1] + this.morph.originY, car[i + 2]));
    }
    box.expandByScalar(0.08);
    this._carBox.copy(box);
    const hitMeshes = [];
    this.model.root.traverse((o) => { if (o.isMesh && o.visible) hitMeshes.push(o); });
    this._carHitMeshes = hitMeshes;
    this.morph.buildTree();
    this.morph.snapToCar();
    this.morph.hide();
    this._morphReady = true;
  }

  /* ─────────────────────────────── Morph state ─────────────────────────────── */

  /** A slow, easing-only camera move used while the car / tree is morphing. */
  _beginCameraShot(to, duration) {
    this._camShot = {
      t: 0,
      dur: Math.max(0.05, duration),
      from: { az: this.rig.az, el: this.rig.el, radius: this.rig.radius, targetY: this.viewTargetY },
      to: { az: to.az, el: to.el, radius: to.radius, targetY: to.targetY },
    };
    this.azVel = 0;
    this.rig.azTarget = this.rig.az;
    this.rig.elTarget = this.rig.el;
    this.rig.radiusTarget = this.rig.radius;
  }

  // Web-only dedication. The film renderer retains its original animation.
  setDedication(nickname) {
    this.textMorph.setNickname(nickname);
    // Align the halo with the visible near and far lamp, not the nose tip.
    const [x, y, z] = this.model.modelId === 'su7' ? [-2.28, .66, .68] : this.model.meta.lights?.front ?? [-2.21, .78, .65];
    this.headSprites.forEach((sprite, i) => sprite.position.set(x, y, i ? -z : z));
    this.welcome = new WelcomeLights(this);
  }

  takeControl() {
    this._tourCancelled = true;
    this._arrivalOrbit = null;
  }

  _startArrivalOrbit() {
    if (!this.autoTourEnabled || this._tourCancelled) return;
    this._arrivalOrbit = { t: 0, dur: 7, sweep: 0.26, applied: 0 };
  }

  _updateArrivalOrbit(dt) {
    const orbit = this._arrivalOrbit;
    if (!orbit) return;
    orbit.t += dt;
    const progress = clamp(orbit.t / orbit.dur, 0, 1);
    const eased = easeInOutCubic(progress);
    const step = orbit.sweep * eased;
    const delta = step - orbit.applied;
    orbit.applied = step;
    if (delta !== 0) {
      this.rig.az += delta;
      this.rig.azTarget += delta;
    }
    if (progress >= 1) {
      this._arrivalOrbit = null;
      if (this.morphState === 'car' && this.arrived && this.inputReady) {
        this.startMorphToTree();
      }
    }
  }

  _updateCameraShot(dt) {
    const shot = this._camShot;
    if (!shot) return;
    shot.t = Math.min(1, shot.t + dt / shot.dur);
    const e = easeInOutCubic(shot.t);
    this.rig.az = lerp(shot.from.az, shot.to.az, e);
    this.rig.el = lerp(shot.from.el, shot.to.el, e);
    this.rig.radius = lerp(shot.from.radius, shot.to.radius, e);
    this.viewTargetY = lerp(shot.from.targetY, shot.to.targetY, e);
    this.rig.azTarget = this.rig.az;
    this.rig.elTarget = this.rig.el;
    this.rig.radiusTarget = this.rig.radius;
    if (shot.t >= 1) this._camShot = null;
  }

  /** Clicking the parked car (or the top-right button) bursts it into stardust. */
  startMorphToTree() {
    if (!this._morphReady || !this.inputReady || !this.arrived || this.entering) return false;
    if (this.morphState !== 'car') return false;
    this._arrivalOrbit = null;

    const duration = this.reduced ? 0.8 : 2.8;
    this.morph.snapToCar();
    this.morph.setOpacity(0);
    this.morph.setSizeMul(1);
    this.morphState = 'toTree';
    this.morphClock = 0;
    // The real car stays on screen for the first beat while the star shell
    // fades up over its surface; it is hidden once the cover is complete.
    this.morph.begin('tree', {
      duration,
      burst: this.reduced ? 0.25 : 1.25,
      hold: this.reduced ? 0.05 : 0.085,
      grow: true,
      helix: this.reduced ? 0.55 : 1,
    });

    this._morphRigSaved = {
      az: this.rig.az, el: this.rig.el, radius: this.rig.radius, targetY: this.viewTargetY,
    };
    // Frame the hero tree (5.4 tall) with a slow orbit + higher camera.
    const needRadius = 3.45 / Math.tan(THREE.MathUtils.degToRad(this.hero.fov / 2));
    this._beginCameraShot({
      az: this.rig.az + (this.reduced ? 0.18 : 0.62),
      el: Math.min(0.62, this.rig.el + (this.reduced ? 0.05 : 0.24)),
      radius: Math.max(this.rig.radius, needRadius),
      targetY: 2.75,
    }, duration);

    this.textMorph.hide();
    this.textMorph.material.uniforms.uOpacity.value = 1;
    this.morphStarOpacity = 0; this.morphStar.visible = false;
    this.heroGlowOpacity = 0; this.heroGlow.visible = false; this.heroGlow.material.opacity = 0;
    this._forestDimTarget = 0.26;
    this.autoQueue.length = 0;
    this._nextAutoAt = Infinity;
    this.callbacks.onMorphState?.('toTree');
    return true;
  }

  _startMorphToText() {
    if (this.morphState !== 'tree' && this.morphState !== 'toTree') return false;
    const center = new THREE.Vector3(0, 2.55, 0).addScaledVector(
      new THREE.Vector3(0, 0, 1).applyQuaternion(this.camera.quaternion), 0.42,
    );
    this.textMorph.startFromTree({
      camera: this.camera,
      tree: this.morph.tree,
      treeCol: this.morph.treeCol,
      originY: this.morph.originY,
      duration: this.reduced ? 0.5 : 1.55,
      burst: this.reduced ? 0.35 : 2.2,
    });
    this.textMorph.material.uniforms.uSizeMul.value = this.reduced ? 1.05 : 1.14;
    // V10 · a quick flash, then bright meteor-headed sparks burst out and rain
    // down with soft tails. The old growing shock ring was reading as a halo.
    this.textBurstFlash.position.copy(center);
    this.textBurstFlash.scale.setScalar(0.6);
    this.textBurstFlash.material.opacity = 0.85;
    this.textBurstRing.visible = false;
    this.textBurstFlash.visible = true;
    this._textBurstAge = 0;
    this.starShower.burst(center);
    this.snowBurst.burst(center);
    this.morphState = 'toText';
    this.morphClock = 0;
    this.callbacks.onMorphState?.('toText');
    return true;
  }

  _startMorphToCar() {
    if (this.morphState !== 'tree' && this.morphState !== 'text') return false;
    this.morph.cancelPulse();
    this.textMorph.cancelPulse();
    const duration = this.reduced ? 0.7 : 2.4;
    this.morph.bakeOrientation();
    this.snowBurst.fadeOut(0.45);
    this.starShower.fadeOut(0.3);
    this._textBurstAge = -1; this.textBurstRing.visible = false; this.textBurstFlash.visible = false;
    // “变成车” returns to the hero car framing, not to whatever angle the
    // auto-tour or a drag left us at.  (This is the home view for the current
    // viewport aspect.)
    this._beginCameraShot({
      az: this.hero.az, el: this.hero.el, radius: this.hero.radius, targetY: this.hero.targetY,
    }, duration);
    this._morphRigSaved = null;
    this.morph.setOpacity(1);
    this.morph.setSizeMul(1);
    this.morph.begin('car', {
      duration,
      burst: this.reduced ? 0.25 : 0.8,
      swirl: this.reduced ? 0.12 : 0.5,
    });
    if (this.morphState === 'text') {
      this.textMorph.beginToCar({
        car: this.morph.car, carCol: this.morph.carCol, originY: this.morph.originY,
        duration, burst: this.reduced ? 0.2 : 0.6,
      });
    } else {
      this.textMorph.hide();
    }
    this.morphState = 'toCar';
    this.morphClock = 0;
    this._forestDimTarget = 1;
    this.callbacks.onMorphState?.('toCar');
    return true;
  }

  /** Top-right “变成树 / 变成车” toggle. */
  toggleMorph() {
    if (this.morphState === 'car') return this.startMorphToTree();
    if (this.morphState === 'tree' || this.morphState === 'text') return this._startMorphToCar();
    return false;
  }

  _updateMorph(dt) {
    const morph = this.morph;
    if (!morph || !this._morphReady) return;
    const textDone = this.textMorph.update(dt, this.time);
    const completed = morph.update(dt, this.time, this.camera);

    if (this.morphState === 'toTree') {
      // Fade the star shell up over the still-visible car, then drop the car
      // exactly when the dense cover is fully opaque (no hard swap).
      const cover = smoothstep(0, 0.085, morph.progress);
      morph.setOpacity(cover);
      if (morph.progress >= 0.085 && this.carRig.visible) this.carRig.visible = false;
      if (completed) {
        this.morphState = 'tree'; this.morphClock = 0;
        morph.setOpacity(1);
        this.carRig.visible = false;
        this.callbacks.onMorphState?.('tree');
      }
    } else if (this.morphState === 'tree') {
      this.morphClock += dt;
      if (this.morphClock > (this.reduced ? 0.1 : 0.25)) this._startMorphToText();
    } else if (this.morphState === 'toText') {
      // Let the starry fir step back a touch while the wish particles bloom
      // across its middle, so both the tree and the words stay readable.
      const dim = 1 - smoothstep(0, 0.45, this.textMorph.progress) * 0.38;
      morph.setOpacity(dim);
      if (textDone) {
        this.morphState = 'text'; this.morphClock = 0;
        this.callbacks.onMorphState?.('text');
        if (this.welcome && !this.reduced) this.sendHeart();
      }
    } else if (this.morphState === 'toCar') {
      const p = morph.progress;
      if (p > 0.9) {
        const fade = 1 - smoothstep(0.9, 1, p);
        morph.setOpacity(fade);
        this.textMorph.material.uniforms.uOpacity.value = fade;
        this.carRig.visible = true;
      }
      if (completed) {
        this.morphState = 'car'; this.morphClock = 0;
        morph.hide();
        this.textMorph.hide();
        morph.setOpacity(1);
        this.textMorph.material.uniforms.uOpacity.value = 1;
        this.carRig.visible = true;
        this.callbacks.onMorphState?.('car');
      }
    }

    if (Math.abs(this._forestDim - this._forestDimTarget) > 0.002) {
      this._forestDim += (this._forestDimTarget - this._forestDim) * Math.min(1, dt * 2.2);
      this.forest.setDim(this._forestDim);
    }
    if (this.welcome) {
      const space = morph.material.uniforms.uWishSpace;
      const showing = this.morphState === 'toText' || this.morphState === 'text';
      space.value += ((showing ? 0.74 : 0) - space.value) * Math.min(dt * 6, 1);
    }
    const starTarget = (this.morphState === 'tree' || this.morphState === 'toText' || this.morphState === 'text'
      || (this.morphState === 'toTree' && morph.progress > 0.8)) ? 1 : 0;
    this.morphStarOpacity += (starTarget - this.morphStarOpacity) * Math.min(1, dt * 6);
    if (this.morphStarOpacity > 0.01) {
      this.morphStar.visible = true;
      this.morphStar.material.opacity = this.morphStarOpacity;
      this.morphStar.scale.setScalar(0.92 + 0.1 * Math.sin(this.time * 2.7) + 0.12 * this.morphStarOpacity);
    } else {
      this.morphStar.visible = false;
    }

    // Warm bloom body: strongest on the bare fir, a touch quieter behind the
    // wish text so the glyphs stay readable. It follows the same alive states.
    const haloOn = this.morphState === 'tree' || this.morphState === 'toText'
      || this.morphState === 'text' || (this.morphState === 'toTree' && morph.progress > 0.8);
    const haloMax = (this.morphState === 'text' || this.morphState === 'toText') ? 0.115 : 0.17;
    this.heroGlowOpacity += ((haloOn ? haloMax : 0) - this.heroGlowOpacity) * Math.min(1, dt * 2.5);
    if (this.heroGlowOpacity > 0.004) {
      this.heroGlow.visible = true;
      this.heroGlow.material.opacity = this.heroGlowOpacity * (0.93 + 0.07 * Math.sin(this.time * 1.6));
    } else {
      this.heroGlow.visible = false;
    }

    // Keep the hero tree alive: a slow turn around its axis plus a shared
    // wind wave through the point shader (the car/return pose fades it out).
    const alive = this.morphState === 'tree' || this.morphState === 'toText' || this.morphState === 'text';
    if (!this.reduced && alive) this.morph.group.rotation.y += dt * 0.16;
    const swayTarget = alive ? 0.034
      : (this.morphState === 'toTree' && morph.progress > 0.55 ? 0.02 : 0);
    const sway = morph.material.uniforms.uSway;
    if (sway) sway.value += (swayTarget - sway.value) * Math.min(1, dt * 2.6);
    const textSway = this.textMorph.material.uniforms.uSway;
    if (textSway) {
      const target = (this.morphState === 'text' || this.morphState === 'toText') ? 0.008 : 0;
      textSway.value += (target - textSway.value) * Math.min(1, dt * 2.6);
    }

    // Snow gets a little denser / brighter for the tree and wish sequence.
    const snowTarget = (alive || this.morphState === 'toTree') ? 1.35 : 1;
    this._snowLevel += (snowTarget - this._snowLevel) * Math.min(1, dt * 2.0);
    this.snow.material.uniforms.uOpacity.value = 0.72 * this._snowLevel;
    this.fgSnow.material.uniforms.uOpacity.value = 0.26 * this._snowLevel;

    this.meteors.update(dt, this.time, this.camera);
    this.snowBurst.update(dt, this.time);
    this.starShower.update(dt, this.time);
    if (this._textBurstAge >= 0) {
      this._textBurstAge += dt;
      const e = Math.min(1, this._textBurstAge / 0.28);
      const q = 1 - e;
      this.textBurstFlash.scale.setScalar(0.6 + e * 1.3);
      this.textBurstFlash.material.opacity = Math.pow(q, 2.4) * 0.85;
      if (e >= 1) {
        this._textBurstAge = -1;
        this.textBurstRing.visible = false;
        this.textBurstFlash.visible = false;
      }
    }
  }

  _addCarGlow() {
    const glow = createGlowTexture(128);
    this._glowTex = glow;
    const addSprite = (x, y, z, color, scale, opacity) => {
      const mat = new THREE.SpriteMaterial({
        map: glow, color: new THREE.Color(color), transparent: true, opacity,
        depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(x, y, z); sp.scale.setScalar(scale); sp.renderOrder = 20;
      sp.userData.baseOpacity = opacity;
      sp.material.opacity = 0;
      this.carRig.add(sp);
      return sp;
    };
    // Tail lamps (rear is +X) and headlamps (front is -X).
    const pair = ([x, y, z], ...style) => [1, -1].map(side => addSprite(x, y, z * side, ...style));
    const lights = this.model.meta.lights;
    this.headSprites = pair(lights?.front ?? [-2.48, 0.82, 0.64], '#ffdcae', 0.15, 0.38);
    this.tailSprites = pair(lights?.rear ?? [2.42, 0.93, 0.56], '#ff3547', 0.17, 0.52);
  }

  setPaint(paint, immediate = false) {
    if (!paint) return;
    const target = new THREE.Color(paint.body);
    const accent = new THREE.Color(paint.glow);
    if (!this.paintMaterials.length || immediate) {
      this.paintTo.copy(target); this.paintFrom.copy(target); this.paintMix = 1;
      this.accentTo.copy(accent); this.accentFrom.copy(accent); this.accent.copy(accent);
      for (const m of this.paintMaterials) m.color.copy(target);
      this._applyAccent();
      return;
    }
    this.paintFrom.copy(this.paintMaterials[0].color);
    this.paintTo.copy(target);
    this.accentFrom.copy(this.accent); this.accentTo.copy(accent);
    this.paintMix = 0;
  }

  /**
   * First WebGL render compiles the many YU7 shader programs and uploads the
   * PBR textures. Do that behind the loader, never in the middle of the rite's
   * FLIP (a cold first frame would otherwise freeze the copy mid-flight).
   */
  async warmUp(paint = null) {
    if (this._warmed) return;
    if (paint) this.setPaint(paint, true);
    const prevVisible = this.carRig.visible;
    const prevX = this.carRig.position.x;
    this.carRig.position.x = 0;
    this.carRig.visible = true;
    try {
      // Let the driver link shaders in parallel while the loader is still
      // animating; only the texture upload render itself is synchronous.
      await this.renderer.compileAsync(this.scene, this.camera);
      this.renderer.render(this.scene, this.camera);
      // First draw of a hidden Points/Sprite is when three uploads its buffers
      // and CanvasTextures. Do one more throw-away pass with every late effect
      // revealed, so the arrival fireworks / meteors / morph never hitch.
      const revealed = [];
      const reveal = (obj) => {
        if (obj && obj.visible === false) { revealed.push(obj); obj.visible = true; }
      };
      try {
        for (const obj of this.welcome?.objects || []) reveal(obj);
        reveal(this.morph?.group);
        reveal(this.textMorph?.points);
        reveal(this.morphStar);
        reveal(this.heroGlow);
        reveal(this.snowBurst?.points);
        reveal(this.starShower?.points);
        reveal(this.textBurstRing);
        reveal(this.textBurstFlash);
        for (const slot of this.meteors?.slots || []) reveal(slot.sprite);
        for (const halo of this.firework?.halos || []) reveal(halo.sprite);
        this.renderer.render(this.scene, this.camera);
      } finally {
        for (const obj of revealed) obj.visible = false;
      }
    } finally {
      this.carRig.visible = prevVisible;
      this.carRig.position.x = prevX;
      // The warm-up render had to show the car so its materials could be
      // compiled/uploaded. Never leave that frame on screen behind the loader:
      // the loader sits above a translucent scrim, so the car would flash.
      this.renderer.clear();
    }
    this._warmed = true;
  }

  _applyAccent() {
    this.ground.material.uniforms.uAccent.value.copy(this.accent);
    this.sky.material.uniforms.uAccent.value.copy(this.accent);
  }

  /* ─────────────────────────────── Entry ─────────────────────────────── */

  enter({ paint, delay = 0 } = {}) {
    if (paint) this.setPaint(paint, true);
    this.time = -delay;
    this.started = true;
    this.entering = true;
    this.arrived = false;
    this.inputReady = false;
    this.allGrown = false;
    this.autoQueue = [];
    this._nextAutoAt = Infinity;
    this.userFireworks = 0; this.autoFireworks = 0;
    this.azVel = 0; this.dragging = false; this.pointers.clear(); this.dragState = null;
    this.trailAcc = 0;
    const aspect = this.cssW / this.cssH;
    this.startX = this.reduced ? -2 : (aspect < 0.75 ? -7.4 : aspect < 1.12 ? -7.8 : -8.1);
    // With a negative delay the backdrop (sky, snow, intro camera) fades in
    // behind the folding greeting, but the car itself stays out of frame until
    // the clock actually reaches the start of the drive.
    this.carRig.visible = delay <= 0;
    this.carRig.position.set(this.startX, this.carBaseY, 0);
    this.carRig.rotation.set(0, Math.PI, 0);
    this.wheelAngle = 0;
    this._lastCarX = this.startX;
    for (const pivot of this.wheelPivots) pivot.rotation.z = 0;
    this.forest.reset();
    this.morphState = 'car'; this.morphClock = 0;
    this._forestDim = 1; this._forestDimTarget = 1;
    this._morphRigSaved = null;
    this._arrivalOrbit = null;
    this._tourCancelled = false;
    if (this.welcome) this.welcome.start = -Infinity;
    this.morph.cancelPulse();
    this.textMorph.cancelPulse();
    if (this.morph) { this.morph.snapToCar(); this.morph.hide(); }
    this.morph?.setOpacity(1);
    this.textMorph?.hide();
    if (this.textMorph) this.textMorph.material.uniforms.uOpacity.value = 1;
    this.morphStarOpacity = 0; this.morphStar.visible = false; this.morphStar.material.opacity = 0;
    this.heroGlowOpacity = 0; this.heroGlow.visible = false; this.heroGlow.material.opacity = 0;
    this._camShot = null;
    this.viewTargetY = this.hero.targetY;
    this._snowLevel = 1;
    this.snow.material.uniforms.uOpacity.value = 0.72;
    this.fgSnow.material.uniforms.uOpacity.value = 0.26;
    this.snowBurst.active = false; this.snowBurst.points.visible = false;
    this.starShower.active = false; this.starShower.points.visible = false;
    this._textBurstAge = -1; this.textBurstRing.visible = false; this.textBurstFlash.visible = false;
    this.meteors.nextSpawn = 2.4;
    this.rig.az = this.intro.az; this.rig.el = this.intro.el; this.rig.radius = this.intro.radius;
    this.rig.azTarget = this.hero.az; this.rig.elTarget = this.hero.el; this.rig.radiusTarget = this.hero.radius;
    this.camera.fov = this.intro.fov;
    this.camera.updateProjectionMatrix();
    this._updatePointScales();
    this.ground.material.uniforms.uGlow.value = 0;
    this.motes.material.uniforms.uOpacity.value = 0;
    for (const sp of [...this.headSprites, ...this.tailSprites]) sp.material.opacity = 0;
    this._lastTs = 0;
    this._loop();
  }

  _celebrateTree(tree) {
    const topY = tree.h * 1.04 + 0.15;
    const colorList = ['#ffe4ad', '#ffc675', '#fff2d8'];
    for (let i = 0; i < (this.reduced ? 6 : 18); i++) {
      const a = this.rng() * TAU;
      const el = (this.rng() - 0.25) * Math.PI * 0.9;
      const sp = 0.5 + this.rng() * 1.1;
      this.sparks.emit({
        x: tree.x + Math.cos(a) * 0.1, y: topY, z: tree.z + Math.sin(a) * 0.1,
        vx: Math.cos(a) * Math.cos(el) * sp, vy: Math.abs(Math.sin(el)) * sp + 0.6, vz: Math.sin(a) * Math.cos(el) * sp,
        color: colorList[i % 3], size: 0.04 + this.rng() * 0.035, life: 0.8 + this.rng() * 0.6,
        gravity: 0.65, drag: 1.1, kind: i % 2,
      });
    }
    this.callbacks.onTreeLit?.({ index: tree.index });
  }

  /* ─────────────────────────────── Loop ─────────────────────────────── */

  _loop() {
    if (this._raf) return;
    this._lastTs = 0;
    this._raf = requestAnimationFrame(this._frame);
  }

  pause() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
  }

  resume() {
    if (!this.started) return;
    this._lastTs = 0;
    this._loop();
  }

  _onVisibility = () => {
    if (document.hidden) this.pause();
    else if (this.started) this.resume();
  };

  _frame(ts) {
    this._raf = 0;
    if (!this.started) return;
    const rawDt = this._lastTs ? (ts - this._lastTs) / 1000 : 1 / 60;
    this._lastTs = ts;
    const dt = clamp(rawDt, 0.0001, 0.05);
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
    if (!this._firstFrame) {
      this._firstFrame = true;
      this.callbacks.onFirstFrame?.();
    }
    // FPS bookkeeping and a fast, staged quality retreat on slow hardware.
    this._fpsTime += rawDt; this._fpsFrames += 1;
    if (this._fpsTime > 1.8) {
      this.fps = this._fpsFrames / this._fpsTime;
      this._fpsTime = 0; this._fpsFrames = 0;
      // Only judge performance once the dolly shot is over: shader warm-up and
      // loader frames are not representative of the interactive scene.
      if (this.fps < 45 && this.quality > 0 && this.time > this.entryDur + 0.45) {
        this.quality -= 1;
        if (this.quality === 1) {
          this.dpr = Math.min(this.dpr, 0.95);
          this._applyRendererSize();
        } else {
          this.dpr = Math.min(this.dpr, 0.8);
          this._applyRendererSize();
          this.snow.points.visible = false;
          this.fgSnow.points.visible = false;
        }
      }
    }
    this._raf = requestAnimationFrame(this._frame);
  }

  update(dt) {
    const prev = this.time;
    this.time += dt;
    const t = this.time;

    if (t < 0) {
      this._applyCamera(t);
      this._renderAtmosphere(t);
      return;
    }
    if (this.entering) this.carRig.visible = true;

    if (this.entering) {
      const e = easeInOutCubic(clamp(t / this.entryDur, 0, 1));
      this.rig.az = lerp(this.intro.az, this.hero.az, e);
      this.rig.el = lerp(this.intro.el, this.hero.el, e);
      this.rig.radius = lerp(this.intro.radius, this.hero.radius, e);
      const fov = lerp(this.intro.fov, this.hero.fov, e);
      if (Math.abs(this.camera.fov - fov) > 0.001) {
        this.camera.fov = fov;
        this.camera.updateProjectionMatrix();
        this._updatePointScales();
      }
      // The car enters from the left of frame. The camera starts far away and
      // long-lensed, then pushes in while widening to the hero composition, so
      // the whole shot reads as one continuous dolly zoom toward the car.
      const slide = easeInOutCubic(clamp((t - 0.16) / (this.entryDur * 0.9), 0, 1));
      this.carRig.position.x = lerp(this.startX, 0, slide);
      // tiny braking settle after arrival
      const settleT = clamp((t - this.entryDur * 0.9) / 0.55, 0, 1);
      this.carRig.rotation.z = this.reduced ? 0 : -0.010 * Math.sin(settleT * Math.PI) * (1 - settleT * 0.3);
      this.carRig.position.y = this.carBaseY + (this.reduced ? 0 : 0.018 * Math.sin(clamp(t / this.entryDur, 0, 1) * Math.PI));
      const lamp = smoothstep(0.22, 0.82, slide);
      for (const sp of this.headSprites) sp.material.opacity = sp.userData.baseOpacity * lamp;
      for (const sp of this.tailSprites) sp.material.opacity = sp.userData.baseOpacity * lamp;
      this.ground.material.uniforms.uGlow.value = smoothstep(this.entryDur * 0.58, this.entryDur + 0.75, t) * 0.95;
      this.motes.material.uniforms.uOpacity.value = smoothstep(this.entryDur * 0.72, this.entryDur + 1.8, t) * 0.95;
      if (!this.reduced && t < this.entryDur) this._emitEntryTrail(dt, slide);
      if (t >= this.entryDur * 0.97) {
        this.arrived = true;
        this.entering = false;
        this.rig.az = clamp(this.rig.az, -Math.PI, Math.PI);
        this.camera.fov = this.hero.fov;
        this.camera.updateProjectionMatrix();
        this._updatePointScales();
        // Continue gently from the actual camera composition rather than snapping.
        this.rig.azTarget = this.rig.az; this.rig.elTarget = this.rig.el; this.rig.radiusTarget = this.rig.radius;
        this._fpsTime = 0; this._fpsFrames = 0;
        this._startArrivalOrbit();
        this.welcome?.greet();
        this.callbacks.onArrive?.();
      }
      if (!this.inputReady && t >= this.entryDur * 0.92) {
        this.inputReady = true;
        this.callbacks.onInputReady?.();
      }
    } else {
      if (this.dragging) {
        // While the pointer is down the camera must follow it 1:1 — no easing
        // and no waiting for pointerup. This also makes two-finger pinch live.
        this.rig.az = this.rig.azTarget;
        this.rig.el = this.rig.elTarget;
        this.rig.radius = this.rig.radiusTarget;
      } else {
        // Momentum rides on the live angle itself (not only on the target), so
        // the glide keeps the swipe's speed instead of chasing it with lag.
        if (Math.abs(this.azVel) > 0.004) {
          const coast = this.azVel * dt;
          this.rig.az += coast;
          this.rig.azTarget += coast;
          this.azVel *= Math.exp(-dt * 3.8);
        }
        const k = 1 - Math.exp(-dt * 12);
        this.rig.az += (this.rig.azTarget - this.rig.az) * k;
        this.rig.el += (this.rig.elTarget - this.rig.el) * k;
        this.rig.radius += (this.rig.radiusTarget - this.rig.radius) * k;
      }
      // Finish the brake / suspension settle after the entry hands over at
      // 97% — otherwise the tiny roll stays frozen and then snaps to zero at
      // entryDur + 0.6, which read as a one-frame stutter while the forest grew.
      if (!this.reduced) {
        const settleT = clamp((t - this.entryDur * 0.9) / 0.55, 0, 1);
        this.carRig.rotation.z = -0.010 * Math.sin(settleT * Math.PI) * (1 - settleT * 0.3);
        this.carRig.position.y = this.carBaseY
          + 0.018 * Math.sin(clamp(t / this.entryDur, 0, 1) * Math.PI);
      } else {
        this.carRig.rotation.z = 0;
        this.carRig.position.y = this.carBaseY;
      }
      this.ground.material.uniforms.uGlow.value = 0.95;
      this.motes.material.uniforms.uOpacity.value = 0.95;
      for (const sp of this.headSprites) sp.material.opacity = sp.userData.baseOpacity;
      for (const sp of this.tailSprites) sp.material.opacity = sp.userData.baseOpacity;
    }

    // Roll each wheel exactly as far as the car has travelled (Δx / radius).
    // The rig is yawed π, so a positive local Z rotation is forward in world.
    const wheelDx = this.carRig.position.x - this._lastCarX;
    if (Math.abs(wheelDx) > 1e-6) {
      this.wheelAngle += wheelDx / this.wheelRadius;
      for (const pivot of this.wheelPivots) pivot.rotation.z = this.wheelAngle;
    }
    this._lastCarX = this.carRig.position.x;

    // Greeting arrives right after the car stops.
    if (!this.inputReady && t >= this.entryDur * 0.92) {
      this.inputReady = true;
      this.callbacks.onInputReady?.();
    }

    // Paint transition.
    if (this.paintMix < 1) {
      this.paintMix = Math.min(1, this.paintMix + dt / this.paintMixDur);
      const e = easeInOutCubic(this.paintMix);
      for (const m of this.paintMaterials) m.color.copy(this.paintFrom).lerp(this.paintTo, e);
      this.accent.copy(this.accentFrom).lerp(this.accentTo, e);
      this._applyAccent();
    }

    this._updateCameraShot(dt);
    this._updateArrivalOrbit(dt);
    this.welcome?.update();
    this._applyCamera(t);
    this._renderAtmosphere(t);

    // Forest grows out of the snow around the car.
    this.forest.update(t, this.treeStart, this.growDur, this.delayScale);
    if (!this.allGrown && this.forest.isFullyGrown(t, this.treeStart, this.growDur, this.delayScale)) {
      this.allGrown = true;
      this.callbacks.onAllGrown?.();
    }
    this._updateMorph(dt);

    // Auto fireworks after the forest has fully appeared.
    if (!this.reduced && this.allGrown && this.morphState === 'car') {
      if (!this.autoQueue.length && this._nextAutoAt === Infinity) {
        const base = t;
        const narrow = this.cssW / this.cssH < 0.75;
        this.autoQueue.push(
          { at: base + 0.35, ndcX: narrow ? -0.25 : 0.30 },
          { at: base + 0.9, ndcX: narrow ? 0.28 : 0.58 }
        );
        this._nextAutoAt = base + 3.8 + this.rng() * 1.8;
      }
      while (this.autoQueue.length && t >= this.autoQueue[0].at) {
        const q = this.autoQueue.shift();
        if (this.firework.launchAtNdcX(q.ndcX, { auto: true })) this.autoFireworks += 1;
      }
      if (t >= this._nextAutoAt) {
        const narrow = this.cssW / this.cssH < 0.75;
        const x = narrow ? (-0.35 + this.rng() * 0.7) : (0.04 + this.rng() * 0.62);
        if (this.firework.launchAtNdcX(x, { auto: true })) this.autoFireworks += 1;
        // Sometimes double up for a livelier finale.
        if (this.rng() < 0.4) {
          const x2 = narrow ? (-0.35 + this.rng() * 0.7) : (0.04 + this.rng() * 0.62);
          this.autoQueue.push({ at: t + 0.32, ndcX: x2 });
        }
        this._nextAutoAt = t + 2.4 + this.rng() * 1.6;
      }
    }

    this.sparks.update(dt, t);
    this.firework.update(dt, t);
  }

  _renderAtmosphere(t) {
    this.sky.material.uniforms.uTime.value = t;
    this.stars.material.uniforms.uTime.value = t;
    this.stars.points.rotation.y = t * 0.002;
    this.ground.material.uniforms.uTime.value = t;
    this.snow.material.uniforms.uTime.value = t;
    this.fgSnow.material.uniforms.uTime.value = t;
    this.motes.material.uniforms.uTime.value = t;
    this.festiveDust.material.uniforms.uTime.value = t;
    this.ambientFlakes.material.uniforms.uTime.value = t;
    if (!this.entering && this.arrived) {
      this.sky.material.uniforms.uTime.value = t;
    }
  }

  _applyCamera(t, forceHero = false) {
    if (!this._cameraTarget) this._cameraTarget = new THREE.Vector3();
    const target = this._cameraTarget.set(0, this.viewTargetY, this.hero.targetZ);
    const breatheAz = (!this.reduced && !this.entering && !forceHero) ? Math.sin(t * 0.21) * 0.016 + Math.sin(t * 0.11) * 0.007 : 0;
    const breatheEl = (!this.reduced && !this.entering && !forceHero) ? Math.sin(t * 0.18 + 1.3) * 0.008 : 0;
    const breatheR = (!this.reduced && !this.entering && !forceHero) ? Math.sin(t * 0.16) * 0.045 : 0;
    const az = this.rig.az + breatheAz;
    const el = clamp(this.rig.el + breatheEl, 0.025, 1.15);
    const r = Math.max(2, this.rig.radius + breatheR);
    const ce = Math.cos(el);
    this.camera.position.set(
      target.x + r * ce * Math.sin(az),
      target.y + r * Math.sin(el),
      target.z + r * ce * Math.cos(az)
    );
    this.camera.lookAt(target.x, target.y, target.z);
  }

  _emitEntryTrail(dt, slide) {
    this.trailAcc += dt * (this.reduced ? 16 : 42);
    const baseX = this.carRig.position.x - 2.25;
    while (this.trailAcc >= 1) {
      this.trailAcc -= 1;
      const side = this.rng() > 0.5 ? 1 : -1;
      const z = side * (0.55 + this.rng() * 0.42);
      const gold = ['#ffe0a0', '#ffd08a', '#fff2d6', '#a9e9c5'][Math.floor(this.rng() * 4)];
      this.sparks.emit({
        x: baseX + (this.rng() - 0.5) * 0.3, y: 0.15 + this.rng() * 0.95, z,
        vx: -0.9 - this.rng() * 1.4, vy: 0.15 + this.rng() * 0.75, vz: (this.rng() - 0.5) * 0.5,
        color: gold, size: 0.032 + this.rng() * 0.045, life: 0.5 + this.rng() * 0.8,
        gravity: 0.3, drag: 1.2, kind: this.rng() < 0.55 ? 1 : 0,
      });
    }
  }

  /* ─────────────────────────────── Input ─────────────────────────────── */

  _bindPointer() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    c.addEventListener('pointermove', (e) => this._onPointerMove(e));
    c.addEventListener('pointerup', (e) => this._onPointerUp(e));
    c.addEventListener('pointercancel', (e) => this._onPointerUp(e, true));
    c.addEventListener('wheel', (e) => {
      if (!this.arrived) return;
      e.preventDefault();
      if (this._camShot) return;
      this.takeControl();
      const delta = clamp(e.deltaY, -120, 120);
      this.rig.radiusTarget = clamp(this.rig.radiusTarget + delta * 0.0085, this.hero.radius * 0.68, this.hero.radius * 1.5);
    }, { passive: false });
    c.addEventListener('keydown', (e) => this._onKeyDown(e));
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('dragstart', (e) => e.preventDefault());
  }

  _onPointerDown(e) {
    if (!this.inputReady) return;
    if (this._camShot) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.takeControl();
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { this.canvas.focus({ preventScroll: true }); } catch { /* ignore */ }
    if (this.pointers.size === 1) {
      this.dragging = true;
      this.rig.azTarget = this.rig.az;
      this.rig.elTarget = this.rig.el;
      this.rig.radiusTarget = this.rig.radius;
      this.dragState = {
        id: e.pointerId, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY,
        lastT: performance.now(), moved: false, vx: 0, vy: 0,
      };
      this.azVel = 0;
      this.canvas.classList.add('is-grabbing');
    } else if (this.pointers.size === 2) {
      const pts = [...this.pointers.values()];
      this.rig.azTarget = this.rig.az;
      this.rig.elTarget = this.rig.el;
      this.rig.radiusTarget = this.rig.radius;
      this.pinchStart = { dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), radius: this.rig.radiusTarget };
      if (this.dragState) this.dragState.moved = true;
    }
  }

  _onPointerMove(e) {
    if (!this.pointers.has(e.pointerId)) return;
    const p = this.pointers.get(e.pointerId);
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (this.pointers.size === 1 && this.dragState && this.dragState.id === e.pointerId) {
      const d = this.dragState;
      const moved = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
      if (!d.moved && moved > 3) {
        // On the first drag frame apply everything since pointerdown; the
        // old threshold silently ate the first few pixels of movement.
        d.moved = true;
        this.rig.azTarget -= (e.clientX - d.startX) * DRAG_AZ;
        this.rig.elTarget = clamp(this.rig.elTarget + (e.clientY - d.startY) * DRAG_EL, 0.03, 0.95);
        const now = performance.now();
        const dts = Math.max(0.008, (now - d.lastT) / 1000);
        d.vx = (e.clientX - d.startX) / dts; d.vy = (e.clientY - d.startY) / dts;
        d.lastT = now;
      } else if (d.moved) {
        this.rig.azTarget -= dx * DRAG_AZ;
        this.rig.elTarget = clamp(this.rig.elTarget + dy * DRAG_EL, 0.03, 0.95);
        const now = performance.now();
        const dts = Math.max(0.008, (now - d.lastT) / 1000);
        d.vx = dx / dts; d.vy = dy / dts;
        d.lastT = now;
      }
      d.lastX = e.clientX; d.lastY = e.clientY;
    } else if (this.pointers.size === 2 && this.pinchStart) {
      const pts = [...this.pointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this.pinchStart.dist > 10) {
        const ratio = this.pinchStart.dist / Math.max(10, dist);
        this.rig.radiusTarget = clamp(this.pinchStart.radius * ratio, this.hero.radius * 0.68, this.hero.radius * 1.5);
      }
    }
  }

  _onPointerUp(e, cancelled = false) {
    if (!this.pointers.has(e.pointerId)) return;
    this.pointers.delete(e.pointerId);
    try { if (this.canvas.hasPointerCapture?.(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    const d = this.dragState;
    if (d && d.id === e.pointerId) {
      if (!d.moved && !cancelled) {
        // Clicking the parked car is special: burst it into a particle tree.
        if (!this.tryMorphClick(e.clientX, e.clientY)) {
          this.triggerFirework(e.clientX, e.clientY);
        }
      } else if (!cancelled) {
        // Only fling when the pointer was still moving at release. Without
        // this a drag → pause → release would launch the old velocity.
        const idle = performance.now() - d.lastT;
        this.azVel = idle < 100 ? clamp(-d.vx * 0.0014, -1.5, 1.5) : 0;
      }
      this.dragState = null;
      this.dragging = false;
      this.canvas.classList.remove('is-grabbing');
    }
    if (this.pointers.size < 2) this.pinchStart = null;
    if (this.pointers.size === 1) {
      const [id, p] = [...this.pointers.entries()][0];
      this.dragState = { id, startX: p.x, startY: p.y, lastX: p.x, lastY: p.y, lastT: performance.now(), moved: true, vx: 0, vy: 0 };
      this.dragging = true;
    }
  }

  _onKeyDown(e) {
    if (!this.arrived) return;
    const k = e.key;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', '+', '=', '-', '_', 'r', 'R', 'Home'].includes(k)) {
      e.preventDefault();
    }
    if (k === 'ArrowLeft') this.rotate(-0.13, 0);
    else if (k === 'ArrowRight') this.rotate(0.13, 0);
    else if (k === 'ArrowUp') this.rotate(0, 0.055);
    else if (k === 'ArrowDown') this.rotate(0, -0.055);
    else if (k === '+' || k === '=') this.zoom(-0.8);
    else if (k === '-' || k === '_') this.zoom(0.8);
    else if (k === ' ' || k === 'Enter') this.triggerFirework(this.cssW * (0.38 + this.rng() * 0.24), this.cssH * 0.4);
    else if (k === 'r' || k === 'R' || k === 'Home') this.resetView();
  }

  rotate(dAz, dEl) {
    if (!this.arrived || this._camShot) return;
    this.takeControl();
    this.rig.azTarget += dAz;
    this.rig.elTarget = clamp(this.rig.elTarget + dEl, 0.03, 0.95);
  }

  zoom(delta) {
    if (!this.arrived || this._camShot) return;
    this.takeControl();
    this.rig.radiusTarget = clamp(this.rig.radiusTarget + delta, this.hero.radius * 0.68, this.hero.radius * 1.5);
  }

  resetView() {
    this.takeControl();
    this._camShot = null;
    this.viewTargetY = this.hero.targetY;
    this.rig.azTarget = this.hero.az; this.rig.elTarget = this.hero.el; this.rig.radiusTarget = this.hero.radius;
    this.azVel = 0;
    this.callbacks.onViewReset?.();
  }

  sendHeart() {
    if (this.reduced) return;
    const narrow = this.camera.aspect < .8;
    if (this.firework.launchAtNdcX(narrow ? -.52 : -.58, {
      auto: true, pattern: 'heart', targetNdcY: narrow ? .44 : .38,
    })) this.autoFireworks++;
  }

  triggerFirework(clientX, clientY = null) {
    if (!this.inputReady) return false;
    const rect = this.canvas.getBoundingClientRect();
    const ndcX = clamp(((clientX - rect.left) / rect.width) * 2 - 1, -0.97, 0.97);
    const heart = this.welcome && !this.reduced && (this.userFireworks + 1) % 3 === 0;
    const ok = this.firework.launchAtNdcX(ndcX, { auto: false, pattern: heart ? 'heart' : null });
    if (ok) {
      this.userFireworks += 1;
      this.callbacks.onUserFirework?.({ ndcX });
    }
    if (clientY !== null) this.triggerTreePulse(clientX, clientY);
    return ok;
  }

  /**
   * V9 · tap anywhere while the hero tree is out: a warm light wave rolls
   * across its particles and the whole cloud does an elastic little hop.
   * The point is clamped into a loose tree column, so even a sky click gives
   * the same satisfying bounce, just with the wave entering from that side.
   */
  triggerTreePulse(clientX, clientY) {
    if (!this._morphReady || !this.arrived || this.entering) return false;
    if (this.morphState !== 'tree' && this.morphState !== 'toText' && this.morphState !== 'text') return false;
    const rect = this.canvas.getBoundingClientRect();
    this._tmpNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this._raycaster.setFromCamera(this._tmpNdc, this.camera);
    this.camera.getWorldDirection(this._pulseDir);
    this._pulseCenter.set(0, 2.55, 0);
    this._pulsePlane.setFromNormalAndCoplanarPoint(this._pulseDir, this._pulseCenter);
    const hit = this._raycaster.ray.intersectPlane(this._pulsePlane, this._pulsePoint);
    if (!hit) return false;
    hit.y = clamp(hit.y, 0.7, 5.5);
    const rr = Math.hypot(hit.x, hit.z);
    if (rr > 2.6) { hit.x *= 2.6 / rr; hit.z *= 2.6 / rr; }
    this.morph.triggerPulse(hit);
    this.textMorph.triggerPulse(hit);
    this.sparks.burst({
      x: hit.x, y: hit.y, z: hit.z, count: this.reduced ? 6 : 24,
      colors: ['#ffe4ad', '#ffc675', '#fff2d8'], speed: 1.5, upBias: 0.8,
      life: 0.85, size: 0.036, gravity: 0.35, kind: 1,
    });
    return true;
  }

  /** Give a headlight tap priority over a general body hit. */
  tryMorphClick(clientX, clientY) {
    if (!this._morphReady || !this.inputReady || !this.arrived || this.entering) return false;
    if (this.morphState !== 'car') return false;
    const rect = this.canvas.getBoundingClientRect();
    this._tmpNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this._raycaster.setFromCamera(this._tmpNdc, this.camera);

    // Give each visible lamp a touch-sized target even when the whole car
    // only occupies a few hundred pixels on a phone. Don't reach through it.
    if (this.welcome && !this.reduced) {
      for (const lamp of this.headSprites) {
        const pos = lamp.getWorldPosition(this._tmpVec);
        const distance = this.camera.position.distanceTo(pos);
        pos.project(this.camera);
        const dx = (pos.x - this._tmpNdc.x) * rect.width * .5;
        const dy = (pos.y - this._tmpNdc.y) * rect.height * .5;
        if (Math.hypot(dx, dy) > (rect.width < 700 ? 22 : 28)) continue;
        const nearest = this._raycaster.intersectObjects(this._carHitMeshes, false)[0];
        if (nearest && nearest.distance < distance - .42) continue;
        this.welcome.greet();
        return true;
      }
    }
    if (!this._raycaster.ray.intersectsBox(this._carBox)) return false;
    const hit = this._raycaster.intersectObjects(this._carHitMeshes, false)[0];
    if (!hit) return false;
    if (this.welcome && !this.reduced) {
      const local = this.carRig.worldToLocal(hit.point);
      const [x, y, z] = this.model.meta.lights?.front ?? [-2.28, .79, .64];
      if (Math.abs(local.x - x) < .39 && Math.abs(local.y - y) < .18 && Math.abs(Math.abs(local.z) - z) < .25) {
        this.welcome.greet();
        return true;
      }
    }
    return this.startMorphToTree();
  }

  /* ─────────────────────────────── Housekeeping ─────────────────────────────── */

  _onResize = () => {
    this._refreshSize(false);
  };

  _resetSizeForTest(width, height) {
    // Small helper for automated checks; real resizing happens via window events.
    this.cssW = width; this.cssH = height;
  }

  getDebugState() {
    return {
      started: this.started, entering: this.entering, arrived: this.arrived, inputReady: this.inputReady,
      allGrown: this.allGrown, time: this.time, entryDur: this.entryDur,
      fps: Math.round(this.fps), dpr: this.dpr, userFireworks: this.userFireworks, autoFireworks: this.autoFireworks,
      rockets: this.firework.activeRockets, sparks: this.firework.sparkCount,
      fireworks: { ...this.firework.stats }, bursts: this.firework.stats.bursts,
      rig: { az: this.rig.az, el: this.rig.el, radius: this.rig.radius, azTarget: this.rig.azTarget, elTarget: this.rig.elTarget, radiusTarget: this.rig.radiusTarget },
      trees: this.forest.trees.map((tr) => ({ index: tr.index, lit: tr.lit, progress: tr.material.uniforms.uProgress.value })),
      camera: { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z, fov: this.camera.fov },
      renderer: this.renderer.info.render,
      calls: this.renderer.info.render.calls, tris: this.renderer.info.render.triangles,
      canvas: { w: this.cssW, h: this.cssH }, quality: this.quality, postprocessing: false,
      visibleTris: this.visibleTris, hiddenInterior: this.hiddenInterior,
      wheelAngle: this.wheelAngle, wheels: this.wheelPivots.length,
      carX: this.carRig.position.x, startX: this.startX,
      carVisible: this.carRig.visible,
      autoTour: {
        enabled: this.autoTourEnabled,
        orbit: this._arrivalOrbit
          ? { t: this._arrivalOrbit.t, dur: this._arrivalOrbit.dur, sweep: this._arrivalOrbit.sweep }
          : null,
      },
      morph: {
        state: this.morphState,
        progress: this.morph?.progress || 0,
        active: Boolean(this.morph?.active),
        count: this.morph?.count || 0,
        visible: Boolean(this.morph?.group.visible),
        grow: Boolean(this.morph?.grow),
        helix: this.morph?.helix || 0,
        text: {
          active: Boolean(this.textMorph?.active),
          visible: Boolean(this.textMorph?.points.visible),
          progress: this.textMorph?.progress || 0,
          count: this.textMorph?.count || 0,
        },
        camShot: Boolean(this._camShot),
        targetY: this.viewTargetY,
        pulse: {
          age: this.morph?.material.uniforms.uPulseAge.value || 0,
          strength: this.morph?.material.uniforms.uPulseStrength.value || 0,
          textStrength: this.textMorph?.material.uniforms.uPulseStrength.value || 0,
        },
      },
      starShower: { active: Boolean(this.starShower?.active), count: this.starShower?.count || 0 },
    };
  }
}
