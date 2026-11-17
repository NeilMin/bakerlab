import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import sharp from 'sharp';

const MAX_EDGE = 2000;

/**
 * Converts a photo to a web JPEG: HEIC/HEIF is converted first (macOS sips),
 * EXIF orientation is applied to the pixels, the long edge is capped at 2000px,
 * and every metadata block (EXIF/GPS, XMP, IPTC) is dropped. The output is
 * re-read and, if any metadata survived, deleted and an error is thrown.
 */
export async function preparePhoto(
  inputPath: string,
  outputPath: string,
): Promise<{ width: number; height: number }> {
  let tmpDir: string | undefined;
  try {
    let source = inputPath;
    if (['.heic', '.heif'].includes(extname(inputPath).toLowerCase())) {
      tmpDir = mkdtempSync(join(tmpdir(), 'bakerlab-heic-'));
      source = join(tmpDir, 'converted.jpg');
      execFileSync('sips', ['-s', 'format', 'jpeg', inputPath, '--out', source], { stdio: 'ignore' });
    }

    // rotate() applies the orientation tag; metadata is not carried over by default.
    await sharp(source)
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toFile(outputPath);

    const meta = await sharp(outputPath).metadata();
    const leaked = (['exif', 'xmp', 'iptc'] as const).filter((k) => meta[k] !== undefined);
    if (leaked.length > 0) {
      throw new Error(`输出照片仍带有元数据（${leaked.join('、')}），已删除`);
    }
    return { width: meta.width, height: meta.height };
  } catch (err) {
    rmSync(outputPath, { force: true });
    throw err;
  } finally {
    if (tmpDir) rmSync(tmpDir, { recursive: true, force: true });
  }
}
