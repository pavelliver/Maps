import { useEffect, useRef, useState } from 'react';
import { sound } from '../sound.ts';
import { T } from '../text.ts';

const R = 44, AROUND = 2 * Math.PI * R;
/** Whole seconds left, from the moment on this phone's clock when the time is up. */
export function useSeconds(endsAt: number | null, running: boolean): number | null {
  const read = () => (endsAt === null ? null : Math.max(0, Math.ceil((endsAt - performance.now()) / 1000)));
  const [s, set] = useState(read);
  useEffect(() => { set(read()); if (!running || endsAt === null) return; const t = setInterval(() => set(read()), 100); return () => clearInterval(t); }, [endsAt, running]);
  return s;
}
/** The countdown: always a large number, with a ring that empties. It turns red, beats and ticks in the last ten seconds. */
export function Timer({ left, limit, quiet }: { left: number; limit: number; quiet: boolean }) {
  const last = left <= 10, share = Math.max(0, (left - 1) / limit), before = useRef(left);
  // Screen readers hear it three times, not every second.
  const [say, setSay] = useState('');
  useEffect(() => { if (left === before.current) return; before.current = left; if (left === 30 || left === 10 || left === 5) setSay(T.left(left)); if (last && left > 0 && !quiet) sound.tick(left <= 3); if (left === 0 && !quiet) sound.up(); }, [left, last, quiet]);
  return (
    <div className={`timer ${last ? 'last' : ''}`} role="timer" aria-label={T.left(left)}>
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle className="track" cx="50" cy="50" r={R} /><circle className="run" cx="50" cy="50" r={R} strokeDasharray={AROUND} strokeDashoffset={AROUND * (1 - share)} /></svg>
      <b key={last ? left : 'calm'} aria-hidden="true">{left}</b>
      <span className="sr" aria-live="assertive">{say}</span>
    </div>
  );
}
