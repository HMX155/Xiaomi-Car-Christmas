import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({headless:true, executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args:['--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const context = await browser.newContext({viewport:{width:1440,height:1000}, deviceScaleFactor:1});
await context.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
const page = await context.newPage();
const errors=[]; page.on('pageerror',e=>{errors.push(e.message); console.log('PAGEERR',e.message);}); page.on('console',m=>{ if(m.type()==='error' && !/favicon/.test(m.text())) console.log('CONSOLE_ERR',m.text().slice(0,240)); });
await page.goto('http://127.0.0.1:5180/?reset=1',{waitUntil:'domcontentloaded',timeout:60000});
await page.waitForTimeout(1200);
const evalD = () => page.evaluate(()=>window.__yu7.getDebug());
const sleep = (ms) => page.waitForTimeout(ms);
async function waitFor(fn, timeout=20000, step=250) {
  const end=Date.now()+timeout; let last;
  while(Date.now()<end){ last=await page.evaluate(fn); if(last) return last; await sleep(step); }
  throw new Error('waitFor timeout; last='+JSON.stringify(last));
}
// 1. Onboarding gates
assert.equal(await page.locator('#ctaSlot').isHidden(), true, 'CTA should start hidden');
assert.equal(await page.locator('#monthSelect').isDisabled(), true, 'month disabled until year chosen');
assert.equal(await page.locator('.paint-option[aria-pressed="true"]').first().getAttribute('data-paint'), 'titanium');
// Enter in nickname before date -> validation error, stay in lobby
await page.locator('#nickname').fill('小满');
await page.locator('#nickname').press('Enter');
await sleep(150);
assert.equal(await page.locator('#formError').isVisible(), true);
assert.match(await page.locator('#formError').innerText(), /购车年份/);
assert.equal(await page.locator('#lobby').isVisible(), true);
// 2. Pick date -> CTA appears
await page.locator('#yearSelect').selectOption('2025');
assert.equal(await page.locator('#monthSelect').isDisabled(), false);
assert.equal(await page.locator('#monthSelect option').count(), 8);
await page.locator('#monthSelect').selectOption('8');
assert.equal(await page.locator('#ctaSlot').isVisible(), true, 'CTA should appear after full date');
assert.match(await page.locator('#dateHint').innerText(), /第 2 个圣诞节/);
assert.equal((await page.locator('#launchBtn').innerText()).replace(/\s+/g,' ').trim(), '开启圣诞之旅');
// 3. Pick paint, check selection + caption
await page.locator('#paintGrid .paint-option[data-paint="emerald"]').click();
assert.equal(await page.locator('#paintGrid .paint-option[aria-pressed="true"]').getAttribute('data-paint'), 'emerald');
assert.match(await page.locator('#paintCaptionName').innerText(), /宝石绿/);
// 4. Launch
await page.locator('#launchBtn').click();
await sleep(700);
assert.equal(await page.locator('#journey').isVisible(), true, 'journey should be shown');
const d0 = await evalD(); console.log('AFTER LAUNCH', {inJourney:d0.inJourney, stage:d0.stage?.started, loader: await page.locator('#journeyLoader').getAttribute('class')});
await waitFor(()=>window.__yu7.getStage()?.inputReady === true, 20000, 300);
await waitFor(()=>window.__yu7.getStage()?.arrived === true, 8000, 200);
await sleep(900);
const greet = await page.evaluate(()=>({name:document.querySelector('#greetName').textContent, num:document.querySelector('#visitNumber').textContent, text:document.querySelector('#journeyTitle').textContent.replace(/\s+/g,''), aria:document.querySelector('#journeyTitle').getAttribute('aria-label'), cls:document.querySelector('#greeting').className, paint:document.querySelector('#paintBtnName').textContent, hint:document.querySelector('#hintPill').className}));
console.log('GREETING',greet);
assert.equal(greet.name,'小满'); assert.equal(greet.num,'2'); assert.ok(greet.text.includes('这是你陪伴小爱度过的第2个圣诞节')); assert.ok(greet.aria.includes('第 2 个圣诞节')); assert.ok(greet.cls.includes('is-revealed')); assert.equal(greet.paint,'宝石绿');
await page.screenshot({path:'/tmp/yt-journey-arrived.png'});
// 5. wait for trees/first auto fireworks
await waitFor(()=>window.__yu7.getStage()?.allGrown === true, 18000, 350);
console.log('ALLGROWN');
await waitFor(()=>window.__yu7.getStage()?.firework.stats.bursts >= 1, 12000, 200);
await sleep(650);
await page.screenshot({path:'/tmp/yt-journey-firework.png'});
let dbg = (await evalD()).stage; console.log('AFTER ALLGROWN', {fps:dbg.fps,auto:dbg.autoFireworks,rockets:dbg.rockets,sparks:dbg.sparks,allGrown:dbg.allGrown});
// 6. user click firework
const beforeClick = dbg.userFireworks;
await page.mouse.click(100, 200);
await sleep(300);
let after = (await evalD()).stage; console.log('USER CLICK', {before:beforeClick, after:after.userFireworks, rockets:after.rockets, sparks:after.sparks});
assert.ok(after.userFireworks > beforeClick, 'click should launch a firework');
assert.equal(await page.locator('#hintPill span').first().innerText(), '再放一朵烟花');
await sleep(800); await page.screenshot({path:'/tmp/yt-journey-userfire.png'});
// 7. drag rotates camera
const rigBefore = (await evalD()).stage.rig;
await page.mouse.move(820, 590); await page.mouse.down(); await page.mouse.move(960, 560, {steps:14}); await page.mouse.up();
await sleep(600);
const rigAfter = (await evalD()).stage.rig;
console.log('DRAG', {beforeAz:rigBefore.azTarget, afterAz:rigAfter.azTarget, beforeEl:rigBefore.elTarget, afterEl:rigAfter.elTarget});
assert.ok(Math.abs(rigAfter.azTarget-rigBefore.azTarget) > 0.15, 'drag should rotate');
// 8. reset view
await page.locator('#resetViewBtn').click(); await sleep(900);
const rigReset = (await evalD()).stage.rig; const hero = await page.evaluate(()=>window.__yu7.getStage().hero);
assert.ok(Math.abs(rigReset.azTarget-hero.az) < 0.01, 'reset should target hero azimuth');
assert.match(await page.locator('#toast').innerText(), /视角已复位|视角已回到/);
// 9. palette popover + paint change
await page.locator('#paintBtn').click(); await sleep(100);
assert.equal(await page.locator('#paintPopover').isVisible(), true);
assert.equal(await page.locator('#paintBtn').getAttribute('aria-expanded'), 'true');
await page.locator('#paletteGrid .paint-option[data-paint="cherry"]').click(); await sleep(500);
assert.equal(await page.locator('#bottomPaint').innerText(), '车厘子红');
assert.equal((await evalD()).profile.paintId, 'cherry');
assert.match(await page.locator('#toast').innerText(), /车厘子红/);
await page.screenshot({path:'/tmp/yt-journey-palette.png'});
await page.keyboard.press('Escape'); await sleep(100);
assert.equal(await page.locator('#paintPopover').isHidden(), true);
assert.equal(await page.locator('#paintBtn').getAttribute('aria-expanded'), 'false');
// 10. sound toggle state
const s0 = await page.locator('#soundToggle').getAttribute('aria-pressed');
await page.locator('#soundToggle').click(); await sleep(100);
const s1 = await page.locator('#soundToggle').getAttribute('aria-pressed');
assert.notEqual(s0,s1,'sound toggle should flip');
await page.locator('#soundToggle').click(); await sleep(100);
// 11. keyboard
await page.locator('#stageCanvas').focus();
const kbAz = (await evalD()).stage.rig.azTarget;
await page.keyboard.press('ArrowRight'); await sleep(100);
assert.ok((await evalD()).stage.rig.azTarget > kbAz, 'right arrow should rotate');
const fireBefore = (await evalD()).stage.userFireworks;
await page.keyboard.press('Space'); await sleep(200);
assert.ok((await evalD()).stage.userFireworks > fireBefore, 'space should launch firework');
// 12. persistence / returning
const stored = await page.evaluate(()=>JSON.parse(localStorage.getItem('yu7-xmas-profile-v2')));
console.log('STORED', stored);
assert.deepEqual({nick:stored.nickname,paint:stored.paintId,year:stored.year,month:stored.month}, {nick:'小满',paint:'cherry',year:2025,month:8});
await page.reload({waitUntil:'domcontentloaded'}); await sleep(1200);
assert.equal(await page.locator('#welcomeBack').isVisible(), true, 'returning panel should show');
assert.equal(await page.locator('#onboardingPanel').isHidden(), true);
assert.equal(await page.locator('#wbName').innerText(), '小满');
assert.equal(await page.locator('#wbPaint').innerText(), '车厘子红');
assert.match(await page.locator('#wbCount').innerText(), /2/);
await page.screenshot({path:'/tmp/yt-returning.png'});
// resume directly
await page.locator('#resumeBtn').click();
await waitFor(()=>window.__yu7.getStage()?.inputReady === true, 20000, 300);
await sleep(700);
assert.equal(await page.locator('#journey').isVisible(), true);
await page.screenshot({path:'/tmp/yt-returning-resumed.png'});
// 13. edit flow
await page.locator('#editBtn').click(); await sleep(900);
assert.ok(page.url().includes('edit=1'), 'edit mode URL');
assert.equal(await page.locator('#onboardingPanel').isVisible(), true);
assert.equal(await page.locator('#welcomeBack').isHidden(), true);
assert.equal(await page.locator('#nickname').inputValue(), '小满');
assert.equal(await page.locator('#yearSelect').inputValue(), '2025');
assert.equal(await page.locator('#monthSelect').inputValue(), '8');
assert.equal(await page.locator('#paintGrid .paint-option[aria-pressed="true"]').getAttribute('data-paint'), 'cherry');
assert.equal(await page.locator('#ctaSlot').isVisible(), true);
assert.match(await page.locator('.pass-title').first().innerText(), /修改/);
await page.screenshot({path:'/tmp/yt-edit.png'});
// check no horizontal overflow
console.log('EDIT OVERFLOW', await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:innerWidth})));
console.log('PAGE ERRORS', errors.length, errors.slice(0,3));
assert.equal(errors.length, 0, 'no page errors');
await browser.close();
console.log('FLOW TEST PASS');
