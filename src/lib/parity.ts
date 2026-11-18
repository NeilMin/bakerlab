import type { Recipe } from './recipe-schema';
import { buildView, type RecipeView, type ScaleInputs } from './recipe-view';
import { needsByHaveKey, type TargetInput } from './scale';

const NUM_RE = /\d+(?:\.\d+)?/g;

export function rowNumbers(view: RecipeView): string[] {
  const out: string[] = [];
  for (const r of view.rows) {
    for (const s of [r.baseText, r.baseSub, r.outText, r.outSub]) {
      if (s) out.push(...(s.match(NUM_RE) ?? []));
    }
  }
  return out;
}

function targetsFor(recipe: Recipe): { label: string; target: TargetInput }[] {
  const b = recipe.basis;
  const out: { label: string; target: TargetInput }[] = [];
  for (const [k, name] of [[0.5, '大约一半'], [2, '大约两倍']] as const) {
    if (b.type === 'count') out.push({ label: name, target: { type: 'count', count: b.count * k } });
    if (b.type === 'loaf') out.push({ label: name, target: { type: 'loaf', capacity: b.capacity * k } });
  }
  for (const [k, name] of [[0.7, '缩小'], [1.4, '放大']] as const) {
    if (b.type === 'round' || b.type === 'square') {
      out.push({ label: name, target: { type: b.type, size: b.size * k, unit: b.unit } });
    }
    if (b.type === 'rect') {
      out.push({ label: name, target: { type: 'rect', length: b.length * k, width: b.width * k } });
    }
  }
  return out;
}

export function parityProblems(recipe: Recipe): string[] {
  const cases: { label: string; inputs: ScaleInputs }[] = [{ label: '什么都不填', inputs: { target: null, haves: {} } }];
  for (const { label, target } of targetsFor(recipe)) cases.push({ label: `目标「${label}」`, inputs: { target, haves: {} } });
  for (const [key, need] of needsByHaveKey(recipe.groups)) {
    cases.push({ label: `「我家有」${key} 填一半`, inputs: { target: null, haves: { [key]: need / 2 } } });
  }

  const problems: string[] = [];
  for (const { label, inputs } of cases) {
    const zh = buildView(recipe, inputs, 'zh');
    const en = buildView(recipe, inputs, 'en');
    if (zh.factor !== en.factor) problems.push(`${label}：缩放倍数不同（中文 ${zh.factor}，英文 ${en.factor}）`);
    if (zh.status.kind !== en.status.kind) {
      problems.push(`${label}：状态不同（中文 ${zh.status.kind}，英文 ${en.status.kind}）`);
    }
    const zn = rowNumbers(zh).join(' ');
    const en2 = rowNumbers(en).join(' ');
    if (zn !== en2) problems.push(`${label}：各行数字不同（中文「${zn}」，英文「${en2}」）`);
  }
  return problems;
}

export function assertParity(id: string, recipe: Recipe): void {
  const problems = parityProblems(recipe);
  if (problems.length > 0) throw new Error(`食谱「${id}」中英文算出的数字不一致：${problems.join('；')}`);
}
