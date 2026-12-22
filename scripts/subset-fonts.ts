/**
 * 生成网站之后运行：只保留网站真正用到的字，把中文字体裁小。
 * 输出 dist/fonts/*.woff2 和 dist/fonts/fonts.css（页面在 Base.astro 里引用它）。
 * 手写体（Long Cang）只保留手写体标题里的字；正文字体（Noto Serif SC）保留全站用到的字。
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';
import { Window } from 'happy-dom';
import config from '../astro.config.mjs';
import { MESSAGES } from '../src/i18n/ui.ts';
import { charsInRange, handText, parseFontFaces, toUnicodeRange } from '../src/lib/font-subset.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(root, 'dist');
const OUT = join(DIST, 'fonts');
const BASE = `${(config.base ?? '').replace(/\/$/, '')}/fonts/`;

function files(dir: string, exts: string[]): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return p === OUT ? [] : files(p, exts);
    return exts.some((x) => e.name.endsWith(x)) ? [p] : [];
  });
}

// 一直保留的字：英文字母、数字、常用标点（中英文），搜索框里打的英文也能正常显示
const ALWAYS = [
  [0x20, 0x7e],
  [0xa0, 0xff],
  [0x2010, 0x2027],
  [0x2030, 0x205e],
  [0x3000, 0x303f],
  [0xff01, 0xff5e],
].flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)));

const unescapeJs = (s: string) =>
  s
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCodePoint(parseInt(h, 16)));

const htmlFiles = files(DIST, ['.html']);
const jsFiles = files(DIST, ['.js']);
const parser = new new Window().DOMParser();

const body = new Set(ALWAYS);
const hand = new Set(ALWAYS);
for (const f of htmlFiles) {
  const html = readFileSync(f, 'utf8');
  for (const ch of html) body.add(ch);
  for (const ch of handText(html, parser)) hand.add(ch);
}
// 页面脚本里的文字（换算提示、"时间到"等）
for (const f of jsFiles) for (const ch of unescapeJs(readFileSync(f, 'utf8'))) body.add(ch);
// 搜索结果标题是脚本生成的，也用手写体
for (const m of Object.values(MESSAGES)) for (const ch of m.resultsHeading('', 0)) hand.add(ch);

const FONTS = [
  { pkg: 'long-cang', css: '400.css', chars: hand },
  { pkg: 'noto-serif-sc', css: '400.css', chars: body },
  { pkg: 'noto-serif-sc', css: '700.css', chars: body },
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const rules: string[] = [];
let total = 0;
for (const { pkg, css, chars } of FONTS) {
  const dir = join(root, 'node_modules', '@fontsource', pkg);
  for (const face of parseFontFaces(readFileSync(join(dir, css), 'utf8'))) {
    const need = charsInRange(chars, face.range);
    if (need.length === 0) continue;
    const out = await subsetFont(readFileSync(join(dir, 'files', face.file)), need.join(''), { targetFormat: 'woff2' });
    writeFileSync(join(OUT, face.file), out);
    total += out.length;
    rules.push(
      `@font-face {\n  font-family: '${face.family}';\n  font-style: normal;\n  font-display: swap;\n  font-weight: ${face.weight};\n` +
        `  src: url(${BASE}${face.file}) format('woff2');\n  unicode-range: ${toUnicodeRange(need)};\n}`,
    );
  }
}
writeFileSync(join(OUT, 'fonts.css'), rules.join('\n\n') + '\n');
const count = readdirSync(OUT).filter((f) => f.endsWith('.woff2')).length;
console.log(`字体裁剪完成：${count} 个文件，共 ${(total / 1024).toFixed(0)} KB（手写体 ${hand.size} 个字，正文 ${body.size} 个字）`);
