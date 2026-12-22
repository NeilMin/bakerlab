import { describe, it, expect } from 'vitest';
import { CATEGORIES } from '../src/lib/recipe-schema';
import { CATEGORY_KEY } from '../src/lib/category';

describe('CATEGORY_KEY', () => {
  it('every category has an ASCII key', () => {
    for (const c of CATEGORIES) expect(CATEGORY_KEY[c]).toMatch(/^[a-z]+$/);
    expect(CATEGORY_KEY['饼干']).toBe('cookies');
  });
});
