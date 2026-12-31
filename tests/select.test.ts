import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dice } from './dice.ts';
import { mixProblems, pickGame, type Choice } from '../rules/select.ts';
import { readMaps } from '../workshop/lib/records.ts';
import { quotas } from '../workshop/report.ts';

/** 1,000 made-up maps, spread as in the quota table. */
function full(): Choice[] {
  const q = quotas(), r = dice(1), out: Choice[] = [];
  for (const [part, row] of Object.entries(q.parts)) row.forEach((n, i) => { const [a, b] = q.periods[i]; for (let k = 0; k < n; k++) out.push({ key: `${part}-${i}-${k}`, part, region: `${part}-${Math.floor(r() * 5)}`, firstYear: a + Math.floor(r() * (b - a + 1)), difficulty: 1 + Math.floor(r() * 3), maker: `m${Math.floor(r() * 500)}` }); });
  return out;
}
test('10,000 games follow the mixing rules', () => {
  const all = full(), r = dice(2); assert.equal(all.length, 1000);
  for (let i = 0; i < 10_000; i++) assert.deepEqual(mixProblems(pickGame(all, [], r)), []);
});
test('one player sees no map twice in 50 games, and every map comes up in 150', () => {
  const all = full(), r = dice(3); let seen: string[] = []; const ever = new Set<string>();
  for (let g = 0; g < 150; g++) {
    const game = pickGame(all, [seen], r).map((m) => m.key);
    if (g < 50) assert.ok(!game.some((k) => seen.includes(k)), `game ${g} repeats a map`);
    game.forEach((k) => ever.add(k)); seen = [...game, ...seen.filter((k) => !game.includes(k))].slice(0, 1000);
  }
  assert.ok(ever.size > 980, `only ${ever.size} maps came up`);
});
test('the maps that exist today give good games again and again', () => {
  const all: Choice[] = readMaps().map((m) => ({ key: m.files.map, part: m.part, region: m.region, firstYear: m.firstYear, difficulty: m.difficulty, maker: m.maker.name })), r = dice(4); let seen: string[] = [];
  for (let g = 0; g < 400; g++) { const game = pickGame(all, [seen], r); assert.deepEqual(mixProblems(game), []); const keys = game.map((m) => m.key); if (g === 1) assert.ok(keys.filter((k) => seen.includes(k)).length <= 2, 'the second game repeats too much'); seen = [...keys, ...seen.filter((k) => !keys.includes(k))]; }
});
test('the check itself notices bad games', () => {
  const m = (i: number, o: Partial<Choice> = {}): Choice => ({ key: `k${i}`, part: ['europe', 'africa', 'americas', 'oceania'][i % 4], region: `r${i}`, firstYear: 1500 + i * 40, difficulty: 2, maker: `m${i}`, ...o }), good = Array.from({ length: 10 }, (_, i) => m(i));
  assert.deepEqual(mixProblems(good), []);
  const bad = (i: number, o: Partial<Choice>, why: RegExp) => assert.ok(mixProblems(good.map((x, k) => (k === i ? { ...x, ...o } : x))).some((p) => why.test(p)));
  bad(5, { region: 'r4' }, /in a row/); bad(1, { difficulty: 3 }, /easier/); bad(3, { maker: 'm2' }, /same maker/); bad(1, { part: 'europe' }, /Europe/); bad(2, { key: 'k1' }, /twice/);
});
