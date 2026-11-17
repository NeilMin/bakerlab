import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { recipeSchema } from './lib/recipe-schema';

const recipes = defineCollection({
  loader: glob({
    base: './src/content/recipes', pattern: '*.yaml',
    // 默认会把大写和空格 slug 化，assertSlug 就看不到了；这里保留原始文件名
    generateId: ({ entry }) => entry.replace(/\.yaml$/, ''),
  }),
  schema: recipeSchema,
});

export const collections = { recipes };
