// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { HAND_SELECTORS, charsInRange, handText, parseFontFaces, toUnicodeRange } from '../src/lib/font-subset';

const CSS = `/* x */
@font-face {
  font-family: 'Noto Serif SC';
  font-style: normal;
  font-display: swap;
  font-weight: 400;
  src: url(./files/noto-serif-sc-4-400-normal.woff2) format('woff2'), url(./files/noto-serif-sc-4-400-normal.woff) format('woff');
  unicode-range: U+4e00-4e02,U+4e2d,U+20-7e;
}`;

describe('font subsetting helpers', () => {
  it('parses fontsource @font-face rules', () => {
    expect(parseFontFaces(CSS)).toEqual([
      { family: 'Noto Serif SC', weight: 400, file: 'noto-serif-sc-4-400-normal.woff2', range: 'U+4e00-4e02,U+4e2d,U+20-7e' },
    ]);
  });
  it('picks the characters a slice covers', () => {
    expect(charsInRange(new Set(['一', '中', '好', 'A']), 'U+4e00-4e02,U+4e2d,U+20-7e').sort()).toEqual(['A', '一', '中'].sort());
  });
  it('writes a compact unicode-range', () => {
    expect(toUnicodeRange(['一', '丁', '丂', '中', 'A'])).toBe('U+41,U+4E00-4E02,U+4E2D');
  });
  it('collects only text set in the handwriting font', () => {
    const html = `<html><body>
      <a class="back" href="#">← 返回首页</a>
      <div class="topbar"><a class="back" href="#">← 返回首页</a></div>
      <h1 class="title">椒盐花卷</h1><p class="meta">其他</p>
      <table class="cmp"><tr><td class="group" colspan="4"><span>面团</span></td></tr><tr><td>中筋面粉</td></tr></table>
      <section class="steps"><h2>步骤（8 步）</h2><ol><li>化酵母</li></ol></section>
    </body></html>`;
    const text = handText(html);
    for (const ch of '返回首页椒盐花卷面团步骤') expect(text).toContain(ch);
    for (const ch of '其他中筋粉化酵母') expect(text).not.toContain(ch);
  });
  it('knows every selector the CSS sets in the handwriting font', () => {
    const css = ['base', 'home', 'recipe'].map((f) => readFileSync(`src/styles/${f}.css`, 'utf8')).join('\n');
    const handRules = [...css.matchAll(/([^{}]+)\{[^}]*font-family:\s*var\(--hand\)[^}]*\}/g)];
    const selectors = handRules.flatMap((m) => m[1].replace(/\/\*[\s\S]*?\*\//g, '').split(',').map((s) => s.trim()));
    expect(selectors.length).toBeGreaterThan(5);
    for (const sel of selectors) expect(HAND_SELECTORS).toContain(sel);
  });
});
