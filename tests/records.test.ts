import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problems, type MapRecord } from '../workshop/lib/records.ts';

const W = 'https://en.wikipedia.org/wiki/X';
const good = (): MapRecord => ({
  id: 'a_8f3k2', kind: 'antique', part: 'europe', region: 'balkans', title: 'Greece', firstYear: 1639, lastYear: 1639, difficulty: 2,
  maker: { name: 'Visscher', died: 1652, from: 'Europe' },
  scan: { url: 'https://tile.loc.gov/x.jpg', sha256: 'a'.repeat(64), width: 6000, height: 5000, patches: [], searched: 'whole sheet' },
  files: { map: 'abcdefghijkl', reveal: 'mnopqrstuvwx' },
  clues: [{ text: 'a', x: 1, y: 1, source: W }, { text: 'b', x: 5, y: 5, source: W }],
  windowEvidence: { catalogueLink: 'https://www.loc.gov/item/1/', says: 'anno 1639' }, credit: 'c', licence: 'public domain', rights: 'free to use', checked: { date: '2027-01-01', result: 'passed' },
});
const fails = (change: Partial<MapRecord>, why: RegExp) => { const p = problems([{ ...good(), ...change }], 2026); assert.ok(p.some((x) => why.test(x)), `expected ${why}, got ${p.join('; ')}`); };

test('a complete record passes', () => assert.deepEqual(problems([good()], 2026), []));
test('missing or false evidence stops the build', () => {
  fails({ firstYear: 1640 }, /first year is later/);
  fails({ firstYear: 1620 }, /more than 10 years/);
  fails({ firstYear: 1931, lastYear: 1931 }, /after 1930/);
  fails({ licence: 'CC BY-SA 4.0' }, /not allowed/);
  fails({ licence: 'CC BY-NC-SA 4.0' }, /not allowed/);
  fails({ rights: '' }, /rights statement/);
  fails({ maker: { name: 'x', died: 1970, from: 'Europe' } }, /less than 70 years/);
  fails({ clues: [good().clues[0]] }, /two or three clues/);
  fails({ clues: [{ ...good().clues[0], x: 9999 }, good().clues[1]] }, /not tied to a spot/);
  fails({ clues: [{ ...good().clues[0], source: '' }, good().clues[1]] }, /has no source/);
  fails({ files: { map: 'visscher1639', reveal: 'mnopqrstuvwx' } }, /random letters/);
  fails({ windowEvidence: { catalogueLink: '', says: '' } }, /library catalogue/);
  fails({ scan: { ...good().scan, searched: '' } }, /searched/);
  fails({ scan: { ...good().scan, width: 3000, height: 2000 } }, /too small/);
});
test('a scan, a file or an id is used once, and a series at most three times', () => {
  assert.equal(problems([good(), good()], 2026).length, 4);
  const many = [0, 1, 2, 3].map((i) => ({ ...good(), id: `a_8f3k${i}`, files: { map: 'abcdefghijk' + 'lmno'[i], reveal: 'mnopqrstuvw' + 'xyza'[i] }, scan: { ...good().scan, url: `https://tile.loc.gov/${i}.jpg`, series: 'Ortelius' } }));
  assert.deepEqual(problems(many, 2026), ['series Ortelius: 4 maps, at most 3 are allowed']);
});
