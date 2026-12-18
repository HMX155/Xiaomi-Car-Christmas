import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { pathToFileURL } from 'node:url';
import { validateProfile } from '../src/logic.js';
import { getPaint, SU7_PAINTS } from '../src/palette.js';

const now = new Date(2026, 11, 18);
const first = { modelId: 'su7', year: 2024, month: 3, paintId: 'gulf', nickname: '' };
assert.deepEqual(validateProfile(first, now), first);
assert.equal(validateProfile({ ...first, month: 2 }, now), null);
assert.equal(validateProfile({ ...first, modelId: 'yu7' }, now), null);
assert.equal(validateProfile({ ...first, paintId: 'emerald' }, now).paintId, 'gulf');
assert.equal(validateProfile({ year: 2025, month: 6, paintId: 'pearl' }, now).modelId, 'yu7');
assert.equal(getPaint('lava', 'yu7').id, 'titanium');
const offline = process.argv.includes('--single');
let server, browser;
try {
  let url = pathToFileURL('yu7-christmas.html').href;
  if (!offline) {
    server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 5193, strictPort: false } });
    await server.listen();
    url = server.resolvedUrls.local[0];
  }
  browser = await chromium.launch({ headless: true,
    executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ offline, viewport: { width: 390, height: 844 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  if (offline) page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
  await page.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
  await page.goto(url);
  const choose = id => page.locator(`input[name="modelId"][value="${id}"]`).check();
  async function expectPreview(modelId) {
    await page.locator('#carPreview').evaluate(img => img.decode());
    assert.deepEqual(await page.evaluate(() => {
      const { modelId, modelState, model } = window.__yu7.state;
      return [modelId, modelState, model];
    }), [modelId, 'idle', null]);
  }
  await expectPreview('yu7');
  await choose('su7');
  assert.equal(await page.innerText('#paintCaptionName'), '海湾蓝');
  assert.deepEqual(await page.locator('#paintGrid .paint-option-name').allInnerTexts(), SU7_PAINTS.map(p => p.name));
  await page.click('#paintGrid [data-paint="lava"]');
  await page.locator('#personalize summary').click();
  await page.selectOption('#yearSelect', '2024');
  await page.selectOption('#monthSelect', '3');
  await choose('yu7');
  assert.equal(await page.inputValue('#yearSelect'), '');
  assert.equal(await page.isVisible('#ctaSlot'), true);
  assert.equal(await page.innerText('#paintCaptionName'), '钛金属色');
  await choose('su7');
  assert.equal(await page.innerText('#paintCaptionName'), '熔岩橙');
  await page.click('#dateTrigger');
  await page.waitForFunction(() => document.activeElement?.id === 'yearWheel');
  await page.locator('#yearWheel').press('End');
  await page.waitForFunction(() => document.querySelector('#monthWheel [data-value]')?.dataset.value === '3');
  await page.locator('#monthWheel').press('Home');
  await page.waitForFunction(() => document.querySelector('#monthWheel').scrollTop <= 2);
  await page.waitForTimeout(120);
  await page.click('#datePickerConfirm');
  assert.equal(await page.inputValue('#yearSelect'), '2024');
  assert.equal(await page.inputValue('#monthSelect'), '3');
  await expectPreview('su7');
  for (const [width, height] of [[320, 640], [390, 844], [1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    const metrics = await page.evaluate(() => {
      const box = s => document.querySelector(s).getBoundingClientRect();
      return { overflow: document.documentElement.scrollWidth - innerWidth, top: box('#passCard').top,
        bottom: box('#launchBtn').bottom, footer: box('.lobby-footer').top };
    });
    console.log(width, metrics);
    assert.ok(metrics.overflow <= 0 && metrics.top >= 0 && metrics.bottom <= metrics.footer);
  }
  await page.click('#launchBtn');
  await page.waitForFunction(() => window.__yu7.state.riteActive, null, { timeout: 40000 });
  await page.evaluate(() => window.__yu7.skipRite());
  await page.waitForFunction(() => window.__yu7.getStage()?.inputReady && window.__yu7.getStage().arrived);
  const stats = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { model: st.model.root.name, size: st.model.bounds.size, tris: st.visibleTris,
      wheels: st.wheelPivots.length, roll: st.wheelAngle, paint: st.paintMaterials[0].color.getHexString(),
      sampled: st._morphReady, gl: st.renderer.getContext().getError() };
  });
  console.log(stats);
  assert.equal(stats.model, 'su7-root');
  assert.ok(Math.abs(stats.size[0] - 4.997) < 0.001 && stats.size[1] < 1.5);
  assert.ok(stats.tris > 100000 && stats.sampled && stats.wheels === 4 && Math.abs(stats.roll) > 10);
  assert.equal(stats.gl, 0);
  assert.equal(stats.paint, getPaint('lava', 'su7').body.slice(1));
  await page.click('#paintBtn');
  await page.click('#paletteGrid [data-paint="gulf"]');
  await page.waitForFunction(() => window.__yu7.getStage().paintMix === 1);
  assert.equal(await page.evaluate(() => window.__yu7.getStage().paintMaterials[0].color.getHexString()), getPaint('gulf', 'su7').body.slice(1));
  // A correct material hex can still render as two different paints when the
  // UV atlas is misaligned. Sample three midtones in a fixed three-quarter view.
  const patches = await page.evaluate(() => {
    const { scene, camera, renderer, model } = window.__yu7.getStage();
    const view = camera.clone();
    const gl = renderer.getContext();
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    view.aspect = 2;
    view.fov = 22;
    view.position.setFromSphericalCoords(7.23, Math.PI / 2 - 0.20, 0.53);
    view.position.y += 0.77;
    view.lookAt(0, 0.77, 0);
    view.updateProjectionMatrix();
    renderer.render(scene, view);
    const patch = (x, y) => {
      const bytes = new Uint8Array(12 * 12 * 4);
      gl.readPixels(Math.round(x * w) - 6, Math.round((1 - y) * h) - 6, 12, 12, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      return [0, 1, 2].map(channel => {
        const values = bytes.filter((_, i) => i % 4 === channel).sort();
        return values[values.length / 2];
      });
    };
    const samples = [patch(.33, .59), patch(.47, .63), patch(.79, .535)];
    renderer.render(scene, camera);
    return { samples, hasAtlas: Boolean(model.paintMaterials[0].aoMap) };
  });
  console.log('Aqua Blue RGB (rear door, front door, hood)', patches.samples);
  assert.equal(patches.hasAtlas, false);
  for (const [r, g, b] of patches.samples) {
    assert.ok(g > 95 && g > r + 45 && b > g, 'paint should read blue-cyan on each panel');
  }
  assert.ok(Math.abs(patches.samples[0][2] - patches.samples[1][2]) < 35, 'door midtones agree');
  await page.keyboard.press('Escape');
  await page.click('#morphToggle');
  await page.waitForFunction(() => window.__yu7.getStage().morphState === 'text');
  assert.match(await page.getAttribute('#morphToggle', 'aria-label'), /变回 SU7/);
  await page.click('#morphToggle');
  await page.waitForFunction(() => window.__yu7.getStage().morphState === 'car');
  await page.click('#editBtn');
  await page.waitForSelector('#onboardingPanel');
  assert.equal(await page.isChecked('input[value="su7"]'), true);
  assert.equal(await page.innerText('#paintCaptionName'), '海湾蓝');
  assert.equal(await page.inputValue('#monthSelect'), '3');
  await choose('yu7');
  await page.goto(url);
  await page.waitForSelector('#welcomeBack');
  assert.equal(await page.innerText('#wbPaint'), '海湾蓝');
  assert.equal(await page.innerText('#welcomeBack [data-model-name]'), 'SU7');
  await expectPreview('su7');
  await page.click('#editVehicleBtn');
  assert.equal(await page.inputValue('#yearSelect'), '2024');
  assert.equal(await page.isChecked('input[value="su7"]'), true);
  await choose('yu7');
  await page.reload();
  await page.waitForSelector('#welcomeBack');
  await page.click('#clearProfileBtn');
  await expectPreview('yu7');
  assert.equal(await page.isChecked('input[value="yu7"]'), true);
  assert.deepEqual(errors, []);
  console.log('✓ SU7 and YU7 switching, date wheel, render, wheels, paint, morph and saved passes', offline ? 'offline' : 'HTTP');
} finally {
  await browser?.close();
  await server?.close();
}
