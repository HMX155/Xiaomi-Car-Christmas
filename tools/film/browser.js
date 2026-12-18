import { FRAMES, samples, frameAt } from './timeline.js';

// A fixed time step and an isolated render surface keep the entire shot repeatable.
const api = '/film-' + location.hash.slice(1) + '/';
async function send(key, data) {
  const response = await fetch(api + key, { method: 'POST', body: data });
  if (!response.ok) throw new Error(`${key} 保存失败 ${response.status}`);
}
async function jpeg(key, canvas) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.98));
  if (!blob) throw new Error('生成封面失败');
  await send(key, blob);
}
async function main() {
  const { profile, mode } = await (await fetch(api + 'order')).json();
  window.__YU7_DISABLE_AUTO = true;
  let seed = 101226;
  Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const [{ ChristmasStage }, { loadCarModel }, { getPaint }] = await Promise.all([
    import('/src/scene/stage.js'),
    import('/src/model.js'),
    import('/src/palette.js'),
  ]);
  const fonts = [
    ['Ma Shan Zheng', 'mashanzheng-subset'],
    ['Noto Serif SC', 'noto-serif-sc-subset'],
    ['Manrope', 'manropelatin-600-normal'],
    ['Italiana', 'italiana-400'],
    ['Garamond', 'cormorant-garamondlatin-600-italic'],
  ];
  await Promise.all(
    fonts.map(async ([name, path]) => {
      const f = new FontFace(name, `url(/fonts/${path}.woff2)`);
      document.fonts.add(await f.load());
    }),
  );
  const { modelId, paintId } = profile;
  window.user = { ...profile, paint: getPaint(paintId, modelId) };
  if (user.paint.id !== paintId) throw new Error('车漆不匹配');
  const canvas = document.querySelector('#stage');
  window.s = new ChristmasStage({ canvas });
  s.dpr = 2;
  s._applyRendererSize();
  if (canvas.width !== 3840 || canvas.height !== 2160) throw new Error('渲染尺寸异常');
  const model = await loadCarModel({ modelId, maxAnisotropy: 16 });
  const plate = model.materials.find((m) => m.name === '车牌');
  const nativeMap = plate?.map;
  if (model.modelId !== modelId || !nativeMap) throw new Error('未载入车型或车牌');
  s.setModel(model);
  s.enter({ paint: user.paint });
  s.pause();
  s._loop = () => {};
  window.draw = () => {
    if (plate.map !== nativeMap || plate.emissiveMap) throw new Error('默认车型车牌被修改');
    s.renderer.render(s.scene, s.camera);
  };
  const { setup, restoreTrees } = await import('./scene.js');
  const frame = await setup();
  if (mode === 'cover') {
    const { cover } = await import('./cover.js');
    frame(frameAt(11.3));
    restoreTrees();
    // Use the same middle selection of the three original poster angles.
    cover(0.66);
    await jpeg('poster', cover(0.805));
    await jpeg('portrait', cover(0.805, true));
  } else if (mode === 'preview') {
    for (const [n] of samples) await jpeg(`sample-${n}`, frame(n));
  } else {
    let pending = Promise.resolve();
    for (let n = 0; n < FRAMES; n++) {
      const pixels = frame(n).getContext('2d').getImageData(0, 0, 1920, 1080).data;
      await pending;
      pending = send(`frame-${n}`, pixels.buffer);
    }
    await pending;
  }
  await send('done', nativeMap.name);
}
if (location.hash) main().catch((e) => send('error', e.stack || e.message));
