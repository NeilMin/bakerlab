import { describe, it, expect } from 'vitest';
import { MESSAGES } from '../src/i18n/ui';
import { localePath, otherLang } from '../src/i18n/path';

describe('MESSAGES', () => {
  it('en has exactly the zh keys', () => {
    expect(Object.keys(MESSAGES.en).sort()).toEqual(Object.keys(MESSAGES.zh).sort());
  });
  it('notebook redesign strings', () => {
    expect(MESSAGES.zh.notes).toBe('小贴士'); expect(MESSAGES.en.notes).toBe('Tips');
    expect(MESSAGES.zh.brandSub).toBe('烘焙笔记'); expect(MESSAGES.en.brandSub).toBe('baking notes');
    expect(MESSAGES.zh.stamp).toBe('做成功'); expect(MESSAGES.en.stamp).toBe('Tried & true');
    expect(MESSAGES.zh.clearTicks).toBe('清空打勾'); expect(MESSAGES.en.clearTicks).toBe('Clear checks');
    expect(MESSAGES.zh.timerDone).toBe('时间到'); expect(MESSAGES.en.timerDone).toBe("Time's up");
    expect(MESSAGES.zh.ariaTick(3)).toBe('第 3 步做完了'); expect(MESSAGES.en.ariaTick(3)).toBe('Step 3 done');
    expect(MESSAGES.zh.ariaTimer('15 分钟')).toBe('开始 15 分钟倒计时'); expect(MESSAGES.en.ariaTimer('15 minutes')).toBe('Start a timer for 15 minutes');
    expect(MESSAGES.zh.ariaTimerRunning('15 分钟', '14:59')).toBe('15 分钟倒计时，还剩 14:59');
    expect(MESSAGES.en.ariaTimerRunning('15 minutes', '14:59')).toBe('15 minutes timer, 14:59 left');
    expect(MESSAGES.zh.ariaTimerDone('15 分钟')).toBe('15 分钟倒计时：时间到');
    expect(MESSAGES.en.ariaTimerDone('15 minutes')).toBe("15 minutes timer: time's up");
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
