import { describe, it, expect } from 'vitest';
import { splitDurations } from '../src/lib/durations';
import type { Lang } from '../src/i18n/ui';

const timers = (t: string, l: Lang) => splitDurations(t, l).filter((s) => s.kind === 'timer');

describe('splitDurations', () => {
  it('zh minutes and hours', () => {
    expect(splitDurations('蒸 15 分钟，关火焖 5 分钟', 'zh')).toEqual([
      { kind: 'text', text: '蒸 ' },
      { kind: 'timer', text: '15 分钟', seconds: 900 },
      { kind: 'text', text: '，关火焖 ' },
      { kind: 'timer', text: '5 分钟', seconds: 300 },
    ]);
    expect(timers('室温发酵 1.5 小时（室温约 24°C 时）', 'zh')).toEqual([{ kind: 'timer', text: '1.5 小时', seconds: 5400 }]);
  });
  it('ranges use the shorter end', () => {
    expect(timers('二发 20–30 分钟。', 'zh')).toEqual([{ kind: 'timer', text: '20–30 分钟', seconds: 1200 }]);
    expect(timers('bake for 14–16 min', 'en')).toEqual([{ kind: 'timer', text: '14–16 min', seconds: 840 }]);
    expect(timers('rest for 2–4 hours', 'en')[0].seconds).toBe(7200);
  });
  it('3 hours or more stays plain text', () => {
    expect(timers('冷藏 12–24 小时回潮', 'zh')).toEqual([]);
    expect(timers('chill for 12–24 hours', 'en')).toEqual([]);
    expect(timers('静置 3 小时', 'zh')).toEqual([]);
    expect(timers('rest 2.5 hours', 'en')).toEqual([{ kind: 'timer', text: '2.5 hours', seconds: 9000 }]);
    expect(splitDurations('冷藏 12–24 小时回潮', 'zh')).toEqual([{ kind: 'text', text: '冷藏 12–24 小时回潮' }]);
  });
  it('leaves seconds and non-durations alone', () => {
    expect(timers('15–20 秒左右', 'zh')).toEqual([]);
    expect(timers('发到 1.5 倍大', 'zh')).toEqual([]);
    expect(timers('about 75°F (24°C)', 'en')).toEqual([]);
  });
  it('en minutes and hours', () => {
    expect(timers('rise for 1.5 hours if your kitchen is warm', 'en')[0]).toEqual({ kind: 'timer', text: '1.5 hours', seconds: 5400 });
    expect(timers('knead for about 15 minutes.', 'en')[0].seconds).toBe(900);
  });
  it('segments rebuild the original text', () => {
    for (const [t, l] of [
      ['蒸 15 分钟，关火焖 5 分钟', 'zh'],
      ['no times here', 'en'],
      ['Steam 15 minutes, rest 5 minutes', 'en'],
    ] as const) {
      expect(splitDurations(t, l).map((s) => s.text).join('')).toBe(t);
    }
  });
});
