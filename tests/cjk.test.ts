import { describe, it, expect } from 'vitest';
import { hasChinese, visibleChinese } from '../src/lib/cjk';

describe('hasChinese', () => {
  it('detects Han characters and CJK punctuation only', () => {
    expect(hasChinese('安佳 Anchor')).toBe(true);
    expect(hasChinese('（')).toBe(true);
    expect(hasChinese('Kerrygold')).toBe(false);
    expect(hasChinese("Trader Joe's · 145°C / 295°F – ×0.71 ✓ …")).toBe(false);
  });
});
describe('visibleChinese', () => {
  it('finds Chinese in text and human-facing attributes', () => {
    expect(visibleChinese('<p>你好</p>')).toContain('你好');
    expect(visibleChinese('<img alt="马卡龙">')).toContain('马卡龙');
    expect(visibleChinese('<input placeholder="个">')).not.toBeNull();
    expect(visibleChinese('<title>烘焙</title>')).not.toBeNull();
  });
  it('ignores scripts, styles, lang="zh-CN" elements, data-* and value attributes', () => {
    expect(visibleChinese('<script type="application/json">{"a":"中文"}</script><p>ok</p>')).toBeNull();
    expect(visibleChinese('<style>.a::after{content:"中"}</style>')).toBeNull();
    expect(visibleChinese('<a lang="zh-CN" href="/bakerlab/">中文</a> | <b>EN</b>')).toBeNull();
    expect(visibleChinese('<input data-have-key="细砂糖" placeholder="g">')).toBeNull();
    expect(visibleChinese('<option value="寸">in</option>')).toBeNull();
  });
  it('does not treat data-lang="zh-CN" as a lang attribute', () => {
    expect(visibleChinese('<div data-lang="zh-CN">中文</div>')).not.toBeNull();
  });
});
