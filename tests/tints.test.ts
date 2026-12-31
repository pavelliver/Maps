import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assignTints } from '../workshop/lib/tints.ts';
test('neighbours never share a tint, and straits give way before borders do', () => {
  const n = 8, names = Array.from({ length: n }, (_, i) => `s${i}`), ring = names.map((_, i) => [(i + 1) % n, (i + n - 1) % n]);
  const everyone = names.flatMap((_, i) => names.slice(i + 1).map((_, k) => [i, i + 1 + k] as [number, number]));
  const t = assignTints(names, ring, everyone); // eight that all face each other cannot be done with six
  ring.forEach((next, i) => next.forEach((j) => assert.notEqual(t[i], t[j])));
  assert.deepEqual(assignTints(names, ring), assignTints(names, ring));
});
