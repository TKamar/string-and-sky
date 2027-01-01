/* Podcast scripts are plain text files: "# title", "> summary", "== chapter", spoken lines,
   and sound examples written as [[spec | label]]. */
import brand from '../data/brand.json';
import AUDIO from '../data/audio.json';

const files = import.meta.glob('../content/episodes/*.txt', { query: '?raw', import: 'default', eager: true });
const ORDER = ['intro', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10', 'u11'];
function parse(id, text) {
  const ep = { id, n: ORDER.indexOf(id), title: '', about: '', lines: [] };
  for (const raw of text.replaceAll('{name}', brand.name).split('\n')) {
    const l = raw.trim(); if (!l) continue;
    if (l.startsWith('# ')) ep.title = l.slice(2);
    else if (l.startsWith('> ')) ep.about = l.slice(2);
    else if (l.startsWith('== ')) ep.lines.push({ h: l.slice(3) });
    else if (l.startsWith('[[')) { const m = l.match(/^\[\[(.+?) \| (.+)\]\]$/); if (!m) throw new Error(`${id}: bad sound line: ${l}`); ep.lines.push({ s: m[1], l: m[2] }); }
    else ep.lines.push({ t: l });
  }
  const words = ep.lines.reduce((a, x) => a + (x.t ? x.t.split(' ').length : 0), 0), snd = ep.lines.filter((x) => x.s).length;
  if (AUDIO[id] && AUDIO[id].c.length === ep.lines.filter((x) => !x.h).length) ep.audio = AUDIO[id]; // recorded, and still matching the script
  ep.minutes = ep.audio ? Math.max(1, Math.round(ep.audio.d / 60)) : Math.max(2, Math.round(words / 125 + snd * 0.085));
  return ep;
}
export const EPISODES = ORDER.map((id) => parse(id, files[`../content/episodes/${id}.txt`]));
