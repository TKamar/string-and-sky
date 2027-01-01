/* Tuner and metronome. */
import { audio, tick } from './sound.js';
import { Ear } from './listen.js';
import { NAMES } from './score.js';
const STR = [[40, 'מי', 6], [45, 'לה', 5], [50, 'רה', 4], [55, 'סול', 3], [59, 'סי', 2], [64, 'מי', 1]];
export function createTools(root) {
  const $ = (s) => root.querySelector(s); let ear = null, x = 0, ctx, timer = null, next = 0, beat = 0;
  const nd = $('.needle'), nt = $('.tn'), st = $('.ts');
  $('[data-tuner]').onclick = async (e) => {
    const b = e.currentTarget; if (ear) { ear.stop(); ear = null; b.textContent = 'הפעל טיונר'; nt.textContent = '–'; st.textContent = ''; return; }
    ctx = audio('tools'); ear = new Ear(ctx, { onFrame: (r) => { if (r.m === null) return; x += (r.cents - x) * 0.25; nd.setAttribute('transform', `rotate(${Math.max(-50, Math.min(50, x)) * 0.9} 130 130)`); nt.textContent = NAMES[r.m % 12]; const ok = Math.abs(x) < 5; root.classList.toggle('tuned', ok); st.textContent = ok ? 'מכוון' : x < 0 ? 'נמוך, למתוח עוד קצת' : 'גבוה, לשחרר קצת'; const s = STR.reduce((a, q) => (Math.abs(q[0] - r.m) < Math.abs(a[0] - r.m) ? q : a)); root.querySelectorAll('[data-str]').forEach((q) => q.classList.toggle('on', +q.dataset.str === s[2] && Math.abs(s[0] - r.m) < 4)); } });
    try { await ear.start(); b.textContent = 'עצור'; } catch { ear = null; st.textContent = 'אין גישה למיקרופון. אפשר לאשר אותה בהגדרות הדפדפן.'; }
  };
  const bpm = $('[data-bpm]'), sig = $('[data-sig]'), out = $('.mb'), go = $('[data-met]'); const show = () => (out.textContent = `${bpm.value} פעמות בדקה`); bpm.oninput = show; show();
  const stop = () => { clearInterval(timer); timer = null; go.textContent = 'הפעל'; };
  go.onclick = () => { if (timer) return stop(); ctx = audio('tools'); next = ctx.currentTime + 0.1; beat = 0; go.textContent = 'עצור'; timer = setInterval(() => { while (next < ctx.currentTime + 0.12) { const n = +sig.value, k = beat % n; tick(next, k === 0); const d = (next - ctx.currentTime) * 1000; setTimeout(() => root.querySelectorAll('.mdots i').forEach((q, i) => q.classList.toggle('on', i === k)), Math.max(0, d)); next += 60 / bpm.value; beat++; } }, 25); };
  const dots = () => ($('.mdots').innerHTML = Array(+sig.value).fill('<i></i>').join('')); sig.onchange = dots; dots(); let taps = [];
  $('[data-tap]').onclick = () => { const t = performance.now(); taps = taps.filter((q) => t - q < 3000).concat(t); if (taps.length > 2) { bpm.value = Math.round((60000 * (taps.length - 1)) / (t - taps[0])); show(); } };
  const take = (e) => { if (e.detail !== 'tools' && timer) stop(); }; document.addEventListener('sound:take', take);
  return { destroy() { ear?.stop(); stop(); document.removeEventListener('sound:take', take); } };
}
