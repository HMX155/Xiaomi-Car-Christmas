import * as T from 'three';
import { portraitTitles, titles } from './titles.js';
export function cover(az, portrait = false) {
  const w = portrait ? 1080 : 1920,
    h = portrait ? 1440 : 1080,
    f = 2;
  const poster = document.createElement('canvas');
  poster.width = w * f;
  poster.height = h * f;
  const c = poster.getContext('2d', { alpha: false });
  c.scale(f, f);
  const radius = s.model.isSkyNomad ? 8.55 : 8.07,
    e = 0.098,
    look = 1.207,
    sn = Math.sin(az),
    cs = Math.cos(az);
  const cam = s.camera;
  cam.clearViewOffset();
  if (portrait) {
    // Render last, opening the view above the car while keeping the same perspective.
    cam.fov = 44;
    cam.setViewOffset(w, h, 0, -0.16 * h, w, h);
    s.cssW = w;
    s.cssH = h;
    s._applyRendererSize();
    s.bokeh.uScale.value = s.pointScale;
  }
  cam.position.set(radius * sn * Math.cos(e), look + radius * Math.sin(e), radius * cs * Math.cos(e));
  cam.lookAt(0, look, 0);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  s.forest.group.rotation.y = az + 0.01;
  s.carRig.position.x = -0.26;
  s.carRig.rotation.z = 0;
  // Reframe the frozen burst from the landscape shot in camera space.
  s.firework.group.position.set(portrait ? 1.77 : 0, portrait ? 1.53 : 0, 0);
  s.forest.trees.forEach((tr) => {
    const dim = Math.abs(tr.x) > 4 ? 0.35 : 0.14;
    tr.star.material.opacity *= 0.37;
    tr.starHalo.material.opacity *= 0.65;
    tr.material.uniforms.uDim.value = dim;
    tr.material.uniforms.uBlur.value = 9;
  });
  const pos = (dx, ht, depth) => new T.Vector3(dx * cs - depth * sn, ht, -dx * sn - depth * cs);
  const m = s.morph,
    k = portrait ? 0.81 : 0.544,
    dx = portrait ? 2.04 : 3.844;
  m.snapToCar();
  m.begin('tree', { duration: 0.1 });
  m.update(0.2, 2, cam);
  m.setSizeMul(portrait ? 0.97 : 0.65);
  m.setOpacity(0.92);
  m.group.scale.setScalar(k);
  m.group.position.copy(pos(dx, m.originY * k, 5.25));
  s.morphStar.visible = true;
  s.morphStar.scale.setScalar(portrait ? 0.85 : 0.625);
  s.morphStar.position.copy(pos(dx, 5.58 * k, 5.25));
  s.morphStar.material.opacity = 1;
  s.morphStar.material.color.setRGB(2.45, 1.63, 0.63);
  s.morphStar.scale.multiplyScalar(1.09);
  s.heroGlow.visible = true;
  s.heroGlow.scale.set(4.6, 5.46, 1);
  s.heroGlow.position.copy(pos(dx, 2.75 * k, 5.25));
  s.heroGlow.material.opacity = 0.24;
  if (!s.coverFire) {
    s.coverFire = true;
    s.firework.launchAtNdcX(-0.744, { targetNdcY: 0.216, paletteIndex: 0, pattern: 'ringPeony' });
    const a = s.firework.rockets[0];
    a.dur = 0.01;
    a.scale = 0.8;
    for (let i = 0; i < 38; i++) s.firework.update(1 / 60, i / 60);
  }
  s.firework.setScale(s.pointScale * 1.65);
  s.fgSnow.material.uniforms.uOpacity.value = 0.47;
  s.motes.material.uniforms.uOpacity.value = 0.62;
  draw();
  c.drawImage(s.canvas, 0, 0, w, h);
  const low = document.createElement('canvas');
  low.width = w / 2.4;
  low.height = h / 2.4;
  low.getContext('2d').drawImage(poster, 0, 0, low.width, low.height);
  c.save();
  c.globalCompositeOperation = 'screen';
  c.globalAlpha = 0.24;
  c.filter = 'blur(19px) brightness(1.12) contrast(1.32)';
  c.drawImage(low, 0, 0, w, h);
  c.restore();
  const v = portrait
    ? c.createRadialGradient(540, 934, 280, 540, 738, 942)
    : c.createRadialGradient(960, 597, 290, 960, 550, 1160);
  v.addColorStop(0, '#01041000');
  v.addColorStop(0.65, '#01051112');
  v.addColorStop(1, '#010411af');
  c.fillStyle = v;
  c.fillRect(0, 0, w, h);
  if (portrait) portraitTitles(c);
  else {
    c.save();
    c.translate(947, 195);
    c.scale(1.125, 1.125);
    c.translate(-960, -169);
    titles(c, 2.1, true);
    c.restore();
  }
  return poster;
}
