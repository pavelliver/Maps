import type { Say } from '../../../rules/protocol.ts';
import { apply, hello, newRoom, tick, view, type Atlas, type GameMap, type Room } from '../../../rules/room.ts';
import { Base } from '../net/link.ts';

/** Only for the preview page: the same room rules, run in the browser, with three players made of chance. This page therefore holds the answers. */
export class Local extends Base {
  private r: Room; private atlas: Atlas; private me = ''; private timers: number[] = []; private clock: number; private planned = 0;
  constructor(maps: GameMap[], names: string[]) {
    super(); this.atlas = new Map(maps.map((m) => [m.key, m])); this.r = newRoom('DEMO', false, Date.now());
    const sit = (name: string) => { const s = hello(this.r, { t: 'hello', name, secret: crypto.randomUUID() }, crypto.randomUUID().slice(0, 8)); return 'id' in s ? s.id : ''; };
    this.me = sit('You'); names.forEach(sit); this.clock = window.setInterval(() => { const was = this.r.phase; tick(this.r, Date.now(), this.atlas); if (this.r.phase !== was) this.show(); }, 200); this.show();
  }
  private show() { this.set({ view: view(this.r, this.me, Date.now(), this.atlas), online: true, at: performance.now() }); this.plan(); }
  private plan() {
    const n = this.r.rounds.length; if (this.r.phase !== 'round' || this.planned === n) return;
    this.planned = n; this.timers.splice(0).forEach(clearTimeout);
    const m = this.atlas.get(this.r.rounds[n - 1].map)!;
    this.guessers = this.r.players.filter((p) => p.id !== this.me).map((p, i) => () => {
      const off = Math.round((Math.random() + Math.random() + Math.random() - 1.5) * [40, 90, 150][i]);
      apply(this.r, p.id, { t: 'guess', round: n, year: Math.min(1980, Math.max(1400, m.firstYear + off)) }, Date.now(), this.atlas); this.show();
    });
    this.guessers.forEach((go) => this.timers.push(window.setTimeout(go, 9000 + Math.random() * 26_000)));
  }
  private guessers: (() => void)[] = [];
  say(s: Say) {
    if (s.t === 'start' || s.t === 'again') this.planned = 0;
    apply(this.r, this.me, s, Date.now(), this.atlas); this.show();
    // Once you have guessed, the others do not keep you waiting. A second guess of the same player is ignored by the rules.
    if (s.t === 'guess') this.guessers.forEach((go, i) => this.timers.push(window.setTimeout(go, 500 + i * 450 + Math.random() * 300)));
  }
  close() { clearInterval(this.clock); this.timers.forEach(clearTimeout); }
}
