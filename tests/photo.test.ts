import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { preparePhoto } from '../scripts/photo.ts';

let dir: string;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'bakerlab-photo-'));
});
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe('preparePhoto', () => {
  it('strips metadata, applies orientation, caps long edge at 2000', async () => {
    const src = join(dir, 'in.jpg');
    await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#c98d48' } })
      .withExif({ IFD0: { Copyright: 'test' } })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toFile(src);
    const before = await sharp(src).metadata();
    expect(before.orientation).toBe(6);
    expect(before.exif).toBeDefined();

    const out = join(dir, 'out.jpg');
    const size = await preparePhoto(src, out);
    const meta = await sharp(out).metadata();
    expect(meta.exif).toBeUndefined();
    expect(meta.xmp).toBeUndefined();
    expect(meta.iptc).toBeUndefined();
    expect(meta.orientation).toBeUndefined();
    expect([meta.width, meta.height]).toEqual([1333, 2000]);
    expect(size).toEqual({ width: 1333, height: 2000 });
  });

  it.runIf(process.platform === 'darwin')('converts HEIC via sips', async () => {
    const jpg = join(dir, 'h.jpg');
    const heic = join(dir, 'h.heic');
    await sharp({ create: { width: 800, height: 600, channels: 3, background: '#e8bf7d' } })
      .jpeg()
      .toFile(jpg);
    execFileSync('sips', ['-s', 'format', 'heic', jpg, '--out', heic]);
    const out = join(dir, 'h-out.jpg');
    await preparePhoto(heic, out);
    expect((await sharp(out).metadata()).format).toBe('jpeg');
  });

  it('leaves no output file behind when the input is unreadable', async () => {
    const out = join(dir, 'bad-out.jpg');
    await expect(preparePhoto(join(dir, 'missing.jpg'), out)).rejects.toThrow();
    expect(existsSync(out)).toBe(false);
  });

  it('leaves a pre-existing output untouched when the input is bad', async () => {
    const out = join(dir, 'keep.jpg');
    await sharp({ create: { width: 10, height: 10, channels: 3, background: '#fff' } }).jpeg().toFile(out);
    const before = readFileSync(out);
    await expect(preparePhoto(join(dir, 'missing.jpg'), out)).rejects.toThrow();
    expect(readFileSync(out).equals(before)).toBe(true);
    expect(readdirSync(dir).filter((f) => f.includes('.tmp'))).toEqual([]);
  });
});
