import { chromium } from 'playwright-core';
const browser = await chromium.launch({
  headless: true,
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});
const sleep = (page, ms) => page.waitForTimeout(ms);
async function settle(page, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) { await page.evaluate(() => 0); await page.waitForTimeout(40); }
}
async function waitFor(page, fn, t = 25000, s = 120, arg = undefined) {
  const end = Date.now() + t; let last;
  while (Date.now() < end) { last = await page.evaluate(fn, arg); if (last) return last; await sleep(page, s); }
  throw new Error('timeout ' + JSON.stringify(last));
}

/* ── Desktop ── */
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGEERR', e.message));
await page.goto('http://127.0.0.1:5180/?reset=1', { waitUntil: 'domcontentloaded', timeout: 60000 });
await sleep(page, 1700);

await page.screenshot({ path: 'docs/screenshots/01-lobby.png' });
await page.locator('#personalize summary').click();
await page.locator('#nickname').fill('小满');
await page.locator('#yearSelect').selectOption('2025');
await page.locator('#monthSelect').selectOption('11');
await sleep(page, 650);
await page.screenshot({ path: 'docs/screenshots/02-boarding-pass.png' });

// Trigger with DOM click so Playwright actionability doesn't consume the loader time.
await page.evaluate(() => document.querySelector('#launchBtn').click());
await waitFor(page, () => window.__yu7.state.stagePrepared === true, 10000);
// Pause the staged ring mid-flight for a crisp loader screenshot, then let it finish.
await page.evaluate(() => { __yu7.state.stagePrepared = false; __yu7.state.loaderShownAt = performance.now() - 1180; });
await sleep(page, 140);
await page.screenshot({ path: 'docs/screenshots/08-loader.png' });
await page.evaluate(() => { __yu7.state.stagePrepared = true; __yu7.state.loaderShownAt = performance.now() - 3200; });

// V4 ritual: the ink reveal, the finished letter, and the fold into the corner.
await waitFor(page, () => window.__yu7.state.riteActive === true, 20000, 80);
await waitFor(page, () => document.querySelector('#journeyTitle .ink-atomic')?.classList.contains('is-inked'), 15000, 30);
await sleep(page, 380); // let the big numeral's own ink-in animation become visible
await page.screenshot({ path: 'docs/screenshots/10-rite-writing.png' });
await waitFor(page, () => window.__yu7.state.ritePhase === 'hold', 12000, 40);
await page.evaluate(() => window.__yu7.getRite()._clearTimers());
await sleep(page, 1400); // let the verse + sub-line fade all the way in
await page.screenshot({ path: 'docs/screenshots/11-rite-complete.png' });
// Freeze the fold at ~420 ms for a crisp, readable mid-flight still. Do the
// detection + pause in the same in-page task, otherwise the CDP round-trip
// can let the 3D drive advance past the text while we are still pausing.
await page.evaluate(async () => {
  window.__yu7.getRite()._leave();
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  window.__galleryPaused = document.getAnimations().filter((a) => a.playState === 'running');
  for (const a of window.__galleryPaused) { a.pause(); a.currentTime = 420; }
  window.__yu7.getStage().pause();
});
await page.screenshot({ path: 'docs/screenshots/12-rite-fly.png' });
await page.evaluate(() => {
  for (const a of window.__galleryPaused) { try { a.play(); } catch { /* noop */ } }
  window.__yu7.getStage().resume();
});

await waitFor(page, () => window.__yu7.getStage()?.entering === true, 8000, 40);
await waitFor(page, () => window.__yu7.getStage()?.time > 1.7, 8000, 40);
await page.screenshot({ path: 'docs/screenshots/09-dolly-entry.png' });
await waitFor(page, () => window.__yu7.getStage()?.inputReady === true, 22000, 120);
await waitFor(page, () => window.__yu7.getStage()?.arrived === true, 8000, 100);
await sleep(page, 900);
await page.screenshot({ path: 'docs/screenshots/03-journey-arrived.png' });

await waitFor(page, () => window.__yu7.getStage()?.allGrown === true, 18000, 150);
await waitFor(page, () => window.__yu7.getStage()?.firework.stats.bursts >= 2, 15000, 150);
await page.evaluate(() => { const st = window.__yu7.getStage(); st.autoQueue.length = 0; st._nextAutoAt = 1e9; });
await sleep(page, 2200);
const b0 = await page.evaluate(() => window.__yu7.getStage().firework.stats.bursts);
await page.evaluate(() => {
  const st = window.__yu7.getStage();
  st.firework.launchAtNdcX(0.30, { auto: false, targetNdcY: 0.43, paletteIndex: 2, pattern: 'ringPeony' });
  st.firework.launchAtNdcX(0.55, { auto: false, targetNdcY: 0.59, paletteIndex: 5, pattern: 'star' });
});
await waitFor(page, (b) => window.__yu7.getStage().firework.stats.bursts >= b, 12000, 100, b0 + 2);
await settle(page, 620);
await page.screenshot({ path: 'docs/screenshots/04-journey-fireworks.png' });

await page.evaluate(() => { const st = window.__yu7.getStage(); st.firework.launchAtNdcX(0.64, { auto: false, targetNdcY: 0.46, paletteIndex: 5, pattern: 'willow' }); });
await page.locator('#paintBtn').click(); await sleep(page, 240);
await page.locator('#paletteGrid .paint-option[data-paint="cherry"]').click();
await sleep(page, 1600);
await page.screenshot({ path: 'docs/screenshots/05-journey-palette.png' });
await page.locator('#paletteClose').click();

// V7 — the car bursts into stardust, gathers into a hero tree, then into 圣诞快乐.
await sleep(page, 300);
await page.locator('#morphToggle').click();
await page.evaluate(() => new Promise((resolve) => {
  const look = () => {
    const st = window.__yu7.getStage();
    if (st.morphState === 'tree') { st.pause(); resolve(true); return; }
    requestAnimationFrame(look);
  };
  look();
}));
await page.screenshot({ path: 'docs/screenshots/15-morph-tree.png' });
await page.evaluate(() => window.__yu7.getStage().resume());
await page.evaluate(() => new Promise((resolve) => {
  const look = () => {
    const st = window.__yu7.getStage();
    if (st.morphState === 'toText' && st.textMorph.progress >= 0.38) { st.pause(); resolve(true); return; }
    requestAnimationFrame(look);
  };
  look();
}));
await page.screenshot({ path: 'docs/screenshots/14-morph-particles.png' });
await page.evaluate(() => window.__yu7.getStage().resume());
await waitFor(page, () => window.__yu7.getStage()?.morphState === 'text', 6000, 40);
await sleep(page, 400);
await page.screenshot({ path: 'docs/screenshots/16-morph-text.png' });
await page.locator('#morphToggle').click();
await waitFor(page, () => window.__yu7.getStage()?.morphState === 'car', 6000, 40);

await page.reload({ waitUntil: 'domcontentloaded' }); await sleep(page, 1500);
await page.screenshot({ path: 'docs/screenshots/06-returning.png' });
await ctx.close();

/* ── Mobile journey, default titanium paint ── */
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await mctx.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
const mp = await mctx.newPage();
await mp.addInitScript(() => localStorage.setItem('yu7-xmas-profile-v2', JSON.stringify({ nickname: '小满', paintId: 'titanium', year: 2025, month: 11 })));
mp.on('pageerror', (e) => console.log('MPAGEERR', e.message));
await mp.goto('http://127.0.0.1:5180/', { waitUntil: 'domcontentloaded' }); await sleep(mp, 1100);
await mp.locator('#resumeBtn').tap();
await waitFor(mp, () => window.__yu7.getStage()?.allGrown === true, 26000, 180);
await waitFor(mp, () => window.__yu7.getStage()?.firework.stats.bursts >= 2, 16000, 150);
await mp.evaluate(() => { const st = window.__yu7.getStage(); st.autoQueue.length = 0; st._nextAutoAt = 1e9; });
await sleep(mp, 2000);
const mb0 = await mp.evaluate(() => window.__yu7.getStage().firework.stats.bursts);
await mp.evaluate(() => {
  const st = window.__yu7.getStage();
  st.firework.launchAtNdcX(0.22, { auto: false, targetNdcY: 0.14, paletteIndex: 2, pattern: 'ringPeony' });
  st.firework.launchAtNdcX(-0.30, { auto: false, targetNdcY: 0.04, paletteIndex: 5, pattern: 'star' });
});
await waitFor(mp, (b) => window.__yu7.getStage().firework.stats.bursts >= b, 10000, 100, mb0 + 2);
await settle(mp, 620);
await mp.screenshot({ path: 'docs/screenshots/07-mobile-journey.png' });
await mctx.close();
await browser.close();
console.log('gallery done');
