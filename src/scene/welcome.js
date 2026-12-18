import * as THREE from 'three';
import { createGlowTexture } from './textures.js';
import { smoothstep } from '../utils.js';

// The two cars have different light meshes. Reuse their real LED strips and
// add a low pool of light on the snow. Nothing here belongs in car sampling.
export class WelcomeLights {
  constructor(stage) {
    const { model, carRig } = stage;
    this.stage = stage;
    this.level = { value: 0 };
    this.start = -Infinity;
    this.strips = [];
    this.pools = [];
    const yu7 = model.modelId === 'yu7';
    const lamps = model.meshes.filter(m => m.material.name === '前后车灯' && m.geometry.boundingBox.min.x < 0);
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true,
      polygonOffsetFactor: -1, polygonOffsetUnits: -2, blending: THREE.AdditiveBlending,
      uniforms: { glow: this.level },
      vertexShader: `varying vec2 tex; varying float x;
        void main() { tex = uv; x = position.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec2 tex; varying float x; uniform float glow;
        void main() {
          if (x > -1.8 ${yu7 ? '|| tex.y < 0.90 || tex.x > 0.7' : ''}) discard;
          gl_FragColor = vec4(0.79, 0.94, 1., glow);
        }`,
    });
    for (const lamp of lamps) {
      const strip = new THREE.Mesh(lamp.geometry, material);
      strip.name = 'welcome-led'; strip.visible = false; strip.renderOrder = 19;
      model.group.add(strip);
      this.strips.push(strip);
    }
    const map = createGlowTexture();
    const plane = new THREE.PlaneGeometry(3.85, 1.2);
    this.reflection = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, color: 0xa8dfff, opacity: 0, toneMapped: false });
    for (const side of [-1, 1]) {
      const pool = new THREE.Mesh(plane, this.reflection);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(-3.53, 0.026, side * 0.75);
      pool.renderOrder = 3; pool.visible = false; pool.name = 'welcome-reflection';
      this.pools.push(pool); carRig.add(pool);
    }
    this.objects = [...this.strips, ...this.pools];
  }

  greet() {
    if (this.stage.reduced || this.stage.time - this.start < 1.1) return false;
    this.start = this.stage.time;
    this.stage.callbacks.onHello?.();
    return true;
  }

  update() {
    const s = this.stage;
    const t = s.time - this.start;
    const pulse = at => smoothstep(at, at + .12, t) * (1 - smoothstep(at + .2, at + .45, t));
    const brightness = s.morphState === 'car' ? pulse(.12) * .84 + pulse(.64) : 0;
    if (!brightness && !this.level.value) return;
    this.level.value = brightness;
    this.reflection.opacity = .38 * brightness;
    for (const obj of this.objects) obj.visible = brightness > 0;
    for (const lamp of s.headSprites) {
      lamp.scale.setScalar(.15 + .65 * brightness);
      lamp.material.opacity = lamp.userData.baseOpacity + .59 * brightness;
    }
  }
}
