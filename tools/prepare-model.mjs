import fs from 'node:fs';
import path from 'node:path';
const src = 'extracted-official';
const dst = 'public/model';
fs.mkdirSync(path.join(dst, 'textures'), { recursive: true });
const m = JSON.parse(fs.readFileSync(path.join(src, 'yu7-model.json'), 'utf8'));
const kept = m.meshes.filter(x => x.indexCount > 0 && x.triangleCount > 0 && !/^(测量|照地灯|地面反射|车体阴影)/.test(x.name) && !/^(地面反射|车体阴影)/.test(m.materials[x.material].name) && !/拉花/.test(x.name) && !/拉花/.test(m.materials[x.material].name));
const usedMats = [...new Set(kept.map(x => x.material))];
const matMap = new Map(usedMats.map((old, i) => [old, i]));
const keptMats = usedMats.map(old => m.materials[old]);
const usedImages = new Set();
const usedTex = new Set();
for (const mat of keptMats) for (const slot of Object.keys(mat.maps)) usedTex.add(mat.maps[slot]);
const texMap = new Map([...usedTex].map((old, i) => [old, i]));
const keptTextures = [...usedTex].map(old => {
  const t = { ...m.textures[old], id: texMap.get(old) };
  t.image = m.images[m.textures[old].image].file;
  usedImages.add(t.image);
  return t;
});
const keptImages = m.images.filter(im => usedImages.has(im.file));
const imageMap = new Map(keptImages.map((im, i) => [im.file, i]));
for (const t of keptTextures) t.image = imageMap.get(t.image);
const out = {
  meta: { ...m.meta, visibleMeshes: kept.length },
  bounds: m.bounds,
  materials: keptMats.map(mat => ({
    ...mat,
    maps: Object.fromEntries(Object.entries(mat.maps).map(([slot, id]) => [slot, texMap.get(id)])),
  })),
  images: keptImages,
  textures: keptTextures.map(t => t),
  meshes: kept.map(x => ({ ...x, material: matMap.get(x.material) })),
  bufferBytes: m.bufferBytes,
  stats: { ...m.stats, buckets: kept.length, materials: keptMats.length, images: keptImages.length, textureRefs: keptTextures.length, triangleCount: kept.reduce((s,x)=>s+x.triangleCount,0) },
};
fs.writeFileSync(path.join(dst, 'yu7-model.json'), JSON.stringify(out));
fs.copyFileSync(path.join(src, 'yu7-geometry.bin'), path.join(dst, 'yu7-geometry.bin'));
for (const im of keptImages) fs.copyFileSync(path.join(src, im.file), path.join(dst, im.file));
console.log('prepared', out.stats, 'files', keptImages.length);
