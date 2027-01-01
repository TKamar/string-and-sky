/* Guitar shapes, thick string first. f: fingers (0 open, x muted). p: piano voicing for the same name. */
export const SHAPES = {
  Em: { s: '022000', f: '023000', he: 'מי מינור' }, Am: { s: 'x02210', f: 'x02310', he: 'לה מינור' }, E: { s: '022100', f: '023100', he: 'מי מז׳ור' },
  C: { s: 'x32010', f: 'x32010', he: 'דו מז׳ור' }, G: { s: '320003', f: '210003', he: 'סול מז׳ור' }, D: { s: 'xx0232', f: 'xx0132', he: 'רה מז׳ור' },
  Dm: { s: 'xx0231', f: 'xx0231', he: 'רה מינור' }, A: { s: 'x02220', f: 'x01230', he: 'לה מז׳ור' }, Fmaj7: { s: 'xx3210', f: 'xx3210', he: 'פה עם ספטימה גדולה' },
  F: { s: '133211', f: '134211', he: 'פה מז׳ור, בארֶה' }, G7: { s: '320001', f: '320001', he: 'סול עם ספטימה' }, A7: { s: 'x02020', f: 'x02030', he: 'לה עם ספטימה' },
  D7: { s: 'xx0212', f: 'xx0213', he: 'רה עם ספטימה' }, E7: { s: '020100', f: '020100', he: 'מי עם ספטימה' }, Bm: { s: 'x24432', f: 'x13421', he: 'סי מינור, בארֶה' },
};
export const OPEN = [64, 59, 55, 50, 45, 40]; // string 1 is the thin one
export const shapeNotes = (n) => SHAPES[n].s.split('').map((c, i) => (c === 'x' ? null : { st: 6 - i, fr: +c, m: OPEN[5 - i] + +c, fi: SHAPES[n].f[i] })).filter(Boolean);
