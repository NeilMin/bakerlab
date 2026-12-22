import type { Category } from './recipe-schema';

/** 分类的英文代号：CSS 里按分类上色时用它（CSS 里不能写中文）。 */
export type CategoryKey = 'cake' | 'bread' | 'cookies' | 'other';

export const CATEGORY_KEY: Record<Category, CategoryKey> = {
  蛋糕: 'cake',
  吐司: 'bread',
  饼干: 'cookies',
  其他: 'other',
};
