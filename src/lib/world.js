/* The sky behind the site: one yellow string that plucks, splits, closes into an orbit,
   stretches over a piano and a guitar, and finally runs through all the lessons as planets.
   One canvas lives across pages, so moving between pages is a flight and not a cut. */
import { WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, Group, Mesh, MeshToonMaterial, MeshBasicMaterial, DataTexture, RedFormat, NearestFilter, DirectionalLight, HemisphereLight, BufferGeometry, BufferAttribute, Points, PointsMaterial, CanvasTexture, SphereGeometry, BoxGeometry, CylinderGeometry, TorusGeometry, CircleGeometry, Shape, ExtrudeGeometry, Vector3, Vector2, Raycaster, DoubleSide } from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

const TAU = Math.PI * 2, BLUE = 0x1d33c9, SUN = 0xffd02e, INK = 0x10143a, PALE = 0x9fb0ff, WHITE = 0xffffff, DEEP = 0x16289f;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => t * t * (3 - 2 * t), span = (x, a, b) => clamp((x - a) / (b - a)), V = (x, y, z) => new Vector3(x, y, z);

export function createWorld(cv, planets, { calm = false, onPlanet, onTouch } = {}) {
  const gl = new WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); gl.setClearColor(BLUE);
  const sc = new Scene(); sc.fog = new Fog(BLUE, 30, 120); const cam = new PerspectiveCamera(42, 1, 0.1, 260);
  const steps = new DataTexture(new Uint8Array([120, 190, 255]), 3, 1, RedFormat); steps.minFilter = steps.magFilter = NearestFilter; steps.needsUpdate = true;
  const toon = (c, o = {}) => new MeshToonMaterial({ color: c, gradientMap: steps, ...o }), flat = (c, o = {}) => new MeshBasicMaterial({ color: c, ...o });
  const sun = new DirectionalLight(0xffffff, 2.4); sun.position.set(4, 7, 8); sc.add(sun, new HemisphereLight(0xffffff, 0x5566ff, 1.5));
  let W = 1, H = 1, wide = true, T = 0, dpr = 1; const lineMats = [];
  const fat = (c, w = 2) => { const m = new LineMaterial({ color: c, linewidth: w, fog: true }); lineMats.push(m); return m; };

  /* stars */
  { const n = 1100, p = new Float32Array(n * 3); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < n; i++) { p[i * 3] = (r() - 0.5) * 130; p[i * 3 + 1] = (r() - 0.5) * 110; p[i * 3 + 2] = 20 - r() * 230; }
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill(); const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(p, 3)); sc.add(new Points(geo, new PointsMaterial({ map: new CanvasTexture(c), size: 0.17, transparent: true, opacity: 0.75, depthWrite: false }))); }

  /* a tube whose centre line is recomputed on every frame */
  function tube(N, r, mat) {
    const R = 7, pos = new Float32Array((N + 1) * (R + 1) * 3), nor = new Float32Array(pos.length), ix = []; for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(pos, 3)); geo.setAttribute('normal', new BufferAttribute(nor, 3)); geo.setIndex(ix); const m = new Mesh(geo, mat); m.frustumCulled = false; const P = Array.from({ length: N + 1 }, () => V(0, 0, 0)), t = V(0, 0, 0), n = V(0, 1, 0), b = V(0, 0, 0);
    m.shape = (f, rad = r) => { for (let i = 0; i <= N; i++) f(i / N, P[i]); n.set(0.1, 1, 0.1); for (let i = 0; i <= N; i++) { t.copy(P[Math.min(N, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); n.addScaledVector(t, -n.dot(t)).normalize(); b.crossVectors(t, n); for (let j = 0; j <= R; j++) { const a = (j / R) * TAU, c = Math.cos(a), s = Math.sin(a), k = (i * (R + 1) + j) * 3; for (const [q, d] of [[0, 'x'], [1, 'y'], [2, 'z']]) { nor[k + q] = n[d] * c + b[d] * s; pos[k + q] = P[i][d] + nor[k + q] * rad; } } } geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; };
    return m;
  }

  /* string figure: two bodies, two circles at different depths, a thread between them */
  function figure(p, q, n, R, r, dz, mat) { const a = new Float32Array(n * 6), ph = p === q ? 1.15 : 0; for (let i = 0; i < n; i++) { const t = (i / n) * TAU; a.set([R * Math.sin(p * t), R * Math.cos(p * t), -dz, r * Math.sin(q * t + ph), r * Math.cos(q * t + ph), dz], i * 6); } const g = new LineSegmentsGeometry(); g.setPositions(a); const l = new LineSegments2(g, mat); l.frustumCulled = false; return l; }

  /* ---------- the string and its harmonics ---------- */
  const string = tube(420, 0.075, toon(SUN)); sc.add(string); const harm = (string.sp = -1, [2, 3, 4, 5]).map((n) => { const m = tube(120, 0.05, toon(n % 2 ? WHITE : PALE)); m.n = n; sc.add(m); return m; });
  let reach = planets.length - 1, amp = 0.5, pluckAt = 0.5, hAmp = [0, 0, 0, 0, 0].map(() => 0.6);

  /* ---------- the orbit ---------- */
  const orbit = new Group(); sc.add(orbit); const MAXL = 540, oGeo = new LineSegmentsGeometry(); oGeo.setPositions(new Float32Array(MAXL * 6)); const oLines = new LineSegments2(oGeo, fat(SUN, 1.6)); oLines.frustumCulled = false; const OR = 3.5, Or = 1.95, OZ = 1.05;
  const inner = new Mesh(new TorusGeometry(Or, 0.035, 8, 90), toon(WHITE)); inner.position.z = OZ; const A = new Mesh(new SphereGeometry(0.3, 24, 18), toon(SUN)), B = new Mesh(new SphereGeometry(0.22, 24, 18), toon(WHITE)); orbit.add(oLines, inner, A, B); let orb = null;

  /* ---------- instruments ---------- */
  const keys = [], strs = [], lid = new Group();
  const piano = new Group(); {
    const s = new Shape(); s.moveTo(-2, 0); s.lineTo(2, 0); s.lineTo(2, 1.5); s.bezierCurveTo(2, 2.9, 0.75, 2.5, 0.45, 3.7); s.bezierCurveTo(0.25, 4.7, -0.5, 5, -1.1, 5); s.bezierCurveTo(-1.8, 5, -2, 4.6, -2, 4); s.lineTo(-2, 0);
    const ex = (d, m) => { const g = new Mesh(new ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 20 }), m); g.rotation.x = -Math.PI / 2; return g; };
    piano.add(ex(0.55, toon(INK))); const plate = ex(0.02, toon(SUN)); plate.scale.set(0.93, 0.93, 1); plate.position.set(0, 0.56, -0.12); piano.add(plate); const top = ex(0.05, toon(INK, { side: DoubleSide })); top.position.x = 2; lid.add(top); lid.position.set(-2, 0.66, 0); lid.rotation.z = 0.62; piano.add(lid);
    const sl = []; for (let i = 0; i < 17; i++) { const x = -1.72 + i * 0.205, z = x < 0.2 ? -4.35 + Math.max(0, x + 0.6) * 0.5 : -3.5 + (x - 0.3) * 1.15; sl.push(x, 0.66, -0.45, x * 0.96 - 0.05, 0.66, z); } const sg = new LineSegmentsGeometry(); sg.setPositions(sl); piano.add(new LineSegments2(sg, fat(INK, 1.5)));
    const bed = new Mesh(new BoxGeometry(4.08, 0.26, 1.05), toon(INK)); bed.position.set(0, 0.02, 0.52); piano.add(bed); for (const x of [-1.95, 1.95]) { const c = new Mesh(new BoxGeometry(0.2, 0.34, 1.05), toon(INK)); c.position.set(x, 0.32, 0.52); piano.add(c); } const felt = new Mesh(new BoxGeometry(3.7, 0.05, 0.05), toon(0xe5484d)); felt.position.set(0, 0.34, 0.06); piano.add(felt);
    const w = 3.66 / 15; let i = 0; for (let m = 48; m <= 72; m++) { const bl = [1, 3, 6, 8, 10].includes(m % 12), k = new Mesh(new BoxGeometry(bl ? w * 0.56 : w * 0.93, 0.14, bl ? 0.56 : 0.9), toon(bl ? INK : WHITE)); k.position.set(-1.83 + w * (bl ? i : i + 0.5), bl ? 0.33 : 0.24, bl ? 0.36 : 0.54); k.userData = { m, ins: 'p', y: k.position.y, d: 0 }; if (!bl) i++; keys.push(k); piano.add(k); }
    for (const [x, z] of [[-1.7, -0.3], [1.7, -0.3], [-0.9, -4.2]]) { const l = new Mesh(new CylinderGeometry(0.12, 0.07, 1.9, 10), toon(INK)); l.position.set(x, -0.98, z); piano.add(l); }
  }
  const guitar = new Group(); {
    const s = new Shape(), h = [[0, -2.1], [1.15, -2.15, 1.75, -1.5, 1.72, -0.75], [1.7, -0.1, 1.05, -0.05, 1.05, 0.45], [1.05, 0.9, 1.36, 0.95, 1.34, 1.45], [1.3, 2, 0.8, 2.1, 0, 2.05]]; s.moveTo(...h[0]); h.slice(1).forEach((c) => s.bezierCurveTo(...c)); s.bezierCurveTo(-0.8, 2.1, -1.3, 2, -1.34, 1.45); s.bezierCurveTo(-1.36, 0.95, -1.05, 0.9, -1.05, 0.45); s.bezierCurveTo(-1.05, -0.05, -1.7, -0.1, -1.72, -0.75); s.bezierCurveTo(-1.75, -1.5, -1.15, -2.15, 0, -2.1);
    const ex = (d, m, z) => { const g = new Mesh(new ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 22 }), m); g.position.z = z; guitar.add(g); return g; }; ex(0.7, toon(INK), -0.75); ex(0.03, toon(SUN), 0);
    const at = (g, m, x, y, z) => { const q = new Mesh(g, m); q.position.set(x, y, z); guitar.add(q); return q; }; at(new CircleGeometry(0.47, 40), flat(INK), 0, 0.55, 0.09); at(new TorusGeometry(0.56, 0.035, 8, 48), toon(WHITE), 0, 0.55, 0.09); at(new BoxGeometry(1.25, 0.17, 0.12), toon(INK), 0, -0.95, 0.13); at(new BoxGeometry(0.9, 0.035, 0.05), flat(WHITE), 0, -0.9, 0.21);
    at(new BoxGeometry(0.46, 3.7, 0.16), toon(INK), 0, 3, 0.1); for (let f = 0; f <= 13; f++) at(new BoxGeometry(0.46, f ? 0.022 : 0.05, 0.03), flat(f ? PALE : WHITE), 0, -0.9 + 5.72 * 2 ** (-f / 12), 0.19); for (const f of [3, 5, 7, 9]) at(new CircleGeometry(0.05, 16), flat(SUN), 0, -0.9 + 5.72 * (2 ** (-f / 12) + 2 ** (-(f - 1) / 12)) / 2, 0.185);
    at(new BoxGeometry(0.62, 1, 0.14), toon(INK), 0, 5.35, 0.06); for (const x of [-1, 1]) for (let i = 0; i < 3; i++) at(new SphereGeometry(0.085, 12, 10), toon(WHITE), x * 0.42, 5.02 + i * 0.3, 0.06);
    [40, 45, 50, 55, 59, 64].forEach((m, i) => { const x = -0.18 + i * 0.072, g = at(new CylinderGeometry(0.017 - i * 0.0018, 0.017 - i * 0.0018, 5.9, 6), flat(WHITE), x, 2.02, 0.235); g.userData = { x, d: 0 }; const hitb = at(new BoxGeometry(0.1, 5.9, 0.3), flat(WHITE, { visible: false }), x * 1.25, 2.02, 0.25); hitb.userData = { m, ins: 'g', s: g }; strs.push(hitb); });
  }
  const IZ = -62; piano.position.set(0, 0, IZ); guitar.position.set(0, 0, IZ); sc.add(piano, guitar);

  /* ---------- lesson planets on a spiral ---------- */
  const PC = V(0, 0, -150), ppos = (i) => { const a = i * 0.72 + 0.4, r = 5.5 + i * 1.35; return V(Math.cos(a) * r, -5.5 + i * 0.75, Math.sin(a) * r * 0.8).add(PC); };
  const mLit = fat(SUN, 1.5), mDim = fat(WHITE, 1.15), cLit = toon(SUN), cDim = toon(DEEP), cores = []; mDim.transparent = true; mDim.opacity = 0.8;
  const PL = planets.map((l, i) => { const g = new Group(), [p, q] = l.ratio, d = (function f(a, b) { return b ? f(b, a % b) : a; })(p, q); g.position.copy(ppos(i)); const f = figure(p / d, q / d, Math.min(120, 26 * Math.max(p, q) / d + 24), 1.28, 0.72, 0.42, mDim), c = new Mesh(new SphereGeometry(0.34, 24, 18), cDim); c.userData = { i }; cores.push(c); const big = new Mesh(new SphereGeometry(1.35, 8, 6), flat(WHITE, { visible: false })); big.userData = { i }; cores.push(big); g.add(f, c, big); g.rotation.set(0.5 + i * 0.3, i * 0.7, 0); g.f = f; g.c = c; sc.add(g); return g; });
  function curve(x) { const a = x * 0.72 + 0.4, r = 5.5 + x * 1.35; return V(Math.cos(a) * r, -5.5 + x * 0.75, Math.sin(a) * r * 0.8).add(PC); }
  const light = (ids) => PL.forEach((g, i) => { const on = ids.includes(planets[i].id); g.f.material = on ? mLit : mDim; g.c.material = on ? cLit : cDim; });

  /* ---------- where the camera stands ---------- */
  const fit = (r, m = 1.12) => (r * m) / Math.sin((cam.fov * Math.PI) / 360) / Math.min(1, cam.aspect * 1.05);
  const pose = (at, dir, dist, ox = 0, oy = 0) => ({ at, p: at.clone().addScaledVector(dir.clone().normalize(), dist), ox, oy });
  const sideX = () => (wide ? 0.21 : 0), sideY = () => (wide ? 0 : 0.2);
  const blend = (a, b, t) => ({ at: a.at.clone().lerp(b.at, t), p: a.p.clone().lerp(b.p, t), ox: mix(a.ox, b.ox, t), oy: mix(a.oy, b.oy, t) });
  let name = 'home', prog = 0, focus = 0, from = null, t0 = 0, cur = null, nextScene = null, nextT = 0;
  function view(nm, x) {
    const [k, n] = nm.split(':');
    if (k === 'home') {
      const S = [pose(V(0, 0, 0), V(0.25, 0.1, 1), 13, 0, wide ? 0.12 : 0.14), pose(V(0, 0.2, 0), V(-0.55, 0.25, 1), wide ? 12.5 : 15, sideX() * 1.25, sideY()), pose(V(0, 0, 0), V(0.1, 0.05, 1), fit(3.9), sideX(), wide ? 0 : 0.21), instruments(), null];
      const i = Math.min(3, Math.floor(x)), f = x - i; if (x < 3) return blend(S[i], S[i + 1], smooth(span(f, 0.45, 1))); const P = trip(focus); return x < 4 ? blend(S[3], P, smooth(span(f, 0.5, 1))) : P;
    }
    if (k === 'pick') return instruments(); if (k === 'piano') { const a = 0.55 + (n ? Math.sin(n * 1.3) * 0.55 : 0); return pose(piano.position.clone().add(V(0, 0.15, -1.1)), V(Math.sin(a), 0.62 + (n ? 0.2 * Math.cos(n * 2.1) : 0), Math.cos(a)), fit(wide ? 3.7 : 3), wide ? 0.25 : 0, wide ? 0.09 : 0.27); }
    if (k === 'guitar') { const a = 0.35 + (n ? Math.sin(n * 1.3) * 0.5 : 0); return pose(guitar.position.clone().add(V(wide ? -0.6 : -0.3, 1.2, 0)), V(Math.sin(a), 0.1, Math.cos(a)), fit(wide ? 4.3 : 3.9, wide ? 1.12 : 0.85), wide ? 0.25 : 0, wide ? 0.09 : 0.25); }
    if (k === 'map') return pose(PC.clone().add(V(0, 2, 0)), V(0.15, 0.85, 1), fit(wide ? 21 : 22), wide ? 0.16 : 0, wide ? 0 : 0.18);
    const i = Math.max(0, planets.findIndex((l) => l.id === n)); return pose(PL[i].position.clone(), V(Math.cos(i), 0.35, 1.2), fit(wide ? 1.75 : 1.95), wide ? 0.25 : 0, wide ? 0.09 : 0.27);
  }
  const instruments = () => pose(V(0, wide ? 0.2 : 0, IZ), V(0.2, 0.32, 1), fit(wide ? 4.9 : 3.3), wide ? 0.2 : 0, wide ? 0 : 0.2);
  const trip = (x) => { const a = curve(x), b = curve(Math.min(PL.length - 1, x + 1.2)), d = a.clone().sub(PC); d.y = 0; d.normalize(); return { at: a.clone().lerp(b, 0.12), p: a.clone().addScaledVector(d, wide ? 7.5 : 8.5).add(V(0, 2.1, 0)), ox: sideX() * 0.9, oy: sideY() }; };

  function place() { wide = W / H > 0.95; piano.scale.setScalar(wide ? 1.05 : 0.78); guitar.scale.setScalar(wide ? 0.95 : 0.62); }
  let insMix = 0;
  function arrange(k) { // both on show, or one alone
    const both = k === 'home' || k === 'pick'; insMix = both ? 1 : 0; piano.position.set(both ? (wide ? -2.5 : 0) : -30, both ? (wide ? 0 : 2.1) : 0, IZ); guitar.position.set(both ? (wide ? 3.1 : 0.45) : 30, both ? (wide ? -1.2 : -2.3) : 0, IZ); guitar.rotation.set(-0.08, both ? -0.28 : -0.1, both ? (wide ? -0.2 : -1.05) : -0.42); piano.rotation.set(0, both ? 0.5 : 0, 0);
  }

  /* ---------- one frame ---------- */
  function draw(dt) {
    T += calm ? 0 : dt; amp += (0.16 - amp) * (1 - Math.exp(-dt * 1.1)); hAmp = hAmp.map((a) => a + (0.34 - a) * (1 - Math.exp(-dt * 0.9)));
    const home = name.startsWith('home'), x = home ? prog : 9; // 0 string, 1 harmonics, 2 orbit, 3 instruments, 4 spiral
    const hw = home ? smooth(span(x, 0.5, 0.95)) * (1 - smooth(span(x, 1.45, 1.75))) : 0, curl = smooth(span(x, 1.5, 1.95)), open = smooth(span(x, 2.45, 2.9)), spiral = smooth(span(x, 3.4, 4)), mode1 = Math.sin(T * 9) * amp, wob = Math.sin(T * 13.7 + 1) * amp * 0.4, y0 = hw * 2.5;
    const L = 70, a = curl * (1 - open) * TAU, tmp = V(0, 0, 0), zI = -open * 62 * (1 - 0) - open * 3.2;
    if (x < 4) { string.visible = true; string.shape((s, o) => {
      const u = s - 0.5; if (a > 0.02) { const len = mix(L, TAU * OR, curl * (1 - open)), rho = len / a; o.set(rho * Math.sin(a * u), rho * (1 - Math.cos(a * u)) - OR * curl * (1 - open), -OZ * curl); } else o.set(L * u, 0, 0);
      const k = (1 - curl) + open, d = u * 2.2; if (k > 0.01) { const w = clamp(u * (L / 13) + 0.5), pk = w < pluckAt ? w / pluckAt : (1 - w) / (1 - pluckAt); o.y += k * (w > 0 && w < 1 ? Math.sin(Math.PI * w) * mode1 * (0.6 + 0.4 * pk) + Math.sin(TAU * w) * wob : 0) + y0 * (1 - curl) + d * 0.0; } o.z += zI; if (open > 0) o.y -= open * 1.9 * (wide ? 1 : 0.1);
      if (spiral > 0) { tmp.copy(curve(s * (PL.length - 1))); o.lerp(tmp, spiral); } }, mix(0.075, 0.05, spiral)); if (curl > 0.01 && open < 0.99) { string.rotation.copy(orbit.rotation); } else string.rotation.set(0, 0, 0); if (open > 0) { string.rotation.x *= 1 - open; string.rotation.y *= 1 - open; string.rotation.z *= 1 - open; } }
    if (x >= 4) { // in a lesson the thread reaches only as far as you have come
      const les = name.startsWith('lesson') ? Math.max(0.35, planets.findIndex((l) => l.id === name.split(':')[1]) + (nextScene?.startsWith('lesson') ? smooth(nextT) : 0)) : PL.length - 1; reach += (les - reach) * (calm ? 1 : 1 - Math.exp(-dt * 2.2)); string.visible = true; string.rotation.set(0, 0, 0);
      if (Math.abs(reach - string.sp) > 0.002) { string.sp = reach; string.shape((s, o) => o.copy(curve(s * reach)), 0.05); } } else string.sp = -1;
    harm.forEach((m, i) => { m.visible = hw > 0.01; if (m.visible) m.shape((s, o) => { const u = s - 0.5; o.set(13 * u * mix(0.2, 1, hw), (2.5 - (i + 1) * 1.25) * hw + Math.sin(m.n * Math.PI * s) * Math.sin(T * (5 + m.n * 1.7)) * hAmp[i] * hw, 0); }, 0.05 * hw); });
    const ow = curl > 0.6 && open < 0.6 && home ? smooth(span(x, 1.78, 2.05)) * (1 - smooth(span(x, 2.42, 2.6))) : 0; orbit.visible = ow > 0.005; orbit.rotation.set(-0.35 + Math.sin(T * 0.21) * 0.3, Math.sin(T * 0.3) * 0.55, 0);
    if (orbit.visible) { inner.scale.setScalar(Math.max(0.01, ow)); if (orb) { const h = orb.hist, n = Math.min(h.length, MAXL), ar = oGeo.attributes.instanceStart.data.array; for (let i = 0; i < n; i++) { const [p, q] = h[h.length - n + i]; ar[i * 6] = OR * Math.sin(p); ar[i * 6 + 1] = OR * Math.cos(p); ar[i * 6 + 2] = -OZ; ar[i * 6 + 3] = Or * Math.sin(q); ar[i * 6 + 4] = Or * Math.cos(q); ar[i * 6 + 5] = OZ; } oGeo.attributes.instanceStart.data.needsUpdate = true; oGeo.instanceCount = Math.round(n * ow); const [p, q] = orb.now; A.position.set(OR * Math.sin(p), OR * Math.cos(p), -OZ); B.position.set(Or * Math.sin(q), Or * Math.cos(q), OZ); A.scale.setScalar(ow * (1 + orb.flash[0] * 0.9)); B.scale.setScalar(ow * (1 + orb.flash[1] * 0.9)); } }
    const near = !home || x > 2.3; piano.visible = guitar.visible = near && !name.startsWith('lesson') && !(home && x > 3.99); keys.forEach((k) => { k.userData.d *= Math.exp(-dt * 5); k.position.y = k.userData.y - k.userData.d * 0.09; k.material.color.setHex(k.userData.d > 0.15 ? SUN : [1, 3, 6, 8, 10].includes(k.userData.m % 12) ? INK : WHITE); }); strs.forEach((s) => { const g = s.userData.s; g.userData.d *= Math.exp(-dt * 2.5); g.position.x = g.userData.x + Math.sin(T * 70) * 0.02 * g.userData.d; g.scale.x = g.scale.z = 1 + g.userData.d * 1.4; });
    lid.rotation.z = 0.62 + Math.sin(T * 0.5) * 0.02; if (x > 3 || !home) PL.forEach((g, i) => { g.rotation.y += calm ? 0 : dt * (0.16 + (i % 3) * 0.05); g.rotation.z += calm ? 0 : dt * 0.07; });
    let v = view(name, prog); if (nextScene && nextT > 0) { const q = view(nextScene, 0); q.oy = wide ? -0.06 : 0.06; v = blend(v, q, smooth(nextT)); }
    if (from) { const t = calm ? 1 : clamp((performance.now() - t0) / 1500), e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; const far = from.p.distanceTo(v.p), q = blend(from, v, e); q.p.y += Math.sin(Math.PI * e) * Math.min(7, far * 0.12); if (t >= 1) from = null; cur = q; } else if (!cur || calm) cur = v; else cur = blend(cur, v, 1 - Math.exp(-dt * 7));
    const sway = calm ? 0 : 1; cam.position.copy(cur.p).add(V(Math.sin(T * 0.23) * 0.18 * sway + tilt.x * 0.5, Math.sin(T * 0.31) * 0.14 * sway - tilt.y * 0.35, 0)); cam.lookAt(cur.at); const dd = cam.position.distanceTo(cur.at); sc.fog.near = Math.max(30, dd * 0.95); sc.fog.far = Math.max(120, dd * 2.6); cam.setViewOffset(W, H, cur.ox * W, cur.oy * H, W, H); gl.render(sc, cam);
  }
  const tilt = new Vector2();

  /* ---------- touching it ---------- */
  const ray = new Raycaster(), nd = new Vector2();
  function touch(cx, cy, press) {
    nd.set((cx / W) * 2 - 1, -(cy / H) * 2 + 1); ray.setFromCamera(nd, cam); if (!press) { tilt.set(nd.x, nd.y); return false; }
    if (name.startsWith('home') && prog < 0.55) { const t = -ray.ray.origin.z / ray.ray.direction.z, q = ray.ray.at(t, V(0, 0, 0)); if (Math.abs(q.y) < 2.2) { amp = 1.15; pluckAt = clamp(q.x / 13 + 0.5, 0.12, 0.88); onTouch?.({ kind: 'string', n: 1 }); return true; } return false; }
    if (name.startsWith('home') && prog < 1.5) { const t = -ray.ray.origin.z / ray.ray.direction.z, q = ray.ray.at(t, V(0, 0, 0)), i = Math.round((2.5 - q.y) / 1.25); if (i >= 0 && i < 5 && Math.abs(q.x) < 7) { if (i) hAmp[i - 1] = 0.75; else amp = 0.8; onTouch?.({ kind: 'string', n: i + 1 }); return true; } return false; }
    if (piano.visible) { const k = ray.intersectObjects(keys, false)[0]; if (k) { k.object.userData.d = 1; onTouch?.({ kind: 'p', m: k.object.userData.m }); return true; } const s = ray.intersectObjects(strs, false)[0]; if (s) { s.object.userData.s.userData.d = 1; onTouch?.({ kind: 'g', m: s.object.userData.m }); return true; } }
    if (!name.startsWith('home') || prog > 3.6) { const c = ray.intersectObjects(cores, false)[0]; if (c) { onPlanet?.(planets[c.object.userData.i]); return true; } } return false;
  }
  function size() { const r = cv.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; dpr = Math.min(W < 700 ? 1.75 : 2, devicePixelRatio || 1); gl.setPixelRatio(dpr); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); lineMats.forEach((m) => m.resolution.set(W, H)); place(); arrange(name.split(':')[0]); }
  let slow = 0; const pace = (dt) => { slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && dpr > 1) { slow = 0; dpr = Math.max(1, dpr - 0.4); gl.setPixelRatio(dpr); gl.setSize(W, H, false); } };
  size();
  return { draw, size, touch, light, pace, strum: () => strs.forEach((s, i) => setTimeout(() => { s.userData.s.userData.d = 1; }, i * 30)), press: (m) => { const k = keys.find((q) => q.userData.m === m); if (k) k.userData.d = 1; },
    go(nm) { if (nm === name && cur) return; if (cur) { from = cur; t0 = performance.now(); } const a = nm.split(':')[0]; name = nm; prog = 0; focus = 0; nextScene = null; nextT = 0; arrange(a); if (a === 'piano' || a === 'guitar') { piano.position.x = a === 'piano' ? 0 : -40; guitar.position.x = a === 'guitar' ? 0 : 40; } },
    at(x, f) { prog = x; focus = f; }, next(nm, t) { nextScene = nm; nextT = t; }, set calm(v) { calm = v; }, get name() { return name; }, get orbit() { return orb; }, set orbit(o) { orb = o; }, dispose() { gl.dispose(); } };
}
