/** A row of choices of which exactly one is on. */
export function Choose<V extends number>({ label, name, value, options, write, onChange }: { label: string; name: string; value: V; options: readonly V[]; write: (v: V) => string; onChange: (v: V) => void }) {
  return <fieldset className="choose"><legend>{label}</legend><div>{options.map((o) => <label key={o}><input type="radio" name={name} checked={o === value} onChange={() => onChange(o)} /><span>{write(o)}</span></label>)}</div></fieldset>;
}
