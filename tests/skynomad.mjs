import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { VEHICLES } from '../src/palette.js';
import { PROFILE_KEY, validateProfile } from '../src/logic.js';

const common = ['蝴蝶谷蓝', '远山青', '火山灰', '冷卡其', '珍珠白', '曜石黑'];
const models = [
  { id: 'n70', seats: 5, trim: '600147044', length: 4.96, axle: 2.95, paints: common, selected: 'khaki' },
  { id: 'n90', seats: 7, trim: '600147081', length: 5.285, axle: 3.08, paints: [...common, '酒红'], selected: 'wine' },
];
const offline = process.argv.includes('--single');
const server = !offline && await createServer({ logLevel: 'error', server: { port: 5194, strictPort: false } });
let browser;
try {
  if (server) await server.listen();
  const url = offline ? pathToFileURL('yu7-christmas.html').href : server.resolvedUrls.local[0];
  browser = await chromium.launch({
    headless: true, executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist'],
  });
  for (const { id, seats, trim, length, axle, paints, selected } of models) {
    const car = VEHICLES[id];
    const now = new Date(2026, 11, 18);
    assert.deepEqual(car.paints.map(p => p.name).sort(), [...paints].sort());
    assert.equal(car.name, `${id.toUpperCase()} Max`);
    assert.equal(validateProfile({ modelId: id, year: 2026, month: 8 }, now), null);
    assert.equal(validateProfile({ modelId: id, year: 2026, month: 9 }, now).month, 9);
    const mobile = id === 'n90';
    const p = await browser.newPage({ offline, hasTouch: true, isMobile: mobile,
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 } });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    if (offline) p.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
    await p.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
    await p.goto(url);
    const choose = model => p.check(`input[value="${model}"]`);
    await choose(id);
    assert.equal(await p.innerText('#paintCaptionName'), car.paints[0].name);
    const previews = new Set();
    for (const paint of car.paints) {
      await p.click(`#paintGrid [data-paint="${paint.id}"]`);
      const src = await p.locator('#carPreview').evaluate(async img => {
        await img.decode();
        if (img.naturalWidth !== 1200 || img.naturalHeight !== 780) throw Error('incomplete preview');
        return img.src;
      });
      previews.add(src);
      assert.equal(await p.innerText('#paintNote'), paint.launchOnly ? '发布配色' : '');
    }
    assert.equal(previews.size, paints.length);
    await p.click(`#paintGrid [data-paint="${selected}"]`);
    await choose(mobile ? 'n70' : 'n90');
    await choose(id);
    assert.equal(await p.getAttribute('#paintGrid [aria-pressed="true"]', 'data-paint'), selected);
    await p.click('#personalize summary');
    await p.selectOption('#yearSelect', '2026');
    assert.equal(await p.locator('#monthSelect option').nth(1).getAttribute('value'), '9');
    await p.selectOption('#monthSelect', '9');
    await p.click('#personalize summary');
    await p.locator('#carPreview').evaluate(img => img.decode());
    assert.equal(await p.evaluate(() => window.__yu7.state.modelState), 'idle');
    if (process.env.SKY_SHOTS) await p.screenshot({ path: `${process.env.SKY_SHOTS}/${id}-lobby.jpg` });
    await p.click('#launchBtn');
    await p.waitForFunction(() => window.__yu7.state.riteActive);
    await p.evaluate(() => window.__yu7.skipRite());
    await p.waitForFunction(() => window.__yu7.getStage()?.arrived && window.__yu7.getStage().inputReady);
    const info = await p.evaluate(() => {
      const s = window.__yu7.getStage();
      const wheels = s.wheelPivots.map(wheel => wheel.position.x);
      return { ...s.model.meta.meta, size: s.model.bounds.size, tris: s.visibleTris, wheels,
        axis: Math.max(...wheels) - Math.min(...wheels), roll: s.wheelAngle,
        plate: !!s.model.materials.find(m => m.name === '车牌')?.map,
        head: s.headSprites[0].position.toArray(), front: s.model.meta.lights.front,
        strips: s.welcome.strips.length, ready: s._morphReady, gl: s.renderer.getContext().getError() };
    });
    assert.equal(info.group, `kunlun_${id}`);
    assert.equal(info.seats, seats);
    assert.equal(new URL(info.source).searchParams.get('ssuId'), trim);
    assert.ok(Math.abs(info.size[0] - length) < .04 && info.size[1] > 1.74 && info.size[1] < 1.85);
    assert.ok(Math.abs(info.axis - axle) < .006 && info.wheels.length === 4 && info.roll > 10);
    assert.ok(info.plate && info.strips && info.ready && info.tris > 300000);
    assert.equal(info.gl, 0);
    assert.deepEqual(info.head, info.front);
    await p.waitForFunction(() => {
      const s = window.__yu7.getStage();
      return s.allGrown && s.time - s.welcome.start > 1.6;
    });
    if (process.env.SKY_SHOTS) await p.screenshot({ path: `${process.env.SKY_SHOTS}/${id}-arrived.jpg` });
    const [x, y] = await p.evaluate(() => {
      const s = window.__yu7.getStage();
      const pos = s.headSprites[1].getWorldPosition(s.camera.position.clone()).project(s.camera);
      return [(pos.x + 1) * s.cssW / 2, (1 - pos.y) * s.cssH / 2];
    });
    await p.touchscreen.tap(x, y);
    await p.waitForFunction(() => window.__yu7.getStage().welcome.level.value > .4, null, { timeout: 4000 });
    await p.click('#paintBtn');
    assert.deepEqual(await p.locator('#paletteGrid .paint-option-name').allInnerTexts(), car.paints.map(v => v.name));
    for (const paint of car.paints) {
      await p.click(`#paletteGrid [data-paint="${paint.id}"]`);
      await p.waitForFunction(() => window.__yu7.getStage().paintMix === 1);
      const colors = await p.evaluate(() => window.__yu7.getStage().paintMaterials.map(m => '#' + m.color.getHexString()));
      assert.deepEqual(colors, [paint.body, paint.body]);
      assert.equal(await p.evaluate(key => JSON.parse(localStorage.getItem(key)).paintId, PROFILE_KEY), paint.id);
    }
    await p.click('#paletteClose');
    const last = car.paints.at(-1);
    await p.click('#letterBtn');
    await p.waitForSelector('#saveLetter[href]');
    assert.ok((await p.textContent('#letterText')).includes(`${last.name} ${car.name}`));
    assert.deepEqual(await p.locator('#letterImage').evaluate(async img => {
      await img.decode(); return [img.naturalWidth, img.naturalHeight];
    }), [1200, 1600]);
    if (process.env.SKY_SHOTS) await p.screenshot({ path: `${process.env.SKY_SHOTS}/${id}-card.jpg` });
    await p.click('#letterClose');
    await p.click('#morphToggle');
    await p.waitForFunction(() => window.__yu7.getStage().morphState === 'text');
    await p.click('#morphToggle');
    await p.waitForFunction(() => window.__yu7.getStage().morphState === 'car');
    await p.reload();
    await p.waitForSelector('#welcomeBack');
    assert.equal(await p.innerText('#welcomeBack [data-model-name]'), car.name);
    assert.equal(await p.innerText('#wbPaint'), last.name);
    assert.deepEqual(errors, []);
    await p.close();
    console.log('✓', car.name, paints.length, 'paints, lights, wheels, letter, morph and saved profile', offline ? 'offline' : 'HTTP');
  }
} finally {
  await browser?.close();
  if (server) await server.close();
}
