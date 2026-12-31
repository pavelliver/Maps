import { useMemo } from 'react';
import type { CSSProperties } from 'react';
/** A short burst of paper squares for an exact answer. */
export function Burst() {
  const bits = useMemo(() => Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2 + Math.random() * 0.3, r = 90 + Math.random() * 130; return { '--x': `${Math.cos(a) * r}px`, '--y': `${Math.sin(a) * r * 0.8 - 40}px`, '--r': `${Math.random() * 540 - 270}deg`, background: ['var(--act)', 'var(--right)', 'var(--ground)', 'var(--p0)', 'var(--p3)'][i % 5], width: `${7 + (i % 3) * 3}px`, height: `${10 + (i % 4) * 2}px` } as CSSProperties; }), []);
  return <span className="burst" aria-hidden="true">{bits.map((s, i) => <i key={i} style={s} />)}</span>;
}
