/* One drawing rule for the whole site: two bodies circle one centre, p turns against q,
   and a line joins them at every step. A simple ratio closes into a clean figure. */
export const TAU = Math.PI * 2;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

export function lines(p, q, { R = 48, r = null, n = null, phase = 0 } = {}) {
  const d = gcd(p, q); p /= d; q /= d;
  const inner = r ?? R * (p === q ? 0.62 : 0.56);
  const steps = n ?? Math.min(220, Math.max(72, 30 * Math.max(p, q)));
  const out = [];
  for (let i = 0; i < steps; i++) {
    const t = i / steps, a = TAU * p * t, b = TAU * q * t + phase + (p === q ? 1.15 : 0);
    out.push([R * Math.sin(a), -R * Math.cos(a), inner * Math.sin(b), -inner * Math.cos(b)]);
  }
  return out;
}

export const path = (p, q, o) =>
  lines(p, q, o).map((l) => `M${l[0].toFixed(1)} ${l[1].toFixed(1)}L${l[2].toFixed(1)} ${l[3].toFixed(1)}`).join('');
