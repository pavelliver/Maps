/** Six tints; neighbours never share one. A state keeps its favourite tint from map to map where possible. */
export const TINTS = 6;
/**
 * `borders` must differ. `straits` (states facing each other across narrow water) should differ too, but give way,
 * one by one from the end of the list, when a scattered empire would otherwise need a seventh tint.
 */
export function assignTints(names: string[], borders: number[][], straits: [number, number][] = []): number[] {
  for (let keep = straits.length; ; keep = Math.floor(keep / 2)) {
    const all = borders.map((n) => new Set(n));
    for (const [i, j] of straits.slice(0, keep)) { all[i].add(j); all[j].add(i); }
    const t = colour(names, all);
    if (t) return t;
    if (!keep) throw new Error('Six tints are not enough for this map');
  }
}
function colour(names: string[], next: Set<number>[]): number[] | null {
  const tint = new Array<number>(names.length).fill(-1); let steps = 0;
  const used = (i: number) => new Set([...next[i]].map((j) => tint[j]).filter((t) => t >= 0));
  const solve = (): boolean => {
    let i = -1, most = -1;
    for (let k = 0; k < names.length; k++) if (tint[k] < 0) { const u = used(k).size * 1000 + next[k].size; if (u > most) { most = u; i = k; } }
    if (i < 0) return true;
    if (++steps > 20_000) return false;
    const no = used(i), first = hash(names[i]) % TINTS;
    for (let k = 0; k < TINTS; k++) { const t = (first + k) % TINTS; if (no.has(t)) continue; tint[i] = t; if (solve()) return true; tint[i] = -1; }
    return false;
  };
  return solve() ? tint : null;
}
export function hash(s: string): number { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); return h >>> 0; }
