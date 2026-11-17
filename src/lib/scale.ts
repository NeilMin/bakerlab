import type { Basis, EggType, Ingredient, IngredientGroup, SizeUnit } from './recipe-schema';
import { ingredientKey } from './names';

export const EGG_GRAMS: Record<EggType, number> = { whole: 50, yolk: 17, white: 33 };
export const CM_PER_CUN = 2.54;
export const EGG_POOL_KEY = 'eggs';

export type TargetInput =
  | { type: 'round' | 'square'; size: number; unit: SizeUnit }
  | { type: 'rect'; length: number; width: number }
  | { type: 'loaf'; capacity: number }
  | { type: 'count'; count: number };

const isPos = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;
const toCm = (size: number, unit: SizeUnit) => (unit === '寸' ? size * CM_PER_CUN : size);

export function targetFactor(basis: Basis, target: TargetInput | null): number {
  if (!target || target.type !== basis.type) return 1;
  switch (target.type) {
    case 'round':
    case 'square': {
      const b = basis as Extract<Basis, { size: number }>;
      if (!isPos(target.size) || !isPos(b.size)) return 1;
      return (toCm(target.size, target.unit) / toCm(b.size, b.unit)) ** 2;
    }
    case 'rect': {
      const b = basis as Extract<Basis, { type: 'rect' }>;
      if (!isPos(target.length) || !isPos(target.width)) return 1;
      return (target.length * target.width) / (b.length * b.width);
    }
    case 'loaf': {
      const b = basis as Extract<Basis, { type: 'loaf' }>;
      return isPos(target.capacity) ? target.capacity / b.capacity : 1;
    }
    case 'count': {
      const b = basis as Extract<Basis, { type: 'count' }>;
      return isPos(target.count) ? target.count / b.count : 1;
    }
  }
}

export function haveKeyFor(item: Ingredient): string | null {
  if (item.grams === undefined) return null;
  return item.egg ? EGG_POOL_KEY : ingredientKey(item);
}

export function eggCount(item: Ingredient): number {
  if (!item.egg || item.grams === undefined) return 0;
  return item.grams / EGG_GRAMS[item.egg];
}

export function needsByHaveKey(groups: IngredientGroup[]): Map<string, number> {
  const needs = new Map<string, number>();
  let whole = 0;
  let yolk = 0;
  let white = 0;
  for (const group of groups) {
    for (const item of group.items) {
      const key = haveKeyFor(item);
      if (key === null) continue;
      if (item.egg) {
        const n = eggCount(item);
        if (item.egg === 'whole') whole += n;
        else if (item.egg === 'yolk') yolk += n;
        else white += n;
      } else {
        needs.set(key, (needs.get(key) ?? 0) + (item.grams as number));
      }
    }
  }
  if (whole + yolk + white > 0) needs.set(EGG_POOL_KEY, whole + Math.max(yolk, white));
  return needs;
}

export function limitFactor(
  groups: IngredientGroup[],
  haves: Record<string, number>,
): { factor: number; shortKey: string | null } {
  const needs = needsByHaveKey(groups);
  let factor = Infinity;
  let shortKey: string | null = null;
  for (const [key, have] of Object.entries(haves)) {
    const need = needs.get(key);
    if (need === undefined || !(need > 0) || !isPos(have)) continue;
    const ratio = have / need;
    if (ratio < factor) {
      factor = ratio;
      shortKey = key;
    }
  }
  return { factor, shortKey };
}

export function equivalentBasis(basis: Basis, f: number): Basis {
  const root = Math.sqrt(f);
  switch (basis.type) {
    case 'round':
    case 'square':
      return { ...basis, size: basis.size * root };
    case 'rect':
      return { ...basis, length: basis.length * root, width: basis.width * root };
    case 'loaf':
      return { ...basis, capacity: basis.capacity * f };
    case 'count':
      return { ...basis, count: basis.count * f };
  }
}
