import { describe, it, expect } from 'vitest';
import { parityProblems, assertParity } from '../src/lib/parity';
import { chiffon, cookies, mixedEggs, rectCake, loafBread } from './fixtures/recipes';

describe('zh/en parity', () => {
  it('all fixtures produce identical numbers in both languages', () => {
    for (const r of [chiffon, cookies, mixedEggs, rectCake, loafBread]) expect(parityProblems(r), r.title).toEqual([]);
  });
  it('flags a text row whose numbers differ', () => {
    const bad = { ...cookies, groups: [{ items: [{ name: '柠檬汁', text: '2 滴', text_en: 'a few drops' }] }] };
    expect(parityProblems(bad).length).toBeGreaterThan(0);
    expect(() => assertParity('bad', bad)).toThrow(/bad/);
  });
});
