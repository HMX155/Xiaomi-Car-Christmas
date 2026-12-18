/**
 * Self-contained smoke test: boots Vite on a private port, then drives the
 * onboarding → 3D journey → fireworks → camera → palette → persistence flow
 * in headless Chrome. Run with `npm test`.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const PORT = Number(process.env.SMOKE_PORT || 5183);
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const server = await createServer({
  root: process.cwd(), logLevel: 'error',
  server: { host: '127.0.0.1', port: PORT, strictPort: true },
  preview: { host: '127.0.0.1', port: PORT, strictPort: true },
});
let browser;
try {
  await server.listen();
  const base = `http://127.0.0.1:${PORT}`;
  browser = await chromium.launch({
    headless: true, executablePath: CHROME,
    args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  });

  const sleep = (page, ms) => page.waitForTimeout(ms);
  async function waitFor(page, fn, timeout = 30000, step = 200, arg = undefined) {
    const end = Date.now() + timeout; let last;
    while (Date.now() < end) {
      last = await page.evaluate(fn, arg);
      if (last) return last;
      await sleep(page, step);
    }
    throw new Error(`waitFor timeout: ${JSON.stringify(last)}`);
  }

  /* ── Desktop ── */
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/?reset=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(page, 1000);

  // First visit offers immediate entry and optional personalisation.
  const fsBtn = page.locator('#fullscreenToggle');
  assert.equal(await page.locator('.lobby-topbar #fullscreenToggle').isVisible(), true);
  assert.equal(await fsBtn.getAttribute('aria-label'), '全屏展示');
  assert.equal(await page.locator('#ctaSlot').isVisible(), true, 'one tap entry');
  assert.equal(await page.locator('#monthSelect').isDisabled(), true, 'month select waits for year');
  assert.equal(await page.locator('#paintGrid .paint-option[aria-pressed="true"]').getAttribute('data-paint'), 'titanium');
  const paintLabels = await page.locator('#paintGrid .paint-option-name').allInnerTexts();
  assert.equal(paintLabels.length, 9, 'nine official paint options');
  assert.ok(paintLabels.includes('影青色'), 'official Shadow Teal paint is present');
  assert.equal(await page.locator('#paintGrid .paint-option[data-paint="shadowteal"] .paint-orb')
    .evaluate((n) => getComputedStyle(n).getPropertyValue('--sw').trim()), '#b5cad1', 'Shadow Teal uses its official swatch sample');
  assert.equal(await page.locator('#paintGrid').evaluate((n) => getComputedStyle(n).gridTemplateColumns.split(' ').length), 3,
    'nine paints use a balanced 3×3 grid');

  await page.locator('#personalize summary').click();
  await page.locator('#nickname').fill('小满');
  await fsBtn.click();
  await waitFor(page, () => document.fullscreenElement === document.documentElement, 5000, 80);
  assert.equal(await fsBtn.getAttribute('aria-label'), '退出全屏');
  assert.equal(await page.locator('#nickname').inputValue(), '小满');
  // Purchase months are limited to YU7's launch month (June 2025) through now.
  const yearValues = await page.locator('#yearSelect option').evaluateAll((opts) => opts.map((o) => o.value));
  const currentYear = new Date().getFullYear();
  assert.deepEqual(yearValues, ['', String(currentYear), '2025'], 'only launch year through current year');
  await page.locator('#yearSelect').selectOption('2025');
  assert.equal(await page.locator('#monthSelect').isDisabled(), false);
  const monthValues = await page.locator('#monthSelect option').evaluateAll((opts) => opts.map((o) => o.value).filter(Boolean));
  assert.deepEqual(monthValues, ['6', '7', '8', '9', '10', '11', '12'], 'first selectable month is 2025-06');
  await page.locator('#monthSelect').selectOption('11');
  assert.equal(await page.locator('#ctaSlot').isVisible(), true, 'CTA appears after date');
  assert.match(await page.locator('#dateHint').innerText(), /第 2 个圣诞节/);
  await page.locator('#paintGrid .paint-option[data-paint="emerald"]').click();

  await page.locator('#launchBtn').click();
  await waitFor(page, () => window.__yu7.getStage()?.inputReady === true);
  await waitFor(page, () => window.__yu7.getStage()?.arrived === true, 10000);
  await sleep(page, 800);
  const greeting = await page.evaluate(() => ({
    text: document.querySelector('#journeyTitle').textContent.replace(/\s+/g, ''),
    aria: document.querySelector('#journeyTitle').getAttribute('aria-label'),
    name: document.querySelector('#greetName').textContent,
    number: document.querySelector('#visitNumber').textContent,
  }));
  assert.equal(greeting.name, '小满');
  assert.equal(greeting.number, '2');
  assert.ok(greeting.text.includes('这是我们一起过的第2个圣诞节'));
  assert.ok(greeting.aria.includes('第 2 个圣诞节'));
  assert.match(await page.innerText('#greetingNote'), /圣诞/, 'anniversary greetings include the Christmas wish');

  // The same control can exit lobby fullscreen and re-enter it from the scene.
  assert.equal(await page.locator('.journey-topbar #fullscreenToggle').isVisible(), true);
  assert.equal(await page.evaluate(() => document.fullscreenElement === document.documentElement), true);
  assert.equal(await fsBtn.getAttribute('aria-label'), '退出全屏');
  await fsBtn.click();
  await waitFor(page, () => !document.fullscreenElement, 5000, 80);
  await fsBtn.click();
  await waitFor(page, () => Boolean(document.fullscreenElement), 5000, 80);
  assert.equal(await fsBtn.getAttribute('aria-pressed'), 'true');
  assert.equal(await fsBtn.getAttribute('aria-label'), '退出全屏');
  assert.ok((await fsBtn.getAttribute('class')).includes('is-fullscreen'));
  await fsBtn.click();
  await waitFor(page, () => !document.fullscreenElement, 5000, 80);
  assert.equal(await fsBtn.getAttribute('aria-pressed'), 'false');
  assert.equal(await fsBtn.getAttribute('aria-label'), '全屏展示');

  await waitFor(page, () => window.__yu7.getStage()?.allGrown === true, 24000);
  const before = await page.evaluate(() => window.__yu7.getDebug().stage.userFireworks);
  await page.mouse.click(100, 200);
  await sleep(page, 250);
  assert.ok((await page.evaluate(() => window.__yu7.getDebug().stage.userFireworks)) > before, 'canvas click launches a firework');
  const clickPattern = await page.evaluate(() => window.__yu7.getStage().firework.stats.lastUserPattern);
  assert.ok(['peony', 'willow', 'ring', 'star', 'ringPeony', 'mi'].includes(clickPattern), 'manual bursts pick a random shape');

  // Force the custom MI pattern once so the smoke suite exercises its burst
  // path even when the random click happened to choose another shape.
  await page.evaluate(() => {
    const st = window.__yu7.getStage();
    st._nextAutoAt = 1e9;
    st.autoQueue.length = 0;
  });
  const miBurstsBefore = await page.evaluate(() => window.__yu7.getStage().firework.stats.bursts);
  assert.equal(await page.evaluate(() => window.__yu7.getStage().firework.launchAtNdcX(0.25, { auto: false, pattern: 'mi' })), true, 'mi pattern launches');
  await sleep(page, 1900);
  const miAfter = await page.evaluate(() => ({
    pattern: window.__yu7.getStage().firework.stats.lastUserPattern,
    bursts: window.__yu7.getStage().firework.stats.bursts,
    sparks: window.__yu7.getStage().firework.sparkCount,
  }));
  assert.equal(miAfter.pattern, 'mi');
  assert.ok(miAfter.bursts > miBurstsBefore, 'mi pattern bursts');
  assert.ok(miAfter.sparks > 200, 'mi burst creates its particle mark');

  const azBefore = (await page.evaluate(() => window.__yu7.getDebug().stage.rig.azTarget));
  await page.mouse.move(820, 590); await page.mouse.down(); await page.mouse.move(950, 560, { steps: 12 }); await page.mouse.up();
  await sleep(page, 650);
  const azAfter = (await page.evaluate(() => window.__yu7.getDebug().stage.rig.azTarget));
  assert.ok(Math.abs(azAfter - azBefore) > 0.1, 'dragging orbits the camera');

  await page.locator('#paintBtn').click();
  await sleep(page, 100);
  assert.equal(await page.locator('#paintPopover').isVisible(), true);
  await page.locator('#paletteGrid .paint-option[data-paint="cherry"]').click();
  await sleep(page, 400);
  assert.equal(await page.locator('#bottomPaint').innerText(), '车厘子红');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#paintPopover').isHidden(), true);

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('yu7-xmas-profile-v2')));
  assert.deepEqual({ nickname: stored.nickname, paint: stored.paintId, year: stored.year, month: stored.month }, {
    nickname: '小满', paint: 'cherry', year: 2025, month: 11,
  });

  // Returning visitors get a personalised pass; clearing it reopens onboarding.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(page, 1100);
  assert.equal(await page.locator('#welcomeBack').isVisible(), true, 'welcome-back panel shown');
  assert.equal(await page.locator('#wbName').innerText(), '小满');
  assert.equal(await page.locator('#wbCount').innerText(), '2');
  await page.locator('#clearProfileBtn').click();
  await sleep(page, 150);
  assert.equal(await page.locator('#onboardingPanel').isVisible(), true);
  assert.equal(await page.locator('#ctaSlot').isVisible(), true);
  assert.equal(await page.locator('#paintGrid .paint-option[aria-pressed="true"]').getAttribute('data-paint'), 'titanium');
  assert.equal(await page.evaluate(() => localStorage.getItem('yu7-xmas-profile-v2')), null);
  assert.equal(errors.length, 0, 'desktop page errors');
  await ctx.close();

  /* ── Mobile portrait regression: no bloom on narrow buffers, no overflow ── */
  const mctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  });
  await mctx.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
  const mp = await mctx.newPage();
  const mErrors = [];
  mp.on('pageerror', (e) => mErrors.push(e.message));
  await mp.addInitScript(() => localStorage.setItem('yu7-xmas-profile-v2', JSON.stringify({ nickname: '', paintId: 'titanium', year: 2025, month: 12 })));
  await mp.goto(`${base}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(mp, 1000);
  assert.equal(await mp.locator('#welcomeBack').isVisible(), true);
  assert.equal(await mp.locator('.lobby-topbar #fullscreenToggle').isVisible(), true);
  await mp.locator('#resumeBtn').tap();
  await waitFor(mp, () => window.__yu7.getStage()?.allGrown === true, 32000);
  await sleep(mp, 700);
  const mobile = await mp.evaluate(() => {
    const st = window.__yu7.getStage();
    return {
      postprocessing: st.getDebugState().postprocessing,
      calls: st.getDebugState().calls,
      tris: st.getDebugState().tris,
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      name: document.querySelector('#greetName').textContent,
      count: document.querySelector('#visitNumber').textContent,
      rect: document.querySelector('#stageCanvas').getBoundingClientRect().toJSON(),
    };
  });
  assert.equal(mobile.postprocessing, false, 'direct rendering is active (no bloom/composer)');
  assert.ok(mobile.tris <= 405000, 'interior meshes are skipped for performance');
  assert.equal(mobile.overflow, false, 'no horizontal overflow on mobile');
  assert.equal(mobile.name, '主人', 'empty nickname falls back to 主人');
  assert.equal(mobile.count, '2', '2025 → 2026 is the 2nd Christmas');
  assert.equal(mobile.rect.width, 390);
  assert.equal(mErrors.length, 0, 'mobile page errors');

  // reduced motion: fast growth, no auto show, user fireworks still work
  const rctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const rp = await rctx.newPage();
  await rp.addInitScript(() => localStorage.setItem('yu7-xmas-profile-v2', JSON.stringify({ nickname: '', paintId: 'titanium', year: 2025, month: 11 })));
  await rp.goto(`${base}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(rp, 900);
  await rp.locator('#resumeBtn').click();
  await waitFor(rp, () => window.__yu7.getStage()?.allGrown === true, 12000);
  await sleep(rp, 900);
  const reduced = await rp.evaluate(() => {
    const st = window.__yu7.getStage();
    return { reduced: st.reduced, postprocessing: st.getDebugState().postprocessing, auto: st.autoFireworks, allGrown: st.allGrown };
  });
  assert.equal(reduced.reduced, true);
  assert.equal(reduced.postprocessing, false);
  assert.equal(reduced.auto, 0, 'reduced motion skips auto fireworks');
  const rf0 = await rp.evaluate(() => window.__yu7.getStage().userFireworks);
  await rp.mouse.click(100, 200);
  await sleep(rp, 250);
  assert.ok((await rp.evaluate(() => window.__yu7.getStage().userFireworks)) > rf0, 'user fireworks still work');
  await rctx.close();
  await mctx.close();

  console.log('✓ smoke test passed: onboarding, 3D journey, fireworks, orbit, palette, returning visitor, mobile, reduced motion');
} finally {
  if (browser) await browser.close().catch(() => {});
  await server.close().catch(() => {});
}
