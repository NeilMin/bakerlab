import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/styles/motion.css', 'utf8');

describe('motion.css', () => {
  it('opts into cross-document view transitions', () => {
    expect(css).toMatch(/@view-transition\s*{\s*navigation:\s*auto;?\s*}/);
  });
  it('turns motion off for reduced-motion users', () => {
    const block = css.slice(css.indexOf('prefers-reduced-motion'));
    expect(block).toContain('navigation: none');
    expect(block).toContain('animation: none');
  });
});
