/**
 * Unit coverage for the custom "mi" firework stencil.
 * Run with `npm run test:mi` (no browser or server needed).
 */
import assert from 'node:assert/strict';
import { MI_MARK_RATIO, MI_STENCIL } from '../src/scene/mi-shape.js';
import { FIREWORK_PATTERNS } from '../src/scene/fireworks.js';

const H = MI_MARK_RATIO;
const { full, reduced } = MI_STENCIL;
const all = (stencil) => [...stencil.edge, ...stencil.fill];
const center = (u, v) => [u - 0.5, H / 2 - v];
const countNear = (points, [x, y], radius) => points.filter((p) => Math.hypot(p.x - x, p.y - y) <= radius).length;

assert.equal(full.edge.length, 450, 'full contour keeps the whole logo outline');
assert.equal(full.fill.length, 120, 'full burst carries a sparse interior');
assert.equal(reduced.edge.length, 225, 'reduced motion halves the contour');
assert.equal(reduced.fill.length, 36, 'reduced motion uses a lighter interior');
assert.ok(reduced.edge.length + reduced.fill.length < (full.edge.length + full.fill.length) * 0.6);

for (const [name, stencil] of Object.entries(MI_STENCIL)) {
  for (const p of all(stencil)) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), `${name}: finite point`);
    assert.ok(p.x >= -0.51 && p.x <= 0.51, `${name}: x inside mark bounds`);
    assert.ok(p.y >= -H / 2 - 0.01 && p.y <= H / 2 + 0.01, `${name}: y inside mark bounds`);
  }
}

// All four strokes of the reference mark get particles: outer arch, its central
// post, and the separate i-bar.
const probes = [
  ['left stem', center(0.08, 0.34)],
  ['top arch', center(0.32, 0.06)],
  ['rounded shoulder', center(0.68, 0.28)],
  ['right arch stem', center(0.64, 0.5)],
  ['center post', center(0.36, 0.52)],
  ['i bar', center(0.92, 0.34)],
];
for (const [label, probe] of probes) {
  assert.ok(countNear(all(full), probe, 0.07) >= 4, `full: ${label} has sparks`);
  assert.ok(countNear(all(reduced), probe, 0.07) >= 2, `reduced: ${label} has sparks`);
}

// Counters and the gap between the m and the i must stay dark, or the glyph
// would collapse into a blob.
const holes = [
  ['left counter', center(0.215, 0.42)],
  ['right counter', center(0.505, 0.42)],
  ['counter above post', center(0.36, 0.19)],
  ['gap above m/i', center(0.78, 0.12)],
  ['gap between m/i', center(0.78, 0.45)],
];
for (const [label, hole] of holes) {
  assert.equal(countNear(all(full), hole, 0.032), 0, `full: ${label} stays empty`);
  assert.equal(countNear(all(reduced), hole, 0.032), 0, `reduced: ${label} stays empty`);
}

// MI is a random option, not the only manual burst. It appears exactly once
// next to the five existing shapes (with willow's extra copy as before).
assert.ok(FIREWORK_PATTERNS.includes('mi'), 'mi participates in pattern picking');
assert.equal(FIREWORK_PATTERNS.filter((p) => p === 'mi').length, 1);
assert.ok(new Set(FIREWORK_PATTERNS).size >= 6, 'other firework shapes remain available');
assert.ok(FIREWORK_PATTERNS.filter((p) => p === 'mi').length / FIREWORK_PATTERNS.length <= 0.2, 'mi stays occasional');

console.log('✓ mi-shape test passed: stencil proportion, strokes, counters and random inclusion');
