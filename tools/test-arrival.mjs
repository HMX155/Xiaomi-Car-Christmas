/**
 * V8 arrival cinematic: 7s of slow automatic orbit after the car stops, then
 * the car automatically becomes the hero tree → 圣诞快乐 → button back to car.
 * Also checks that the return to the car does NOT re-arm the automatic tour.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({
  headless: true, executablePath: CHROME,
  args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});
const sleep = (page, ms) => page.waitForTimeout(ms);
async function waitFor(page, fn, timeout = 20000, step = 50, arg = undefined) {
  const end = Date.now() + timeout; let last;
  while (Date.now() < end) {
    last = await page.evaluate(fn, arg);
    if (last) return last;
    await sleep(page, step);
  }
  throw new Error(`waitFor timeout: ${JSON.stringify(last)}`);
}

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('yu7-xmas-profile-v2',
    JSON.stringify({ nickname: '小满', paintId: 'titanium', year: 2025, month: 11 })));
  await page.goto('http://127.0.0.1:5180/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(page, 1000);
  await page.locator('#resumeBtn').click();
  await waitFor(page, () => window.__yu7.state.riteActive === true, 20000, 80);
  await page.evaluate(() => window.__yu7.skipRite());
  await waitFor(page, () => window.__yu7.getStage()?.arrived === true, 20000, 80);

  const start = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { time: st.time, az: st.rig.az, morph: st.morphState, auto: st.getDebugState().autoTour };
  });
  assert.equal(start.auto.enabled, true, 'automatic arrival tour is enabled by default');
  assert.equal(start.morph, 'car');
  assert.equal(start.auto.orbit.dur, 7, 'the automatic orbit lasts 7 seconds');
  const sweep = start.auto.orbit.sweep;
  assert.ok(sweep > 0.15 && sweep < 0.35, 'the arrival orbit is a slow, short arc');

  await waitFor(page, () => window.__yu7.getStage().getDebugState().autoTour.orbit?.t > 3.1, 6000, 25);
  const mid = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { az: st.rig.az, morph: st.morphState, orbit: st.getDebugState().autoTour.orbit };
  });
  assert.equal(mid.morph, 'car', 'still in car form while orbiting');
  assert.ok(mid.az > start.az + 0.04, 'camera has already begun orbiting around the car');
  assert.ok(mid.az < start.az + sweep, 'orbit is still in progress, not finished in one jump');

  await waitFor(page, () => window.__yu7.getStage().morphState === 'toTree', 8000, 20);
  const auto = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { time: st.time, az: st.rig.az, morph: st.morphState, auto: st.getDebugState().autoTour };
  });
  const elapsed = auto.time - start.time;
  assert.ok(elapsed > 6.8 && elapsed < 7.4, `tree morph starts about 7s after arrival (got ${elapsed.toFixed(2)}s)`);
  assert.ok(Math.abs((auto.az - start.az) - sweep) < 0.02, 'orbit ends at the full slow sweep');
  assert.equal(auto.auto.orbit, null, 'orbit is released when the morph begins');

  await waitFor(page, () => window.__yu7.getStage().morphState === 'text', 14000, 50);
  await waitFor(page, () => window.__yu7.getStage().textMorph.active === false, 6000, 50);
  assert.deepEqual(await page.evaluate(() => {
    const { nickname, wish } = window.__yu7.getStage().textMorph;
    return [nickname, wish];
  }), ['小满', '圣诞快乐']);
  const toggle = page.locator('#morphToggle');
  assert.equal(await toggle.isDisabled(), false, 'return-to-car button is enabled after the automatic text state');
  await toggle.click();
  await waitFor(page, () => window.__yu7.getStage().morphState === 'car', 12000, 50);

  // A deliberate return to the car must not start the auto tour a second time.
  await sleep(page, 700);
  const returned = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { state: st.morphState, orbit: st.getDebugState().autoTour.orbit };
  });
  assert.equal(returned.state, 'car');
  assert.equal(returned.orbit, null, 'automatic tour is one-shot per arrival');

  assert.equal(errors.length, 0, 'no page errors');
  console.log('✓ arrival test passed: 7s auto orbit → automatic car→tree→text → toggle back without re-arming');
  await ctx.close();
} finally {
  await browser.close().catch(() => {});
}
