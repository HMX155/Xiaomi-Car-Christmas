import { PAINTS, DEFAULT_PAINT, getPaint, getVehicle } from './palette.js';

export const PROFILE_KEY = 'yu7-xmas-profile-v2';
export const SOUND_KEY = 'yu7-xmas-sound-v1';

/** Xiaomi YU7 launched on 26 June 2025; the purchase-month picker starts there. */
export const YU7_LAUNCH_YEAR = getVehicle().year;
export const YU7_LAUNCH_MONTH = getVehicle().month;

export function safeStorageGet(key) {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
export function safeStorageSet(key, value) {
  try { window.localStorage.setItem(key, value); return true; } catch { return false; }
}
export function safeStorageRemove(key) {
  try { window.localStorage.removeItem(key); } catch { /* storage unavailable */ }
}

export function sanitizeNickname(value) {
  return [...String(value ?? '').replace(/\s+/g, ' ').trim()].slice(0, 16).join('');
}

export function validateProfile(raw, now = new Date()) {
  if (!raw || typeof raw !== 'object') return null;
  const noDate = (raw.year == null || raw.year === '') && (raw.month == null || raw.month === '');
  const year = Number(raw.year);
  const month = Number(raw.month);
  const maxYear = now.getFullYear();
  // Legacy profiles predate the selector and belong to YU7.
  const { id: modelId, year: minYear } = getVehicle(raw.modelId);
  const paint = getPaint(raw.paintId, modelId).id;
  const profile = { modelId, nickname: sanitizeNickname(raw.nickname), paintId: paint };
  if (noDate) return raw.modelId === modelId ? { ...profile, year: null, month: null } : null;
  if (!Number.isInteger(year) || !Number.isInteger(month) || year < minYear || year > maxYear) return null;
  if (month < minMonthForYear(year, modelId) || month > maxMonthForYear(year, now)) return null;
  return { ...profile, year, month };
}

export function loadProfile(now = new Date()) {
  const raw = safeStorageGet(PROFILE_KEY);
  if (!raw) return null;
  try { return validateProfile(JSON.parse(raw), now); } catch { return null; }
}
export function saveProfile(profile) {
  return safeStorageSet(PROFILE_KEY, JSON.stringify(profile));
}
export function clearProfile() { safeStorageRemove(PROFILE_KEY); }

export function displayName(profile) {
  return profile.nickname ? profile.nickname : '主人';
}

/** Number of Christmases shared, counting the purchase year's Christmas as the first. */
export function christmasCount(purchaseYear, now = new Date()) {
  return Math.max(1, now.getFullYear() - Number(purchaseYear) + 1);
}

export function getYearOptions(now = new Date(), modelId = 'yu7') {
  const current = now.getFullYear();
  const years = [];
  const launch = getVehicle(modelId);
  for (let y = current; y >= launch.year; y--) years.push(y);
  return years;
}

/** The purchase picker includes the month each model was launched. */
export function minMonthForYear(year, modelId = 'yu7') {
  const launch = getVehicle(modelId);
  if (Number(year) < launch.year) return 99;
  return Number(year) === launch.year ? launch.month : 1;
}

export function maxMonthForYear(year, now = new Date()) {
  return Number(year) === now.getFullYear() ? now.getMonth() + 1 : 12;
}

export function purchaseLabel(year, month, style = 'short') {
  if (!year || !month) return '';
  if (style === 'dot') return `${year}.${String(month).padStart(2, '0')}`;
  return `${year} 年 ${month} 月`;
}

/** Days until the next 25 December (local midnight). */
export function daysUntilChristmas(now = new Date()) {
  const y = now.getFullYear();
  let target = new Date(y, 11, 25, 0, 0, 0, 0);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (target < start) target = new Date(y + 1, 11, 25, 0, 0, 0, 0);
  const ms = target - start;
  const days = Math.round(ms / 86400000);
  const isChristmas = now.getMonth() === 11 && now.getDate() === 25;
  return { days, isChristmas, targetYear: target.getFullYear() };
}

export function countdownLabel(now = new Date()) {
  const { days, isChristmas } = daysUntilChristmas(now);
  if (isChristmas) return '圣诞快乐 · 雪还在下';
  if (days === 0) return '今夜 · 圣诞夜';
  return `距离圣诞夜 · ${String(days).padStart(2, '0')} 天`;
}

export function defaultsFor(now = new Date()) {
  return { modelId: 'yu7', year: '', month: '', paintId: DEFAULT_PAINT.id, nickname: '' };
}

export { PAINTS, DEFAULT_PAINT, getPaint };
