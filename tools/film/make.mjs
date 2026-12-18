import { readFile, mkdtemp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { order, orders } from './order.mjs';
import { render } from './render.mjs';
import { deliver } from './deliver.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url));
async function main() {
  const args = process.argv.slice(2);
  const flag = (name) => {
    const i = args.indexOf(name);
    if (i < 0) return false;
    args.splice(i, 1);
    return true;
  };
  const preview = flag('--preview'),
    check = flag('--check');
  if (flag('--help')) {
    console.log(
      'node tools/film/make.mjs YU7 钛金属 憨憨韩 2026.10\nnode tools/film/make.mjs --batch [名单路径] [--check | --preview]',
    );
    return;
  }
  let list,
    errors = [];
  if (args[0] === '--batch' && args.length <= 2) {
    const file = args[1] || join(root, '视频定制', '定制名单.txt');
    ({ list, errors } = orders(await readFile(file, 'utf8')));
  } else if (args.length === 1) {
    ({ list, errors } = orders(args[0]));
  } else list = [order(args)];
  console.log(`有效 ${list.length} 项，待修改 ${errors.length} 项`);
  for (const issue of errors) console.error(issue);
  if (errors.length) process.exitCode = 1;
  for (const [i, p] of list.entries()) {
    console.log(
      `[${i + 1}/${list.length}] ${p.model} · ${p.paintName} · ${p.nickname} · ${p.date} · ${p.title}`,
    );
    if (check) continue;
    const work = join(root, '.work', 'exports');
    await mkdir(work, { recursive: true });
    const dir = await mkdtemp(join(work, 'film-'));
    try {
      await render(p, dir, 'cover');
      await render(p, dir, preview ? 'preview' : 'film');
      const target = await deliver(p, dir, join(root, preview ? '定制预览' : '抖音成片'), preview);
      console.log(`已保存到 ${target}`);
      await rm(dir, { recursive: true, force: true });
    } catch (err) {
      process.exitCode = 1;
      console.error(`「${p.nickname}」导出失败，${err.message}。工作文件保留在 ${dir}`);
    }
  }
}
main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
