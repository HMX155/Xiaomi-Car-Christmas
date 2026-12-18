/**
 * V4 rite regression: loader → snow / star dial → per-glyph ink reveal →
 * hold → fly to the top-right → delayed 3D drive with spinning wheels.
 * Also checks that Space skips the rite and that the stage still arrives.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (page, ms) => page.waitForTimeout(ms);
async function waitFor(page, fn, timeout = 20000, step = 80, arg = undefined) {
  const end = Date.now() + timeout; let last;
  while (Date.now() < end) {
    last = await page.evaluate(fn, arg);
    if (last) return last;
    await sleep(page, step);
  }
  throw new Error(`waitFor timeout: ${JSON.stringify(last)}`);
}

const browser = await chromium.launch({
  headless: true, executablePath: CHROME,
  args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => { errors.push(e.message); });
  await page.goto('http://127.0.0.1:5180/?reset=1', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(page, 1200);
  await page.locator('#personalize summary').click();
  await page.locator('#nickname').fill('小满');
  await page.locator('#yearSelect').selectOption('2025');
  await page.locator('#monthSelect').selectOption('11');
  await page.locator('#launchBtn').click();

  // Regression: the shader warm-up render must never be left visible behind
  // the loader (it used to show the car through a translucent scrim).
  const loaderState = await page.evaluate(() => new Promise((resolve) => {
    const started = performance.now();
    const look = () => {
      const s = window.__yu7?.state; const st = window.__yu7?.getStage?.();
      if (s?.stagePrepared && st) {
        const loader = document.querySelector('#journeyLoader');
        const style = getComputedStyle(loader);
        let maxPixel = -1;
        try {
          const gl = st.renderer.getContext();
          const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
          const px = new Uint8Array(4); let max = 0;
          const sx = Math.max(8, w >> 6), sy = Math.max(8, h >> 6);
          for (let y = 0; y < h; y += sy) for (let x = 0; x < w; x += sx) {
            gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
            max = Math.max(max, px[0] + px[1] + px[2]);
          }
          maxPixel = max;
        } catch { /* readPixels may be unavailable on some GL backends */ }
        resolve({
          carVisible: st.carRig.visible,
          loaderHidden: loader.classList.contains('is-hidden'),
          bg: style.backgroundImage,
          maxPixel,
        });
        return;
      }
      if (s?.riteActive || performance.now() - started > 20000) { resolve(null); return; }
      setTimeout(look, 10);
    };
    look();
  }));
  assert.ok(loaderState, 'stage gets prepared before the loader ends');
  assert.equal(loaderState.loaderHidden, false, 'loader is still on screen while inspected');
  assert.equal(loaderState.carVisible, false, 'warm-up car is hidden before the loader leaves');
  assert.ok(!/rgba\([^)]*0\.\d+\s*\)/.test(loaderState.bg), 'loader backdrop is fully opaque');
  assert.ok(loaderState.maxPixel < 60, 'warm-up frame was cleared from the canvas (no car flash)');

  await waitFor(page, () => window.__yu7.getDebug().rite?.active === true, 12000, 80);
  assert.equal(await page.locator('#rite').isVisible(), true, 'rite layer is visible');
  assert.equal(await page.locator('#journey').evaluate((e) => e.classList.contains('is-rite')), true, 'rite owns the chrome');

  const total = await page.locator('#journeyTitle .ink-char, #journeyTitle .ink-atomic').count();
  const snow = await page.evaluate(() => {
    const c = document.querySelector('#riteSnow');
    return { w: c.width, h: c.height };
  });
  assert.ok(snow.w > 1000 && snow.h > 700, 'ritual snow canvas measured to the viewport (not 1×1)');

  // Write in progress: glyphs appear one at a time, not all at once.
  await waitFor(page, () => {
    const all = document.querySelectorAll('#journeyTitle .ink-char, #journeyTitle .ink-atomic').length;
    const n = document.querySelectorAll('#journeyTitle .ink-char.is-inked, #journeyTitle .ink-atomic.is-inked').length;
    return n >= 3 && n < all ? n : 0;
  }, 8000, 50);
  const firstCount = await page.locator('#journeyTitle .is-inked').count();
  await waitFor(page, (c) => document.querySelectorAll('#journeyTitle .is-inked').length > c, 4000, 50, firstCount);
  assert.equal(await page.evaluate(() => !!window.__yu7.getStage()?.entering), false, 'the car has not entered while writing');

  // All glyphs inked + the verse; text block is centred before it flies away.
  await waitFor(page, () => window.__yu7.state.ritePhase === 'hold', 15000, 50);
  assert.equal(await page.locator('#journeyTitle .is-inked').count(), total, 'all glyphs reveal before the hold');
  assert.equal(await page.locator('#rite').evaluate((e) => e.classList.contains('is-complete')), true);
  const hold = await page.evaluate(() => {
    const r = document.querySelector('#greeting').getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width };
  });
  assert.ok(Math.abs(hold.cx - 720) < 4 && Math.abs(hold.cy - 500) < 24, 'rite copy is centred on screen');

  // Sample the FLIP from inside the page once the animation itself has
  // advanced past 360 ms (the first WebGL frame can block the main thread, so
  // wall-clock timers are not a reliable way to catch the mid-flight layout).
  const mid = await page.evaluate(() => new Promise((resolve) => {
    const deadline = performance.now() + 5000;
    const g = document.querySelector('#greeting');
    const look = () => {
      const anim = g.getAnimations().find((a) => a.effect?.getTiming().duration === 1100);
      if (anim && anim.currentTime >= 360) {
        const r = g.getBoundingClientRect();
        resolve({
          w: r.width, left: r.left, top: r.top,
          inked: document.querySelectorAll('#journeyTitle .is-inked').length,
          leaving: document.querySelector('#rite').classList.contains('is-leaving'),
          ct: Math.round(anim.currentTime),
        });
        return;
      }
      if (performance.now() > deadline) { resolve(null); return; }
      requestAnimationFrame(look);
    };
    look();
  }));
  assert.ok(mid, 'the leaving phase is reached');
  assert.ok(mid.w < hold.w * 0.96, `rite copy is shrinking ${JSON.stringify({ hold, mid })}`);
  assert.ok(mid.left > hold.cx - hold.w / 2, 'rite copy is moving right');
  assert.equal(mid.inked, total, 'the ink stays solid while the copy is flying (no rewrite flash)');
  assert.equal(mid.leaving, true, 'rite backdrop fades during the FLIP');

  await waitFor(page, () => window.__yu7.getStage()?.entering === true, 5000, 25);
  await waitFor(page, () => window.__yu7.getStage().time > 0.08, 3000, 20);
  const w1 = await page.evaluate(() => {
    const s = window.__yu7.getStage().getDebugState();
    return { angle: s.wheelAngle, x: s.carX, wheels: s.wheels };
  });
  await waitFor(page, (a) => window.__yu7.getStage().wheelAngle > a + 0.5, 4000, 30, w1.angle);
  const w2 = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    const s = st.getDebugState();
    return { angle: s.wheelAngle, x: s.carX, wheels: s.wheels, radius: st.wheelRadius };
  });
  assert.equal(w2.wheels, 4, 'four independent wheel pivots exist');
  assert.ok(w2.x > w1.x, 'the car is travelling left → right');
  assert.ok(Math.abs((w2.angle - w1.angle) - (w2.x - w1.x) / w2.radius) < 0.002, 'wheel angle = distance / radius (no slip)');

  await waitFor(page, () => window.__yu7.state.riteDone === true, 4000, 30);
  const landed = await page.evaluate(() => {
    const r = document.querySelector('#greeting').getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, w: r.width, hidden: document.querySelector('#rite').hidden };
  });
  assert.equal(landed.hidden, true, 'rite layer is removed after the hand-off');
  assert.ok(landed.left > 720 && landed.top < 500, 'the greeting landed in the top-right corner');
  assert.ok(landed.right <= 1440 && landed.w > 280 && landed.w < 520, 'top-right greeting keeps its compact final size');
  assert.equal(await page.locator('#journey').evaluate((e) => e.classList.contains('is-rite')), false, 'journey chrome returns after the rite');
  assert.equal(await page.locator('.journey-topbar').evaluate((e) => e.inert), false, 'top bar is interactive again');

  await waitFor(page, () => window.__yu7.getStage()?.inputReady === true, 12000, 80);
  await waitFor(page, () => window.__yu7.getStage()?.arrived === true, 5000, 80);
  const finalAngle = await page.evaluate(() => window.__yu7.getStage().wheelAngle);
  const expected = await page.evaluate(() => (0 - window.__yu7.getStage().startX) / window.__yu7.getStage().wheelRadius);
  assert.ok(Math.abs(finalAngle - expected) < 0.01, 'wheels stop exactly when the car stops');
  assert.ok(finalAngle > 20, 'front wheels have spun several turns during the drive');

  // V4.2: a tall/short forest with a galaxy-scale particle budget.
  const forest = await page.evaluate(() => {
    const f = window.__yu7.getStage().forest;
    const hs = f.trees.map((t) => t.h);
    return { min: Math.min(...hs), max: Math.max(...hs), points: f.totalPoints, trees: f.trees.length };
  });
  assert.equal(forest.trees, 9, 'the forest still has nine trees');
  assert.ok(forest.max / forest.min > 2.5, 'tree heights are clearly staggered');
  assert.ok(forest.points > 30000, 'the galaxy forest carries a dense particle field');

  // V4.4: the tyres must be real rubber, not the configurator's grey metal.
  const tyre = await page.evaluate(() => {
    const mats = window.__yu7.getStage().model.materials.filter((m) => /^轮胎/.test(m.name));
    return mats.map((m) => ({
      enhanced: Boolean(m.userData.tireEnhanced),
      metalness: m.metalness, roughness: m.roughness,
      colour: '#' + m.color.getHexString(),
    }));
  });
  assert.equal(tyre.length, 2, 'both tyre materials exist');
  assert.ok(tyre.every((m) => m.enhanced && m.metalness === 0 && m.roughness < 0.8), 'tyre material is rubber, not grey metal');
  assert.ok(tyre.every((m) => m.colour !== '#898989'), 'tyre colour is deep charcoal');

  // V4.1: the camera must follow the dragging pointer immediately, not on release.
  const grabBefore = await page.evaluate(() => {
    const r = window.__yu7.getStage().rig;
    return { az: r.az, el: r.el };
  });
  await page.mouse.move(720, 520);
  await page.mouse.down();
  await page.mouse.move(770, 545, { steps: 4 });
  await sleep(page, 50);
  const grabDuring = await page.evaluate(() => {
    const st = window.__yu7.getStage(); const r = st.rig;
    return { az: r.az, el: r.el, azTarget: r.azTarget, dragging: st.dragging };
  });
  assert.equal(grabDuring.dragging, true, 'pointer is captured while dragging');
  assert.ok(Math.abs(grabDuring.az - grabBefore.az) > 0.08, 'the camera follows the pointer before release');
  assert.ok(Math.abs(grabDuring.el - grabBefore.el) > 0.03, 'vertical drag responds before release');
  assert.ok(Math.abs(grabDuring.az - grabDuring.azTarget) < 0.002, 'live angle is in sync with the drag target');
  await page.mouse.up();

  // Space skips the rite (fresh reload → returning pass → resume).
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(page, 1100);
  await page.locator('#resumeBtn').click();
  await waitFor(page, () => window.__yu7.state.riteActive === true, 12000, 60);
  await waitFor(page, () => document.querySelectorAll('#journeyTitle .is-inked').length >= 1, 5000, 30);
  const skipT0 = Date.now();
  await page.keyboard.press('Space');
  await waitFor(page, () => window.__yu7.state.ritePhase === 'leaving', 2000, 20);
  assert.ok(Date.now() - skipT0 < 1200, 'Space skips the writing immediately');
  await waitFor(page, () => window.__yu7.getStage()?.arrived === true, 12000, 80);
  assert.equal(await page.locator('#rite').isHidden(), true);

  assert.equal(errors.length, 0, 'no page errors');
  console.log('✓ rite test passed: snow → ink → hold → fly to top-right → wheel-driven entry → skip');
  await ctx.close();
} finally {
  await browser.close().catch(() => {});
}
