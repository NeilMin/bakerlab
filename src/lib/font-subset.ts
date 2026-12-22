/**
 * 字体裁剪用到的小工具（scripts/subset-fonts.ts 在生成网站后调用）。
 * 网站只下载用得到的字，中文页面不用再下载整套字体。
 */

/** 用手写体（--hand）显示的元素。CSS 里新增手写体的地方要加到这里（有测试检查）。 */
export const HAND_SELECTORS = [
  '.site-name-sub',
  '.results h2',
  '.card-title',
  '.not-found',
  '.topbar .back',
  '.title',
  '.heat h2',
  '.sticky h2',
  'table.cmp td.group',
  '.steps h2',
];

export interface FontFace {
  family: string;
  weight: number;
  file: string;
  range: string;
}

/** 读出 @fontsource 的 CSS 里每一块字体：字体名、字重、woff2 文件名、覆盖的字符范围。 */
export function parseFontFaces(css: string): FontFace[] {
  const out: FontFace[] = [];
  for (const block of css.matchAll(/@font-face\s*{([^}]*)}/g)) {
    const body = block[1];
    const family = /font-family:\s*['"]?([^;'"]+)['"]?;/.exec(body)?.[1];
    const weight = Number(/font-weight:\s*(\d+)/.exec(body)?.[1]);
    const file = /url\(\.\/files\/([^)]+\.woff2)\)/.exec(body)?.[1];
    const range = /unicode-range:\s*([^;]+);/.exec(body)?.[1].trim();
    if (family && weight && file && range) out.push({ family, weight, file, range });
  }
  return out;
}

function parseRange(range: string): [number, number][] {
  return range.split(',').map((part) => {
    const r = part.trim().replace(/^U\+/i, '');
    if (r.includes('?')) return [parseInt(r.replace(/\?/g, '0'), 16), parseInt(r.replace(/\?/g, 'f'), 16)];
    const [a, b] = r.split('-');
    return [parseInt(a, 16), parseInt(b ?? a, 16)];
  });
}

/** 这块字体覆盖了哪些需要的字。 */
export function charsInRange(chars: Iterable<string>, range: string): string[] {
  const spans = parseRange(range);
  return [...chars].filter((ch) => {
    const cp = ch.codePointAt(0)!;
    return spans.some(([a, b]) => cp >= a && cp <= b);
  });
}

/** 把一组字写成紧凑的 unicode-range（连续的合并成一段）。 */
export function toUnicodeRange(chars: Iterable<string>): string {
  const cps = [...new Set([...chars].map((c) => c.codePointAt(0)!))].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < cps.length; i++) {
    const start = cps[i];
    while (i + 1 < cps.length && cps[i + 1] === cps[i] + 1) i++;
    const hex = (n: number) => n.toString(16).toUpperCase();
    parts.push(cps[i] === start ? `U+${hex(start)}` : `U+${hex(start)}-${hex(cps[i])}`);
  }
  return parts.join(',');
}

/** 能把 HTML 变成可查询文档的东西（浏览器的 DOMParser 或 happy-dom 的都行）。 */
export interface HtmlParser {
  parseFromString(html: string, type: 'text/html'): { querySelectorAll(selector: string): Iterable<{ textContent: string | null }> };
}

/** 页面里用手写体显示的文字。 */
export function handText(html: string, parser: HtmlParser = new DOMParser()): string {
  const doc = parser.parseFromString(html, 'text/html');
  return HAND_SELECTORS.flatMap((sel) => [...doc.querySelectorAll(sel)].map((el) => el.textContent ?? '')).join('');
}
