import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, writeFile, mkdir, rename, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DURATION, FPS, FRAMES, samples, SCORE_START } from './timeline.js';
import { safeName } from './order.mjs';
const run = promisify(execFile);
const audio = fileURLToPath(new URL('./score.m4a', import.meta.url));
const prelude = fileURLToPath(new URL('./prelude.m4a', import.meta.url));
const modelCredits = fileURLToPath(new URL('../../public/model/su7-model.json', import.meta.url));
const ffmpeg = (args) =>
  run('ffmpeg', ['-y', '-nostdin', '-hide_banner', '-loglevel', 'error', '-xerror', ...args]);
async function probe(path) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', path]);
  return JSON.parse(stdout).streams;
}
async function credits(p) {
  if (p.modelId !== 'su7') return '';
  const { author, source, license } = JSON.parse(await readFile(modelCredits, 'utf8'));
  return `SU7 模型改编自 ${author} 的《SU7》，已调整尺寸、外观材质、灯光并制作粒子动画。\n${source}\nCC BY 4.0 ${license}`;
}
export function douyinCaption(p, source = '') {
  const [year, month, day] = p.date.split('.').map(Number);
  const date = `${year}年${month}月${day ? `${day}日` : ''}`;
  const modelTag = p.model.replace(/\s+/g, '');
  const text = [
    `今年的圣诞树，是我的 ${p.model} 变的 🎄`,
    `${date}把你开回家，转眼就是${p.title}。`,
    '圣诞愿望很简单，往后每一程，都平安到家。✨',
    '',
    `#小米${modelTag} #${p.paintName} #小米汽车 #圣诞节`,
  ];
  if (source) text.push('', source);
  return text.join('\n');
}
export async function deliver(p, dir, output, preview = false) {
  const id = `${Array.from(safeName(p.nickname)).slice(0, 42).join('')}_小米${p.model}_${p.paintName}_${p.date}`;
  const pack = join(dir, 'ready');
  await mkdir(pack, { recursive: true });
  const video = join(pack, `${id}_${p.title}.mp4`);
  const source = await credits(p);
  for (const [file, label, width, height] of [
    ['poster.jpg', '封面', 3840, 2160],
    ['portrait.jpg', '竖屏封面', 2160, 2880],
  ]) {
    const poster = join(pack, `${id}_${label}.jpg`);
    await copyFile(join(dir, file), poster);
    const [image] = await probe(poster);
    if (image.width !== width || image.height !== height) throw Error(`${label}尺寸异常`);
  }
  if (preview) {
    for (const [n, shot] of samples) {
      await copyFile(join(dir, `sample-${n}.jpg`), join(pack, `${n}_${shot}.jpg`));
    }
  } else {
    const comment = `小米 ${p.model} · ${p.paintName} · ${p.date} 提车｜非官方车主纪念短片`;
    await ffmpeg([
      '-i',
      join(dir, 'picture.mp4'),
      '-i',
      audio,
      '-i',
      prelude,
      '-filter_complex',
      `[1:a]adelay=${SCORE_START * 1000}:all=1[score];` +
        `[score][2:a]amix=inputs=2:duration=first:normalize=0,atrim=duration=${DURATION}[mix]`,
      '-map', '0:v:0',
      '-map', '[mix]',
      '-c:v', 'copy',
      '-c:a', 'aac', '-b:a', '288k', '-ar', '48000',
      '-map_metadata',
      '-1',
      '-metadata',
      `title=${p.title}`,
      '-metadata',
      `artist=${p.nickname}`,
      '-metadata',
      `comment=${source ? comment + '\n' + source : comment}`,
      '-movflags',
      '+faststart',
      video,
    ]);
    const [v, a] = await probe(video);
    if (
      v.codec_name !== 'h264' ||
      v.width !== 1920 ||
      v.height !== 1080 ||
      v.display_aspect_ratio !== '16:9' ||
      v.avg_frame_rate !== `${FPS}/1` ||
      Number(v.nb_frames) !== FRAMES ||
      Number(v.duration) !== DURATION ||
      a?.codec_name !== 'aac' ||
      a.channels !== 2 ||
      Number(a.duration) !== DURATION ||
      +a.start_time !== 0 ||
      +v.start_time !== 0
    )
      throw Error('成片规格或音画时长不符');
    await ffmpeg(['-i', video, '-map', '0:v', '-map', '0:a', '-f', 'null', '-']);
  }
  await writeFile(join(pack, `${id}_抖音文案.txt`), douyinCaption(p, source));
  if (source) await writeFile(join(pack, '发布时请保留模型署名.txt'), source + '\n');
  await mkdir(output, { recursive: true });
  // Reserve a fresh directory for each person, including repeat orders.
  let target;
  for (let i = 1; ; i++) {
    target = join(output, id + (i === 1 ? '' : `_${i}`));
    try {
      await mkdir(target);
      break;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
  }
  await rename(pack, target);
  return target;
}
