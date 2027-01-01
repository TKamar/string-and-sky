/* Connects the page to the world: which scene, how far the page is scrolled, and what was touched. */
import { navigate } from 'astro:transitions/client';
import { url } from './site.js';
import { progress } from './progress.js';
import { play as sound, hit, audio } from './sound.js';
import { load } from './instruments.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calmQ = matchMedia('(prefers-reduced-motion:reduce)');
let world = null, making = null, last = 0, skies = [], pins = [], nextEl = null, planets = [], cap = -1, drawn = false;
export const still = () => { try { return localStorage.getItem('motion') === 'off' || (calmQ.matches && localStorage.getItem('motion') !== 'on'); } catch { return calmQ.matches; } };
const can = () => !!window.__3d;
export const orbit = (o) => { if (world) world.orbit = o; };
export const alive = () => !!world;
function instrument(k, m) { const c = audio('page'); load(c, k); hit(k, m, 0, 0.55, 2.4); }

async function make() {
  const cv = $('#world canvas'); planets = JSON.parse($('#planets').textContent);
  const { createWorld } = await import('./world.js');
  world = createWorld(cv, planets, { calm: still(), onPlanet: (l) => navigate(url(`/learn/${l.id}/`)), onTouch: (t) => { if (t.kind === 'string') sound(`hz ${110 * t.n}/.35`, 'page'); else instrument(t.kind, t.m); } });
  document.documentElement.classList.add('has3d'); new ResizeObserver(() => world.size()).observe(cv); requestAnimationFrame(frame);
  document.addEventListener('pointerdown', (e) => { if (!visible() || e.target.closest('a,button,input,select,label,summary,dialog,[popover],.paper,footer,header,#player')) return; down = [e.clientX, e.clientY]; });
  document.addEventListener('pointerup', (e) => { if (!down) return; const d = Math.hypot(e.clientX - down[0], e.clientY - down[1]); if (d < 9) world.touch(e.clientX, e.clientY, true); down = null; });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && visible() && !still()) world.touch(e.clientX, e.clientY, false); }, { passive: true });
}
let down = null;
const visible = () => skies.some((e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
function scrollState() {
  if (pins.length) {
    let x = 0, f = 0; pins.forEach((p, i) => { const r = p.getBoundingClientRect(), len = Math.max(1, r.height - innerHeight), k = Math.max(0, Math.min(1, -r.top / len)); if (p.dataset.scene === 'planets') { const into = Math.max(0, Math.min(1, 1 - r.top / innerHeight)); if (into > 0) x = Math.max(x, 3 + into); f = k * (planets.length - 1); } else if (r.top < innerHeight) { const into = Math.max(0, Math.min(1, 1 - r.top / innerHeight)); if (i) x = Math.max(x, i - 1 + into); else x = 0; } p.style.setProperty('--k', k.toFixed(3)); p.classList.toggle('live', r.top < innerHeight * 0.45 && r.bottom > innerHeight * 0.55); });
    world.at(x, f); const i = Math.round(f); if (i !== cap) { cap = i; const a = $('[data-planet]'); if (a) { const l = planets[i]; a.href = url(`/learn/${l.id}/`); $('small', a).textContent = l.label; $('b', a).textContent = l.title; } }
  }
  if (nextEl) { const r = nextEl.getBoundingClientRect(); world.next(nextEl.dataset.nextScene, Math.max(0, Math.min(1, (innerHeight - r.top) / Math.max(1, r.height) - 0.1))); }
}
function frame(ms) { requestAnimationFrame(frame); const dt = Math.min(0.05, ms / 1000 - last), raw = ms / 1000 - last; last = ms / 1000; if (document.hidden || !skies.length || !visible()) return; if (still() && drawn && !dirty) return; dirty = false; scrollState(); world.draw(dt); drawn = true; if (raw < 0.5) world.pace(raw); }
let dirty = true; addEventListener('scroll', () => (dirty = true), { passive: true }); addEventListener('resize', () => (dirty = true));

export async function sky() {
  const sc = document.body.dataset.scene; skies = $$('[data-sky]'); pins = $$('[data-scene][data-pin]'); nextEl = $('[data-next-scene]'); cap = -1; dirty = true; drawn = false;
  $('#world').classList.toggle('off', !sc); document.documentElement.classList.toggle('sky', !!sc);
  $$('[data-motion]').forEach((b) => { const paint = () => { b.textContent = still() ? 'להפעיל תנועה' : 'לעצור תנועה'; b.setAttribute('aria-pressed', still()); }; paint(); b.onclick = () => { try { localStorage.setItem('motion', still() ? 'on' : 'off'); } catch {} if (world) world.calm = still(); dirty = true; paint(); }; });
  if (!sc) return; if (!world) { if (!can()) return; making ||= make().catch((e) => { console.warn('3D is off:', e.message); window.__3d = 0; document.documentElement.classList.remove('has3d'); }); await making; } if (!world) return;
  world.light(Object.keys(progress().done)); world.go(document.body.dataset.scene || sc); dirty = true;
}
export const relight = () => { if (world) { world.light(Object.keys(progress().done)); dirty = true; } };
