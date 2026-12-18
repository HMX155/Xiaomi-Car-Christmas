/**
 * V7 regression: click the parked YU7 → particle cloud → hero Christmas tree →
 * “圣诞快乐” particle text → same button returns to the car. Also verifies the
 * top-right toggle labels and that the car hit test doesn’t eat sky clicks.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({
  headless: true, executablePath: CHROME,
  args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});
const sleep = (page, ms) => page.waitForTimeout(ms);
async function waitFor(page, fn, timeout = 20000, step = 60, arg = undefined) {
  const end = Date.now() + timeout; let last;
  while (Date.now() < end) {
    last = await page.evaluate(fn, arg);
    if (last) return last;
    await sleep(page, step);
  }
  throw new Error(`waitFor timeout: ${JSON.stringify(last)}`);
}

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { window.__YU7_DISABLE_AUTO = true; });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => { errors.push(e.message); console.log('PAGEERR', e.message); });
  await page.addInitScript(() => localStorage.setItem('yu7-xmas-profile-v2',
    JSON.stringify({ nickname: '小满', paintId: 'titanium', year: 2025, month: 11 })));
  await page.goto('http://127.0.0.1:5180/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(page, 1000);
  await page.locator('#resumeBtn').click();
  await waitFor(page, () => window.__yu7.getStage()?.inputReady === true, 30000, 150);
  // Extra belt-and-braces disable of the post-arrival cinematic (normally the
  // init flag handles it; this avoids a slow first load racing the test).
  await page.evaluate(() => { const st = window.__yu7.getStage(); st.autoTourEnabled = false; st._arrivalOrbit = null; });
  await waitFor(page, () => window.__yu7.getStage()?.arrived === true, 12000, 100);
  await waitFor(page, () => window.__yu7.getStage()?.allGrown === true, 20000, 150);
  await sleep(page, 350);

  const toggle = page.locator('#morphToggle');
  assert.equal(await toggle.isVisible(), true, 'morph toggle is in the top-right action group');
  assert.equal(await toggle.isDisabled(), false, 'morph toggle is armed after arrival');
  assert.equal(await page.locator('#morphBtnLabel').innerText(), '变成树');
  assert.match(await toggle.getAttribute('aria-label'), /圣诞树/);
  assert.equal(await page.evaluate(() => window.__yu7.getStage().getDebugState().morph.state), 'car');

  // Screen point at the centre of the car; a click there must morph, not fire.
  const carPoint = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    const v = st.camera.position.clone();
    v.set(0, 0.82, 0); st.carRig.localToWorld(v); v.project(st.camera);
    return { x: (v.x + 1) * 0.5 * innerWidth, y: (1 - v.y) * 0.5 * innerHeight };
  });
  const before = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { az: st.rig.azTarget, el: st.rig.elTarget, targetY: st.viewTargetY, fireworks: st.userFireworks };
  });
  await page.mouse.click(carPoint.x, carPoint.y);
  await waitFor(page, () => window.__yu7.getStage().morphState === 'toTree', 3000, 20);
  const started = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { fireworks: st.userFireworks, carVisible: st.carRig.visible,
      active: st.getDebugState().morph.active, progress: st.getDebugState().morph.progress,
      grow: st.getDebugState().morph.grow, helix: st.getDebugState().morph.helix,
      label: document.querySelector('#morphBtnLabel').textContent,
      disabled: document.querySelector('#morphToggle').disabled };
  });
  assert.equal(started.fireworks, before.fireworks, 'clicking the car does not launch a firework');
  assert.ok(started.active, 'particle transition is running');
  assert.equal(started.grow, true, 'the car→tree transition uses bottom-up growth');
  assert.ok(started.helix > 0.5, 'the particle paths wind around the trunk in a helix');
  assert.equal(started.label, '变成树');
  assert.equal(started.disabled, true, 'toggle is disabled while particles are in flight');

  // Cover phase: the car is briefly kept, then the star shell holds the silhouette.
  await waitFor(page, () => window.__yu7.getStage().getDebugState().morph.progress > 0.18, 6000, 20);
  const covered = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { carVisible: st.carRig.visible, opacity: st.morph.material.uniforms.uOpacity.value };
  });
  assert.equal(covered.carVisible, false, 'the solid car is hidden only after the particles cover it');
  assert.ok(covered.opacity > 0.95, 'particle shell is fully opaque over the car');

  // Mid-flight: the camera is orbiting and rising slowly.
  await waitFor(page, () => window.__yu7.getStage().getDebugState().morph.progress > 0.7, 8000, 20);
  const midCam = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { az: st.rig.azTarget, el: st.rig.elTarget, targetY: st.viewTargetY };
  });
  assert.ok(midCam.az - before.az > 0.35, 'camera orbits during tree convergence');
  assert.ok(midCam.el - before.el > 0.16, 'camera rises during tree convergence');
  assert.ok(midCam.targetY - before.targetY > 1.0, 'view target rises to frame the taller tree');

  await waitFor(page, () => window.__yu7.getStage().morphState === 'tree', 12000, 25);
  const tree = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { label: document.querySelector('#morphBtnLabel').textContent,
      disabled: document.querySelector('#morphToggle').disabled,
      isTree: document.querySelector('#morphToggle').classList.contains('is-tree'),
      carVisible: st.carRig.visible, morphVisible: st.morph.group.visible,
      points: st.getDebugState().morph.count,
      az: st.rig.azTarget, el: st.rig.elTarget };
  });
  assert.equal(tree.label, '变成车');
  assert.equal(tree.disabled, false, 'at the tree pose the button lets you go back');
  assert.equal(tree.isTree, true);
  assert.equal(tree.carVisible, false);
  assert.equal(tree.morphVisible, true);
  assert.ok(tree.points >= 40000, 'desktop morph cloud is dense enough to cover the car');
  assert.ok(tree.az - before.az > 0.5 && tree.el - before.el > 0.2, 'camera has rotated and risen by the tree pose');

  await waitFor(page, () => window.__yu7.getStage().morphState === 'toText', 5000, 20);
  await waitFor(page, () => window.__yu7.getStage().morphState === 'text', 12000, 25);
  const text = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    const d = st.getDebugState();
    return { textActive: d.morph.text.active, textVisible: d.morph.text.visible,
      textProgress: d.morph.text.progress, textCount: d.morph.text.count,
      treeVisible: d.morph.visible, treeActive: d.morph.active,
      label: document.querySelector('#morphBtnLabel').textContent,
      aria: document.querySelector('#morphToggle').getAttribute('aria-label'),
      disabled: document.querySelector('#morphToggle').disabled,
      carVisible: st.carRig.visible, ring: st.textBurstRing.visible };
  });
  assert.equal(text.textActive, false, 'the wish particles have settled');
  assert.equal(text.textVisible, true, 'text particles stay in the world');
  assert.equal(text.textProgress, 1);
  assert.ok(text.textCount >= 8000, 'enough wish particles for the 3D glyphs');
  assert.equal(text.treeVisible, true, 'the hero tree does not disappear for the wish');
  assert.equal(text.treeActive, false, 'the tree cloud is at rest behind the wish');
  assert.equal(text.label, '变成车');
  assert.match(text.aria, /变回 YU7/);
  assert.equal(text.disabled, false);
  assert.equal(text.carVisible, false);
  assert.equal(text.ring, false, 'the old expanding shock ring is no longer shown');

  // V10 · the wish got a modest size trim from 50% → 44% of the view width.
  const textSpan = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    const v = st._tmpVec;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < st.textMorph.count; i += 9) {
      v.fromArray(st.textMorph.pos, i * 3).project(st.camera);
      if (v.x < lo) lo = v.x;
      if (v.x > hi) hi = v.x;
    }
    return (hi - lo) * 0.5;
  });
  assert.ok(textSpan > 0.34 && textSpan < 0.46, 'the wish text is a little smaller than before');

  // V9 · warm champagne/tangerine palette instead of the old emerald mist.
  const warmth = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    const a = st.morph.treeCol;
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < a.length; i += 3) { r += a[i]; g += a[i + 1]; b += a[i + 2]; }
    return { r, g, b };
  });
  assert.ok(warmth.r > warmth.g * 1.1, 'hero tree palette is warm (red leads green)');
  assert.ok(warmth.g > warmth.b * 1.35, 'hero tree palette stays honey-gold, not blue/green');

  // The hero tree must keep living while the wish sits on it.
  const live0 = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { rot: st.morph.group.rotation.y, sway: st.morph.material.uniforms.uSway.value,
      snowBurst: st.snowBurst.active, meteorEnabled: st.meteors.enabled,
      starShower: st.starShower.active, starCount: st.starShower.count };
  });
  assert.equal(live0.snowBurst, true, 'the text explosion throws snow flake particles');
  assert.equal(live0.starShower, true, 'the text explosion throws falling meteor sparks');
  assert.ok(live0.starCount >= 300, 'enough meteor sparks for a rich shower');
  assert.equal(live0.meteorEnabled, true, 'shooting stars are enabled in this scene');
  await sleep(page, 420);
  const live1 = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { rot: st.morph.group.rotation.y, sway: st.morph.material.uniforms.uSway.value };
  });
  assert.ok(live1.rot > live0.rot + 0.03, 'the hero tree keeps rotating after the wish appears');
  assert.ok(live1.sway > 0.02, 'the hero tree sways gently with the particle wind');

  // V9 · a click sends a warm ripple through the cloud and makes it bounce.
  await page.mouse.click(720, 500);
  await sleep(page, 35);
  const pulse = await page.evaluate(() => window.__yu7.getStage().getDebugState().morph.pulse);
  assert.ok(pulse.strength > 0.9, 'clicking the tree starts the warm pulse');
  assert.ok(pulse.textStrength > 0.9, 'the 圣诞快乐 particles share the pulse');
  assert.ok(pulse.age >= 0 && pulse.age < 0.35, 'the pulse is freshly started');

  // The wish is real 3D: dragging changes the camera and the text stays put.
  const textBeforeDrag = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { az: st.rig.az, sample: st.textMorph.pos[0], q: st.textMorph.group.quaternion.w };
  });
  await page.mouse.move(1100, 720); await page.mouse.down();
  await page.mouse.move(1240, 700, { steps: 12 }); await page.mouse.up();
  await sleep(page, 300);
  const textAfterDrag = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { az: st.rig.az, sample: st.textMorph.pos[0], q: st.textMorph.group.quaternion.w };
  });
  assert.ok(Math.abs(textAfterDrag.az - textBeforeDrag.az) > 0.15, 'camera can still be dragged while the wish is shown');
  assert.equal(textAfterDrag.sample, textBeforeDrag.sample, 'wish geometry is fixed in world space (not a billboard)');

  // Top-right button goes back to the car.
  await toggle.click();
  await waitFor(page, () => window.__yu7.getStage().morphState === 'toCar', 2000, 20);
  await waitFor(page, () => window.__yu7.getStage().morphState === 'car', 10000, 25);
  const back = await page.evaluate(() => {
    const st = window.__yu7.getStage();
    return { label: document.querySelector('#morphBtnLabel').textContent,
      disabled: document.querySelector('#morphToggle').disabled,
      carVisible: st.carRig.visible, morphVisible: st.morph.group.visible,
      isTree: document.querySelector('#morphToggle').classList.contains('is-tree'),
      textVisible: st.textMorph.points.visible,
      pulse: st.getDebugState().morph.pulse.strength,
      fireworks: st.userFireworks, az: st.rig.azTarget };
  });
  assert.equal(back.label, '变成树');
  assert.equal(back.disabled, false);
  assert.equal(back.carVisible, true);
  assert.equal(back.morphVisible, false);
  assert.equal(back.isTree, false);
  assert.equal(back.textVisible, false, 'wish particles retract on the way back');
  assert.equal(back.pulse, 0, 'the click pulse is cleared on the way back to the car');
  assert.ok(Math.abs(back.az - before.az) < 0.02, 'the camera settles back to its pre-morph angle');

  // An empty night-sky click still fires a firework instead of morphing.
  await sleep(page, 350);
  await page.mouse.click(100, 200);
  await sleep(page, 300);
  assert.ok((await page.evaluate(() => window.__yu7.getStage().userFireworks)) > back.fireworks,
    'sky click still launches a firework');

  // The same button can start the morph from the car pose.
  await toggle.click();
  await waitFor(page, () => window.__yu7.getStage().morphState === 'toTree', 2000, 20);
  assert.equal(await page.locator('#morphBtnLabel').innerText(), '变成树');
  await waitFor(page, () => window.__yu7.getStage().morphState === 'tree', 12000, 25);
  // While the tree holds (before the text burst), “变成车” must still work.
  const clickedAtTree = await page.evaluate(() => new Promise((resolve) => {
    const iv = setInterval(() => {
      if (window.__yu7.getStage().morphState === 'tree') {
        clearInterval(iv);
        const b = document.querySelector('#morphToggle');
        const enabled = !b.disabled;
        if (enabled) b.click();
        resolve(enabled);
      }
    }, 10);
    setTimeout(() => { clearInterval(iv); resolve(false); }, 2500);
  }));
  assert.equal(clickedAtTree, true, 'button can interrupt the tree hold');
  await waitFor(page, () => window.__yu7.getStage().morphState === 'toCar', 2000, 20);
  await waitFor(page, () => window.__yu7.getStage().morphState === 'car', 10000, 25);
  assert.equal(await page.evaluate(() => window.__yu7.getStage().carRig.visible), true);

  assert.equal(errors.length, 0, 'no page errors');
  console.log('✓ morph test passed: car click → particles → tree → 圣诞快乐 → button back to car');
  await ctx.close();
} finally {
  await browser.close().catch(() => {});
}
