/* The podcast player. It lives outside the page swap, so an episode keeps going while you browse.
   Each episode is one recorded file with cue times (data/audio.json), so it also plays with the
   screen locked. If the file cannot load, the device's own Hebrew voice reads the script instead. */
import { play as sound, hush, audio } from './sound.js';
import { progress, save } from './progress.js';
import { url } from './site.js';

const syn = window.speechSynthesis;
const voices = () => { try { return syn?.getVoices().filter((v) => /^(he|iw)/i.test(v.lang)) || []; } catch { return []; } };
const RATES = [1, 1.2, 0.85];
let ep = null, lines = [], i = 0, run = 0, playing = false, rate = 1, file = null, saved = 0;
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
  const r = $('.pr'); if (file) { r.max = ep.audio.d; if (!r.matches(':active')) r.value = file.currentTime; r.step = 0.1; } else { r.max = lines.length - 1; r.step = 1; r.value = i; } r.setAttribute('aria-valuetext', `קטע ${i + 1} מתוך ${lines.length}`);
  $('.ps').textContent = { 1: 'רגיל', 1.2: 'מהיר', 0.85: 'איטי' }[rate];
  $('.pn').hidden = !!file || voices().length > 0; emit();
}
const wait = (s, me) => new Promise((r) => setTimeout(() => r(me === run), s * 1000));
function speak(text) {
  return new Promise((ok, no) => {
    const u = new SpeechSynthesisUtterance(text); u.lang = 'he-IL'; u.voice = voices()[0] || null; u.rate = rate;
    u.onend = ok; u.onerror = no; window.__utterance = u; syn.speak(u);
  });
}
/* ---- the recorded file ---- */
const lineAt = (t) => { const c = ep.audio.c; let k = 0; while (k < c.length - 1 && c[k + 1] <= t + 0.05) k++; return k; };
function open() {
  if (!ep.audio) return; const me = ep.id, a = (file = new Audio(url(`/podcast/${me}.mp3`))); a.preload = 'auto';
  a.ontimeupdate = () => { if (file !== a) return; const k = lineAt(a.currentTime); if (k !== i) { i = k; ui(); } else if (!$('.pr').matches(':active')) $('.pr').value = a.currentTime; if (Math.abs(a.currentTime - saved) > 6) { saved = a.currentTime; save((P) => (P.ep[me] = { ...P.ep[me], i })); } };
  a.onplay = () => { playing = true; ui(); }; a.onpause = () => { if (file === a) { playing = false; ui(); } };
  a.onended = () => { save((P) => (P.ep[me] = { done: Date.now(), i: 0 })); a.currentTime = 0; i = 0; playing = false; ui(); };
  a.onerror = () => { if (file !== a) return; file = null; const was = playing; ui(); if (was) go(); };
  if ('mediaSession' in navigator) { const M = navigator.mediaSession; M.metadata = new MediaMetadata({ title: ep.title, artist: document.querySelector('.logo')?.textContent || '', artwork: [{ src: url('/icon-512.png'), sizes: '512x512', type: 'image/png' }] }); const on = (k, f) => { try { M.setActionHandler(k, f); } catch {} }; on('play', go); on('pause', pause); on('previoustrack', () => seek(i - 1)); on('nexttrack', () => seek(i + 1)); on('seekbackward', () => (a.currentTime = Math.max(0, a.currentTime - 10))); on('seekforward', () => (a.currentTime += 10)); on('seekto', (e) => (a.currentTime = e.seekTime)); }
}
function shut() { if (file) { const a = file; file = null; a.pause(); a.removeAttribute('src'); } }
export function pause() { if (file) { playing = false; file.pause(); ui(); return; } run++; playing = false; syn?.cancel(); hush(); ui(); }
async function go() {
  if (file) { const a = file; document.dispatchEvent(new CustomEvent('sound:take', { detail: 'podcast' })); hush(); if (lineAt(a.currentTime) !== i) a.currentTime = ep.audio.c[i]; a.playbackRate = rate; a.preservesPitch = true; playing = true; ui(); try { await a.play(); } catch (e) { if (file === a && e.name === 'NotSupportedError') a.onerror(); else if (file === a && e.name === 'NotAllowedError') { playing = false; ui(); } } return; }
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
export function seek(k) { if (file) { i = Math.max(0, Math.min(lines.length - 1, k)); file.currentTime = ep.audio.c[i]; ui(); return; } const was = playing; pause(); i = Math.max(0, Math.min(lines.length - 1, k)); if (was) go(); else ui(); }
export async function start(id, at) {
  if (ep?.id !== id) {
    pause(); shut(); const r = await fetch(url(`/episodes/${id}.json`)); if (!r.ok) return;
    ep = await r.json(); lines = ep.lines.filter((x) => !x.h); i = at ?? Math.min(progress().ep[id]?.i || 0, lines.length - 1); saved = 0; open();
  } else if (at !== undefined) { if (file) { seek(at); return go(); } pause(); i = at; }
  else if (playing) return pause();
  go();
}
let bound = false;
export function bind() {
  if (!bound) {
    bound = true;
    $('.pp').onclick = () => (playing ? pause() : go());
    $('.pb').onclick = () => seek(i - 1); $('.pf').onclick = () => seek(i + 1);
    $('.pr').oninput = (e) => { if (file) { file.currentTime = +e.target.value; i = lineAt(file.currentTime); ui(); } else seek(+e.target.value); };
    $('.ps').onclick = () => { rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; if (file) { file.playbackRate = rate; ui(); } else if (playing && lines[i].t) { pause(); go(); } else ui(); };
    $('.px').onclick = () => { pause(); shut(); ep = null; ui(); emit(); };
    document.addEventListener('sound:take', (e) => { if (e.detail !== 'podcast' && playing) pause(); });
    addEventListener('pagehide', () => { if (!file) pause(); });
    if (syn) syn.addEventListener?.('voiceschanged', ui);
  }
  ui();
}
