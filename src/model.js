import { getVehicle } from './palette.js';

// Single HTML can be opened before the parser reaches the chosen payload. A
// marker after the data avoids reading a partially parsed base64 script.
function waitForEmbeddedModel(id) {
  const complete = () => document.getElementById(`${id}-model-end`);
  if (complete() || document.readyState !== 'loading') return;
  return new Promise(resolve => {
    const observer = new MutationObserver(() => { if (complete()) finish(); });
    function finish() {
      observer.disconnect();
      document.removeEventListener('DOMContentLoaded', finish);
      resolve();
    }
    observer.observe(document.body, { childList: true });
    document.addEventListener('DOMContentLoaded', finish);
  });
}

/** All cars use the same local mesh format, with one payload per model. */
export async function loadCarModel({ modelId = 'yu7', signal, baseUrl = '/model/', onProgress = () => {}, maxAnisotropy = 8 } = {}) {
  const waking = `正在唤醒 ${getVehicle(modelId).name}`;
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  // Keep the packed exterior and its offsets separate from old full-mesh caches.
  const version = modelId === 'yu7' && import.meta.env.PROD ? '?v=exterior' : '';
  onProgress(0.02, waking);
  // The single-file build embeds the metadata as JSON and the geometry as a
  // gzip/base64 payload. Regular builds keep fetching the files from /model/.
  let meta, embeddedGeometry;
  if (import.meta.env.EMBEDDED_MODELS) {
    await waitForEmbeddedModel(modelId);
    const embeddedMeta = document.getElementById(`${modelId}-model-meta`);
    embeddedGeometry = document.getElementById(`${modelId}-model-geometry`);
    if (!embeddedMeta || !embeddedGeometry) throw new Error('内嵌车模数据不完整');
    meta = JSON.parse(embeddedMeta.textContent);
  } else {
    const metaRes = await fetch(base + `${modelId}-model.json${version}`, { signal });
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

  const onBinaryProgress = (p) => {
    progress.binary = p;
    report();
  };
  const binPromise = embeddedGeometry
    ? inflateEmbeddedGeometry(embeddedGeometry, meta.bufferBytes, onBinaryProgress)
    : quantized
      ? fetchCompressedGeometry(base + (meta.geometryFile || `${modelId}-geometry.binz`) + version, meta.bufferBytes, onBinaryProgress, signal)
      : fetchWithProgress(base + `${modelId}-geometry.bin`, onBinaryProgress, signal);
  // Geometry can stream and inflate while the scene downloads Three.js.
  const renderer = import('./model-mesh.js');
  const textures = renderer.then(({ loadTextures }) => loadTextures(meta.images, base, () => {
    progress.images += 1;
    report();
  }));
  const [{ buildCarMesh }, bin, baseImages] = await Promise.all([renderer, binPromise, textures]);
  const model = buildCarMesh({ modelId, meta, bin, baseImages, maxAnisotropy });
  onProgress(1, '圣诞夜已就绪');
  return model;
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
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('模型文件加载失败');
  const body = response.body ?? new Blob([await response.arrayBuffer()]).stream();
  return inflateGeometry(body, expectedBytes, onProgress);
}

/**
 * Only decode the selected car, then use the same streaming inflater as HTTP.
 */
async function inflateEmbeddedGeometry(script, expectedBytes, onProgress) {
  onProgress(0);
  const binary = atob(script.textContent);
  const compressed = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) compressed[i] = binary.charCodeAt(i);
  return inflateGeometry(new Blob([compressed]).stream(), expectedBytes || script.dataset.bytes, onProgress);
}

async function inflateGeometry(compressed, expectedBytes, onProgress) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('当前浏览器不支持解压车模数据，请升级浏览器后重试');
  }
  const total = Number(expectedBytes || 0);
  if (!total) throw new Error('车模数据不完整');

  const stream = compressed.pipeThrough(new DecompressionStream('gzip'));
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
