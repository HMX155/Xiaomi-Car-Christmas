import * as THREE from 'three';
import { getVehicle } from './palette.js';

// The YU7 showroom paint includes baked lighting. SU7 relies on direct and
// reflected light, so a more diffuse base keeps the panels the same hue.
const skynomadFinish = { metalness: .53, roughness: .31, clearcoat: .9, clearcoatRoughness: .12, envMapIntensity: 1.42 };
const PAINT_FINISH = {
  n70: skynomadFinish,
  n90: skynomadFinish,
  yu7: { metalness: 0.82, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.055, envMapIntensity: 2.25 },
  su7: { metalness: 0.36, roughness: 0.345, clearcoat: 0.84, clearcoatRoughness: 0.14, envMapIntensity: 1.23 },
};

/** All cars use the same local mesh format, with one payload per model. */
export async function loadCarModel({ modelId = 'yu7', signal, baseUrl = '/model/', onProgress = () => {}, maxAnisotropy = 8 } = {}) {
  const waking = `正在唤醒 ${getVehicle(modelId).name}`;
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  onProgress(0.02, waking);
  // The single-file build embeds the metadata as JSON and the geometry as a
  // gzip/base64 payload. Regular builds keep fetching the files from /model/.
  const embeddedMeta = typeof document !== 'undefined' && document.getElementById(`${modelId}-model-meta`);
  let meta;
  if (embeddedMeta) {
    meta = JSON.parse(embeddedMeta.textContent);
  } else {
    const metaRes = await fetch(base + `${modelId}-model.json`, { signal });
    if (!metaRes.ok) throw new Error('车模数据暂时找不到');
    meta = await metaRes.json();
  }
  onProgress(0.08, waking);

  const progress = { binary: 0, images: 0 };
  const quantized = meta.geometryEncoding === 'quantized-gzip-v2';
  const report = () => {
    const p = 0.08 + progress.binary * 0.67 + (progress.images / Math.max(1, meta.images.length)) * 0.23;
    onProgress(Math.min(p, 0.99), progress.binary < 0.99 ? waking : '正在铺开雪夜');
  };

  const embeddedGeometry = embeddedMeta && document.getElementById(`${modelId}-model-geometry`);
  const onBinaryProgress = (p) => {
    progress.binary = p;
    report();
  };
  const binPromise = embeddedGeometry
    ? inflateEmbeddedGeometry(embeddedGeometry, meta.bufferBytes, onBinaryProgress)
    : quantized
      ? fetchCompressedGeometry(base + (meta.geometryFile || `${modelId}-geometry.binz`), meta.bufferBytes, onBinaryProgress, signal)
      : fetchWithProgress(base + `${modelId}-geometry.bin`, onBinaryProgress, signal);
  const texLoader = new THREE.TextureLoader();
  const imagePromises = meta.images.map(async (im) => {
    // In the single-file build each image's `file` field is already a data URL.
    const source = im.file.startsWith('data:') ? im.file : base + im.file;
    const texture = await texLoader.loadAsync(source);
    texture.name = im.file;
    progress.images += 1;
    report();
    return texture;
  });

  const [bin, baseImages] = await Promise.all([binPromise, Promise.all(imagePromises)]);

  // One Texture instance per distinct transform/reference.
  const refs = meta.textures.map((ref) => {
    const t = baseImages[ref.image].clone();
    t.flipY = Boolean(ref.flipY);
    t.wrapS = ref.wrapS;
    t.wrapT = ref.wrapT;
    t.channel = ref.channel || 0;
    t.repeat.fromArray(ref.repeat || [1, 1]);
    t.offset.fromArray(ref.offset || [0, 0]);
    t.rotation = ref.rotation || 0;
    t.colorSpace = ref.colorSpace === 'srgb' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = maxAnisotropy;
    t.needsUpdate = true;
    return t;
  });

  // Material builder: MeshPhysicalMaterial for paint, glass, metal, carbon;
  // MeshBasicMaterial for the original baked interior/light panels.
  const materials = meta.materials.map((rec) => {
    const maps = {};
    for (const [slot, id] of Object.entries(rec.maps || {})) {
      const t = refs[id];
      if (t) maps[slot] = t;
    }
    let mat;
    if (rec.type === 'MeshBasicMaterial') {
      mat = new THREE.MeshBasicMaterial({
        name: rec.name,
        color: rec.color,
        map: maps.map || null,
        transparent: rec.transparent,
        opacity: rec.opacity,
        alphaTest: rec.alphaTest || 0,
        side: rec.side ?? THREE.FrontSide,
        depthWrite: rec.depthWrite !== false,
        toneMapped: true,
      });
    } else {
      mat = new THREE.MeshPhysicalMaterial({
        name: rec.name,
        color: rec.color,
        metalness: rec.metalness ?? 0,
        roughness: rec.roughness ?? 0.5,
        clearcoat: rec.clearcoat ?? 0,
        clearcoatRoughness: rec.clearcoatRoughness ?? 0,
        ior: rec.ior ?? 1.5,
        reflectivity: rec.reflectivity ?? 0.5,
        specularIntensity: rec.specularIntensity ?? 1,
        specularColor: rec.specularColor || '#ffffff',
        opacity: rec.opacity ?? 1,
        transparent: Boolean(rec.transparent),
        alphaTest: rec.alphaTest || 0,
        depthWrite: rec.depthWrite !== false,
        side: rec.side ?? THREE.FrontSide,
        emissive: rec.emissive || '#000000',
        emissiveIntensity: rec.emissiveIntensity ?? 1,
        envMapIntensity: 1,
        aoMapIntensity: rec.aoMapIntensity ?? 1,
        lightMapIntensity: rec.lightMapIntensity ?? 1,
        transmission: rec.transmission ?? 0,
        thickness: rec.thickness ?? 0,
        sheen: rec.sheen ?? 0,
        sheenRoughness: rec.sheenRoughness ?? 1,
        sheenColor: rec.sheenColor || '#000000',
        iridescence: rec.iridescence ?? 0,
        iridescenceIOR: rec.iridescenceIOR ?? 1.3,
        anisotropy: rec.anisotropy ?? 0,
        normalMap: maps.normalMap || null,
        normalScale: rec.normalScale ? new THREE.Vector2(rec.normalScale[0], rec.normalScale[1]) : new THREE.Vector2(1, 1),
        roughnessMap: maps.roughnessMap || null,
        metalnessMap: maps.metalnessMap || null,
        aoMap: maps.aoMap || null,
        lightMap: maps.lightMap || null,
        specularColorMap: maps.specularColorMap || null,
        specularIntensityMap: maps.specularIntensityMap || null,
        clearcoatNormalMap: maps.clearcoatNormalMap || null,
        clearcoatRoughnessMap: maps.clearcoatRoughnessMap || null,
        emissiveMap: maps.emissiveMap || null,
        alphaMap: maps.alphaMap || null,
        map: maps.map || null,
      });
      // Glass is intentionally tinted with opacity in the official asset.
      if (mat.transparent && /玻璃|天幕/.test(rec.name)) {
        mat.depthWrite = false;
        mat.envMapIntensity = 2.0;
        mat.transmission = 0;
      }
    }

    mat.userData.isPaint = Boolean(rec.isPaint);
    mat.userData.originalName = rec.name;
    mat.userData.officialEnvMapIntensity = rec.envMapIntensity ?? 1;
    if (rec.isPaint) {
      Object.assign(mat, PAINT_FINISH[modelId]);
    } else {
      if (mat.isMeshBasicMaterial) mat.envMapIntensity = 1;
      else if (mat.transparent) mat.envMapIntensity = 1.9;
      else mat.envMapIntensity = /碳纤维|碳纤|镀铬|银色/.test(rec.name) ? 1.9 : 1.25;
    }
    return mat;
  });

  // Assemble merged meshes (one BufferGeometry per material).
  const group = new THREE.Group();
  group.name = `${modelId}-showroom`;
  const geometries = [];
  const meshes = [];
  for (const m of meta.meshes) {
    const v = m.vertexCount;
    const i = m.indexCount;
    const g = new THREE.BufferGeometry();
    if (quantized) {
      setQuantizedGeometry(g, bin, m, meta.geometryLayout);
    } else {
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin, m.start * 4, v * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(bin, m.normalStart * 4, v * 3), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, m.uvStart * 4, v * 2), 2));
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, m.indexStart * 4, i), 1));
    }
    g.boundingBox = new THREE.Box3(
      new THREE.Vector3(...m.bounds.min),
      new THREE.Vector3(...m.bounds.max)
    );
    g.boundingSphere = new THREE.Sphere();
    g.boundingBox.getBoundingSphere(g.boundingSphere);
    const mesh = new THREE.Mesh(g, materials[m.material]);
    mesh.name = m.name;
    mesh.userData.sourceMeshCount = m.sourceMeshes;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    geometries.push(g);
    meshes.push(mesh);
  }

  const box = new THREE.Box3(new THREE.Vector3(...meta.bounds.min), new THREE.Vector3(...meta.bounds.max));
  const center = box.getCenter(new THREE.Vector3());
  const root = new THREE.Group();
  root.name = `${modelId}-root`;
  root.add(group);
  // Center on X/Z and rest the tyres on the snow.
  group.position.set(-center.x, -box.min.y, -center.z);

  const darkGlass = materials.filter((m) => /玻璃|天幕/.test(m.name));
  const lights = materials.filter((m) => /车灯|灯光|照地/.test(m.name));
  const paintMaterials = materials.filter((m) => m.userData.isPaint);

  onProgress(1, '圣诞夜已就绪');

  return {
    modelId, isSkyNomad: modelId === 'n70' || modelId === 'n90',
    root, group, meshes, geometries, materials, paintMaterials, darkGlass, lights,
    meta, textures: refs, baseImages, bounds: { center: center.toArray(), size: box.getSize(new THREE.Vector3()).toArray() },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      [...refs, ...baseImages].forEach((t) => t.dispose());
    },
  };
}

async function fetchWithProgress(url, onProgress, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('模型文件加载失败');
  const total = Number(res.headers.get('content-length') || 0);
  if (!res.body || !total) {
    const buf = await res.arrayBuffer();
    onProgress(1);
    return buf;
  }
  const reader = res.body.getReader();
  const chunks = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onProgress(Math.min(1, received / total));
  }
  const out = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) { out.set(chunk, offset); offset += chunk.length; }
  return out.buffer;
}

async function fetchCompressedGeometry(url, expectedBytes, onProgress, signal) {
  // Reserve the first 35% of the ring for the compressed download; inflating
  // the quantized buffer owns the rest.
  const compressed = await fetchWithProgress(url, (p) => onProgress(p * 0.35), signal);
  return inflateGzipBuffer(compressed, expectedBytes, (p) => onProgress(0.35 + p * 0.65));
}

/**
 * Rebuild a normal Float32 BufferGeometry from the compact deploy encoding:
 * delta-coded int16 positions, int8 normals and uint16 UVs (per-mesh bounds)
 * plus delta-coded uint16 indices. The 16-bit delta streams are split into
 * low/high byte planes before gzip; see tools/optimize-geometry.mjs. The
 * in-memory geometry matches the full float build, so downstream shaders and
 * the wheel-pivot split keep working unchanged.
 */
function setQuantizedGeometry(geometry, bin, mesh, layout) {
  const v = mesh.vertexCount;
  const i = mesh.indexCount;
  const packed = mesh.packed;
  if (!packed || !layout) throw new Error('量化车模缺少几何偏移数据');
  const vertexOffset = packed.vertexOffset;
  const indexOffset = packed.indexOffset;

  const pLow = new Uint8Array(bin, layout.positionsLow + vertexOffset * 3, v * 3);
  const pHigh = new Uint8Array(bin, layout.positionsHigh + vertexOffset * 3, v * 3);
  const position = new Float32Array(v * 3);
  const pMin = mesh.bounds.min;
  const pMax = mesh.bounds.max;
  const pSpan = [pMax[0] - pMin[0], pMax[1] - pMin[1], pMax[2] - pMin[2]];
  const pAcc = [0, 0, 0];
  for (let k = 0; k < v; k += 1) {
    for (let axis = 0; axis < 3; axis += 1) {
      const slot = k * 3 + axis;
      const delta = pLow[slot] | (pHigh[slot] << 8);
      pAcc[axis] = (pAcc[axis] + delta) & 0xffff;
      const signed = pAcc[axis] > 32767 ? pAcc[axis] - 65536 : pAcc[axis];
      position[slot] = pMin[axis] + ((signed + 32768) / 65535) * pSpan[axis];
    }
  }

  const qNormal = new Uint8Array(bin, layout.normals + vertexOffset * 3, v * 3);
  const normal = new Float32Array(v * 3);
  const nAcc = [0, 0, 0];
  for (let k = 0; k < v; k += 1) {
    for (let axis = 0; axis < 3; axis += 1) {
      const slot = k * 3 + axis;
      nAcc[axis] = (nAcc[axis] + qNormal[slot]) & 0xff;
      const signed = nAcc[axis] > 127 ? nAcc[axis] - 256 : nAcc[axis];
      normal[slot] = signed / 127;
    }
  }

  const uLow = new Uint8Array(bin, layout.uvsLow + vertexOffset * 2, v * 2);
  const uHigh = new Uint8Array(bin, layout.uvsHigh + vertexOffset * 2, v * 2);
  const uv = new Float32Array(v * 2);
  const [minU, minV] = packed.uvMin;
  const [maxU, maxV] = packed.uvMax;
  const spanU = maxU - minU;
  const spanV = maxV - minV;
  const uAcc = [0, 0];
  for (let k = 0; k < v; k += 1) {
    for (let axis = 0; axis < 2; axis += 1) {
      const slot = k * 2 + axis;
      const delta = uLow[slot] | (uHigh[slot] << 8);
      uAcc[axis] = (uAcc[axis] + delta) & 0xffff;
    }
    uv[k * 2] = minU + (uAcc[0] / 65535) * spanU;
    uv[k * 2 + 1] = minV + (uAcc[1] / 65535) * spanV;
  }

  const iLow = new Uint8Array(bin, layout.indicesLow + indexOffset, i);
  const iHigh = new Uint8Array(bin, layout.indicesHigh + indexOffset, i);
  const indices = new Uint16Array(i);
  let iAcc = 0;
  for (let k = 0; k < i; k += 1) {
    iAcc = (iAcc + (iLow[k] | (iHigh[k] << 8))) & 0xffff;
    indices[k] = iAcc;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
}

/**
 * Decode the single-file geometry payload without allocating a 35 MB data URL.
 * The gzip stream is inflated in chunks so the loader's progress ring can keep
 * moving while the 26 MB showroom mesh is unpacked.
 */
async function inflateEmbeddedGeometry(script, expectedBytes, onProgress) {
  onProgress(0);
  const encoded = script.textContent.replace(/\s+/g, '');
  const binary = atob(encoded);
  const compressed = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) compressed[i] = binary.charCodeAt(i);
  return inflateGzipBuffer(compressed.buffer, expectedBytes || script.dataset.bytes, onProgress);
}

async function inflateGzipBuffer(compressed, expectedBytes, onProgress) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('当前浏览器不支持解压车模数据，请升级浏览器后重试');
  }
  const total = Number(expectedBytes || 0);
  if (!total) throw new Error('车模数据不完整');

  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
  const reader = stream.getReader();
  const out = new Uint8Array(total);
  let offset = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (offset + value.length > out.length) throw new Error('车模数据超出预期大小');
    out.set(value, offset);
    offset += value.length;
    onProgress(Math.min(1, offset / total));
  }
  if (offset !== total) throw new Error('车模数据不完整');
  onProgress(1);
  return out.buffer;
}
