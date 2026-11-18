// 无 import、只用可擦除的 TypeScript 语法：scripts/check-dist.ts 会被 node 直接运行。
export const CJK_RE: RegExp = /[　-〿㐀-䶿一-鿿＀-￯]/;

export function hasChinese(s: string): boolean {
  return CJK_RE.test(s);
}

const VOID_TAGS = 'area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr';

/** 返回页面里第一处"读者看得到"的中文（前后约 20 个字符），没有则返回 null。 */
export function visibleChinese(html: string): string | null {
  let h = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  // lang="zh-CN" 的元素（含内部）是有意保留的中文，如语言切换
  h = h.replace(new RegExp(`<(?:${VOID_TAGS})\\b[^>]*\\blang=["']zh-CN["'][^>]*>`, 'gi'), '');
  h = h.replace(/<(\w+)\b[^>]*\blang=["']zh-CN["'][^>]*>[\s\S]*?<\/\1>/gi, '');

  const attrs: string[] = [];
  for (const m of h.matchAll(/\s(?:alt|title|aria-label|placeholder)=(?:"([^"]*)"|'([^']*)')/gi)) {
    attrs.push(m[1] ?? m[2] ?? '');
  }
  const text = h.replace(/<[^>]*>/g, '');

  for (const source of [text, ...attrs]) {
    const m = CJK_RE.exec(source);
    if (m) return source.slice(Math.max(0, m.index - 20), m.index + 21);
  }
  return null;
}
