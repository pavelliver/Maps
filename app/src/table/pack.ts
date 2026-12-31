import type { Room } from '../../../rules/room.ts';

/** A room small enough to travel with a player's presence (at most 4 KiB). Maps are numbers in the shared list. */
export interface Packed { v: [epoch: number, step: number]; now: number; c: string; m: number; f: string; l: number; h: string; p: [id: string, secret: string, name: string, tint: number, here: 0 | 1, away: number | null, total: number, exact: number][]; k: number[]; r: [end: number | null, guesses: (number | null)[]][]; no?: Record<string, string>; /** What has been carried out already, so that a new leader does not do it twice. */ d: [string, number][] }

export function pack(r: Room, keys: string[], v: [number, number], now: number, no: Record<string, string>, done: Map<string, number>): Packed {
  return { v, now, c: r.code, m: r.made, f: r.phase, l: r.limit, h: r.host, p: r.players.map((p) => [p.id, p.secret, p.name, p.tint, p.here ? 1 : 0, p.awaySince, p.total, p.exact]), k: r.maps.map((m) => keys.indexOf(m)), r: r.rounds.map((x) => [x.endsAt, r.players.map((p) => x.guesses[p.id] ?? null)]), d: [...done].filter(([k]) => r.players.some((p) => k.startsWith(p.secret))), ...(Object.keys(no).length ? { no } : {}) };
}
export function unpack(s: Packed, keys: string[]): Room {
  return { code: s.c, alone: false, made: s.m, phase: s.f as Room['phase'], limit: s.l as Room['limit'], host: s.h, maps: s.k.map((i) => keys[i]),
    players: s.p.map(([id, secret, name, tint, here, awaySince, total, exact]) => ({ id, secret, name, tint, here: !!here, awaySince, seen: [], total, exact })),
    rounds: s.r.map(([endsAt, g], n) => ({ map: keys[s.k[n]], endsAt, guesses: Object.fromEntries(g.flatMap((y, i) => (y === null ? [] : [[s.p[i][0], y]]))) })) };
}
/** Everything here comes from another phone, so its shape is checked before use. */
export function sound(x: unknown, count: number): x is Packed {
  const s = x as Packed, n = Number.isFinite;
  return !!s && Array.isArray(s.v) && Array.isArray(s.d) && s.d.every((d) => Array.isArray(d) && typeof d[0] === 'string' && n(d[1])) && s.v.every(n) && n(s.now) && typeof s.c === 'string' && ['lobby', 'round', 'reveal', 'end'].includes(s.f) && Array.isArray(s.p) && s.p.length <= 8 && s.p.every((p) => Array.isArray(p) && typeof p[0] === 'string' && typeof p[1] === 'string' && typeof p[2] === 'string' && n(p[3]) && n(p[6]) && n(p[7]))
    && Array.isArray(s.k) && s.k.length <= 10 && s.k.every((i) => Number.isInteger(i) && i >= 0 && i < count) && Array.isArray(s.r) && s.r.length <= s.k.length && s.r.every((r) => Array.isArray(r) && (r[0] === null || n(r[0])) && Array.isArray(r[1]) && r[1].every((y) => y === null || Number.isInteger(y)));
}
