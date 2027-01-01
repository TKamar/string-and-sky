/* Turns the short notation of src/data/play.js into timed notes.
   Each event: { at, d, m: [midi], fi: [finger], hand: 'r'|'l'|'g', pos: [{st, fr, fi}], chord, up } */
import { OPEN, SHAPES, shapeNotes } from '../data/chords.js';

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const NAMES = ['דו', 'דו♯', 'רה', 'מי♭', 'מי', 'פה', 'פה♯', 'סול', 'סול♯', 'לה', 'סי♭', 'סי'];
export const pitch = (s) => { const m = s.match(/^([A-G])([#b]?)(\d)$/); if (!m) throw new Error(`bad pitch ${s}`); return 12 * (+m[3] + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const beats = (b) => (b === undefined ? 1 : b === 'tri' ? 1 / 3 : b === 'tri2' ? 2 / 3 : +b);

function voice(str, hand) {
  let at = 0; const out = [];
  for (const tok of (str || '').trim().split(/\s+/).filter(Boolean)) {
    const [head, fi = ''] = tok.split('/'), [body, b] = head.split(':'), d = beats(b), e = { at, d, hand, raw: body, dur: b ?? '1' };
    if (!(d > 0)) throw new Error(`bad length in ${tok}`);
    at += d; if (body === 'R') { out.push({ ...e, rest: true, m: [] }); continue; }
    if (hand !== 'g') { e.m = body.split('+').map(pitch); e.fi = [...fi].map(Number); }
    else if (/[*^]$/.test(body)) { const n = body.slice(0, -1), up = body.endsWith('^'); if (!SHAPES[n]) throw new Error(`no chord ${n}`); let p = shapeNotes(n); if (up) p = p.filter((x) => x.st <= 3); e.chord = n; e.up = up; e.pos = p; e.m = p.map((x) => x.m); }
    else { e.pos = body.split('+').map((x, i) => { const [st, fr] = x.split('.').map(Number); return { st, fr, m: OPEN[st - 1] + fr, fi: fr ? +(fi[i] ?? '') || null : 0 }; }); e.m = e.pos.map((x) => x.m); }
    out.push(e);
  }
  return { ev: out, len: at };
}
export function parse(ex) {
  const meter = ex.meter || 4, parts = ex.g ? [voice(ex.g, 'g'), ...(ex.g2 ? [voice(ex.g2, 'g')] : [])] : [ex.rh && voice(ex.rh, 'r'), ex.lh && voice(ex.lh, 'l')].filter(Boolean);
  const len = Math.max(...parts.map((p) => p.len)), notes = parts.flatMap((p) => p.ev).filter((e) => !e.rest).sort((a, b) => a.at - b.at || (a.hand < b.hand ? 1 : -1));
  return { meter, len, bars: Math.round(len / meter), notes, parts, lens: parts.map((p) => p.len) };
}
