/**
 * A year is stored as one whole number without a gap: 1 CE = 1, 1 BCE = 0, 2 BCE = -1.
 * So "there is no year 0" is handled here and nowhere else.
 */
export type Year = number;

export const FIRST_YEAR: Year = fromTyped(500, true);

export function fromTyped(digits: number, bce: boolean): Year {
  if (!Number.isInteger(digits) || digits < 1) throw new RangeError(`Not a year: ${digits}`);
  return bce ? 1 - digits : digits;
}

/** Cliopatria writes 1 BCE as -1. */
export function fromSigned(signed: number): Year {
  return signed < 0 ? signed + 1 : signed;
}

export function formatYear(y: Year): string {
  if (y <= 0) return `${1 - y} BCE`;
  return y < 1000 ? `${y} CE` : String(y);
}

export function formatWindow(first: Year, last: Year): string {
  if (first === last) return formatYear(first);
  if (first <= 0 && last <= 0) return `${1 - first} to ${1 - last} BCE`;
  if (first > 0 && last < 1000) return `${first} to ${last} CE`;
  return `${formatYear(first)} to ${formatYear(last)}`;
}
