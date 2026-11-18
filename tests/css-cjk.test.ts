import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CJK_RE } from '../src/lib/cjk';

function files(dir: string, ext: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return files(p, ext);
    return e.name.endsWith(ext) ? [p] : [];
  });
}

const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');

describe('CSS must not contain Chinese (it would leak onto English pages)', () => {
  const sources: [string, string][] = [
    ...files('src', '.css').map((f): [string, string] => [f, readFileSync(f, 'utf8')]),
    ...files('src', '.astro').map((f): [string, string] => {
      const html = readFileSync(f, 'utf8');
      const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
      return [f, css];
    }),
  ];
  it('finds the stylesheet', () => {
    expect(sources.some(([f]) => f.endsWith('global.css'))).toBe(true);
  });
  for (const [file, css] of sources) {
    it(file, () => {
      expect(CJK_RE.test(stripComments(css))).toBe(false);
    });
  }
});
