import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import type { MapRecord } from '../workshop/lib/records.ts';
import { cutScan } from '../workshop/lib/scan.ts';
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
  for (const f of files.filter((x) => /\.(webp|dzi)$/.test(x))) {
    const b = readFileSync(join(dir, 'out', f)); assert.ok(!b.includes('1639') && !b.includes('Exif'), f);
  }
  const levels = files.filter((f) => /_files\/\d+$/.test(f)).map((f) => Number(f.split('/').pop())), top = Math.max(...levels);
  const t = await sharp(join(dir, 'out', `abcxyz_files/${top}/3_1.webp`)).stats();
  assert.ok(t.channels[0].mean > 215, 'the black block still shows');
  const under = await sharp(join(dir, 'out', 'qwerty-0.webp')).stats();
  assert.ok(under.channels[0].mean < 60, 'the reveal does not show the original');
});
