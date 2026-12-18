/**
 * Build the upload-ready static-site ZIP (index.html at the archive root).
 *
 * Why not the single HTML? Some deployment gates reject any single inline
 * script/style tag larger than 16 MiB. This build keeps JS/CSS as external
 * hashed files under assets/, uses relative URLs so it also works in a
 * sub-directory, and stores the quantized + gzipped showroom mesh separately.
 *
 *   npm run build:zip
 *   → yu7-christmas-website.zip
 */
import { execFile } from 'node:child_process';
import { readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { build } from 'vite';

const execFileAsync = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tempDir = path.join(root, '.zip-build');
const zipFile = path.join(root, 'yu7-christmas-website.zip');
const HTML_TAG_LIMIT = 16 * 1024 * 1024;

function formatBytes(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

async function walk(directory) {
  const entries = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) entries.push(...await walk(fullPath));
    else entries.push(fullPath);
  }
  return entries;
}

async function main() {
  await rm(tempDir, { recursive: true, force: true });
  await rm(zipFile, { force: true });

  await build({
    root,
    base: './',
    logLevel: 'warn',
    build: {
      outDir: tempDir,
      emptyOutDir: true,
      target: 'es2022',
      minify: 'esbuild',
      chunkSizeWarningLimit: 1600,
      rollupOptions: { output: { inlineDynamicImports: false } },
    },
  });

  // Match the upload example exactly: only index.html + assets/ at the root.
  // Fold fonts and the favicon into assets/.
  const assetsDir = path.join(tempDir, 'assets');
  await rename(path.join(tempDir, 'fonts'), path.join(assetsDir, 'fonts'));
  await rename(path.join(tempDir, 'favicon.svg'), path.join(assetsDir, 'favicon.svg'));

  /* ── Relative, portable home link + pre-upload HTML sanity checks. ── */
  const htmlPath = path.join(tempDir, 'index.html');
  let html = await readFile(htmlPath, 'utf8');
  html = html.replace(/(<a class="brand" href=")\/(?=")/, '$1./');
  html = html.replaceAll('href="./fonts/', 'href="./assets/fonts/');
  html = html.replaceAll('href="./favicon.svg"', 'href="./assets/favicon.svg"');
  await writeFile(htmlPath, html);

  // Vite wrote font URLs relative to assets/ when it thought fonts/ was a
  // sibling; after folding them into assets/fonts they are CSS-local.
  let cssPatched = 0;
  for (const file of (await readdir(assetsDir)).filter((name) => name.endsWith('.css'))) {
    const cssPath = path.join(assetsDir, file);
    const css = await readFile(cssPath, 'utf8');
    const next = css.replaceAll('url(../fonts/', 'url(./fonts/');
    if (next !== css) cssPatched += 1;
    await writeFile(cssPath, next);
  }
  if (cssPatched !== 1) throw new Error(`Expected to rebase fonts in 1 stylesheet, patched ${cssPatched}`);

  const inlineTags = [...html.matchAll(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi)];
  const largestInlineTag = inlineTags.reduce((max, match) => Math.max(max, Buffer.byteLength(match[0])), 0);
  if (largestInlineTag > HTML_TAG_LIMIT) {
    throw new Error(`An inline tag is ${largestInlineTag} bytes, above the 16 MiB deploy limit`);
  }
  if (/(?:src|href)="\/(?!\/)/.test(html)) {
    throw new Error('An absolute root URL survived in index.html');
  }
  if (!/<script\b[^>]*\bsrc="\.\/assets\//.test(html)) throw new Error('Main bundle is not linked from the entry HTML');
  if (!/<link\b[^>]*\brel="stylesheet"[^>]*href="\.\/assets\//.test(html)) throw new Error('Stylesheet is not linked from the entry HTML');

  /* ── ZIP the contents, not the parent folder: index.html is the entry. ── */
  const files = await walk(tempDir);
  const uncompressedBytes = (await Promise.all(files.map((file) => stat(file)))).reduce((sum, item) => sum + item.size, 0);
  await execFileAsync('zip', ['-9', '-q', '-r', '-X', zipFile, '.'], { cwd: tempDir });
  const zipBytes = (await stat(zipFile)).size;

  console.log(`✓ Deploy ZIP: ${path.relative(root, zipFile)} (${formatBytes(zipBytes)})`);
  console.log(`  root entry: index.html (${formatBytes(Buffer.byteLength(html))}) · ${files.length} files · ${formatBytes(uncompressedBytes)} unpacked`);
  console.log(`  largest inline tag: ${largestInlineTag} bytes (limit ${HTML_TAG_LIMIT} bytes)`);
  console.log(`  top-level: ${(await readdir(tempDir)).sort().join(', ')}`);
}

try {
  await main();
} finally {
  await rm(tempDir, { recursive: true, force: true });
}
