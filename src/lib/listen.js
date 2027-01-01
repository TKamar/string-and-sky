/* Listening to a real instrument. Everything happens on the device: no sound is stored or sent.
   detect() finds one pitch (McLeod's method). hears() estimates whether the notes of a chord are present. */
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export function detect(buf, sr, { min = 60, max = 1400 } = {}) {
  const n = buf.length; let e = 0; for (let i = 0; i < n; i++) e += buf[i] * buf[i];
  const rms = Math.sqrt(e / n); if (rms < 0.006) return { rms, f: 0, clear: 0 };
  const lo = Math.max(2, Math.floor(sr / max)), hi = Math.min(n >> 1, Math.ceil(sr / min)), d = new Float32Array(hi + 2), w = n - hi;
  for (let t = 0; t <= hi + 1; t++) { let a = 0, m = 0; for (let i = 0; i < w - 1; i += 2) { const x = buf[i], y = buf[i + t]; a += x * y; m += x * x + y * y; } d[t] = m ? (2 * a) / m : 0; }
  // peaks after the first dip below zero; the first one close to the best wins
  let t = 1; while (t < hi && d[t] > 0) t++; const peaks = []; let best = 0;
  for (; t < hi; t++) if (d[t] > d[t - 1] && d[t] >= d[t + 1] && d[t] > 0.3 && t >= lo) { peaks.push(t); if (d[t] > best) best = d[t]; }
  const p = peaks.find((k) => d[k] >= best * 0.9); if (!p) return { rms, f: 0, clear: 0 };
  const a = d[p - 1], b = d[p], c = d[p + 1], x = p + (a - c) / (2 * (a - 2 * b + c) || 1);
  return { rms, f: sr / x, clear: b };
}

/* share of the wanted notes whose energy stands out of the spectrum (magnitudes in dB, from an AnalyserNode) */
export function hears(db, sr, midis) {
  const bin = sr / 2 / db.length, at = (f) => { const c = f / bin, r = Math.max(1, Math.round(c * 0.014)); let m = -200; for (let i = Math.floor(c - r); i <= Math.ceil(c + r); i++) if (db[i] > m) m = db[i]; return m; };
  const mean = (f0, f1) => { let s = 0, n = 0; for (let i = Math.floor(f0 / bin); i < f1 / bin; i++) { s += db[i]; n++; } return s / n; };
  let top = -200; midis.forEach((m) => (top = Math.max(top, at(hz(m)), at(hz(m) * 2))));
  const got = midis.filter((m) => { const f = hz(m), l = Math.max(at(f), at(2 * f) - 3), around = mean(f * 0.84, f * 1.19); return l > around + 9 && l > top - 32; });
  return got.length / midis.length;
}

export class Ear {
  /* onNote({ m, cents, t }) for each new note, onFrame({ rms, f, cents, m, clear, db }) for every look */
  constructor(ctx, { onNote, onFrame } = {}) { Object.assign(this, { ctx, onNote, onFrame, last: 0, stable: 0, cur: null, low: 0, peak: 0, lastAt: -1 }); }
  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    this.attach(this.ctx.createMediaStreamSource(this.stream));
  }
  attach(src) {
    this.src = src; this.an = this.ctx.createAnalyser(); this.an.fftSize = 4096; this.an.smoothingTimeConstant = 0; this.fa = this.ctx.createAnalyser(); this.fa.fftSize = 16384; this.fa.smoothingTimeConstant = 0.2;
    src.connect(this.an); src.connect(this.fa); this.b = new Float32Array(4096); this.db = new Float32Array(this.fa.frequencyBinCount); this.on = true; this.loop();
  }
  loop() { if (!this.on) return; this.look(); this.timer = setTimeout(() => this.loop(), 24); }
  look() {
    this.an.getFloatTimeDomainData(this.b); const t = this.ctx.currentTime, r = detect(this.b, this.ctx.sampleRate), x = r.f && r.clear > 0.82 ? 69 + 12 * Math.log2(r.f / 440) : null, m = x === null ? null : Math.round(x), cents = x === null ? 0 : (x - m) * 100;
    // a new attack: louder than the recent floor
    const attack = r.rms > this.low * 1.7 + 0.004; this.low = Math.min(r.rms, this.low * 1.06 + 0.0004); if (attack) this.low = r.rms * 0.8;
    if (attack) this.fresh = t;
    if (m !== null && m === this.cur) this.stable++; else { this.cur = m; this.stable = m === null ? 0 : 1; }
    if (this.stable === 2 && m !== null && (m !== this.sent || this.fresh > this.lastAt)) { this.sent = m; this.lastAt = t; this.onNote?.({ m, cents, t }); }
    else if (this.stable > 2 && m === this.sent && this.fresh > this.lastAt + 0.12) { this.lastAt = t; this.onNote?.({ m, cents, t }); }
    if (r.rms < 0.006) this.sent = null;
    this.onFrame?.({ ...r, m, cents, attack, hears: (ms) => { this.fa.getFloatFrequencyData(this.db); return hears(this.db, this.ctx.sampleRate, ms); } });
  }
  stop() { this.on = false; clearTimeout(this.timer); try { this.src?.disconnect(); } catch {} this.stream?.getTracks().forEach((t) => t.stop()); }
}
