import { describe, it, expect } from 'vitest';
import { targetFactor, limitFactor, needsByHaveKey, haveKeyFor, equivalentBasis, EGG_POOL_KEY } from '../src/lib/scale';
import { chiffon, cookies, mixedEggs, rectCake, loafBread } from './fixtures/recipes';

describe('targetFactor', () => {
  const r6 = chiffon.basis;
  it('round by area', () => {
    expect(targetFactor(r6, { type: 'round', size: 4, unit: '寸' })).toBeCloseTo(4 / 9, 6);
    expect(targetFactor(r6, { type: 'round', size: 8, unit: '寸' })).toBeCloseTo(16 / 9, 6);
    expect(targetFactor(r6, { type: 'round', size: 18, unit: 'cm' })).toBeCloseTo((18 / 15.24) ** 2, 6);
  });
  it('rect, loaf, count', () => {
    expect(targetFactor(rectCake.basis, { type: 'rect', length: 16, width: 8 })).toBeCloseTo(0.64, 6);
    expect(targetFactor(rectCake.basis, { type: 'rect', length: 16, width: NaN })).toBe(1);
    expect(targetFactor(loafBread.basis, { type: 'loaf', capacity: 250 })).toBeCloseTo(250 / 450, 6);
    expect(targetFactor(cookies.basis, { type: 'count', count: 20 })).toBeCloseTo(2 / 3, 6);
  });
  it('defaults to 1', () => {
    expect(targetFactor(r6, null)).toBe(1);
    expect(targetFactor(r6, { type: 'count', count: 3 })).toBe(1);
    expect(targetFactor(r6, { type: 'round', size: 0, unit: '寸' })).toBe(1);
  });
});

describe('limitFactor', () => {
  it('single and multiple shortages', () => {
    expect(limitFactor(cookies.groups, { 黄油: 100 })).toEqual({ factor: 100 / 150, shortKey: '黄油' });
    expect(limitFactor(cookies.groups, { 黄油: 100, 糖粉: 20 })).toEqual({ factor: 0.4, shortKey: '糖粉' });
  });
  it('sums an ingredient split across groups', () => {
    expect(needsByHaveKey(chiffon.groups).get('细砂糖')).toBe(70);
    expect(limitFactor(chiffon.groups, { 细砂糖: 50 }).factor).toBeCloseTo(50 / 70, 6);
  });
  it('pools eggs', () => {
    expect(needsByHaveKey(chiffon.groups).get(EGG_POOL_KEY)).toBeCloseTo(3, 6);
    expect(limitFactor(chiffon.groups, { [EGG_POOL_KEY]: 2 }).factor).toBeCloseTo(2 / 3, 6);
    expect(limitFactor(mixedEggs.groups, { [EGG_POOL_KEY]: 1 })).toEqual({ factor: 0.5, shortKey: EGG_POOL_KEY });
  });
  it('ignores empty, invalid and unknown haves', () => {
    expect(limitFactor(cookies.groups, { 黄油: 0, 糖粉: NaN, 不存在: 5 })).toEqual({ factor: Infinity, shortKey: null });
  });
  it('text-only items have no have-key', () => {
    expect(haveKeyFor({ name: '柠檬汁', text: '几滴' })).toBeNull();
  });
});

describe('equivalentBasis', () => {
  it('scales each basis type', () => {
    expect((equivalentBasis(chiffon.basis, 0.67) as any).size).toBeCloseTo(6 * Math.sqrt(0.67), 6);
    expect(equivalentBasis(rectCake.basis, 0.64)).toMatchObject({ length: expect.closeTo(16, 6), width: expect.closeTo(8, 6) });
    expect((equivalentBasis(loafBread.basis, 2 / 3) as any).capacity).toBeCloseTo(300, 6);
    expect((equivalentBasis(cookies.basis, 0.67) as any).count).toBeCloseTo(20.1, 6);
  });
});
