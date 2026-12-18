import assert from 'node:assert/strict';
import { test } from 'node:test';
import { order, orders, safeName } from '../tools/film/order.mjs';
import { douyinCaption } from '../tools/film/deliver.mjs';
import { VEHICLES } from '../src/palette.js';
const now = new Date(2026, 11, 18);

test('抖音文案可整段复制，沿用成片标题、提车时间与车型车漆', () => {
  const p = order(['YU7', '钛金属', '憨憨韩', '2026.10'], now);
  const text = douyinCaption(p);
  assert.ok(text.includes('2026年10月') && text.includes(p.title));
  assert.ok(!text.includes(p.nickname));
  assert.match(text, /\n\n#小米YU7 #钛金属 #小米汽车 #圣诞节$/);
  const custom = douyinCaption({ ...p, model: 'YU7 Max', date: '2026.7.28' });
  assert.ok(custom.includes('2026年7月28日') && custom.includes('#小米YU7Max '));
});
test('SU7 抖音文案保留多次圣诞节的片名与模型署名', () => {
  const p = order(['SU7', '海湾蓝', '小满', '2024.06'], now);
  const text = douyinCaption(p, '模型署名');
  assert.match(text, /2024年6月.*我们的第三个圣诞节/);
  assert.ok(text.includes('#小米SU7 #海湾蓝'));
  assert.ok(text.endsWith('\n\n模型署名'));
});

test('单人定制和车型别名', () => {
  const data = order(['小米 YU7', '钛金属', '憨憨韩', '2026.10'], now);
  assert.equal(data.title, '我们的第一个圣诞节');
  assert.equal(data.paintId, 'titanium');
  assert.deepEqual(data, order(['YU7 GT', '钛金属色', '憨憨韩', '2026年10月'], now));
  assert.equal(order(['yu7', '车厘子红', '小满', '2025/6'], now).paintName, '车厘子红');
  assert.equal(order(['su7', '寒武岩灰', '山月', '2024-03'], now).title, '我们的第三个圣诞节');
  assert.equal(safeName('木/木:木'), '木_木_木');
});
test('四款车型的全部配色均能准确匹配', () => {
  for (const car of Object.values(VEHICLES))
    for (const paint of car.paints) {
      const data = order([car.name, paint.name, '车主', `${car.year}.${car.month}`], now);
      assert.equal(data.paintId, paint.id);
      assert.equal(data.modelId, car.id);
      assert.equal(data.count, 2026 - car.year + 1);
    }
});
test('澎程支持简写、Max 和批量名单，校验款型及发布月份', () => {
  const { list, errors } = orders('N70 Max 蝴蝶谷蓝 小满 2026.09\n小米澎程 N90 Max | 酒红 | 雪 | 2026.10\nN90 蝴蝶谷蓝 冬 2026.11', now);
  assert.deepEqual(errors, []);
  assert.deepEqual(list.map(p => [p.model, p.paintName]), [['N70 Max', '蝴蝶谷蓝'], ['N90 Max', '酒红'], ['N90 Max', '蝴蝶谷蓝']]);
  assert.throws(() => order(['N70', '酒红', '小满', '2026.09'], now));
  assert.throws(() => order(['N90 Max 探索版', '远山青', '小满', '2026.10'], now));
  assert.throws(() => order(['N90', '蝴蝶谷蓝', '冬', '2026.08'], now));
});
test('错误资料不替换为默认车型或配色', () => {
  for (const row of [
    'SU7 钛金属 测试 2025.11',
    'YU7 海湾蓝 测试 2025.11',
    'YU7 钛金属 测试 2025.05',
    'YU7 钛金属 测试 2026.13',
    'SU7 海湾蓝 测试 2027.01',
    'SU7 海湾蓝 测试 2024.02',
    '未知 钛金属 测试 2026.01',
  ])
    assert.throws(() => order(row.split(' '), now));
});
test('混合名单按顺序处理，保留昵称空格，逐行报告错误', () => {
  const { list, errors } = orders(
    '\uFEFF车型 | 车漆 | 昵称 | 提车时间\r\n# 示例\nYU7｜钛金属｜小 韩｜2026.10\nSU7，海湾蓝，夏夏，2024年7月\n错误行\nYU7\t宝石绿\t小齐\t2025.08',
    now,
  );
  assert.deepEqual(
    list.map((x) => x.nickname),
    ['小 韩', '夏夏', '小齐'],
  );
  assert.equal(errors.length, 1);
  assert.match(errors[0], /第 5 行/);
  assert.equal(list[1].date, '2024.07');
});
