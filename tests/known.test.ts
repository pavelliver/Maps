import assert from 'node:assert/strict';
import { test } from 'node:test';
import { singleStates, readRecords } from '../workshop/lib/cliopatria.ts';
import { checkKnown, checkMap, type Mismatch } from '../workshop/lib/known.ts';

const raw = singleStates(), found = checkKnown(raw, 2024);
const caught = (place: string, year: number, data: RegExp) => found.some((m: Mismatch) => m.place === place && m.from <= year && m.to >= year && data.test(m.data));

test('the errors listed in the brief are caught', () => {
  for (let y = 1975; y <= 1991; y++) assert.ok(caught('Prague', y, /Soviet/), `Prague ${y}`);
  assert.ok(caught('Dhaka', 1972, /Pakistan/));
  assert.ok(caught('Juba', 2012, /Sudan/) && caught('Juba', 2013, /Sudan/));
  assert.ok(caught('Dili', 2003, /Indonesia/));
  assert.ok(caught('Hong Kong', 1998, /British/));
});
test('divided Berlin is caught', () => assert.ok(caught('West Berlin', 1985, /French/) && caught('East Berlin', 1985, /Soviet/)));
test('repairs hold', () => assert.deepEqual(checkKnown(readRecords(), 2024).filter((m) => m.place === 'Prague' && m.from >= 1947), []));
test('a year of change accepts both owners', () => {
  assert.ok(!found.some((m) => m.place === 'Dhaka' && m.from <= 1971 && m.to >= 1971));
  assert.ok(!found.some((m) => m.place === 'Hong Kong' && m.from <= 1997 && m.to >= 1997));
});
test('a map with a window that runs past the real change is refused', () => {
  const all = () => true, recs = readRecords();
  const dhaka = (last: number) => checkMap(recs, 1969, 1969, last, all).filter((t) => t.startsWith('Dhaka'));
  assert.equal(dhaka(1971).length, 0);
  assert.equal(dhaka(1972).length, 1);
});
