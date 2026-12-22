import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { visibleChinese } from '../src/lib/cjk.ts';

/**
 * Run after a production build: fails if any draft recipe (or its assets)
 * ended up in dist/, if the Chinese and English recipe pages do not match
 * one to one, or if an English page shows Chinese. Drafts must never be published.
 */
const RECIPES = 'src/content/recipes';
const DIST = 'dist';

if (!existsSync(DIST)) {
  console.error('找不到 dist/，请先运行 npm run build');
  process.exit(1);
}

const problems: string[] = [];

function recipeFolders(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

function htmlFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return htmlFiles(path);
    return e.name.endsWith('.html') ? [path] : [];
  });
}

// 1. Drafts must not appear in either language.
for (const file of readdirSync(RECIPES).filter((f) => f.endsWith('.yaml'))) {
  if (!/^draft:\s*true/m.test(readFileSync(join(RECIPES, file), 'utf8'))) continue;
  const id = file.replace(/\.yaml$/, '');
  if (existsSync(join(DIST, 'recipes', id))) problems.push(`草稿食谱「${id}」的页面出现在 dist/recipes/${id}/`);
  if (existsSync(join(DIST, 'en', 'recipes', id))) problems.push(`草稿食谱「${id}」的英文页面出现在 dist/en/recipes/${id}/`);
}
const astroDir = join(DIST, '_astro');
if (existsSync(astroDir)) {
  for (const f of readdirSync(astroDir).filter((f) => f.startsWith('example-'))) {
    problems.push(`示例文件出现在 dist/_astro/${f}`);
  }
}

// 2. Chinese and English recipe folders must match, each with an index.html.
const zhIds = recipeFolders(join(DIST, 'recipes'));
const enIds = recipeFolders(join(DIST, 'en', 'recipes'));
for (const id of zhIds) {
  if (!enIds.includes(id)) problems.push(`食谱「${id}」有中文页 dist/recipes/${id}/，但缺少英文页 dist/en/recipes/${id}/`);
}
for (const id of enIds) {
  if (!zhIds.includes(id)) problems.push(`食谱「${id}」有英文页 dist/en/recipes/${id}/，但缺少中文页 dist/recipes/${id}/`);
}
for (const id of zhIds) {
  if (!existsSync(join(DIST, 'recipes', id, 'index.html'))) problems.push(`缺少 dist/recipes/${id}/index.html`);
}
for (const id of enIds) {
  if (!existsSync(join(DIST, 'en', 'recipes', id, 'index.html'))) problems.push(`缺少 dist/en/recipes/${id}/index.html`);
}

// 3. English pages must exist, be tagged lang="en", and not show Chinese.
if (!existsSync(join(DIST, 'en', 'index.html'))) problems.push('缺少 dist/en/index.html');
for (const file of htmlFiles(join(DIST, 'en'))) {
  const html = readFileSync(file, 'utf8');
  if (!html.includes('<html lang="en"')) problems.push(`英文页面 ${file} 没有 <html lang="en"`);
  const found = visibleChinese(html);
  if (found !== null) problems.push(`英文页面 ${file} 里有中文：${found}`);
}

// 4. 裁剪后的字体（scripts/subset-fonts.ts）要在，引用的文件都要存在，总大小不能超标
const FONT_BUDGET = 1200 * 1024;
const fontsCss = join(DIST, 'fonts', 'fonts.css');
if (!existsSync(fontsCss)) {
  problems.push('缺少 dist/fonts/fonts.css：生成网站后要运行 node scripts/subset-fonts.ts');
} else {
  let fontBytes = 0;
  for (const [, url] of readFileSync(fontsCss, 'utf8').matchAll(/url\(([^)]+)\)/g)) {
    const file = join(DIST, 'fonts', url.split('/').pop()!);
    if (!existsSync(file)) problems.push(`fonts.css 引用的 ${url} 不存在`);
    else fontBytes += statSync(file).size;
  }
  if (fontBytes > FONT_BUDGET) problems.push(`裁剪后的字体共 ${Math.round(fontBytes / 1024)} KB，超过 ${FONT_BUDGET / 1024} KB`);
}

if (problems.length > 0) {
  console.error('发布前检查失败：\n- ' + problems.join('\n- '));
  console.error('正式构建不能带草稿，中英文页面要一一对应，英文页面不能有中文。确认没有设置 PUBLIC_SHOW_DRAFTS，然后重新构建。');
  process.exit(1);
}
console.log('发布前检查通过：没有草稿，中英文页面一一对应，英文页面没有中文。');
