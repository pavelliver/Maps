import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problems, type HistoricalEvent, type MapRecord } from '../workshop/lib/records.ts';

const W = 'https://en.wikipedia.org/wiki/X', B = 'https://www.example.org/x';
const events: HistoricalEvent[] = [{ id: 'a', year: 1450, what: 'x', sources: [W, B] }, { id: 'b', year: 1453, what: 'y', sources: [W, B] }];
const region = (): MapRecord => ({
  id: 'r_8f3k2', kind: 'region', part: 'europe', region: 'balkans-anatolia', title: 'Balkans', firstYear: 1450, lastYear: 1453, drawn: 1450, difficulty: 2,
  files: { map: 'k3f9xq.json' }, clues: [{ text: 'a', lon: 1, lat: 1, source: W }, { text: 'b', lon: 1, lat: 1, source: B }],
  windowEvidence: { firstEventId: 'a', lastEventId: 'b' }, credit: 'c', licence: 'CC BY 4.0', checked: { date: '2027-01-01', result: 'passed' },
});
const antique = (): MapRecord => ({ ...region(), id: 'a_8f3k3', kind: 'antique', drawn: undefined, firstYear: 1639, lastYear: 1639, files: { map: 'abcxyz', reveal: 'qwerty' },
  clues: [{ text: 'a', x: 1, y: 1, source: W }, { text: 'b', x: 1, y: 1, source: B }], windowEvidence: { catalogueLink: 'https://www.loc.gov/item/1/' }, licence: 'public domain',
  scan: { url: 'https://tile.loc.gov/x', sha256: 'x', patches: [], searched: 'whole sheet', maker: 'Visscher' } });
const fails = (m: MapRecord, why: RegExp, ev = events) => assert.ok(problems([m], ev).some((p) => why.test(p)), `expected ${why}, got ${problems([m], ev).join('; ')}`);

test('complete records pass', () => assert.deepEqual(problems([region(), antique()], events), []));
test('empty or false evidence stops the build', () => {
  fails({ ...region(), windowEvidence: { firstEventId: 'a' } }, /last event is missing/);
  fails({ ...region(), firstYear: 1449 }, /event a was in 1450/);
  fails({ ...region(), firstYear: 1454 }, /first year is later/);
  fails({ ...region(), licence: 'CC BY-SA 4.0' }, /not allowed/);
  fails({ ...region(), licence: 'CC BY-NC-SA 4.0' }, /not allowed/);
  fails({ ...region(), clues: [region().clues[0]] }, /two or three clues/);
  fails({ ...region(), clues: [{ text: 'a', source: W }, { text: 'b', lon: 1, lat: 1, source: B }] }, /not tied to a spot/);
  fails({ ...region(), files: { map: '1450.json' } }, /read as a year/);
  fails({ ...antique(), windowEvidence: {} }, /catalogue/);
  fails({ ...antique(), firstYear: 1620 }, /more than 10 years/);
  fails({ ...antique(), scan: { ...antique().scan!, searched: '' } }, /searched/);
});
test('an event needs two sources from different places', () => {
  fails(region(), /two sources/, [{ ...events[0], sources: [W] }, events[1]]);
  fails(region(), /two sources/, [{ ...events[0], sources: [W, 'https://de.wikipedia.org/wiki/Y'] }, events[1]]);
});
