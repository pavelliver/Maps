import { readFileSync } from 'node:fs';
import type { Year } from '../rules/years.ts';
import type { Candidate } from './lib/candidates.ts';
import { type Rec } from './lib/cliopatria.ts';
import { checkMap } from './lib/known.ts';
import { plate, regions } from './lib/plate.ts';
import type { MapRecord } from './lib/records.ts';

type Quotas = { periods: [Year, Year][] } & Record<'region' | 'antique' | 'themed', Record<string, number[]>>;
export const quotas = (): Quotas => JSON.parse(readFileSync(new URL('../content/quotas.json', import.meta.url), 'utf8'));
export const periodOf = (y: Year, q = quotas()) => q.periods.findIndex(([a, b]) => y >= a && y <= b);
export interface Box { part: string; period: number; quota: number; done: number; candidates: number; failed: number }

/** Candidates that a known city proves wrong are counted as failed, not as left. */
export function regionBoxes(all: Candidate[], maps: MapRecord[], records: Rec[], dropped: { region: string; drawn: Year }[]): Box[] {
  const q = quotas(), out: Box[] = [];
  const inside = new Map(regions().map((r) => { const { projection, side } = plate(r); return [r.id, (lon: number, lat: number) => { const p = projection([lon, lat]); return !!p && p[0] >= 0 && p[1] >= 0 && p[0] <= side && p[1] <= side; }]; }));
  const recent = records.filter((r) => r.to >= 1940);
  const wrong = new Set(all.filter((c) => c.drawn >= 1940 && checkMap(recent, c.drawn, c.drawn, c.drawn, inside.get(c.region)!).length));
  const out2 = new Set(dropped.map((d) => `${d.region}@${d.drawn}`));
  const used = new Set(maps.filter((m) => m.kind === 'region').map((m) => `${m.region}@${m.drawn}`));
  for (const [part, row] of Object.entries(q.region)) row.forEach((quota, period) => {
    const here = all.filter((c) => c.part === part && periodOf(c.drawn, q) === period), key = (c: Candidate) => `${c.region}@${c.drawn}`;
    const failed = here.filter((c) => wrong.has(c) || out2.has(key(c)));
    const left = here.filter((c) => !failed.includes(c) && !used.has(key(c)));
    // No region may supply more than a third of its part, so more than that from one region does not count.
    const cap = Math.ceil((row.reduce((a, b) => a + b, 0) * 1.5) / 3), per = new Map<string, number>();
    let usable = 0; for (const c of left) { const n = (per.get(c.region) ?? 0) + 1; per.set(c.region, n); if (n <= cap) usable++; }
    out.push({ part, period, quota, done: maps.filter((m) => m.kind === 'region' && m.part === part && periodOf(m.firstYear, q) === period).length, candidates: usable, failed: failed.length });
  });
  return out;
}

export function printReport(boxes: Box[], maps: MapRecord[]): string {
  const q = quotas(), heads = ['500 BCE–499', '500–1499', '1500–1799', '1800–1899', '1900–today'];
  const lines = ['# Quota report', '', '## Region maps', '', 'Each box: finished / quota · candidates left · failed', '', `| Part | ${heads.join(' | ')} |`, `|---|${heads.map(() => '---').join('|')}|`];
  for (const part of Object.keys(q.region)) lines.push(`| ${part} | ${boxes.filter((b) => b.part === part).map((b) => (b.quota || b.candidates ? `${b.done}/${b.quota} · ${b.candidates} · ${b.failed}` : '–')).join(' | ')} |`);
  const open = boxes.filter((b) => b.quota > 0), low = open.filter((b) => b.done + b.candidates < 1.5 * b.quota);
  const worst = Math.min(...open.map((b) => (b.done + b.candidates) / b.quota));
  lines.push('', low.length ? `**Too few candidates:** ${low.map((b) => `${b.part} ${heads[b.period]}`).join(', ')}` : `Every box has at least ${worst.toFixed(1)} times the region maps it needs (1.5 is the minimum).`);
  for (const kind of ['antique', 'themed'] as const) {
    lines.push('', `## ${kind === 'antique' ? 'Antique' : 'Themed'} maps`, '', 'Each box: finished / quota', '', `| Part | ${heads.join(' | ')} |`, `|---|${heads.map(() => '---').join('|')}|`);
    for (const [part, row] of Object.entries(q[kind])) lines.push(`| ${part} | ${row.map((n, i) => { const d = maps.filter((m) => m.kind === kind && m.part === part && periodOf(m.firstYear, q) === i).length; return n || d ? `${d}/${n}` : '–'; }).join(' | ')} |`);
  }
  return lines.join('\n') + '\n';
}
export const enough = (boxes: Box[]) => boxes.every((b) => b.done + b.candidates >= 1.5 * b.quota);
