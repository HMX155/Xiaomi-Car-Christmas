/** Actual one-tap, gift, image export and return visit on the built offline site. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
const url = pathToFileURL('yu7-christmas.html').href;
const browser = await chromium.launch({ headless:true,
  executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist'] });
const errors = [];
try {
  for (const id of ['yu7','su7']) {
    const p = await browser.newPage({ offline:true, hasTouch:true, isMobile:true, viewport:{width:390,height:844} });
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{ if(/^https?:/.test(r.url())) errors.push(r.url()); });
    await p.goto(url);
    await p.waitForFunction(() => document.querySelector('#carPreview').naturalWidth > 0);
    assert.ok(await p.isVisible('#launchBtn'));
    assert.match(await p.innerText('.scene-caption h2'), /圣诞/);
    assert.ok(await p.isHidden('#nickname') && await p.isHidden('#dateTrigger'));
    if (id === 'su7') await p.check('input[value="su7"]');
    await p.tap('#launchBtn');
    await p.waitForFunction(() => window.__yu7.state.riteActive);
    const got = await p.evaluate(() => {
      const { profile, wish } = window.__yu7.state;
      return { profile, wish, ink: document.querySelectorAll('#journeyTitle .ink-char').length };
    });
    assert.equal(got.profile.modelId, id);
    assert.equal(got.profile.year, null);
    assert.ok(got.ink > 9);
    assert.ok(await p.isHidden('#anniversary'));
    assert.equal(await p.textContent('#wishOpening'), got.wish.opening);
    assert.match(await p.getAttribute('#journeyTitle', 'aria-label'), /圣诞/);
    await p.evaluate(() => window.__yu7.skipRite());
    await p.waitForFunction(() => window.__yu7.getStage()?.welcome?.level.value > .5);
    await p.waitForFunction(() => window.__yu7.getStage().welcome.level.value < .1);
    await p.waitForFunction(() => window.__yu7.getStage().welcome.level.value > .5);
    assert.ok(await p.evaluate(() => window.__yu7.getStage()._arrivalOrbit));
    if (id === 'yu7') {
      await p.mouse.move(180,520); await p.mouse.down(); await p.mouse.move(210,510,{steps:6}); await p.mouse.up();
    } else {
      await p.tap('#paintBtn'); await p.tap('#paletteGrid [data-paint="lava"]'); await p.tap('#paletteClose');
    }
    assert.equal(await p.evaluate(() => window.__yu7.getStage()._arrivalOrbit), null);
    await p.waitForFunction(() => { const s = window.__yu7.getStage(); return s.time - s.welcome.start > 1.7; });
    const [x, y] = await p.evaluate(() => {
      const s = window.__yu7.getStage();
      const pos = s.headSprites[1].getWorldPosition(s.camera.position.clone()).project(s.camera);
      return [(pos.x + 1) * s.cssW / 2, (1 - pos.y) * s.cssH / 2];
    });
    await p.touchscreen.tap(x, y);
    await p.waitForFunction(() => window.__yu7.getStage().welcome.level.value > .5, null, {timeout:2500});
    assert.equal(await p.evaluate(() => window.__yu7.getStage().morphState), 'car');
    await p.tap('#letterBtn');
    await p.waitForSelector('#saveLetter[href]');
    const text = await p.textContent('#letterText');
    assert.ok(text.includes(got.wish.message));
    assert.ok(text.includes(id === 'yu7' ? '钛金属色 YU7' : '熔岩橙 SU7'));
    assert.doesNotMatch(text, /第 \d|NaN|undefined|null/);
    const file = p.waitForEvent('download');
    await p.click('#saveLetter');
    const bytes = await readFile(await (await file).path());
    assert.equal(bytes.toString('ascii',1,4),'PNG');
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[1200,1600]);
    await p.click('#anotherLetter');
    await p.waitForSelector('#saveLetter[href]');
    const second = await p.evaluate(() => window.__yu7.state.wish);
    assert.notEqual(second.index, got.wish.index);
    assert.ok((await p.textContent('#letterText')).includes(second.message));
    assert.match(await p.textContent('#wishOpening'), /圣诞/);
    assert.match(await p.textContent('#letterText'), /圣诞/);
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.querySelector('#letterDialog').open);
    await p.waitForFunction(() => window.__yu7.getStage().time > 10.6);
    assert.equal(await p.evaluate(() => window.__yu7.getStage().morphState),'car');
    for(let i = 0; i < 3; i++) await p.touchscreen.tap(50, 280);
    assert.equal(await p.evaluate(() => window.__yu7.getStage().firework.stats.lastUserPattern), 'heart');
    await p.click('#morphToggle');
    await p.waitForFunction(() => window.__yu7.getStage().morphState === 'text');
    assert.equal(await p.evaluate(() => window.__yu7.getStage().textMorph.wish), '圣诞快乐');
    await p.tap('#letterBtn');
    await p.tap('#anotherLetter');
    await p.waitForSelector('#saveLetter[href]');
    const third = await p.evaluate(() => window.__yu7.state.wish);
    assert.notEqual(third.stars, second.stars);
    assert.ok((await p.textContent('#letterText')).includes(third.stars));
    await p.tap('#letterClose');
    assert.equal(await p.evaluate(() => window.__yu7.getStage().textMorph.wish), '圣诞快乐');
    await p.reload();
    await p.waitForSelector('#welcomeBack');
    assert.match(await p.innerText('#welcomeBack .pass-title'), /圣诞快乐/);
    assert.ok(await p.isHidden('#wbMemory'));
    await p.click('#resumeBtn');
    await p.waitForFunction(() => window.__yu7.state.wish);
    assert.ok(![got.wish.index,second.index,third.index].includes(await p.evaluate(() => window.__yu7.state.wish.index)));
    await p.close();
    console.log('✓', id, 'one tap, lamp greeting, manual control, letter, PNG, heart, wish & return visit');
  }
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
