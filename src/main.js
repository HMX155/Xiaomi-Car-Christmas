import { getVehicle, DEFAULT_PAINT, getPaint } from './palette.js';
import {
  loadProfile, saveProfile, clearProfile, validateProfile, sanitizeNickname,
  christmasCount, getYearOptions, minMonthForYear, maxMonthForYear, purchaseLabel,
  countdownLabel, displayName, PROFILE_KEY,
} from './logic.js';
import { nextWish, letterFor } from './wishes.js';
import { photoFor, drawLetter } from './postcard.js';
import { LobbySnow } from './lobby-snow.js';
import { Soundtrack } from './audio.js';
import { RitualCeremony } from './ritual.js';
import { clamp, easeInOutCubic } from './utils.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const el = {};
const state = {
  now: new Date(),
  profile: null,
  wish: null,
  modelId: 'yu7',
  selectedPaintId: DEFAULT_PAINT.id,
  paintChoices: new Map(),
  preloadController: null,
  editMode: false,
  returning: false,
  reducedMotion,
  launching: false,
  inJourney: false,
  stage: null,
  model: null,
  modelPromise: null,
  modelState: 'idle', // idle | loading | ready | error
  modelProgress: 0,
  modelError: null,
  preloadAttempt: 0,
  firstFrame: false,
  loaderShownAt: 0,
  loaderRaf: 0,
  loaderDone: false,
  loaderEnterScheduled: false,
  stagePrepared: false,
  riteActive: false,
  riteDone: false,
  ritePlayed: false,
  ritePhase: 'idle',
  morphReady: false,
  toastTimer: 0,
  numberTimer: 0,
  lastLaunchProfile: null,
  userFired: false,
  preloadStarted: false,
};

const sound = new Soundtrack();
let lobbySnow = null;
let rite = null;
let countdownTimer = 0;
let preloadWatchdog = 0;
let dateWheelDraft = { year: null, month: null };
const dateWheelTimers = { year: 0, month: 0 };
let datePickerReturnFocus = null;
const DATE_WHEEL_ROW = 44;

/* ───────────────────────────── Boot ───────────────────────────── */

function cacheElements() {
  const ids = [
    'app', 'lobby', 'lobbySnow', 'countdownText', 'lobbyCopy', 'lobbyMain', 'lobbyStage', 'passCard',
    'onboardingPanel', 'welcomeBack', 'onboardingForm', 'nickname', 'paintGrid',
    'vehiclePicker', 'vehicleDetail', 'purchaseRange', 'paintCaptionName', 'paintNote', 'yearSelect', 'monthSelect',
    'dateHint', 'ctaSlot', 'launchBtn', 'formError', 'preloadStatus', 'preloadText',
    'wbName', 'wbPaint', 'wbPurchase', 'wbCount', 'resumeBtn', 'editVehicleBtn', 'clearProfileBtn',
    'journey', 'stageCanvas', 'journeyUI', 'greeting', 'greetingYear', 'journeyTitle', 'greetName',
    'visitNumber', 'paintBtn', 'paintBtnDot', 'paintBtnName', 'morphToggle', 'morphBtnLabel', 'fullscreenToggle', 'soundToggle', 'resetViewBtn', 'editBtn',
    'bottomPaint', 'bottomPurchase', 'hintPill', 'paintPopover', 'paletteGrid', 'paletteClose',
    'popoverPaintName', 'popoverPaintCopy', 'journeyLoader', 'loaderTitle', 'loaderText', 'loaderBar',
    'loaderFill', 'loaderPercent', 'loaderRetry', 'loaderRingProgress', 'loaderStage',
    'toast', 'launchWipe', 'rite', 'riteSnow', 'riteFlakes',
    'dateTrigger', 'dateTriggerValue', 'datePicker', 'datePickerBackdrop', 'dateSheet',
    'datePickerClose', 'datePickerCancel', 'datePickerConfirm', 'datePickerEcho',
    'yearWheel', 'monthWheel', 'personalize', 'clearDate', 'carPreview', 'previewModel', 'wbMemory',
    'wishOpening', 'wishClosing', 'anniversary', 'greetingNote', 'letterBtn', 'letterDialog', 'letterLabel',
    'letterClose', 'letterText', 'letterImage', 'letterHelp', 'anotherLetter', 'saveLetter',
  ];
  for (const id of ids) el[id] = document.getElementById(id);
  el.loaderSteps = $$('.loader-step', el.journeyLoader);
}

function init() {
  cacheElements();
  state.now = new Date();
  const params = new URLSearchParams(window.location.search);
  const wantsReset = params.has('reset');
  state.editMode = params.has('edit');
  if (wantsReset) clearProfile();
  const saved = loadProfile(state.now);
  state.profile = saved;
  state.returning = Boolean(saved) && !state.editMode;

  selectVehicle(saved?.modelId, saved?.paintId);
  bindPaintGrids();
  buildLobbyState();

  el.journey.inert = true;
  el.journey.hidden = true;

  lobbySnow = new LobbySnow(el.lobbySnow, { reducedMotion });
  rite = new RitualCeremony({
    root: el.rite,
    snowCanvas: el.riteSnow,
    copy: el.greeting,
    flakes: el.riteFlakes,
    reducedMotion,
    onBeat: handleRiteBeat,
    onHandoff: handleRiteHandoff,
    onDone: handleRiteDone,
  });
  updateCountdown();
  countdownTimer = window.setInterval(updateCountdown, 60_000);
  bindEvents();
  seedSound();
  setupFullscreen();
  setMorphUi('car');

  if (params.has('reset')) {
    history.replaceState({}, '', location.pathname);
  }

  // Preload the showroom 3D bundle after the first paint. The onboarding UI is
  // completely usable while the selected mesh downloads and decodes.
  window.requestAnimationFrame(() => window.setTimeout(beginPreload, 220));

  window.__yu7 = {
    state, sound,
    getStage: () => state.stage,
    getDebug: () => ({
      profile: state.profile, modelId: state.modelId, selectedPaintId: state.selectedPaintId, returning: state.returning,
      editMode: state.editMode, inJourney: state.inJourney, modelState: state.modelState,
      modelProgress: state.modelProgress, stage: state.stage?.getDebugState?.() || null,
      rite: { active: state.riteActive, done: state.riteDone, played: state.ritePlayed, phase: state.ritePhase },
    }),
    triggerFirework: (x, y) => state.stage?.triggerFirework?.(x, y) ?? false,
    skipRite: () => { rite?.skip(); return state.riteActive; },
    getRite: () => rite,
  };
}

/* ───────────────────────────── Paint UI ───────────────────────────── */

function paintOptionMarkup(p) {
  return `
    <button type="button" class="paint-option" data-paint="${p.id}" aria-pressed="false" aria-label="${p.name}，${p.launchOnly ? '发布配色' : '车漆'}">
      <span class="paint-orb" style="--sw:${p.swatch};--hi:${p.highlight};--lo:${p.low}"></span>
      <span class="paint-option-name">${p.name}</span>
      <span class="paint-check" aria-hidden="true"><svg><use href="#i-check"/></svg></span>
    </button>`;
}

function selectVehicle(id, paintId) {
  const vehicle = getVehicle(id);
  const changed = state.modelId !== vehicle.id;
  const year = el.yearSelect.value;
  const month = el.monthSelect.value;
  state.modelId = vehicle.id;
  el.app.dataset.model = vehicle.id;
  el.onboardingForm.elements.modelId.value = vehicle.id;
  el.vehicleDetail.textContent = vehicle.detail || '';
  for (const label of $$('[data-model-name]')) label.textContent = vehicle.name;
  document.title = `${vehicle.name} · 圣诞星愿夜｜把今年最后一程，开进星光里`;
  el.purchaseRange.textContent = `选填 · ${purchaseLabel(vehicle.year, vehicle.month, 'dot')} 起`;
  const grid = vehicle.paints.map(paintOptionMarkup).join('');
  el.paintGrid.innerHTML = grid;
  el.paletteGrid.innerHTML = grid;
  selectPaint(paintId ?? state.paintChoices.get(vehicle.id));
  buildSelects();
  if (year && Number(month) >= minMonthForYear(year, vehicle.id)) {
    el.yearSelect.value = year;
    fillMonths(year, month);
  }
  clearFormError();
  syncOptionalDate();
  setMorphUi('car');
  if (changed && state.preloadStarted) {
    state.preloadController?.abort();
    state.model?.dispose();
    state.model = null;
    state.modelPromise = null;
    beginPreload();
  }
}

function bindPaintGrids() {
  for (const grid of [el.paintGrid, el.paletteGrid]) {
    grid.addEventListener('click', (event) => {
      const btn = event.target.closest('.paint-option');
      if (!btn || !grid.contains(btn)) return;
      const fromPalette = grid === el.paletteGrid;
      selectPaint(btn.dataset.paint, { fromPalette });
    });
  }
}

function setSwatchStyle(node, p) {
  if (!node) return;
  node.style.setProperty('--hi', p.highlight);
  node.style.setProperty('--sw', p.swatch);
  node.style.setProperty('--lo', p.low);
}

function selectPaint(id, { fromPalette = false } = {}) {
  const p = getPaint(id, state.modelId);
  state.paintChoices.set(state.modelId, p.id);
  const changed = state.selectedPaintId !== p.id;
  state.selectedPaintId = p.id;
  for (const btn of $$('.paint-option')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.paint === p.id));
  }
  const model = getVehicle(state.modelId).name;
  el.carPreview.src = photoFor(state.modelId, p.id);
  el.carPreview.alt = `雪夜里的${p.name}小米 ${model}`;
  el.previewModel.textContent = `XIAOMI ${model}  ·  ${p.name}`;
  el.paintCaptionName.textContent = p.name;
  el.paintNote.textContent = p.launchOnly ? '发布配色' : '';
  el.popoverPaintName.textContent = p.name;
  el.popoverPaintCopy.textContent = p.copy;
  setSwatchStyle(el.paintBtnDot, p);
  el.paintBtnName.textContent = p.name;
  el.paintBtn.setAttribute('aria-label', `更换车漆，当前${p.name}`);
  el.wbPaint.textContent = p.name;
  el.bottomPaint.textContent = p.name;

  // Lobby changes remain a draft until the user submits the pass.
  if (fromPalette && state.profile && state.stage) {
    state.profile.paintId = p.id;
    saveProfile(state.profile);
    state.stage.setPaint(p);
    showToast(`已换为「${p.name}」`);
    if (changed) sound.chime();
  }
}

function applyProfileToWelcome(profile) {
  el.wbName.textContent = displayName(profile);
  el.wbMemory.hidden = !profile.year;
  if (!profile.year) return;
  el.wbPurchase.textContent = `${purchaseLabel(profile.year, profile.month, 'dot')} 提车`;
  el.wbCount.textContent = String(christmasCount(profile.year, state.now));
}

/* ───────────────────────────── Onboarding state ───────────────────────────── */

function buildSelects() {
  const years = getYearOptions(state.now, state.modelId);
  el.yearSelect.innerHTML = '<option value="" disabled>年份</option>' +
    years.map((y) => `<option value="${y}">${y} 年</option>`).join('');
  el.yearSelect.value = '';
  el.monthSelect.innerHTML = '<option value="" disabled>月份</option>';
  el.monthSelect.disabled = true;
  syncSelectStyle();
}

function fillMonths(year, preferred = '') {
  if (!year) {
    el.monthSelect.innerHTML = '<option value="" disabled>月份</option>';
    el.monthSelect.disabled = true;
    el.monthSelect.value = '';
    syncSelectStyle();
    return;
  }
  const min = minMonthForYear(Number(year), state.modelId);
  const max = maxMonthForYear(Number(year), state.now);
  const opts = ['<option value="" disabled>月份</option>'];
  for (let m = min; m <= max; m++) opts.push(`<option value="${m}">${String(m).padStart(2, '0')} 月</option>`);
  el.monthSelect.innerHTML = opts.join('');
  el.monthSelect.disabled = false;
  const pref = Number(preferred);
  el.monthSelect.value = preferred && pref >= min && pref <= max ? String(preferred) : '';
  syncSelectStyle();
}

function syncSelectStyle() {
  el.yearSelect.classList.toggle('has-value', Boolean(el.yearSelect.value));
  el.monthSelect.classList.toggle('has-value', Boolean(el.monthSelect.value));
  syncDateTrigger();
}

function syncDateTrigger() {
  if (!el.dateTrigger) return;
  const year = Number(el.yearSelect.value);
  const month = Number(el.monthSelect.value);
  const frag = document.createDocumentFragment();
  if (year) {
    const y = document.createElement('b'); y.textContent = String(year);
    const uy = document.createElement('span'); uy.textContent = '年';
    frag.append(y, uy);
  }
  if (month) {
    const m = document.createElement('b'); m.textContent = String(month);
    const um = document.createElement('span'); um.textContent = '月';
    frag.append(m, um);
  }
  if (!year && !month) {
    const empty = document.createElement('span');
    empty.className = 'date-trigger-empty';
    empty.textContent = '选择购车年月';
    frag.append(empty);
  } else if (year && !month) {
    const empty = document.createElement('span');
    empty.className = 'date-trigger-empty';
    empty.textContent = '选择月份';
    frag.append(empty);
  }
  el.dateTriggerValue.replaceChildren(frag);
  el.dateTrigger.classList.toggle('is-empty', !(year && month));
  el.dateTrigger.setAttribute('aria-label', year && month
    ? `购车年月：${year} 年 ${month} 月，点击重新选择`
    : '选择购车年月');
}

/* ───────────────────────────── V11 · date wheel ───────────────────────────── */

function monthChoicesForYear(year) {
  const min = minMonthForYear(year, state.modelId);
  const max = maxMonthForYear(year, state.now);
  const months = [];
  for (let m = min; m <= max; m++) months.push(m);
  return months;
}

function makeDateWheelOption(kind, value) {
  const option = document.createElement('div');
  option.className = 'date-wheel-option';
  option.id = `date-${kind}-${value}`;
  option.dataset.value = String(value);
  option.setAttribute('role', 'option');
  option.setAttribute('aria-selected', 'false');
  option.textContent = kind === 'year' ? String(value) : String(value).padStart(2, '0');
  return option;
}

function markDateWheelValue(wheel, value) {
  let chosen = null;
  for (const option of wheel.children) {
    const on = Number(option.dataset.value) === value;
    option.setAttribute('aria-selected', String(on));
    if (on) chosen = option;
  }
  if (chosen) wheel.setAttribute('aria-activedescendant', chosen.id);
  return chosen;
}

function fillYearWheel(selectedYear) {
  const years = getYearOptions(state.now, state.modelId);
  el.yearWheel.replaceChildren(...years.map((y) => makeDateWheelOption('year', y)));
  const chosen = years.includes(selectedYear) ? selectedYear : years[0];
  markDateWheelValue(el.yearWheel, chosen);
  el.yearWheel.scrollTop = Math.max(0, years.indexOf(chosen)) * DATE_WHEEL_ROW;
  return chosen;
}

function fillMonthWheel(year, selectedMonth) {
  const months = monthChoicesForYear(year);
  el.monthWheel.replaceChildren(...months.map((m) => makeDateWheelOption('month', m)));
  const chosen = months.includes(selectedMonth) ? selectedMonth : months[months.length - 1];
  markDateWheelValue(el.monthWheel, chosen);
  el.monthWheel.scrollTop = Math.max(0, months.indexOf(chosen)) * DATE_WHEEL_ROW;
  return chosen;
}

function updateDateWheelEcho() {
  const { year, month } = dateWheelDraft;
  el.datePickerEcho.textContent = year && month
    ? `${purchaseLabel(year, month)} · 第 ${christmasCount(year, state.now)} 个圣诞节`
    : '';
}

function setDateWheelIndex(kind, index, { smooth = false } = {}) {
  const wheel = kind === 'year' ? el.yearWheel : el.monthWheel;
  const options = wheel.children;
  if (!options.length) return;
  const next = Math.max(0, Math.min(options.length - 1, index));
  for (let i = 0; i < options.length; i++) {
    options[i].setAttribute('aria-selected', String(i === next));
  }
  wheel.setAttribute('aria-activedescendant', options[next].id);
  const value = Number(options[next].dataset.value);
  if (kind === 'year') {
    const changed = value !== dateWheelDraft.year;
    dateWheelDraft.year = value;
    if (changed) {
      const months = monthChoicesForYear(value);
      let month = dateWheelDraft.month;
      if (!months.includes(month)) month = months[months.length - 1];
      dateWheelDraft.month = month;
      fillMonthWheel(value, month);
    }
  } else {
    dateWheelDraft.month = value;
  }
  updateDateWheelEcho();
  if (smooth) {
    // Commit keyboard/tap year jumps atomically. Passing through an intermediate
    // year during smooth scrolling can rebuild the month list under the user.
    wheel.scrollTo({ top: next * DATE_WHEEL_ROW, behavior: reducedMotion || kind === 'year' ? 'instant' : 'smooth' });
  }
}

function onDateWheelScroll(kind) {
  window.clearTimeout(dateWheelTimers[kind]);
  dateWheelTimers[kind] = window.setTimeout(() => {
    if (el.datePicker.hidden) return;
    const wheel = kind === 'year' ? el.yearWheel : el.monthWheel;
    if (!wheel.children.length) return;
    const index = Math.max(0, Math.min(wheel.children.length - 1,
      Math.round(wheel.scrollTop / DATE_WHEEL_ROW)));
    const value = Number(wheel.children[index].dataset.value);
    const current = kind === 'year' ? dateWheelDraft.year : dateWheelDraft.month;
    if (value !== current) setDateWheelIndex(kind, index);
  }, 85);
}

function onDateWheelKey(event, kind) {
  if (el.datePicker.hidden) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    confirmDatePicker();
    return;
  }
  const wheel = kind === 'year' ? el.yearWheel : el.monthWheel;
  const count = wheel.children.length;
  if (!count) return;
  const current = Math.round(wheel.scrollTop / DATE_WHEEL_ROW);
  let next = null;
  if (event.key === 'ArrowUp') next = current - 1;
  else if (event.key === 'ArrowDown') next = current + 1;
  else if (event.key === 'PageUp') next = current - 5;
  else if (event.key === 'PageDown') next = current + 5;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = count - 1;
  if (next === null) return;
  event.preventDefault();
  setDateWheelIndex(kind, next, { smooth: true });
}

function onDateWheelClick(event, kind) {
  const option = event.target.closest?.('.date-wheel-option');
  if (!option) return;
  const wheel = kind === 'year' ? el.yearWheel : el.monthWheel;
  const index = [...wheel.children].indexOf(option);
  if (index >= 0) setDateWheelIndex(kind, index, { smooth: true });
}

function openDatePicker() {
  if (state.inJourney || !el.datePicker.hidden) return;
  const years = getYearOptions(state.now, state.modelId);
  let year = Number(el.yearSelect.value);
  if (!years.includes(year)) year = years[0];
  const months = monthChoicesForYear(year);
  let month = Number(el.monthSelect.value);
  if (!months.includes(month)) month = months[months.length - 1];
  dateWheelDraft = { year, month };
  datePickerReturnFocus = document.activeElement;

  fillYearWheel(year);
  fillMonthWheel(year, month);
  el.datePicker.hidden = false;
  el.dateTrigger.setAttribute('aria-expanded', 'true');
  el.lobby.inert = true;
  document.body.classList.add('date-picker-open');
  // Re-centre now that the hidden dialog actually has layout.
  void el.dateSheet.offsetHeight;
  el.yearWheel.scrollTop = Math.max(0, years.indexOf(year)) * DATE_WHEEL_ROW;
  el.monthWheel.scrollTop = Math.max(0, months.indexOf(month)) * DATE_WHEEL_ROW;
  updateDateWheelEcho();
  requestAnimationFrame(() => {
    if (!el.datePicker.hidden) el.yearWheel.focus({ preventScroll: true });
  });
}

function closeDatePicker() {
  if (el.datePicker.hidden) return;
  el.datePicker.hidden = true;
  el.dateTrigger.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('date-picker-open');
  el.lobby.inert = false;
  window.clearTimeout(dateWheelTimers.year);
  window.clearTimeout(dateWheelTimers.month);
  dateWheelDraft = { year: null, month: null };
  const target = datePickerReturnFocus && datePickerReturnFocus !== document.body
    ? datePickerReturnFocus : el.dateTrigger;
  datePickerReturnFocus = null;
  if (target && target.focus) target.focus({ preventScroll: true });
}

function confirmDatePicker() {
  const { year, month } = dateWheelDraft;
  if (!year || !month) return;
  if (month < minMonthForYear(year, state.modelId) || month > maxMonthForYear(year, state.now)) return;
  el.yearSelect.value = String(year);
  fillMonths(year, String(month));
  clearFormError();
  syncOptionalDate();
  syncSelectStyle();
  closeDatePicker();
}

function trapDatePickerFocus(event) {
  const focusable = $$('button:not([disabled]), [tabindex="0"]', el.dateSheet)
    .filter((node) => node.offsetParent !== null);
  if (!focusable.length) { event.preventDefault(); el.dateSheet.focus(); return; }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey) {
    if (document.activeElement === first || !el.dateSheet.contains(document.activeElement)) {
      event.preventDefault();
      last.focus();
    }
  } else if (document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function purchaseIsValid() {
  const year = Number(el.yearSelect.value);
  const month = Number(el.monthSelect.value);
  return Boolean(year && month && year <= state.now.getFullYear() &&
    month >= minMonthForYear(year, state.modelId) && month <= maxMonthForYear(year, state.now));
}

function updateDateHint() {
  if (purchaseIsValid()) {
    const year = Number(el.yearSelect.value);
    el.dateHint.textContent = `你将陪我度过第 ${christmasCount(year, state.now)} 个圣诞节。`;
  } else {
    el.dateHint.textContent = '';
  }
}

function syncOptionalDate() {
  const valid = purchaseIsValid();
  el.clearDate.hidden = !el.yearSelect.value;
  updateDateHint();
  if (valid) {
    el.yearSelect.removeAttribute('aria-invalid');
    el.monthSelect.removeAttribute('aria-invalid');
    el.dateTrigger.removeAttribute('aria-invalid');
  }
}

function clearFormError() {
  el.formError.hidden = true;
  el.formError.textContent = '';
  el.yearSelect.removeAttribute('aria-invalid');
  el.monthSelect.removeAttribute('aria-invalid');
  el.dateTrigger.removeAttribute('aria-invalid');
}

function showFormError(message) {
  el.formError.textContent = message;
  el.formError.hidden = false;
  const missingYear = !el.yearSelect.value;
  const missingMonth = !el.monthSelect.value;
  if (missingYear) el.yearSelect.setAttribute('aria-invalid', 'true');
  if (missingMonth) el.monthSelect.setAttribute('aria-invalid', 'true');
  if (missingYear || missingMonth) {
    el.personalize.open = true;
    el.dateTrigger.setAttribute('aria-invalid', 'true');
    el.dateTrigger.focus();
  }
}

function resetForm({ focus = true } = {}) {
  if (!el.datePicker.hidden) closeDatePicker();
  el.nickname.value = '';
  el.yearSelect.value = '';
  el.personalize.open = false;
  state.paintChoices.clear();
  selectVehicle('yu7', DEFAULT_PAINT.id);
  if (focus) $('input:checked', el.vehiclePicker).focus();
}

function prefillForm(profile) {
  el.nickname.value = sanitizeNickname(profile.nickname);
  el.personalize.open = Boolean(profile.nickname || profile.year);
  el.yearSelect.value = profile.year ? String(profile.year) : '';
  fillMonths(profile.year, profile.month ? String(profile.month) : '');
  clearFormError();
  syncSelectStyle();
  syncOptionalDate();
}

function buildLobbyState() {
  if (state.returning && state.profile) {
    el.onboardingPanel.hidden = true;
    el.welcomeBack.hidden = false;
    applyProfileToWelcome(state.profile);
    // Footer preload indicator still needs to start; it is shared by both panels.
    return;
  }
  el.welcomeBack.hidden = true;
  el.onboardingPanel.hidden = false;
  if (state.editMode && state.profile) {
    $('.pass-title', el.onboardingPanel).textContent = '修改你的圣诞夜入场券';
    prefillForm(state.profile);
  } else {
    el.wbName.textContent = '主人';
    syncOptionalDate();
  }
}

/* ───────────────────────────── Countdown & preload UI ───────────────────────────── */

function updateCountdown() {
  state.now = new Date();
  el.countdownText.textContent = countdownLabel(state.now);
}

function setPreloadUI(kind, p) {
  el.preloadStatus.classList.toggle('is-ready', kind === 'ready');
  el.preloadStatus.classList.toggle('is-error', kind === 'error');
  const pct = Math.round(clamp(p, 0, 1) * 100);
  if (kind === 'ready') el.preloadText.textContent = '雪夜舞台已就绪';
  else if (kind === 'error') el.preloadText.textContent = '舞台加载失败 · 点此重试';
  else el.preloadText.textContent = `3D 雪夜舞台布置中 ${pct}%`;
}

function handleModelProgress(p, label) {
  state.modelProgress = clamp(p, 0, 1);
  if (state.modelState !== 'ready') setPreloadUI('loading', p);
}

function setLoaderProgress(p) {
  const ratio = clamp(p, 0, 1);
  const pct = Math.round(ratio * 100);
  el.loaderFill.style.width = `${pct}%`;
  el.loaderPercent.textContent = `${pct}%`;
  el.loaderBar.setAttribute('aria-valuenow', String(pct));
  el.loaderRingProgress.style.setProperty('--p', String(pct));
  const phase = pct < 34 ? 0 : pct < 78 ? 1 : 2;
  const labels = [`正在唤醒 ${getVehicle(state.modelId).name}…`, '正在铺开雪夜…', '正在点亮圣诞树…'];
  el.loaderText.textContent = labels[phase];
  el.loaderStage.textContent = `${String(phase + 1).padStart(2, '0')} / 03`;
  el.loaderSteps.forEach((step, i) => {
    step.classList.toggle('is-active', i === phase && pct < 100);
    step.classList.toggle('is-done', i < phase || pct >= 100);
  });
}

function startLoaderSequence() {
  window.clearTimeout(preloadWatchdog); preloadWatchdog = 0;
  window.cancelAnimationFrame(state.loaderRaf); state.loaderRaf = 0;
  state.loaderDone = false; state.loaderEnterScheduled = false; state.stagePrepared = false; state.firstFrame = false;
  el.journeyLoader.classList.remove('is-hidden', 'has-error');
  el.journeyLoader.removeAttribute('aria-hidden');
  el.loaderTitle.textContent = '点亮你的圣诞夜';
  el.loaderBar.hidden = false; el.loaderPercent.hidden = false; el.loaderStage.hidden = false;
  el.loaderRetry.hidden = true; el.loaderRetry.disabled = false;
  state.loaderShownAt = performance.now();
  setLoaderProgress(0);
  state.loaderRaf = requestAnimationFrame(tickLoader);
}

function tickLoader(now) {
  if (state.loaderDone) return;
  const minDur = reducedMotion ? 360 : 2200;
  const elapsed = Math.max(0, (now || performance.now()) - state.loaderShownAt);
  const timeProgress = easeInOutCubic(clamp(elapsed / minDur, 0, 1));
  let cap;
  if (state.stagePrepared) cap = 1;
  else if (state.modelState === 'ready') cap = 0.86;
  else cap = Math.min(0.86, 0.1 + 0.72 * clamp(state.modelProgress, 0, 1));
  const display = Math.min(timeProgress, cap);
  setLoaderProgress(display);
  if (display >= 0.999 && state.stagePrepared) {
    state.loaderDone = true; state.loaderRaf = 0;
    window.setTimeout(finishLoaderAndEnter, 260);
    return;
  }
  state.loaderRaf = requestAnimationFrame(tickLoader);
}

function finishLoaderAndEnter() {
  if (state.loaderEnterScheduled || !state.inJourney || !state.lastLaunchProfile) return;
  if (!state.stage) { showLoaderError('3D 舞台没能点亮，请再试一次。'); return; }
  state.loaderEnterScheduled = true;
  state.loaderDone = true;
  hideLoader();
  startRite();
}

function setRiteChrome(inert) {
  for (const sel of ['.journey-topbar', '.journey-bottom']) {
    const node = el.journey.querySelector(sel);
    if (node) node.inert = inert;
  }
}

function startRite() {
  if (!state.stage || !state.lastLaunchProfile) return;
  const paint = getPaint(state.lastLaunchProfile.paintId, state.lastLaunchProfile.modelId);
  if (reducedMotion) {
    // Reduced motion: no typewriter, no fly-away — go straight to the drive.
    state.riteActive = false; state.riteDone = true; state.ritePlayed = false; state.ritePhase = 'skipped';
    el.journey.classList.remove('is-rite');
    state.stage.enter({ paint });
    return;
  }
  state.riteActive = true; state.riteDone = false; state.ritePlayed = true; state.ritePhase = 'writing';
  el.journey.classList.add('is-rite');
  setRiteChrome(true);
  rite.play();
}

function handleRiteBeat(kind, meta = {}) {
  if (kind === 'complete' || kind === 'skip') state.ritePhase = 'hold';
  if (!sound.supported || !sound.ctx) return;
  if (kind === 'open') sound.chime();
  else if (kind === 'ink') {
    if (meta.atomic) sound.chime();
    else sound.ritualTick?.(0.9);
  } else if (kind === 'complete') {
    sound.chime();
    window.setTimeout(() => sound.chime(), 170);
  } else if (kind === 'skip') sound.chime();
}

function handleRiteHandoff(durationMs) {
  if (!state.stage || !state.lastLaunchProfile) return;
  state.ritePhase = 'leaving';
  const paint = getPaint(state.lastLaunchProfile.paintId, state.lastLaunchProfile.modelId);
  // The stage starts rendering its snowy opening while the letters are still
  // folding into the corner; the car pulls away the moment they land.
  state.stage.enter({ paint, delay: durationMs / 1000 + 0.02 });
  sound.whoosh(0.35);
}

function handleRiteDone() {
  state.riteActive = false; state.riteDone = true; state.ritePhase = 'done';
  el.journey.classList.remove('is-rite');
  setRiteChrome(false);
  el.stageCanvas.focus({ preventScroll: true });
}

function beginPreload() {
  if (state.modelPromise && state.modelState !== 'error') return state.modelPromise;
  const modelId = state.modelId;
  state.preloadController = new AbortController();
  const { signal } = state.preloadController;
  state.modelProgress = 0;
  state.preloadStarted = true;
  state.modelState = 'loading';
  state.modelError = null;
  state.preloadAttempt += 1;
  setPreloadUI('loading', state.modelProgress || 0);
  el.preloadStatus.setAttribute('role', 'status');
  el.preloadStatus.removeAttribute('tabindex');

  state.modelPromise = (async () => {
    const { loadCarModel } = await import('./model.js');
    // Resolve against the page so the same build also works when the whole
    // site is uploaded into a sub-directory (or wrapped in a deploy ZIP).
    const modelBase = new URL('model/', document.baseURI).href;
    if (signal.aborted) return;
    const model = await loadCarModel({
      modelId, signal, baseUrl: modelBase,
      onProgress: p => { if (!signal.aborted) handleModelProgress(p); },
    });
    // Embedded model decoding and texture reads can finish after a switch.
    if (signal.aborted) { model.dispose(); return; }
    state.model = model;
    state.modelState = 'ready';
    setPreloadUI('ready', 1);
    return model;
  })().catch((error) => {
    if (signal.aborted) return;
    state.modelState = 'error';
    state.modelError = error;
    state.model = null;
    setPreloadUI('error', 0);
    el.preloadStatus.setAttribute('role', 'button');
    el.preloadStatus.setAttribute('tabindex', '0');
    console.error('[Christmas] 3D showroom preload failed:', error);
    throw error;
  });
  // Store a handled rejection so unhandled-rejection warnings do not fire before launch.
  state.modelPromise.catch(() => {});
  return state.modelPromise;
}

/* ───────────────────────────── Events ───────────────────────────── */

function bindEvents() {
  el.vehiclePicker.addEventListener('change', event => {
    if (!state.inJourney && !state.launching) selectVehicle(event.target.value);
  });
  el.onboardingForm.addEventListener('submit', (event) => {
    event.preventDefault();
    handleFormSubmit(event);
  });

  el.nickname.addEventListener('input', () => {
    if (!el.formError.hidden) clearFormError();
  });

  el.yearSelect.addEventListener('change', () => {
    fillMonths(el.yearSelect.value, el.monthSelect.value);
    clearFormError();
    syncOptionalDate();
  });
  el.monthSelect.addEventListener('change', () => {
    syncSelectStyle();
    clearFormError();
    syncOptionalDate();
  });

  // V11 · two-column scroll wheel in a dialog (hidden native selects above).
  el.clearDate.addEventListener('click', () => {
    el.yearSelect.value = '';
    fillMonths('');
    clearFormError();
    syncOptionalDate();
    el.dateTrigger.focus();
  });
  el.dateTrigger.addEventListener('click', openDatePicker);
  el.datePickerClose.addEventListener('click', closeDatePicker);
  el.datePickerCancel.addEventListener('click', closeDatePicker);
  el.datePickerBackdrop.addEventListener('click', closeDatePicker);
  el.datePickerConfirm.addEventListener('click', confirmDatePicker);
  el.yearWheel.addEventListener('scroll', () => onDateWheelScroll('year'), { passive: true });
  el.monthWheel.addEventListener('scroll', () => onDateWheelScroll('month'), { passive: true });
  el.yearWheel.addEventListener('keydown', (event) => onDateWheelKey(event, 'year'));
  el.monthWheel.addEventListener('keydown', (event) => onDateWheelKey(event, 'month'));
  el.yearWheel.addEventListener('click', (event) => onDateWheelClick(event, 'year'));
  el.monthWheel.addEventListener('click', (event) => onDateWheelClick(event, 'month'));

  el.resumeBtn.addEventListener('click', (event) => {
    if (state.profile) launchJourney(state.profile, event);
  });

  el.editVehicleBtn.addEventListener('click', () => {
    state.returning = false;
    state.editMode = true;
    buildLobbyState();
    $('input:checked', el.vehiclePicker).focus();
  });

  el.clearProfileBtn.addEventListener('click', () => {
    clearProfile();
    state.profile = null;
    state.returning = false;
    state.editMode = false;
    el.welcomeBack.hidden = true;
    el.onboardingPanel.hidden = false;
    $('.pass-title', el.onboardingPanel).textContent = '选择你的座驾';
    resetForm();
  });

  el.preloadStatus.addEventListener('click', () => {
    if (state.modelState === 'error') {
      clearTimeout(preloadWatchdog);
      beginPreload().catch(() => {});
    }
  });
  el.preloadStatus.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && state.modelState === 'error') {
      event.preventDefault(); el.preloadStatus.click();
    }
  });

  el.letterBtn.addEventListener('click', () => {
    closePalette(false);
    state.stage.takeControl();
    el.letterDialog.showModal();
    renderLetter();
  });
  el.letterClose.addEventListener('click', () => el.letterDialog.close());
  el.letterDialog.addEventListener('click', e => {
    if (e.target === el.letterDialog) el.letterDialog.close();
  });
  el.letterDialog.addEventListener('close', () => {
    state.stage.sendHeart();
    el.letterBtn.focus({ preventScroll: true });
  });
  el.anotherLetter.addEventListener('click', () => {
    state.wish = nextWish();
    const wish = state.wish;
    if (state.profile.year) el.greetingNote.textContent = wish.opening + wish.closing;
    else {
      el.wishOpening.textContent = wish.opening;
      el.wishClosing.textContent = wish.closing;
      el.journeyTitle.setAttribute('aria-label', `亲爱的${displayName(state.profile)}，${wish.opening}${wish.closing}`);
    }
    renderLetter();
  });
  el.paintBtn.addEventListener('click', (event) => {
    state.stage?.takeControl();
    event.stopPropagation();
    if (!el.paintPopover.hidden) { closePalette(true); return; }
    openPalette();
  });
  el.paletteClose.addEventListener('click', () => closePalette(true));
  el.soundToggle.addEventListener('click', toggleSound);
  el.morphToggle.addEventListener('click', () => { state.stage?.toggleMorph?.(); });
  el.fullscreenToggle.addEventListener('click', toggleFullscreen);
  el.resetViewBtn.addEventListener('click', () => {
    state.stage?.resetView();
  });
  el.editBtn.addEventListener('click', () => {
    el.editBtn.disabled = true;
    const url = new URL(location.href);
    url.search = '?edit=1';
    location.href = url.href;
  });

  document.addEventListener('keydown', (event) => {
    if (el.letterDialog.open) return;
    if (!el.datePicker.hidden) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDatePicker();
      } else if (event.key === 'Tab') {
        trapDatePickerFocus(event);
      }
      return;
    }
    if (state.riteActive && !event.repeat && [' ', 'Enter', 'Escape'].includes(event.key)) {
      event.preventDefault();
      rite.skip();
      return;
    }
    if (event.key === 'Escape' && !el.paintPopover.hidden) {
      event.preventDefault();
      closePalette(true);
      return;
    }
    if (state.inJourney && !event.metaKey && !event.ctrlKey && !event.altKey && (event.key === 'n' || event.key === 'N')) {
      event.preventDefault();
      const track = sound.nextTrack();
      showToast(`切歌 · ${track.name}`);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!state.inJourney || !sound.ctx) return;
    if (document.hidden) sound.pauseMusic();
    else sound.resumeMusic();
  });

  el.loaderRetry.addEventListener('click', retryFromLoader);

  window.addEventListener('pagehide', () => {
    clearInterval(countdownTimer);
    clearTimeout(preloadWatchdog);
  }, { once: true });
}

let letterUrl, letterRender = 0;
async function renderLetter() {
  const version = ++letterRender;
  const letter = letterFor(state.profile, state.wish, state.now);
  el.letterLabel.textContent = '再看来信';
  el.letterBtn.classList.add('is-read');
  el.anotherLetter.disabled = true;
  el.saveLetter.removeAttribute('href');
  el.letterImage.hidden = true;
  el.letterHelp.textContent = '正在铺开信纸…';
  el.letterText.textContent = [letter.stars, letter.memory, letter.recipient, letter.message, letter.signoff, letter.signature].join('\n');
  el.letterText.classList.add('sr-only');
  sound.chime();
  try {
    const blob = await drawLetter(el.carPreview, letter);
    if (version !== letterRender) return;
    if (letterUrl) URL.revokeObjectURL(letterUrl);
    letterUrl = URL.createObjectURL(blob);
    el.saveLetter.href = letterUrl;
    el.saveLetter.download = `${letter.model}-${letter.paint}-${letter.stars}.png`;
    el.letterImage.src = letterUrl;
    el.letterImage.hidden = false;
    el.letterHelp.textContent = window.matchMedia('(pointer: coarse)').matches
      ? '可长按图片保存 · 仅在本机生成' : '1200 × 1600 像素 · 仅在本机生成';
  } catch (error) {
    if (version !== letterRender) return;
    el.letterText.classList.remove('sr-only');
    el.letterHelp.textContent = '暂时无法生成图片，你仍然可以阅读来信。';
    console.warn('Card unavailable', error);
  } finally {
    if (version === letterRender) el.anotherLetter.disabled = false;
  }
}

function handleFormSubmit(event) {
  clearFormError();
  if ((el.yearSelect.value || el.monthSelect.value) && !purchaseIsValid()) {
    showFormError(!el.yearSelect.value ? '还差一步：先选一下购车年份。' : '还差一步：把购车月份也选好，圣诞夜就出发。');
    return;
  }
  const profile = validateProfile({
    modelId: state.modelId,
    nickname: sanitizeNickname(el.nickname.value),
    paintId: state.selectedPaintId,
    year: el.yearSelect.value || null,
    month: el.monthSelect.value || null,
  }, state.now);
  if (!profile) {
    showFormError('这份入场券的日期好像不太对，请重新选择购车年月。');
    return;
  }
  saveProfile(profile);
  state.profile = profile;
  launchJourney(profile, event);
}

/* ───────────────────────────── Palette popover ───────────────────────────── */

let paletteOutsideHandler = null;

function openPalette() {
  if (!el.paintPopover.hidden) return;
  el.paintPopover.hidden = false;
  el.paintBtn.setAttribute('aria-expanded', 'true');
  const current = state.selectedPaintId;
  const focusTarget = $(`.paint-option[data-paint="${current}"]`, el.paletteGrid) || $('.paint-option', el.paletteGrid);
  focusTarget?.focus({ preventScroll: true });

  paletteOutsideHandler = (event) => {
    if (el.paintPopover.hidden) return;
    if (el.paintPopover.contains(event.target) || el.paintBtn.contains(event.target)) return;
    event.stopPropagation();
    closePalette(false);
  };
  document.addEventListener('pointerdown', paletteOutsideHandler, true);
  setTimeout(() => {
    // Opening can coincide with the click event of the trigger; adding the
    // outside listener asynchronously avoids closing on that same click.
    document.addEventListener('keydown', paletteKeyHandler, true);
  }, 0);
}
let paletteKeyHandler = (event) => {
  if (event.key === 'Escape') { event.preventDefault(); closePalette(true); }
};

function closePalette(returnFocus = false) {
  if (el.paintPopover.hidden) return;
  el.paintPopover.hidden = true;
  el.paintBtn.setAttribute('aria-expanded', 'false');
  if (paletteOutsideHandler) {
    document.removeEventListener('pointerdown', paletteOutsideHandler, true);
    paletteOutsideHandler = null;
  }
  document.removeEventListener('keydown', paletteKeyHandler, true);
  if (returnFocus) el.paintBtn.focus({ preventScroll: true });
}

/* ───────────────────────────── Sound ───────────────────────────── */

function seedSound() {
  if (!sound.supported) {
    el.soundToggle.hidden = true;
    return;
  }
  el.soundToggle.classList.toggle('is-muted', sound.muted);
  el.soundToggle.setAttribute('aria-pressed', String(!sound.muted));
  el.soundToggle.setAttribute('aria-label', sound.muted ? '开启声音' : '关闭声音');
  el.soundToggle.title = sound.muted ? '开启声音' : '关闭声音';
}

function toggleSound() {
  if (!sound.supported) return;
  if (!sound.ctx) {
    sound.ensure();
    sound.startMusic();
  }
  const muted = sound.toggleMuted();
  el.soundToggle.classList.toggle('is-muted', muted);
  el.soundToggle.setAttribute('aria-pressed', String(!muted));
  el.soundToggle.setAttribute('aria-label', muted ? '开启声音' : '关闭声音');
  el.soundToggle.title = muted ? '开启声音' : '关闭声音';
  showToast(muted ? '声音已关闭' : `声音已开启 · ${sound.currentTrackName}`);
}

/* ───────────────────────────── Fullscreen ───────────────────────────── */

function fullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

function setupFullscreen() {
  const btn = el.fullscreenToggle;
  if (!btn) return;
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const enabled = (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true);
  if (!request || !enabled) return;
  btn.hidden = false;
  document.addEventListener('fullscreenchange', syncFullscreenButton);
  document.addEventListener('webkitfullscreenchange', syncFullscreenButton);
  syncFullscreenButton();
}

function syncFullscreenButton() {
  const btn = el.fullscreenToggle;
  if (!btn) return;
  const active = Boolean(fullscreenElement());
  btn.classList.toggle('is-fullscreen', active);
  btn.setAttribute('aria-pressed', String(active));
  btn.setAttribute('aria-label', active ? '退出全屏' : '全屏展示');
  btn.title = active ? '退出全屏' : '全屏展示';
}

async function toggleFullscreen() {
  const active = Boolean(fullscreenElement());
  const root = document.documentElement;
  try {
    if (active) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) await exit.call(document);
    } else {
      const request = root.requestFullscreen || root.webkitRequestFullscreen;
      if (!request) return;
      await request.call(root);
    }
  } catch (error) {
    console.warn('[Christmas] fullscreen failed:', error);
    showToast(active ? '退出全屏失败，请尝试按 Esc' : '进入全屏失败，请检查浏览器权限');
  }
  syncFullscreenButton();
}

/* ───────────────────────────── Car ⇄ Tree morph UI ───────────────────────────── */

function setMorphUi(phase = 'car') {
  const btn = el.morphToggle;
  if (!btn) return;
  const treeSide = phase === 'tree' || phase === 'text' || phase === 'toText';
  const busy = phase === 'toTree' || phase === 'toText' || phase === 'toCar';
  btn.classList.toggle('is-tree', treeSide);
  el.morphBtnLabel.textContent = treeSide ? '变成车' : '变成树';
  const name = getVehicle(state.modelId).name;
  const label = treeSide ? `把圣诞树变回 ${name} 汽车` : `把 ${name} 汽车变成圣诞树`;
  btn.setAttribute('aria-label', label);
  btn.title = label;
  btn.disabled = busy || !state.morphReady;
  btn.setAttribute('aria-busy', String(busy));
  btn.dataset.state = phase;
}

/* ───────────────────────────── Toast ───────────────────────────── */

function showToast(message, duration = 2200) {
  el.toast.textContent = message;
  el.toast.classList.add('is-visible');
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => el.toast.classList.remove('is-visible'), duration);
}

/* ───────────────────────────── Ink greeting ───────────────────────────── */

/**
 * Wraps every glyph of the greeting in its own ink span so the ceremony can
 * write the copy one character at a time. The big numeral stays atomic.
 * Calling this again after a text update first strips the previous wrappers.
 */
function splitInkGreeting() {
  const root = el.journeyTitle;
  for (const span of $$('.ink-char', root)) span.replaceWith(document.createTextNode(span.textContent));
  root.normalize();

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.nodeValue || !node.nodeValue.trim() || node.parentElement?.closest('#journeyTitle [hidden]')) continue;
    if (node.parentElement?.closest('.count-num')) continue; // keep the numeral atomic
    textNodes.push(node);
  }
  for (const node of textNodes) {
    const frag = document.createDocumentFragment();
    for (const ch of Array.from(node.nodeValue)) {
      if (/\s/.test(ch)) { frag.appendChild(document.createTextNode(ch)); continue; }
      const span = document.createElement('span');
      span.className = 'ink-char';
      span.textContent = ch;
      frag.appendChild(span);
    }
    node.replaceWith(frag);
  }
  el.visitNumber.classList.toggle('ink-atomic', !el.anniversary.hidden);
  for (const token of $$('.ink-char, .ink-atomic', root)) token.classList.remove('is-inked');
  delete root.dataset.ink;
}

/* ───────────────────────────── Journey launch & stage ───────────────────────────── */

async function launchJourney(profile, event = null) {
  if (state.launching || state.inJourney) return;
  if (!el.datePicker.hidden) closeDatePicker();
  state.launching = true;
  el.lobby.inert = true;
  state.lastLaunchProfile = { ...profile };
  state.wish = nextWish();
  state.userFired = false;

  // Warm the audio graph inside the user gesture (iOS/Safari policy friendly).
  if (sound.supported) {
    sound.ensure();
    sound.startMusic();
  }

  prepareJourneyContent(profile);

  const point = event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)
    ? { x: event.clientX, y: event.clientY }
    : { x: window.innerWidth / 2, y: window.innerHeight * 0.52 };
  el.launchWipe.style.setProperty('--wx', `${point.x}px`);
  el.launchWipe.style.setProperty('--wy', `${point.y}px`);
  el.launchWipe.classList.remove('is-fading');
  el.launchWipe.classList.add('is-active');

  await wait(reducedMotion ? 90 : 380);
  enterJourneyScreen();
  el.launchWipe.classList.remove('is-active');
  el.launchWipe.classList.add('is-fading');
  window.setTimeout(() => el.launchWipe.classList.remove('is-fading'), 900);

  state.launching = false;
  await prepareJourney(profile);
}

function prepareJourneyContent(profile) {
  const paint = getPaint(profile.paintId, profile.modelId);
  const name = displayName(profile);
  const count = profile.year ? christmasCount(profile.year, state.now) : null;
  el.greetName.textContent = name;
  el.greetName.classList.toggle('long-name', [...name].length > 6);
  el.anniversary.hidden = !count;
  el.visitNumber.textContent = count ? String(count) : '';
  el.visitNumber.classList.remove('is-rolling');
  el.greetingYear.textContent = String(state.now.getFullYear());
  el.wishOpening.textContent = count ? '这是我们一起过的' : state.wish.opening;
  el.wishClosing.hidden = Boolean(count);
  el.wishClosing.textContent = count ? '' : state.wish.closing;
  el.greetingNote.textContent = count ? state.wish.opening + state.wish.closing : `—— 你的 ${getVehicle(profile.modelId).name}`;
  el.journeyTitle.setAttribute('aria-label', `亲爱的${name}，${el.wishOpening.textContent}` +
    (count ? `第 ${count} 个圣诞节。` : state.wish.closing));
  el.bottomPaint.textContent = paint.name;
  el.bottomPurchase.hidden = !profile.year;
  el.bottomPurchase.textContent = count ? `· ${purchaseLabel(profile.year, profile.month, 'dot')} 提车` : '';
  setSwatchStyle(el.paintBtnDot, paint);
  el.paintBtnName.textContent = paint.name;
  el.paintBtn.setAttribute('aria-label', `更换车漆，当前${paint.name}`);
  el.greeting.classList.remove('is-revealed', 'is-rite', 'is-moving', 'is-intro', 'is-complete', 'is-riting');
  el.greeting.style.removeProperty('--rite-k');
  splitInkGreeting();
  el.hintPill.classList.remove('is-visible');
  const hintSpans = $$('span', el.hintPill);
  if (hintSpans[0]) hintSpans[0].textContent = '轻点夜空放烟花';
  state.morphReady = false;
  setMorphUi('car');
}

function enterJourneyScreen() {
  state.inJourney = true;
  lobbySnow?.setActive(false);
  el.lobby.hidden = true;
  el.lobby.inert = true;
  // Reuse the lobby control so the fullscreen state follows the user into the scene.
  el.soundToggle.before(el.fullscreenToggle);
  el.journey.hidden = false;
  el.journey.inert = false;
  el.app.dataset.mode = 'journey';
  document.body.classList.add('is-journey');
  // Clean the address bar: the journey is a state, not a separate route.
  history.replaceState({}, '', location.pathname);
  el.journey.classList.remove('is-active');
  requestAnimationFrame(() => el.journey.classList.add('is-active'));
  startLoaderSequence();
  window.scrollTo(0, 0);
}

function hideLoader() {
  if (el.journeyLoader.classList.contains('is-hidden')) return;
  el.journeyLoader.classList.add('is-hidden');
  el.journeyLoader.setAttribute('aria-hidden', 'true');
  window.setTimeout(() => {
    if (state.inJourney && !state.riteActive && !el.letterDialog.open) el.stageCanvas.focus({ preventScroll: true });
  }, 760);
}

function showLoaderError(message) {
  state.loaderDone = true; state.loaderEnterScheduled = false;
  window.cancelAnimationFrame(state.loaderRaf); state.loaderRaf = 0;
  el.journeyLoader.classList.remove('is-hidden');
  el.journeyLoader.classList.add('has-error');
  el.journeyLoader.removeAttribute('aria-hidden');
  el.loaderTitle.textContent = '雪夜暂时走丢了';
  el.loaderText.textContent = message;
  el.loaderBar.hidden = true; el.loaderPercent.hidden = true; el.loaderStage.hidden = true;
  el.loaderSteps.forEach((step) => { step.classList.remove('is-active'); step.classList.remove('is-done'); });
  el.loaderRetry.hidden = false; el.loaderRetry.disabled = false;
}

async function prepareJourney(profile) {
  try {
    await beginPreload();
    if (state.model?.modelId !== profile.modelId) throw new Error('车模尚未准备就绪');
    await prepareStage(profile);
  } catch (error) {
    console.error('[Christmas] enter stage failed:', error);
    showLoaderError('3D 舞台没能点亮。请检查网络后再试一次，或换一个支持 WebGL 的浏览器。');
  }
}

async function prepareStage(profile) {
  if (!state.model) throw new Error('model missing');
  if (!state.stage) {
    // Two frames let layout settle so the canvas gets its final aspect ratio.
    await nextFrame(); await nextFrame();
    if (!el.stageCanvas) throw new Error('canvas missing');
    const { ChristmasStage } = await import('./scene/stage.js');
    state.stage = new ChristmasStage({
      canvas: el.stageCanvas,
      reducedMotion,
      callbacks: makeStageCallbacks(),
    });
    state.stage.setModel(state.model);
    state.stage.setDedication(profile.nickname);
    // Compile shaders + upload PBR textures while the loader still covers the
    // stage. Otherwise the first render freezes the rite's FLIP for seconds.
    await state.stage.warmUp(getPaint(profile.paintId, profile.modelId));
  }
  state.stagePrepared = true;
  // If the loading ring was waiting at its cap, give it a fresh frame.
  if (!state.loaderDone && !state.loaderRaf) state.loaderRaf = requestAnimationFrame(tickLoader);
}

function makeStageCallbacks() {
  return {
    onFirstFrame: () => {
      state.firstFrame = true;
      window.clearTimeout(preloadWatchdog); preloadWatchdog = 0;
    },
    onArrive: () => {
      el.greeting.classList.add('is-revealed');
      el.letterBtn.hidden = false;
      if (!reducedMotion) {
        const hint = $('span', el.hintPill);
        hint.textContent = '轻点车灯打招呼';
        window.setTimeout(() => {
          if (!state.userFired && state.stage.morphState === 'car') hint.textContent = '轻点车身变成树';
        }, 3400);
      }
      el.visitNumber.classList.remove('is-rolling');
      // The numeral has already made its big entrance during the rite; don't
      // replay the card-style roll after the car arrives again.
      if (state.ritePlayed || !state.profile.year) return;
      // Restart the roll animation reliably with a reflow.
      void el.visitNumber.offsetWidth;
      if (!reducedMotion) el.visitNumber.classList.add('is-rolling');
      window.clearTimeout(state.numberTimer);
      state.numberTimer = window.setTimeout(() => el.visitNumber.classList.remove('is-rolling'), 1300);
    },
    onHello: () => sound.hello(),
    onInputReady: () => {
      el.hintPill.classList.add('is-visible');
      state.morphReady = true;
      setMorphUi(state.stage?.morphState || 'car');
    },
    onMorphState: (phase) => {
      setMorphUi(phase);
      if (phase === 'toTree' || phase === 'car') $('span', el.hintPill).textContent = '轻点夜空放烟花';
      if (phase === 'toTree') sound.whoosh(0.12);
      else if (phase === 'tree') sound.chime();
      else if (phase === 'toText') sound.whoosh(-0.16);
      else if (phase === 'text') {
        sound.chime();
        window.setTimeout(() => sound.chime(), 220);
      } else if (phase === 'toCar') sound.whoosh(-0.08);
      else if (phase === 'car') sound.chime();
    },
    onAllGrown: () => {},
    onTreeLit: () => {},
    onBurst: ({ pan, scale, pattern }) => {
      sound.fireworkBurst(pan, clamp(scale, 0.7, 1.6), pattern);
    },
    onWhoosh: ({ pan }) => {
      sound.fireworkLaunch(pan);
    },
    onViewReset: () => showToast('视角已回到圣诞夜的正中央'),
    onUserFirework: () => {
      state.userFired = true;
      const hints = ['送你一颗心', '再放两朵有惊喜', '再放一朵试试'];
      $('span', el.hintPill).textContent = reducedMotion ? '再放一朵烟花' : hints[state.stage.userFireworks % 3];
    },
  };
}

async function retryFromLoader() {
  if (!state.lastLaunchProfile) return;
  el.loaderRetry.disabled = true;
  if (!state.model) {
    state.modelPromise = null;
    state.modelState = 'idle';
    beginPreload().catch(() => {});
  }
  startLoaderSequence();
  await prepareJourney(state.lastLaunchProfile);
}

/* ───────────────────────────── Start ───────────────────────────── */

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
