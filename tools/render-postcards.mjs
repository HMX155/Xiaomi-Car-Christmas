/** Render the local car/paint combinations for the invitation and keepsake.
 * Run with Vite on port 5180. All dynamic rendering stays in the Three.js stage. */
import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { VEHICLES } from '../src/palette.js';

await mkdir('src/postcards', { recursive: true });
// Vite watches the glob in postcard.js. Adding a paint while rendering would
// cause a page reload, so publish the finished batch after closing the pages.
const shots = new Map();
const browser = await chromium.launch({ headless: true,
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist'] });
try {
  for (const { id, paints } of Object.values(VEHICLES)) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(id)) continue;
    const page = await browser.newPage({ viewport: { width: 1200, height: 780 } });
    await page.addInitScript(modelId => {
      localStorage.setItem('yu7-xmas-profile-v2', JSON.stringify({ modelId }));
      window.__YU7_DISABLE_AUTO = true;
      let seed = 1225;
      Math.random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
    }, id);
    await page.goto('http://127.0.0.1:5180/');
    await page.waitForFunction(modelId => window.__yu7?.state.model?.modelId === modelId, id);
    await page.evaluate(async () => {
      const { ChristmasStage } = await import('/src/scene/stage.js');
      const canvas = document.createElement('canvas');
      const s = new ChristmasStage({ canvas });
      s.setModel(window.__yu7.state.model);
      s.carRig.position.x = 0;
      s.carRig.visible = true;
      s.camera.fov = s.hero.fov = 30;
      s.camera.aspect = 1200 / 780;
      s.camera.updateProjectionMatrix();
      const skynomad = s.model.isSkyNomad;
      s.viewTargetY = skynomad ? 1.4 : 1.25;
      Object.assign(s.rig, { az: 0.73, el: skynomad ? 0.072 : 0.117, radius: skynomad ? 8.85 : 7.95 });
      s.dpr = 1.5;
      s._applyRendererSize();
      s._applyCamera(0, true);
      s.forest.update(13, 0, 1);
      s.forest.setDim(0.58);
      s._renderAtmosphere(13);
      s.ground.material.uniforms.uGlow.value = 0.75;
      s.motes.material.uniforms.uOpacity.value = 0.55;
      s.fgSnow.material.uniforms.uOpacity.value = 0.32;
      s.snow.material.uniforms.uOpacity.value = 0.45;
      for (const sp of s.headSprites) { sp.material.opacity = 0.7; sp.scale.setScalar(0.23); }
      window.postcard = s;
    });
    for (const paint of paints) {
      const bytes = await page.evaluate(paint => {
        const s = window.postcard;
        s.setPaint(paint, true);
        s.renderer.render(s.scene, s.camera);
        const canvas = document.createElement('canvas');
        canvas.width = 1200; canvas.height = 780;
        const c = canvas.getContext('2d');
        c.drawImage(s.canvas, 0, 0, 1200, 780);
        c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.27;
        c.filter = 'blur(9px) saturate(1.2)';
        c.drawImage(s.canvas, 0, 0, 1200, 780);
        return canvas.toDataURL('image/webp', 0.88).split(',')[1];
      }, paint);
      shots.set(`src/postcards/${id}-${paint.id}.webp`, Buffer.from(bytes, 'base64'));
    }
    await page.close();
  }
} finally { await browser.close(); }
for (const [name, bytes] of shots) await writeFile(name, bytes);
