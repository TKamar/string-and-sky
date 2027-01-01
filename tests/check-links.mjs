/* Every internal link, image and anchor in the built site must exist. Run after "npm run build". */
import fs from 'node:fs'; import path from 'node:path';
import brand from '../src/data/brand.json' with { type: 'json' };
const base = `/${brand.repo}`, root = 'dist', bad = [], pages = {};
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const html = walk(root).filter((f) => f.endsWith('.html'));
for (const f of html) pages[f] = fs.readFileSync(f, 'utf8');
const ids = (f) => new Set([...(pages[f] || '').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const STATIONS = new Set(['four', 'keys', 'count', 'numbers', 'overtones', 'intervals', 'modes', 'rhythm', 'resonance', 'universe', 'kepler', 'blind', 'ear', 'breath', 'cards']);
let n = 0;
for (const f of html) for (const [, raw] of pages[f].matchAll(/\s(?:href|src|poster)="([^"]+)"/g)) {
  if (/^(https?:|mailto:|data:)/.test(raw) || raw === '#') continue; n++;
  const [p, hash] = decodeURI(raw.replace(/&amp;/g, '&')).split('#');
  let target = f;
  if (p) { if (!p.startsWith(base + '/') && p !== base) { bad.push(`${f}: ${raw} is outside ${base}`); continue; } target = path.join(root, p.slice(base.length)); if (target.endsWith('/') || !path.extname(target)) target = path.join(target, 'index.html'); if (!fs.existsSync(target)) { bad.push(`${f}: ${raw}`); continue; } }
  if (hash && !ids(target).has(hash) && !(target.endsWith('lab/index.html') && STATIONS.has(hash))) bad.push(`${f}: no anchor ${raw}`);
}
console.log(`${html.length} pages, ${n} internal links, ${bad.length} broken`);
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
