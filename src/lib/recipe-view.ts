import type { Basis, Recipe } from './recipe-schema';
import { basisLabel, factorText, formatBake, formatCount, formatGrams } from './format';
import {
  EGG_POOL_KEY,
  eggCount,
  equivalentBasis,
  haveKeyFor,
  limitFactor,
  targetFactor,
  type TargetInput,
} from './scale';

export interface ScaleInputs {
  target: TargetInput | null;
  haves: Record<string, number>;
}

export interface RowView {
  haveKey: string | null;
  baseText: string;
  baseSub: string | null;
  outText: string;
  outSub: string | null;
  short: boolean;
}

export type StatusKind = 'idle' | 'target' | 'ok' | 'short';

export interface RecipeView {
  factor: number;
  rows: RowView[];
  status: { kind: StatusKind; text: string };
  equivalentText: string | null;
  warningText: string | null;
}

const IDLE_TEXT = '在"我家有"填上不够的材料，可以填好几样。会自动按最缺的那样来算。';
const EPS = 0.005;

export function shortName(recipe: Recipe, haveKey: string): string {
  if (haveKey === EGG_POOL_KEY) return '鸡蛋';
  for (const group of recipe.groups) {
    for (const item of group.items) {
      if (haveKeyFor(item) === haveKey) return item.name;
    }
  }
  return haveKey;
}

function targetBasis(recipe: Recipe, target: TargetInput): Basis {
  if (target.type === 'count') {
    const b = recipe.basis as Extract<Basis, { type: 'count' }>;
    return { type: 'count', count: target.count, unit: b.unit, unit_en: b.unit_en };
  }
  return target as Basis;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function equivalentText(recipe: Recipe, f: number): string {
  const eq = equivalentBasis(recipe.basis, f);
  switch (eq.type) {
    case 'count':
      return `约 ${Math.round(eq.count)} ${eq.unit}`;
    case 'loaf':
      return `相当于约 ${basisLabel({ ...eq, capacity: Math.round(eq.capacity) })}的量`;
    case 'rect':
      return `相当于约 ${basisLabel({ ...eq, length: round1(eq.length), width: round1(eq.width) })}的量（长宽按同比例算）`;
    default:
      return `相当于约 ${basisLabel({ ...eq, size: round1(eq.size) })}的量`;
  }
}

export function buildView(recipe: Recipe, inputs: ScaleInputs): RecipeView {
  const { target, haves } = inputs;
  const t = targetFactor(recipe.basis, target);
  const { factor: L, shortKey } = limitFactor(recipe.groups, haves);
  const f = Math.min(t, L);
  const hasHave = shortKey !== null;
  const isShort = hasHave && L < t;

  const rows: RowView[] = [];
  for (const group of recipe.groups) {
    for (const item of group.items) {
      const haveKey = haveKeyFor(item);
      const short = isShort && haveKey !== null && haveKey === shortKey;
      if (item.grams === undefined) {
        const text = item.text as string;
        rows.push({ haveKey, baseText: text, baseSub: null, outText: text, outSub: null, short });
      } else if (item.egg) {
        const n = eggCount(item);
        rows.push({
          haveKey,
          baseText: `${formatCount(n)} 个`,
          baseSub: `${formatGrams(item.grams)}g`,
          outText: `${formatCount(n * f)} 个`,
          outSub: `${formatGrams(item.grams * f)}g`,
          short,
        });
      } else {
        rows.push({
          haveKey,
          baseText: `${formatGrams(item.grams)}g`,
          baseSub: null,
          outText: `${formatGrams(item.grams * f)}g`,
          outSub: null,
          short,
        });
      }
    }
  }

  const label = target ? basisLabel(targetBasis(recipe, target)) : '';
  let status: RecipeView['status'];
  if (isShort) {
    let text = `『${shortName(recipe, shortKey)}』最缺，按它算：全部 ${factorText(f)}`;
    if (target) text += `。${label}需要 ${factorText(t)}，家里的不够`;
    status = { kind: 'short', text };
  } else if (hasHave) {
    status = { kind: 'ok', text: `家里的够用 ✓ 全部 ${factorText(f)}` };
  } else if (target) {
    status = { kind: 'target', text: `按 ${label}计算：全部 ${factorText(f)}` };
  } else {
    status = { kind: 'idle', text: IDLE_TEXT };
  }

  const changed = Math.abs(f - 1) > EPS;
  const warningText = changed
    ? f < 1
      ? `⚠️ 烤温和时间不按比例换算，量变少通常要缩短时间，建议提前开始观察。配方：${formatBake(recipe.bake)}`
      : `⚠️ 烤温和时间不按比例换算，量变多通常要延长时间，建议多观察。配方：${formatBake(recipe.bake)}`
    : null;

  return {
    factor: f,
    rows,
    status,
    equivalentText: isShort && changed ? equivalentText(recipe, f) : null,
    warningText,
  };
}
