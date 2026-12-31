import { writePoints } from '../../../rules/points.ts';
/** Ten blocks, one for each round: the fuller, the more points. An exact answer is solid green with a tick shape. */
export function Points({ total, points }: { total: number; points: number[] }) {
  return <div className="points"><b>{writePoints(total)}</b><ol>{points.map((n, i) => <li key={i} className={n < 0 ? 'exact' : ''} style={{ '--fill': `${Math.max(0, n)}%` } as React.CSSProperties}><span>{writePoints(n)}</span></li>)}</ol></div>;
}
