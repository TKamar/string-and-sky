/* One ratio, three ways: as a rhythm, as an interval, and as two bodies in orbit.
   Each time a body passes the top mark it clicks. Speed it up and the clicks become a tone. */
import { audio, master } from './sound.js';
import { orbit, alive } from './sky.js';
const TAU = Math.PI * 2;

export function createHero(root) {
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const speed = root.querySelector('[data-speed]'), btn = root.querySelector('[data-hear]'), off = root.querySelector('[data-off]'), out = root.querySelector('[data-say]');
  let W = 600, H = 600, p = 3, q = 2, detune = 0, on = false, T = 0, last = 0, dead = false, seen = true, osc = null, hist = [], flash = [0, 0];
  const NAME = { '2:1': 'אוקטבה', '3:2': 'קווינטה', '4:3': 'קוורטה', '5:4': 'טרצה גדולה' };
  const rate = () => 0.5 * 2 ** (+speed.value * 8);
  const Q = () => q * (1 + detune);
  const pos = (t) => [TAU * p * t, TAU * Q() * t];
  const STEP = () => 1 / (60 * p);
  function fill() { hist = []; const n = 60 * p; for (let i = n; i >= 0; i--) hist.push(pos(T - i * STEP())); }
  function size() { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); if (calm.matches) draw(0); }
  const ro = new ResizeObserver(size); ro.observe(cv);
  const io = new IntersectionObserver((e) => (seen = e.at(-1).isIntersecting)); io.observe(root);

  function click(f) { const c = audio('hero'), t = c.currentTime + 0.005, o = c.createOscillator(), v = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.02); v.gain.setValueAtTime(0.5, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.1); o.connect(v).connect(master()); o.start(t); o.stop(t + 0.12); }
  function tune() {
    if (!osc) return; const c = audio('hero'), r = rate(), lvl = Math.max(0, Math.min(1, (Math.log2(r) - 2.6) / 1.4)) * (r > 60 ? 0.13 : 0.3);
    [p, Q()].forEach((n, i) => { osc[i].o.frequency.setTargetAtTime(n * r, c.currentTime, 0.03); osc[i].v.gain.setTargetAtTime(lvl, c.currentTime, 0.05); });
  }
  function start() {
    const c = audio('hero'), hp = c.createBiquadFilter(), lp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90; lp.type = 'lowpass'; lp.frequency.value = 2600; hp.connect(lp).connect(master());
    osc = [0, 1].map(() => { const o = c.createOscillator(), v = c.createGain(); o.type = 'sawtooth'; v.gain.value = 0; o.connect(v).connect(hp); o.start(); return { o, v }; });
    on = true; tune(); say();
  }
  function stop() { on = false; if (osc) { const o = osc; osc = null; o.forEach(({ o, v }) => { try { v.gain.setTargetAtTime(0, o.context.currentTime, 0.03); o.stop(o.context.currentTime + 0.25); } catch {} }); } say(); }
  function say() {
    const r = rate(), slow = r < 6, fast = r > 14;
    btn.textContent = on ? 'עצור' : 'השמע'; btn.setAttribute('aria-pressed', on); off.setAttribute('aria-pressed', !!detune);
    root.querySelectorAll('[data-ratio]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.ratio === `${p}:${q}`));
    out.textContent = detune ? (fast ? 'היחס כמעט פשוט, והצליל רועד.' : 'היחס לא פשוט, והציור לא נסגר.') : slow ? `מקצב של ${p} מול ${q}. כל גוף מקיש כשהוא עובר למעלה.` : fast ? `${NAME[`${p}:${q}`]}. אותו יחס, מהיר מכדי לספור.` : 'כאן בערך המקצב הופך לצליל.';
  }
  function draw(dt) {
    const R = Math.min(W, H) * 0.47, r = R * 0.56, cx = W / 2, cy = H / 2, v = Math.min(rate(), 0.55), moving = !calm.matches;
    if (moving) {
      const T0 = T; T += dt * (on ? v : 0.07);
      if (on && rate() < 8) [p, Q()].forEach((n, i) => { const a = (T0 * n * rate()) / v, b = (T * n * rate()) / v; if (Math.floor(b) > Math.floor(a)) { click(i ? 300 : 620); flash[i] = 1; } });
      const s = STEP(); let lastT = Math.floor(T0 / s); const now = Math.floor(T / s); while (lastT < now) { lastT++; hist.push(pos(lastT * s)); }
      const max = Math.round(60 * p * (detune ? 3 : 1)); if (hist.length > max) hist.splice(0, hist.length - max);
    }
    if (alive()) { orbit({ hist, now: pos(T), flash }); flash[0] *= 0.88; flash[1] *= 0.88; return; }
    g.clearRect(0, 0, W, H); g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.5; [R, r].forEach((x) => { g.beginPath(); g.arc(cx, cy, x, 0, TAU); g.stroke(); });
    const n = hist.length, bright = on && rate() > 6;
    hist.forEach(([a, b], i) => { g.strokeStyle = '#ffd02e'; g.globalAlpha = bright ? 0.8 : 0.34 + 0.6 * (i / n) ** 4; g.lineWidth = 1.15; g.beginPath(); g.moveTo(cx + R * Math.sin(a), cy - R * Math.cos(a)); g.lineTo(cx + r * Math.sin(b), cy - r * Math.cos(b)); g.stroke(); });
    g.globalAlpha = 1; const [a, b] = pos(T);
    [[a, R, '#ffd02e', 0], [b, r, '#fff', 1]].forEach(([t, d, c, i]) => { flash[i] *= 0.88; g.fillStyle = c; g.beginPath(); g.arc(cx + d * Math.sin(t), cy - d * Math.cos(t), R * (0.032 + 0.03 * flash[i]), 0, TAU); g.fill(); });
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy - R - 6); g.lineTo(cx, cy - R + 8); g.stroke();
  }
  function frame(ms) { if (dead) return; requestAnimationFrame(frame); const dt = Math.min(0.05, ms / 1000 - last); last = ms / 1000; if (!document.hidden && seen && !calm.matches) draw(dt); }
  btn.onclick = () => (on ? stop() : start());
  speed.oninput = () => { tune(); say(); };
  off.onclick = () => { detune = detune ? 0 : 0.012; fill(); tune(); say(); if (calm.matches) draw(0); };
  root.querySelectorAll('[data-ratio]').forEach((b) => (b.onclick = () => { [p, q] = b.dataset.ratio.split(':').map(Number); T = 0; detune = 0; fill(); if (!on) start(); tune(); say(); if (calm.matches) draw(0); }));
  const take = (e) => { if (e.detail !== 'hero' && on) stop(); }; document.addEventListener('sound:take', take);
  fill(); size(); say(); draw(0); requestAnimationFrame(frame);
  return { destroy() { stop(); dead = true; ro.disconnect(); io.disconnect(); document.removeEventListener('sound:take', take); } };
}
