import type { Year } from './years.ts';

/** What the choice of maps depends on. The rest of a map does not matter here. */
export interface Choice { key: string; part: string; region: string; firstYear: Year; difficulty: number; maker: string }
export const ROUNDS = 10;
const century = (y: Year) => Math.floor((y - 1) / 100);

/** What is wrong with a game. An empty list means that it follows every mixing rule. */
export function mixProblems(game: Choice[], rounds = ROUNDS): string[] {
  const out: string[] = [];
  if (game.length !== rounds) out.push(`${game.length} maps instead of ${rounds}`);
  if (new Set(game.map((m) => m.key)).size !== game.length) out.push('a map appears twice');
  if (new Set(game.map((m) => m.part)).size < 4) out.push('fewer than 4 parts of the world');
  if (game.filter((m) => m.part === 'europe').length > 3) out.push('more than 3 maps of Europe');
  if (new Set(game.map((m) => century(m.firstYear))).size < 3) out.push('fewer than 3 centuries');
  if (game.some((m, i) => i > 0 && m.region === game[i - 1].region)) out.push('the same region twice in a row');
  if (new Set(game.map((m) => m.maker)).size !== game.length) out.push('two maps by the same maker');
  const rest = Math.min(...game.slice(2).map((m) => m.difficulty));
  if (game.slice(0, 2).some((m) => m.difficulty > rest)) out.push('does not start with two easier maps');
  return out;
}

/**
 * Picks the maps of one game. `seen` holds the maps every player in the room has seen, newest first.
 * Maps that nobody has ever seen come first, then those from more than 50 games ago, oldest first.
 * If that is not enough, those that the fewest players have seen in the last 50 games, longest ago.
 */
export function pickGame(all: Choice[], seen: string[][], random: () => number = Math.random, rounds = ROUNDS): Choice[] {
  const cost = new Map<string, number>();
  for (const list of seen) list.forEach((key, i) => { const [players, newest] = split(cost.get(key) ?? 0); cost.set(key, join(players + (i < RECENT ? 1 : 0), Math.max(newest, MANY - i))); });
  for (let attempt = 0; attempt < 400; attempt++) {
    const order = all.map((m) => ({ m, c: cost.get(m.key) ?? 0, r: random() })).sort((a, b) => a.c - b.c || a.r - b.r).map((x) => x.m);
    // After many failures the order is loosened step by step, so that a small collection still gives a good mix.
    if (attempt > 40) for (let k = 0; k < Math.min(order.length, attempt / 4); k++) { const i = Math.floor(random() * order.length), j = Math.floor(random() * Math.min(order.length, rounds * 2)); [order[i], order[j]] = [order[j], order[i]]; }
    const game = arrange(collect(order, rounds), random);
    if (game && !mixProblems(game, rounds).length) return game;
  }
  throw new Error('No good mix of maps was found');
}
/** How many maps a phone remembers, and how many of them must not come back: 50 games. */
export const MANY = 1000;
const RECENT = 50 * ROUNDS;
const join = (players: number, newest: number) => players * (MANY + 1) + newest;
const split = (c: number): [number, number] => [Math.floor(c / (MANY + 1)), c % (MANY + 1)];

function collect(order: Choice[], rounds: number): Choice[] {
  const out: Choice[] = [], per = new Map<string, number>(), makers = new Set<string>(), regions = new Map<string, number>();
  for (const m of order) {
    if (out.length === rounds) break;
    const p = per.get(m.part) ?? 0, r = regions.get(m.region) ?? 0;
    // Three of one part and two of one region at most: enough variety, and never two alike in a row.
    if (p >= 3 || r >= 2 || makers.has(m.maker)) continue;
    out.push(m); per.set(m.part, p + 1); regions.set(m.region, r + 1); makers.add(m.maker);
  }
  return out;
}
function arrange(maps: Choice[], random: () => number): Choice[] | null {
  const mixed = maps.map((m) => ({ m, r: random() })).sort((a, b) => a.r - b.r).map((x) => x.m);
  const easy = [...mixed].sort((a, b) => a.difficulty - b.difficulty).slice(0, 2);
  const out = [...easy, ...mixed.filter((m) => !easy.includes(m))];
  for (let i = 1; i < out.length; i++) {
    if (out[i].region !== out[i - 1].region) continue;
    const j = out.findIndex((m, k) => k > i && m.region !== out[i - 1].region && m.region !== out[i + 1]?.region);
    if (j < 0 || i < 2) return null;
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
