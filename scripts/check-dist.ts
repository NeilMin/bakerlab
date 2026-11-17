import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Run after a production build: fails if any draft recipe (or its assets)
 * ended up in dist/. Drafts must never be published.
 */
const RECIPES = 'src/content/recipes';
const DIST = 'dist';

if (!existsSync(DIST)) {
  console.error('找不到 dist/，请先运行 npm run build');
  process.exit(1);
}

const problems: string[] = [];
for (const file of readdirSync(RECIPES).filter((f) => f.endsWith('.yaml'))) {
  if (!/^draft:\s*true/m.test(readFileSync(join(RECIPES, file), 'utf8'))) continue;
  const id = file.replace(/\.yaml$/, '');
  if (existsSync(join(DIST, 'recipes', id))) problems.push(`草稿食谱「${id}」的页面出现在 dist/recipes/${id}/`);
}
const astroDir = join(DIST, '_astro');
if (existsSync(astroDir)) {
  for (const f of readdirSync(astroDir).filter((f) => f.startsWith('example-'))) {
    problems.push(`示例文件出现在 dist/_astro/${f}`);
  }
}

if (problems.length > 0) {
  console.error('草稿检查失败：\n- ' + problems.join('\n- '));
  console.error('正式构建不能带草稿。确认没有设置 PUBLIC_SHOW_DRAFTS，然后重新构建。');
  process.exit(1);
}
console.log('草稿检查通过：dist/ 里没有草稿。');
