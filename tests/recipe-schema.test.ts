import { describe, it, expect } from 'vitest';
import { recipeSchema } from '../src/lib/recipe-schema';
import { chiffon, cookies, rectCake } from './fixtures/recipes';

const ok = (r: unknown) => recipeSchema.safeParse(r).success;
const withItem = (item: object) => ({ ...cookies, groups: [{ items: [item] }] });

describe('recipeSchema', () => {
  it('accepts the fixtures', () => {
    expect(ok(chiffon)).toBe(true); expect(ok(cookies)).toBe(true); expect(ok(rectCake)).toBe(true);
  });
  it('accepts a YAML-style date string', () => {
    expect(ok({ ...cookies, added: '2026-11-16' })).toBe(true);
  });
  it('requires grams or text on every ingredient', () => {
    expect(ok(withItem({ name: '黄油' }))).toBe(false);
  });
  it('requires grams on egg rows', () => {
    expect(ok(withItem({ name: '蛋黄', text: '3个', egg: 'yolk' }))).toBe(false);
  });
  it('bake stage needs tempC xor (topC and bottomC)', () => {
    expect(ok({ ...cookies, bake: [{ tempC: 165, topC: 160, bottomC: 150, time: '1' }] })).toBe(false);
    expect(ok({ ...cookies, bake: [{ topC: 160, time: '1' }] })).toBe(false);
  });
  it('rejects unknown category and incomplete rect basis', () => {
    expect(ok({ ...cookies, category: '甜品' })).toBe(false);
    expect(ok({ ...rectCake, basis: { type: 'rect', length: 20 } })).toBe(false);
  });
  it('accepts only http(s) source urls', () => {
    expect(ok({ ...cookies, source: { url: 'https://example.com/a' } })).toBe(true);
    expect(ok({ ...cookies, source: { url: 'javascript:alert(1)' } })).toBe(false);
    expect(ok({ ...cookies, source: { url: 'data:text/html,hi' } })).toBe(false);
  });
});
