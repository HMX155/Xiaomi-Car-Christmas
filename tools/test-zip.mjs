/**
 * End-to-end check for the upload-ready ZIP.
 *
 * It is intentionally served from a sub-path (/yu7-test/) to prove that every
 * link is relative. The extracted archive is tested over HTTP in Chromium on
 * desktop + mobile, including the quantized/gzipped showroom geometry and the
 * post-arrival car ⇄ tree morph toggle.
 *
 *   npm run test:zip
 */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { access, mkdir, readFile, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { chromium } from 'playwright-core';

const execFileAsync = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const zipFile = path.join(root, 'yu7-christmas-website.zip');
const extractDir = path.join(root, '.zip-test');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PREFIX = '/yu7-test/';

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.binz': 'application/octet-stream',
};

async function exists(file) {
  try { await access(file); return true; } catch { return false; }
}

async function collectFiles(directory) {
  const out = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) out.push(...await collectFiles(fullPath));
    else out.push(fullPath);
  }
  return out;
}

async function makeServer() {
  const requests = [];
  const failures = [];
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://127.0.0.1');
      requests.push(url.pathname);
      if (!url.pathname.startsWith(PREFIX)) {
        failures.push(`outside prefix: ${url.pathname}`);
        response.writeHead(404); response.end('not found'); return;
      }
      let relative = url.pathname.slice(PREFIX.length);
      if (!relative || relative.endsWith('/')) relative += 'index.html';
      relative = decodeURIComponent(relative);
      const file = path.resolve(extractDir, relative);
      if (file !== extractDir && !file.startsWith(extractDir + path.sep)) {
        failures.push(`path traversal: ${url.pathname}`);
        response.writeHead(403); response.end(); return;
      }
      const data = await readFile(file);
      response.writeHead(200, {
        'content-type': mime[path.extname(file)] || 'application/octet-stream',
        'content-length': data.length,
        'cache-control': 'no-store',
      });
      response.end(data);
    } catch (error) {
      failures.push(`${request.url}: ${error.code || error.message}`);
      response.writeHead(404); response.end('not found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    server,
    requests,
    failures,
    baseUrl: `http://127.0.0.1:${server.address().port}${PREFIX}`,
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitFor = (page, fn, timeout = 40000) =>
  page.waitForFunction(fn, null, { timeout });

async function openPage(context) {
  const page = await context.newPage();
  const state = { pageErrors: [], consoleErrors: [], requestFailures: [] };
  page.on('pageerror', (error) => state.pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') state.consoleErrors.push(message.text());
  });
  page.on('requestfailed', (request) => state.requestFailures.push(`${request.url()} :: ${request.failure()?.errorText}`));
  return { page, state };
}

async function skipRite(page) {
  await waitFor(page, () => window.__yu7?.state.riteActive === true, 40000);
  await sleep(300);
  assert.equal(await page.evaluate(() => window.__yu7.skipRite()), true, 'rite skip accepted');
}

// Hold the real ZIP mesh response to exercise both normal handoff and recovery
// without relying on network speed or a fixed duration for the greeting.
async function testSlowJourney(browser, baseUrl) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => requests.push(new URL(request.url()).pathname));
  await page.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
  await page.goto(baseUrl);
  for (const id of ['su7', 'n70', 'yu7', 'n90']) {
    await page.check(`input[value="${id}"]`);
    await page.locator('#carPreview').evaluate(img => img.decode());
  }
  await page.click('#paintGrid [data-paint="wine"]');
  await page.locator('#carPreview').evaluate(img => img.decode());
  const models = () => requests.filter(url => url.includes('/model/'));
  assert.deepEqual(models(), [], 'choosing cars and paints only loads their previews');
  let releaseMesh;
  const gate = new Promise(resolve => { releaseMesh = resolve; });
  await page.route('**/n90-geometry.binz', async route => { await gate; await route.continue(); }, { times: 1 });
  await page.click('#launchBtn');
  await skipRite(page);
  await waitFor(page, () => window.__yu7.state.ritePhase === 'waiting', 5000);
  await page.keyboard.press('Enter');
  assert.match(await page.innerText('#riteHint'), /N90 Max.*圣诞夜[\s\S]+%/);
  assert.equal(await page.locator('#rite').isVisible(), true);
  assert.equal(await page.evaluate(() => window.__yu7.state.stagePrepared), false);
  assert.equal(requests.some(url => url.endsWith('.mp3')), false, 'samples wait for the mesh');
  releaseMesh();
  await waitFor(page, () => window.__yu7.getStage()?.entering && window.__yu7.state.riteDone);
  const meta = JSON.parse(await readFile(path.join(extractDir, 'assets/model/n90-model.json'), 'utf8'));
  const expected = ['n90-model.json', meta.geometryFile, ...meta.images.map(image => image.file)];
  assert.deepEqual(models().sort(), expected.map(file => `${PREFIX}assets/model/${file}`).sort(),
    'only the selected N90 Max metadata, geometry and textures are requested once');

  // Simulate a failed download on a return visit. Retry the saved configuration.
  await page.goto(baseUrl);
  await page.route('**/n90-geometry.binz', route => route.abort(), { times: 1 });
  await page.click('#resumeBtn');
  await page.waitForSelector('#loaderRetry');
  assert.equal(await page.evaluate(() => window.__yu7.state.modelState), 'error');
  const greeting = await page.getAttribute('#journeyTitle', 'aria-label');
  await page.click('#loaderRetry');
  await waitFor(page, () => window.__yu7.getStage()?.arrived);
  assert.equal(await page.getAttribute('#journeyTitle', 'aria-label'), greeting);
  assert.equal(await page.locator('#journeyLoader').isHidden(), true);
  assert.deepEqual(await page.evaluate(() => [window.__yu7.state.model.modelId, window.__yu7.state.selectedPaintId]), ['n90', 'wine']);
  assert.deepEqual(errors, []);
  await page.close();
}

await rm(extractDir, { recursive: true, force: true });
await mkdir(extractDir, { recursive: true });
await execFileAsync('unzip', ['-q', zipFile, '-d', extractDir]);

let serverInfo;
let browser;
let desktopContext;
let mobileContext;
try {
  /* ── Archive / HTML gate checks, mirroring the deploy platform's objections ── */
  const indexPath = path.join(extractDir, 'index.html');
  assert.equal(await exists(indexPath), true, 'index.html is at the ZIP root');
  assert.equal(await exists(path.join(extractDir, 'dist', 'index.html')), false, 'no extra dist wrapper');
  assert.equal(await exists(path.join(extractDir, 'assets')), true, 'assets/ exists beside index.html');
  assert.deepEqual((await readdir(extractDir)).sort(), ['assets', 'index.html'], 'root contains exactly index.html + assets/');
  assert.equal(await exists(path.join(extractDir, 'assets', 'model', 'yu7-geometry.binz')), true, 'compressed geometry is present');
  assert.equal(await exists(path.join(extractDir, 'assets', 'model', 'yu7-geometry.bin')), false, 'float geometry was replaced');
  assert.equal(await exists(path.join(extractDir, 'assets', 'fonts', 'noto-serif-sc-subset.woff2')), true);
  assert.equal(await exists(path.join(extractDir, 'assets', 'favicon.svg')), true);
  assert.equal((await readdir(path.join(extractDir, 'assets', 'model', 'textures'))).length, 3, 'only referenced exterior textures ship');
  const html = await readFile(indexPath, 'utf8');
  assert.ok(Buffer.byteLength(html) < 16 * 1024 * 1024, 'entry HTML itself is far under 16 MiB');
  const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (const match of inlineScripts) {
    assert.match(match[1], /\bsrc="\.\/assets\//, 'every script is an external ./assets file');
    assert.equal(match[2].trim(), '', 'no large inline script survives');
  }
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)];
  assert.equal(styles.length, 0, 'styles are external files, not inline');
  assert.doesNotMatch(html, /(?:src|href)="\/(?!\/)/, 'no root-absolute asset URL in HTML');
  assert.match(html, /href="\.\/assets\/favicon\.svg"/);
  assert.match(html, /href="\.\/assets\/fonts\//);
  const allFiles = await collectFiles(extractDir);
  assert.ok(allFiles.every((file) => !file.endsWith('.map')), 'no source maps in the deploy archive');
  assert.ok(allFiles.every((file) => !path.basename(file).startsWith('.')), 'no hidden macOS metadata in the archive');

  serverInfo = await makeServer();
  browser = await chromium.launch({
    headless: true,
    executablePath: CHROME,
    args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  });

  /* ── Desktop: sub-path deploy → embedded-less ZIP → quantized model → journey ── */
  desktopContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await desktopContext.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
  const desktop = await openPage(desktopContext);
  const page = desktop.page;
  await page.goto(`${serverInfo.baseUrl}?reset=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await waitFor(page, () => Boolean(window.__yu7), 20000);
  await page.locator('#carPreview').evaluate(img => img.decode());
  assert.equal(await page.evaluate(() => window.__yu7.state.modelState), 'idle');
  await sleep(500);

  assert.equal(await page.locator('#onboardingPanel').isVisible(), true);
  assert.equal(await page.locator('#ctaSlot').isVisible(), true);
  await page.locator('#personalize summary').click();
  await page.locator('#nickname').fill('小满');
  await page.locator('#yearSelect').selectOption('2025');
  await page.locator('#monthSelect').selectOption('11');
  await page.locator('#paintGrid .paint-option[data-paint="emerald"]').click();
  assert.equal(await page.locator('#ctaSlot').isVisible(), true);
  assert.equal(serverInfo.requests.some(url => /\/model\/|\/(three\.module|stage|model-mesh)-|\.mp3$|-subset\.woff2$/.test(url)), false,
    'no models, 3D code, sound effects or large journey fonts before launch');
  await page.locator('#launchBtn').click();
  await waitFor(page, () => window.__yu7.state.modelState === 'ready', 60000);
  const loadedModel = await page.evaluate(() => {
    const model = window.__yu7.state.model;
    return {
      encoding: model.meta.geometryEncoding,
      geometryFile: model.meta.geometryFile,
      meshes: model.meshes.length,
      images: model.baseImages.length,
      geometries: model.geometries.length,
      triangles: model.meshes.reduce((count, m) => count + m.geometry.index.count / 3, 0),
      posType: model.meshes[0].geometry.attributes.position.array.constructor.name,
      indexType: model.meshes[0].geometry.index.array.constructor.name,
      indexMax: Math.max(...[...model.meshes[0].geometry.index.array]),
    };
  });
  assert.equal(loadedModel.encoding, 'quantized-gzip-v2');
  assert.equal(loadedModel.geometryFile, 'yu7-geometry.binz');
  assert.equal(loadedModel.triangles, 400625, 'all YU7 exterior triangles retained');
  assert.equal(loadedModel.meshes, 46);
  assert.equal(loadedModel.images, 3);
  assert.equal(loadedModel.geometries, 46);
  assert.equal(loadedModel.posType, 'Float32Array', 'positions are expanded back for the renderer');
  assert.equal(loadedModel.indexType, 'Uint16Array');
  assert.ok(loadedModel.indexMax > 0);
  assert.ok(serverInfo.requests.some((url) => url.endsWith('/model/yu7-geometry.binz')), 'the compressed geometry was requested');
  assert.equal(serverInfo.requests.some((url) => url.endsWith('/model/yu7-geometry.bin')), false, 'the float geometry is not shipped');

  await skipRite(page);
  await waitFor(page, () => window.__yu7.getStage()?.arrived === true, 30000);
  await waitFor(page, () => window.__yu7.getStage()?.allGrown === true, 30000);
  await sleep(600);

  const journey = await page.evaluate(() => {
    const stage = window.__yu7.getStage();
    const debug = stage.getDebugState();
    return {
      debug,
      name: document.querySelector('#greetName').textContent,
      count: document.querySelector('#visitNumber').textContent,
      paint: document.querySelector('#bottomPaint').textContent,
      morphEnabled: !document.querySelector('#morphToggle').disabled,
      morphLabel: document.querySelector('#morphBtnLabel').textContent,
    };
  });
  assert.equal(journey.name, '小满');
  assert.equal(journey.count, '2');
  assert.equal(journey.paint, '宝石绿');
  assert.equal(journey.debug.postprocessing, false);
  assert.ok(journey.debug.calls > 100);
  assert.ok(journey.debug.tris > 350000 && journey.debug.tris <= 405000);
  assert.equal(journey.debug.wheels, 4);
  assert.equal(journey.debug.visibleTris, 400625, 'quantization preserves the visible triangle count');
  assert.equal(journey.morphEnabled, true, 'car ⇄ tree control is enabled at arrival');
  assert.equal(journey.morphLabel, '变成树');

  const fireworksBefore = await page.evaluate(() => window.__yu7.getStage().userFireworks);
  await page.mouse.click(520, 230); // empty sky, away from the car hit volume
  await sleep(350);
  assert.ok(await page.evaluate(() => window.__yu7.getStage().userFireworks) > fireworksBefore, 'sky click launches a firework');
  assert.equal(await page.evaluate(() => window.__yu7.getStage().morphState), 'car', 'sky click did not start the morph');

  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...new Set([...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family))];
  });
  for (const family of ['Italiana', 'Noto Serif SC', 'Manrope', 'Cormorant Garamond', 'Ma Shan Zheng']) {
    assert.ok(fonts.includes(family), `embedded font active: ${family}`);
  }
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('yu7-xmas-profile-v2'))), {
    modelId: 'yu7', nickname: '小满', paintId: 'emerald', year: 2025, month: 11,
  });

  // Regression for the newly added car → Christmas tree → car interaction.
  await page.locator('#morphToggle').click();
  await waitFor(page, () => window.__yu7.getStage().morphState === 'text', 12000);
  await sleep(250);
  assert.equal(await page.locator('#morphBtnLabel').innerText(), '变成车');
  assert.equal(await page.locator('#morphToggle').isEnabled(), true);
  await page.locator('#morphToggle').click();
  await waitFor(page, () => window.__yu7.getStage().morphState === 'car', 8000);
  await sleep(300);
  assert.equal(await page.locator('#morphBtnLabel').innerText(), '变成树');
  assert.equal(await page.evaluate(() => window.__yu7.getStage().carRig.visible), true, 'car returns after morph toggle');

  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(800);
  assert.equal(await page.locator('#welcomeBack').isVisible(), true);
  assert.equal(await page.locator('#wbName').innerText(), '小满');
  assert.equal(desktop.state.pageErrors.length, 0, 'no desktop page error');
  assert.equal(desktop.state.consoleErrors.length, 0, 'no desktop console error');
  assert.equal(desktop.state.requestFailures.length, 0, 'no failed desktop request');
  assert.equal(serverInfo.failures.length, 0, 'static server served every requested file');
  assert.ok(serverInfo.requests.every((url) => url.startsWith(PREFIX)), 'every desktop request stays under the deploy prefix');
  assert.equal(new Set(serverInfo.requests.filter((url) => /index(?:-[\w-]+)?\.html/.test(url))).size, 0, 'no root-relative HTML navigation leaked');
  // A new visit, even with a saved car, must not pull in the 3D payload.
  await page.click('#clearProfileBtn');
  for (const id of ['su7', 'n70', 'n90']) {
    if (id !== 'su7') await page.goto(`${serverInfo.baseUrl}?edit=1`);
    const before = serverInfo.requests.length;
    await page.check(`input[value="${id}"]`);
    await page.locator('#carPreview').evaluate(img => img.decode());
    assert.equal(await page.evaluate(() => window.__yu7.state.modelState), 'idle');
    assert.ok(!serverInfo.requests.slice(before).some(url => url.includes('/model/')));
    await page.click('#launchBtn');
    await page.waitForFunction(id => window.__yu7.state.stagePrepared && window.__yu7.state.model?.modelId === id, id);
    const files = serverInfo.requests.slice(before);
    assert.deepEqual(files.filter(url => url.endsWith('.binz')), [`${PREFIX}assets/model/${id}-geometry.binz`]);
    if (id === 'su7') assert.equal(await page.evaluate(() => window.__yu7.state.model.baseImages.length), 8);
    else assert.ok(files.some(url => url.endsWith(`/assets/model/skynomad/${id}-lamps.webp`)));
  }
  assert.deepEqual(serverInfo.failures, []);
  await desktopContext.close();
  desktopContext = null;

  /* ── Mobile portrait: same ZIP, returning pass, all-grown + no overflow ── */
  mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  await mobileContext.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
  await mobileContext.addInitScript(() => {
    localStorage.setItem('yu7-xmas-profile-v2', JSON.stringify({ nickname: '', paintId: 'titanium', year: 2025, month: 12 }));
  });
  const mobile = await openPage(mobileContext);
  const mp = mobile.page;
  await mp.goto(serverInfo.baseUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await mp.locator('#carPreview').evaluate(img => img.decode());
  assert.equal(await mp.evaluate(() => window.__yu7.state.modelState), 'idle');
  await sleep(500);
  assert.equal(await mp.locator('#welcomeBack').isVisible(), true);
  await mp.locator('#resumeBtn').tap();
  await skipRite(mp);
  await waitFor(mp, () => window.__yu7.getStage()?.allGrown === true, 35000);
  await sleep(600);
  const mobileResult = await mp.evaluate(() => {
    const stage = window.__yu7.getStage();
    const debug = stage.getDebugState();
    return {
      tris: debug.tris,
      postprocessing: debug.postprocessing,
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      canvasWidth: document.querySelector('#stageCanvas').getBoundingClientRect().width,
      name: document.querySelector('#greetName').textContent,
      count: document.querySelector('#visitNumber').textContent,
      morphVisible: Boolean(document.querySelector('#morphToggle')?.offsetWidth),
    };
  });
  assert.equal(mobileResult.overflow, false);
  assert.equal(mobileResult.canvasWidth, 390);
  assert.equal(mobileResult.postprocessing, false);
  assert.ok(mobileResult.tris > 350000 && mobileResult.tris <= 405000);
  assert.equal(mobileResult.name, '主人');
  assert.equal(mobileResult.count, '2');
  assert.equal(mobileResult.morphVisible, true);
  assert.equal(mobile.state.pageErrors.length, 0, 'no mobile page error');
  assert.equal(mobile.state.consoleErrors.length, 0, 'no mobile console error');
  assert.equal(mobile.state.requestFailures.length, 0, 'no failed mobile request');
  assert.equal(serverInfo.failures.length, 0, 'static server served every mobile file');
  assert.ok(serverInfo.requests.every((url) => url.startsWith(PREFIX)), 'every mobile request stays under the deploy prefix');
  await mobileContext.close();
  mobileContext = null;

  await testSlowJourney(browser, serverInfo.baseUrl);
  assert.deepEqual(serverInfo.failures, []);
  console.log('✓ ZIP deploy test passed: sub-path URLs, on-demand 3D, slow network, skip, retry, desktop + mobile + morph');
} finally {
  if (robustClose) await robustClose();
}

async function robustClose() {
  if (desktopContext) await desktopContext.close().catch(() => {});
  if (mobileContext) await mobileContext.close().catch(() => {});
  if (browser) await browser.close().catch(() => {});
  if (serverInfo) await new Promise((resolve) => serverInfo.server.close(resolve));
  await rm(extractDir, { recursive: true, force: true });
}
