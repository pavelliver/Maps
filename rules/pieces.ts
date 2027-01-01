/** How a map is cut into pictures: a small one, then levels that double in size, in pieces of this many points. */
export const PIECE = 2048, FIRST_LEVEL = 11;
export const topLevel = (w: number, h: number) => Math.ceil(Math.log2(Math.max(w, h)));
export const pieceName = (key: string, level: number, column: number, row: number) => `${key}_files/${level}/${column}_${row}.webp`;

/** Every file that belongs to a map. */
export function pieces(m: { key: string; w: number; h: number }): string[] {
  const all = [`${m.key}.webp`], top = topLevel(m.w, m.h);
  for (let l = FIRST_LEVEL; l <= top; l++) { const s = 2 ** (top - l), many = (n: number) => Math.ceil(Math.ceil(n / s) / PIECE); for (let c = 0; c < many(m.w); c++) for (let r = 0; r < many(m.h); r++) all.push(pieceName(m.key, l, c, r)); }
  return all;
}
