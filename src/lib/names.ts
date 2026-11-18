import { SYNONYMS } from '../data/synonyms';
import { INGREDIENTS_EN, SYNONYMS_EN } from '../data/ingredients-en';
import type { EggType } from './recipe-schema';

const normalize = (s: string) => s.trim().toLowerCase();

const ALIAS_TO_CANONICAL = new Map<string, string>();
for (const [canonical, aliases] of Object.entries(SYNONYMS)) {
  for (const alias of aliases) ALIAS_TO_CANONICAL.set(normalize(alias), canonical);
}

export function canonicalName(name: string): string {
  const trimmed = name.trim();
  return ALIAS_TO_CANONICAL.get(normalize(trimmed)) ?? trimmed;
}

export function ingredientKey(item: { name: string; egg?: EggType }): string {
  const name = canonicalName(item.name);
  return item.egg ? `${name}#${item.egg}` : name;
}

/** 标准名里，有别名包含 query（子串）的那些。query 应已去空格并转小写。 */
export function canonicalsForAliasSubstring(query: string): string[] {
  if (!query) return [];
  const found = new Set<string>();
  for (const [alias, canonical] of ALIAS_TO_CANONICAL) {
    if (alias.includes(query)) found.add(canonical);
  }
  return [...found];
}

/** 英文名：先转标准名，再查词典；词典里没有则返回 undefined。 */
export function englishName(name: string): string | undefined {
  return INGREDIENTS_EN[canonicalName(name)];
}

/** 英文搜索归一化：转小写，只保留 a-z0-9（去掉空格、连字符、撇号等）。 */
export const squashEn = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** 英文标准名里，有别名等于或包含 query 的那些。query 会按 squashEn 归一化（忽略大小写、空格和标点）。 */
export function englishCanonicalsForQuery(query: string): string[] {
  const q = squashEn(query);
  if (!q) return [];
  const found: string[] = [];
  for (const [canonical, aliases] of Object.entries(SYNONYMS_EN)) {
    if ([canonical, ...aliases].some((a) => squashEn(a).includes(q))) found.push(canonical);
  }
  return found;
}
