import { SCORE_START, TITLE_AT } from './timeline.js';

const clamp = (x) => Math.min(1, Math.max(0, x)),
  sm = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  e = (x, a, b) => sm((x - a) / (b - a));
function type(c, txt, font, x, y, col, ls = 0, align = 'center') {
  c.save();
  c.font = font;
  c.textBaseline = 'alphabetic';
  c.textAlign = align;
  c.letterSpacing = `${ls}px`;
  const m = c.measureText(txt);
  c.fillStyle = col;
  c.shadowColor = '#000a12';
  c.shadowBlur = 12;
  c.shadowOffsetY = 3;
  c.fillText(txt, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * 0.5);
  c.restore();
}
function shade(c, x, y, rx, ry, k) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const bg = c.createRadialGradient(0, 0, 0.05, 0, 0, 1);
  bg.addColorStop(0, `rgba(0,10,16,${k})`);
  bg.addColorStop(0.55, `rgba(0,10,16,${0.72 * k})`);
  bg.addColorStop(1, 'rgba(0,10,16,0)');
  c.fillStyle = bg;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
export function star(c, x, y, R, k = 1) {
  c.save();
  c.translate(x, y);
  c.scale(R * 0.77, R);
  c.globalAlpha *= clamp(k);
  c.shadowBlur = 12;
  c.shadowColor = '#ffbd5d';
  c.fillStyle = '#ffe7b4';
  c.beginPath();
  c.moveTo(0, -1);
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(0.09, -0.09, 1, 0);
    c.rotate(Math.PI / 2);
  }
  c.fill();
  c.restore();
}
function flank(c, x, y, len, dir = 1) {
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  let f = c.createLinearGradient(0, 0, len, 0);
  f.addColorStop(0, '#ffdda6');
  f.addColorStop(1, '#efb86900');
  c.fillStyle = f;
  c.fillRect(0, -1, len, 2);
  star(c, -16, 0, 10);
  c.restore();
}
function brush(c, t, txt, cy, size, step, start, speed = 0.079) {
  const col = c.createLinearGradient(0, cy - size * 0.46, 0, cy + size * 0.54);
  col.addColorStop(0, '#ffedbf');
  col.addColorStop(0.39, '#fffbef');
  col.addColorStop(0.67, '#fff7dc');
  col.addColorStop(1, '#f6ce8e');
  const a = ((txt.length - 1) * step) / 2;
  for (let i = 0; i < txt.length; i++) {
    const ph = t - start - speed * i,
      prog = e(ph, 0, 0.39);
    if (!prog) continue;
    const x = 960 + i * step - a,
      dy = cy + 14 * (1 - prog);
    c.save();
    c.globalAlpha *= prog;
    c.shadowColor = '#ffcb7399';
    c.shadowBlur = 9;
    const fs = `${size}px Brush`;
    c.font = fs;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = col;
    c.fillText(txt[i], x, dy + 4);
    c.restore();
    if (ph < 0.57) {
      const life = Math.sin(Math.PI * clamp(ph / 0.57));
      star(c, x + step * (ph / 0.54 - 0.44), dy + 0.39 * size - 25 * ph, 16 * life + 0.001, life);
    }
  }
}
export function portraitTitles(c) {
  c.save();
  // Keep the brush title on the same centre line as the film's opening titles.
  c.translate(540 - 960, 0);
  shade(c, 960, 216, 760, 315, 0.64);
  const gold = '#f8d999';
  c.font = '52px Brush';
  c.letterSpacing = '4px';
  const width = c.measureText(user.nickname).width;
  c.font = '42px Manrope';
  c.letterSpacing = '3px';
  const modelWidth = c.measureText(user.model).width;
  const nameWidth = Math.min(width, 620 - modelWidth);
  const size = 52 * nameWidth / Math.max(width, 1);
  const left = 960 - (nameWidth + 180 + modelWidth) / 2;
  const right = 1920 - left;
  const y = 155;
  flank(c, left - 54, y, 92, -1);
  type(c, user.nickname, `${size}px Brush`, left + nameWidth / 2, y, gold, 4 * size / 52);
  star(c, left + nameWidth + 38, y, 15);
  type(c, '小米', '600 42px "Songti SC"', right - modelWidth - 57, y, gold, 3);
  type(c, user.model, '42px Manrope', right - modelWidth / 2, y, gold, 3);
  flank(c, right + 54, y, 92);
  const step = 918 / user.title.length;
  brush(c, 2.1, user.title, 283, step * 0.95, step, 0.045);
  star(c, 480, 285, 13);
  star(c, 1440, 281, 13);
  c.restore();
}
export function titles(c, t, cover = false) {
  const age = cover ? t : t - (TITLE_AT - SCORE_START);
  if (age < 0) return;
  c.save();
  if (t < 5) {
    const gone = e(t, 4.09, 4.84);
    c.globalAlpha = (1 - gone) * e(age, 0, 0.28);
    shade(c, 960, 133, 838, 282, 0.63);
    c.translate(0, -gone * 17 + 7 * (1 - e(age, 0, 0.66)));
    c.save();
    c.globalAlpha *= 0.42 + 0.58 * e(age, 0, 0.45);
    // Three-character names retain the original framing. Expand the name area
    // symmetrically for longer names, keeping the model clear on the right.
    c.save();
    c.font = '46px Brush';
    c.letterSpacing = '4px';
    const width = c.measureText(user.nickname).width;
    c.font = '36px Manrope';
    c.letterSpacing = '3px';
    const modelExtra = Math.max(0, c.measureText(user.model).width - 78);
    c.restore();
    const size = Math.min(46, (46 * 670) / Math.max(width, 1));
    const extra = Math.max(0, Math.min(width, 670) - 151) / 2;
    c.translate(-modelExtra / 2, 0);
    type(c, user.nickname, `${size}px Brush`, 828, 100, '#f8d999', (4 * size) / 46);
    c.save();
    c.translate(extra, 0);
    star(c, 942, 100, 14);
    type(c, '小米', '600 36px "Songti SC"', 1022, 100, '#f8d999', 3);
    type(c, user.model, '36px Manrope', 1116 + modelExtra / 2, 100, '#f8d999', 3);
    flank(c, 1194 + modelExtra, 100, 126);
    c.restore();
    flank(c, 710 - extra, 100, 126, -1);
    c.restore();
    brush(
      c,
      age,
      user.title,
      220,
      Math.min(108, 972 / user.title.length),
      Math.min(116, 1044 / user.title.length),
      0.045,
    );
    star(c, 399, 217, 13 + 4 * Math.cos(t * 3), e(age, 0.71, 1.14));
    star(c, 1521, 210, 15 + 4 * Math.sin(t * 2), e(age, 0.9, 1.36));
    star(c, 1542, 189, 6, e(age, 1.06, 1.58));
    star(c, 381, 239, 6, e(age, 0.92, 1.34));
  }
  if (t >= 8 && t < 11.7) {
    const op = e(t, 8.01, 8.51) * (1 - e(t, 10.68, 11.34));
    c.globalAlpha = op;
    c.translate(24 * (1 - op) - 13, -88);
    shade(c, 404, 378, 570, 372, 0.89);
    c.save();
    c.translate(0, 12 * (1 - op));
    c.font = '100px Garamond';
    c.letterSpacing = '2px';
    const size = Math.min(111, 41800 / c.measureText(user.date).width);
    const width = c.measureText(user.date).width * size / 100;
    type(c, user.date, `${size}px Garamond`, 342, 326, '#fff2cd', size / 50);
    type(c, '提车', '55px Brush', 342 + width / 2 + 98, 328, '#fff2cd', 7);
    c.restore();
    const ln = e(t, 8.12, 8.76);
    flank(c, 451, 416, 263 * ln);
    flank(c, 385, 416, 262 * ln, -1);
    star(c, 418, 416, 15);
    c.globalAlpha *= e(t, 8.25, 8.79);
    const wide = user.model.length > 3;
    type(c, '小米', `600 ${wide ? 42 : 47}px "Songti SC"`, wide ? 203 : 220, 484, '#ffedc9', 3);
    type(c, user.model, wide ? '39px Manrope' : '44px Manrope', wide ? 363 : 340, 484, '#ffedc9', 2.2);
    star(c, wide ? 482 : 437, 484, 7.5);
    type(
      c,
      user.paintName,
      `600 ${user.paintName.length > 3 ? 42 : 47}px "Songti SC"`,
      wide ? 610 : 570,
      484,
      '#ffedc9',
      user.paintName.length > 3 ? 3 : 5,
    );
  }
  if (t >= 24.1) {
    c.globalAlpha = e(t, 24.1, 24.6);
    shade(c, 960, 134, 795, 285, 0.7);
    c.translate(0, 3);
    type(c, 'Merry Christmas', '58px Garamond', 960, 104, '#ffda9b', 2.0);
    flank(c, 706, 104, 106, -1);
    flank(c, 1214, 104, 106);
    brush(c, t, '愿每一程，都平安到家', 225, 94, 101, 24.28, 0.061);
  }
  c.restore();
  if (t > 27.12) {
    c.save();
    c.globalAlpha = e(t, 27.12, 27.98);
    c.fillStyle = '#010509';
    c.fillRect(0, 0, 1920, 1080);
    c.restore();
  }
}
