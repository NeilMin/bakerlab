import { withBase } from '../lib/base';
import type { Lang } from './ui';

export function localePath(lang: Lang, path: string, base: string = import.meta.env.BASE_URL): string {
  return lang === 'en' ? withBase('en/' + path.replace(/^\/+/, ''), base) : withBase(path, base);
}

export function otherLang(lang: Lang): Lang {
  return lang === 'zh' ? 'en' : 'zh';
}
