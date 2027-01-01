/* Static figures, drawn at build time. Text is centred so that Hebrew needs no side logic. */
const t = (x, y, s, c = '', size = 18, a = 'middle') => `<text x="${x}" y="${y}" direction="${/[א-ת]/.test(s) ? 'rtl' : 'ltr'}" text-anchor="${a}" font-size="${size}" class="${c}">${s}</text>`;
const wrap = (w, h, label, body) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" direction="ltr">${body}</svg>`;
const N = ['דו', 'רה', 'מי', 'פה', 'סול', 'לה', 'סי', 'דו'], L = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'], SEMI = [0, 2, 4, 5, 7, 9, 11, 12];
const ALL = ['דו', '', 'רה', '', 'מי', 'פה', '', 'סול', '', 'לה', '', 'סי'];

function piano() {
  let b = '';
  for (let i = 0; i < 8; i++) b += `<rect x="${4 + i * 64}" y="4" width="64" height="190" rx="4" class="key${i % 7 ? '' : ' home'}"/>` + t(36 + i * 64, 148, SEMI[i], 'num', 24) + t(36 + i * 64, 171, N[i], 'onkey', 20) + t(36 + i * 64, 190, L[i], 'onkey dim', 17);
  [[1, 1], [2, 3], [4, 6], [5, 8], [6, 10]].forEach(([x, s]) => (b += `<rect x="${4 + x * 64 - 20}" y="4" width="40" height="116" rx="3" class="black"/>` + t(4 + x * 64, 106, s, 'onblack', 20)));
  return wrap(520, 198, 'אוקטבה אחת בפסנתר. המספרים סופרים חצאי טונים מאפס עד שתים עשרה', b);
}
function neck() {
  const open = [4, 11, 7, 2, 9, 4], x = (f) => (f ? 62 + (f - 0.5) * 38 : 30), y = (s) => 22 + s * 30;
  let b = `<rect x="62" y="10" width="456" height="174" class="wood"/>`;
  for (let f = 0; f <= 12; f++) b += `<line x1="${62 + f * 38}" x2="${62 + f * 38}" y1="10" y2="184" class="fret" stroke-width="${f ? 2 : 6}"/>` + t(x(f), 206, f || 'פתוח', 'dimt', 18);
  for (let s = 0; s < 6; s++) { b += `<line x1="62" x2="518" y1="${y(s)}" y2="${y(s)}" class="string" stroke-width="${1 + s * 0.5}"/>`; for (let f = 0; f <= 12; f++) { const n = (open[s] + f) % 12; if (ALL[n]) b += `<rect x="${x(f) - 18}" y="${y(s) - 12}" width="36" height="24" rx="11" class="pill${n ? '' : ' home'}"/>` + t(x(f), y(s) + 6, ALL[n], 'onkey', 17); } }
  return wrap(522, 212, 'צוואר הגיטרה מסריג אפס עד שתים עשרה, עם שמות שבעת הצלילים', b);
}
const CLEF = 'M0 11C-14 11 -16 -10 0 -12C18 -14 24 12 4 19C-18 26 -34 4 -20 -16C-10 -30 8 -42 8 -62C8 -80 -6 -78 -8 -60C-10 -36 6 30 8 50C9 66 -10 66 -10 54';
function staff() {
  const y = (p) => 118 - p * 9; let b = '';
  for (let i = 0; i < 5; i++) b += `<line x1="6" x2="514" y1="${y(i * 2 + 2)}" y2="${y(i * 2 + 2)}" class="ln"/>`;
  b += `<path d="${CLEF}" transform="translate(40 ${y(4)}) scale(.82)" class="clef"/>`;
  for (let i = 0; i < 8; i++) { const x = 104 + i * 55; if (!i) b += `<line x1="${x - 16}" x2="${x + 16}" y1="${y(0)}" y2="${y(0)}" class="ln"/>`; b += `<ellipse cx="${x}" cy="${y(i)}" rx="10" ry="7.5" transform="rotate(-18 ${x} ${y(i)})" class="note"/><line x1="${i < 6 ? x + 9 : x - 9}" x2="${i < 6 ? x + 9 : x - 9}" y1="${y(i) + (i < 6 ? -3 : 3)}" y2="${y(i) + (i < 6 ? -52 : 52)}" class="stem"/>` + t(x, 168, N[i], '', 20) + t(x, 189, L[i], 'dimt', 18); }
  return wrap(520, 194, 'שמונה תווים מדו עד דו במפתח סול', b);
}
function chords() {
  const C = [['C', 'דו מז׳ור', [0, 4, 7], 'x32010'], ['G', 'סול מז׳ור', [7, 11, 2], '320003'], ['Am', 'לה מינור', [9, 0, 4], 'x02210'], ['Em', 'מי מינור', [4, 7, 11], '022000']];
  let b = '';
  C.forEach(([n, h, k, fr], i) => {
    const X = (i % 2) * 262 + 4, Y = Math.floor(i / 2) * 176 + 4, w = 17;
    b += t(X + 62, Y + 18, n, 'big', 24) + t(X + 62, Y + 41, h, '', 19);
    [0, 2, 4, 5, 7, 9, 11].forEach((s, j) => (b += `<rect x="${X + 3 + j * w}" y="${Y + 50}" width="${w}" height="74" class="key${k.includes(s) ? ' on' : ''}"/>`));
    [[1, 1], [2, 3], [4, 6], [5, 8], [6, 10]].forEach(([j, s]) => (b += `<rect x="${X + 3 + j * w - 5}" y="${Y + 50}" width="10" height="44" class="black"/>`));
    const gx = X + 150, gy = Y + 34, sw = 17, fh = 24;
    for (let s = 0; s < 6; s++) { const c = fr[s], x = gx + s * sw; b += `<line x1="${x}" x2="${x}" y1="${gy}" y2="${gy + fh * 4}" class="ln"/>`; b += +c ? `<circle cx="${x}" cy="${gy + (+c - 0.5) * fh}" r="7.5" class="finger"/>` : t(x, gy - 7, c === 'x' ? '×' : '○', '', 17); }
    for (let f = 0; f <= 4; f++) b += `<line x1="${gx}" x2="${gx + sw * 5}" y1="${gy + f * fh}" y2="${gy + f * fh}" class="ln" stroke-width="${f ? 1.5 : 5}"/>`;
  });
  return wrap(520, 346, 'ארבעה אקורדים בפסנתר ובגיטרה: דו מזור, סול מזור, לה מינור ומי מינור', b);
}
function ear() {
  const F = [110, 220, 440, 880], x1 = (f) => 30 + (f / 880) * 460, x2 = (i) => 88 + i * 134; let b = '';
  b += t(260, 20, 'בהרץ', 'big', 19) + t(260, 202, 'באוזן', 'big', 19) + `<line x1="30" x2="490" y1="56" y2="56" class="ln"/><line x1="30" x2="490" y1="150" y2="150" class="ln"/>`;
  F.forEach((f, i) => (b += `<line x1="${x1(f)}" y1="56" x2="${x2(i)}" y2="150" class="link"/><circle cx="${x1(f)}" cy="56" r="7" class="finger"/><circle cx="${x2(i)}" cy="150" r="7" class="finger"/>` + t(x1(f), 42, f, '', 18)));
  for (let i = 0; i < 3; i++) b += t((x2(i) + x2(i + 1)) / 2, 173, 'אוקטבה', 'dimt', 18);
  return wrap(520, 210, 'ארבעה צלילי לה. בהרץ המרחק גדל, ובאוזן המרחקים שווים', b);
}
function modes() {
  let b = '';
  for (let n = 1; n <= 6; n++) { const Y = 30 + (n - 1) * 50; let d = '', e = ''; for (let i = 0; i <= 100; i++) { const x = 96 + i * 3.3, a = Math.sin((Math.PI * n * i) / 100) * 17; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(Y - a).toFixed(1)}`; e += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(Y + a).toFixed(1)}`; } b += `<path d="${e}" class="ghost"/><path d="${d}" class="wave"/><circle cx="96" cy="${Y}" r="4" class="finger"/><circle cx="426" cy="${Y}" r="4" class="finger"/>` + t(46, Y + 6, n, 'num', 20) + t(474, Y + 5, `${110 * n}`, '', 20); }
  return wrap(520, 306, 'שש צורות התנודה הראשונות של מיתר, מ־110 עד 660 הרץ', b);
}
function tuning() {
  const D = [['סקונדה קטנה', 16, 15], ['סקונדה גדולה', 9, 8], ['טרצה קטנה', 6, 5], ['טרצה גדולה', 5, 4], ['קוורטה', 4, 3], ['טריטון', 45, 32], ['קווינטה', 3, 2], ['סקסטה קטנה', 8, 5], ['סקסטה גדולה', 5, 3], ['ספטימה קטנה', 16, 9], ['ספטימה גדולה', 15, 8], ['אוקטבה', 2, 1]];
  let b = `<line x1="310" x2="310" y1="26" y2="392" class="ln"/>` + t(222, 16, 'צר מהטהור', 'dimt', 18) + t(404, 16, 'רחב מהטהור', 'dimt', 18);
  D.forEach(([n, p, q], i) => { const c = (i + 1) * 100 - 1200 * Math.log2(p / q), v = Math.round(c * 10) / 10, y = 30 + i * 30, w = Math.abs(c) * 7; b += `<rect x="${c < 0 ? 310 - w : 310}" y="${y + 4}" width="${Math.max(2, w)}" height="18" class="${Math.abs(c) < 5 ? 'bar' : 'bar hi'}"/>` + t(62, y + 19, n, '', 18) + t(310 + (c < 0 ? -1 : 1) * (w + 26), y + 18, `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`, '', 17); });
  return wrap(520, 396, 'הסטייה של כל מרווח בכוונון שווה מהיחס הטהור, בסנטים', b);
}
function spectrum() {
  const lo = Math.log2(1e-15), hi = Math.log2(1e15), x = (f) => 20 + ((Math.log2(f) - lo) / (hi - lo)) * 480;
  // the further right a mark is, the higher its label: no line ever crosses a label
  const P = [[7.7e-6, 'הקפה של כוכב לכת'], [0.1, 'נשימה איטית'], [7.83, 'תהודת שומאן'], [100, 'גל הכבידה מ־2015'], [6e14, 'אור של מימן']], ax = 190;
  let b = `<line x1="20" x2="500" y1="${ax}" y2="${ax}" class="ln" stroke-width="3"/><rect x="${x(20)}" y="${ax - 14}" width="${x(20000) - x(20)}" height="28" class="bar hi"/>` + t(x(630), ax + 40, 'מה שהאוזן שומעת', 'big', 19) + `<circle cx="${x(1.8e-15)}" cy="${ax}" r="6" class="finger"/>` + t(76, ax + 40, 'צביר פרסאוס', '', 18);
  P.forEach(([f, n], i) => { const X = x(f), y = 148 - i * 30; b += `<line x1="${X}" x2="${X}" y1="${y - 14}" y2="${ax}" class="link"/><circle cx="${X}" cy="${ax}" r="6" class="finger"/>` + t(X - 7, y, n, '', 18, 'start'); });
  return wrap(520, 240, 'תדרים ביקום בסולם לוגריתמי, ותחום השמיעה בתוכם', b);
}
export const FIGS = {
  piano: { title: 'שבעה קלידים לבנים, חמישה שחורים, ואז הכול חוזר', note: 'המספרים סופרים חצאי טונים מדו', svg: piano },
  neck: { title: 'כל סריג מעלה חצי טון, ובסריג 12 השמות חוזרים', note: 'המיתר הדק למעלה, כמו בטאב', svg: neck },
  staff: { title: 'ככל שהתו גבוה יותר בדף, הצליל גבוה יותר', note: 'אוקטבה אחת במפתח סול, מדו האמצעי', svg: staff },
  chords: { title: 'ארבעה אקורדים ראשונים בפסנתר ובגיטרה', note: 'בגיטרה המיתר העבה משמאל. עיגול ריק הוא מיתר פתוח, ואיקס הוא מיתר שלא מנגנים', svg: chords },
  ear: { title: 'בהרץ הקפיצות גדלות, באוזן הן שוות', note: 'ארבעה צלילי לה: 110, 220, 440 ו־880 הרץ', svg: ear },
  modes: { title: 'מיתר אחד משמיע בבת אחת את 110 הרץ ואת כל הכפולות שלו', note: 'משמאל מספר הצליל, מימין התדר בהרץ. חישוב לפי מיתר אידיאלי', svg: modes },
  tuning: { title: 'בכוונון שווה הקווינטה כמעט טהורה והטרצות סוטות', note: 'הסטייה מהיחס הטהור, בסנטים. 100 סנט הם חצי טון', svg: tuning },
  spectrum: { title: 'האוזן שומעת כ־10 אוקטבות מתוך כמעט 100', note: 'מהאיטי משמאל למהיר מימין, בסולם לוגריתמי. ערכים מקורבים', svg: spectrum },
};
