import { chromium } from 'playwright-core';
const browser = await chromium.launch({headless:true, executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args:['--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist']});
for (const [w,h] of [[1440,1000],[1440,900],[1366,768],[1280,720],[1024,768],[768,1024],[390,844]]) {
 const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});
 const page=await ctx.newPage();
 await page.goto('http://127.0.0.1:5180/?reset=1',{waitUntil:'domcontentloaded'});
 await page.waitForTimeout(900);
 await page.locator('#personalize summary').click();
 await page.locator('#yearSelect').selectOption('2025');
 await page.locator('#monthSelect').selectOption('8');
 await page.waitForTimeout(700);
 const info=await page.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(); const pass=q('#passCard'), foot=q('.lobby-footer'), cta=q('#ctaSlot'); return {sw:document.documentElement.scrollWidth,cw:innerWidth,sh:document.documentElement.scrollHeight,ch:innerHeight,pass:{top:Math.round(pass.top),bottom:Math.round(pass.bottom),h:Math.round(pass.height)},cta:{top:Math.round(cta.top),bottom:Math.round(cta.bottom),visible:!document.querySelector('#ctaSlot').hidden},foot:{top:Math.round(foot.top),bottom:Math.round(foot.bottom)},lobbyH:Math.round(q('.lobby').height),overlap: cta.bottom>foot.top};});
 console.log(w+'x'+h, JSON.stringify(info));
 await page.screenshot({path:`/tmp/yu7-fit-${w}x${h}.png`, fullPage:w<981});
 await ctx.close();
}
await browser.close();
