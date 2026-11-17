import { getCollection } from 'astro:content';
import type { Recipe } from './recipe-schema';
import { assertSlug } from './slug';

export async function getPublishedRecipes(): Promise<{ id: string; data: Recipe }[]> {
  // PUBLIC_SHOW_DRAFTS 只用于本地检查生成结果，发布流程里绝不设置它
  const all = await getCollection('recipes');
  // 草稿的文件名也要合规，这样写草稿时就能发现问题
  for (const entry of all) assertSlug(entry.id);
  const entries = all.filter(
    ({ data }) =>
      import.meta.env.DEV || import.meta.env.PUBLIC_SHOW_DRAFTS === 'true' || !data.draft,
  );
  return entries
    .map(({ id, data }) => ({ id, data }))
    .sort((a, b) => b.data.added.getTime() - a.data.added.getTime());
}
