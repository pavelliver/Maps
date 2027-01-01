import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { makeRoom, Phone, startServer } from './local.ts';

let url = '', stop = () => {};
before(async () => { ({ url, stop } = await startServer()); }); after(() => stop());

test('phones that fall asleep without a goodbye hold up nobody, not even the host', async () => {
  const code = await makeRoom(url), [a, b, c] = ['Ana', 'Ben', 'Cleo'].map((n) => new Phone(url, code, n)); for (const p of [a, b, c]) { await p.join(); await p.until((v) => v.players.some((s) => s.name === p.name)); }
  await a.until((v) => v.players.length === 3); a.say({ t: 'limit', limit: 0 }); a.say({ t: 'start' }); await c.until((v) => v.phase === 'round');
  a.sleep(); const t0 = Date.now(); b.say({ t: 'guess', round: 1, year: 1700 }); c.say({ t: 'guess', round: 1, year: 1710 });
  const v = await c.until((x) => x.phase === 'reveal', 50_000), took = Date.now() - t0; assert.ok(took > 15_000, `after ${took} ms is too soon`);
  assert.deepEqual(v.players.map((p) => p.here), [false, true, true]); const w = await b.until((x) => x.players[1].host, 15_000); assert.equal(w.players[0].host, false); // the game goes on without the host
  b.say({ t: 'next', round: 1 }); await c.until((x) => x.phase === 'round' && x.round!.n === 2);
  await a.join(); const back = await a.until((x) => x.players[0].here && x.round?.n === 2); assert.equal(back.players.length, 3); // and the sleeper gets the same seat back
  console.log(`  went on after ${Math.round(took / 1000)} s`); for (const p of [a, b, c]) p.drop();
});
