// Output time in seconds. The original camera cuts, flashes and fireworks stay
// on their own 28 s score clock. The two clocks overlap during the drive.
export const FPS = 60;
export const SCORE_START = 8;
export const DURATION = SCORE_START + 28;
export const FRAMES = DURATION * FPS;
export const SCENE_START = 5.5;
export const DRIVE_START = 6;
export const PARK_AT = 9.6;
export const TITLE_AT = 10;
export const FIRST_CUT = SCORE_START + 5;
export const frameAt = (seconds) => Math.round(seconds * FPS);

export const samples = [
  [1.42, '问候落笔'], [4.6, '完整问候'], [6.25, '远景驶入'], [8.1, '驶近'],
  [9.9, '中央停稳'], [11.65, '片头'], [13.5, '后车牌'], [15.1, '前车牌'],
  [17.9, '提车信息'], [23.95, '圣诞树'], [27.8, '祝福'], [33.43, '片尾'],
].map(([seconds, name]) => [frameAt(seconds), name]);

// World X is the car's forward axis. A rolling start eases into braking, with
// exactly zero speed at the mark. The stage spins the wheels from travelled X.
export function driveX(seconds) {
  if (seconds >= PARK_AT) return 0;
  const u = Math.max(0, (seconds - DRIVE_START) / (PARK_AT - DRIVE_START));
  return -18 * (1 - u) ** 2 * (1 + 0.55 * u);
}
