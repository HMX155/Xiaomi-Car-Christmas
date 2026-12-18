/**
 * Official Xiaomi YU7 paint options, checked on xiaomiev.com on 2026-12-17.
 * Names come from the YU7 Max configurator. Swatch values were sampled from
 * the official paint chips; body / highlight / low values are art-directed
 * variants tuned for the night-time PBR scene, not manufacturer paint codes.
 */
export const PAINTS = [
  {
    id: 'titanium', name: '钛金属色', en: 'Titanium Silver', default: true,
    swatch: '#aeb0b3', body: '#9ea2a7', highlight: '#eef1f4', low: '#5a6069', glow: '#dfe7ff',
    copy: '冷银底色里藏着一点暖光，像雪后初晴。',
  },
  {
    id: 'emerald', name: '宝石绿', en: 'Emerald Green',
    swatch: '#56ab76', body: '#2f8f60', highlight: '#8be0ae', low: '#0a3524', glow: '#7dffb4',
    copy: '来自哥伦比亚绿宝石的深邃清透。',
  },
  {
    id: 'champagne', name: '流金粉', en: 'Champagne Pink',
    swatch: '#d5c3c1', body: '#c3aeab', highlight: '#fff0e9', low: '#7e6769', glow: '#ffe0d2',
    copy: '香槟色的柔光，落在圣诞夜的雪上。',
  },
  {
    id: 'pearl', name: '珍珠白', en: 'Pearl White',
    swatch: '#d6d7db', body: '#d8dadd', highlight: '#ffffff', low: '#9297a1', glow: '#f1f5ff',
    copy: '像一颗被月光擦亮的珍珠。',
  },
  {
    id: 'ash', name: '火山灰', en: 'Volcanic Grey',
    swatch: '#393b40', body: '#373b42', highlight: '#858a93', low: '#14161a', glow: '#c5d0e0',
    copy: '低调而克制的火山灰，越夜越有层次。',
  },
  {
    id: 'indigo', name: '靛石绿', en: 'Indigo Stone Green',
    swatch: '#002d2b', body: '#0b3e3c', highlight: '#2c9788', low: '#021817', glow: '#56e2c2',
    copy: '深绿与蓝绿在高光之间悄悄流动。',
  },
  {
    id: 'aurora', name: '霞光紫', en: 'Aurora Purple',
    swatch: '#75627a', body: '#7f6b85', highlight: '#d0b2da', low: '#3b2d43', glow: '#d7b2ff',
    copy: '暮色与霞光调成的紫，温柔又神秘。',
  },
  {
    id: 'cherry', name: '车厘子红', en: 'Cherry Red',
    swatch: '#5b0409', body: '#8a0c19', highlight: '#ef4c59', low: '#30050a', glow: '#ff7a83',
    copy: '圣诞节最应景的一抹浓郁红。',
  },
  {
    // Xiaomi EV's official 2025-07-04 color reveal: 影青色 / Shadow Teal.
    // The swatch value is the mean of the official paint-chip panel; the
    // body / highlight / low values are night-scene PBR art direction.
    id: 'shadowteal', name: '影青色', en: 'Shadow Teal',
    swatch: '#b5cad1', body: '#8caeb5', highlight: '#e5f4f4', low: '#496970', glow: '#baf5ee',
    copy: '灵感源自温润如玉的影青瓷，青中泛白、白里透青，如冰似玉。',
  },
];

export const DEFAULT_PAINT = PAINTS.find((p) => p.default) || PAINTS[0];

// First-generation SU7, in launch configuration. The colours are approximations
// tuned for this scene's lighting, not factory paint formulae.
export const SU7_PAINTS = [
  {
    id: 'gulf', name: '海湾蓝', en: 'Aqua Blue', default: true,
    swatch: '#32c5e8', body: '#32c5e8', highlight: '#b4f4ff', low: '#036489', glow: '#75deff',
    copy: '把一片晴朗的海湾，带进雪夜。',
  },
  {
    id: 'grey', name: '雅灰', en: 'Elegant Grey',
    swatch: '#a3a8ac', body: '#91999e', highlight: '#e5ebed', low: '#454b51', glow: '#dae6ef',
    copy: '淡淡的银灰，映着树梢的星光。',
  },
  {
    id: 'olive', name: '橄榄绿', en: 'Olive Green',
    swatch: '#81836a', body: '#72765a', highlight: '#d1ceaa', low: '#313829', glow: '#d7e5a2',
    copy: '松枝旁的一抹橄榄绿，透着暖金。',
  },
  PAINTS.find(p => p.id === 'pearl'),
  {
    id: 'diamond', name: '钻石黑', en: 'Diamond Black',
    swatch: '#25262c', body: '#17191e', highlight: '#656a76', low: '#050608', glow: '#acbbda',
    copy: '漆黑的车身上，星星一颗颗亮起来。',
  },
  {
    id: 'meteor', name: '流星蓝', en: 'Meteor Blue',
    swatch: '#475e89', body: '#324d7c', highlight: '#96b4e0', low: '#101b39', glow: '#92beff',
    copy: '一颗流星划过，留下深蓝的余光。',
  },
  PAINTS.find(p => p.id === 'aurora'),
  {
    id: 'lava', name: '熔岩橙', en: 'Lava Orange',
    swatch: '#f26b31', body: '#eb521d', highlight: '#ffc38c', low: '#812007', glow: '#ffac66',
    copy: '像壁炉里的火焰，照暖落下的雪。',
  },
  {
    id: 'basalt', name: '寒武岩灰', en: 'Basalt Grey',
    swatch: '#53565c', body: '#46494e', highlight: '#a3aab4', low: '#1c1e23', glow: '#c0cde0',
    copy: '岩石的深灰里，藏着雪山的冷光。',
  },
];

// Xiaomi SkyNomad launch colours. Swatches sample the official colour chips.
// The body colours are tuned for our snow scene and shared across the two SUVs.
const skynomad = {
  valley: {
    id: 'valley', name: '蝴蝶谷蓝', en: 'Butterfly Valley Blue',
    swatch: '#1e5980', body: '#206493', highlight: '#86bcdb', low: '#012e54', glow: '#8bd4ff',
    copy: '像蓝蝶合拢翅膀时，留在山谷里的那一抹蓝。',
  },
  mountain: {
    id: 'mountain', name: '远山青', en: 'Mountain Teal',
    swatch: '#49656c', body: '#52777f', highlight: '#a8c8cc', low: '#1b333d', glow: '#abdedf',
    copy: '山色融进薄雾，一路青黛，一路雪。',
  },
  ash: { ...PAINTS.find(p => p.id === 'ash'), swatch: '#36383d', body: '#383b41' },
  khaki: {
    id: 'khaki', name: '冷卡其', en: 'Cool Khaki',
    swatch: '#b7b2a3', body: '#b5ae9c', highlight: '#eee9d8', low: '#716b5f', glow: '#eee2c6',
    copy: '细沙般的浅卡其，映着冬日的清光。',
  },
  pearl: { ...PAINTS.find(p => p.id === 'pearl'), swatch: '#ced1d7' },
  obsidian: {
    id: 'obsidian', name: '曜石黑', en: 'Obsidian Black',
    swatch: '#131519', body: '#111317', highlight: '#464c55', low: '#030306', glow: '#b3c6da',
    copy: '夜色落在车身，沿着肩线映出一串星光。',
  },
  wine: {
    id: 'wine', name: '酒红', en: 'Wine Red',
    swatch: '#37151d', body: '#641c2c', highlight: '#ae687a', low: '#21060d', glow: '#ffa6b2',
    copy: 'N90 Max 专属的深酒红，像冬夜里的一杯热红酒。',
  },
};
const { valley, mountain, ash, khaki, pearl, obsidian, wine } = skynomad;
export const N70_PAINTS = [{ ...valley, default: true }, mountain, ash, khaki, pearl, obsidian];
export const N90_PAINTS = [
  { ...mountain, default: true }, wine, ash, khaki, pearl, obsidian,
  // Announced for the seven-seat N90 Max on July 30, absent from the December configurator.
  { ...valley, launchOnly: true, copy: 'N90 Max 发布配色。蓝色的山谷里，雪正在落下。' },
];

export const VEHICLES = {
  yu7: { id: 'yu7', name: 'YU7', year: 2025, month: 6, paints: PAINTS },
  su7: { id: 'su7', name: 'SU7', year: 2024, month: 3, paints: SU7_PAINTS },
  n70: { id: 'n70', name: 'N70 Max', year: 2026, month: 9, paints: N70_PAINTS, detail: '小米澎程 · 五座' },
  n90: { id: 'n90', name: 'N90 Max', year: 2026, month: 9, paints: N90_PAINTS, detail: '小米澎程 · 七座' },
};
export function getVehicle(id) {
  return Object.hasOwn(VEHICLES, id) ? VEHICLES[id] : VEHICLES.yu7;
}
export function getPaint(id, modelId = 'yu7') {
  const { paints } = getVehicle(modelId);
  return paints.find(p => p.id === id) || paints[0];
}
