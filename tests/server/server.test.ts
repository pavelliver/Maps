import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import type { GameMap } from '../../rules/room.ts';
import { makeRoom, Phone, startServer } from './local.ts';

const atlas = new Map((JSON.parse(readFileSync('out/server/atlas.json', 'utf8')) as GameMap[]).map((m) => [m.key, m]));
const records = new Map(((await import('../../workshop/lib/records.ts')).readMaps()).map((m) => [m.files.map, m]));
let url = '', stop = () => {};
before(async () => { ({ url, stop } = await startServer()); }); after(() => stop());

/** Everything that would give a map away. */
function secrets(key: string): string[] {
  const m = atlas.get(key)!, r = records.get(key)!;
  return [...new Set([m.firstYear, m.lastYear].map(String)), m.title, m.maker, m.library, r.windowEvidence.says, r.scan.url, r.id, r.files.reveal, m.region, ...m.clues.flatMap((c) => [c.text, c.source])];
}
/** The numbers in a message that are not years: sizes, time left, the player's own guess. */
const plain = (s: string) => { const v = JSON.parse(s); delete v.round?.map.w; delete v.round?.map.h; delete v.round?.left; delete v.round?.yours; delete v.answer; delete v.next?.w; delete v.next?.h; v.players?.forEach((p: { total?: number }) => delete p.total); return JSON.stringify(v); };

test('three phones play whole games, and no message or file gives an answer away before the round ends', async () => {
  let messages = 0, files = 0;
  await Promise.all([0, 1, 2].map(async (g) => {
    const code = await makeRoom(url), ps = [new Phone(url, code, 'Ana'), new Phone(url, code, 'Ben'), new Phone(url, code, 'Cleo')];
    for (const p of ps) { await p.join(); await p.until((v) => v.players.some((s) => s.name === p.name)); }
    await ps[0].until((v) => v.players.length === 3); ps[0].say({ t: 'start' });
    for (let n = 1; n <= 10; n++) {
      const views = await Promise.all(ps.map((p) => p.until((v) => v.phase === 'round' && v.round!.n === n)));
      const key = views[0].round!.map.key; assert.ok(views.every((v) => v.round!.map.key === key), 'all see the same map');
      const m = atlas.get(key)!, bad = secrets(key);
      if (g === 0) {
        // The files a phone loads now: names, headers and contents.
        const top = Math.ceil(Math.log2(Math.max(m.w, m.h)));
        for (const f of [`${key}.dzi`, `${key}.webp`, `${key}_files/8/0_0.webp`, `${key}_files/${top}/1_1.webp`]) {
          const r = await fetch(`${url}/m/${f}`); assert.equal(r.status, 200, f); const body = Buffer.from(await r.arrayBuffer()).toString('latin1'), head = JSON.stringify([...r.headers]); files++;
          for (const b of bad.filter((x) => x.length > 4)) assert.ok(!body.includes(b) && !head.includes(b), `${f} gives away ${b}`);
          assert.ok(!/Exif|<x:xmpmeta|ImageDescription/.test(body), `${f} carries notes`); assert.ok(!/last-modified/i.test(head));
          if (f.endsWith('.dzi')) for (const y of [m.firstYear, m.lastYear]) assert.ok(!body.replace(/(Width|Height)="\d+"/g, '').includes(String(y)));
        }
      }
      ps[0].say({ t: 'guess', round: n, year: m.firstYear }); await ps[1].until((v) => v.round!.n === n && v.players[0].guessed);
      ps[1].say({ t: 'guess', round: n, year: Math.min(1980, m.lastYear + 13) }); await ps[2].until((v) => v.round!.n === n && v.players[1].guessed);
      for (const p of ps) {
        const during = p.heard.filter((s) => { const v = JSON.parse(s); return (v.phase === 'round' && v.round.n === n) || (v.phase === 'reveal' && v.round.n === n - 1) || v.phase === 'lobby'; }); messages += during.length;
        for (const s of during) { const t = plain(s); for (const b of bad) assert.ok(!t.includes(b), `round ${n}, ${p.name}: a message gives away "${b}"`); }
        if (p !== ps[0]) for (const s of during) { const v = JSON.parse(s); if (v.phase === 'round') assert.ok(!JSON.stringify([v.players, v.round.map.key]).includes(String(m.firstYear)), "another player's guess is visible"); }
      }
      ps[2].say({ t: 'guess', round: n, year: 1700 });
      const done = await Promise.all(ps.map((p) => p.until((v) => v.phase === 'reveal' && v.round!.n === n)));
      assert.equal(done[0].answer!.guesses[0].points, -20); assert.equal(done[1].answer!.guesses[1].off, Math.min(1980, m.lastYear + 13) - m.lastYear);
      assert.ok(bad.filter((b) => JSON.stringify(done[0].answer).includes(b)).length >= 5, 'the search would not notice an answer'); // the same search finds it in the reveal
      assert.deepEqual(done[0].answer, done[1].answer); assert.deepEqual(done[1].players, done[2].players); ps[0].say({ t: 'next', round: n });
    }
    const end = await Promise.all(ps.map((p) => p.until((v) => v.phase === 'end')));
    assert.equal(end[0].players[0].total, -200); assert.deepEqual(end[0].players, end[1].players); assert.deepEqual(end[1].game, end[2].game); assert.equal(end[0].game!.length, 10); ps.forEach((p) => p.drop());
  }));
  // 3 games, 3 phones, 10 rounds, about 5 messages per round.
  assert.ok(messages > 400, `only ${messages} messages`); console.log(`  searched ${messages} messages and ${files} files`);
});
test('a phone that drops out returns to its seat, and a second window takes over from the first', async () => {
  const code = await makeRoom(url), a = await new Phone(url, code, 'Ana').join(), b = await new Phone(url, code, 'Ben').join(); await a.until((v) => v.players.length === 2); a.say({ t: 'start' });
  await b.until((v) => v.phase === 'round'); b.say({ t: 'guess', round: 1, year: 1666 }); await b.until((v) => v.round!.yours === 1666); b.drop(); await a.until((v) => !v.players[1].here);
  b.view = null; await b.join(); const v = await b.until(() => true); assert.equal(v.round!.yours, 1666); assert.equal(v.players.length, 2); assert.equal(v.players[1].here, true);
  const twin = new Phone(url, code, 'Ben'); Object.assign(twin, { secret: b.secret }); await twin.join(); await twin.until((x) => x.round!.yours === 1666); await new Promise((r) => setTimeout(r, 200)); assert.ok(b.closed); assert.equal(a.view!.players[1].here, true);
});
test('when the host leaves, the next player goes on', async () => {
  const code = await makeRoom(url), a = await new Phone(url, code, 'Ana').join(), b = await new Phone(url, code, 'Ben').join(); await a.until((v) => v.players.length === 2); a.say({ t: 'start' }); await b.until((v) => v.phase === 'round');
  a.say({ t: 'leave' }); await b.until((v) => v.players[1].host && !v.players[0].here); b.say({ t: 'guess', round: 1, year: 1600 }); await b.until((v) => v.phase === 'reveal'); b.say({ t: 'next', round: 1 }); await b.until((v) => v.round!.n === 2);
});
test('wrong codes, full rooms and nonsense are answered kindly', async () => {
  const x = await new Phone(url, 'QQQQ', 'Ana').join(); await new Promise((r) => setTimeout(r, 300)); assert.equal(x.trouble, 'no-room');
  const code = await makeRoom(url, true), a = await new Phone(url, code, 'Ana').join(); await a.until((v) => v.alone && v.limit === 0); const c = await new Phone(url, code, 'Ben').join(); await new Promise((r) => setTimeout(r, 300)); assert.equal(c.trouble, 'full');
  (a as unknown as { ws: { send(s: string): void } }).ws.send('{"t":"guess"'); (a as unknown as { ws: { send(s: string): void } }).ws.send('null'); a.say({ t: 'start' }); await a.until((v) => v.phase === 'round');
  assert.equal((await fetch(`${url}/api/rooms/${code}`)).status, 426); assert.equal((await fetch(`${url}/api/other`)).status, 404); assert.notEqual((await (await fetch(`${url}/m/atlas.json`)).text()).slice(0, 1), '[');
});
