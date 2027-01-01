/* The playing trainer. Three ways through an exercise: listen, play at your own pace (it waits
   for the right note), and play in time. Input: microphone, MIDI keyboard, or the keys on screen. */
import { parse, NAMES } from './score.js';
import { audio, hit, tick, hush } from './sound.js';
import { load } from './instruments.js';
import { Ear } from './listen.js';
import { OPEN, SHAPES } from '../data/chords.js';
import { progress, save } from './progress.js';

const WHITE = [0, 2, 4, 5, 7, 9, 11], Y = '#ffd02e', W_ = '#ffffff', BL = '#1d33c9', INK = '#10143a', SKY = '#9fb0ff';
const nm = (m) => NAMES[((m % 12) + 12) % 12];

export function createTrainer(root, list, ins, stepNo) {
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)], cv = $('canvas'), g = cv.getContext('2d'), I = ins === 'piano' ? 'p' : 'g', calm = matchMedia('(prefers-reduced-motion:reduce)');
  let W = 360, H = 300, k = 0, ex, sc, mode = null, pos = 0, rate = 0.8, last = 0, dead = false, seen = true, from = 0, to = 0, ctx = null, ear = null, midiIn = null, sched = 0, done = new Map(), wrong = null, beatT = 0, startT = 0, start0 = 0, count = 0, lights = new Map(), offs = [], level = 0, metro = true, loop = false, heard = null, score = null, dragging = null;
  const swing = (b) => (ex.swing && Math.abs((b % 1) - 0.5) < 0.01 ? b + 0.1667 : b), bps = () => (ex.bpm * rate) / 60, key = () => `${ins}-${stepNo}-${k + 1}`;
  const light = (m, c, s = 0.35) => lights.set(m, { c, until: performance.now() + s * 1000 });

  /* ---------- choose an exercise ---------- */
  function pick(i) {
    stop(); k = i; ex = list[i]; sc = parse(ex); sc.notes.forEach((n, j) => { n.i = j; n.t = swing(n.at); }); from = 0; to = sc.bars; pos = -0.6; done.clear(); wrong = null;
    $$('[data-ex]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.ex === i)); $('.tsay').textContent = ex.say; $('.ttl').textContent = ex.t;
    $$('.score').forEach((s) => (s.hidden = +s.dataset.score !== i)); score = $(`.score[data-score="${i}"]`);
    const o = Array.from({ length: sc.bars }, (_, b) => `<option value="${b}">${b + 1}</option>`).join(''); $('[data-a]').innerHTML = o; $('[data-b]').innerHTML = o; $('[data-a]').value = 0; $('[data-b]').value = sc.bars - 1; loop = false; $('[data-loop]').setAttribute('aria-pressed', false);
    const best = progress().play?.[key()]; $('.tres').textContent = best ? `השיא שלכם: ${best.best}% מהצלילים.` : ''; range(); tempo(); ui();
  }
  let lo = 48, hi = 72, fret = 4;
  function range() {
    if (ins === 'guitar') { fret = Math.max(4, ...sc.notes.flatMap((n) => n.pos.map((p) => p.fr))); return; }
    const all = sc.notes.flatMap((n) => n.m); lo = Math.min(...all); hi = Math.max(...all); lo -= lo % 12 === 0 || [5].includes(lo % 12) ? 0 : 1; while (!WHITE.includes(lo % 12)) lo--; while (!WHITE.includes(hi % 12)) hi++; while (whites() < (W > 560 ? 15 : 8)) { hi++; while (!WHITE.includes(hi % 12)) hi++; if (whites() >= (W > 560 ? 15 : 8)) break; lo--; while (!WHITE.includes(lo % 12)) lo--; }
  }
  const whites = () => { let n = 0; for (let m = lo; m <= hi; m++) if (WHITE.includes(m % 12)) n++; return n; };
  const inLoop = (n) => n.at >= from * sc.meter - 1e-6 && n.at < to * sc.meter - 1e-6;
  const end = () => to * sc.meter, begin = () => from * sc.meter;

  /* ---------- transport ---------- */
  function play(m) {
    ctx = audio('trainer'); load(ctx, I); if (mode === m) return stop(); stop(); mode = m; done.clear(); wrong = null; offs = []; pos = begin(); $('.tres').textContent = '';
    if (m === 'wait') { pos = Math.min(begin(), next()?.at ?? begin()); ui(); return; }
    count = m === 'along' ? sc.meter : 1; begin0(); ui();
  }
  function begin0() { startT = ctx.currentTime + 0.15; start0 = begin() - count; pos = start0; beatT = start0; sched = begin(); }
  function stop() { if (mode) { mode = null; hush(); } ui(); }
  const timeOf = (b) => startT + (b - start0) / bps();
  const next = () => sc.notes.find((n) => inLoop(n) && !done.has(n.i));
  function sound(n, t, gain = 1) { const dur = (n.d / bps()) * (n.hand === 'g' ? 1.15 : 0.98), l = n.hand === 'l'; n.m.forEach((m, j) => hit(I, m, t + (I === 'g' ? (n.up ? n.m.length - 1 - j : j) * 0.014 : 0), (gain * (l ? 0.34 : 0.5)) / Math.sqrt(n.m.length) ** 0.8, dur)); }

  function step(dt) {
    if (!mode) return;
    if (mode === 'wait') {
      const n = next(); if (!n) return finish(); const target = n.t;
      pos = Math.min(target, pos + dt * bps() * 1.4); return;
    }
    const t = ctx.currentTime; pos = start0 + (t - startT) * bps();
    while (timeOf(beatT) < t + 0.15) { if (beatT < end() && (metro || beatT < begin())) tick(Math.max(t, timeOf(beatT)), Math.abs(beatT % sc.meter) < 1e-6); beatT++; }
    for (const n of sc.notes) if (inLoop(n) && !n.s && timeOf(n.t) < t + 0.15) { n.s = 1; if (mode === 'demo') sound(n, timeOf(n.t)); const wait = Math.max(0, (timeOf(n.t) - t) * 1000); setTimeout(() => { if (mode === 'demo') n.m.forEach((m) => light(m, n.hand === 'l' ? SKY : Y, (n.d / bps()) * 0.9)); }, wait); }
    if (mode === 'along') for (const n of sc.notes) if (inLoop(n) && !done.has(n.i) && pos > n.t + Math.max(0.45, 0.28 * bps())) done.set(n.i, 0);
    if (pos > end() + 0.15) { sc.notes.forEach((n) => (n.s = 0)); if (loop && mode === 'demo') { begin0(); } else if (mode === 'demo') stop(); else finish(); }
  }
  function finish() {
    const all = sc.notes.filter(inLoop), ok = all.filter((n) => done.get(n.i) === 1).length, was = mode; sc.notes.forEach((n) => (n.s = 0)); mode = null; ui(); const out = $('.tres');
    if (was === 'wait') { const slips = all.filter((n) => n.miss).length; note(slips ? Math.round((100 * (all.length - slips)) / all.length) : 100, all.length); out.textContent = slips ? `הגעתם לסוף. ב־${slips} צלילים היה חיפוש. נסו שוב, או עברו ל"נגנו איתי".` : 'הגעתם לסוף בלי אף חיפוש. אפשר לעבור ל"נגנו איתי".'; all.forEach((n) => (n.miss = 0)); pos = begin() - 0.6; return; }
    const pc = Math.round((100 * ok) / all.length); note(pc, all.length); const med = offs.length ? [...offs].sort((a, b) => a - b)[offs.length >> 1] : 0, sp = offs.length > 3 ? offs.reduce((a, x) => a + Math.abs(x - med), 0) / offs.length : null;
    out.innerHTML = `<b>${ok} מתוך ${all.length} צלילים.</b> ${sp === null ? '' : sp < 0.06 ? 'הקצב יציב מאוד.' : sp < 0.12 ? 'הקצב די יציב.' : 'הקצב עוד זז. נסו לאט יותר, עם הרגל.'} `;
    const per = {}; all.forEach((n) => { const b = Math.floor(n.at / sc.meter + 1e-6); (per[b] ||= [0, 0])[1]++; if (done.get(n.i) !== 1) per[b][0]++; }); const worst = Object.entries(per).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1])[0];
    if (pc < 90 && worst && worst[1][0]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = `לתקן את תיבה ${+worst[0] + 1}`; b.onclick = () => { $('[data-a]').value = worst[0]; $('[data-b]').value = worst[0]; loop = true; setLoop(); rate = Math.max(0.4, rate * 0.75); tempo(); play('wait'); }; out.append(b); }
    else if (pc >= 90 && rate < 1) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'עוד פעם, קצת יותר מהר'; b.onclick = () => { rate = Math.min(1, rate + 0.1); tempo(); play('along'); }; out.append(b); }
    pos = begin() - 0.6;
  }
  function note(pc, n) { if (from || to !== sc.bars || n < 2) return; const id = key(); save((P) => { const o = (P.play ||= {})[id] || { best: 0, n: 0 }; P.play[id] = { best: Math.max(o.best, pc), n: o.n + 1, t: Date.now() }; }); }

  /* ---------- what the player does ---------- */
  function heardNote(m, t, cents = 0) {
    heard = { m, cents, at: performance.now() };
    if (mode === 'wait') { const n = next(); if (!n || pos < n.t - 0.3) return; if (n.m.length === 1 ? m === n.m[0] : false) good(n); else if (n.m.length === 1 && !group(n).some((o) => o.m.includes(m))) { if (!n.miss && Math.abs(m - n.m[0]) <= 12) n.miss = 1; wrong = { m, at: performance.now() }; } }
    if (mode === 'along') { const b = start0 + (t - startT) * bps(); let best = null; for (const n of sc.notes) if (inLoop(n) && done.get(n.i) !== 1 && n.m.length === 1 && n.m[0] === m && Math.abs(n.t - b) < 0.5 && (!best || Math.abs(n.t - b) < Math.abs(best.t - b))) best = n; if (best) { offs.push((b - best.t) / bps()); good(best); } else if (b > begin() - 0.2) wrong = { m, at: performance.now() }; }
  }
  let held = new Set();
  let just = { m: [], at: 0 };
  const group = (n) => (n ? sc.notes.filter((o) => inLoop(o) && done.get(o.i) !== 1 && Math.abs(o.t - n.t) < 1e-6) : []);
  function keyDown(m, t) { // MIDI and screen: exact, also for chords and two hands
    const now = performance.now(); light(m, Y); heard = { m, cents: 0, at: now }; if (just.m.includes(m) && now - just.at < 120) return; held.add(m); if (mode !== 'wait' && mode !== 'along') return;
    if (mode === 'wait') { const q = next(); if (!q || pos < q.t - 0.3) return; const G = group(q), n = G.find((o) => o.m.includes(m)); if (!n) { wrong = { m, at: now }; q.miss = 1; } else if (n.m.every((x) => held.has(x))) good(n); return; }
    const b = t ? start0 + (t - startT) * bps() : pos, n = sc.notes.filter((o) => inLoop(o) && done.get(o.i) !== 1 && o.m.includes(m) && Math.abs(o.t - b) < 0.5).sort((x, y) => Math.abs(x.t - b) - Math.abs(y.t - b))[0];
    if (!n) { if (b > begin() - 0.2) wrong = { m, at: now }; } else if (n.m.every((x) => held.has(x))) { offs.push((b - n.t) / bps()); good(n); }
  }
  const keyUp = (m) => held.delete(m);
  function good(n) { done.set(n.i, 1); wrong = null; just = { m: n.m, at: performance.now() }; n.m.forEach((m) => held.delete(m)); n.m.forEach((m) => light(m, '#7fe3b0', 0.3)); // both hands on one beat: the microphone hears them as one
    if (ear || mode === 'wait') for (const o of sc.notes) if (o !== n && inLoop(o) && Math.abs(o.t - n.t) < 1e-6 && ear) done.set(o.i, 1);
    if (mode === 'wait' && !next()) setTimeout(() => mode === 'wait' && finish(), 350); }
  let chordAt = 0;
  function frameIn(r) {
    level = Math.max(level * 0.9, Math.min(1, r.rms * 9)); if (r.attack) chordAt = r.rms;
    const c = mode === 'wait' ? next() : mode === 'along' ? sc.notes.find((n) => inLoop(n) && done.get(n.i) !== 1 && Math.abs(n.t - pos) < 0.45) : null; if (!c || (mode === 'wait' && pos < c.t - 0.2)) return;
    const together = sc.notes.filter((o) => inLoop(o) && Math.abs(o.t - c.t) < 1e-6).flatMap((o) => o.m); if (together.length < 2) return;
    if (r.rms > 0.012 && chordAt && r.hears(together) >= (together.length > 3 ? 0.75 : 0.99)) { chordAt = 0; good(c); }
  }
  async function mic() {
    const b = $('[data-mic]'); if (ear) { ear.stop(); ear = null; b.setAttribute('aria-pressed', false); return say(''); }
    ctx = audio('trainer'); const e = new Ear(ctx, { onNote: (n) => heardNote(n.m, n.t, n.cents), onFrame: frameIn });
    try { await e.start(); ear = e; b.setAttribute('aria-pressed', true); say(ins === 'piano' ? 'מקשיב. שימו את הטלפון ליד הפסנתר. אם ההדגמה מתנגנת ברמקול, גם אותה הוא ישמע.' : 'מקשיב. הניחו את הטלפון מול הגיטרה, במרחק של חצי מטר.'); if (!mode) play('wait'); } catch { say('אין גישה למיקרופון. אפשר לאשר אותה בהגדרות הדפדפן, או להקיש על הכלי שבמסך.'); }
  }
  async function midi() {
    try { const a = await navigator.requestMIDIAccess(); const on = (e) => { const [s, m, v] = e.data, c = s & 0xf0; if (c === 0x90 && v) { ctx ||= audio('trainer'); keyDown(m); } else if (c === 0x80 || (c === 0x90 && !v)) keyUp(m); }; let n = 0; a.inputs.forEach((i) => { i.onmidimessage = on; n++; }); a.onstatechange = () => a.inputs.forEach((i) => (i.onmidimessage = on)); midiIn = a; $('[data-midi]').setAttribute('aria-pressed', n > 0); say(n ? 'המקלדת מחוברת.' : 'לא נמצאה מקלדת. חברו אותה בכבל ונסו שוב.'); } catch { say('הדפדפן הזה לא יכול להתחבר למקלדת. Chrome במחשב או באנדרואיד יכול.'); }
  }
  const say = (t) => ($('.tmsg').textContent = t);

  /* ---------- controls ---------- */
  function ui() { if (!$('[data-demo]')) return; [['demo', 'הדגמה'], ['wait', 'חכו לי'], ['along', 'נגנו איתי']].forEach(([m, t]) => { const b = $(`[data-${m}]`); b.setAttribute('aria-pressed', mode === m); b.textContent = mode === m ? 'עצור' : t; }); }
  function tempo() { $('[data-tempo]').value = Math.round(rate * 100); $('.tbpm').textContent = `${Math.round(ex.bpm * rate)} פעמות בדקה`; if (mode && mode !== 'wait') { const p = pos; startT = ctx.currentTime; start0 = p; } }
  function setLoop() { let a = +$('[data-a]').value, b = +$('[data-b]').value; if (b < a) { b = a; $('[data-b]').value = a; } if (loop) { from = a; to = b + 1; } else { from = 0; to = sc.bars; } $('[data-loop]').setAttribute('aria-pressed', loop); stop(); pos = begin() - 0.6; }
  $$('[data-ex]').forEach((b) => (b.onclick = () => pick(+b.dataset.ex)));
  ['demo', 'wait', 'along'].forEach((m) => ($(`[data-${m}]`).onclick = () => play(m)));
  $('[data-tempo]').oninput = (e) => { rate = e.target.value / 100; tempo(); }; $('[data-loop]').onclick = () => { loop = !loop; setLoop(); }; $('[data-a]').onchange = $('[data-b]').onchange = () => { loop = true; setLoop(); };
  $('[data-metro]').onclick = (e) => { metro = !metro; e.currentTarget.setAttribute('aria-pressed', metro); }; $('[data-mic]').onclick = mic; if ($('[data-midi]')) { if (navigator.requestMIDIAccess) $('[data-midi]').onclick = midi; else $('[data-midi]').hidden = true; }

  /* ---------- drawing ---------- */
  function size() { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); if (ex) range(); }
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const tx = (s, x, y, c, z = 14, w = 700) => { g.font = `${w} ${z}px Assistant,Arial`; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  const hot = (m) => { const l = lights.get(m); return l && l.until > performance.now() ? l.c : null; };
  let keysBox = [];
  function piano() {
    const KH = Math.min(112, H * 0.34), top = H - KH, ww = W / whites(), X = {}; let i = 0; keysBox = [];
    for (let m = lo; m <= hi; m++) if (WHITE.includes(m % 12)) { X[m] = [i * ww, ww]; i++; } for (let m = lo; m <= hi; m++) if (!WHITE.includes(m % 12)) X[m] = [X[m - 1][0] + ww * 0.68, ww * 0.64];
    const px = (top / (W > 600 ? 5 : 4.2));
    g.save(); g.beginPath(); g.rect(0, 0, W, top); g.clip(); g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 1; for (let m = lo; m <= hi; m++) if (m % 12 === 0 || m % 12 === 5) { g.beginPath(); g.moveTo(X[m][0], 0); g.lineTo(X[m][0], top); g.stroke(); }
    for (let b = Math.ceil(pos); b < pos + 6; b++) if (b >= 0 && b <= sc.len) { const y = top - (b - pos) * px; g.strokeStyle = b % sc.meter ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const nx = mode === 'wait' ? next() : null;
    for (const n of sc.notes) { const y1 = top - (n.t - pos) * px, h = Math.max(20, n.d * px - 4), y0 = y1 - h; if (y1 < -10 || y0 > top + 4) continue; n.m.forEach((m, j) => { const [x, w] = X[m], st = done.get(n.i), c = st === 1 ? '#7fe3b0' : st === 0 ? 'rgba(255,255,255,.28)' : n.hand === 'l' ? SKY : Y; g.globalAlpha = inLoop(n) ? 1 : 0.25; g.fillStyle = c; rr(x + 1.5, y0, w - 3, h, Math.min(7, w / 4)); g.fill(); if (!WHITE.includes(m % 12)) { g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(); } const yy = Math.min(y1 - 11, top - 11); if (yy - y0 > 6) { tx(n.fi[j] || '', x + w / 2, yy, INK, Math.min(17, w * 0.6), 800); if (h > 40 && w > 22) tx(nm(m), x + w / 2, yy - 18, INK, 13, 600); } g.globalAlpha = 1; }); } g.restore();
    for (const black of [0, 1]) for (let m = lo; m <= hi; m++) { const isB = !WHITE.includes(m % 12); if (+isB !== black) continue; const [x, w] = X[m], h = isB ? KH * 0.62 : KH, c = hot(m), bad = wrong && wrong.m === m && performance.now() - wrong.at < 500, want = nx && pos > nx.t - 0.25 && nx.m.includes(m); g.fillStyle = bad ? '#ff9d94' : c || (want ? '#ffe9a0' : isB ? INK : '#fff'); rr(x + 0.75, top, w - 1.5, h, [0, 0, 5, 5]); g.fill(); if (want) { g.strokeStyle = BL; g.lineWidth = 3; g.stroke(); } keysBox.unshift({ m, x, y: top, w, h }); if (!isB) { if (m % 12 === 0 || want || w > 34) tx(nm(m), x + w / 2, H - 14, m === 60 ? BL : '#555b86', Math.min(15, w * 0.5), m === 60 ? 800 : 600); } }
    if (pos < begin() && mode && mode !== 'wait') tx(String(Math.ceil(begin() - pos)), W / 2, top / 2, W_, 64, 800);
  }
  function guitar() {
    const TH = H * 0.52, pad = 22, gap = (TH - pad * 2) / 5, hx = W * 0.2, px = (W - hx) / (W > 600 ? 7 : 4.6), y = (s) => pad + (s - 1) * gap, nx = mode === 'wait' ? next() : sc.notes.find((n) => inLoop(n) && n.t >= pos - 0.15);
    g.strokeStyle = 'rgba(255,255,255,.6)'; for (let s = 1; s <= 6; s++) { g.lineWidth = 0.8 + s * 0.35; g.beginPath(); g.moveTo(0, y(s)); g.lineTo(W, y(s)); g.stroke(); }
    for (let b = Math.ceil(pos - 1); b < pos + 8; b++) if (b >= 0 && b <= sc.len && b % sc.meter === 0) { const x = hx + (b - pos) * px - 12; g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y(1)); g.lineTo(x, y(6)); g.stroke(); }
    g.strokeStyle = Y; g.lineWidth = 3; g.beginPath(); g.moveTo(hx, 6); g.lineTo(hx, TH - 6); g.stroke();
    for (const n of sc.notes) { const x = hx + (n.t - pos) * px; if (x < -40 || x > W + 40) continue; const st = done.get(n.i), c = st === 1 ? '#7fe3b0' : st === 0 ? 'rgba(255,255,255,.3)' : Y; g.globalAlpha = inLoop(n) ? 1 : 0.25;
      if (n.chord) { const a = y(Math.max(...n.pos.map((p) => p.st))), b = y(Math.min(...n.pos.map((p) => p.st))); g.fillStyle = c; rr(x - 9, b - 9, 18, a - b + 18, 9); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; const [s, e] = n.up ? [b + 6, a] : [a - 6, b]; g.beginPath(); g.moveTo(x, e); g.lineTo(x, s); const q = n.up ? 6 : -6; g.moveTo(x - 5, s + q); g.lineTo(x, s); g.lineTo(x + 5, s + q); g.stroke(); const pv = sc.notes[n.i - 1]; if (!pv || pv.chord !== n.chord || pv.at < n.at - n.at % sc.meter) tx(n.chord, x + 4, 9, W_, 16, 800); }
      else n.pos.forEach((p) => { g.fillStyle = c; g.beginPath(); g.arc(x, y(p.st), Math.min(13, gap * 0.48), 0, 7); g.fill(); tx(p.fr, x, y(p.st) + 1, INK, 15, 800); }); g.globalAlpha = 1; }
    // the neck, seen like the tab: thin string on top
    const t2 = TH + 22, nh = H - t2 - 20, gy = nh / 5, hi2 = nx ? nx.pos : [], mx = Math.max(0, ...hi2.map((p) => p.fr)), st = mx > 5 ? Math.max(1, mx - 4) : 1, N = W > 560 ? 7 : 5, x0 = 34, fw = (W - x0 - 8) / N, fy = (s) => t2 + (s - 1) * gy, fx = (f) => (f === 0 ? 16 : x0 + (f - st + 0.5) * fw); keysBox = [];
    g.fillStyle = '#3a2a22'; rr(x0, t2 - 7, W - x0 - 8, nh + 14, 5); g.fill(); for (let f = 0; f <= N; f++) { g.strokeStyle = f === 0 && st === 1 ? '#f4f0e6' : '#a9a39a'; g.lineWidth = f === 0 && st === 1 ? 5 : 2; g.beginPath(); g.moveTo(x0 + f * fw, t2 - 7); g.lineTo(x0 + f * fw, t2 + nh + 7); g.stroke(); if (f < N) tx(f + st, x0 + (f + 0.5) * fw, H - 6, '#c9d0ff', 13, 600); }
    for (let s = 1; s <= 6; s++) { g.strokeStyle = '#d8cfc0'; g.lineWidth = 0.8 + s * 0.45; g.beginPath(); g.moveTo(x0, fy(s)); g.lineTo(W - 8, fy(s)); g.stroke(); for (let f = st === 1 ? 0 : st; f < st + N; f++) keysBox.push({ m: OPEN[s - 1] + f, x: f === 0 ? 0 : x0 + (f - st) * fw, y: fy(s) - gy / 2, w: f === 0 ? x0 : fw, h: gy }); }
    hi2.forEach((p) => { const x = p.fr === 0 ? 16 : fx(p.fr), c = hot(p.m) || Y; if (p.fr && (p.fr < st || p.fr >= st + N)) return; g.fillStyle = c; g.beginPath(); g.arc(x, fy(p.st), Math.min(12, gy * 0.52), 0, 7); g.fill(); tx(p.fr ? p.fi || '' : '○', x, fy(p.st) + 1, INK, 14, 800); });
    if (wrong && performance.now() - wrong.at < 600) tx(nm(wrong.m), 18, TH + 6, '#ffb3ab', 15, 800);
    if (pos < begin() && mode && mode !== 'wait') tx(String(Math.ceil(begin() - pos)), W / 2, TH / 2, W_, 60, 800);
  }
  function cursor() { if (!score) return; const c = score.querySelector('.cur'), P = score._p || (score._p = JSON.parse(score.dataset.pos)); if (!P.length) return; let a = P[0]; for (const p of P) if (p[0] <= pos + 1e-3) a = p; c.setAttribute('transform', `translate(${a[1]} ${a[2]})`); c.style.opacity = mode ? 1 : 0; if (score._s !== a[2] && mode) { score._s = a[2]; const v = score.querySelector('svg'), q = v.clientWidth / v.viewBox.baseVal.width; score.scrollTo({ top: a[2] * q - 10, behavior: calm.matches ? 'auto' : 'smooth' }); } }
  function frame(ms) { if (dead) return; requestAnimationFrame(frame); const dt = Math.min(0.05, ms / 1000 - last); last = ms / 1000; if (mode) step(dt); if (document.hidden || !seen) return; g.clearRect(0, 0, W, H); ins === 'piano' ? piano() : guitar(); cursor(); if (ear) { const x = W - 14; g.fillStyle = 'rgba(255,255,255,.25)'; rr(x, 8, 6, 46, 3); g.fill(); g.fillStyle = '#7fe3b0'; rr(x, 54 - 46 * level, 6, 46 * level, 3); g.fill(); } }
  cv.onpointerdown = (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, b = keysBox.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); if (!b) return; e.preventDefault(); ctx = audio('trainer'); load(ctx, I); hit(I, b.m, 0, 0.5); dragging = b.m; keyDown(b.m); setTimeout(() => keyUp(b.m), 1500); };
  const take = (e) => { if (e.detail !== 'trainer' && mode) stop(); }; document.addEventListener('sound:take', take);
  const ro = new ResizeObserver(size); ro.observe(cv); const io = new IntersectionObserver((e) => (seen = e.at(-1).isIntersecting)); io.observe(cv);
  size(); pick(0); requestAnimationFrame(frame);
  return { pick, play, stop, press: (m) => keyDown(m), state: () => ({ mode, pos, k, done: [...done.values()].filter((x) => x === 1).length, total: sc.notes.filter(inLoop).length, rate, from, to, notes: sc.notes, next: next() }), attach: (src) => { ear = new Ear(ctx, { onNote: (n) => heardNote(n.m, n.t, n.cents), onFrame: frameIn }); ear.attach(src); }, get ctx() { return (ctx ||= audio('trainer')); }, destroy() { stop(); ear?.stop(); dead = true; ro.disconnect(); io.disconnect(); document.removeEventListener('sound:take', take); midiIn?.inputs.forEach((i) => (i.onmidimessage = null)); } };
}
