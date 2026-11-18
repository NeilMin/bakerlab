import { describe, it, expect } from 'vitest';
import { MESSAGES } from '../src/i18n/ui';
import { localePath, otherLang } from '../src/i18n/path';

describe('MESSAGES', () => {
  it('en has exactly the zh keys', () => {
    expect(Object.keys(MESSAGES.en).sort()).toEqual(Object.keys(MESSAGES.zh).sort());
  });
  it('egg units pluralize', () => {
    expect(MESSAGES.en.eggUnit('whole', '1')).toBe('1 egg');
    expect(MESSAGES.en.eggUnit('yolk', '2.4')).toBe('2.4 yolks');
    expect(MESSAGES.en.eggUnit('white', '1')).toBe('1 white');
    expect(MESSAGES.zh.eggUnit('yolk', '3')).toBe('3 个');
  });
});
describe('localePath', () => {
  it('prefixes base and en/', () => {
    expect(localePath('zh', '', '/bakerlab/')).toBe('/bakerlab/');
    expect(localePath('en', '', '/bakerlab/')).toBe('/bakerlab/en/');
    expect(localePath('en', '/recipes/x/', '/bakerlab')).toBe('/bakerlab/en/recipes/x/');
    expect(localePath('zh', 'recipes/x/', '/bakerlab/')).toBe('/bakerlab/recipes/x/');
    expect(otherLang('zh')).toBe('en');
  });
});
