/**
 * Extracts the visible official Xiaomi YU7 GT 3D showroom model from the public
 * xiaomiev.com configurator into a compact, self-hosted runtime bundle.
 * Fan concept / non-commercial use. Source is recorded in the output metadata.
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve(process.argv[2] || 'extracted-official');
fs.mkdirSync(path.join(OUT, 'textures'), { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const client = await page.context().newCDPSession(page);

await page.goto('https://www.xiaomiev.com/configurator/select-version?goodsId=500015457', {
  waitUntil: 'domcontentloaded', timeout: 60000,
});
await page.waitForTimeout(1500);

// The public Next.js bundle exposes the product viewer through webpack module 32966.
// Its class AR (export AE) is the live viewer. Locate the active instance in the heap.
await page.evaluate(() => {
  window.webpackChunk_N_E.push([['__probe__'], {}, (r) => { window.__wpRequire = r; }]);
  window.__p3 = window.__wpRequire('32966');
});
const proto = await client.send('Runtime.evaluate', { expression: 'window.__p3.AE.prototype' });
const objects = await client.send('Runtime.queryObjects', { prototypeObjectId: proto.result.objectId });
await client.send('Runtime.callFunctionOn', {
  objectId: objects.objects.objectId,
  functionDeclaration: 'function(){ window.__viewerInstance = this.find(v => v && v.scene && v.renderer && v.canvas); return !!window.__viewerInstance; }',
  returnByValue: true,
});

await page.locator('button').filter({ hasText: '开始选配' }).first().click();

// Wait for the official showroom car to be fully assembled.
let loaded = false;
for (let i = 0; i < 24; i++) {
  await page.waitForTimeout(2000);
  loaded = await page.evaluate(() => {
    const v = window.__viewerInstance;
    const c = v && v.scene && v.scene.getObjectByName('yu7');
    return !!(c && v.renderer && v.renderer.info.render.triangles > 100000);
  }).catch(() => false);
  if (loaded) break;
}
console.log('loaded:', loaded);
if (!loaded) throw new Error('Official 3D viewer did not finish loading');
await page.waitForTimeout(1500);

const result = await page.evaluate(async () => {
  const viewer = window.__viewerInstance;
  const car = viewer.scene.getObjectByName('yu7');
  if (!car) throw new Error('yu7 group not found');
  viewer.scene.updateMatrixWorld(true);

  const logs = [];
  const MAX_SIZE = 1024;
  const TEX_SLOTS = [
    'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap',
    'alphaMap', 'lightMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap',
    'specularColorMap', 'specularIntensityMap', 'sheenColorMap', 'transmissionMap',
    'thicknessMap',
  ];

  const isVisible = (obj) => {
    for (let p = obj; p && p !== car.parent; p = p.parent) if (p.visible === false) return false;
    return true;
  };

  // 3x3 inverse-transpose for normals.
  const normalTransform = (m) => {
    const e = m.elements;
    const a00 = e[0], a01 = e[4], a02 = e[8];
    const a10 = e[1], a11 = e[5], a12 = e[9];
    const a20 = e[2], a21 = e[6], a22 = e[10];
    const b01 = a22 * a11 - a12 * a21;
    const b11 = -a22 * a10 + a12 * a20;
    const b21 = a21 * a10 - a11 * a20;
    let det = a00 * b01 + a01 * b11 + a02 * b21;
    if (Math.abs(det) < 1e-12) return [1,0,0,0,1,0,0,0,1];
    det = 1 / det;
    // inverse-transpose = cofactor matrix / det
    return [
      b01 * det,
      (-a22 * a01 + a02 * a21) * det,
      (a12 * a01 - a02 * a11) * det,
      b11 * det,
      (a22 * a00 - a02 * a20) * det,
      (-a12 * a00 + a02 * a10) * det,
      b21 * det,
      (-a21 * a00 + a01 * a20) * det,
      (a11 * a00 - a01 * a10) * det,
    ];
  };

  const buckets = new Map();
  const materialList = [];
  const materialByUuid = new Map();
  const textures = new Map();
  const textureRefs = new Map();
  const skippedTextures = [];

  const blobToBase64 = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

  async function registerTexture(tex, maxSize) {
    if (!tex) return null;
    const img = (tex.source && tex.source.data) || tex.image;
    if (!img || !(img.width || img.videoWidth)) {
      skippedTextures.push({ name: tex.name || '', reason: 'no drawable image', dataType: img && img.constructor && img.constructor.name });
      return null;
    }
    const srcW = img.width || img.videoWidth;
    const srcH = img.height || img.videoHeight;
    const scale = Math.min(1, maxSize / Math.max(srcW, srcH));
    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));
    const sourceKey = (tex.source && tex.source.uuid) || tex.uuid || (img.src || '') + w + 'x' + h;
    const imageKey = `${sourceKey}@${w}x${h}`;
    let imageRec = textures.get(imageKey);
    if (!imageRec) {
      try {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/webp', 0.88));
        if (!blob) throw new Error('toBlob failed');
        const file = `textures/tex-${String(textures.size + 1).padStart(3, '0')}.webp`;
        imageRec = { file, base64: await blobToBase64(blob), width: w, height: h, sourceWidth: srcW, sourceHeight: srcH };
        textures.set(imageKey, imageRec);
      } catch (e) {
        skippedTextures.push({ name: tex.name || '', reason: 'encode failed: ' + e.message, dataType: img.constructor && img.constructor.name });
        return null;
      }
    }
    // Texture transform part of the reference.
    const refKey = `${imageKey}|${tex.channel||0}|${tex.wrapS}|${tex.wrapT}|${tex.repeat?tex.repeat.toArray().join(','):''}|${tex.offset?tex.offset.toArray().join(','):''}|${tex.rotation||0}|${tex.colorSpace||''}|${tex.flipY}`;
    let ref = textureRefs.get(refKey);
    if (!ref) {
      ref = {
        id: textureRefs.size,
        imageKey,
        file: imageRec.file,
        channel: tex.channel || 0,
        wrapS: tex.wrapS, wrapT: tex.wrapT,
        repeat: tex.repeat ? tex.repeat.toArray() : [1, 1],
        offset: tex.offset ? tex.offset.toArray() : [0, 0],
        rotation: tex.rotation || 0,
        colorSpace: tex.colorSpace || '',
        flipY: tex.flipY !== false,
      };
      textureRefs.set(refKey, ref);
    }
    return ref;
  }

  async function registerMaterial(mat) {
    if (!mat.isMaterial) return null;
    if (materialByUuid.has(mat.uuid)) return materialByUuid.get(mat.uuid);
    const rec = {
      name: mat.name || '',
      type: mat.type,
      isPaint: /^车身色/.test(mat.name || ''),
      color: mat.color ? '#' + mat.color.getHexString() : '#ffffff',
      metalness: mat.metalness,
      roughness: mat.roughness,
      clearcoat: mat.clearcoat,
      clearcoatRoughness: mat.clearcoatRoughness,
      ior: mat.ior,
      reflectivity: mat.reflectivity,
      specularIntensity: mat.specularIntensity,
      specularColor: mat.specularColor ? '#' + mat.specularColor.getHexString() : undefined,
      opacity: mat.opacity,
      transparent: mat.transparent,
      alphaTest: mat.alphaTest,
      depthWrite: mat.depthWrite,
      side: mat.side,
      emissive: mat.emissive ? '#' + mat.emissive.getHexString() : undefined,
      emissiveIntensity: mat.emissiveIntensity,
      envMapIntensity: mat.envMapIntensity,
      aoMapIntensity: mat.aoMapIntensity,
      lightMapIntensity: mat.lightMapIntensity,
      normalScale: mat.normalScale ? mat.normalScale.toArray() : undefined,
      transmission: mat.transmission,
      thickness: mat.thickness,
      attenuationColor: mat.attenuationColor ? '#' + mat.attenuationColor.getHexString() : undefined,
      attenuationDistance: mat.attenuationDistance,
      sheen: mat.sheen,
      sheenColor: mat.sheenColor ? '#' + mat.sheenColor.getHexString() : undefined,
      sheenRoughness: mat.sheenRoughness,
      iridescence: mat.iridescence,
      iridescenceIOR: mat.iridescenceIOR,
      anisotropy: mat.anisotropy,
      maps: {},
    };
    for (const slot of TEX_SLOTS) {
      if (mat[slot] && mat[slot].isTexture) {
        const maxSize = (slot === 'normalMap') ? 1024 : 1024;
        const ref = await registerTexture(mat[slot], maxSize);
        if (ref) rec.maps[slot] = ref.id;
      }
    }
    const idx = materialList.length;
    materialList.push(rec);
    materialByUuid.set(mat.uuid, idx);
    return idx;
  }

  function getBucket(material) {
    let b = buckets.get(material.uuid);
    if (!b) {
      b = { material, positions: [], normals: [], uvs: [], uv1s: [], indices: [], vertexCount: 0, indexCount: 0, sourceMeshes: 0 };
      buckets.set(material.uuid, b);
    }
    return b;
  }

  let visibleMeshes = 0;
  let hiddenMeshes = 0;
  let skippedGroups = 0;
  let skippedFarTriangles = 0;
  const sourceMeshNames = [];

  car.traverse((mesh) => {
    if (!mesh.isMesh) return;
    if (!isVisible(mesh)) { hiddenMeshes++; return; }
    visibleMeshes++;
    const geo = mesh.geometry;
    const posAttr = geo.getAttribute('position');
    if (!posAttr) return;
    const nrmAttr = geo.getAttribute('normal');
    const uvAttr = geo.getAttribute('uv');
    const uv1Attr = geo.getAttribute('uv1');
    const idxAttr = geo.index;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const nmat = normalTransform(mesh.matrixWorld);
    const m = mesh.matrixWorld.elements;

    const ranges = [];
    if (Array.isArray(mesh.material) && geo.groups && geo.groups.length) {
      for (const g of geo.groups) {
        ranges.push({ start: g.start, count: g.count, mat: mats[g.materialIndex] || mats[0] });
      }
    } else {
      ranges.push({ start: 0, count: idxAttr ? idxAttr.count : posAttr.count, mat: mats[0] });
    }

    for (const range of ranges) {
      if (!range.mat || !range.mat.isMaterial) { skippedGroups++; continue; }
      if (range.count <= 0) continue;
      const usageStart = range.start;
      const usageCount = Math.min(range.count, (idxAttr ? idxAttr.count : posAttr.count) - usageStart);
      // Only handle triangle lists.
      const triCount = Math.floor(usageCount / 3);
      if (!triCount) continue;
      const bucket = getBucket(range.mat);
      const localMap = new Map();
      const baseVertex = bucket.positions.length / 3;
      const appendVertex = (vi) => {
        if (localMap.has(vi)) return baseVertex + localMap.get(vi);
        const nx = localMap.size;
        localMap.set(vi, nx);
        const px = posAttr.getX(vi), py = posAttr.getY(vi), pz = posAttr.getZ(vi);
        bucket.positions.push(
          m[0]*px + m[4]*py + m[8]*pz + m[12],
          m[1]*px + m[5]*py + m[9]*pz + m[13],
          m[2]*px + m[6]*py + m[10]*pz + m[14],
        );
        if (nrmAttr) {
          const a = nrmAttr.getX(vi), b = nrmAttr.getY(vi), c = nrmAttr.getZ(vi);
          let nxv = nmat[0]*a + nmat[1]*b + nmat[2]*c;
          let nyv = nmat[3]*a + nmat[4]*b + nmat[5]*c;
          let nzv = nmat[6]*a + nmat[7]*b + nmat[8]*c;
          const len = Math.hypot(nxv, nyv, nzv) || 1;
          bucket.normals.push(nxv/len, nyv/len, nzv/len);
        } else bucket.normals.push(0, 1, 0);
        if (uvAttr) bucket.uvs.push(uvAttr.getX(vi), uvAttr.getY(vi));
        else bucket.uvs.push(0, 0);
        if (uv1Attr) bucket.uv1s.push(uv1Attr.getX(vi), uv1Attr.getY(vi));
        else bucket.uv1s.push(0, 0);
        return baseVertex + nx;
      };
      // The official loader parks unused trim pieces at y/z = -100000/-200000/-300000.
      // Drop triangles outside the physical showroom car envelope before packing.
      const transformed = (vi) => {
        const px = posAttr.getX(vi), py = posAttr.getY(vi), pz = posAttr.getZ(vi);
        return [
          m[0]*px + m[4]*py + m[8]*pz + m[12],
          m[1]*px + m[5]*py + m[9]*pz + m[13],
          m[2]*px + m[6]*py + m[10]*pz + m[14],
        ];
      };
      const inEnvelope = (p) => p[0] > -2.7 && p[0] < 2.7 && p[1] > -0.2 && p[1] < 2.2 && p[2] > -1.3 && p[2] < 1.3;
      for (let t = 0; t < triCount; t++) {
        const vi0 = idxAttr ? idxAttr.getX(usageStart + t * 3) : (usageStart + t * 3);
        const vi1 = idxAttr ? idxAttr.getX(usageStart + t * 3 + 1) : (usageStart + t * 3 + 1);
        const vi2 = idxAttr ? idxAttr.getX(usageStart + t * 3 + 2) : (usageStart + t * 3 + 2);
        if (!inEnvelope(transformed(vi0)) || !inEnvelope(transformed(vi1)) || !inEnvelope(transformed(vi2))) {
          skippedFarTriangles++;
          continue;
        }
        bucket.indices.push(appendVertex(vi0), appendVertex(vi1), appendVertex(vi2));
      }
      bucket.sourceMeshes++;
    }
    if (sourceMeshNames.length < 600) sourceMeshNames.push(mesh.name);
  });

  // Recompute exact per-bucket vertex counts (local maps reset per mesh range).
  const bucketList = [];
  for (const b of buckets.values()) {
    b.vertexCount = b.positions.length / 3;
    b.indexCount = b.indices.length;
    bucketList.push(b);
  }

  // Register materials after buckets are finalized.
  for (const b of bucketList) await registerMaterial(b.material);

  // Pack buffers: float32 positions, normals, uv, uv1; uint32 indices.
  const chunks = [];
  let offset = 0;
  const addChunk = (typed) => {
    const bytes = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength);
    const padded = new Uint8Array(Math.ceil(bytes.byteLength / 4) * 4);
    padded.set(bytes);
    const at = offset;
    chunks.push(padded);
    offset += padded.byteLength;
    return at;
  };
  const meshes = [];
  const materialUseStats = {};
  for (const b of bucketList) {
    const positions = new Float32Array(b.positions);
    const normals = new Float32Array(b.normals);
    const uvs = new Float32Array(b.uvs);
    const uv1s = new Float32Array(b.uv1s);
    const indices = new Uint32Array(b.indices);
    const matIdx = materialByUuid.get(b.material.uuid);
    materialUseStats[matIdx] = (materialUseStats[matIdx] || 0) + 1;
    let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
    for (let i=0;i<positions.length;i+=3) {
      const x=positions[i], y=positions[i+1], z=positions[i+2];
      if(x<minX)minX=x; if(y<minY)minY=y; if(z<minZ)minZ=z;
      if(x>maxX)maxX=x; if(y>maxY)maxY=y; if(z>maxZ)maxZ=z;
    }
    meshes.push({
      name: b.material.name || `material-${matIdx}`,
      material: matIdx,
      start: addChunk(positions) / 4,
      normalStart: addChunk(normals) / 4,
      uvStart: addChunk(uvs) / 4,
      uv1Start: addChunk(uv1s) / 4,
      indexStart: addChunk(indices) / 4,
      vertexCount: b.vertexCount,
      indexCount: b.indexCount,
      triangleCount: b.indexCount / 3,
      sourceMeshes: b.sourceMeshes,
      bounds: { min: [minX,minY,minZ], max: [maxX,maxY,maxZ] },
    });
  }

  // Texture manifest: one image file may back several material references.
  const images = [];
  const imageIndex = new Map();
  for (const [key, rec] of textures) {
    imageIndex.set(key, images.length);
    images.push({ key, file: rec.file, width: rec.width, height: rec.height, sourceWidth: rec.sourceWidth, sourceHeight: rec.sourceHeight });
  }
  const textureManifest = [];
  for (const [key, ref] of textureRefs) {
    textureManifest.push({
      id: ref.id, image: imageIndex.get(ref.imageKey), channel: ref.channel,
      wrapS: ref.wrapS, wrapT: ref.wrapT, repeat: ref.repeat, offset: ref.offset,
      rotation: ref.rotation, colorSpace: ref.colorSpace, flipY: ref.flipY,
    });
  }

  const binBlob = new Blob(chunks, { type: 'application/octet-stream' });
  const binBase64 = await blobToBase64(binBlob);
  const json = {
    meta: {
      title: 'Xiaomi YU7 GT — official configurator showroom model',
      source: 'https://www.xiaomiev.com/configurator/select-version?goodsId=500015457',
      extractedAt: new Date().toISOString(),
      modelVersion: '26.0.02',
      note: 'Extracted from the public Xiaomi EV configurator for this non-commercial fan concept. All vehicle design rights belong to Xiaomi.',
      visibleMeshes, hiddenMeshes,
    },
    bounds: bucketList.reduce((acc, b) => {
      const p = b.positions;
      for (let i=0;i<p.length;i+=3) {
        acc.min[0]=Math.min(acc.min[0],p[i]); acc.min[1]=Math.min(acc.min[1],p[i+1]); acc.min[2]=Math.min(acc.min[2],p[i+2]);
        acc.max[0]=Math.max(acc.max[0],p[i]); acc.max[1]=Math.max(acc.max[1],p[i+1]); acc.max[2]=Math.max(acc.max[2],p[i+2]);
      }
      return acc;
    }, { min: [Infinity,Infinity,Infinity], max: [-Infinity,-Infinity,-Infinity] }),
    materials: materialList,
    images,
    textures: textureManifest,
    meshes,
    bufferBytes: offset,
    stats: { visibleMeshes, hiddenMeshes, buckets: bucketList.length, materials: materialList.length, images: images.length, textureRefs: textureManifest.length, skippedFarTriangles, triangleCount: meshes.reduce((s,m)=>s+m.triangleCount,0), vertexCount: meshes.reduce((s,m)=>s+m.vertexCount,0) },
    logs,
    skippedTextures,
    sourceMeshNames,
  };

  return {
    json: JSON.stringify(json),
    binBase64,
    images: images.map((im) => ({ file: im.file, base64: textures.get(im.key).base64 })),
  };
});

if (result.json) {
  fs.writeFileSync(path.join(OUT, 'yu7-model.json'), result.json);
}
if (result.binBase64) fs.writeFileSync(path.join(OUT, 'yu7-geometry.bin'), Buffer.from(result.binBase64, 'base64'));
for (const im of result.images || []) fs.writeFileSync(path.join(OUT, im.file), Buffer.from(im.base64, 'base64'));
const manifest = JSON.parse(result.json);
console.log('STATS', JSON.stringify(manifest.stats));
console.log('BOUNDS', JSON.stringify(manifest.bounds));
console.log('SKIPPED TEXTURES', JSON.stringify(manifest.skippedTextures.slice(0, 12)), 'count', manifest.skippedTextures.length);
console.log('PAINT', manifest.materials.filter(m => m.isPaint).map(m => ({name:m.name,color:m.color,metalness:m.metalness,roughness:m.roughness,clearcoat:m.clearcoat,maps:m.maps})));
console.log('TOP MATERIALS', manifest.materials.map((m,i)=>({i,name:m.name,tris:0,meshes:manifest.meshes.filter(x=>x.material===i).length,maps:Object.keys(m.maps)})).filter(x=>x.meshes).sort((a,b)=>b.meshes-a.meshes).slice(0,25));
await browser.close();
