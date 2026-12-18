/** Convert s1657270997's SU7 (CC BY 4.0), Meshopt/WebP edition from
 * alphardex/su7-replica, to our offline showroom format. See docs/CREDITS.md.
 * Usage: node tools/prepare-su7.mjs path/to/public/mesh
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { packGeometry } from './optimize-geometry.mjs';

const dir = process.argv[2];
if (!dir) throw new Error('Pass the directory containing sm_car.gltf');
const output = 'public/model';
const data = JSON.parse(fs.readFileSync(path.join(dir, 'sm_car.gltf')));
// Only export textures the materials below actually use. The source AO atlas
// does not line up with the body panels and bakes dark stripes into the paint.
const sourceImages = data.images;
const sourceTextures = data.textures;
const images = [], textures = [];
function texture(sourceId, colorSpace = '') {
  const t = sourceTextures[sourceId];
  const { uri } = sourceImages[t.extensions.EXT_texture_webp.source];
  const wrap = t.sampler === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  const id = textures.length;
  images.push({ file: `su7/${uri}` });
  textures.push({ id, image: id, wrapS: wrap, wrapT: wrap, flipY: false, colorSpace });
  return id;
}
// Let GLTFLoader decode the original buffers and transforms without loading
// images in Node. The browser will apply the WebP maps to our PBR materials.
const sourceMaterials = data.materials;
data.materials = data.materials.map(({ name }) => ({ name }));
delete data.images;
delete data.textures;
data.buffers[0].uri = 'data:application/octet-stream;base64,' +
  fs.readFileSync(path.join(dir, data.buffers[0].uri)).toString('base64');
globalThis.ProgressEvent ??= class {};
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(JSON.stringify(data), '');
const box = new THREE.Box3().setFromObject(scene, true);
// Original nose faces +X. Match the stage's -X nose and 4.997 m length.
scene.rotation.y = Math.PI;
scene.scale.setScalar(4.997 / (box.max.x - box.min.x));
scene.updateMatrixWorld(true);

const plate = texture(1, 'srgb'), plateSurface = texture(2);
const lamp = texture(3, 'srgb');
const badge = texture(4, 'srgb'), badgeSurface = texture(5);
const wheel = texture(6, 'srgb'), wheelNormal = texture(7), wheelSurface = texture(8);
const materials = [
  { name: '车漆', color: '#32c5e8', isPaint: true },
  { name: '亮黑饰板', color: '#121619', metalness: 0.54, roughness: 0.21 },
  { name: '车牌', maps: { map: plate, roughnessMap: plateSurface } },
  { name: '哑光饰板', color: '#26292d', metalness: 0.18, roughness: 0.54 },
  { name: '玻璃与天幕', color: '#101720', transparent: true, opacity: 0.79, roughness: 0.11 },
  { name: '前后车灯', color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 2.2,
    maps: { map: lamp, emissiveMap: lamp }, roughness: 0.15 },
  { name: '镀铬饰件', color: '#a5adb3', metalness: 0.93, roughness: 0.21 },
  { name: '车标', metalness: 0.8, maps: { map: badge, roughnessMap: badgeSurface, metalnessMap: badgeSurface } },
  // The tyres and rims share a UV atlas. Keep it instead of YU7's rubber shader.
  { name: '车轮总成', metalness: 1, roughness: 1, maps: { map: wheel, normalMap: wheelNormal, metalnessMap: wheelSurface, roughnessMap: wheelSurface } },
  { name: '灯罩玻璃', color: '#9eb7ce', transparent: true, opacity: 0.16, roughness: 0.09 },
].map(m => ({ type: 'MeshPhysicalMaterial', color: '#ffffff', side: THREE.DoubleSide, ...m }));
const bounds = b => ({ min: b.min.toArray(), max: b.max.toArray() });
const meshes = [], chunks = [];
let offset = 0;
function append(array) {
  const start = offset;
  chunks.push(Buffer.from(array.buffer, array.byteOffset, array.byteLength));
  offset += array.length;
  return start;
}
const full = new THREE.Box3();
scene.traverse(obj => {
  if (!obj.isMesh || obj.name.startsWith('interior')) return;
  const src = obj.geometry;
  let material = sourceMaterials.findIndex(m => m.name === obj.material.name);
  if (material < 0) throw new Error(`Unknown material ${obj.material.name}`);
  if (material === 4 && obj.name !== 'Glass') material = 9;
  const name = obj.name.startsWith('Wheel') ? `轮胎与轮辋-${obj.name}` : obj.name;
  // Expand normalized and interleaved accessors before baking transforms.
  const g = new THREE.BufferGeometry();
  for (const key of ['position', 'normal', 'uv']) {
    const a = (key === 'uv' && material === 0 && src.attributes.uv1) || src.attributes[key];
    const values = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) {
      for (let j = 0; j < a.itemSize; j++) values[i * a.itemSize + j] = a.getComponent(i, j);
    }
    g.setAttribute(key, new THREE.BufferAttribute(values, a.itemSize));
  }
  g.applyMatrix4(obj.matrixWorld);
  g.computeBoundingBox();
  full.union(g.boundingBox);
  meshes.push({ name, material, bounds: bounds(g.boundingBox), sourceMeshes: 1,
    vertexCount: g.attributes.position.count, indexCount: src.index.count,
    start: append(g.attributes.position.array), normalStart: append(g.attributes.normal.array),
    uvStart: append(g.attributes.uv.array), indexStart: append(new Uint32Array(src.index.array)) });
});
const bin = Buffer.concat(chunks);
const packed = packGeometry({
  modelId: 'su7', title: 'SU7', author: 's1657270997',
  source: 'https://sketchfab.com/3d-models/su7-7296a91633d74c6eb113010e2ed75eda',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  changes: 'Meshopt/WebP edition via alphardex/su7-replica. Exterior only, scale, axes, PBR materials and quantized geometry adapted for the snow scene.',
  lights: { front: [-2.35, 0.68, 0.67], rear: [2.39, 0.86, 0.58] },
  bounds: bounds(full), materials, meshes, textures, images, bufferBytes: bin.length,
}, bin, 'su7-geometry.binz');
fs.mkdirSync(path.join(output, 'su7'), { recursive: true });
for (const { file } of images) fs.copyFileSync(path.join(dir, path.basename(file)), path.join(output, file));
fs.writeFileSync(path.join(output, packed.meta.geometryFile), packed.gzip);
fs.writeFileSync(path.join(output, 'su7-model.json'), JSON.stringify(packed.meta, null, 2) + '\n');
console.log(packed.stats, packed.meta.bounds);
