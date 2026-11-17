import type { Basis, BakeStage } from './recipe-schema';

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

export function formatTemp(c: number): string {
  return `${c}°C / ${cToF(c)}°F`;
}

export function formatBakeStage(s: BakeStage): string {
  const temp =
    s.tempC !== undefined
      ? formatTemp(s.tempC)
      : [
          s.topC !== undefined ? `上火 ${formatTemp(s.topC)}` : '',
          s.bottomC !== undefined ? `下火 ${formatTemp(s.bottomC)}` : '',
        ]
          .filter(Boolean)
          .join('，');
  const note = s.note ? `（${s.note}）` : '';
  return `${temp} · ${s.time}${note}`;
}

export function formatBake(stages: BakeStage[]): string {
  return stages.map(formatBakeStage).join('；');
}

export function basisLabel(b: Basis): string {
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
  return `×${Math.round(f * 100) / 100}`;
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
