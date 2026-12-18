import { mulberry32 } from './utils.js';

// Vite emits the selected shot as a local asset (or data URI for build:single).
const photos = import.meta.glob('./postcards/*.webp', { eager: true, query: '?url', import: 'default' });
export const photoFor = (model, paint) => photos[`./postcards/${model}-${paint}.webp`];
const brush = '"Ma Shan Zheng", "Noto Serif SC", "Songti SC", serif';
const body = '"Noto Serif SC", "Songti SC", "PingFang SC", serif';

function wrap(ctx, text, width) {
  const lines = [];
  let line = '';
  for (const glyph of text) {
    if (ctx.measureText(line + glyph).width > width && !'，。！？、」'.includes(glyph)) {
      lines.push(line);
      line = '';
    }
    line += glyph;
  }
  return [...lines, line];
}

// The opened letter and the saved 3:4 keepsake share a single typeset image.
export async function drawLetter(photo, letter) {
  await Promise.all([photo.decode(), document.fonts.load(`52px ${brush}`, letter.stars)]);
  const canvas = document.createElement('canvas');
  canvas.width = 1200; canvas.height = 1600;
  const c = canvas.getContext('2d');
  const paper = c.createLinearGradient(0, 650, 380, 1600);
  paper.addColorStop(0, '#ecdebe'); paper.addColorStop(.5, '#fffaec'); paper.addColorStop(1, '#f5e9d1');
  c.fillStyle = paper; c.fillRect(0, 0, 1200, 1600);
  c.fillStyle = '#8755250b';
  const rng = mulberry32(1225);
  for (let n = 0; n < 28000; n++) c.fillRect(rng() * 1200, 690 + rng() * 910, 2, 1.5);
  c.drawImage(photo, 0, 58, 1200, 716, 0, 0, 1200, 716);
  const shade = c.createLinearGradient(0, 0, 0, 716);
  shade.addColorStop(0, '#001914d9'); shade.addColorStop(.49, '#00191400'); shade.addColorStop(1, '#03151640');
  c.fillStyle = shade; c.fillRect(0, 0, 1200, 716);
  c.textAlign = 'center'; c.fillStyle = '#ffe1ad'; c.font = '600 24px Manrope, sans-serif';
  c.fillText(`✦    C H R I S T M A S     ·     ${letter.year}    ✦`, 600, 103);
  c.fillStyle = '#fff8e9'; c.font = `110px ${brush}`; c.shadowColor = '#001c18'; c.shadowBlur = 22;
  c.fillText(letter.stars, 600, 237); c.shadowBlur = 0;
  c.lineWidth = 2; c.strokeStyle = '#b38548aa'; c.strokeRect(28, 28, 1144, 1544);
  c.strokeStyle = '#fff0cbab'; c.strokeRect(28, 28, 1144, 688);
  // Raised red wax seal across the photo/paper edge.
  c.save(); c.translate(600, 716); c.fillStyle = '#a3382a';
  c.shadowColor = '#461d1477'; c.shadowBlur = 10; c.shadowOffsetY = 5;
  c.beginPath();
  for (let i = 0; i < 120; i++) {
    const a = i * Math.PI / 60, r = 52 + Math.sin(8 * a) * 1.8 + Math.cos(3 * a) * 2;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath(); c.fill(); c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.beginPath(); c.arc(0, 0, 42, 0, 2 * Math.PI); c.strokeStyle = '#f5b977'; c.stroke();
  c.fillStyle = '#ffdda3'; c.font = '54px serif'; c.fillText('✦', 0, 19); c.restore();
  c.fillStyle = '#815525'; c.font = `500 30px Manrope, ${body}`; c.fillText(letter.memory, 600, 831);
  c.textAlign = 'left'; c.fillStyle = '#183f33'; c.font = `56px ${brush}`;
  c.fillText(letter.recipient, 92, 936, 1020);
  c.font = `500 42px ${body}`;
  const paragraphs = [letter.message, letter.signoff].map(t => wrap(c, t, 990));
  const step = Math.min(74, 370 / paragraphs.flat().length);
  let y = 1027;
  for (const paragraph of paragraphs) {
    for (const line of paragraph) { c.fillText(line, 98, y); y += step; }
    y += 21;
  }
  c.fillStyle = '#7c4225'; c.textAlign = 'right'; c.font = `48px ${brush}`;
  c.fillText(`—— ${letter.signature}`, 1106, 1435);
  c.strokeStyle = '#b7905f80'; c.beginPath(); c.moveTo(96, 1486); c.lineTo(1104, 1486); c.stroke();
  c.fillStyle = '#755f42'; c.textAlign = 'center'; c.font = '500 21px Manrope, sans-serif';
  const badge = letter.model.toUpperCase().split('').join(' ');
  c.fillText(letter.model === 'SU7' ? 'SU7  ·  3D model adapted from s1657270997  /  Sketchfab  ·  CC BY 4.0' : `X I A O M I     ${badge}      ✦      S N O W Y    N I G H T`, 600, 1536);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export failed'))));
}
