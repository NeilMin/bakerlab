import type { Category, Recipe } from './recipe-schema';
import { canonicalName, canonicalsForAliasSubstring, englishCanonicalsForQuery, ingredientKey, squashEn } from './names';
import type { Lang } from '../i18n/ui';
import { itemName, recipeTitle } from '../i18n/recipe-text';
import { basisLabel } from './format';

export interface IndexIngredient {
  key: string;
  name: string;
  grams: number | null;
}

export interface IndexEntry {
  id: string;
  title: string;
  category: Category;
  basisLabel: string;
  href: string;
  ingredients: IndexIngredient[];
}

export interface IngredientHit {
  id: string;
  title: string;
  href: string;
  ingredientName: string;
  grams: number | null;
}

export function buildSearchIndex(
  recipes: { id: string; data: Recipe }[],
  hrefFor: (id: string) => string,
  lang: Lang = 'zh',
): IndexEntry[] {
  return recipes.map(({ id, data }) => {
    const merged = new Map<string, IndexIngredient>();
    for (const group of data.groups) {
      for (const item of group.items) {
        const key = ingredientKey(item);
        const existing = merged.get(key);
        if (existing) {
          if (item.grams !== undefined) existing.grams = (existing.grams ?? 0) + item.grams;
        } else {
          merged.set(key, {
            key,
            name: lang === 'zh' && !item.egg ? canonicalName(item.name) : itemName(item, lang),
            grams: item.grams ?? null,
          });
        }
      }
    }
    return {
      id,
      title: recipeTitle(data, lang),
      category: data.category,
      basisLabel: basisLabel(data.basis, lang),
      href: hrefFor(id),
      ingredients: [...merged.values()],
    };
  });
}

export function searchRecipes(
  index: IndexEntry[],
  query: string,
  lang: Lang = 'zh',
): { query: string; titleHits: IndexEntry[]; ingredientHits: IngredientHit[] } {
  const en = lang === 'en';
  const q = query.trim().toLowerCase();
  if (!q) return { query: '', titleHits: [], ingredientHits: [] };
  // 英文：只保留 a-z0-9 再做子串匹配；中文：保持原样
  const norm = (s: string) => (en ? squashEn(s) : s.toLowerCase());
  const nq = norm(q);
  const wanted = (en
    ? [q, ...englishCanonicalsForQuery(q)]
    : [q, canonicalName(q), ...canonicalsForAliasSubstring(q)]
  ).map(norm);
  const eggQuery = en ? q === 'egg' || q === 'eggs' : q === '鸡蛋' || q === '蛋';

  const titleHits = index.filter((e) => nq !== '' && norm(e.title).includes(nq));
  const ingredientHits: IngredientHit[] = [];
  for (const e of index) {
    for (const ing of e.ingredients) {
      const name = norm(ing.name);
      const isEgg = ing.key.includes('#');
      if (wanted.some((w) => w !== '' && name.includes(w)) || (eggQuery && isEgg)) {
        ingredientHits.push({ id: e.id, title: e.title, href: e.href, ingredientName: ing.name, grams: ing.grams });
      }
    }
  }
  ingredientHits.sort((a, b) => {
    if (a.grams === null && b.grams !== null) return 1;
    if (b.grams === null && a.grams !== null) return -1;
    if (a.grams !== null && b.grams !== null && a.grams !== b.grams) return b.grams - a.grams;
    return a.title.localeCompare(b.title, lang === 'en' ? 'en' : 'zh');
  });
  return { query: q, titleHits, ingredientHits };
}
