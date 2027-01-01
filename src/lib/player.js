/* The podcast player. It lives outside the page swap, so an episode keeps going while you browse.
   Speech: the device's own Hebrew voice. Without one, the text advances at reading speed. */
import { play as sound, hush, audio } from './sound.js';
import { progress, save } from './progress.js';
import { url } from './site.js';

const syn = window.speechSynthesis;
const voices = () => { try { return syn?.getVoices().filter((v) => /^(he|iw)/i.test(v.lang)) || []; } catch { return []; } };
const RATES = [1, 1.2, 0.85];
let ep = null, lines = [], i = 0, run = 0, playing = false, rate = 1;
const $ = (s) => document.querySelector('#player ' + s);

export const state = () => ({ id: ep?.id, i, playing, rate });
const emit = () => document.dispatchEvent(new CustomEvent('player', { detail: state() }));

function ui() {
  const el = document.querySelector('#player'); if (!el) return;
  el.hidden = !ep; document.body.classList.toggle('has-player', !!ep); if (!ep) return;
  const x = lines[i];
  $('.pt').textContent = ep.title; $('.pt').href = url(`/podcast/${ep.id}/`);
  $('.pl').textContent = x.t || `♪ ${x.l}`;
  $('.pp').dataset.on = playing; $('.pp').setAttribute('aria-label', playing ? 'השהה' : 'נגן');
  const r = $('.pr'); r.max = lines.length - 1; r.value = i; r.setAttribute('aria-valuetext', `קטע ${i + 1} מתוך ${lines.length}`);
  $('.ps').textContent = { 1: 'רגיל', 1.2: 'מהיר', 0.85: 'איטי' }[rate];
  $('.pn').hidden = voices().length > 0; emit();
}
const wait = (s, me) => new Promise((r) => setTimeout(() => r(me === run), s * 1000));
function speak(text) {
  return new Promise((ok, no) => {
    const u = new SpeechSynthesisUtterance(text); u.lang = 'he-IL'; u.voice = voices()[0] || null; u.rate = rate;
    u.onend = ok; u.onerror = no; window.__utterance = u; syn.speak(u);
  });
}
export function pause() { run++; playing = false; syn?.cancel(); hush(); ui(); }
async function go() {
  audio('podcast'); const me = ++run; playing = true; ui();
  while (me === run && i < lines.length) {
    ui(); const x = lines[i];
    if (x.s) { const d = sound(x.s, 'podcast'); if (!(await wait(d + 0.35, me))) return; }
    else if (voices().length) {
      try { await speak(x.t); } catch { if (me !== run) return; pause(); return; }
      if (me !== run || !(await wait(0.25, me))) return;
    } else if (!(await wait(Math.max(2.4, x.t.length / 14) / rate, me))) return;
    if (i >= lines.length - 1) { const id = ep.id; save((P) => (P.ep[id] = { done: Date.now(), i: 0 })); i = 0; pause(); return; }
    i++; if (i % 3 === 0) { const id = ep.id, k = i; save((P) => (P.ep[id] = { ...P.ep[id], i: k })); }
  }
}
export function seek(k) { const was = playing; pause(); i = Math.max(0, Math.min(lines.length - 1, k)); if (was) go(); else ui(); }
export async function start(id, at) {
  if (ep?.id !== id) {
    pause(); const r = await fetch(url(`/episodes/${id}.json`)); if (!r.ok) return;
    ep = await r.json(); lines = ep.lines.filter((x) => !x.h); i = at ?? Math.min(progress().ep[id]?.i || 0, lines.length - 1);
  } else if (at !== undefined) { pause(); i = at; }
  else if (playing) return pause();
  go();
}
let bound = false;
export function bind() {
  if (!bound) {
    bound = true;
    $('.pp').onclick = () => (playing ? pause() : go());
    $('.pb').onclick = () => seek(i - 1); $('.pf').onclick = () => seek(i + 1);
    $('.pr').oninput = (e) => seek(+e.target.value);
    $('.ps').onclick = () => { rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; if (playing && lines[i].t) { pause(); go(); } else ui(); };
    $('.px').onclick = () => { pause(); ep = null; ui(); emit(); };
    document.addEventListener('sound:take', (e) => { if (e.detail !== 'podcast' && playing) pause(); });
    addEventListener('pagehide', pause);
    if (syn) syn.addEventListener?.('voiceschanged', ui);
  }
  ui();
}
