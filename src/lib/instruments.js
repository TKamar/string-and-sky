/* A struck piano string and a plucked guitar string, computed from scratch. No samples.
   ins: 'p' or 'g'. m: MIDI note number. Play the buffer at buffer.rate to be in tune. */
const TAU = Math.PI * 2;
export function stringBuffer(ctx, ins, m) {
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
