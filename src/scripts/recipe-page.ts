import type { Recipe, SizeUnit } from '../lib/recipe-schema';
import { parseAmount } from '../lib/format';
import { buildView } from '../lib/recipe-view';
import type { TargetInput } from '../lib/scale';

export function initRecipePage(root: HTMLElement): void {
  const recipe = JSON.parse(root.querySelector('#recipe-data')!.textContent!) as Recipe;
  const lang = root.dataset.lang === 'en' ? 'en' : 'zh';
  const basis = recipe.basis;

  const targetEl = (name: string) => root.querySelector<HTMLInputElement>(`[data-target="${name}"]`);
  const unitEl = root.querySelector<HTMLSelectElement>('[data-target="unit"]');
  const status = root.querySelector<HTMLElement>('[data-status]');
  const equivalent = root.querySelector<HTMLElement>('[data-equivalent]');
  const warning = root.querySelector<HTMLElement>('[data-warning]');
  const haveInputs = () => root.querySelectorAll<HTMLInputElement>('input[data-have-key]');
  const defaultUnit = 'unit' in basis ? basis.unit : '';

  const num = (name: string) => parseAmount(targetEl(name)?.value ?? '');

  function readTarget(): TargetInput | null {
    switch (basis.type) {
      case 'round':
      case 'square': {
        const size = num('size');
        return size === null ? null : { type: basis.type, size, unit: (unitEl?.value ?? defaultUnit) as SizeUnit };
      }
      case 'rect': {
        const length = num('length');
        const width = num('width');
        return length === null || width === null ? null : { type: 'rect', length, width };
      }
      case 'loaf': {
        const capacity = num('capacity');
        return capacity === null ? null : { type: 'loaf', capacity };
      }
      case 'count': {
        const count = num('count');
        return count === null ? null : { type: 'count', count };
      }
    }
  }

  function setOptional(el: HTMLElement | null, text: string | null) {
    if (!el) return;
    el.textContent = text ?? '';
    el.hidden = !text;
  }

  let firstRender = true;

  // 数字有变化的格子轻轻跳一下（重新加 class 才能重播动画）
  function bump(el: HTMLElement) {
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }

  function render() {
    const haves: Record<string, number> = {};
    for (const input of haveInputs()) {
      const v = parseAmount(input.value);
      if (v !== null) haves[input.dataset.haveKey!] = v;
    }
    const view = buildView(recipe, { target: readTarget(), haves }, lang);
    view.rows.forEach((row, i) => {
      const tr = root.querySelector<HTMLElement>(`tr[data-row="${i}"]`);
      if (!tr) return;
      tr.classList.toggle('short', row.short);
      const out = tr.querySelector<HTMLElement>('[data-out]')!;
      const changed = out.textContent !== row.outText;
      out.textContent = row.outText;
      if (changed && !firstRender) bump(out);
      const sub = tr.querySelector('[data-out-sub]');
      if (sub) sub.textContent = row.outSub ?? '';
    });
    if (status) {
      status.dataset.kind = view.status.kind;
      status.textContent = view.status.text;
    }
    setOptional(equivalent, view.equivalentText);
    setOptional(warning, view.warningText);
    firstRender = false;
  }

  root.addEventListener('input', (e) => {
    const el = e.target as HTMLElement;
    if (el instanceof HTMLInputElement && el.dataset.haveKey) {
      for (const other of haveInputs()) {
        if (other !== el && other.dataset.haveKey === el.dataset.haveKey) other.value = el.value;
      }
    }
    render();
  });
  // 单位下拉框触发的是 change 事件
  root.addEventListener('change', (e) => {
    if (e.target === unitEl) render();
  });

  root.querySelector('[data-reset]')?.addEventListener('click', () => {
    root.querySelectorAll<HTMLInputElement>('input').forEach((i) => (i.value = ''));
    if (unitEl) unitEl.value = defaultUnit;
    render();
  });

  render();
}
