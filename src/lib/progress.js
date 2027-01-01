/* Everything a learner does is kept in this browser only. */
const KEY = 'same-ratio';
const empty = () => ({ done: {}, tick: {}, check: {}, weeks: {}, ep: {}, last: null });
let P = empty();
try { P = { ...P, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
export const progress = () => P;
export function save(fn) {
  fn(P);
  try { localStorage.setItem(KEY, JSON.stringify(P)); } catch {}
  document.dispatchEvent(new Event('progress'));
}
