import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { extname, basename, join } from 'node:path';
import sharp from 'sharp';

const ASSETS = 'src/assets/recipes';
const RECIPES = 'src/content/recipes';
const IMAGE = /\.(jpe?g|png|webp|avif|gif|tiff?|heic|heif)$/i;
const images = existsSync(ASSETS) ? readdirSync(ASSETS).filter((f) => IMAGE.test(f)) : [];

describe('recipe photos', () => {
  it('carry no EXIF/XMP/IPTC metadata', async () => {
    const problems: string[] = [];
    for (const file of images) {
      const meta = await sharp(join(ASSETS, file)).metadata();
      const leaked = (['exif', 'xmp', 'iptc'] as const).filter((k) => meta[k] !== undefined);
      if (leaked.length > 0) problems.push(`${file}: ${leaked.join('、')}`);
    }
    expect(problems).toEqual([]);
  });

  it('each belong to a published (non-draft) recipe', () => {
    const problems: string[] = [];
    for (const file of images) {
      const yaml = join(RECIPES, `${basename(file, extname(file))}.yaml`);
      if (!existsSync(yaml)) problems.push(`${file}: 没有对应的食谱 ${yaml}`);
      else if (/^draft:\s*true/m.test(readFileSync(yaml, 'utf8'))) problems.push(`${file}: 对应的食谱是草稿`);
    }
    expect(problems).toEqual([]);
  });
});
