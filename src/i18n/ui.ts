import type { Category, EggType } from '../lib/recipe-schema';

export type Lang = 'zh' | 'en';
export const LANGS: readonly Lang[] = ['zh', 'en'];

export interface Messages {
  htmlLang: string;
  langNavLabel: string;
  tagline: string;
  noRecipes: string;
  search: string;
  searchLabel: string;
  all: string;
  category: Record<Category, string>;
  noPhoto: string;
  back: string;
  adaptedFrom: string;
  steps: (n: number) => string;
  notes: string;
  brandSub: string;
  stamp: string;
  clearTicks: string;
  timerDone: string;
  ariaTick: (n: number) => string;
  ariaTimer: (label: string) => string;
  ariaTimerRunning: (label: string, left: string) => string;
  ariaTimerDone: (label: string) => string;
  bakeHeading: string;
  steamHeading: string;
  microwaveHeading: string;
  notFound: string;
  barPan: (label: string) => string;
  barLoaf: (capacity: number, label: string) => string;
  barCount: (label: string) => string;
  ariaSize: string;
  ariaUnit: string;
  ariaLength: string;
  ariaWidth: string;
  ariaCapacity: string;
  ariaCount: string;
  ariaEggs: string;
  ariaHave: (name: string) => string;
  unitCun: string;
  headers: [string, string, string, string];
  reset: string;
  eggPlaceholder: string;
  eggHint: string;
  shortTag: string;
  linkedEggs: (n: string) => string;
  linkedTwo: (g: string) => string;
  linkedMany: (rows: number, g: string) => string;
  idle: string;
  statusShort: (name: string, f: string) => string;
  statusShortTarget: (label: string, t: string) => string;
  statusOk: (f: string) => string;
  statusTarget: (label: string, f: string) => string;
  warnLess: (bake: string) => string;
  warnMore: (bake: string) => string;
  warnSteam: (steam: string) => string;
  warnMicrowave: (stages: string) => string;
  eqCount: (n: number | string, unit: string) => string;
  eqPan: (label: string) => string;
  eqRect: (label: string) => string;
  eggPoolName: string;
  eggUnit: (egg: EggType, n: string) => string;
  resultsHeading: (q: string, n: number) => string;
  hitGrams: (name: string, g: string) => string;
  hitSeeRecipe: (name: string) => string;
  noResults: (q: string) => string;
  noCategory: string;
}

const zh: Messages = {
  htmlLang: 'zh-CN',
  langNavLabel: '语言',
  tagline: '我做成功过的烘焙配方',
  noRecipes: '还没有食谱，第一个快来了。',
  search: '搜索食谱或食材…',
  searchLabel: '搜索食谱或食材',
  all: '全部',
  category: { 蛋糕: '蛋糕', 吐司: '吐司', 饼干: '饼干', 其他: '其他' },
  noPhoto: '还没有成品照',
  back: '← 返回首页',
  adaptedFrom: '改编自',
  steps: (n) => `步骤（${n} 步）`,
  notes: '小贴士',
  brandSub: '烘焙笔记',
  stamp: '做成功',
  clearTicks: '清空打勾',
  timerDone: '时间到',
  ariaTick: (n) => `第 ${n} 步做完了`,
  ariaTimer: (label) => `开始 ${label}倒计时`,
  ariaTimerRunning: (label, left) => `${label}倒计时，还剩 ${left}`,
  ariaTimerDone: (label) => `${label}倒计时：时间到`,
  bakeHeading: '烘烤',
  steamHeading: '蒸制',
  microwaveHeading: '微波',
  notFound: '找不到这个页面',
  barPan: (label) => `想用的模具 ${label} →`,
  barLoaf: (capacity) => `吐司盒 ${capacity}g →`,
  barCount: (label) => `原来 ${label}，想做`,
  ariaSize: '想用的模具尺寸',
  ariaUnit: '单位',
  ariaLength: '长',
  ariaWidth: '宽',
  ariaCapacity: '吐司盒容量',
  ariaCount: '想做的数量',
  ariaEggs: '家里有几个鸡蛋',
  ariaHave: (name) => `家里的${name}`,
  unitCun: '寸',
  headers: ['材料 · 品牌', '成功配方', '我家有', '这次要用'],
  reset: '清空',
  eggPlaceholder: '个',
  eggHint: '填鸡蛋个数',
  shortTag: '⚠️最缺',
  linkedEggs: (n) => `按全部鸡蛋算，共需 ${n} 个`,
  linkedTwo: (g) => `两组合计 ${g}g`,
  linkedMany: (rows, g) => `${rows} 处合计 ${g}g`,
  idle: '在"我家有"填上不够的材料，可以填好几样。会自动按最缺的那样来算。',
  statusShort: (name, f) => `『${name}』最缺，按它算：全部 ${f}`,
  statusShortTarget: (label, t) => `。${label}需要 ${t}，家里的不够`,
  statusOk: (f) => `家里的够用 ✓ 全部 ${f}`,
  statusTarget: (label, f) => `按 ${label}计算：全部 ${f}`,
  warnLess: (bake) => `⚠️ 烤温和时间不按比例换算，量变少通常要缩短时间，建议提前开始观察。配方：${bake}`,
  warnMore: (bake) => `⚠️ 烤温和时间不按比例换算，量变多通常要延长时间，建议多观察。配方：${bake}`,
  warnSteam: (steam) => `⚠️ 蒸的时间不按比例换算，主要看每个的大小和厚度；一锅放不下就分批蒸。配方：${steam}`,
  warnMicrowave: (stages) => `⚠️ 微波时间不按比例换算：量多了要加时间，量少了要减时间，建议分次加热、边热边看。配方：${stages}`,
  eqCount: (n, unit) => `约 ${n} ${unit}`,
  eqPan: (label) => `相当于约 ${label}的量`,
  eqRect: (label) => `相当于约 ${label}的量（长宽按同比例算）`,
  eggPoolName: '鸡蛋',
  eggUnit: (_egg, n) => `${n} 个`,
  resultsHeading: (q, n) => `用到『${q}』的食谱（${n}）`,
  hitGrams: (name, g) => `${name} 用 ${g}g`,
  hitSeeRecipe: (name) => `${name} 用量见食谱`,
  noResults: (q) => `没有找到"${q}"相关的食谱`,
  noCategory: '没有这个种类的食谱',
};

const EN_EGG_UNITS: Record<EggType, [string, string]> = {
  whole: ['egg', 'eggs'],
  yolk: ['yolk', 'yolks'],
  white: ['white', 'whites'],
};

const en: Messages = {
  htmlLang: 'en',
  langNavLabel: 'Language',
  tagline: "Bakes I've made and tested myself",
  noRecipes: 'No recipes yet. The first one is coming soon.',
  search: 'Search recipes or ingredients…',
  searchLabel: 'Search recipes or ingredients',
  all: 'All',
  category: { 蛋糕: 'Cakes', 吐司: 'Bread', 饼干: 'Cookies', 其他: 'Other' },
  noPhoto: 'No photo yet',
  back: '← Home',
  adaptedFrom: 'Adapted from',
  steps: (n) => `Steps (${n})`,
  notes: 'Tips',
  brandSub: 'baking notes',
  stamp: 'Tried & true',
  clearTicks: 'Clear checks',
  timerDone: "Time's up",
  ariaTick: (n) => `Step ${n} done`,
  ariaTimer: (label) => `Start a timer for ${label}`,
  ariaTimerRunning: (label, left) => `${label} timer, ${left} left`,
  ariaTimerDone: (label) => `${label} timer: time's up`,
  bakeHeading: 'Baking',
  steamHeading: 'Steaming',
  microwaveHeading: 'Microwave',
  notFound: 'Page not found',
  barPan: (label) => `Recipe: ${label} → your pan`,
  barLoaf: (_capacity, label) => `Recipe: ${label} → your pan`,
  barCount: (label) => `Recipe makes ${label}; you want`,
  ariaSize: 'Your pan size',
  ariaUnit: 'Unit',
  ariaLength: 'Length',
  ariaWidth: 'Width',
  ariaCapacity: 'Loaf pan size',
  ariaCount: 'How many you want',
  ariaEggs: 'How many eggs you have',
  ariaHave: (name) => `${name} you have`,
  unitCun: 'in',
  headers: ['Ingredient · Brand', 'Recipe', 'I have', 'Use'],
  reset: 'Clear',
  eggPlaceholder: 'eggs',
  eggHint: 'Number of eggs',
  shortTag: '⚠️ runs out first',
  linkedEggs: (n) => `Whole eggs needed in total: ${n}`,
  linkedTwo: (g) => `Both rows together: ${g}g`,
  linkedMany: (rows, g) => `${rows} rows together: ${g}g`,
  idle: 'Fill in "I have" for anything you\'re short on — several is fine. The scarcest one sets the amount.',
  statusShort: (name, f) => `Short on ${name}: everything is ${f}`,
  statusShortTarget: (label, t) => `. Scaling for ${label} needs ${t}, but you don't have enough`,
  statusOk: (f) => `You have enough ✓ Everything ${f}`,
  statusTarget: (label, f) => `Scaled for ${label}: everything ${f}`,
  warnLess: (bake) =>
    `⚠️ Baking temperature and time don't scale. A smaller batch usually bakes faster, so start checking early. Recipe: ${bake}`,
  warnMore: (bake) =>
    `⚠️ Baking temperature and time don't scale. A bigger batch usually needs longer, so keep a close eye on it. Recipe: ${bake}`,
  warnSteam: (steam) =>
    `⚠️ Steaming time doesn't scale; it depends on the size and thickness of each piece. If they don't all fit, steam in batches. Recipe: ${steam}`,
  warnMicrowave: (stages) =>
    `⚠️ Microwave time doesn't scale. A bigger batch needs longer and a smaller one less, so heat in short bursts and check as you go. Recipe: ${stages}`,
  eqCount: (n, unit) => `About ${n} ${unit}`,
  eqPan: (label) => `About the amount for one ${label}`,
  eqRect: (label) => `About the amount for one ${label} (same proportions)`,
  eggPoolName: 'eggs',
  eggUnit: (egg, n) => `${n} ${EN_EGG_UNITS[egg][n === '1' ? 0 : 1]}`,
  resultsHeading: (q, n) => `Recipes with "${q}" (${n})`,
  hitGrams: (name, g) => `${name}: ${g}g`,
  hitSeeRecipe: (name) => `${name}: see recipe`,
  noResults: (q) => `No recipes found for "${q}"`,
  noCategory: 'No recipes in this category',
};

export const MESSAGES: Record<Lang, Messages> = { zh, en };
