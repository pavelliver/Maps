import { spawn, type ChildProcess } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import WebSocket from 'ws';
import type { Hear, Say, View } from '../../rules/protocol.ts';

/** Starts the real server on this computer. */
export async function startServer(): Promise<{ url: string; stop: () => void }> {
  if (!existsSync('dist/site/index.html')) { mkdirSync('dist/site', { recursive: true }); writeFileSync('dist/site/index.html', '<!doctype html><title>test</title>'); }
  if (!existsSync('dist/site/m')) cpSync('out/maps', 'dist/site/m', { recursive: true, filter: (f) => !f.endsWith('.done') });
  const free = () => new Promise<number>((ok) => { const s = createServer().listen(0, () => { const p = (s.address() as { port: number }).port; s.close(() => ok(p)); }); }), port = await free(), inspect = await free();
  const p: ChildProcess = spawn('node_modules/.bin/wrangler', ['dev', '--local', '--port', String(port), '--ip', '127.0.0.1', '--inspector-port', String(inspect), '--persist-to', `.cache/server-${port}`, '--log-level', 'error', '--show-interactive-dev-session=false'], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, detached: true });
  let log = ''; p.stdout!.on('data', (d) => (log += d)); p.stderr!.on('data', (d) => (log += d));
  const url = `http://127.0.0.1:${port}`, until = Date.now() + 40_000;
  for (;;) { try { if ((await fetch(url)).ok) break; } catch { /* not yet */ } if (Date.now() > until || p.exitCode !== null) throw new Error(`the server did not start: ${log.slice(-800)}`); await new Promise((r) => setTimeout(r, 150)); }
  return { url, stop: () => { try { process.kill(-p.pid!, 'SIGKILL'); } catch { /* already gone */ } } };
}

/** A phone that writes down everything it receives. */
export class Phone {
  heard: string[] = []; view: View | null = null; trouble: string | null = null; closed = false;
  private ws!: WebSocket; private waiting: { want: (v: View) => boolean; ok: (v: View) => void }[] = [];
  readonly secret = crypto.randomUUID();
  readonly url: string; readonly code: string; readonly name: string;
  constructor(url: string, code: string, name: string) { this.url = url; this.code = code; this.name = name; }
  async join(): Promise<this> {
    this.closed = false; this.ws = new WebSocket(`${this.url.replace('http', 'ws')}/api/rooms/${this.code}`);
    this.ws.on('message', (d) => { const s = String(d); this.heard.push(s); const m = JSON.parse(s) as Hear; if (m.t === 'trouble') { this.trouble = m.why; return; } this.view = m; this.waiting = this.waiting.filter((w) => !(w.want(m) && (w.ok(m), true))); });
    this.ws.on('close', () => { this.closed = true; }); this.ws.on('error', () => {});
    await new Promise<void>((ok, no) => { this.ws.once('open', () => ok()); this.ws.once('error', no); });
    this.say({ t: 'hello', name: this.name, secret: this.secret }); return this;
  }
  say(s: Say): void { this.ws.send(JSON.stringify(s)); }
  drop(): void { this.ws.terminate(); }
  until(want: (v: View) => boolean, ms = 8000): Promise<View> {
    if (this.view && want(this.view)) return Promise.resolve(this.view);
    return new Promise((ok, no) => { const t = setTimeout(() => no(new Error(`${this.name} waited in vain; last view: ${JSON.stringify(this.view)?.slice(0, 300)}`)), ms); this.waiting.push({ want, ok: (v) => { clearTimeout(t); ok(v); } }); });
  }
}
export const makeRoom = async (url: string, alone = false): Promise<string> => ((await (await fetch(`${url}/api/rooms${alone ? '?alone=1' : ''}`, { method: 'POST' })).json()) as { code: string }).code;
