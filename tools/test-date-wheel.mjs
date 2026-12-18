/**
 * V11 regression: the purchase-date control is now a two-column scroll wheel.
 * Checks opening, scroll-snap settlement, confirmation, focus return, Escape and
 * that the hidden native selects still receive the chosen values.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({
  headless: true, executablePath: CHROME,
  args: ['--use-angle=metal', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
});
const sleep = (page, ms) => page.waitForTimeout(ms);
async function waitFor(page, fn, timeout = 10000, step = 40, arg = undefined) {
  const end = Date.now() + timeout; let last;
  while (Date.now() < end) {
    last = await page.evaluate(fn, arg);
    if (last) return last;
    await sleep(page, step);
  }
  throw new Error(`waitFor timeout: ${JSON.stringify(last)}`);
}
async function scrollWheel(page, kind, value) {
  await page.evaluate(({ kind, value }) => {
    const wheel = document.querySelector(kind === 'year' ? '#yearWheel' : '#monthWheel');
    const index = [...wheel.children].findIndex((o) => Number(o.dataset.value) === value);
    if (index < 0) throw new Error(`missing wheel option ${kind} ${value}`);
    wheel.scrollTop = index * 44;
  }, { kind, value });
  await waitFor(page, ({ kind, value }) => {
    const wheel = document.querySelector(kind === 'year' ? '#yearWheel' : '#monthWheel');
    const chosen = wheel.querySelector('[aria-selected="true"]');
    return chosen && Number(chosen.dataset.value) === value;
  }, 2000, 30, { kind, value });
  await sleep(page, 180);
}

try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://127.0.0.1:5180/?reset=1', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(page, 1100);

  await page.locator('#personalize summary').click();
  assert.equal(await page.locator('#dateTrigger').isVisible(), true, 'date trigger is visible');
  assert.equal(await page.locator('#datePicker').isHidden(), true, 'date picker starts hidden');
  assert.match(await page.locator('#dateTriggerValue').innerText(), /选择购车年月/);
  assert.equal(await page.locator('#yearSelect').isDisabled(), false);
  assert.equal(await page.locator('#monthSelect').isDisabled(), true, 'month native select waits for year');

  await page.locator('#dateTrigger').click();
  await waitFor(page, () => !document.getElementById('datePicker').hidden, 2000);
  assert.equal(await page.locator('#dateSheet').getAttribute('role'), 'dialog');
  assert.equal(await page.locator('#dateSheet').getAttribute('aria-modal'), 'true');
  assert.equal(await page.locator('#dateTrigger').getAttribute('aria-expanded'), 'true');
  assert.equal(await page.locator('#yearWheel').getAttribute('role'), 'listbox');
  assert.equal(await page.locator('#monthWheel').getAttribute('role'), 'listbox');
  await waitFor(page, () => document.activeElement?.id === 'yearWheel', 1500);

  const years = await page.evaluate(() => [...document.querySelectorAll('#yearWheel .date-wheel-option')].map((o) => Number(o.dataset.value)));
  assert.ok(years.includes(2025) && years[0] === new Date().getFullYear(), 'years run from the current year down to launch');

  // Scroll the year to 2025: months rebuild for the launch-year range.
  await scrollWheel(page, 'year', 2025);
  const months2025 = await page.evaluate(() => [...document.querySelectorAll('#monthWheel .date-wheel-option')].map((o) => Number(o.dataset.value)));
  assert.deepEqual(months2025, [6, 7, 8, 9, 10, 11, 12], '2025 only allows June → December');
  assert.match(await page.locator('#datePickerEcho').innerText(), /2025 年.*第 2 个圣诞节/);
  assert.equal(await page.locator('#yearSelect').inputValue(), '', 'draft does not commit before 确定');

  await scrollWheel(page, 'month', 11);
  assert.match(await page.locator('#datePickerEcho').innerText(), /2025 年 11 月.*第 2 个圣诞节/);
  const selectedId = await page.locator('#monthWheel').getAttribute('aria-activedescendant');
  assert.equal(selectedId, 'date-month-11', 'aria-activedescendant follows the centred option');

  await page.locator('#datePickerConfirm').click();
  await waitFor(page, () => document.getElementById('datePicker').hidden, 2000);
  assert.equal(await page.locator('#yearSelect').inputValue(), '2025');
  assert.equal(await page.locator('#monthSelect').inputValue(), '11');
  assert.equal(await page.locator('#ctaSlot').isVisible(), true, 'CTA appears after confirming');
  assert.match(await page.locator('#dateHint').innerText(), /第 2 个圣诞节/);
  assert.match(await page.locator('#dateTriggerValue').innerText(), /2025[\s\S]*11/);
  assert.equal(await page.locator('#dateTrigger').getAttribute('aria-expanded'), 'false');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'dateTrigger', 'focus returns to the trigger');

  // Re-opening centres the saved year / month and focuses the wheel.
  await page.locator('#dateTrigger').click();
  await waitFor(page, () => !document.getElementById('datePicker').hidden, 2000);
  await sleep(page, 200);
  const reopened = await page.evaluate(() => {
    const y = document.getElementById('yearWheel');
    const m = document.getElementById('monthWheel');
    return {
      yearTop: y.scrollTop, monthTop: m.scrollTop,
      selected: [...y.querySelectorAll('[aria-selected="true"]'), ...m.querySelectorAll('[aria-selected="true"]')].map((o) => o.dataset.value),
      focus: document.activeElement?.id,
    };
  });
  assert.deepEqual(reopened.selected, ['2025', '11']);
  assert.ok(reopened.yearTop >= 44 && reopened.yearTop <= 46, 'saved year row is centred');
  assert.ok(reopened.monthTop >= 220 && reopened.monthTop <= 222, 'saved month row is centred');
  assert.equal(reopened.focus, 'yearWheel');

  // Keyboard wheel: ArrowUp moves to 2026 but Escape discards the draft.
  await page.keyboard.press('ArrowUp');
  await waitFor(page, () => document.querySelector('#yearWheel [aria-selected="true"]')?.dataset.value === '2026', 1500);
  assert.match(await page.locator('#datePickerEcho').innerText(), /2026 年 11 月/);
  await page.keyboard.press('Escape');
  await waitFor(page, () => document.getElementById('datePicker').hidden, 1500);
  assert.equal(await page.locator('#yearSelect').inputValue(), '2025', 'Escape keeps the committed date');
  assert.equal(await page.locator('#monthSelect').inputValue(), '11');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'dateTrigger');

  // The backdrop also closes without committing.
  await page.locator('#dateTrigger').click();
  await waitFor(page, () => !document.getElementById('datePicker').hidden, 1500);
  await page.locator('#datePickerBackdrop').dispatchEvent('click');
  await waitFor(page, () => document.getElementById('datePicker').hidden, 1500);
  assert.equal(await page.locator('#yearSelect').inputValue(), '2025');

  assert.equal(errors.length, 0, 'no page errors');
  console.log('✓ date-wheel test passed: dialog, scroll-snap year/month, confirm, reopen, keyboard, escape, backdrop');
  await ctx.close();
} finally {
  await browser.close().catch(() => {});
}
