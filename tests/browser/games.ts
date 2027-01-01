// Whole games in real browser windows against the real server: node tests/browser/games.ts [alone] [2] [5] [8]
// Needs `npm run maps`, `npm run build` and Playwright with Chromium. Pictures go to out/play.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { startServer } from '../server/local.ts';
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync('out/play', { recursive: true });
const want = process.argv.slice(2), all = !want.length;
const { url, stop } = await startServer(), b = await chromium.launch(), t0 = Date.now(), sec = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`;
type P = any; let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) { bad++; console.log('  WRONG:', what); } };
async function phone(name: string, o: object = {}) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ...o }), p: P = await c.newPage(); p.setDefaultTimeout(20_000); p.errs = []; p.lost = new Set(); p.keys = new Set(); p.who = name;
  p.on('console', (m: P) => { if (m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED|WebSocket connection|ERR_FAILED|^Tile |Unable to open/.test(m.text())) p.errs.push(m.text().slice(0, 200)); }); p.on('pageerror', (e: Error) => p.errs.push(e.message)); p.on('response', (x: P) => { if (x.url().includes('/m/')) { if (x.ok()) p.lost.delete(x.url()); else p.lost.add(x.url()); } }); p.on('request', (r: P) => { const m = /\/m\/([a-z]{12})\.dzi/.exec(r.url()); if (m) p.last = m[1]; });
  return p;
}
const shot = (p: P, n: string) => p.screenshot({ path: `out/play/${n}.png` });
const type = async (p: P, y: string) => { for (const d of y) await p.locator('.keys').getByRole('button', { name: d, exact: true }).tap(); await p.locator('.guess').tap(); };
const round = (p: P, n: number) => p.waitForFunction((k: number) => document.querySelector('.count b')?.textContent?.startsWith(`${k}/`) && document.querySelector('.keys'), n);
const skip = async (p: P) => { await p.waitForSelector('.reveal'); await p.locator('.scale').tap(); await p.waitForSelector('.round.now'); };

/** Every picture that failed has to have arrived in the end. */
const arrived = (p: P) => check(!p.lost.size, `${p.who}: pictures that never arrived: ${[...p.lost].slice(0, 3).join(' ')}`);
/** The line is cut for four seconds just as the first map starts to load. Afterwards the map must be there, sharp, by itself. */
async function signal() {
  const p = await phone('Cut'); let cut = true; const sharp = new Set<string>(); await p.route('**/m/**', (r: P) => (cut ? r.abort('internetdisconnected') : r.continue()));
  p.on('response', (r: P) => { const m = /_files\/(1\d)\//.exec(r.url()); if (m && r.ok()) sharp.add(r.url()); });
  await p.goto(url); await p.getByRole('button', { name: 'Play alone' }).tap(); await round(p, 1); await p.waitForTimeout(4000); cut = false;
  const back = await p.waitForSelector('.scan.open', { timeout: 15_000 }).then(() => true, () => false); for (let i = 0; i < 3; i++) { await p.getByRole('button', { name: 'Zoom in' }).tap(); await p.waitForTimeout(500); } for (let i = 0; i < 40 && sharp.size < 2; i++) await p.waitForTimeout(200); await shot(p, 'cut'); check(back, 'the map did not come back after a short loss of signal'); check(sharp.size > 1, `only ${sharp.size} sharp pictures after the loss of signal`);
  console.log(sec(), 'line cut while a map loads:', back ? 'the map came back' : 'NO MAP', sharp.size, 'sharp pictures'); await p.context().close();
}
async function alone() {
  const p = await phone('solo'); await p.goto(url); await p.waitForTimeout(600); await shot(p, 'home_first');
  await p.getByRole('button', { name: 'Play alone' }).tap(); await round(p, 1); check(await p.locator('.timer').count() === 0, 'alone starts without a clock');
  let sum = 0; const keys = new Set<string>();
  for (let n = 1; n <= 10; n++) {
    await round(p, n); if (n === 4) { await p.reload(); await round(p, 4); }
    await p.waitForSelector('.scan.open'); const key = await p.evaluate(() => performance.getEntriesByType('resource').map((r) => /\/m\/([a-z]{12})\.dzi/.exec(r.name)?.[1]).filter(Boolean)); const now = key.length > 1 ? p.last : key[0]; keys.add(now);
    await type(p, n === 2 || n === 7 ? '1750' : '1800'); await skip(p); await p.waitForTimeout(120); const got = Number((await p.locator('.score b').first().innerText()).replace('−', '-').replace('+', '')); sum += got; await p.locator('.score .btn').tap();
  }
  await p.waitForSelector('.result'); await p.waitForTimeout(700); await shot(p, 'result_alone'); const total = Number((await p.locator('.result header .points > b').innerText()).replace('−', '-'));
  check(total === sum, `total ${total} is not the sum ${sum}`); check(await p.getByText('New best!').count() === 1, 'first game is the best game'); check(await p.locator('.ten li').count() === 10, 'ten maps in the result'); check(await p.locator('.thumb img').evaluateAll((x: HTMLImageElement[]) => x.slice(0, 3).every((i) => i.naturalWidth > 100)), 'small pictures show');
  await p.locator('.ten button').first().tap(); await p.waitForSelector('.look .scan.open'); await p.waitForTimeout(500); await shot(p, 'result_look'); await p.getByRole('button', { name: 'Close' }).tap(); await p.waitForSelector('.look', { state: 'detached' });
  await p.getByRole('button', { name: 'Play again' }).tap(); await round(p, 1); await p.goto(url); await round(p, 1); // an unfinished game goes on after closing the page
  await type(p, '1700'); await skip(p); await p.getByRole('button', { name: 'Leave' }).tap(); await p.getByRole('button', { name: 'Leave' }).tap(); await p.waitForSelector('.home .record'); await p.waitForTimeout(300); await shot(p, 'home_again');
  await p.reload(); await p.waitForSelector('.home'); check(await p.locator('.keys').count() === 0, 'home stays home after leaving'); check(!p.errs.length, `errors: ${p.errs.join(' | ')}`); console.log(sec(), 'alone: total', total); await p.context().close();
}

async function room(size: number) {
  const names = ['Ana', 'Ben', 'Cleo', 'Dmitri', 'Élodie', 'Farah', 'Goran', 'Hana'].slice(0, size), ps: P[] = await Promise.all(names.map((n) => phone(n))), host = ps[0];
  await host.goto(url); await host.getByRole('button', { name: 'Open a room' }).tap(); await host.locator('#name').fill(names[0]); await host.getByRole('button', { name: 'Open a room' }).tap(); await host.waitForSelector('.lobby'); const code = await host.locator('.invite h1 span').innerText();
  check(await host.getByRole('button', { name: 'Waiting for another player' }).isDisabled(), 'cannot start alone');
  if (size > 1) { const s = await ps[size - 1].context().newCDPSession(ps[size - 1]); await s.send('Network.enable'); await s.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50_000, uploadThroughput: 25_000 }); } // one very slow phone
  await Promise.all(ps.slice(1).map(async (p, i) => {
    if (i % 2 === 0) await p.goto(`${url}/${code.toLowerCase()}`); else { await p.goto(url); await p.locator('#code').fill(code.toLowerCase()); await p.getByRole('button', { name: 'Join', exact: true }).tap(); }
    await p.locator('#name').fill(names[i + 1]); await p.getByRole('button', { name: `Join room ${code}` }).tap(); await p.waitForSelector('.lobby', { timeout: 40_000 });
  }));
  await host.waitForFunction((k: number) => document.querySelectorAll('.crew li').length === k, size); await host.getByRole('radio', { name: 'Off' }).tap(); await host.waitForTimeout(250); if (size === 8) { await host.evaluate(() => scrollTo(0, 0)); await shot(host, 'lobby_eight'); } if (size === 5) { await shot(host, 'lobby_host'); await shot(ps[1], 'lobby_guest'); }
  await host.getByRole('button', { name: 'Start the game' }).tap(); let live = [...ps], lead = host;
  for (let n = 1; n <= 10; n++) {
    await Promise.all(live.map((p) => round(p, n))); for (let i = 0; i < 60 && new Set(live.map((p) => p.last)).size !== 1; i++) await lead.waitForTimeout(100); check(new Set(live.map((p) => p.last)).size === 1, `round ${n}: not the same map: ${live.map((p) => p.last)}`);
    if (n === 3) { await ps[1].reload(); await round(ps[1], 3); }
    if (n === 5 && size > 2) { const c = ps[2].context(); await c.setOffline(true); await ps[2].evaluate(() => { (window as P).__off = 1; }); await ps[2].waitForTimeout(700); await c.setOffline(false); }
    if (n === 7 && size > 2) { await type(lead, '1810'); await lead.close(); live = live.filter((p) => p !== lead); lead = live[0]; await Promise.all(live.map((p, i) => type(p, String(1650 + i * 40)))); }
    else await Promise.all(live.map((p, i) => type(p, String(1600 + n * 17 + i * 23))));
    await Promise.all(live.map((p) => p.waitForSelector('.reveal'))); if (n === 2 && size === 8) { await ps[3].waitForTimeout(3300); await shot(ps[3], 'reveal_eight'); }
    // After the host has left, whoever is next in the room gets the button.
    if (n >= 7 && size > 2) lead = await Promise.any(live.map((p) => p.waitForSelector('.score .btn', { timeout: 25_000 }).then(() => p)));
    await lead.waitForSelector('.score .btn'); if (await lead.locator('.round.now').count() === 0) await lead.locator('.scale').tap(); await lead.waitForTimeout(60); await lead.locator('.score .btn').tap();
  }
  await Promise.all(live.map((p) => p.waitForSelector('.result', { timeout: 40_000 }))); await live[0].waitForTimeout(500);
  const table = await Promise.all(live.map((p) => p.locator('.standings li').evaluateAll((x: HTMLElement[]) => x.map((l) => [l.querySelector('i')!.textContent, l.querySelector('span')!.textContent, l.querySelector('b')!.textContent].join(' '))))); const same = table.map((t, i) => t.map((l: string) => l.replace(' You ', ` ${live[i].who} `)).join(', ')); check(new Set(same).size === 1, `different standings:\n   ${same.join('\n   ')}`);
  const totals = table[0].map((l: string) => Number(l.split(' ').at(-1)!.replace('−', '-'))); check(totals.every((t: number, i: number) => !i || t >= totals[i - 1]), 'lowest total first'); if (size === 5) await shot(lead, 'result_room');
  await lead.getByRole('button', { name: 'Play again' }).tap(); await Promise.all(live.map((p) => p.waitForSelector('.lobby'))); if (live.length > 1) { await lead.getByRole('button', { name: 'Start the game' }).tap(); await Promise.all(live.map((p) => round(p, 1))); }
  for (const p of live) { check(!p.errs.length, `${p.who}: ${p.errs.join(' | ')}`); arrived(p); } console.log(sec(), `${size} phones: ${same[0]}`); await Promise.all(ps.map((p) => p.context().close()));
}
async function doors() {
  const p = await phone('door'); await p.goto(`${url}/QQQQ`); await p.locator('#name').fill('Zoe'); await p.getByRole('button', { name: 'Join room QQQQ' }).tap(); await p.getByText('This room does not exist').waitFor(); await shot(p, 'no_room'); await p.getByRole('button', { name: 'Home' }).tap(); await p.waitForSelector('.home'); check(new URL(p.url()).pathname === '/', 'address goes home');
  const d = await phone('desk', { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false }); await d.goto(url); await d.waitForTimeout(500); await shot(d, 'home_desk'); await d.getByRole('button', { name: 'Open a room' }).click(); await d.locator('#name').fill('Ana'); await d.keyboard.press('Enter'); await d.waitForSelector('.lobby'); await d.waitForTimeout(300); await shot(d, 'lobby_desk');
  const s = await phone('small', { viewport: { width: 360, height: 740 }, colorScheme: 'dark' }); await s.goto(url); await s.waitForTimeout(400); await shot(s, 'home_small'); const l = await phone('land', { viewport: { width: 844, height: 390 } }); await l.goto(url); await l.waitForTimeout(400); await shot(l, 'home_land');
  for (const x of [p, d, s, l]) { check(!x.errs.length, `${x.who}: ${x.errs.join(' | ')}`); check(!(await x.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${x.who} scrolls sideways`); await x.context().close(); }
}
try { const jobs = [...(all || want.includes('alone') ? [alone(), doors(), signal()] : []), ...(want.includes('signal') ? [signal()] : []), ...[2, 5].filter((n) => all || want.includes(String(n))).map(room)]; const r = await Promise.allSettled(jobs); if (all || want.includes('8')) r.push(...(await Promise.allSettled([room(8)]))); for (const x of r) if (x.status === 'rejected') { bad++; console.log('  FAILED:', String(x.reason.message).split('\n').slice(0, 4).join(' ')); } } finally { await b.close(); stop(); }
console.log(bad ? `${bad} problems` : 'all games passed', 'after', sec()); process.exit(bad ? 1 : 0);
