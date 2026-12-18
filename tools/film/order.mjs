import { VEHICLES } from '../../src/palette.js';
import { christmasCount, purchaseLabel } from '../../src/logic.js';

export function order(fields, now = new Date()) {
  if (fields.length !== 4 || fields.some((field) => !String(field ?? '').trim())) {
    throw Error('每行依次填写车型、车漆、昵称、提车时间');
  }
  const [car, color, nickname, date] = fields.map((x) => x.trim());
  const compact = (text) => text.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  const modelId = compact(car)
    .replace(/^(小米汽车|小米|xiaomi)/, '')
    .replace(/^(澎程|skynomad)?(n70|n90)(max)?$/, '$2')
    .replace(/^yu7gt$/, 'yu7');
  if (!Object.hasOwn(VEHICLES, modelId)) throw Error(`不支持车型「${car}」，可选 ${Object.values(VEHICLES).map(v => v.name).join('、')}`);
  const vehicle = VEHICLES[modelId];
  const paint = vehicle.paints.find((p) =>
    [p.name, p.id, p.en].some(
      (alias) => compact(alias).replace(/色$/, '') === compact(color).replace(/色$/, ''),
    ),
  );
  if (!paint)
    throw Error(`${vehicle.name} 没有「${color}」，可选 ${vehicle.paints.map((p) => p.name).join('、')}`);
  const match = compact(date).match(/^(\d{4})[./年-](\d{1,2})(?:[./月-](\d{1,2})日?|月)?$/);
  if (!match || +match[2] < 1 || +match[2] > 12)
    throw Error(`提车时间「${date}」无效，请填写年月或年月日`);
  const year = +match[1],
    month = +match[2],
    day = match[3] === undefined ? null : +match[3];
  if (day !== null && (day < 1 || day > new Date(year, month, 0).getDate()))
    throw Error(`提车日期「${date}」不存在`);
  if (year * 12 + month < vehicle.year * 12 + vehicle.month)
    throw Error(`${vehicle.name} 的提车时间从 ${vehicle.year} 年 ${vehicle.month} 月起`);
  if (year * 12 + month > now.getFullYear() * 12 + now.getMonth() + 1) throw Error('提车时间晚于当前月份');
  if (day !== null && new Date(year, month - 1, day) > now) throw Error('提车时间晚于今天');
  if (/[\x00-\x1f\x7f]/u.test(nickname)) throw Error('昵称含有控制字符');
  const count = christmasCount(year, now);
  const ordinal = '零一二三四五六七八九十'[count] ?? String(count);
  const title = `我们的第${ordinal}个圣诞节`;
  return {
    modelId,
    model: vehicle.name,
    paintId: paint.id,
    paintName: paint.id === 'titanium' ? '钛金属' : paint.name,
    nickname,
    year,
    month,
    date: purchaseLabel(year, month, 'dot') + (day === null ? '' : '.' + String(day).padStart(2, '0')),
    christmasYear: now.getFullYear(),
    count,
    title,
  };
}
export function orders(text, now = new Date()) {
  const list = [],
    errors = [];
  for (const [i, raw] of text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const sep = ['\t', '｜', '|', '，', ',', '、'].find((s) => line.includes(s));
    const fields = (sep ? line.split(sep) : line.replace(/^(N[79]0)\s+Max\s+/i, '$1Max ').split(/\s+/)).map((s) => s.trim());
    if (fields.join('|') === '车型|车漆|昵称|提车时间') continue;
    try {
      list.push(order(fields, now));
    } catch (err) {
      errors.push(`第 ${i + 1} 行 ${err.message}`);
    }
  }
  if (!list.length && !errors.length) errors.push('名单为空，请在表头下添加定制信息');
  return { list, errors };
}
export const safeName = (text) => text.replace(/[\\/:*?"<>|]/gu, '_').replace(/^\.+/u, '_');
