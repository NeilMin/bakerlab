import { describe, it, expect } from 'vitest';
import { canonicalName, ingredientKey, englishName, englishCanonicalsForQuery } from '../src/lib/names';
import { INGREDIENTS_EN, SYNONYMS_EN } from '../src/data/ingredients-en';
import { assertSlug } from '../src/lib/slug';

describe('canonicalName', () => {
  it('maps aliases and trims', () => {
    expect(canonicalName('低粉')).toBe('低筋面粉');
    expect(canonicalName(' 淡奶油 ')).toBe('淡奶油');
    expect(canonicalName('动物奶油')).toBe('淡奶油');
    expect(canonicalName('Cream Cheese')).toBe('奶油奶酪');
    expect(canonicalName('白砂糖')).toBe('细砂糖');
    expect(canonicalName('黄油')).toBe('黄油');
  });
});
describe('ingredientKey', () => {
  it('is canonical name plus egg type', () => {
    expect(ingredientKey({ name: '蛋黄', egg: 'yolk' })).toBe('蛋黄#yolk');
    expect(ingredientKey({ name: '白砂糖' })).toBe('细砂糖');
  });
});
describe('assertSlug', () => {
  it('accepts lowercase ascii slugs only', () => {
    expect(() => assertSlug('example-chiffon')).not.toThrow();
    for (const bad of ['奶油蛋糕', 'Chiffon', 'a_b', '-a', 'a--b']) expect(() => assertSlug(bad)).toThrow();
  });
});

describe('englishName', () => {
  it('goes through canonical name', () => {
    expect(englishName('白砂糖')).toBe('granulated sugar');
    expect(englishName('低粉')).toBe('cake flour');
    expect(englishName('蛋黄')).toBe('egg yolks');
    expect(englishName('不存在的材料')).toBeUndefined();
  });
  it('covers every ingredient used by the shipped recipes and fixtures', () => {
    for (const n of ['蛋黄','细砂糖','牛奶','玉米油','低筋面粉','蛋白','柠檬汁','黄油','糖粉','全蛋液','盐','全蛋','高筋面粉','水','奶油奶酪','淡奶油','杏仁粉','芭乐酱','抹茶粉'])
      expect(englishName(n), n).toBeDefined();
  });
});
describe('SYNONYMS_EN', () => {
  it('only points at dictionary names', () => {
    const values = new Set(Object.values(INGREDIENTS_EN));
    for (const k of Object.keys(SYNONYMS_EN)) expect(values.has(k), k).toBe(true);
  });
  it('englishCanonicalsForQuery matches whole or partial aliases', () => {
    expect(englishCanonicalsForQuery('icing sugar')).toEqual(['powdered sugar']);
    expect(englishCanonicalsForQuery('whipping')).toEqual(['heavy cream']);
  });
});
