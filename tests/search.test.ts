import { describe, it, expect } from 'vitest';
import { buildSearchIndex, searchRecipes } from '../src/lib/search';
import { chiffon, cookies } from './fixtures/recipes';

const cheese = { ...cookies, title: '奶酪曲奇', groups: [{ items: [{ name: '奶油奶酪', grams: 100 }, { name: '淡奶油', grams: 30 }] }] };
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
