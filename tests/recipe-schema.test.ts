import { describe, it, expect } from 'vitest';
import { recipeSchema } from '../src/lib/recipe-schema';
import { chiffon, cookies, microwaveMochi, noHeat, rectCake, steamedBuns } from './fixtures/recipes';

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

describe('English fields', () => {
  it('requires title_en, steps_en of equal length, time_en and count unit_en', () => {
    const { title_en, ...noTitle } = cookies;
    expect(ok(noTitle)).toBe(false);
    expect(ok({ ...cookies, steps_en: [] })).toBe(false);
    expect(ok({ ...cookies, bake: [{ tempC: 165, time: '18 分钟' }] })).toBe(false);
    expect(ok({ ...cookies, basis: { type: 'count', count: 30, unit: '块' } })).toBe(false);
  });
  it('requires _en for note, text, notes and group name when present', () => {
    expect(ok(withItem({ name: '黄油', grams: 10, note: '软化' }))).toBe(false);
    expect(ok(withItem({ name: '柠檬汁', text: '几滴' }))).toBe(false);
    expect(ok({ ...cookies, notes: '好吃' })).toBe(false);
    expect(ok({ ...cookies, groups: [{ name: '面团', items: [{ name: '黄油', grams: 10 }] }] })).toBe(false);
  });
  it('requires brand_en / platform_en only when the original has Chinese', () => {
    expect(ok(withItem({ name: '黄油', grams: 10, brand: '安佳' }))).toBe(false);
    expect(ok(withItem({ name: '黄油', grams: 10, brand: '安佳', brand_en: 'Anchor' }))).toBe(true);
    expect(ok(withItem({ name: '黄油', grams: 10, brand: 'Kerrygold' }))).toBe(true);
    expect(ok({ ...cookies, source: { platform: '小红书' } })).toBe(false);
    expect(ok({ ...cookies, source: { platform: '小红书', platform_en: 'RedNote' } })).toBe(true);
  });
  it('rejects ingredients missing from the English dictionary', () => {
    expect(ok(withItem({ name: '神秘粉', grams: 10 }))).toBe(false);
  });
  it('rejects unknown keys (catches unquoted commas in YAML flow maps)', () => {
    expect(ok(withItem({ name: '黄油', grams: 10, note: '软化', note_en: 'Unsalted', 'softened at room temperature': null }))).toBe(false);
    expect(ok({ ...cookies, titel_en: 'typo' })).toBe(false);
  });
});


describe('cooking method', () => {
  it('accepts a steamed recipe without oven temperatures', () => {
    expect(ok(steamedBuns)).toBe(true);
  });
  it('accepts a recipe with no heat at all', () => {
    expect(ok(noHeat)).toBe(true);
  });
  it('rejects bake and steam in the same recipe', () => {
    expect(ok({ ...steamedBuns, bake: cookies.bake })).toBe(false);
  });
  it('steam stages take no temperature', () => {
    expect(ok({ ...steamedBuns, steam: [{ tempC: 100, time: '15 分钟', time_en: '15 min' }] })).toBe(false);
  });
  it('steam stages need time_en, and note_en when note is present', () => {
    expect(ok({ ...steamedBuns, steam: [{ time: '15 分钟' }] })).toBe(false);
    expect(ok({ ...steamedBuns, steam: [{ time: '15 分钟', time_en: '15 min', note: '大火' }] })).toBe(false);
  });
  it('accepts a microwave recipe without temperatures', () => {
    expect(ok(microwaveMochi)).toBe(true);
  });
  it('allows only one cooking method', () => {
    expect(ok({ ...microwaveMochi, steam: steamedBuns.steam })).toBe(false);
    expect(ok({ ...microwaveMochi, bake: cookies.bake })).toBe(false);
  });
  it('microwave stages take no temperature and need English', () => {
    expect(ok({ ...microwaveMochi, microwave: [{ tempC: 100, time: '2 分钟', time_en: '2 min' }] })).toBe(false);
    expect(ok({ ...microwaveMochi, microwave: [{ time: '2 分钟' }] })).toBe(false);
    expect(ok({ ...microwaveMochi, microwave: [] })).toBe(false);
  });
  it('rejects empty stage lists', () => {
    expect(ok({ ...steamedBuns, steam: [] })).toBe(false);
    expect(ok({ ...noHeat, bake: [] })).toBe(false);
  });
});
