import { points, yearsOff } from './points.ts';
import { LIMITS, LONGEST_NAME, MOST_PLAYERS, type Answer, type Clue, type Limit, type Picture, type Say, type Trouble, type View } from './protocol.ts';
import { MANY, pickGame, type Choice } from './select.ts';
import type { Year } from './years.ts';

/** Everything the server knows about a map. */
export interface GameMap extends Choice { w: number; h: number; lastYear: Year; title: string; clues: Clue[]; library: string; credit: string }
interface Player { id: string; secret: string; name: string; tint: number; here: boolean; awaySince: number | null; seen: string[]; total: number; exact: number }
interface Round { map: string; endsAt: number | null; guesses: Record<string, Year> }
export interface Room { code: string; alone: boolean; made: number; phase: View['phase']; limit: Limit; host: string; players: Player[]; rounds: Round[]; maps: string[] }

/** A guess that was sent in time may arrive a little late. */
const LATE = 700;
/** A host who is gone this long hands over; a player who is gone this long no longer holds up a round. */
const AWAY = 12_000;
export const LIFETIME = 24 * 60 * 60 * 1000;

export const newRoom = (code: string, alone: boolean, now: number): Room => ({ code, alone, made: now, phase: 'lobby', limit: alone ? 0 : 60, host: '', players: [], rounds: [], maps: [] });
export type Atlas = Map<string, GameMap>;

/** A phone says hello, for the first time or after it lost its connection. */
export function hello(r: Room, say: Extract<Say, { t: 'hello' }>, newId: string): { id: string } | { why: Trouble } {
  const back = r.players.find((p) => p.secret === say.secret);
  if (back) { back.here = true; back.awaySince = null; return { id: back.id }; }
  const name = clean(say.name);
  if (typeof say.secret !== 'string' || say.secret.length < 16 || say.secret.length > 64) return { why: 'name' };
  if (!name) return { why: 'name' };
  if (r.phase !== 'lobby') return { why: 'started' };
  if (r.players.length >= (r.alone ? 1 : MOST_PLAYERS)) return { why: 'full' };
  const used = new Set(r.players.map((p) => p.tint)); let tint = 0; while (used.has(tint)) tint++;
  const seen = (Array.isArray(say.seen) ? say.seen : []).filter((k) => typeof k === 'string' && /^[a-z]{12}$/.test(k)).slice(0, MANY);
  r.players.push({ id: newId, secret: say.secret, name: unique(name, r.players), tint, here: true, awaySince: null, seen, total: 0, exact: 0 });
  if (!r.host) r.host = newId;
  return { id: newId };
}
const clean = (s: unknown) => (typeof s === 'string' ? [...s.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, LONGEST_NAME).join('').trim() : '');
function unique(name: string, players: Player[]): string { let n = name; for (let i = 2; players.some((p) => p.name.toLowerCase() === n.toLowerCase()); i++) n = `${[...name].slice(0, LONGEST_NAME - 2).join('')} ${i}`; return n; }

export function gone(r: Room, id: string, now: number): void {
  const p = r.players.find((x) => x.id === id); if (!p || !p.here) return;
  p.here = false; p.awaySince = now;
}

/** Applies what a player says. Anything that is not allowed at this moment is ignored. */
export function apply(r: Room, id: string, say: Say, now: number, atlas: Atlas, random: () => number = Math.random): void {
  const p = r.players.find((x) => x.id === id); if (!p) return;
  const host = r.host === id, round = r.rounds.at(-1);
  switch (say.t) {
    case 'limit': if (host && r.phase === 'lobby' && LIMITS.includes(say.limit)) r.limit = say.limit; break;
    case 'start': if (host && r.phase === 'lobby' && (r.alone || r.players.filter((x) => x.here).length > 1)) begin(r, now, atlas, random); break;
    // A rematch goes through the waiting room, so that others can still join. Alone it starts at once.
    case 'again': if (host && r.phase === 'end') { if (r.alone) begin(r, now, atlas, random); else { r.phase = 'lobby'; r.rounds = []; for (const x of r.players) { x.total = 0; x.exact = 0; } } } break;
    case 'guess':
      if (r.phase !== 'round' || !round || say.round !== r.rounds.length || id in round.guesses || !Number.isInteger(say.year)) break;
      if (say.year < -499 || say.year > new Date(now).getUTCFullYear() || (round.endsAt !== null && now > round.endsAt + LATE)) break;
      round.guesses[id] = say.year; settle(r, now, atlas); break;
    case 'next':
      if (!host || r.phase !== 'reveal' || say.round !== r.rounds.length) break;
      if (r.rounds.length === r.maps.length) r.phase = 'end'; else open(r, now); break;
    case 'leave':
      if (r.phase === 'lobby') { r.players = r.players.filter((x) => x.id !== id); if (host) r.host = r.players.find((x) => x.here)?.id ?? r.players[0]?.id ?? ''; }
      else { gone(r, id, now); p.awaySince = now - AWAY; tick(r, now, atlas); }
      break;
  }
}

function begin(r: Room, now: number, atlas: Atlas, random: () => number): void {
  r.players = r.players.filter((p) => p.here || p.id === r.host);
  r.maps = pickGame([...atlas.values()], r.players.map((p) => p.seen), random).map((m) => m.key);
  for (const p of r.players) { p.total = 0; p.exact = 0; p.seen = [...r.maps, ...p.seen.filter((k) => !r.maps.includes(k))].slice(0, MANY); }
  r.rounds = []; open(r, now);
}
function open(r: Room, now: number): void {
  r.rounds.push({ map: r.maps[r.rounds.length], endsAt: r.limit ? now + r.limit * 1000 : null, guesses: {} }); r.phase = 'round';
}
/** Ends the round when everyone who is still here has guessed. */
function settle(r: Room, now: number, atlas: Atlas): void {
  const round = r.rounds.at(-1)!;
  const waiting = r.players.some((p) => !(p.id in round.guesses) && (p.here || now - (p.awaySince ?? now) < AWAY));
  if (!waiting) close(r, atlas);
}
function close(r: Room, atlas: Atlas): void {
  const round = r.rounds.at(-1)!, m = atlas.get(round.map)!; r.phase = 'reveal';
  for (const p of r.players) { const g = round.guesses[p.id] ?? null, n = points(g, m.firstYear, m.lastYear); p.total += n; if (n < 0) p.exact++; }
}

/** What happens by itself: the clock runs out, a host is gone, a missing player is no longer waited for. */
export function tick(r: Room, now: number, atlas: Atlas): void {
  const host = r.players.find((p) => p.id === r.host);
  if (host && !host.here && now - (host.awaySince ?? now) >= AWAY) { const i = r.players.indexOf(host), order = [...r.players.slice(i + 1), ...r.players.slice(0, i)], heir = order.find((p) => p.here); if (heir) r.host = heir.id; }
  if (r.phase !== 'round') return;
  const round = r.rounds.at(-1)!;
  if (round.endsAt !== null && now >= round.endsAt + LATE) close(r, atlas);
  else if (r.players.some((p) => p.here)) settle(r, now, atlas);
}
/** When `tick` should run next. */
export function wake(r: Room): number {
  const at = [r.made + LIFETIME], round = r.rounds.at(-1);
  if (r.phase === 'round' && round!.endsAt !== null) at.push(round!.endsAt + LATE);
  if (r.players.some((p) => p.here)) for (const p of r.players) if (!p.here && (p.id === r.host || (r.phase === 'round' && !(p.id in round!.guesses)))) at.push((p.awaySince ?? 0) + AWAY);
  return Math.min(...at);
}

const picture = (m: GameMap): Picture => ({ key: m.key, w: m.w, h: m.h });
function answer(r: Room, round: Round, atlas: Atlas): Answer {
  const m = atlas.get(round.map)!;
  return { title: m.title, first: m.firstYear, last: m.lastYear, maker: m.maker, clues: m.clues, library: m.library, credit: m.credit,
    guesses: r.players.map((p) => { const year = round.guesses[p.id] ?? null; return { id: p.id, year, off: year === null ? null : yearsOff(year, m.firstYear, m.lastYear), points: points(year, m.firstYear, m.lastYear) }; }) };
}
/** Lowest total first; with equal totals more exact answers, and if that is equal too, a shared place. */
export function standings(players: { id: string; total: number; exact: number }[]): Map<string, number> {
  return new Map(players.map((p) => [p.id, 1 + players.filter((q) => q.total < p.total || (q.total === p.total && q.exact > p.exact)).length]));
}

/** What one player may see right now. */
export function view(r: Room, id: string, now: number, atlas: Atlas): View {
  const round = r.rounds.at(-1), place = standings(r.players), over = r.phase === 'reveal' || r.phase === 'end';
  const v: View = { t: 'view', code: r.code, you: id, alone: r.alone, phase: r.phase, limit: r.limit,
    players: r.players.map((p) => ({ id: p.id, name: p.name, tint: p.tint, host: p.id === r.host, here: p.here, total: p.total, exact: p.exact, place: place.get(p.id)!, guessed: r.phase === 'round' && p.id in round!.guesses })) };
  if (round && r.phase !== 'end') {
    v.round = { n: r.rounds.length, of: r.maps.length, map: picture(atlas.get(round.map)!), left: r.phase === 'round' && round.endsAt !== null ? Math.max(0, round.endsAt - now) : null, yours: round.guesses[id] ?? null };
    if (over) { v.answer = answer(r, round, atlas); const n = r.maps[r.rounds.length]; if (n) v.next = picture(atlas.get(n)!); }
  }
  if (r.phase === 'end') v.game = r.rounds.map((x) => ({ ...answer(r, x, atlas), map: picture(atlas.get(x.map)!) }));
  return v;
}
