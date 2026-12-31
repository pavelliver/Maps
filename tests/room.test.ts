import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Say } from '../rules/protocol.ts';
import { apply, gone, hello, LIFETIME, newRoom, tick, view, wake, type Atlas, type GameMap, type Room } from '../rules/room.ts';
import { dice } from './dice.ts';

const word = (i: number) => 'abcdefghijkl'.slice(0, 10) + String.fromCharCode(97 + Math.floor(i / 26), 97 + (i % 26));
const atlas: Atlas = new Map(Array.from({ length: 40 }, (_, i): [string, GameMap] => [word(i), { key: word(i), part: ['europe', 'africa', 'americas', 'oceania', 'world'][i % 5], region: `r${i}`, firstYear: 1500 + i * 10, lastYear: 1500 + i * 10 + (i % 3), difficulty: 1 + (i % 3), maker: `Maker ${i}`, w: 5000, h: 4000, title: `Title ${i}`, clues: [{ text: `Clue ${i}`, x: 0.5, y: 0.5, source: `https://example.org/${i}` }], library: `https://library.example/${i}`, credit: 'c' }]));
const T0 = Date.UTC(2027, 0, 1), secret = (n: string) => n.padEnd(20, 'x');
function setup(names: string[], alone = false) {
  const r = newRoom('ABCD', alone, T0), ids = names.map((n, i) => { const h = hello(r, { t: 'hello', name: n, secret: secret(n) }, `p${i}`); assert.ok('id' in h); return h.id; });
  const say = (i: number, s: Say, at = T0) => apply(r, ids[i], s, at, atlas, dice(7)); return { r, ids, say };
}
const truth = (r: Room) => atlas.get(r.rounds.at(-1)!.map)!;

test('a whole game for three', () => {
  const { r, ids, say } = setup(['Ana', 'Ben', 'Cleo']); say(1, { t: 'start' }); assert.equal(r.phase, 'lobby', 'only the host starts');
  say(0, { t: 'start' }); let now = T0;
  for (let n = 1; n <= 10; n++) {
    const m = truth(r); now += 5000;
    say(0, { t: 'guess', round: n, year: m.firstYear }, now); say(0, { t: 'guess', round: n, year: 1800 }, now);
    say(1, { t: 'guess', round: n, year: m.lastYear + 7 }, now); assert.equal(r.phase, 'round');
    const v = view(r, ids[1], now, atlas); assert.deepEqual(v.players.map((p) => p.guessed), [true, true, false]); assert.equal(v.answer, undefined);
    now += 60_700; tick(r, now, atlas); assert.equal(r.phase, 'reveal', 'the clock ends the round');
    assert.deepEqual(view(r, ids[2], now, atlas).answer!.guesses.map((g) => g.points), [-20, 7, 100]);
    say(1, { t: 'next', round: n }, now); assert.equal(r.phase, 'reveal', 'only the host goes on'); say(0, { t: 'next', round: n }, now); say(0, { t: 'next', round: n }, now);
  }
  const v = view(r, ids[2], now, atlas); assert.equal(v.phase, 'end'); assert.deepEqual(v.players.map((p) => [p.total, p.place]), [[-200, 1], [70, 2], [1000, 3]]); assert.equal(v.game!.length, 10);
  say(1, { t: 'again' }, now); assert.equal(r.phase, 'end'); say(0, { t: 'again' }, now); assert.equal(r.phase, 'lobby'); assert.deepEqual(r.players.map((p) => p.total), [0, 0, 0]);
  const first = [...r.maps]; assert.ok('id' in hello(r, { t: 'hello', name: 'Dan', secret: secret('Dan') }, 'p7'), 'others may join for the rematch'); say(0, { t: 'start' }, now); assert.equal(r.phase, 'round'); assert.ok(!r.maps.some((k) => first.includes(k)), 'a rematch brings new maps');
});
test('a room needs two players; alone, the next game starts at once', () => {
  const { r, say } = setup(['Ana']); say(0, { t: 'start' }); assert.equal(r.phase, 'lobby');
  const a = setup(['Ana'], true); a.say(0, { t: 'start' }); assert.equal(a.r.phase, 'round'); a.r.phase = 'end'; a.say(0, { t: 'again' }); assert.equal(a.r.phase, 'round');
});
test('a tie goes to more exact answers, otherwise the place is shared', () => {
  const { r, ids } = setup(['Ana', 'Ben', 'Cleo']); r.players[0].total = r.players[1].total = r.players[2].total = 5; r.players[1].exact = 1;
  assert.deepEqual(view(r, ids[0], T0, atlas).players.map((p) => p.place), [2, 1, 2]);
});
test('a guess counts only in time, once, for this round and for a real year', () => {
  const { r, say } = setup(['Ana', 'Ben']); say(0, { t: 'start' }); const g = () => r.rounds.at(-1)!.guesses;
  say(0, { t: 'guess', round: 2, year: 1700 }); say(0, { t: 'guess', round: 1, year: 2500 }); say(0, { t: 'guess', round: 1, year: 1700.5 }); assert.deepEqual(g(), {});
  say(0, { t: 'guess', round: 1, year: 1700 }, T0 + 60_600); assert.equal(Object.keys(g()).length, 1, 'a moment late is accepted'); say(1, { t: 'guess', round: 1, year: 1700 }, T0 + 61_000); assert.equal(Object.keys(g()).length, 1);
});
test('a phone that drops out comes back to the same seat and round', () => {
  const { r, ids, say } = setup(['Ana', 'Ben']); say(0, { t: 'start' }); say(1, { t: 'guess', round: 1, year: 1650 }, T0 + 1000); gone(r, ids[1], T0 + 2000);
  assert.deepEqual(hello(r, { t: 'hello', name: 'whatever', secret: secret('Ben') }, 'new'), { id: ids[1] }); const v = view(r, ids[1], T0 + 3000, atlas);
  assert.equal(v.round!.yours, 1650); assert.equal(v.players[1].name, 'Ben'); assert.equal(v.round!.left, 57_000);
  assert.deepEqual(hello(r, { t: 'hello', name: 'Eve', secret: secret('Eve') }, 'p9'), { why: 'started' });
});
test('if the host leaves, the next player becomes host; nobody waits for a missing player for ever', () => {
  const { r, ids, say } = setup(['Ana', 'Ben', 'Cleo']); say(0, { t: 'limit', limit: 0 }); say(0, { t: 'start' }); assert.equal(view(r, ids[0], T0, atlas).round!.left, null);
  gone(r, ids[0], T0); assert.equal(wake(r), T0 + 12_000); say(1, { t: 'guess', round: 1, year: 1600 }, T0 + 1); say(2, { t: 'guess', round: 1, year: 1600 }, T0 + 2); assert.equal(r.phase, 'round');
  tick(r, T0 + 12_000, atlas); assert.equal(r.host, ids[1]); assert.equal(r.phase, 'reveal'); say(1, { t: 'next', round: 1 }, T0 + 13_000); assert.equal(r.phase, 'round');
});
test('rooms hold eight, alone holds one, names stay apart and tidy', () => {
  const { r } = setup(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']); assert.deepEqual(hello(r, { t: 'hello', name: 'I', secret: secret('I') }, 'x'), { why: 'full' });
  assert.deepEqual(hello(setup(['A'], true).r, { t: 'hello', name: 'B', secret: secret('B') }, 'x'), { why: 'full' });
  const q = newRoom('ABCD', false, T0); hello(q, { t: 'hello', name: '  Ana\u200b\n Maria  ', secret: secret('1') }, 'a'); hello(q, { t: 'hello', name: 'ana maria', secret: secret('2') }, 'b'); assert.deepEqual(q.players.map((p) => p.name), ['Ana Maria', 'ana maria 2']);
  assert.deepEqual(hello(q, { t: 'hello', name: ' ', secret: secret('3') }, 'c'), { why: 'name' }); assert.equal(new Set(q.players.map((p) => p.tint)).size, 2); assert.equal(wake(q), T0 + LIFETIME);
});
test('nothing about the answer is in a view before the round ends', () => {
  const { r, ids, say } = setup(['Ana', 'Ben']); let now = T0; say(0, { t: 'start' });
  for (let n = 1; n <= 10; n++) {
    const m = truth(r); say(0, { t: 'guess', round: n, year: m.firstYear }, now);
    for (const id of ids) { const text = JSON.stringify({ ...view(r, id, now, atlas), players: undefined, round: { ...view(r, id, now, atlas).round, yours: undefined } }); for (const bad of [String(m.firstYear), String(m.lastYear), m.title, m.maker, m.clues[0].text, m.library, m.region]) assert.ok(!text.includes(bad), `round ${n} gives away ${bad}`); }
    assert.ok(!JSON.stringify(view(r, ids[1], now, atlas)).includes(String(m.firstYear)), "Ben can see Ana's guess"); assert.ok(!JSON.stringify(view(r, ids[1], now, atlas)).includes('secret'));
    say(1, { t: 'guess', round: n, year: 1555 }, now); assert.equal(r.phase, 'reveal'); now += 1000; say(0, { t: 'next', round: n }, now);
  }
});
