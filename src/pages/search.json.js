import { getCollection } from 'astro:content';
import { label } from '../lib/site.js';
import { EPISODES } from '../lib/episodes.js';
import G from '../data/glossary.json';
import { STEPS } from '../data/play.js';
const plain = (s) => s.replace(/<Check q=\{`(.+?)`\}>/g, '$1 ').replace(/<Formula[^>]*\/>|<Fig[^>]*\/>|<Lab[^>]*\/>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\]\([^)]+\)/g, '').replace(/[*#|[\]`]|---+/g, ' ').replace(/\s+/g, ' ').trim();
export async function GET() {
  const L = (await getCollection('lessons')).sort((a, b) => a.data.order - b.data.order);
  const out = L.flatMap((l) => l.body.split(/^## /m).map((s, i) => { const [h, ...r] = s.split('\n'); return i ? { t: `${label(l.data)}: ${h}`, b: plain(r.join('\n')), u: `/learn/${l.data.id}/` } : { t: `${label(l.data)}: ${l.data.title}`, b: `${l.data.simple} ${plain(s)}`, u: `/learn/${l.data.id}/` }; }));
  STEPS.forEach((s) => [['piano', 'פסנתר'], ['guitar', 'גיטרה']].forEach(([i, h]) => out.push({ t: `${h}, צעד ${s.n}: ${s.title}`, b: [s.big, s.idea, ...s[i].how, ...s[i].ex.map((e) => e.t)].join(' '), u: `/play/${i}/${s.n}/` })));
  out.push({ t: 'טיונר ומטרונום', b: 'כיוון גיטרה, מטרונום, קצב, טמפו', u: '/tools/' });
  G.forEach((g) => out.push({ t: `מילון: ${g.t}`, b: `${g.d} ${(g.a || []).join(' ')}`, u: '/glossary/' }));
  EPISODES.forEach((e) => out.push({ t: `פודקאסט: ${e.title}`, b: e.lines.filter((x) => x.t).map((x) => x.t).join(' '), u: `/podcast/${e.id}/` }));
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json' } });
}
