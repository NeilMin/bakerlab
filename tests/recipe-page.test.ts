// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { chiffon } from './fixtures/recipes';
import type { Recipe } from '../src/lib/recipe-schema';
import { haveKeyFor } from '../src/lib/scale';
import { initRecipePage } from '../src/scripts/recipe-page';

// 按页面元素约定手动拼出最小的 DOM
function mount(recipe: Recipe, lang?: 'en'): HTMLElement {
  const root = document.createElement('div');
  root.setAttribute('data-recipe-root', '');
  if (lang) root.dataset.lang = lang;
  let rows = '';
  let i = 0;
  for (const group of recipe.groups) {
    for (const item of group.items) {
      const key = haveKeyFor(item);
      rows += `<tr data-row="${i++}"><td>${item.name}</td><td></td><td>${
        key === null ? '' : `<input data-have-key="${key}" inputmode="decimal">`
      }</td><td><span data-out></span><small data-out-sub></small></td></tr>`;
    }
  }
  root.innerHTML = `
    <script id="recipe-data" type="application/json">${JSON.stringify(recipe)}</script>
    <input data-target="size" inputmode="decimal">
    <select data-target="unit"><option value="寸" selected>寸</option><option value="cm">cm</option></select>
    <p data-status></p><p data-equivalent hidden></p>
    <button data-reset>清空</button>
    <table><tbody>${rows}</tbody></table>
    <p data-warning hidden></p>`;
  document.body.append(root);
  initRecipePage(root);
  return root;
}

function type(el: HTMLInputElement, v: string) {
  el.value = v;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('recipe page controller', () => {
  it('mirrors linked inputs and marks both rows', () => {
    const root = mount(chiffon);
    const sugar = root.querySelectorAll<HTMLInputElement>('input[data-have-key="细砂糖"]');
    type(sugar[0], '50');
    expect(sugar[1].value).toBe('50');
    expect(root.querySelectorAll('tr.short').length).toBe(2);
    expect(root.querySelector('[data-status]')!.textContent).toBe('『细砂糖』最缺，按它算：全部 ×0.71');
  });
  it('pools egg inputs and accepts full-width digits', () => {
    const root = mount(chiffon);
    const eggs = root.querySelectorAll<HTMLInputElement>('input[data-have-key="eggs"]');
    type(eggs[1], '２');
    expect(eggs[0].value).toBe('２');
    expect(root.querySelector('tr[data-row="0"] [data-out]')!.textContent).toBe('2 个');
  });
  it('target size and reset', () => {
    const root = mount(chiffon);
    type(root.querySelector<HTMLInputElement>('[data-target="size"]')!, '4');
    expect(root.querySelector('[data-status]')!.textContent).toBe('按 4 寸圆模计算：全部 ×0.44');
    expect(root.querySelector<HTMLElement>('[data-warning]')!.hidden).toBe(false);
    root.querySelector<HTMLButtonElement>('[data-reset]')!.click();
    expect(root.querySelector('[data-status]')!.textContent).toContain('在"我家有"填上不够的材料');
    expect(root.querySelector<HTMLElement>('[data-warning]')!.hidden).toBe(true);
  });
});

describe('recipe page bump', () => {
  it('bumps only the outputs that changed', () => {
    const root = mount(chiffon);
    expect(root.querySelectorAll('[data-out].bump').length).toBe(0);
    type(root.querySelector<HTMLInputElement>('[data-target="size"]')!, '8');
    const rows = [...root.querySelectorAll('tr[data-row]')];
    // 柠檬汁那行（"几滴"）文字不变，不跳；面粉那行变了，要跳
    const lemon = rows.find((r) => r.textContent!.includes('柠檬汁'))!;
    const flour = rows.find((r) => r.textContent!.includes('低筋面粉'))!;
    expect(flour.querySelector('[data-out]')!.classList.contains('bump')).toBe(true);
    expect(lemon.querySelector('[data-out]')!.classList.contains('bump')).toBe(false);
  });
});

describe('recipe page controller (en)', () => {
  it('English status, egg units and reset', () => {
    const root = mount(chiffon, 'en');
    const sugar = root.querySelectorAll<HTMLInputElement>('input[data-have-key="细砂糖"]');
    type(sugar[0], '50');
    expect(root.querySelector('[data-status]')!.textContent).toBe('Short on granulated sugar: everything is ×0.71');
    root.querySelector<HTMLButtonElement>('[data-reset]')!.click();
    const eggs = root.querySelectorAll<HTMLInputElement>('input[data-have-key="eggs"]');
    type(eggs[0], '2');
    expect(root.querySelector('tr[data-row="0"] [data-out]')!.textContent).toBe('2 yolks');
    root.querySelector<HTMLButtonElement>('[data-reset]')!.click();
    expect(root.querySelector('[data-status]')!.textContent).toContain('Fill in "I have"');
  });
});
