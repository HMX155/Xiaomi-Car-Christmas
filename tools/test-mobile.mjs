import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({headless:true, executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args:['--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const context = await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
await context.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
const page = await context.newPage();
const errors=[]; page.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERR',e.message);}); page.on('console',m=>{if(m.type()==='error'&&!/favicon/.test(m.text()))console.log('CONSOLE',m.text().slice(0,200));});
const sleep=(ms)=>page.waitForTimeout(ms);
async function waitFor(fn,timeout=20000,step=300){const end=Date.now()+timeout;let last;while(Date.now()<end){last=await page.evaluate(fn);if(last)return last;await sleep(step);}throw new Error('timeout '+JSON.stringify(last));}
await page.goto('http://127.0.0.1:5180/?reset=1',{waitUntil:'domcontentloaded',timeout:60000});
await sleep(1200);
console.log('LOBBY',await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:innerWidth,sh:document.documentElement.scrollHeight,ch:innerHeight,model:window.__yu7.getDebug().modelState})));
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
await page.screenshot({path:'/tmp/ym-lobby.png'});
// Include a date; nickname empty -> 主人, paint defaults to titanium
await page.locator('#personalize summary').click();
await page.locator('#yearSelect').selectOption('2025');
await page.locator('#monthSelect').selectOption('12');
assert.equal(await page.locator('#ctaSlot').isVisible(),true);
await page.locator('#launchBtn').tap();
await waitFor(()=>window.__yu7.getStage()?.inputReady===true,20000,300);
await waitFor(()=>window.__yu7.getStage()?.arrived===true,8000,200);
await sleep(900);
const greet=await page.evaluate(()=>({name:document.querySelector('#greetName').textContent,num:document.querySelector('#visitNumber').textContent,cls:document.querySelector('#greeting').className,text:document.querySelector('#journeyTitle').textContent.replace(/\s+/g,''),paint:document.querySelector('#paintBtnName').textContent}));
console.log('GREET',greet); assert.equal(greet.name,'主人'); assert.equal(greet.num,'2'); assert.equal(greet.paint,'钛金属色'); assert.ok(greet.cls.includes('is-revealed'));
await page.screenshot({path:'/tmp/ym-journey-arrived.png'});
await waitFor(()=>window.__yu7.getStage()?.allGrown===true,18000,300);
await waitFor(()=>window.__yu7.getStage()?.firework.stats.bursts>=1,12000,200);
await sleep(640);
await page.screenshot({path:'/tmp/ym-journey-fireworks.png'});
const dbg=await page.evaluate(()=>window.__yu7.getDebug().stage); console.log('STAGE',{fps:dbg.fps,dpr:dbg.dpr,t:dbg.time.toFixed(2),auto:dbg.autoFireworks,sparks:dbg.sparks,canvas:dbg.canvas,camera:dbg.camera});
// Tap on canvas -> firework from that bottom x
const before=dbg.userFireworks;
await page.touchscreen.tap(30,300);
await sleep(250);
assert.ok((await page.evaluate(()=>window.__yu7.getStage().userFireworks))>before);
// drag via mouse pointer (pointer events are unified)
const rig0=(await page.evaluate(()=>window.__yu7.getDebug().stage.rig));
await page.mouse.move(170,600); await page.mouse.down(); await page.mouse.move(280,570,{steps:10}); await page.mouse.up(); await sleep(600);
const rig1=(await page.evaluate(()=>window.__yu7.getDebug().stage.rig));
console.log('DRAG',rig0.azTarget,rig1.azTarget); assert.ok(Math.abs(rig1.azTarget-rig0.azTarget)>0.1);
// palette on mobile
await page.locator('#paintBtn').tap(); await sleep(250);
const pop=await page.evaluate(()=>{const r=document.querySelector('#paintPopover').getBoundingClientRect();return {top:r.top,left:r.left,right:r.right,bottom:r.bottom,vw:innerWidth,vh:innerHeight,vis:!document.querySelector('#paintPopover').hidden};});
console.log('POPOVER',pop); assert.equal(pop.vis,true); assert.ok(pop.left>=0&&pop.right<=pop.vw&&pop.top>=0&&pop.bottom<=pop.vh);
await page.screenshot({path:'/tmp/ym-journey-palette.png'});
await page.locator('#paletteGrid .paint-option[data-paint="champagne"]').tap(); await sleep(600);
assert.equal(await page.locator('#bottomPaint').innerText(),'流金粉');
await page.screenshot({path:'/tmp/ym-journey-champagne.png'});
await page.locator('#paletteClose').tap(); await sleep(150);
// no h overflow, greeting box fits
console.log('FINAL',await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:innerWidth,canvas:document.querySelector('#stageCanvas').getBoundingClientRect().toJSON(),greet:document.querySelector('#greeting').getBoundingClientRect().toJSON(),top:document.querySelector('.journey-topbar').getBoundingClientRect().toJSON(),hint:document.querySelector('#hintPill').getBoundingClientRect().toJSON()})));
console.log('ERRORS',errors.length,errors);
assert.equal(errors.length,0);
await browser.close();
console.log('MOBILE PASS');
