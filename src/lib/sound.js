/* Sound examples for the podcast and the home page.
   play('p 60 64 67 60+64+67 /.8') schedules the example and returns its length in seconds. */
import { voice, load, room } from './instruments.js';

let ctx, out, live = new Set();
const SOFT = [1, 0.5, 0.3, 0.18, 0.1, 0.06, 0.03];

export function audio(who = 'podcast') {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = 0.55;
    const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 8;
    const rm = room(ctx); out.connect(rm.inp); rm.out.connect(c).connect(ctx.destination);
    load(ctx, 'p'); load(ctx, 'g');
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  document.dispatchEvent(new CustomEvent('sound:take', { detail: who }));
  return ctx;
}
export const master = () => out;
function keep(src, v) { const h = { src, v }; live.add(h); src.onended = () => live.delete(h); return h; }
export function hush() {
  if (!ctx) return;
  const n = ctx.currentTime;
  live.forEach(({ src, v }) => { try { v.gain.cancelScheduledValues(n); v.gain.setTargetAtTime(0, n, 0.02); src.stop(n + 0.15); } catch {} });
  live = new Set();
}
const waves = {};
function wave(a) {
  const k = a.join();
  if (!waves[k]) { const re = new Float32Array(a.length + 1), im = new Float32Array(a.length + 1); a.forEach((x, i) => (im[i + 1] = x)); waves[k] = ctx.createPeriodicWave(re, im); }
  return waves[k];
}
function tone(f, at, d, g = 0.18, amps = SOFT) {
  const t = ctx.currentTime + 0.05 + at, o = ctx.createOscillator(), v = ctx.createGain();
  if (amps === 'sine') o.type = 'sine'; else o.setPeriodicWave(wave(amps));
  const e = Math.min(0.2, d * 0.25);
  o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.025); v.gain.setValueAtTime(g, t + d - e); v.gain.linearRampToValueAtTime(0, t + d);
  o.connect(v).connect(out); o.start(t); o.stop(t + d + 0.05);
  return { ...keep(o, v), t };
}
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
/* one note on a real instrument, at an exact frequency */
function string(ins, f, at, g = 0.34, near = f, d = 0) {
  const b = voice(ctx, ins, f, near), s = ctx.createBufferSource(), v = ctx.createGain(), t = ctx.currentTime + 0.05 + at;
  s.buffer = b.buffer; s.playbackRate.value = b.rate; v.gain.value = g;
  if (d) { v.gain.setValueAtTime(g, t + d); v.gain.setTargetAtTime(0, t + d, 0.09); }
  s.connect(v).connect(out); s.start(t, b.from); if (d) s.stop(t + d + 0.6); keep(s, v);
}
const pluck = (ins, m, at, g, d) => string(ins, midi(m), at, g, undefined, d);
/* a low tap of the foot, or a clap of the hand */
let noise;
function click(at, f, g = 0.5) {
  const t = ctx.currentTime + 0.05 + at;
  if (f < 400) {
    const o = ctx.createOscillator(), v = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 0.75, t); o.frequency.exponentialRampToValueAtTime(f * 0.3 + 18, t + 0.11);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g * 1.5, t + 0.004); v.gain.exponentialRampToValueAtTime(0.001, t + 0.26); o.connect(v).connect(out); o.start(t); o.stop(t + 0.28); keep(o, v);
  } else {
    if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = noise; q.type = 'bandpass'; q.frequency.value = f * 2.1; q.Q.value = 1.1;
    v.gain.setValueAtTime(0, t); [0, 0.011, 0.022].forEach((k, i) => { v.gain.linearRampToValueAtTime(g * (i === 2 ? 2.6 : 1.5), t + k + 0.002); v.gain.exponentialRampToValueAtTime(g * 0.3, t + k + 0.01); }); v.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    s.connect(q).connect(v).connect(out); s.start(t); s.stop(t + 0.16); keep(s, v);
  }
}
const TUNE = [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [0, 4, 7]];
const FN = {
  hz(a, gap) { const all = a.flatMap((x) => x.split('+').map(Number)), near = Math.sqrt(Math.min(...all) * Math.max(...all)); a.forEach((x, i) => { const c = x.split('+').map(Number); c.forEach((f) => string('p', f, i * gap, 0.5 / Math.sqrt(c.length), near, i === a.length - 1 ? 0 : gap * 1.05)); }); return gap * a.length + 1.1; },
  p(a, gap) { return FN.strings('p', a, gap); },
  g(a, gap) { return FN.strings('g', a, gap); },
  strings(ins, a, gap) { a.forEach((x, i) => { const c = x.split('+').map(Number); c.forEach((m, k) => pluck(ins, m, i * gap + (ins === 'g' ? k * 0.028 : k * 0.004), (0.56 - 0.02 * (i % 2)) / Math.sqrt(c.length), i === a.length - 1 ? 0 : gap * (ins === 'g' ? 1.3 : 1.02))); }); return a.length * gap + 1; },
  pg([a, b], gap) { pluck('p', +a, 0); pluck('g', +b, gap); return gap * 2 + 0.6; },
  harm() { pluck('g', 45, 0); tone(220, 1.5, 1.5, 0.16, 'sine'); tone(330, 3, 1.5, 0.14, 'sine'); return 4.6; },
  swell() { string('p', 262, 0, 0.09, 262, 1.2); string('p', 262, 1.6, 0.75); return 3.4; },
  dur() { string('p', 262, 0, 0.5, 262, 0.12); string('p', 262, 1, 0.5); return 3.8; },
  timbres() { string('p', 262, 0, 0.55, 262, 1.2); string('g', 262, 1.4, 0.6, 262, 1.2); tone(262, 2.8, 1.2, 0.2, [1, 0.1, 0.03]); tone(262, 4.2, 1.2, 0.1, [1, 0.8, 0.7, 0.55, 0.45, 0.35, 0.28, 0.2, 0.15]); return 5.7; },
  poly([a, b, secs, slow]) { const cyc = slow ? 2.66 : 1.5, n = Math.max(1, Math.floor(secs / cyc + 0.01)); for (let k = 0; k < n; k++) { for (let i = 0; i < +a; i++) click(k * cyc + (i * cyc) / a, 620); for (let i = 0; i < +b; i++) click(k * cyc + (i * cyc) / b, 300); } return n * cyc; },
  orbits([a, b, c, secs]) { const cyc = 2; for (let k = 0; k < secs / cyc; k++) [[a, 262], [b, 392], [c, 659]].forEach(([n, f]) => { for (let i = 0; i < +n; i++) tone(f, k * cyc + (i * cyc) / n, 0.32, 0.15); }); return +secs; },
  beat([n, foot, hand, bpm, bars]) { const st = 30 / bpm, L = n * 2; for (let b = 0; b < +bars; b++) for (let i = 0; i < L; i++) { const t = (b * L + i) * st; if (foot[i] === 'X') click(t, i ? 180 : 145, 0.6); if (hand[i] === 'X') click(t, 720, 0.32); } return bars * L * st; },
  sweep([a, b, d]) {
    d = +d; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90; hp.connect(out);
    [+a, +b].forEach((n) => { const o = ctx.createOscillator(), v = ctx.createGain(), t = ctx.currentTime + 0.05; o.type = 'sawtooth'; o.frequency.setValueAtTime(n, t); o.frequency.setValueAtTime(n, t + 1.5); o.frequency.exponentialRampToValueAtTime(n * 128, t + d - 3); v.gain.setValueAtTime(0.5, t); v.gain.setValueAtTime(0.5, t + d * 0.33); v.gain.linearRampToValueAtTime(0.15, t + d - 3); v.gain.setValueAtTime(0.15, t + d - 0.3); v.gain.linearRampToValueAtTime(0, t + d); o.connect(v).connect(hp); o.start(t); o.stop(t + d + 0.1); keep(o, v); });
    return d;
  },
  over([f, n]) { for (let i = 1; i <= +n; i++) tone(f * i, (i - 1) * 0.68, 1.05, 0.24 / Math.sqrt(i), 'sine'); return n * 0.68 + 0.5; },
  build([f]) { for (let i = 1; i <= 7; i++) tone(f * i, (i - 1) * 0.8, 7.2 - (i - 1) * 0.8, 0.2 / i ** 0.9, 'sine'); return 7.3; },
  beats([a, b, d]) { tone(+a, 0, +d, 0.16); tone(+b, 0, +d, 0.16); return +d; },
  glide([a, b, d]) { d = +d; tone(+a, 0, +d, 0.16); const h = tone(+b, 0, +d, 0.16); h.src.frequency.setValueAtTime(+b, h.t + 1); h.src.frequency.linearRampToValueAtTime(+a, h.t + d - 1.8); return +d; },
  slide([a, b, d]) { d = +d; const h = tone(+a, 0, +d, 0.2, [1, 0.4, 0.15]); h.src.frequency.setValueAtTime(+a, h.t); h.src.frequency.exponentialRampToValueAtTime(+b, h.t + +d); return +d; },
  thirds() { [0, 4.1].forEach((t, i) => { tone(220, t, 3.7, 0.15); tone(i ? 220 * 2 ** (4 / 12) : 275, t, 3.7, 0.15); }); return 7.9; },
  push() { let a = 0; for (let i = 0; i < 9; i++) { a = a * 0.9 + 0.035; tone(196, i * 0.42, 0.4, a); click(i * 0.42, 620, 0.12); } for (let i = 0; i < 12; i++) { tone(196, 4.6 + i * 0.3, 0.28, 0.035 + 0.025 * Math.sin(i * 2.1)); click(4.6 + i * 0.3, 620, 0.12); } return 8.3; },
  trap() { [1, 1.5, 2, 3, 4.5, 7.5, 12].forEach((r, i) => string('p', 65.41 * r, i * 0.5, 0.34)); return 7.4; },
  chirp() { const d = 3.4, n = 160, c = new Float32Array(n), v = new Float32Array(n); for (let i = 0; i < n; i++) { const u = i / (n - 1), tau = Math.max(0.0015, 1 - u); c[i] = Math.min(250, 35 * tau ** -0.375); v[i] = 0.05 + 0.25 * (c[i] / 250) ** 0.7; } v[n - 1] = 0; const t = ctx.currentTime + 0.05, o = ctx.createOscillator(), g = ctx.createGain(); o.setPeriodicWave(wave([1, 0.5, 0.3])); o.frequency.setValueCurveAtTime(c, t, d); g.gain.setValueCurveAtTime(v, t, d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.05); keep(o, g); return d + 0.4; },
  planet([f, r]) { const d = 7, n = 200, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = f * r ** ((1 - Math.cos((i / (n - 1)) * Math.PI * 4)) / 2); const h = tone(+f, 0, d, 0.18); h.src.frequency.cancelScheduledValues(0); h.src.frequency.setValueCurveAtTime(c, h.t, d); return d; },
  tune(a4) { TUNE.forEach((c, i) => c.forEach((s) => string('p', a4 * 2 ** ((s - 9) / 12), i * 1.1, 0.3, 261.6, 1.1))); return 4.6; },
  tune440() { return FN.tune(440); }, tune432() { return FN.tune(432); },
  breath([n]) { for (let k = 0; k < +n; k++) [[130.8, 0.13], [196, 0.09], [261.6, 0.06]].forEach(([f, g]) => { const t = ctx.currentTime + 0.05 + k * 10, o = ctx.createOscillator(), v = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(g, t + 4.7); v.gain.linearRampToValueAtTime(0.0001, t + 9.8); o.connect(v).connect(out); o.start(t); o.stop(t + 10); keep(o, v); }); return n * 10; },
};
export const KNOWN = Object.keys(FN);
export function play(spec, who) {
  audio(who); hush();
  const parts = spec.trim().split(/\s+/), name = parts.shift();
  let gap = 1; const args = parts.filter((x) => (x[0] === '/' ? ((gap = +x.slice(1)), false) : true));
  return FN[name](args, gap);
}
/* for the playing trainer: one note now or at an exact time, and a metronome tick */
export const hit = (ins, m, t = 0, g = 0.5, d = 0) => string(ins, midi(m), t ? t - ctx.currentTime - 0.05 : -0.04, g, undefined, d);
export function tick(t, strong) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = 'sine'; o.frequency.value = strong ? 1568 : 1046; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(strong ? 0.22 : 0.12, t + 0.002); v.gain.exponentialRampToValueAtTime(0.0005, t + 0.07); o.connect(v).connect(out); o.start(t); o.stop(t + 0.09); keep(o, v); }
