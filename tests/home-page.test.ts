// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { chiffon, cookies } from './fixtures/recipes';
import { buildSearchIndex } from '../src/lib/search';
import { initHomePage } from '../src/scripts/home-page';

const cheese = {
  ...cookies,
  title: '奶酪曲奇',
  title_en: 'Cheese Cookies',
  groups: [{ items: [{ name: '奶油奶酪', grams: 100 }, { name: '淡奶油', grams: 30 }] }],
};

// 按页面元素约定手动拼出最小的 DOM
function mount(lang: 'zh' | 'en' = 'zh'): HTMLElement {
  const base = lang === 'en' ? '/bakerlab/en' : '/bakerlab';
  const recipes = [
    { id: 'chiffon', data: chiffon },
    { id: 'cookies', data: cookies },
    { id: 'cheese', data: cheese },
  ];
  const index = buildSearchIndex(recipes, (id) => `${base}/recipes/${id}/`, lang);
  const root = document.createElement('div');
  root.setAttribute('data-home-root', '');
  if (lang === 'en') root.dataset.lang = 'en';
  const cards = recipes
    .map((r) => `<a data-card data-id="${r.id}" data-category="${r.data.category}" href="${base}/recipes/${r.id}/">${r.data.title}</a>`)
    .join('');
  root.innerHTML = `
    <script id="search-index" type="application/json">${JSON.stringify(index)}</script>
    <input data-search>
    <button data-chip="全部">全部</button><button data-chip="蛋糕">蛋糕</button><button data-chip="饼干">饼干</button>
    <section data-results hidden></section>
    <p data-empty hidden></p>
    <div>${cards}</div>`;
  document.body.append(root);
  initHomePage(root);
  return root;
}

function type(el: HTMLInputElement, v: string) {
  el.value = v;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

function visibleIds(root: HTMLElement): string[] {
  return [...root.querySelectorAll<HTMLElement>('[data-card]')].filter((c) => !c.hidden).map((c) => c.dataset.id!);
}

describe('home page controller', () => {
  it('ingredient search lists hits with grams and filters cards', () => {
    const root = mount();
    type(root.querySelector<HTMLInputElement>('[data-search]')!, '奶油');
    const results = root.querySelector('[data-results]')!.textContent!;
    expect(results).toContain('用到『奶油』的食谱（1）');
    expect(results.indexOf('奶油奶酪 用 100g')).toBeLessThan(results.indexOf('淡奶油 用 30g'));
    expect(visibleIds(root)).toEqual(['cheese']);
  });
  it('category chip filters and empty query restores', () => {
    const root = mount();
    root.querySelector<HTMLButtonElement>('[data-chip="蛋糕"]')!.click();
    expect(visibleIds(root)).toEqual(['chiffon']);
    root.querySelector<HTMLButtonElement>('[data-chip="全部"]')!.click();
    type(root.querySelector<HTMLInputElement>('[data-search]')!, '不存在的东西');
    expect(root.querySelector<HTMLElement>('[data-empty]')!.hidden).toBe(false);
    expect(root.querySelector('[data-empty]')!.textContent).toBe('没有找到"不存在的东西"相关的食谱');
    type(root.querySelector<HTMLInputElement>('[data-search]')!, '');
    expect(visibleIds(root)).toEqual(['chiffon', 'cookies', 'cheese']);
  });
  it('title hits show their cards and category stacks on search', () => {
    const root = mount();
    type(root.querySelector<HTMLInputElement>('[data-search]')!, '曲奇');
    expect(visibleIds(root)).toEqual(['cookies', 'cheese']);
    root.querySelector<HTMLButtonElement>('[data-chip="蛋糕"]')!.click();
    expect(visibleIds(root)).toEqual([]);
  });
});

describe('home page controller (en)', () => {
  it('English results and empty text', () => {
    const root = mount('en');
    type(root.querySelector<HTMLInputElement>('[data-search]')!, 'butter');
    expect(root.querySelector('[data-results]')!.textContent).toContain('Recipes with "butter" (1)');
    expect(root.querySelector('[data-results]')!.textContent).toContain('butter: 150g');
    type(root.querySelector<HTMLInputElement>('[data-search]')!, 'xyz');
    expect(root.querySelector('[data-empty]')!.textContent).toBe('No recipes found for "xyz"');
  });
});
