import { progress, save } from './progress.js';
import { url } from './site.js';
import * as player from './player.js';
import { play as sound } from './sound.js';
import { sky, relight } from './sky.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
let mounted = [];

/* ---------- theme ---------- */
const theme = () => { try { return localStorage.getItem('theme'); } catch { return null; } };
function paintTheme() { const t = theme(); if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; }
function toggleTheme() {
  const dark = getComputedStyle(document.documentElement).colorScheme.startsWith('dark') || (!theme() && matchMedia('(prefers-color-scheme:dark)').matches);
  try { localStorage.setItem('theme', dark ? 'light' : 'dark'); } catch {} paintTheme();
}

/* ---------- progress on the page ---------- */
function paintProgress() {
  const P = progress(), total = +document.body.dataset.total;
  $$('[data-lesson]').forEach((e) => e.classList.toggle('done', !!P.done[e.dataset.lesson]));
  $$('[data-heard]').forEach((e) => e.classList.toggle('done', !!P.ep[e.dataset.heard]?.done));
  const n = Object.keys(P.done).filter((k) => !k.includes('-')).length;
  $$('[data-count]').forEach((e) => (e.textContent = n ? `סיימתם ${n} מתוך ${total} שיעורים` : ''));
  $$('[data-resume]').forEach((a) => { const order = JSON.parse(a.dataset.resume), next = order.find((x) => !P.done[x.id]); if (n || P.last) { const at = next || order[0]; a.href = url(`/learn/${at.id}/`); a.textContent = `ממשיכים: ${at.label}`; } });
  $$('[data-resume-play]').forEach((a) => { const i = P.ins; if (!i) return; let k = 1; while (k < 20 && P.done[`play-${i}-${k}`]) k++; a.href = url(`/play/${i}/${k}/`); a.textContent = `ממשיכים ב${i === 'piano' ? 'פסנתר' : 'גיטרה'}: צעד ${k}`; });
  $$('[data-week]').forEach((e) => { e.checked = !!P.weeks[e.dataset.week]; });
  $$('[data-count-play]').forEach((e) => { const k = Object.keys(P.done).filter((x) => x.startsWith(`play-${e.dataset.countPlay}-`)).length; e.textContent = k ? `סיימתם ${k} מתוך 20 צעדים` : ''; });
  $$('[data-next-step]').forEach((a) => { const i = a.dataset.nextStep; let k = 1; while (k < 20 && P.done[`play-${i}-${k}`]) k++; a.href = url(`/play/${i}/${k}/`); a.textContent = k > 1 ? `ממשיכים: צעד ${k}` : 'לצעד הראשון'; });
}

/* ---------- lesson page ---------- */
function lesson() {
  const art = $('[data-article]'); if (!art) return; const id = art.dataset.article;
  save((P) => { if (!id.includes('-')) P.last = id; });
  $$('[data-practice] li', art).forEach((li, k) => {
    const key = `${id}-${k}`, b = document.createElement('button'); b.type = 'button'; b.className = 'tick'; b.setAttribute('aria-label', 'סימון תרגיל שבוצע');
    const paint = () => { const on = !!progress().tick[key]; b.setAttribute('aria-pressed', on); li.classList.toggle('on', on); };
    b.onclick = () => { save((P) => { if (P.tick[key]) delete P.tick[key]; else P.tick[key] = Date.now(); }); paint(); }; li.prepend(b); paint();
  });
  $$('[data-check]', art).forEach((d, k) => {
    const key = `${id}-${k}`, paint = () => $$('[data-g]', d).forEach((b) => b.setAttribute('aria-pressed', String(progress().check[key]) === b.dataset.g));
    $$('[data-g]', d).forEach((b) => (b.onclick = () => { save((P) => (P.check[key] = +b.dataset.g)); paint(); })); paint();
  });
  const fin = $('[data-finish]'); if (fin) { const paint = () => { const on = !!progress().done[id]; fin.setAttribute('aria-pressed', on); fin.textContent = on ? 'הושלם' : fin.dataset.finish || 'סיימתי את השיעור'; }; fin.onclick = () => { save((P) => { if (P.done[id]) delete P.done[id]; else P.done[id] = Date.now(); }); paint(); relight(); if (progress().done[id]) celebrate(); }; paint(); }
  terms(art); challenge(art); steps(art);
}

/* ---------- listening game ---------- */
function challenge(art) {
  const r = $('[data-challenge]', art); if (!r) return; const C = JSON.parse($('script', r).textContent); let k = 0, ok = 0;
  const step = $('.cstep', r), hear = $('.chear', r), q = $('.cq', r), opts = $('.copts', r), why = $('.cwhy', r), next = $('.cnext', r);
  function ask() {
    const c = C[k]; step.textContent = `${k + 1} מתוך ${C.length}`; q.textContent = c.q; hear.hidden = false; hear.textContent = 'השמע'; why.hidden = true; opts.innerHTML = '';
    c.a.map((t, i) => [t, i]).sort(() => Math.random() - 0.5).forEach(([t, i]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.right = i === 0;
      b.onclick = () => {
        if (!why.hidden) return; if (i === 0) ok++; $$('button', opts).forEach((x) => { x.disabled = true; if (x.dataset.right === 'true') x.classList.add('right'); }); if (i) b.classList.add('wrong');
        $('p', why).textContent = `${i ? 'לא הפעם.' : 'נכון.'} ${c.why}`; next.textContent = k < C.length - 1 ? 'הבא' : 'סיום'; why.hidden = false; next.focus({ preventScroll: true });
      };
      opts.append(b);
    });
  }
  hear.onclick = () => { sound(C[k].s, 'page'); hear.textContent = 'השמע שוב'; };
  next.onclick = () => {
    k++; if (k < C.length) { ask(); sound(C[k].s, 'page'); hear.textContent = 'השמע שוב'; return; }
    step.textContent = ''; q.textContent = ok === C.length ? 'שלוש מתוך שלוש. האוזן שלכם איתכם.' : `${ok} מתוך ${C.length}. הקשיבו שוב למה שפספסתם, זה כל התרגול.`; hear.hidden = true; opts.innerHTML = ''; why.hidden = true;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'לשחק שוב'; b.onclick = () => { k = 0; ok = 0; ask(); }; opts.append(b);
  };
  ask();
}

/* ---------- one part at a time ---------- */
function steps(art) {
  const btn = $('[data-steps]'), bar = $('.stepbar'), dots = $('.sdots', bar), label = $('[data-slabel]', bar), prev = $('[data-sprev]', bar), next = $('[data-snext]', bar);
  const parts = []; let cur = null;
  [...art.children].forEach((e) => { const own = e.matches('.try,.lab,.challenge,.goals,.end,.trainer'); if (e.matches('h2,.part') || own || !cur) { if (!(e.matches('.end') && cur)) { cur = []; parts.push(cur); } } cur.push(e); });
  let i = 0, on = false; dots.innerHTML = parts.map(() => '<i></i>').join('');
  function paint(scroll) {
    document.body.classList.toggle('stepping', on); document.body.classList.toggle('laststep', on && i === parts.length - 1); bar.hidden = !on; btn.setAttribute('aria-pressed', on); parts.forEach((p, k) => p.forEach((e) => e.classList.toggle('offstep', on && k !== i)));
    if (!on) return; $$('i', dots).forEach((d, k) => { d.className = k < i ? 'was' : k === i ? 'now' : ''; }); prev.disabled = i === 0; next.hidden = i === parts.length - 1;
    label.textContent = `חלק ${i + 1} מתוך ${parts.length}`; if (scroll) { const y = art.getBoundingClientRect().top + scrollY - 16; scrollTo({ top: y, behavior: 'instant' }); }
  }
  const to = (k) => { i = Math.max(0, Math.min(parts.length - 1, k)); save((P) => { (P.step ||= {})[art.dataset.article] = i; }); paint(true); };
  btn.onclick = () => { on = !on; save((P) => (P.stepping = on)); paint(on); };
  prev.onclick = () => to(i - 1); next.onclick = () => to(i + 1);
  $$('.rail a').forEach((a) => a.addEventListener('click', () => { if (!on) return; const t = document.getElementById(decodeURIComponent(a.hash.slice(1))), k = parts.findIndex((p) => p.some((e) => e === t || e.contains(t))); if (k >= 0) to(k); }));
  on = !!progress().stepping; i = Math.min(parts.length - 1, progress().step?.[art.dataset.article] || 0); paint(false);
}

/* the lesson's own figure draws itself, line by line, with its interval */
function celebrate() {
  const box = $('#done'), src = $('[data-emblem] svg path'); if (!box || !src) return; const segs = src.getAttribute('d').split('M').filter(Boolean), p = $('path', box), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const P = progress(), pre = box.dataset.track ? `play-${box.dataset.track}-` : null, n = Object.keys(P.done).filter((k) => (pre ? k.startsWith(pre) : !k.includes('-'))).length, total = pre ? 20 : +document.body.dataset.total; $('.dcount', box).textContent = n === total ? 'סיימתם את כל הדרך.' : `${n} מתוך ${total} ${pre ? 'צעדים' : 'שיעורים'}.`;
  box.showModal(); sound(box.dataset.tone, 'page'); if (calm) { p.setAttribute('d', src.getAttribute('d')); return; }
  const t0 = performance.now(), D = 2600; (function draw(now) { if (!box.open) return; const u = Math.min(1, (now - t0) / D), k = Math.round(segs.length * (1 - (1 - u) ** 2)); p.setAttribute('d', segs.slice(0, k).map((x) => 'M' + x).join('')); if (u < 1) requestAnimationFrame(draw); })(t0);
}

/* ---------- glossary words inside the text ---------- */
function terms(art) {
  const src = $('#terms'); if (!src) return; const G = JSON.parse(src.textContent), map = new Map();
  G.forEach((g) => [g.t, ...(g.a || [])].forEach((w) => map.set(w, g)));
  const words = [...map.keys()].sort((a, b) => b.length - a.length), re = new RegExp(`(^|[^א-ת׳״־])([והבלכמש]{0,2})(${words.join('|')})(?![א-ת׳״])`), used = new Set();
  const walk = document.createTreeWalker(art, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('.lab,.challenge,.goals,.end,a,button,h1,h2,h3,figure,.formula,code,summary,script') ? 2 : 1) }), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (let n of nodes) for (let guard = 0; guard < 6; guard++) {
    const m = n.data.match(re); if (!m) break; const g = map.get(m[3]), at = m.index + m[1].length + m[2].length;
    if (used.has(g.t)) { const rest = n.splitText(at + m[3].length); n = rest; continue; }
    used.add(g.t); const mid = n.splitText(at), rest = mid.splitText(m[3].length), b = document.createElement('button');
    b.type = 'button'; b.className = 'term'; b.textContent = mid.data; b.onclick = () => define(g); const keep = document.createElement('span'); keep.className = 'keep'; if (m[2]) n.data = n.data.slice(0, -m[2].length); mid.replaceWith(keep); keep.append(m[2], b); n = rest;
  }
}
function define(g) {
  const d = $('#define'); $('strong', d).textContent = g.t; $('p', d).textContent = g.d;
  const a = $('a', d); a.href = url(`/learn/${g.l}/`); a.textContent = `לומדים על זה ב${g.l[0] === 'p' ? 'הכנה' : 'יחידה'} ${g.l.slice(1)}`;
  const s = $('[data-sound]', d); s.hidden = !g.s; s.dataset.sound = g.s || ''; d.showPopover?.();
}

/* ---------- search ---------- */
let index = null;
const clean = (s) => s.replace(/[\u0591-\u05C7]/g, '').replace(/[׳']/g, '׳').toLowerCase();
async function openSearch() {
  const d = $('#search'); d.showModal(); const f = $('input', d), out = $('ul', d); f.value = ''; out.innerHTML = ''; f.focus();
  const find = () => {
    if (!index) return;
    const w = clean(f.value).split(/\s+/).filter((x) => x.length > 1); out.innerHTML = ''; if (!w.length) return;
    const hit = index.map((x) => { const t = clean(x.t), b = clean(x.b); if (!w.every((k) => t.includes(k) || b.includes(k))) return null; return { x, s: w.reduce((a, k) => a + (t.includes(k) ? 5 : 0) + Math.min(3, b.split(k).length - 1), 0), at: Math.max(0, b.indexOf(w[0])) }; }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 12);
    hit.forEach(({ x, at }) => { const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), p = document.createElement('span'); a.href = url(x.u); b.textContent = x.t; const from = Math.max(0, x.b.lastIndexOf(' ', at - 24) + 1); p.textContent = (from ? '…' : '') + x.b.slice(from, from + 110); a.append(b, p); a.onclick = () => d.close(); li.append(a); out.append(li); });
    if (!hit.length) { const li = document.createElement('li'); li.textContent = 'לא נמצא. נסו מילה אחת, או חפשו במילון.'; out.append(li); }
  };
  f.oninput = find;
  if (!index) { index = await fetch(url('/search.json')).then((r) => r.json()).catch(() => null); find(); }
}

/* ---------- start and mixed quiz ---------- */
function skipQuiz() {
  const r = $('[data-skip]'); if (!r) return; const out = $('[data-skip-out]'), ans = {};
  $$('[data-q]', r).forEach((li) => $$('button[data-v]', li).forEach((b) => (b.onclick = () => {
    ans[li.dataset.q] = +b.dataset.v; $$('button[data-v]', li).forEach((x) => x.setAttribute('aria-pressed', x === b)); $('.reveal', li).hidden = false;
    const n = Object.keys(ans).length, all = $$('[data-q]', r).length; if (n < all) { out.textContent = `ענו על עוד ${all - n === 1 ? 'שאלה אחת' : all - n + ' שאלות'}.`; return; }
    const miss = Object.keys(ans).filter((k) => !ans[k]).sort(); out.innerHTML = miss.length ? `המסלול שלכם: ${miss.map((k) => `<a href="${url(`/learn/${k}/`)}">הכנה ${k.slice(1)}</a>`).join(', ')}, ואז <a href="${url('/learn/u1/')}">יחידה 1</a>.` : `אתם מוכנים. מתחילים ישר ב<a href="${url('/learn/u1/')}">יחידה 1</a>.`;
  })));
}
function mixed() {
  const r = $('[data-mixed]'); if (!r) return; const out = $('[data-mixed-out]'), a = {}, all = $$('[data-check]', r);
  all.forEach((d, k) => $$('[data-g]', d).forEach((b) => (b.onclick = () => { a[k] = +b.dataset.g; $$('[data-g]', d).forEach((x) => x.setAttribute('aria-pressed', x === b)); const n = Object.keys(a).length, ok = Object.values(a).filter(Boolean).length; out.textContent = n < all.length ? `עניתם על ${n} מתוך ${all.length}.` : ok >= 8 ? `${ok} מתוך ${all.length}. המשיכו לפרויקט הסיום.` : `${ok} מתוך ${all.length}. חזרו רק ליחידות שבהן טעיתם.`; })));
}

/* ---------- transcript ---------- */
function transcript() {
  const t = $('[data-transcript]'); if (!t) return; const id = t.dataset.transcript, L = $$('[data-line]', t);
  L.forEach((e, k) => { e.onclick = () => player.start(id, k); e.onkeydown = (v) => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); player.start(id, k); } }; });
}
document.addEventListener('player', (e) => {
  const { id, i, playing } = e.detail;
  $$('[data-play]').forEach((b) => { const on = b.dataset.play === id && playing; b.dataset.on = on; b.setAttribute('aria-pressed', on); });
  const t = $('[data-transcript]'); if (!t || t.dataset.transcript !== id) return;
  $$('[data-line]', t).forEach((x, k) => x.classList.toggle('on', k === i));
  const el = $$('[data-line]', t)[i]; if (playing && el) { const r = el.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 150) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
});

/* ---------- life of a page ---------- */
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-theme-toggle],[data-search],[data-play],[data-sound],[data-tone]'); if (!t) return;
  if (t.matches('[data-theme-toggle]')) toggleTheme();
  else if (t.matches('[data-search]')) { $('#menu')?.hidePopover?.(); openSearch(); }
  else if (t.matches('[data-play]')) player.start(t.dataset.play);
  else sound(t.dataset.sound || t.dataset.tone, 'page');
});
document.addEventListener('keydown', (e) => { if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !e.target.closest('input,textarea,[contenteditable]'))) { e.preventDefault(); openSearch(); } });
document.addEventListener('progress', paintProgress);
document.addEventListener('change', (e) => { const w = e.target.dataset?.week; if (w) save((P) => { if (e.target.checked) P.weeks[w] = 1; else delete P.weeks[w]; }); });

document.addEventListener('astro:page-load', async () => {
  sky();
  paintTheme(); player.bind(); paintProgress(); lesson(); skipQuiz(); mixed(); transcript();
  const filter = $('[data-filter]'); if (filter) filter.oninput = () => { const k = clean(filter.value); $$('[data-row]').forEach((r) => (r.hidden = !clean(r.textContent).includes(k))); };
  const hero = $('[data-hero]'); if (hero) { const { createHero } = await import('./hero.js'); if (hero.isConnected) mounted.push(createHero(hero)); }
  const tr = $('[data-trainer]'); if (tr) { const [{ createTrainer }, { STEPS }] = await Promise.all([import('./trainer.js'), import('../data/play.js')]); if (tr.isConnected) { const n = +tr.dataset.step, ins = tr.dataset.trainer, t = createTrainer(tr, STEPS[n - 1][ins].ex, ins, n); mounted.push(t); window.__trainer = t; const h = location.hash.match(/^#ex(\d)$/); if (h) { t.pick(+h[1] - 1); tr.scrollIntoView(); } $$('[data-demo-piece]').forEach((b) => (b.onclick = () => { t.pick(2); t.play('demo'); tr.scrollIntoView({ block: 'start' }); })); save((P) => (P.ins = ins)); } }
  const tools = $('[data-tools]'); if (tools) { const { createTools } = await import('./tools.js'); if (tools.isConnected) mounted.push(createTools(tools)); }
  const today = $('[data-today]'); if (today) { const { today: t } = await import('./today.js'); t(today); }
  const lab = $('[data-lab]'); if (lab) { const { createLab } = await import('./lab.js'); if (lab.isConnected) { const l = createLab(lab, lab.dataset.lab ? lab.dataset.lab.split(',') : []); mounted.push(l); window.__lab = l; } }
});
document.addEventListener('astro:before-swap', () => { mounted.forEach((m) => m.destroy()); mounted = []; });
document.addEventListener('astro:after-swap', () => { paintTheme(); if (window.__3d) document.documentElement.classList.add('has3d'); });
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register(url('/sw.js'), { scope: url('/') }).catch(() => {});
