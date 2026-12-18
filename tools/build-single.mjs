/**
 * Build a genuinely self-contained YU7 Christmas page.
 *
 * The regular Vite build ships /assets, /fonts and /model as separate files.
 * This build bundles JS + CSS, inlines the fonts / favicon, and embeds the
 * showroom model (metadata, textures, geometry) into the HTML itself. The
 * resulting yu7-christmas.html can be opened from disk or hosted alone.
 *
 *   npm run build:single
 */
import { existsSync } from 'node:fs';
import { readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, createLogger } from 'vite';
import sharp from 'sharp';
import { VEHICLES } from '../src/palette.js';
import { packGeometry } from './optimize-geometry.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tempDir = path.join(root, '.single-build');
const outputFile = path.join(root, 'yu7-christmas.html');
const modelDir = path.join(root, 'public', 'model');

function formatBytes(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function escapeInlineScript(source) {
  if (/<!--/.test(source)) throw new Error('Unexpected HTML comment opener in the app bundle');
  return source.replace(/<\/script/gi, '<\\/script');
}

function imageMime(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.webp') return 'image/webp';
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  throw new Error(`Unsupported model texture type: ${file}`);
}

// The stage always hides YU7's interior. Omit those triangles and their private
// textures from file:// builds while retaining every exterior mesh at full detail.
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

async function buildHtml() {
  await rm(tempDir, { recursive: true, force: true });
  const logger = createLogger('warn');
  const warn = logger.warn.bind(logger);
  const warnOnce = logger.warnOnce.bind(logger);
  const isExpectedFontWarning = (message) =>
    message.includes('referenced in') && message.includes("didn't resolve at build time");
  // The CSS intentionally references /fonts/*, which the post-build pass
  // replaces with data URLs. Do not warn about those expected public paths.
  logger.warn = (message, options) => {
    if (!isExpectedFontWarning(message)) warn(message, options);
  };
  logger.warnOnce = (message, options) => {
    if (!isExpectedFontWarning(message)) warnOnce(message, options);
  };
  await build({
    configFile: false,
    root,
    base: './',
    publicDir: false,
    logLevel: 'warn',
    customLogger: logger,
    plugins: [{
      name: 'inline-postcards',
      enforce: 'pre',
      async load(id) {
        const file = id.split('?')[0];
        if (!file.startsWith(path.join(root, 'src', 'postcards') + path.sep) || !file.endsWith('.webp')) return;
        const image = await sharp(file).webp({ quality: 65, effort: 5 }).toBuffer();
        return `export default "data:image/webp;base64,${image.toString('base64')}"`;
      },
    }],
    build: {
      outDir: tempDir,
      emptyOutDir: true,
      target: 'es2022',
      minify: 'esbuild',
      chunkSizeWarningLimit: 1600,
      cssCodeSplit: false,
      assetsInlineLimit: Number.MAX_SAFE_INTEGER,
      modulePreload: { polyfill: false },
      sourcemap: false,
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  });

  const tempHtmlPath = path.join(tempDir, 'index.html');
  let html = await readFile(tempHtmlPath, 'utf8');

  /* ── CSS → inline <style>, with every @font-face pointing at a data URL ── */
  const cssLink = html.match(/<link\b[^>]*\brel="stylesheet"[^>]*>/);
  if (!cssLink) throw new Error('Vite output has no stylesheet link');
  const cssHref = cssLink[0].match(/\bhref="([^"]+)"/)?.[1];
  if (!cssHref) throw new Error('Stylesheet link has no href');
  let css = await readFile(path.join(tempDir, cssHref), 'utf8');
  const fontCache = new Map();
  const fontUrl = /url\((['"]?)(\/?fonts\/[^'")\s]+)\1\)/g;
  const fontNames = new Set([...css.matchAll(fontUrl)].map((match) => match[2].replace(/^\/?fonts\//, '')));
  await Promise.all([...fontNames].map(async (name) => {
    const fontPath = path.join(root, 'public', 'fonts', name);
    if (!existsSync(fontPath)) throw new Error(`Missing font referenced by CSS: ${name}`);
    fontCache.set(name, (await readFile(fontPath)).toString('base64'));
  }));
  css = css.replace(fontUrl, (match, quote, rawName) => {
    const name = rawName.replace(/^\/?fonts\//, '');
    const base64 = fontCache.get(name);
    if (typeof base64 !== 'string') throw new Error(`Font was not inlined: ${name}`);
    return `url("data:font/woff2;base64,${base64}")`;
  });
  if (/\/fonts\//.test(css)) throw new Error('Unresolved /fonts/ reference in CSS');
  html = html.replace(cssLink[0], () => `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`);

  /* ── JS → one inline module (dynamic imports are folded in by Rollup) ── */
  const moduleScript = html.match(/<script\b[^>]*\btype="module"[^>]*><\/script>/);
  if (!moduleScript) throw new Error('Vite output has no module entry script');
  const jsPath = moduleScript[0].match(/\bsrc="([^"]+)"/)?.[1];
  if (!jsPath) throw new Error('Module entry script has no src');
  const appJs = escapeInlineScript(await readFile(path.join(tempDir, jsPath), 'utf8'));

  /* ── favicon + font preloads (preloads are pointless once fonts are inline) ── */
  const faviconBuffer = await readFile(path.join(root, 'public', 'favicon.svg'));
  html = html.replace(
    /<link\b[^>]*\brel="icon"[^>]*>/,
    `<link rel="icon" href="data:image/svg+xml;base64,${faviconBuffer.toString('base64')}" type="image/svg+xml" />`,
  );
  html = html.replace(/[ \t]*<link\b[^>]*\brel="preload"[^>]*>\r?\n?/g, '');

  /* ── model payload: quantized metadata + textures as data URLs, gzip geometry ── */
  const metaPath = path.join(modelDir, 'yu7-model.json');
  const binPath = path.join(modelDir, 'yu7-geometry.bin');
  const meta = JSON.parse(await readFile(metaPath, 'utf8'));
  const geometry = await readFile(binPath);
  if (geometry.length !== meta.bufferBytes) {
    throw new Error(`Model geometry is ${geometry.length} bytes, metadata expects ${meta.bufferBytes}`);
  }
  const bundles = [packGeometry(exteriorOnly(meta), geometry)];
  for (const id of Object.keys(VEHICLES).filter(id => id !== 'yu7')) {
    const model = JSON.parse(await readFile(path.join(modelDir, `${id}-model.json`), 'utf8'));
    if (model.modelId !== id) throw new Error(`Wrong model for ${id}`);
    bundles.push({ meta: model, gzip: await readFile(path.join(modelDir, model.geometryFile)) });
  }
  const payloads = [];
  for (const { meta: model, gzip } of bundles) {
    const id = model.modelId ?? 'yu7';
    for (const image of model.images) {
      const buffer = await readFile(path.join(modelDir, image.file));
      image.file = `data:${imageMime(image.file)};base64,${buffer.toString('base64')}`;
    }
    const metaJson = JSON.stringify(model).replace(/</g, '\\u003c');
    payloads.push(
      `<script id="${id}-model-meta" type="application/json">${metaJson}</script>`,
      `<script id="${id}-model-geometry" type="application/octet-stream" data-encoding="gzip-base64" data-bytes="${model.bufferBytes}">${gzip.toString('base64')}</script>`,
    );
  }
  const payload = payloads.join('\n    ');

  // Keep the brand link useful when the HTML is opened directly from disk.
  html = html.replace(/(<a class="brand" href=")\/(?=")/, `$1${path.basename(outputFile)}`);
  // Use a function replacer: the bundled JS contains `$&` / `$'` sequences,
  // which are magic substitution patterns in String.replace's string form.
  html = html.replace(
    moduleScript[0],
    () => `${payload}\n    <script type="module">${appJs}</script>`,
  );

  /* ── Final audit: nothing in the output may ask for a sibling file. ── */
  const markupOnly = html
    .replace(/<script id="[a-z0-9]+-model-(?:meta|geometry)"[\s\S]*?<\/script>/g, '')
    // Attribution links are only followed by explicit user navigation.
    .replace(/<a href="https:\/\/(?:sketchfab\.com|creativecommons\.org)\/[^"]+" target="_blank"/g, '<a')
    .replace(/<script type="module">[\s\S]*?<\/script>/, '')
    .replace(/<style>[\s\S]*?<\/style>/, '');
  const attributeUrls = [...markupOnly.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  const selfName = path.basename(outputFile);
  const forbidden = attributeUrls.filter((url) => !url.startsWith('#') && !url.startsWith('data:') && url !== selfName);
  if (forbidden.length) throw new Error(`Non-inline URL attributes remain: ${forbidden.join(', ')}`);
  if (/<link\b[^>]*\brel="(?:stylesheet|preload|modulepreload)"/.test(html)) {
    throw new Error('An external stylesheet/preload link survived inlining');
  }

  // A common deploy gate rejects any single inline script/style over 16 MiB.
  // Check the real tag sizes (base64 payload included), not just file totals.
  let largestTagBytes = 0;
  let largestTagName = '';
  for (const match of html.matchAll(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi)) {
    const bytes = Buffer.byteLength(match[0]);
    if (bytes > largestTagBytes) {
      largestTagBytes = bytes;
      largestTagName = match[1].toLowerCase();
    }
  }
  const tagLimit = 16 * 1024 * 1024;
  if (largestTagBytes > tagLimit) {
    throw new Error(`Largest inline ${largestTagName} tag is ${largestTagBytes} bytes, above the 16 MiB deploy limit`);
  }

  await writeFile(outputFile, html);
  return {
    htmlBytes: Buffer.byteLength(html),
    geometryBytes: bundles.reduce((n, b) => n + b.meta.sourceBufferBytes, 0),
    geometryQuantizedBytes: bundles.reduce((n, b) => n + b.meta.bufferBytes, 0),
    geometryGzipBytes: bundles.reduce((n, b) => n + b.gzip.length, 0),
    largestTagBytes,
    largestTagName,
    tagLimit,
    appJsBytes: Buffer.byteLength(appJs),
    cssBytes: Buffer.byteLength(css),
    fontCount: fontCache.size,
    imageCount: bundles.reduce((n, b) => n + b.meta.images.length, 0),
  };
}

try {
  const stats = await buildHtml();
  console.log(`✓ Single-file build: ${path.relative(root, outputFile)} (${formatBytes(stats.htmlBytes)})`);
  console.log(`  app JS ${formatBytes(stats.appJsBytes)} · CSS ${formatBytes(stats.cssBytes)} · ${stats.fontCount} fonts · ${stats.imageCount} textures`);
  console.log(`  model geometry ${formatBytes(stats.geometryBytes)} → quantized ${formatBytes(stats.geometryQuantizedBytes)} → gzip ${formatBytes(stats.geometryGzipBytes)} (embedded as base64)`);
  console.log(`  largest inline ${stats.largestTagName} tag: ${formatBytes(stats.largestTagBytes)} (${stats.largestTagBytes} bytes, limit ${stats.tagLimit})`);
} finally {
  await rm(tempDir, { recursive: true, force: true });
}
