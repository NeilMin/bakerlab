import type { Category, Recipe } from './recipe-schema';
import { canonicalName, canonicalsForAliasSubstring, englishCanonicalsForQuery, englishName, ingredientKey } from './names';
import type { Lang } from '../i18n/ui';
import { recipeTitle } from '../i18n/recipe-text';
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
            name: lang === 'en' ? (englishName(item.name) ?? item.name) : item.egg ? item.name : canonicalName(item.name),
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
  const q = query.trim().toLowerCase();
  if (!q) return { query: '', titleHits: [], ingredientHits: [] };
  const wanted = (lang === 'en'
    ? [q, ...englishCanonicalsForQuery(q)]
    : [q, canonicalName(q), ...canonicalsForAliasSubstring(q)]
  ).map((n) => n.toLowerCase());
  const eggQuery = lang === 'en' ? q === 'egg' || q === 'eggs' : q === '鸡蛋' || q === '蛋';

  const titleHits = index.filter((e) => e.title.toLowerCase().includes(q));
  const ingredientHits: IngredientHit[] = [];
  for (const e of index) {
    for (const ing of e.ingredients) {
      const name = ing.name.toLowerCase();
      const isEgg = ing.key.includes('#');
      if (wanted.some((w) => name.includes(w)) || (eggQuery && isEgg)) {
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
