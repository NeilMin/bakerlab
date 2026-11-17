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
