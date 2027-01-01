// Second check: the covered map as players see it, and every clue spot enlarged.
import { existsSync, readFileSync, readdirSync } from 'node:fs'; import { coveredScan, fetchScan } from '/home/user/maps/workshop/lib/scan.ts';
import { createRequire } from 'node:module'; const sharp = createRequire('/home/user/maps/package.json')('sharp');
const T = '/tmp/claude-0/s/196148877835/scratchpad/t7/', R = '/home/user/maps/content/', all = new Map<string, any>(); for (const d of ['maps', 'waiting']) for (const f of readdirSync(R + d)) { const r = JSON.parse(readFileSync(`${R}${d}/${f}`, 'utf8')); all.set(r.windowEvidence.catalogueLink.split('/').at(-2), r); }
const ids: string[] = process.argv[2] === 'live' ? [...all].filter(([, r]) => existsSync(`${R}maps/${r.id}.json`)).map(([i]) => i) : process.argv[2] === 'pick' ? JSON.parse(readFileSync(T + 'pick.json', 'utf8')) : process.argv.slice(2), todo = ids.filter((i) => !existsSync(`${T}rv/${i}.jpg`));
await Promise.all([0, 1, 2, 3].map(async () => { for (let i = todo.shift(); i; i = todo.shift()) {
  const r = all.get(i), s = existsSync(`${T}s/${i}.jpg`) ? `${T}s/${i}.jpg` : (await fetchScan(r.scan.url, r.scan.sha256)).path; if (!r) { console.log('no scan or record', i); continue; }
  try { const { data, raw, crop } = await coveredScan(r, s), W = raw.raw.width, H = raw.raw.height, img = () => sharp(data, { ...raw, limitInputPixels: false });
    const whole = await img().resize({ width: 740, height: 740, fit: 'inside' }).toBuffer({ resolveWithObject: true }), k = whole.info.width / W, parts: any[] = [{ input: await sharp(whole.data, { raw: { width: whole.info.width, height: whole.info.height, channels: whole.info.channels } }).png().toBuffer(), left: 0, top: 0 }];
    for (const [n, c] of r.clues.entries()) { const x = c.x - crop.x, y = c.y - crop.y, w = Math.round(Math.max(700, Math.min(W, H) * .2)), h = Math.round(w * 365 / 400), l = Math.max(0, Math.min(W - w, Math.round(x - w / 2))), t = Math.max(0, Math.min(H - h, Math.round(y - h / 2)));
      const px = 750 + (n % 2) * 405, py = (n >> 1) * 370; parts.push({ input: await img().extract({ left: l, top: t, width: Math.min(w, W), height: Math.min(h, H) }).resize(400, 365, { fit: 'fill' }).png().toBuffer(), left: px, top: py });
      const dot = (X: number, Y: number, q: number) => parts.push({ input: Buffer.from(`<svg width="44" height="44"><circle cx="22" cy="22" r="17" fill="none" stroke="#e0002a" stroke-width="3"/><text x="2" y="12" font-size="15" font-family="sans-serif" font-weight="bold" fill="#e0002a">${q}</text></svg>`), left: Math.max(0, Math.round(X - 22)), top: Math.max(0, Math.round(Y - 22)) });
      dot(x * k, y * k, n + 1); dot(px + (x - l) * 400 / w, py + (y - t) * 365 / h, n + 1); }
    await sharp({ create: { width: 1560, height: 745, channels: 3, background: '#fff' } }).composite(parts).jpeg({ quality: 82 }).toFile(`${T}rv/${i}.jpg`);
  } catch (e) { console.log('FAILED', i, (e as Error).message.slice(0, 120)); } } }));
console.log('done', ids.length);
