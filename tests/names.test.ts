import { describe, it, expect } from 'vitest';
import { canonicalName, ingredientKey } from '../src/lib/names';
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
