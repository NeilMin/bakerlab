import { SYNONYMS } from '../data/synonyms';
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
