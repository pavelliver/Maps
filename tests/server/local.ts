import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, linkSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { globalAgent } from 'node:https';
import { createServer } from 'node:net';
import WebSocket from 'ws';
import type { Hear, Say, View } from '../../rules/protocol.ts';

/** The storage of the server, filled once with the files that go online. Every test server gets its own copy; the pictures themselves are shared. */
async function stocked(): Promise<string> {
  if (!existsSync('out/server/files.json') || !existsSync('out/server/site.json')) throw new Error('Run npm run maps and npm run build first.');
  const files = JSON.parse(readFileSync('out/server/files.json', 'utf8')) as [string, string][], state = createHash('sha1').update(readFileSync('wrangler.jsonc')).update(files.map(([k, f]) => { const s = statSync(f); return `${k} ${s.size} ${s.mtimeMs}`; }).join()).digest('hex').slice(0, 10), dir = `.cache/stock-${state}`, half = `.cache/half-${state}`;
  for (let i = 0; !existsSync(dir); i++) {
    try { mkdirSync(half); } catch { if (i > 300) throw new Error(`${half} is left over; delete it`); await new Promise((r) => setTimeout(r, 400)); continue; } // another test is filling it
    for (const f of readdirSync('.cache')) if (/^(stock|server)-/.test(f)) rmSync(`.cache/${f}`, { recursive: true, force: true });
    try { execFileSync('node', ['workshop/upload.ts', '--local', half], { stdio: ['ignore', 'ignore', 'inherit'] }); } catch (e) { rmSync(half, { recursive: true, force: true }); throw e; }
    renameSync(half, dir);
  }
  return dir;
}
function copy(from: string, to: string): void { mkdirSync(to, { recursive: true }); for (const f of readdirSync(from, { withFileTypes: true })) { const a = `${from}/${f.name}`, b = `${to}/${f.name}`; if (f.isDirectory()) copy(a, b); else if (from.endsWith('blobs')) linkSync(a, b); else copyFileSync(a, b); } }

/** Starts the real server on this computer. With GAME_URL the tests play on the server that is online instead. */
export async function startServer(): Promise<{ url: string; stop: () => void }> {
  if (process.env.GAME_URL) return { url: process.env.GAME_URL, stop: () => {} };
  const seed = await stocked();
  const free = () => new Promise<number>((ok) => { const s = createServer().listen(0, () => { const p = (s.address() as { port: number }).port; s.close(() => ok(p)); }); }), port = await free(), inspect = await free();
  const home = `.cache/server-${port}`; rmSync(home, { recursive: true, force: true }); copy(seed, home);
  const p: ChildProcess = spawn('node_modules/.bin/wrangler', ['dev', '--local', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', String(inspect), '--persist-to', home, '--log-level', 'error', '--show-interactive-dev-session=false'], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, detached: true });
  let log = ''; p.stdout!.on('data', (d) => (log += d)); p.stderr!.on('data', (d) => (log += d));
  const url = `http://127.0.0.1:${port}`, until = Date.now() + 40_000;
  for (;;) { try { if ((await fetch(url)).ok) break; } catch { /* not yet */ } if (Date.now() > until || p.exitCode !== null) throw new Error(`the server did not start: ${log.slice(-800)}`); await new Promise((r) => setTimeout(r, 150)); }
  return { url, stop: () => { try { process.kill(-p.pid!, 'SIGKILL'); } catch { /* already gone */ } } };
}

/** A phone that writes down everything it receives. */
export class Phone {
  heard: string[] = []; view: View | null = null; trouble: string | null = null; closed = false;
  private ws!: WebSocket; private pulse?: ReturnType<typeof setInterval>; private waiting: { want: (v: View) => boolean; ok: (v: View) => void }[] = [];
  readonly secret = crypto.randomUUID();
  readonly url: string; readonly code: string; readonly name: string;
  constructor(url: string, code: string, name: string) { this.url = url; this.code = code; this.name = name; }
  async join(): Promise<this> {
    this.closed = false; this.ws = new WebSocket(`${this.url.replace('http', 'ws')}/api/rooms/${this.code}`, process.env.GAME_URL ? { agent: globalAgent } : {});
    this.ws.on('message', (d) => { const s = String(d); if (s === 'pong') return; this.heard.push(s); const m = JSON.parse(s) as Hear; if (m.t === 'trouble') { this.trouble = m.why; return; } this.view = m; this.waiting = this.waiting.filter((w) => !(w.want(m) && (w.ok(m), true))); });
    this.ws.on('close', () => { this.closed = true; }); this.ws.on('error', () => {});
    await new Promise<void>((ok, no) => { this.ws.once('open', () => ok()); this.ws.once('error', no); });
    this.say({ t: 'hello', name: this.name, secret: this.secret }); clearInterval(this.pulse); this.pulse = setInterval(() => { if (!this.closed) this.ws.send('ping'); }, 8000); this.pulse.unref(); return this;
  }
  say(s: Say): void { this.ws.send(JSON.stringify(s)); }
  drop(): void { clearInterval(this.pulse); this.ws.terminate(); }
  /** Like a phone with a locked screen: the connection stays open, but nobody is there. */
  sleep(): void { clearInterval(this.pulse); }
  until(want: (v: View) => boolean, ms = process.env.GAME_URL ? 45_000 : 8000): Promise<View> {
    if (this.view && want(this.view)) return Promise.resolve(this.view);
    return new Promise((ok, no) => { const t = setTimeout(() => no(new Error(`${this.name} waited in vain; last view: ${JSON.stringify(this.view)?.slice(0, 300)}`)), ms); this.waiting.push({ want, ok: (v) => { clearTimeout(t); ok(v); } }); });
  }
}
export const makeRoom = async (url: string, alone = false): Promise<string> => ((await (await fetch(`${url}/api/rooms${alone ? '?alone=1' : ''}`, { method: 'POST' })).json()) as { code: string }).code;
