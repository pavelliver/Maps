import { useSyncExternalStore } from 'react';

/** Short, dry sounds made on the spot: paper, pins and a stamp. No files, no music. */
let ctx: AudioContext | null = null, out: GainNode | null = null, noise: AudioBuffer | null = null;
const KEY = 'yotm.sound'; let on = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })(); const watchers = new Set<() => void>();
export const useSound = () => useSyncExternalStore((f) => { watchers.add(f); return () => { watchers.delete(f); }; }, () => on);
export function setSound(v: boolean): void { on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* not remembered, still works */ } if (out && ctx) out.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.01); watchers.forEach((f) => f()); }

/** Browsers allow sound only after a tap, so every tap calls this. */
export function wakeSound(): void {
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
    ctx = new C({ latencyHint: 'interactive' }); out = ctx.createGain(); out.gain.value = on ? 1 : 0;
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -8; limit.ratio.value = 12; limit.attack.value = 0.002; limit.release.value = 0.12; out.connect(limit).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
}
/** For the tests: the signal after the volume. */
export const listen = (): AnalyserNode | null => { if (!ctx || !out) return null; const a = ctx.createAnalyser(); a.fftSize = 2048; out.connect(a); return a; };

type Playing = AudioScheduledSourceNode[];
const vary = (x: number, by = 0.06) => x * (1 + (Math.random() * 2 - 1) * by);
function hiss(at: number, o: { f: number; q: number; vol: number; long: number; type?: BiquadFilterType; to?: number; rise?: number }): Playing {
  if (!ctx || !out || !noise) return [];
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at; s.buffer = noise; f.type = o.type ?? 'bandpass'; f.Q.value = o.q; f.frequency.setValueAtTime(vary(o.f), t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.long);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol, t + (o.rise ?? 0.002)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.long); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.4, o.long + 0.05); return [s];
}
function tone(at: number, o: { f: number; vol: number; long: number; type?: OscillatorType; to?: number }): Playing {
  if (!ctx || !out) return [];
  const s = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; s.type = o.type ?? 'sine'; s.frequency.setValueAtTime(o.f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + o.long * 0.6);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + o.long); s.connect(g).connect(out); s.start(t); s.stop(t + o.long + 0.05); return [s];
}
export const sound = {
  key: () => [...hiss(0, { f: 2600, q: 1.6, vol: 0.16, long: 0.035 }), ...tone(0, { f: vary(420), vol: 0.07, long: 0.05 })],
  sent: () => [...hiss(0, { f: 900, q: 0.7, vol: 0.3, long: 0.09 }), ...tone(0, { f: 190, to: 90, vol: 0.4, long: 0.13 })],
  paper: (at = 0) => hiss(at, { f: 1400, to: 5200, q: 0.8, vol: 0.2, long: 0.34, rise: 0.12 }),
  pin: (at = 0, i = 0) => [...hiss(at, { f: 3400 + i * 260, q: 3, vol: 0.4, long: 0.04 }), ...tone(at, { f: vary(720 + i * 60, 0.03), to: 380, vol: 0.2, long: 0.07, type: 'triangle' })],
  window: (at = 0) => [...tone(at, { f: 523, vol: 0.16, long: 0.3, type: 'triangle' }), ...tone(at + 0.07, { f: 784, vol: 0.16, long: 0.42, type: 'triangle' })],
  stamp: (at = 0) => [...hiss(at, { f: 320, q: 0.6, vol: 0.7, long: 0.12, type: 'lowpass' }), ...tone(at, { f: 150, to: 52, vol: 0.75, long: 0.2 })],
  exact: (at = 0) => [...sound.stamp(at), ...[523, 659, 784, 1047].flatMap((f, i) => tone(at + 0.09 + i * 0.075, { f, vol: 0.17, long: 0.36, type: 'triangle' }))],
  tick: (loud: boolean) => [...hiss(0, { f: loud ? 2100 : 1500, q: 7, vol: loud ? 0.5 : 0.3, long: 0.05 }), ...tone(0, { f: loud ? 980 : 740, vol: loud ? 0.16 : 0.09, long: 0.05, type: 'triangle' })],
  up: () => [...tone(0, { f: 230, to: 120, vol: 0.3, long: 0.28 }), ...tone(0.14, { f: 180, to: 80, vol: 0.34, long: 0.34 })],
};
export const silence = (p: Playing) => p.forEach((s) => { try { s.stop(); } catch { /* already over */ } });
