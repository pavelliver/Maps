import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { pieces } from '../rules/pieces.ts';
import type { MapRecord } from '../workshop/lib/records.ts';
import { coveredScan, cutScan } from '../workshop/lib/scan.ts';
import { fetchSources } from '../workshop/lib/sources.ts';

test('a printed year is covered in every zoom level, kept apart for the reveal, and no metadata is written', async () => {
  await fetchSources();
  const dir = mkdtempSync(join(tmpdir(), 'scan-')), input = join(dir, 'in.jpg');
  // A white sheet with a solid black block where the year stands.
  await sharp({ create: { width: 4200, height: 1500, channels: 3, background: '#fff' } })
    .composite([{ input: { create: { width: 300, height: 90, channels: 3, background: '#000' } }, left: 2000, top: 700 }])
    .withExif({ IFD0: { ImageDescription: 'made in 1639' } }).jpeg().toFile(input);
  const m = { id: 'a_test1', files: { map: 'abcxyz', reveal: 'qwerty' }, scan: { patches: [{ x: 1990, y: 690, w: 320, h: 110, says: 'Anno 1639' }] } } as unknown as MapRecord;
  await cutScan(m, input, join(dir, 'out'));
  const files = readdirSync(join(dir, 'out'), { recursive: true }).map(String);
  assert.ok(files.includes('qwerty-0.webp') && !files.some((f) => /1639|properties/.test(f)));
  for (const f of files.filter((x) => /\.webp$/.test(x))) {
    const b = readFileSync(join(dir, 'out', f)); assert.ok(!b.includes('1639') && !b.includes('Exif'), f);
  }
  // Exactly the files that the viewer will ask for.
  assert.deepEqual(files.filter((f) => f.startsWith('abcxyz') && f.endsWith('.webp')).sort(), pieces({ key: 'abcxyz', w: 4200, h: 1500 }).sort());
  for (const [level, scale] of [[13, 1], [12, 2], [11, 4]]) { // the block lies at 2000 to 2300 across, which the edge between two pieces at 2048 cuts
    const t = await sharp(join(dir, 'out', `abcxyz_files/${level}/0_0.webp`)).extract({ left: 2005 / scale | 0, top: 705 / scale | 0, width: 40 / scale | 0, height: 80 / scale | 0 }).stats();
    assert.ok(t.channels[0].mean > 120, `the black block still shows at level ${level}`);
  }
  const under = await sharp(join(dir, 'out', 'qwerty-0.webp')).stats();
  assert.ok(under.channels[0].mean < 60, 'the reveal does not show the original');
});

test('outside the covers the picture stays exactly as it was', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'scan-')), input = join(dir, 'in.png'), w = 4100, h = 300;
  const px = Buffer.alloc(w * h * 3); for (let i = 0; i < px.length; i++) px[i] = (i * 7 + (i >> 9)) % 256;
  await sharp(px, { raw: { width: w, height: h, channels: 3 } }).png().toFile(input);
  const patch = { x: 1000, y: 100, w: 200, h: 60, says: 'x' }, m = { id: 'a_test2', files: {}, scan: { patches: [patch] } } as unknown as MapRecord;
  const { data } = await coveredScan(m, input);
  assert.equal(data.length, px.length);
  let changed = 0, wrong = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 3, same = data[i] === px[i] && data[i + 1] === px[i + 1] && data[i + 2] === px[i + 2], under = x >= 1000 && x < 1200 && y >= 100 && y < 160;
    if (under && !same) changed++; if (!under && !same) wrong++;
  }
  assert.equal(wrong, 0); assert.ok(changed > 11_500);
});
