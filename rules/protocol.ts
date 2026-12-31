import type { Year } from './years.ts';

export const LIMITS = [60, 30, 120, 0] as const;
export type Limit = (typeof LIMITS)[number];
export const MOST_PLAYERS = 8, LONGEST_NAME = 16;

/** What a phone may say. */
export type Say =
  | { t: 'hello'; name: string; secret: string; seen?: string[] }
  | { t: 'limit'; limit: Limit }
  | { t: 'start' }
  | { t: 'guess'; round: number; year: Year }
  | { t: 'next'; round: number }
  | { t: 'again' }
  | { t: 'leave' };

export interface Picture { key: string; w: number; h: number }
export interface Clue { text: string; x: number; y: number; source: string }
export interface Seat { id: string; name: string; tint: number; host: boolean; here: boolean; total: number; exact: number; place: number; guessed: boolean }
export interface Answer { title: string; first: Year; last: Year; maker: string; clues: Clue[]; library: string; credit: string; guesses: { id: string; year: Year | null; off: number | null; points: number }[] }

/** What a phone gets to see after every change. Before a round ends it holds nothing about the answer. */
export interface View {
  t: 'view'; code: string; you: string; alone: boolean; phase: 'lobby' | 'round' | 'reveal' | 'end'; limit: Limit; players: Seat[];
  round?: { n: number; of: number; map: Picture; left: number | null; yours: Year | null };
  answer?: Answer;
  /** The next map, so that it can load in advance. */
  next?: Picture;
  /** After the last round: every map with its answer. */
  game?: (Answer & { map: Picture })[];
}
export type Trouble = 'no-room' | 'full' | 'started' | 'name';
export type Hear = View | { t: 'trouble'; why: Trouble };
