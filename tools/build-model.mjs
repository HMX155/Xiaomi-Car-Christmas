import { access, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { packGeometry } from './optimize-geometry.mjs';

// The stage always hides YU7's interior. Omit those triangles and their private
// textures from all deploy builds while retaining every exterior mesh at full detail.
function exteriorOnly(model) {
  const meshes = model.meshes.filter(mesh => !mesh.name.startsWith('内饰'));
  const materials = [], textures = [], images = [];
  const remap = (list, item) => list.includes(item) ? list.indexOf(item) : list.push(item) - 1;
  for (const mesh of meshes) mesh.material = remap(materials, model.materials[mesh.material]);
  for (const mat of materials) {
    for (const [slot, index] of Object.entries(mat.maps)) mat.maps[slot] = remap(textures, model.textures[index]);
  }
  textures.forEach((t, id) => {
    t.id = id;
    t.image = remap(images, model.images[t.image]);
  });
  const stats = {
    ...model.stats, buckets: meshes.length, materials: materials.length, images: images.length, textureRefs: textures.length,
    triangleCount: meshes.reduce((n, m) => n + m.triangleCount, 0),
    vertexCount: meshes.reduce((n, m) => n + m.vertexCount, 0),
  };
  return { ...model, meta: { ...model.meta, visibleMeshes: meshes.length }, meshes, materials, textures, images, stats };
}

export async function packExterior(modelDir) {
  const model = JSON.parse(await readFile(path.join(modelDir, 'yu7-model.json'), 'utf8'));
  const geometry = await readFile(path.join(modelDir, 'yu7-geometry.bin'));
  if (geometry.length !== model.bufferBytes) {
    throw new Error(`Model geometry is ${geometry.length} bytes, metadata expects ${model.bufferBytes}`);
  }
  return packGeometry(exteriorOnly(model), geometry);
}

// Vite has copied public/ into the output directory. Only touch that copy.
export async function writeDeployModels(outDir) {
  const dir = path.join(outDir, 'assets', 'model');
  await rename(path.join(outDir, 'model'), dir);
  const { meta, gzip } = await packExterior(dir);
  const usedTextures = new Set(meta.images.map(image => image.file));
  for (const file of usedTextures) await access(path.join(dir, file));
  for (const file of await readdir(path.join(dir, 'textures'))) {
    if (!usedTextures.has(`textures/${file}`)) await rm(path.join(dir, 'textures', file));
  }
  await writeFile(path.join(dir, 'yu7-model.json'), JSON.stringify(meta));
  await writeFile(path.join(dir, meta.geometryFile), gzip);
  await rm(path.join(dir, 'yu7-geometry.bin'));
}
