import { readFileSync } from 'node:fs';
import type { Year } from '../rules/years.ts';
import type { MapRecord } from './lib/records.ts';

interface Quotas { periods: [Year, Year][]; parts: Record<string, number[]> }
export const quotas = (): Quotas => JSON.parse(readFileSync(new URL('../content/quotas.json', import.meta.url), 'utf8'));
export const periodOf = (y: Year, q = quotas()) => q.periods.findIndex(([a, b]) => y >= a && y <= b);

export function printReport(maps: MapRecord[], failed: { part: string }[]): string {
  const q = quotas(), heads = q.periods.map(([a, b]) => `${a}–${b}`), rule = heads.map(() => '---').join('|');
  const lines = ['# Quota report', '', `${maps.length} maps finished, ${failed.length} looked at and rejected.`, '', 'Each box: finished / quota', '', `| Part of the world | ${heads.join(' | ')} | Total |`, `|---|${rule}|---|`];
  for (const [part, row] of Object.entries(q.parts)) {
    const here = maps.filter((m) => m.part === part);
    lines.push(`| ${part} | ${row.map((n, i) => `${here.filter((m) => periodOf(m.firstYear, q) === i).length}/${n}`).join(' | ')} | ${here.length}/${row.reduce((a, b) => a + b, 0)} |`);
  }
  const from = new Map<string, number>(); for (const m of maps) from.set(m.maker.from, (from.get(m.maker.from) ?? 0) + 1);
  lines.push('', `Makers: ${[...from].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') || 'none yet'}`);
  return lines.join('\n') + '\n';
}
