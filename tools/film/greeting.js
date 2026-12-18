import { mulberry32, smoothstep } from '/src/utils.js';
import { WISHES } from '/src/wishes.js';
import { star } from './titles.js';
import { SCENE_START, DRIVE_START } from './timeline.js';

// Render the site's 雪人来访 card on the film clock, independent of real-time
// DOM animations and the random wish deck used in the interactive experience.
const [opening, closing] = WISHES.find((wish) => wish[2] === '雪人来访');
const gold = '#ffe6b4';
const tau = 2 * Math.PI;

function night() {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  const c = canvas.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, 1080);
  sky.addColorStop(0, '#010805');
  sky.addColorStop(0.53, '#061811');
  sky.addColorStop(1, '#020a08');
  c.fillStyle = sky;
  c.fillRect(0, 0, 1920, 1080);
  for (const [x, y, rx, ry, color] of [
    [320, 100, 680, 430, '#41926a38'], [1590, 60, 535, 415, '#c594491f'],
    [960, 500, 960, 510, '#5b806334'], [100, 990, 670, 310, '#226a5238'],
    [1740, 925, 560, 345, '#2d83562b'],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const haze = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    haze.addColorStop(0, color);
    haze.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = haze;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  return canvas;
}

function dial(c, t) {
  c.save();
  c.globalAlpha *= smoothstep(0, 1.35, t);
  const r = 490 + 4 * Math.sin(1.4 * t);
  for (const [radius, color] of [[r, '#ebcf9320'], [r * 0.71, '#ebcf9313']]) {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = 1.4;
    c.arc(960, 550, radius, 0, tau);
    c.stroke();
  }
  for (let i = 0; i < 84; i++) {
    const a = i * tau / 84 + t * 0.019;
    const k = 0.5 + 0.5 * Math.cos(a * 4 + 1.6 * t);
    c.beginPath();
    c.fillStyle = `rgba(251,216,151,${0.11 + 0.22 * k})`;
    c.arc(960 + (r - 21) * Math.cos(a), 550 + (r - 21) * Math.sin(a), 1.2 + k, 0, tau);
    c.fill();
  }
  star(c, 960, 550 - r, 20 + 3 * Math.sin(t * 1.6), 0.85);
  c.restore();
}

function ink() {
  // Same punctuation, line breaks and character intervals as RitualCeremony.
  const glyphs = [];
  let at = 0.76;
  for (const [line, text] of ['亲爱的主人，', opening, closing].entries()) {
    for (const [i, char] of [...text].entries()) {
      const name = line === 0 && (i === 3 || i === 4);
      const x = 960 + (i - (text.length - 1) / 2) * 151 + 27;
      glyphs.push({ char, name, x, y: 347 + 207 * line, at, color: name || line === 2 ? gold : '#fff9ed' });
      at += (name ? 0.125 : 0.092) + (/[，。]/.test(char) ? 0.15 : 0);
    }
    at += 0.24;
  }
  return glyphs;
}

function write(c, glyph, time) {
  const { x, y, at, name, color, char } = glyph;
  const age = time - at;
  if (age <= 0) return;
  const progress = 1 - (1 - Math.min(1, age / 0.5)) ** 3;
  c.save();
  c.font = name ? '700 145px "Noto Serif SC", "Songti SC"' : '148px Brush';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.globalAlpha *= smoothstep(0, 0.10, age);
  if (progress < 1) {
    c.beginPath();
    c.rect(x - 82, y - 86, 164 * progress, 176);
    c.clip();
    if (age < 0.2) c.filter = `blur(${(1 - age / 0.2) * 8}px)`;
  }
  c.fillText(char, x, y + (name ? 3 : 7) + 10 * (1 - progress));
  c.restore();
  if (age < 0.32) {
    const light = Math.sin(Math.PI * age / 0.32);
    star(c, x - 60 + 140 * progress, y - 50 + 85 * progress, 15 * light, light);
  }
}

export function greeting(year, model) {
  const sky = night();
  const rng = mulberry32(251225);
  const glyphs = ink();
  const flakes = Array.from({ length: 213 }, (_, i) => ({
    x: rng() * 1970 - 25, y: rng() * 1140, phase: rng() * tau,
    r: i < 16 ? 5 + 9 * rng() : 0.6 + 2.75 * rng(),
    speed: i < 16 ? 64 + 34 * rng() : 12 + 36 * rng(),
    alpha: 0.17 + 0.5 * rng(),
  }));
  return (c, t) => {
    c.save();
    c.globalAlpha = 1 - smoothstep(SCENE_START, DRIVE_START + 0.25, t);
    c.drawImage(sky, 0, 0);
    dial(c, t);
    for (const [i, f] of flakes.entries()) {
      const x = f.x + 16 * Math.sin(t * 0.52 + f.phase);
      const y = (f.y + t * f.speed) % 1140 - 30;
      const a = f.alpha * (0.78 + 0.22 * Math.sin(t + f.phase));
      c.beginPath();
      if (i < 40) {
        const glow = c.createRadialGradient(x, y, 0, x, y, f.r * 2.7);
        glow.addColorStop(0, i < 16 ? `rgba(223,237,231,${a * 0.61})` : `rgba(255,229,156,${a})`);
        glow.addColorStop(0.47, `rgba(252,234,186,${a * 0.18})`);
        glow.addColorStop(1, '#fff4d000');
        c.fillStyle = glow;
        c.arc(x, y, f.r * 2.7, 0, tau);
      } else {
        c.fillStyle = `rgba(235,246,241,${a})`;
        c.arc(x, y, f.r, 0, tau);
      }
      c.fill();
    }
    const out = smoothstep(4.95, SCENE_START + 0.1, t);
    c.globalAlpha *= 1 - out;
    c.translate(960, 540 - 33 * out);
    c.scale(1 - 0.10 * out, 1 - 0.10 * out);
    c.translate(-960, -540);
    const appear = smoothstep(0.17, 0.91, t);
    c.save();
    c.globalAlpha *= appear;
    c.translate(960, 168 + 14 * (1 - appear));
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = '35px Manrope';
    c.letterSpacing = '8px';
    c.fillStyle = '#edcf92';
    const caption = `DEC 25 · ${year}   —   MERRY CHRISTMAS`;
    c.fillText(caption, 0, 0);
    const edge = c.measureText(caption).width / 2 + 35;
    for (const side of [-1, 1]) {
      const line = c.createLinearGradient(side * edge, 0, side * (edge + 118), 0);
      line.addColorStop(0, '#e6c685');
      line.addColorStop(1, '#e6c68500');
      c.fillStyle = line;
      c.fillRect(side * edge, -1, side * 118, 3);
    }
    c.restore();
    for (const g of glyphs) write(c, g, t);
    const signed = smoothstep(3.56, 4.27, t);
    c.globalAlpha *= signed;
    c.textAlign = 'center';
    c.font = '39px "Noto Serif SC", "Songti SC"';
    c.letterSpacing = '5px';
    c.fillStyle = '#e3c99a';
    c.fillText(`——  你的 ${model}`, 960, 934 + 10 * (1 - signed));
    c.restore();
  };
}
