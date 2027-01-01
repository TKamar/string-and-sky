/* Real instruments. Short recordings of a grand piano and an acoustic guitar, one for every
   third semitone, retuned on the fly with the measured tuning in samples.json.
   Until they arrive, a computed string stands in, so a first tap is never silent. */
import TUNE from '../data/samples.json';
import { url } from './site.js';

const TAU = Math.PI * 2, store = { p: new Map(), g: new Map() }, want = {}, synth = {};
const FOLDER = { p: 'piano', g: 'guitar' };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

/* fetch and decode one instrument, once */
export function load(ctx, ins) {
  return (want[ins] ||= Promise.all(Object.keys(TUNE[FOLDER[ins]]).map(async (m) => {
    try {
      const r = await fetch(url(`/audio/${FOLDER[ins]}/${m}.mp3`)); if (!r.ok) return;
      const b = await ctx.decodeAudioData(await r.arrayBuffer()), d = b.getChannelData(0); let k = 0;
      while (k < d.length && Math.abs(d[k]) < 0.012) k++; // mp3 files start with a little silence
      store[ins].set(+m, { buffer: b, from: Math.max(0, k / b.sampleRate - 0.002), f: hz(+m) * 2 ** (TUNE[FOLDER[ins]][m] / 1200) });
    } catch {}
  })));
}
export const ready = (ins) => store[ins].size > 0;

/* what to play for an exact frequency. near: choose the recording by this frequency instead,
   so that two notes of one interval can share a recording and keep an exact ratio. */
export function voice(ctx, ins, f, near = f) {
  let best = null;
  let dist = 9; // the recordings of 69 and 78 die out quickly, so a neighbour stands in for them
  for (const [m, s] of store[ins]) { const d = Math.abs(Math.log(s.f / near)) + (ins === 'p' && (m === 69 || m === 78) ? 0.18 : 0); if (d < dist) { dist = d; best = s; } }
  if (best) return { buffer: best.buffer, rate: f / best.f, from: best.from };
  const m = Math.round(69 + 12 * Math.log2(f / 440)), b = (synth[ins + m] ||= stringBuffer(ctx, ins, m));
  return { buffer: b, rate: (b.rate * f) / hz(m), from: 0 };
}

/* a small warm room, shared by everything that plays */
export function room(ctx, wet = 0.16) {
  const inp = ctx.createGain(), out = ctx.createGain(), c = ctx.createConvolver(), w = ctx.createGain(), n = Math.floor(ctx.sampleRate * 1.5), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let z = 0; for (let i = 0; i < n; i++) { const t = i / n, k = 0.25 + 0.6 * t; z = z * k + (Math.random() * 2 - 1) * (1 - k); d[i] = z * (1 - t) ** 3.2 * (i < ctx.sampleRate * 0.012 ? 0 : 1); } }
  c.buffer = b; w.gain.value = wet * 3; inp.connect(out); inp.connect(c).connect(w).connect(out); return { inp, out };
}

/* the stand-in: a struck or plucked string, computed from scratch. Play at buffer.rate. */
function stringBuffer(ctx, ins, m) {
  const sr = ctx.sampleRate, f = 440 * 2 ** ((m - 69) / 12), N = Math.floor(sr * 2.6);
  const b = ctx.createBuffer(1, N, sr), d = b.getChannelData(0);
  b.rate = 1;
  if (ins === 'g') {
    // Karplus-Strong: a short burst of noise circling in a delay line
    const q = Math.max(0.12, Math.min(0.5, 0.5 - (m - 50) * 0.015)), L = Math.round(sr / f - q), s = new Float32Array(L);
    let z = 0;
    for (let i = 0; i < L; i++) { z = 0.45 * (Math.random() * 2 - 1) + 0.55 * z; s[i] = z; }
    const pick = Math.floor(L * 0.18), loss = Math.min(0.998, 0.9935 + 0.00011 * (m - 40));
    for (let i = 0; i < L; i++) d[i] = s[i] - s[(i + L - pick) % L];
    for (let i = L; i < N; i++) d[i] = loss * ((1 - q) * d[i - L] + (i - L - 1 >= 0 ? q * d[i - L - 1] : 0));
    b.rate = (f * (L + q)) / sr;
  } else {
    const A = [1, 0.62, 0.36, 0.3, 0.16, 0.12, 0.08, 0.05, 0.04], slow = Math.max(0.6, (84 - m) / 24);
    for (let h = 1; h <= 9; h++) {
      const fh = f * h * Math.sqrt(1 + 0.0004 * h * h);
      if (fh > sr * 0.42) break;
      const r = (1.1 + h * 0.55) / slow, w = (TAU * fh) / sr;
      for (let i = 0; i < N; i++) d[i] += A[h - 1] * Math.sin(w * i) * Math.exp((-r * i) / sr);
    }
    for (let i = 0; i < sr * 0.003; i++) d[i] *= i / (sr * 0.003);
  }
  let p = 0;
  for (let i = 0; i < N; i++) { d[i] *= Math.min(1, (N - i) / (sr * 0.1)); p = Math.max(p, Math.abs(d[i])); }
  for (let i = 0; i < N; i++) d[i] /= p;
  return b;
}
