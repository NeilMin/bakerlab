import type { Basis, BakeStage, TimedStage } from './recipe-schema';
import type { Lang } from '../i18n/ui';
import { stageNote, stageTime } from '../i18n/recipe-text';

export function trimNumber(n: number): string {
  return (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '');
}

export const formatCount = trimNumber;

/** Number only, no "g" suffix. */
export function formatGrams(g: number): string {
  const r = Math.round(g * 10) / 10;
  return r < 10 ? r.toFixed(1) : String(Math.round(r));
}

export function cToF(c: number): number {
  return Math.round(((c * 9) / 5 + 32) / 5) * 5;
}

export function formatTemp(c: number, lang: Lang = 'zh'): string {
  return lang === 'en' ? `${cToF(c)}°F (${c}°C)` : `${c}°C / ${cToF(c)}°F`;
}

export function formatBakeStage(s: BakeStage, lang: Lang = 'zh'): string {
  const en = lang === 'en';
  const temp =
    s.tempC !== undefined
      ? formatTemp(s.tempC, lang)
      : [
          s.topC !== undefined ? `${en ? 'Top heat' : '上火'} ${formatTemp(s.topC, lang)}` : '',
          s.bottomC !== undefined ? `${en ? 'bottom heat' : '下火'} ${formatTemp(s.bottomC, lang)}` : '',
        ]
          .filter(Boolean)
          .join(en ? ', ' : '，');
  const noteText = stageNote(s, lang);
  const note = noteText ? (en ? ` — ${noteText}` : `（${noteText}）`) : '';
  return `${temp} · ${stageTime(s, lang)}${note}`;
}

export function formatBake(stages: BakeStage[], lang: Lang = 'zh'): string {
  return stages.map((s) => formatBakeStage(s, lang)).join(lang === 'en' ? '; ' : '；');
}

export function formatTimedStage(s: TimedStage, lang: Lang = 'zh'): string {
  const noteText = stageNote(s, lang);
  const note = noteText ? (lang === 'en' ? ` — ${noteText}` : `（${noteText}）`) : '';
  return `${stageTime(s, lang)}${note}`;
}

export function formatTimed(stages: TimedStage[], lang: Lang = 'zh'): string {
  return stages.map((s) => formatTimedStage(s, lang)).join(lang === 'en' ? '; ' : '；');
}

export function basisLabel(b: Basis, lang: Lang = 'zh'): string {
  if (lang === 'en') {
    switch (b.type) {
      case 'round':
        return b.unit === '寸' ? `${b.size}-inch round pan` : `${b.size} cm round pan`;
      case 'square':
        return b.unit === '寸' ? `${b.size}-inch square pan` : `${b.size} cm square pan`;
      case 'rect':
        return `${b.length}×${b.width} cm rectangular pan`;
      case 'loaf':
        return `${b.capacity} g loaf pan`;
      case 'count':
        return `${b.count} ${b.unit_en}`;
    }
  }
  switch (b.type) {
    case 'round':
      return b.unit === '寸' ? `${b.size} 寸圆模` : `${b.size}cm 圆模`;
    case 'square':
      return b.unit === '寸' ? `${b.size} 寸方模` : `${b.size}cm 方模`;
    case 'rect':
      return `${b.length}×${b.width}cm 长方形模`;
    case 'loaf':
      return `${b.capacity}g 吐司盒`;
    case 'count':
      return `${b.count} ${b.unit}`;
  }
}

export function factorText(f: number): string {
  return `×${f.toFixed(2)}`;
}

export function parseAmount(raw: string): number | null {
  const s = raw
    .replace(/[０-９]/g, (d) => String(d.charCodeAt(0) - 0xff10))
    .replace(/[，,．。]/g, '.')
    .trim();
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
