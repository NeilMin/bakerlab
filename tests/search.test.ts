import { describe, it, expect } from 'vitest';
import { buildSearchIndex, searchRecipes } from '../src/lib/search';
import { chiffon, cookies } from './fixtures/recipes';

const cheese = { ...cookies, title: '奶酪曲奇', title_en: 'Cheese Cookies', groups: [{ items: [{ name: '奶油奶酪', grams: 100 }, { name: '淡奶油', grams: 30 }] }] };
const idx = buildSearchIndex(
  [{ id: 'chiffon', data: chiffon }, { id: 'cookies', data: cookies }, { id: 'cheese', data: cheese }],
  id => `/bakerlab/recipes/${id}/`,
);

describe('search', () => {
  it('sums split ingredient', () => {
    const hit = searchRecipes(idx, '细砂糖').ingredientHits;
    expect(hit).toEqual([{ id: 'chiffon', title: chiffon.title, href: '/bakerlab/recipes/chiffon/', ingredientName: '细砂糖', grams: 70 }]);
  });
  it('synonyms, case and spaces', () => {
    expect(searchRecipes(idx, ' 动物奶油 ').ingredientHits.map(h => h.ingredientName)).toEqual(['淡奶油']);
    expect(searchRecipes(idx, 'Cream Cheese').ingredientHits.map(h => h.ingredientName)).toEqual(['奶油奶酪']);
  });
  it('one query matching two ingredients lists both, sorted by grams', () => {
    expect(searchRecipes(idx, '奶油').ingredientHits.map(h => [h.ingredientName, h.grams])).toEqual([['奶油奶酪', 100], ['淡奶油', 30]]);
  });
  it('flour hits sorted by grams desc', () => {
    expect(searchRecipes(idx, '低粉').ingredientHits.map(h => h.id)).toEqual(['cookies', 'chiffon']);
  });
  it('text-only ingredient sorts last with null grams', () => {
    expect(searchRecipes(idx, '柠檬汁').ingredientHits[0].grams).toBeNull();
  });
  it('title hits and empty query', () => {
    expect(searchRecipes(idx, '曲奇').titleHits.map(e => e.id)).toEqual(['cookies', 'cheese']);
    expect(searchRecipes(idx, '  ')).toEqual({ query: '', titleHits: [], ingredientHits: [] });
  });
  it('鸡蛋 / 蛋 also hit egg-typed items, keeping their own names', () => {
    const names = (q: string) => searchRecipes(idx, q).ingredientHits.map(h => h.ingredientName);
    expect(names('鸡蛋')).toEqual(expect.arrayContaining(['蛋黄', '蛋白']));
    expect(names('蛋')).toEqual(expect.arrayContaining(['蛋黄', '蛋白', '全蛋液']));
  });
  it('a substring of an alias maps to its canonical name', () => {
    expect(searchRecipes(idx, '芝士').ingredientHits.map(h => h.ingredientName)).toEqual(['奶油奶酪']);
  });
});

describe('search (en)', () => {
  const idxEn = buildSearchIndex(
    [{ id: 'chiffon', data: chiffon }, { id: 'cookies', data: cookies }, { id: 'cheese', data: cheese }],
    id => `/bakerlab/en/recipes/${id}/`, 'en',
  );
  const names = (q: string) => searchRecipes(idxEn, q, 'en').ingredientHits.map(h => h.ingredientName);
  it('uses English names, sums split sugar, ignores case', () => {
    expect(searchRecipes(idxEn, 'Caster Sugar', 'en').ingredientHits).toEqual([
      { id: 'chiffon', title: '6-inch Chiffon Cake', href: '/bakerlab/en/recipes/chiffon/', ingredientName: 'granulated sugar', grams: 70 },
    ]);
    expect(searchRecipes(idxEn, 'caster sugar', 'en').ingredientHits.map(h => h.ingredientName)).toEqual(['granulated sugar']);
    expect(names('BUTTER')).toEqual(['butter']);
  });
  it('English synonyms and egg queries', () => {
    expect(names('icing sugar')).toEqual(['powdered sugar']);
    expect(names('whipping cream')).toEqual(['heavy cream']);
    expect(names('Eggs')).toEqual(expect.arrayContaining(['egg yolks', 'egg whites', 'beaten egg']));
  });
  it('English titles', () => {
    expect(searchRecipes(idxEn, 'cookies', 'en').titleHits.map(e => e.id)).toEqual(['cookies', 'cheese']);
  });
  it('ignores apostrophes, hyphens and spaces in English queries', () => {
    expect(names('confectioners sugar')).toEqual(['powdered sugar']);
    const bread = { ...cookies, title: '面包', title_en: 'Bread', groups: [{ items: [{ name: '中筋面粉', grams: 300 }] }] };
    const idxBread = buildSearchIndex([{ id: 'bread', data: bread }], id => `/bakerlab/en/recipes/${id}/`, 'en');
    expect(searchRecipes(idxBread, 'all purpose flour', 'en').ingredientHits.map(h => h.ingredientName)).toEqual(['all-purpose flour']);
    expect(searchRecipes(idxEn, '6 inch', 'en').titleHits.map(e => e.id)).toEqual(['chiffon']);
  });
});
