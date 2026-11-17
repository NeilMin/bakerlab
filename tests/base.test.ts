import { describe, it, expect } from 'vitest';
import { withBase } from '../src/lib/base';

describe('withBase', () => {
  it('prefixes the GitHub Pages base', () => {
    expect(withBase('recipes/x/', '/bakerlab/')).toBe('/bakerlab/recipes/x/');
    expect(withBase('/recipes/x/', '/bakerlab')).toBe('/bakerlab/recipes/x/');
    expect(withBase('', '/bakerlab/')).toBe('/bakerlab/');
  });
  it('works with root base', () => {
    expect(withBase('recipes/x/', '/')).toBe('/recipes/x/');
  });
});
