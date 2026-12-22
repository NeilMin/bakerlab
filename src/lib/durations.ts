import type { Lang } from '../i18n/ui';

export type StepSegment = { kind: 'text'; text: string } | { kind: 'timer'; text: string; seconds: number };

// 只认分钟和小时；时间范围（20–30 分钟）按较短的那个算
const ZH = /(\d+(?:\.\d+)?)(?:\s*[–~-]\s*\d+(?:\.\d+)?)?\s*(分钟|小时)/g;
const EN = /(\d+(?:\.\d+)?)(?:\s*[–-]\s*\d+(?:\.\d+)?)?\s*(minutes?|mins?|hours?|hrs?)\b/gi;

const isHour = (unit: string) => unit === '小时' || /^h/i.test(unit);

/** 3 小时或更长（比如冷藏 12–24 小时）不做计时器，保持普通文字。 */
const MAX_TIMER_SECONDS = 3 * 60 * 60;

/** 把步骤文字切成普通文字和时长两种片段；所有片段的 text 拼起来就是原文。 */
export function splitDurations(text: string, lang: Lang): StepSegment[] {
  const re = new RegExp(lang === 'en' ? EN : ZH);
  const out: StepSegment[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const seconds = Math.round(Number(m[1]) * (isHour(m[2]) ? 3600 : 60));
    if (seconds >= MAX_TIMER_SECONDS) continue;
    const start = m.index;
    if (start > last) out.push({ kind: 'text', text: text.slice(last, start) });
    out.push({ kind: 'timer', text: m[0], seconds });
    last = start + m[0].length;
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) });
  return out;
}
