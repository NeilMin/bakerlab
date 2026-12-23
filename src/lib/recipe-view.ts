import type { Basis, Recipe } from './recipe-schema';
import { MESSAGES, type Lang } from '../i18n/ui';
import { itemName, itemText } from '../i18n/recipe-text';
import { basisLabel, factorText, formatBake, formatCount, formatGrams, formatTimed } from './format';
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

const EPS = 0.005;

export function shortName(recipe: Recipe, haveKey: string, lang: Lang = 'zh'): string {
  if (haveKey === EGG_POOL_KEY) return MESSAGES[lang].eggPoolName;
  for (const group of recipe.groups) {
    for (const item of group.items) {
      if (haveKeyFor(item) === haveKey) return itemName(item, lang);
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

function equivalentText(recipe: Recipe, f: number, lang: Lang): string {
  const m = MESSAGES[lang];
  const eq = equivalentBasis(recipe.basis, f);
  switch (eq.type) {
    case 'count':
      return m.eqCount(Math.round(eq.count), lang === 'en' ? eq.unit_en : eq.unit);
    case 'loaf':
      return m.eqPan(basisLabel({ ...eq, capacity: Math.round(eq.capacity) }, lang));
    case 'rect':
      return m.eqRect(basisLabel({ ...eq, length: round1(eq.length), width: round1(eq.width) }, lang));
    default:
      return m.eqPan(basisLabel({ ...eq, size: round1(eq.size) }, lang));
  }
}

export function buildView(recipe: Recipe, inputs: ScaleInputs, lang: Lang = 'zh'): RecipeView {
  const m = MESSAGES[lang];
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
        const text = itemText(item, lang) as string;
        rows.push({ haveKey, baseText: text, baseSub: null, outText: text, outSub: null, short });
      } else if (item.egg) {
        const n = eggCount(item);
        rows.push({
          haveKey,
          baseText: m.eggUnit(item.egg, formatCount(n)),
          baseSub: `${formatGrams(item.grams)}g`,
          outText: m.eggUnit(item.egg, formatCount(n * f)),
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

  const label = target ? basisLabel(targetBasis(recipe, target), lang) : '';
  let status: RecipeView['status'];
  if (isShort) {
    let text = m.statusShort(shortName(recipe, shortKey, lang), factorText(f));
    if (target) text += m.statusShortTarget(label, factorText(t));
    status = { kind: 'short', text };
  } else if (hasHave) {
    status = { kind: 'ok', text: m.statusOk(factorText(f)) };
  } else if (target) {
    status = { kind: 'target', text: m.statusTarget(label, factorText(f)) };
  } else {
    status = { kind: 'idle', text: m.idle };
  }

  const changed = Math.abs(f - 1) > EPS;
  let warningText: string | null = null;
  if (changed && recipe.bake) {
    warningText = f < 1 ? m.warnLess(formatBake(recipe.bake, lang)) : m.warnMore(formatBake(recipe.bake, lang));
  } else if (changed && recipe.steam) {
    warningText = m.warnSteam(formatTimed(recipe.steam, lang));
  } else if (changed && recipe.microwave) {
    warningText = m.warnMicrowave(formatTimed(recipe.microwave, lang));
  }

  return {
    factor: f,
    rows,
    status,
    equivalentText: isShort && changed ? equivalentText(recipe, f, lang) : null,
    warningText,
  };
}
