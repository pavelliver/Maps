import { useEffect } from 'react';

interface Props { value: string; ready: boolean; onChange: (v: string) => void; onGuess: () => void; disabled?: boolean }
const LONGEST = 4;
export const isYear = (v: string, newest = new Date().getFullYear()) => /^[1-9]\d{0,3}$/.test(v) && Number(v) <= newest;

/** The game's own number keys. A real keyboard works too: digits, Enter and Backspace. */
export function Keys({ value, ready, onChange, onGuess, disabled }: Props) {
  const add = (d: string) => { if (value.length < LONGEST && !(d === '0' && !value)) onChange(value + d); };
  const back = () => onChange(value.slice(0, -1));
  useEffect(() => {
    if (disabled) return;
    const press = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.('input, textarea, select')) return;
      if (/^\d$/.test(e.key)) { add(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { back(); e.preventDefault(); }
      else if (e.key === 'Enter' && ready && !(e.target as HTMLElement).closest?.('button, a')) { onGuess(); e.preventDefault(); }
    };
    addEventListener('keydown', press); return () => removeEventListener('keydown', press);
  });
  const key = (d: string) => <button key={d} type="button" disabled={disabled} onClick={() => add(d)}>{d}</button>;
  return (
    <div className="keys" role="group" aria-label="Number keys">
      {['1', '2', '3', '4', '5'].map(key)}
      <button type="button" aria-label="Delete the last digit" disabled={disabled} onClick={back}>
        <svg viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M9 6h14v14H9L3 13zM13 10.5l5 5M18 10.5l-5 5" /></svg>
      </button>
      {['6', '7', '8', '9', '0'].map(key)}
      <button type="button" className="guess" disabled={disabled || !ready} onClick={onGuess}>Guess</button>
    </div>
  );
}

export function Typed({ value, active = true }: { value: string; active?: boolean }) {
  return (
    <div className="typed" role="status" aria-label={value ? `Your year: ${value}` : 'No year typed yet'}>
      {Array.from({ length: LONGEST }, (_, i) => <i key={i} className={value[i] ? 'on' : active && i === value.length ? 'now' : ''} aria-hidden="true">{value[i] ?? '\u00a0'}</i>)}
    </div>
  );
}
