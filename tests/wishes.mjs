import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WISHES, nextWish, letterFor } from '../src/wishes.js';
import { validateProfile } from '../src/logic.js';

const now = new Date(2026, 11, 18);
test('all 24 opening lines and their letters are explicitly about Christmas', () => {
  assert.equal(WISHES.length, 24);
  for (const [opening, closing, stars, message, signoff] of WISHES) {
    assert.match(opening, /圣诞/);
    assert.match(message, /圣诞/);
    assert.doesNotMatch([opening, closing, stars, message, signoff].join(''), /新年|新的一年|跨年|元旦/);
    assert.ok([opening, closing].every(line => [...line].length <= 9), `long greeting: ${opening}${closing}`);
  }
});

test('a full deck has no duplicate greetings, messages or constellations', () => {
  const deck = Array.from({length: WISHES.length}, nextWish);
  for (const key of ['opening','stars','message','signoff']) {
    assert.equal(new Set(deck.map(w => w[key])).size, WISHES.length, key);
  }
  assert.ok(deck.every(w => [...w.stars].length === 4));
  assert.notEqual(deck.at(-1).index, nextWish().index);
});

test('a date is optional, partial or invalid dates never turn into anniversaries', () => {
  const p = { modelId:'su7', paintId:'gulf', nickname:'小满' };
  const empty = validateProfile(p, now);
  assert.equal(empty.year, null);
  assert.deepEqual(validateProfile(empty, now), empty);
  assert.equal(validateProfile({ ...p, year:2024 }, now), null);
  assert.equal(validateProfile({ ...p, month:8 }, now), null);
  assert.equal(validateProfile({ ...p, year:2024, month:2 }, now), null);
  assert.equal(validateProfile({}, now), null);
  const letter = letterFor(empty, nextWish(), now);
  assert.doesNotMatch(letter.memory, /第|提车|NaN|null/);
  assert.match(letter.signature, /海湾蓝 SU7/);
  const old = validateProfile({ year:2025, month:6, nickname:'张三' }, now);
  const before = letterFor(old, nextWish(), now);
  assert.match(before.memory, /2025.06.*第 2 个/);
  assert.match(before.signature, /YU7/);
});
