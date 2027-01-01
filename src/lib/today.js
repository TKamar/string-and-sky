/* Builds one short practice session from what the learner has done: warm up, bring back, something new, ear, play. */
import { progress, save } from './progress.js';
import { url } from './site.js';
const day = () => new Date().toDateString();
export function today(root) {
  const S = JSON.parse(root.querySelector('script').textContent), out = root.querySelector('ol'), P = progress(); let ins = P.ins || 'piano';
  const draw = () => {
    root.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === ins)); let n = 1; while (n < 20 && P.done[`play-${ins}-${n}`]) n++;
    const log = Object.entries(P.play || {}).filter(([k]) => k.startsWith(ins)).map(([k, v]) => { const [, s, x] = k.split('-'); return { s: +s, x: +x, ...v }; }), name = (s, x) => S[ins][s - 1][x - 1], link = (s, x) => url(`/play/${ins}/${s}/#ex${x}`);
    const old = log.filter((r) => r.s < n || r.best < 90).sort((a, b) => a.best / 100 + (a.t - Date.now()) / 864e5 / -14 * -1 - (b.best / 100 + (b.t - Date.now()) / 864e5 / -14 * -1))[0], w = Math.max(1, n - 1);
    const L = [[4, 'חימום', name(w, 1), link(w, 1), 'לאט, ובתשומת לב לגוף.'], old ? [6, 'חזרה', name(old.s, old.x), link(old.s, old.x), `בפעם האחרונה: ${old.best}%. נסו קודם מהזיכרון.`] : [6, 'חזרה', name(w, 3), link(w, 3), 'נסו קודם מהזיכרון, ורק אז פתחו את התווים.'], [10, 'חדש', `צעד ${n}: ${S.t[n - 1]}`, url(`/play/${ins}/${n}/`), 'ארבע תיבות בכל פעם. עברו ביניהן, אל תתקעו על אחת.'], [5, 'אוזן', 'זיהוי מרווחים', url('/lab/#ear'), 'גם בלי הכלי, בכל מקום.'], [5, 'חופשי', 'נגנו משהו שאתם אוהבים', url(`/play/${ins}/`), 'בלי לתקן. לסיים בהנאה זה חלק מהאימון.']];
    const T = (P.today?.d === day() && P.today.ins === ins && P.today.t) || {};
    out.innerHTML = L.map(([m, k, t, u, d], i) => `<li class="${T[i] ? 'on' : ''}"><button type="button" class="tick" data-t="${i}" aria-pressed="${!!T[i]}" aria-label="סימון ${k}"></button><div><small>${k}, ${m} דקות</small><b><a href="${u}">${t}</a></b><p>${d}</p></div></li>`).join('');
    out.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { save((Q) => { if (Q.today?.d !== day() || Q.today.ins !== ins) Q.today = { d: day(), ins, t: {} }; const t = Q.today.t; if (t[b.dataset.t]) delete t[b.dataset.t]; else { t[b.dataset.t] = 1; (Q.days ||= {})[new Date().toISOString().slice(0, 10)] = 1; } }); draw(); }));
    const ds = Object.keys(P.days || {}), now = new Date(), wk = [...Array(28)].map((_, i) => { const q = new Date(now); q.setDate(q.getDate() - 27 + i); return q.toISOString().slice(0, 10); }); root.querySelector('.sky28').innerHTML = wk.map((q) => `<i class="${ds.includes(q) ? 'on' : ''}"></i>`).join(''); const c = wk.filter((q) => ds.includes(q)).length; root.querySelector('.skyn').textContent = c ? `${c} ימי אימון בארבעת השבועות האחרונים. גם יום מנוחה הוא חלק מהקצב.` : 'כל יום אימון מדליק כאן כוכב. יום בלי אימון לא מכבה דבר.';
  };
  root.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = () => { ins = b.dataset.pick; save((Q) => (Q.ins = ins)); draw(); })); draw();
}
