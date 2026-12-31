import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';

/** Dark segments on the frame. With a limit of 60 seconds, one empties every second. */
export const SEGMENTS = 60;
interface Box { x: number; y: number; w: number; h: number }

/** Dark segments run clockwise from the upper left corner, as the clock empties them. */
export function neatline(w: number, h: number, t: number): Box[] {
  const long = w - 2 * t, high = h - 2 * t, half = SEGMENTS;
  // Each side starts dark and ends light, so its number of segments is even.
  const across = Math.min(half - 2, Math.max(2, 2 * Math.round((half * long) / (long + high) / 2))), down = half - across;
  const a = long / across, d = high / down, out: Box[] = [];
  for (let i = 0; i < across; i += 2) out.push({ x: t + i * a, y: 0, w: a, h: t });
  for (let i = 0; i < down; i += 2) out.push({ x: w - t, y: t + i * d, w: t, h: d });
  for (let i = 0; i < across; i += 2) out.push({ x: w - t - (i + 1) * a, y: h - t, w: a, h: t });
  for (let i = 0; i < down; i += 2) out.push({ x: 0, y: h - t - (i + 1) * d, w: t, h: d });
  return out;
}
const path = (b: Box[]) => b.map((r) => `M${r.x.toFixed(2)} ${r.y.toFixed(2)}h${r.w.toFixed(2)}v${r.h.toFixed(2)}h${(-r.w).toFixed(2)}z`).join('');

interface Props { left?: number; thickness?: number; label?: string; className?: string; children: ReactNode }
/** `left` is the share of the time that is left, from 1 to 0. */
export function Frame({ left = 1, thickness = 9, label, className = '', children }: Props) {
  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = box.current!, read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read(); const o = new ResizeObserver(read); o.observe(el); return () => o.disconnect();
  }, []);
  const t = thickness, { w, h } = size;
  const all = useMemo(() => (w > 60 && h > 60 ? neatline(w - 1, h - 1, t) : []), [w, h, t]);
  const gone = Math.min(all.length, Math.max(0, Math.round((1 - left) * all.length)));
  return (
    <div ref={box} className={`frame ${left > 0 && left <= 10 / SEGMENTS + 1e-6 ? 'last' : ''} ${className}`}>
      {all.length > 0 && (
        <svg aria-hidden="true" viewBox={`-0.5 -0.5 ${w} ${h}`}>
          <rect className="line" width={w - 1} height={h - 1} />
          <rect className="line" x={t} y={t} width={w - 1 - 2 * t} height={h - 1 - 2 * t} />
          <path className="line" d={`M${t} 0v${t}H0M${w - 1 - t} 0v${t}H${w - 1}M${t} ${h - 1}v${-t}H0M${w - 1 - t} ${h - 1}v${-t}H${w - 1}`} />
          <path className="line" d={path(all.slice(0, gone))} strokeOpacity={0.45} />
          {gone < all.length && <path className="dark next" d={path([all[gone]])} />}
          <path className="dark" d={path(all.slice(gone + 1))} />
        </svg>
      )}
      {label && <span className="sr" role="timer">{label}</span>}
      <div className="inside" style={{ inset: t + 2 }}>{children}</div>
    </div>
  );
}
