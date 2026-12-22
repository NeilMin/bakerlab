import type { BakeStage, Ingredient, IngredientGroup, Recipe, SteamStage } from '../lib/recipe-schema';
import { englishName } from '../lib/names';
import type { Lang } from './ui';

export function recipeTitle(r: Recipe, lang: Lang): string {
  return lang === 'en' ? (r.title_en ?? r.title) : r.title;
}

export function recipeSteps(r: Recipe, lang: Lang): string[] {
  return lang === 'en' ? (r.steps_en ?? r.steps) : r.steps;
}

export function recipeNotes(r: Recipe, lang: Lang): string | undefined {
  return lang === 'en' ? (r.notes_en ?? r.notes) : r.notes;
}

export function groupName(g: IngredientGroup, lang: Lang): string | undefined {
  return lang === 'en' ? (g.name_en ?? g.name) : g.name;
}

export function itemName(i: Ingredient, lang: Lang): string {
  return lang === 'en' ? (englishName(i.name) ?? i.name) : i.name;
}

export function itemBrand(i: Ingredient, lang: Lang): string | undefined {
  return lang === 'en' ? (i.brand_en ?? i.brand) : i.brand;
}

export function itemNote(i: Ingredient, lang: Lang): string | undefined {
  return lang === 'en' ? (i.note_en ?? i.note) : i.note;
}

export function itemText(i: Ingredient, lang: Lang): string | undefined {
  return lang === 'en' ? (i.text_en ?? i.text) : i.text;
}

export function stageTime(s: BakeStage | SteamStage, lang: Lang): string {
  return lang === 'en' ? (s.time_en ?? s.time) : s.time;
}

export function stageNote(s: BakeStage | SteamStage, lang: Lang): string | undefined {
  return lang === 'en' ? (s.note_en ?? s.note) : s.note;
}

export function sourcePlatform(src: NonNullable<Recipe['source']>, lang: Lang): string | undefined {
  return lang === 'en' ? (src.platform_en ?? src.platform) : src.platform;
}
