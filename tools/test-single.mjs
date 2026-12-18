/**
 * Regression test for the standalone yu7-christmas.html.
 *
 * It is intentionally loaded over file:// with Playwright's offline mode on:
 * if the build still needs /assets, /fonts or /model from a server, this test
 * fails. Both a desktop journey and a mobile portrait journey are exercised.
 *
 *   npm run test:single
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const htmlPath = path.resolve('yu7-christmas.html');
const fileUrl = pathToFileURL(htmlPath).href;

// Mirror the deploy gate that rejected the old single HTML.
const html = await readFile(htmlPath, 'utf8');
let largestInlineTag = 0;
for (const match of html.matchAll(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi)) {
  largestInlineTag = Math.max(largestInlineTag, Buffer.byteLength(match[0]));
}
assert.ok(largestInlineTag <= 16 * 1024 * 1024, `largest inline tag is below 16 MiB (${largestInlineTag} bytes)`);
assert.ok(Buffer.byteLength(html) < 16 * 1024 * 1024, 'the whole single HTML is now below 16 MiB');

const browser = await chromium.launch({
  headless: true,
  executablePath: CHROME,
  args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function openOffline(context) {
  const page = await context.newPage();
  const state = { pageErrors: [], consoleErrors: [], remoteRequests: [] };
  page.on('pageerror', (error) => state.pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') state.consoleErrors.push(message.text());
  });
  page.on('request', (request) => {
    if (!/^(?:file|data|blob):/.test(request.url())) state.remoteRequests.push(request.url());
  });
  return { page, state };
}

async function skipRite(page) {
  await page.waitForFunction(() => window.__yu7?.state.riteActive === true, null, { timeout: 40000 });
  await sleep(300);
  assert.equal(await page.evaluate(() => window.__yu7.skipRite()), true, 'rite skip is accepted');
}

let desktopContext;
let mobileContext;
try {
  /* ── Desktop: onboarding → rite → 3D arrival → interaction ── */
  desktopContext = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    offline: true,
  });
  await desktopContext.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
  const desktop = await openOffline(desktopContext);
  const page = desktop.page;
  await page.goto(`${fileUrl}?reset=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.locator('#carPreview').evaluate(img => img.decode());
  assert.equal(await page.evaluate(() => window.__yu7.state.modelState), 'idle');
  await sleep(500);

  assert.equal(await page.locator('#onboardingPanel').isVisible(), true, 'onboarding renders from disk');
  assert.equal(await page.locator('#ctaSlot').isVisible(), true, 'date is optional');
  await page.locator('#personalize summary').click();
  await page.locator('#nickname').fill('小满');
  await page.locator('#yearSelect').selectOption('2025');
  await page.locator('#monthSelect').selectOption('11');
  await page.locator('#paintGrid .paint-option[data-paint="emerald"]').click();
  assert.equal(await page.locator('#ctaSlot').isVisible(), true, 'CTA appears with a date');
  assert.match(await page.locator('#dateHint').innerText(), /第 2 个圣诞节/);
  await page.locator('#launchBtn').click();
  await page.waitForFunction(() => window.__yu7?.state.modelState === 'ready', null, { timeout: 60000 });
  const model = await page.evaluate(() => {
    const m = window.__yu7.state.model;
    return {
      meshes: m.meshes.length,
      images: m.baseImages.length,
      geometries: m.geometries.length,
      encoding: m.meta.geometryEncoding,
    };
  });
  assert.deepEqual(model, { meshes: 46, images: 3, geometries: 46, encoding: 'quantized-gzip-v2' }, 'embedded YU7 exterior fully decoded');
  assert.equal(await page.evaluate(() => window.__yu7.state.model.meshes.reduce(
    (count, mesh) => count + mesh.geometry.index.count / 3, 0)), 400625, 'all YU7 exterior triangles retained');
  assert.equal(desktop.state.remoteRequests.length, 0, 'no HTTP(S) request is made');
  assert.equal(desktop.state.pageErrors.length, 0, 'no page error after loading from disk');

  await skipRite(page);
  await page.waitForFunction(() => window.__yu7.getStage()?.arrived === true, null, { timeout: 30000 });
  await page.waitForFunction(() => window.__yu7.getStage()?.allGrown === true, null, { timeout: 30000 });
  await sleep(600);

  const journey = await page.evaluate(() => {
    const stage = window.__yu7.getStage();
    const debug = stage.getDebugState();
    return {
      debug,
      name: document.querySelector('#greetName').textContent,
      count: document.querySelector('#visitNumber').textContent,
      paint: document.querySelector('#bottomPaint').textContent,
      stored: JSON.parse(localStorage.getItem('yu7-xmas-profile-v2')),
    };
  });
  assert.equal(journey.name, '小满');
  assert.equal(journey.count, '2');
  assert.equal(journey.paint, '宝石绿');
  assert.equal(journey.debug.postprocessing, false);
  assert.ok(journey.debug.calls > 100, 'the 3D showroom is drawing the scene');
  assert.ok(journey.debug.tris > 350000 && journey.debug.tris <= 405000, 'visible car geometry is rendered');
  assert.equal(journey.debug.wheels, 4, 'all four wheel pivots were built');
  assert.deepEqual(journey.stored, { modelId: 'yu7', nickname: '小满', paintId: 'emerald', year: 2025, month: 11 });

  const before = await page.evaluate(() => window.__yu7.getStage().userFireworks);
  // Click open sky (not the car, which now opens the car→tree morph).
  await page.mouse.click(520, 230);
  await sleep(350);
  assert.ok(await page.evaluate(() => window.__yu7.getStage().userFireworks) > before, 'clicking the night sky launches a firework');

  const loadedFonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...new Set([...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family))];
  });
  for (const family of ['Italiana', 'Noto Serif SC', 'Manrope', 'Cormorant Garamond', 'Ma Shan Zheng']) {
    assert.ok(loadedFonts.includes(family), `embedded font is active: ${family}`);
  }
  assert.equal(desktop.state.remoteRequests.length, 0, 'the full journey stays offline');
  assert.equal(desktop.state.pageErrors.length, 0, 'no desktop page error');
  assert.equal(desktop.state.consoleErrors.length, 0, 'no desktop console error');

  // Re-open the same file: the profile saved in localStorage should drive the returning pass.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(800);
  assert.equal(await page.locator('#welcomeBack').isVisible(), true, 'returning pass restores after reload');
  assert.equal(await page.locator('#wbName').innerText(), '小满');
  assert.equal(await page.locator('#wbCount').innerText(), '2');
  await desktopContext.close();
  desktopContext = null;

  /* ── Mobile portrait: resume a saved pass and render the same embedded scene ── */
  mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    offline: true,
  });
  await mobileContext.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
  await mobileContext.addInitScript(() => {
    localStorage.setItem('yu7-xmas-profile-v2', JSON.stringify({ nickname: '', paintId: 'titanium', year: 2025, month: 12 }));
  });
  const mobile = await openOffline(mobileContext);
  const mp = mobile.page;
  await mp.goto(fileUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await mp.locator('#carPreview').evaluate(img => img.decode());
  assert.equal(await mp.evaluate(() => window.__yu7.state.modelState), 'idle');
  await sleep(500);
  assert.equal(await mp.locator('#welcomeBack').isVisible(), true, 'returning pass appears on mobile');
  await mp.locator('#resumeBtn').tap();
  await skipRite(mp);
  await mp.waitForFunction(() => window.__yu7.getStage()?.allGrown === true, null, { timeout: 35000 });
  await sleep(600);
  const mobileResult = await mp.evaluate(() => {
    const debug = window.__yu7.getStage().getDebugState();
    return {
      tris: debug.tris,
      postprocessing: debug.postprocessing,
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      canvasWidth: document.querySelector('#stageCanvas').getBoundingClientRect().width,
      name: document.querySelector('#greetName').textContent,
      count: document.querySelector('#visitNumber').textContent,
    };
  });
  assert.equal(mobileResult.overflow, false, 'no horizontal overflow on mobile');
  assert.equal(mobileResult.canvasWidth, 390);
  assert.equal(mobileResult.postprocessing, false);
  assert.ok(mobileResult.tris > 350000 && mobileResult.tris <= 405000);
  assert.equal(mobileResult.name, '主人');
  assert.equal(mobileResult.count, '2');
  assert.equal(mobile.state.remoteRequests.length, 0, 'mobile journey makes no remote request');
  assert.equal(mobile.state.pageErrors.length, 0, 'no mobile page error');
  assert.equal(mobile.state.consoleErrors.length, 0, 'no mobile console error');
  await mobileContext.close();
  mobileContext = null;

  console.log('✓ single-file test passed: offline file:// boot, embedded model/fonts, desktop journey, mobile journey');
} finally {
  if (desktopContext) await desktopContext.close().catch(() => {});
  if (mobileContext) await mobileContext.close().catch(() => {});
  await browser.close().catch(() => {});
}
