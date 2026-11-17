import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertSlug } from '../src/lib/slug.ts';
import { preparePhoto } from './photo.ts';

const [input, slug] = process.argv.slice(2);
if (!input || !slug) {
  console.error('用法：node scripts/prepare-photo.ts <输入照片> <slug>');
  process.exit(1);
}

try {
  assertSlug(slug);
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const output = resolve(root, 'src/assets/recipes', `${slug}.jpg`);
  mkdirSync(dirname(output), { recursive: true });
  const { width, height } = await preparePhoto(input, output);
  console.log(`已保存 ${output}（${width}x${height}，已去掉全部元数据）`);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
