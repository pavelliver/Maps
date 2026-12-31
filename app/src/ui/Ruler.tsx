import { useLayoutEffect, useRef, useState } from 'react';
import { formatWindow, formatYear, type Year } from '../../../rules/years.ts';
import { T } from '../text.ts';
import './ruler.css';

export interface Guess { name: string; year: Year; you?: boolean; tint?: string }
interface Props { first: Year; last: Year; guesses: Guess[]; play?: boolean }
/** A guess farther away than this costs the full 100 points anyway, so it stands at the edge with an arrow. */
const FAR = 100;
const STEPS = [1, 2, 5, 10, 20, 50];
/** The moments of the reveal, in milliseconds. */
export const REVEAL = { window: 1600, points: 2100, end: 2900, pin: (i: number, n: number) => 450 + (n > 1 ? (i * 850) / (n - 1) : 300) };
/** The farthest guess lands first. */
export const pinOrder = <G extends { year: Year }>(g: G[], first: Year, last: Year): G[] => [...g].sort((a, b) => distance(b.year, first, last) - distance(a.year, first, last));

const distance = (g: Year, first: Year, last: Year) => (g < first ? first - g : g > last ? g - last : 0);

export function Ruler({ first, last, guesses, play }: Props) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  useLayoutEffect(() => { const el = box.current!, o = new ResizeObserver(() => setW(el.clientWidth)); setW(el.clientWidth); o.observe(el); return () => o.disconnect(); }, []);
  const near = guesses.map((g) => ({ ...g, at: Math.min(last + FAR, Math.max(first - FAR, g.year)), off: distance(g.year, first, last) }));
  let lo = Math.min(first, ...near.map((g) => g.at)), hi = Math.max(last, ...near.map((g) => g.at));
  const pad = Math.max((hi - lo) * 0.1, (30 - (hi - lo)) / 2, 2); lo -= pad; hi += pad;
  const side = 14, x = (y: number) => side + ((y - lo) / (hi - lo)) * Math.max(1, w - 2 * side);
  const step = STEPS.find((s) => (hi - lo) / s <= Math.max(4, w / 26)) ?? 100;
  const marks: number[] = []; for (let y = Math.ceil(lo / step) * step; y <= hi; y += step) marks.push(y);
  const every = Math.max(1, Math.ceil((44 * marks.length) / Math.max(1, w)));

  // Pins that would touch are stacked upwards.
  const lanes: number[] = [], order = [...near].sort((a, b) => a.at - b.at || Number(!!b.you) - Number(!!a.you));
  const placed = order.map((g) => { const at = x(g.at + 0.5); let lane = lanes.findIndex((e) => at - e > 40); if (lane < 0) lane = lanes.length; lanes[lane] = at; return { ...g, x: at, lane }; });
  // A tall stack of pins gets smaller ones, so that the scale stays on the screen.
  const lift = Math.min(40, Math.max(23, 190 / lanes.length)), size = Math.min(30, lift - 2), small = size < 28;
  const rise = lanes.length * lift, base = rise + 40, H = base + 56;
  const byFar = pinOrder(placed, first, last), wait = (g: (typeof placed)[number]) => REVEAL.pin(byFar.indexOf(g), byFar.length);
  const a = x(first), b = Math.max(x(last + 1), a + 6), mid = Math.min(w - 60, Math.max(60, (a + b) / 2));
  const say = `${formatWindow(first, last)} was right. ${near.map((g) => `${g.you ? 'You' : g.name}: ${formatYear(g.year)}, ${g.off ? `${g.off} ${g.off === 1 ? 'year' : 'years'} off` : 'exactly right'}`).join('. ')}.`;
  return (
    <div ref={box} className={`ruler ${play ? 'play' : ''}`} role="img" aria-label={say}>
      {w > 0 && (
        <svg height={H} viewBox={`0 0 ${w} ${H}`} aria-hidden="true">
          <defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path className="hatch" d="M0 0V7" /></pattern></defs>
          <g className="grow">
            <path className="dark" d={marks.map((y, i) => (Math.round(y / step) % 2 === 0 && i < marks.length ? `M${x(y)} ${base}H${Math.min(w - side, x(y + step))}v10H${x(y)}z` : '')).join('')} />
            <rect className="edge" x={side} y={base} width={Math.max(0, w - 2 * side)} height={10} />
            {marks.map((y, i) => i % every === 0 && x(y) > 20 && x(y) < w - 20 && <text key={y} className="tick" x={x(y)} y={base + 27} textAnchor="middle">{formatYear(y)}</text>)}
          </g>
          <g className="light" style={{ animationDelay: `${REVEAL.window}ms` }}>
            <rect className="window" x={a} y={base - 20} width={b - a} height={30} />
            <rect fill="url(#hatch)" x={a} y={base - 20} width={b - a} height={30} />
          </g>
          <g className="say" style={{ animationDelay: `${REVEAL.window + 150}ms` }}><text className="windowText" x={mid} y={H - 1} textAnchor="middle">{formatWindow(first, last)}</text></g>
          {[...placed].sort((p, q) => Number(!!p.you) - Number(!!q.you) || q.lane - p.lane).map((g) => {
            const top = rise - g.lane * lift - 18, far = g.at !== g.year, dir = g.year < first ? -1 : 1;
            return (
              <g key={g.name} className={`pin ${g.you ? 'you' : 'them'}`} style={{ animationDelay: `${wait(g)}ms` }}>
                <path className="stem" d={`M${g.x} ${top + 14}V${base}`} />
                {g.you ? <circle cx={g.x} cy={top} r={Math.max(13, size / 2 + 2)} /> : <rect x={g.x - 15} y={top - (size - 2) / 2} width={30} height={size - 2} rx={small ? 4 : 6} fill={g.tint ?? 'var(--straw)'} />}
                <text className="name" x={g.x} y={top + (small ? 4 : 5)} style={small ? { fontSize: 11 } : undefined} textAnchor="middle">{g.you ? T.you : [...g.name].slice(0, 2).join('')}</text>
                {far && <path className="edge" strokeWidth={2} d={`M${g.x + dir * 20} ${top - 5}l${dir * 6} 5l${-dir * 6} 5`} />}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
