import { FPS, FRAMES } from './timeline.js';
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const chrome = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
function encodeVideo(dest) {
  return spawn(
    'ffmpeg',
    [
      '-nostdin',
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'rawvideo',
      '-pixel_format',
      'rgba',
      '-video_size',
      '1920x1080',
      '-framerate',
      String(FPS),
      '-i',
      'pipe:0',
      '-vf',
      'scale=out_color_matrix=bt709:in_range=pc:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p,setsar=1',
      '-color_range',
      'tv',
      '-colorspace',
      'bt709',
      '-color_trc',
      'bt709',
      '-color_primaries',
      'bt709',
      '-c:v',
      'libx264',
      '-threads',
      '8',
      '-profile:v',
      'high',
      '-level:v',
      '4.2',
      '-preset',
      'medium',
      '-crf',
      '15',
      '-maxrate',
      '32M',
      '-bufsize',
      '48M',
      '-g',
      '120',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      dest,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  );
}
export async function render(profile, dir, mode) {
  const key = randomBytes(18).toString('hex');
  const prefix = `/film-${key}/`;
  const temp = await mkdtemp(join(tmpdir(), 'christmas-film-'));
  let frames = 0,
    browser,
    encoder,
    timeout,
    server,
    finished = false,
    childExit,
    videoExit;
  const start = Date.now();
  let resolve, reject;
  const promise = new Promise((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  const fail = (e) => reject(new Error(e));
  const rearm = () => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fail('渲染超过 90 秒无响应'), 90000);
  };
  const plugin = {
    name: 'christmas-film',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/src/scene/morph.js')) return;
      // The film makes one full turn to avoid a final-frame jump when the tree settles.
      return code.replace('(0.34 + 0.82 * h) * this.helix', '(1.0 + (h - 0.56) * (1.0 - ee)) * this.helix');
    },
    configureServer(vite) {
      vite.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith(prefix)) return next();
        const part = req.url.slice(prefix.length);
        if (part === 'order')
          return res
            .writeHead(200, { 'Content-Type': 'application/json' })
            .end(JSON.stringify({ profile, mode }));
        if (req.method !== 'POST') return res.writeHead(405).end();
        try {
          rearm();
          const chunks = [];
          for await (const block of req) chunks.push(block);
          const bytes = Buffer.concat(chunks);
          if (part === 'error') throw Error(bytes.toString());
          if (part === 'done') {
            if (mode === 'film' && frames !== FRAMES) throw Error('帧数不足');
            finished = true;
            res.writeHead(204).end();
            resolve(bytes.toString());
            return;
          } else if (part === 'poster' || part === 'portrait' || /^sample-\d+$/.test(part)) {
            await writeFile(join(dir, part + '.jpg'), bytes);
          } else if (encoder && part === `frame-${frames}` && bytes.length === 1920 * 1080 * 4) {
            if (!encoder.stdin.write(bytes)) await once(encoder.stdin, 'drain');
            frames++;
            if (frames === 30 || frames % 120 === 0)
              console.log(`  ${frames}/${FRAMES} 帧，已用 ${Math.round((Date.now() - start) / 1000)} 秒`);
          } else throw Error('帧次序或大小异常 ' + part);
          res.writeHead(204).end();
        } catch (e) {
          res.writeHead(500).end();
          reject(e);
        }
      });
    },
  };
  try {
    server = await createServer({
      root,
      configFile: false,
      plugins: [plugin],
      logLevel: 'error',
      server: { host: '127.0.0.1', port: 5193, strictPort: false, hmr: false, watch: null },
    });
    await server.listen();
    if (mode === 'film') {
      encoder = encodeVideo(join(dir, 'picture.mp4'));
      videoExit = once(encoder, 'close');
      videoExit.then(([code]) => {
        if (!finished || code) fail(`FFmpeg 异常退出 ${code}`);
      }, reject);
      encoder.stdin.on('error', reject);
    }
    const url = server.resolvedUrls.local[0] + 'tools/film/boot.html#' + key;
    browser = spawn(
      chrome,
      [
        '--headless=new',
        `--user-data-dir=${temp}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-background-networking',
        '--disable-extensions',
        '--use-angle=metal',
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--window-size=1920,1080',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        url,
      ],
      { stdio: 'ignore' },
    );
    childExit = once(browser, 'close');
    childExit.then(() => {
      if (!finished) fail('渲染浏览器提前退出');
    }, reject);
    rearm();
    const plate = await promise;
    console.log(`  默认车牌贴图 ${plate}`);
    if (encoder) {
      encoder.stdin.end();
      const [rc] = await videoExit;
      if (rc) throw Error(`视频编码失败 ${rc}`);
    }
  } finally {
    clearTimeout(timeout);
    if (encoder && !encoder.stdin.writableEnded) encoder.stdin.end();
    if (browser?.pid) {
      browser.kill('SIGTERM');
      await childExit.catch(() => {});
    }
    await server?.close();
    await rm(temp, { recursive: true, force: true, maxRetries: 3 });
  }
}
