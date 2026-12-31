import { useSyncExternalStore } from 'react';
import type { Hear, Say, Trouble, View } from '../../../rules/protocol.ts';

/** What the screens see of the game, wherever it runs. */
export interface Status { view: View | null; trouble: Trouble | 'elsewhere' | 'signed-out' | null; online: boolean; /** When the view arrived, on this phone's own clock. */ at: number }
export interface Link { say(s: Say): void; status(): Status; watch(f: () => void): () => void; close(): void }
export const useLink = (l: Link): Status => useSyncExternalStore((f) => l.watch(f), () => l.status());

export abstract class Base implements Link {
  protected now: Status = { view: null, trouble: null, online: false, at: 0 };
  private watchers = new Set<() => void>();
  protected set(s: Partial<Status>): void { this.now = { ...this.now, ...s }; for (const f of this.watchers) f(); }
  status = () => this.now;
  watch(f: () => void) { this.watchers.add(f); return () => { this.watchers.delete(f); }; }
  abstract say(s: Say): void; abstract close(): void;
}

/** The connection to the room. After an interruption it returns to the same seat by itself. */
export class Live extends Base {
  private ws: WebSocket | null = null; private tries = 0; private over = false; private timer = 0; private pulse = 0; private last = 0;
  private readonly url: string; private readonly hello: Extract<Say, { t: 'hello' }>;
  constructor(code: string, hello: Extract<Say, { t: 'hello' }>) {
    super(); this.hello = hello; this.url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/rooms/${code}`; this.open();
    addEventListener('online', this.wake); document.addEventListener('visibilitychange', this.wake);
  }
  private wake = () => { if (document.visibilityState === 'visible' && !this.over && this.ws?.readyState !== WebSocket.OPEN) { clearTimeout(this.timer); this.tries = 0; this.open(); } };
  private open(): void {
    this.ws?.close(); const ws = (this.ws = new WebSocket(this.url));
    ws.onopen = () => { this.tries = 0; this.last = performance.now(); ws.send(JSON.stringify(this.hello)); clearInterval(this.pulse); this.pulse = window.setInterval(() => { if (performance.now() - this.last > 25_000) ws.close(); else if (ws.readyState === WebSocket.OPEN) ws.send('ping'); }, 10_000); };
    ws.onmessage = (e) => { this.last = performance.now(); if (e.data === 'pong') return; const m = JSON.parse(e.data as string) as Hear; if (m.t === 'trouble') { this.over = true; this.set({ trouble: m.why }); } else this.set({ view: m, online: true, at: performance.now() }); };
    ws.onclose = (e) => { if (ws !== this.ws) return; clearInterval(this.pulse); this.set({ online: false }); if (e.code === 4000) { this.over = true; this.set({ trouble: 'elsewhere' }); } else if (e.code === 4004 && !this.now.trouble) { this.over = true; this.set({ trouble: 'no-room' }); }
      if (this.over) return; this.timer = window.setTimeout(() => this.open(), Math.min(8000, 400 * 2 ** this.tries++)); };
  }
  say(s: Say): void { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(s)); }
  close(): void { this.over = true; clearTimeout(this.timer); clearInterval(this.pulse); removeEventListener('online', this.wake); document.removeEventListener('visibilitychange', this.wake); this.ws?.close(); }
}
