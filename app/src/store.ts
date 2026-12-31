/** What this phone remembers. Everything still works when the browser forbids it. */
export interface Seat { code: string; secret: string; alone: boolean; at: number }
export interface Best { total: number; points: number[] }
interface Shelf { name: string; seat: Seat | null; best: Best | null; seen: string[]; aloneLimit: 0 | 60 }
const EMPTY: Shelf = { name: '', seat: null, best: null, seen: [], aloneLimit: 0 }, KEY = 'yotm.v1', DAY = 86_400_000;
let shelf: Shelf = (() => { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { ...EMPTY }; } })();
export const get = <K extends keyof Shelf>(k: K): Shelf[K] => shelf[k];
export function put(s: Partial<Shelf>): void { shelf = { ...shelf, ...s }; try { localStorage.setItem(KEY, JSON.stringify(shelf)); } catch { /* not remembered */ } }
export const seat = (): Seat | null => (shelf.seat && Date.now() - shelf.seat.at < DAY ? shelf.seat : null);
/** Newest first, as the server expects it. */
export function saw(key: string): void { if (shelf.seen[0] !== key) put({ seen: [key, ...shelf.seen.filter((k) => k !== key)].slice(0, 1000) }); }
