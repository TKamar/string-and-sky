/* Checks every exercise of the playing track: bar lengths, ranges, fingerings, reach. */
import { STEPS } from '../src/data/play.js'; import { parse } from '../src/lib/score.js'; import { SHAPES, shapeNotes } from '../src/data/chords.js';
let bad = 0, n = 0; const say = (w, m) => { bad++; console.log('BAD', w, m); };
for (const [k, c] of Object.entries(SHAPES)) { if (c.s.length !== 6 || c.f.length !== 6) say(k, 'shape length'); [...c.s].forEach((x, i) => { if ((x === 'x') !== (c.f[i] === 'x') || (x === '0') !== (c.f[i] === '0')) say(k, 'fingers do not match frets'); }); }
for (const s of STEPS) for (const ins of ['piano', 'guitar']) {
  if (s[ins].ex.length !== 3) say(`${s.n} ${ins}`, 'needs three exercises');
  s[ins].ex.forEach((ex, i) => {
    const w = `${s.n} ${ins} ${i + 1}`; n++; let p; try { p = parse(ex); } catch (e) { return say(w, e.message); }
    p.lens.forEach((l) => { if (Math.abs(l / p.meter - Math.round(l / p.meter)) > 1e-6) say(w, `length ${l} does not fill bars of ${p.meter}`); });
    if (Math.max(...p.lens) - Math.min(...p.lens) > 1e-6) say(w, `hands differ: ${p.lens}`);
    for (const part of p.parts) for (const e of part.ev) { const b = Math.floor(e.at / p.meter + 1e-6), z = (e.at + e.d) / p.meter; if (z > b + 1 + 1e-6) say(w, `note at ${e.at} crosses a bar line`); }
    for (const e of p.notes) {
      if (ins === 'piano') {
        if (e.m.some((m) => m < 36 || m > 84)) say(w, `range ${e.raw}`); if (e.fi.length !== e.m.length) say(w, `fingers ${e.raw} ${e.fi}`);
        if (Math.max(...e.m) - Math.min(...e.m) > 12) say(w, `reach ${e.raw}`); if (e.fi.some((f) => !(f >= 1 && f <= 5))) say(w, `finger ${e.fi}`);
        for (let j = 1; j < e.m.length; j++) { const up = e.hand === 'r' ? e.fi[j] > e.fi[j - 1] : e.fi[j] < e.fi[j - 1]; if (!up || e.m[j] <= e.m[j - 1]) say(w, `chord order ${e.raw}/${e.fi.join('')}`); }
      } else {
        if (e.pos.some((q) => q.st < 1 || q.st > 6 || q.fr < 0 || q.fr > 12)) say(w, `position ${e.raw}`); const fr = e.pos.filter((q) => q.fr).map((q) => q.fr); if (fr.length && Math.max(...fr) - Math.min(...fr) > 3) say(w, `stretch ${e.raw}`); if (new Set(e.pos.map((q) => q.st)).size !== e.pos.length) say(w, `string twice ${e.raw}`);
      }
    }
  });
}
console.log(`${n} exercises checked, ${bad} problems`); process.exit(bad ? 1 : 0);
