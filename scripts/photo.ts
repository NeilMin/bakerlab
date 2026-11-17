import { execFileSync } from 'node:child_process';
import { mkdtempSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join } from 'node:path';
import sharp from 'sharp';

const MAX_EDGE = 2000;

/**
 * Converts a photo to a web JPEG: HEIC/HEIF is converted first (macOS sips),
 * EXIF orientation is applied to the pixels, the long edge is capped at 2000px,
 * and every metadata block (EXIF/GPS, XMP, IPTC) is dropped. The output is
 * written to a temp file next to the target and renamed into place only after
 * the metadata check passes, so a failure never touches an existing photo.
 */
export async function preparePhoto(
  inputPath: string,
  outputPath: string,
): Promise<{ width: number; height: number }> {
  let tmpDir: string | undefined;
  const tmpOut = join(dirname(outputPath), `.${basename(outputPath)}.${process.pid}.tmp`);
  try {
    let source = inputPath;
    if (['.heic', '.heif'].includes(extname(inputPath).toLowerCase())) {
      tmpDir = mkdtempSync(join(tmpdir(), 'bakerlab-heic-'));
      source = join(tmpDir, 'converted.jpg');
      try {
        execFileSync('sips', ['-s', 'format', 'jpeg', inputPath, '--out', source], { stdio: 'pipe' });
      } catch (err) {
        const stderr = String((err as { stderr?: Buffer }).stderr ?? '').trim();
        throw new Error(`HEIC 转换失败（sips）：${stderr || (err as Error).message}`);
      }
    }

    // rotate() applies the orientation tag; metadata is not carried over by default.
    await sharp(source)
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toFile(tmpOut);

    const meta = await sharp(tmpOut).metadata();
    const leaked = (['exif', 'xmp', 'iptc'] as const).filter((k) => meta[k] !== undefined);
    if (leaked.length > 0) {
      throw new Error(`输出照片仍带有元数据（${leaked.join('、')}），已丢弃`);
    }
    renameSync(tmpOut, outputPath);
    return { width: meta.width, height: meta.height };
  } catch (err) {
    rmSync(tmpOut, { force: true });
    throw err;
  } finally {
    if (tmpDir) rmSync(tmpDir, { recursive: true, force: true });
  }
}
