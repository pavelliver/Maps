import type { Year } from './years.ts';

export const EXACT = -20, WORST = 100;
/** Years between a guess and the nearest correct year. */
export const yearsOff = (guess: Year, first: Year, last: Year): number => Math.max(first - guess, guess - last, 0);
/** One point per year off, at most 100; an exact answer takes 20 points off. No guess costs 100. */
export function points(guess: Year | null, first: Year, last: Year): number {
  if (guess === null) return WORST;
  const off = yearsOff(guess, first, last);
  return off === 0 ? EXACT : Math.min(off, WORST);
}
/** "−20", with a real minus sign. */
export const writePoints = (n: number): string => (n < 0 ? `−${-n}` : String(n));
