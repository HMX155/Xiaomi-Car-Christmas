/**
 * Lossy-but-visually-identical packing for the deploy ZIP's showroom mesh.
 *
 * The source geometry holds four float32 attributes (position, normal, uv and
 * an unused uv1) plus uint32 indices: ~26 MB. The deployed copy keeps only what
 * the renderer uses and quantizes it:
 *
 *   position  int16 × 3   (per-mesh bounds)     12 → 6 bytes / vertex
 *   normal    int8  × 3   (×127)                12 → 3 bytes / vertex
 *   uv        uint16 × 2  (per-mesh UV bounds)    8 → 4 bytes / vertex
 *   index     uint16      (all meshes < 65536 v) 4 → 2 bytes / index
 *
 * Values are delta-coded per mesh/axis, and 16-bit streams are stored as low
 * and high byte planes before gzip — the index stream in particular shrinks by
 * another 85%. The resulting raw buffer is gzipped to yu7-geometry.binz.
 * src/model.js expands it back to the same Float32 attributes at load time, so
 * no shader or downstream geometry code needs to change.
 */
import { gzipSync } from 'node:zlib';

export const QUANTIZED_GEOMETRY_ENCODING = 'quantized-gzip-v2';
export const QUANTIZED_GEOMETRY_FILE = 'yu7-geometry.binz';

/**
 * @param {object} meta  Parsed public/model/yu7-model.json (float format)
 * @param {Buffer} bin   public/model/yu7-geometry.bin
 * @returns {{ meta: object, raw: Buffer, gzip: Buffer, stats: object }}
 */
export function packGeometry(meta, bin, geometryFile = QUANTIZED_GEOMETRY_FILE) {
  let totalVertices = 0;
  let totalIndices = 0;
  for (const mesh of meta.meshes) {
    totalVertices += mesh.vertexCount;
    totalIndices += mesh.indexCount;
    if (mesh.vertexCount > 65535) {
      throw new Error(`Mesh "${mesh.name}" has ${mesh.vertexCount} vertices; uint16 indices cannot address it`);
    }
  }

  // Byte-plane layout: each 16-bit stream is one contiguous low-byte plane
  // followed by one high-byte plane. All offsets below are byte offsets.
  const positionsHigh = totalVertices * 3;
  const normals = positionsHigh + totalVertices * 3;
  const uvsLow = normals + totalVertices * 3;
  const uvsHigh = uvsLow + totalVertices * 2;
  const indicesLow = uvsHigh + totalVertices * 2;
  const indicesHigh = indicesLow + totalIndices;
  const rawLength = indicesHigh + totalIndices;
  const layout = { positionsLow: 0, positionsHigh, normals, uvsLow, uvsHigh, indicesLow, indicesHigh };

  const rawBuffer = new ArrayBuffer(rawLength);
  const positionsLow = new Uint8Array(rawBuffer, layout.positionsLow, totalVertices * 3);
  const positionsHighBytes = new Uint8Array(rawBuffer, positionsHigh, totalVertices * 3);
  const normalsBytes = new Uint8Array(rawBuffer, normals, totalVertices * 3);
  const uvsLowBytes = new Uint8Array(rawBuffer, uvsLow, totalVertices * 2);
  const uvsHighBytes = new Uint8Array(rawBuffer, uvsHigh, totalVertices * 2);
  const indicesLowBytes = new Uint8Array(rawBuffer, indicesLow, totalIndices);
  const indicesHighBytes = new Uint8Array(rawBuffer, indicesHigh, totalIndices);

  const out = JSON.parse(JSON.stringify(meta));
  let vertexCursor = 0;
  let indexCursor = 0;
  for (let meshIndex = 0; meshIndex < meta.meshes.length; meshIndex += 1) {
    const source = meta.meshes[meshIndex];
    const mesh = out.meshes[meshIndex];
    const v = source.vertexCount;
    const i = source.indexCount;
    const sourcePosition = new Float32Array(bin.buffer, bin.byteOffset + source.start * 4, v * 3);
    const sourceNormal = new Float32Array(bin.buffer, bin.byteOffset + source.normalStart * 4, v * 3);
    const sourceUv = new Float32Array(bin.buffer, bin.byteOffset + source.uvStart * 4, v * 2);
    const sourceIndex = new Uint32Array(bin.buffer, bin.byteOffset + source.indexStart * 4, i);

    const pMin = source.bounds.min;
    const pMax = source.bounds.max;
    const pSpan = [pMax[0] - pMin[0], pMax[1] - pMin[1], pMax[2] - pMin[2]];
    let minU = Infinity;
    let minV = Infinity;
    let maxU = -Infinity;
    let maxV = -Infinity;
    for (let k = 0; k < v; k += 1) {
      minU = Math.min(minU, sourceUv[k * 2]);
      maxU = Math.max(maxU, sourceUv[k * 2]);
      minV = Math.min(minV, sourceUv[k * 2 + 1]);
      maxV = Math.max(maxV, sourceUv[k * 2 + 1]);
    }
    const spanU = maxU - minU;
    const spanV = maxV - minV;
    const previousPosition = [0, 0, 0];
    const previousNormal = [0, 0, 0];
    const previousUv = [0, 0];

    for (let k = 0; k < v; k += 1) {
      const dst = (vertexCursor + k) * 3;
      const src = k * 3;
      for (let axis = 0; axis < 3; axis += 1) {
        const span = pSpan[axis];
        let q = span > 0
          ? Math.round(((sourcePosition[src + axis] - pMin[axis]) / span) * 65535) - 32768
          : -32768;
        if (q < -32768) q = -32768;
        else if (q > 32767) q = 32767;
        q &= 0xffff;
        const delta = (q - previousPosition[axis]) & 0xffff;
        previousPosition[axis] = q;
        positionsLow[dst + axis] = delta & 0xff;
        positionsHighBytes[dst + axis] = delta >>> 8;
        const value = sourceNormal[src + axis];
        const qn = Math.round(Math.max(-1, Math.min(1, Number.isFinite(value) ? value : 0)) * 127) & 0xff;
        normalsBytes[dst + axis] = (qn - previousNormal[axis]) & 0xff;
        previousNormal[axis] = qn;
      }
      const uvDst = (vertexCursor + k) * 2;
      const uvSrc = k * 2;
      const qU = spanU > 0
        ? Math.max(0, Math.min(65535, Math.round(((sourceUv[uvSrc] - minU) / spanU) * 65535)))
        : 0;
      const qV = spanV > 0
        ? Math.max(0, Math.min(65535, Math.round(((sourceUv[uvSrc + 1] - minV) / spanV) * 65535)))
        : 0;
      const deltaU = (qU - previousUv[0]) & 0xffff;
      const deltaV = (qV - previousUv[1]) & 0xffff;
      previousUv[0] = qU;
      previousUv[1] = qV;
      uvsLowBytes[uvDst] = deltaU & 0xff;
      uvsHighBytes[uvDst] = deltaU >>> 8;
      uvsLowBytes[uvDst + 1] = deltaV & 0xff;
      uvsHighBytes[uvDst + 1] = deltaV >>> 8;
    }

    let previousIndex = 0;
    for (let k = 0; k < i; k += 1) {
      const value = sourceIndex[k];
      if (value >= v) throw new Error(`Mesh "${source.name}" index ${value} is out of range`);
      const delta = (value - previousIndex) & 0xffff;
      previousIndex = value;
      const dst = indexCursor + k;
      indicesLowBytes[dst] = delta & 0xff;
      indicesHighBytes[dst] = delta >>> 8;
    }

    mesh.packed = {
      vertexOffset: vertexCursor,
      indexOffset: indexCursor,
      uvMin: [minU, minV],
      uvMax: [maxU, maxV],
    };
    // The runtime branches on geometryEncoding and uses `packed`; stale float
    // offsets would only add noise to the metadata.
    delete mesh.start;
    delete mesh.normalStart;
    delete mesh.uvStart;
    delete mesh.uv1Start;
    delete mesh.indexStart;

    vertexCursor += v;
    indexCursor += i;
  }

  out.geometryEncoding = QUANTIZED_GEOMETRY_ENCODING;
  out.geometryFile = geometryFile;
  out.geometryLayout = layout;
  out.sourceBufferBytes = meta.bufferBytes;
  out.bufferBytes = rawLength;

  const raw = Buffer.from(rawBuffer);
  const gzip = gzipSync(raw, { level: 9 });
  return {
    meta: out,
    raw,
    gzip,
    stats: {
      sourceBytes: bin.length,
      rawBytes: raw.length,
      gzipBytes: gzip.length,
      vertices: totalVertices,
      indices: totalIndices,
    },
  };
}
