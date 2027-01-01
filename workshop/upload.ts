/** Puts the files of out/server/files.json into the storage of the server: `--remote` at Cloudflare, `--local <folder>` on this computer. Only what is new or changed. */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
const local = process.argv[2] === '--local', where = local ? ['--local', '--persist-to', process.argv[3]] : ['--remote'], MOST = 1000, AT_ONCE = 40 * 2 ** 20;
const kv = (...a: string[]) => { const r = spawnSync('node_modules/.bin/wrangler', ['kv', ...a, '--binding', 'FILES', ...where], { encoding: 'utf8', maxBuffer: 2 ** 28, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', CI: '1' } }); if (r.status) throw new Error(`wrangler kv ${a.join(' ').slice(0, 80)}: ${(r.stderr + r.stdout).slice(-700)}`); return r.stdout; };
const files = JSON.parse(readFileSync('out/server/files.json', 'utf8')) as [string, string][], sum = (f: string) => createHash('sha1').update(readFileSync(f)).digest('hex').slice(0, 12);
const list = local ? '[]' : kv('key', 'list'), there = new Map((JSON.parse(list.slice(list.indexOf('['))) as { name: string; metadata?: { sum?: string } }[]).map((k) => [k.name, k.metadata?.sum]));
const todo = files.map(([key, f]) => ({ key, f, sum: sum(f) })).filter((x) => there.get(x.key) !== x.sum);
// The game itself comes first, so that a day's limit never keeps back a correction.
console.log(`${files.length} files, ${files.length - todo.length} are there already, ${todo.length} to send`);
if (!local && todo.length > MOST) throw new Error(`Cloudflare's free plan takes ${MOST} new files a day, these are ${todo.length}.`);
mkdirSync('.cache', { recursive: true }); const note = `.cache/upload-${process.pid}.json`; let sent = 0;
while (todo.length) {
  const part: typeof todo = []; for (let size = 0; todo.length && size < AT_ONCE;) { const x = todo.shift()!; size += statSync(x.f).size; part.push(x); }
  writeFileSync(note, JSON.stringify(part.map((x) => ({ key: x.key, value: readFileSync(x.f).toString('base64'), base64: true, metadata: { sum: x.sum } }))));
  kv('bulk', 'put', note); sent += part.length; console.log(`${sent} sent`);
}
rmSync(note, { force: true });
