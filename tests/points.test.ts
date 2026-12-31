import assert from 'node:assert/strict';
import { test } from 'node:test';
import { points } from '../rules/points.ts';
import { fromTyped as y } from '../rules/years.ts';
test('the table in the brief', () => {
  const table: [number, number, number, number][] = [
    [y(1912, false), y(1912, false), y(1912, false), -20], [y(1650, false), 1648, 1659, -20], [y(1647, false), 1648, 1659, 1], [y(1700, false), 1648, 1659, 41],
    [y(1500, false), 1648, 1659, 100], [y(1, false), y(1, true), y(1, true), 1], [y(5, true), 3, 10, 7]];
  for (const [g, a, b, want] of table) assert.equal(points(g, a, b), want);
});
test('no guess costs 100', () => assert.equal(points(null, 1648, 1659), 100));
