import * as THREE from 'three';

function makeCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  return canvas;
}

function finish(canvas, { srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function createGlowTexture(size = 128) {
  const c = makeCanvas(size); const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,.92)');
  g.addColorStop(0.42, 'rgba(255,255,255,.34)');
  g.addColorStop(0.7, 'rgba(255,255,255,.08)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  return finish(c);
}

export function createStarTexture(size = 256) {
  const c = makeCanvas(size); const ctx = c.getContext('2d');
  const cx = size / 2, cy = size / 2;
  ctx.clearRect(0, 0, size, size);
  // halo
  const halo = ctx.createRadialGradient(cx, cy, size * 0.02, cx, cy, size * 0.5);
  halo.addColorStop(0, 'rgba(255,229,166,.75)');
  halo.addColorStop(0.22, 'rgba(255,204,118,.25)');
  halo.addColorStop(0.55, 'rgba(255,186,80,.07)');
  halo.addColorStop(1, 'rgba(255,186,80,0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, size, size);

  // Five-point star, hand-built so it stays crisp at every DPR.
  const outer = size * 0.35, inner = outer * 0.43;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const fill = ctx.createLinearGradient(cx - outer, cy - outer, cx + outer, cy + outer);
  fill.addColorStop(0, '#fffdf0');
  fill.addColorStop(0.45, '#ffe2a3');
  fill.addColorStop(1, '#f2b956');
  ctx.shadowColor = 'rgba(255,205,112,.95)';
  ctx.shadowBlur = size * 0.09;
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,247,224,.65)';
  ctx.lineWidth = Math.max(1, size * 0.008);
  ctx.stroke();
  return finish(c);
}

export function createMoonTexture(size = 512) {
  const c = makeCanvas(size); const ctx = c.getContext('2d');
  const cx = size / 2, cy = size / 2;
  const halo = ctx.createRadialGradient(cx, cy, size * 0.1, cx, cy, size * 0.5);
  halo.addColorStop(0, 'rgba(229,238,255,.12)');
  halo.addColorStop(0.35, 'rgba(181,210,255,.04)');
  halo.addColorStop(0.7, 'rgba(140,175,225,.012)');
  halo.addColorStop(1, 'rgba(140,175,225,0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, size, size);

  // Crescent via a warm disc and an offset "bite".
  const moon = makeCanvas(size);
  const m = moon.getContext('2d');
  const mg = m.createRadialGradient(cx - 20, cy - 24, 8, cx, cy, size * 0.29);
  mg.addColorStop(0, '#fffdf2');
  mg.addColorStop(0.55, '#ffecc7');
  mg.addColorStop(1, '#e5c08a');
  m.fillStyle = mg;
  m.beginPath(); m.arc(cx, cy, size * 0.27, 0, Math.PI * 2); m.fill();
  // subtle crater softness
  m.fillStyle = 'rgba(180,144,98,.18)';
  [[-24, 16, 15], [10, 34, 8], [28, -12, 10], [-36, -22, 7]].forEach(([dx, dy, r]) => {
    m.beginPath(); m.arc(cx + dx, cy + dy, r * size / 512, 0, Math.PI * 2); m.fill();
  });
  m.globalCompositeOperation = 'destination-out';
  m.beginPath(); m.arc(cx + size * 0.12, cy - size * 0.05, size * 0.25, 0, Math.PI * 2); m.fill();
  m.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.shadowColor = 'rgba(255,235,192,.8)';
  ctx.shadowBlur = size * 0.06;
  ctx.drawImage(moon, 0, 0);
  ctx.restore();
  return finish(c);
}

export function createBlobShadowTexture(size = 256) {
  const c = makeCanvas(size); const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0,0,0,.92)');
  g.addColorStop(0.45, 'rgba(0,0,0,.68)');
  g.addColorStop(0.78, 'rgba(0,0,0,.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  return finish(c, { srgb: false });
}

export function createSoftRingTexture(size = 256) {
  const c = makeCanvas(size); const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.22, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.62, 'rgba(255,255,255,.12)');
  g.addColorStop(0.77, 'rgba(255,255,255,.55)');
  g.addColorStop(0.9, 'rgba(255,255,255,.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  return finish(c);
}

/** Soft dark smoke halo behind a firework burst so it reads against fairy lights. */
export function createBurstShadeTexture(size = 256) {
  const c = makeCanvas(size); const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0,0,0,.86)');
  g.addColorStop(0.4, 'rgba(0,0,0,.56)');
  g.addColorStop(0.72, 'rgba(0,0,0,.2)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  return finish(c, { srgb: false });
}
