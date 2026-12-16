/* FALTWERK, the film. scene(t) describes the whole set at t seconds; film.mjs renders it frame by frame. */
import { builder, C, axis, mul, rot, add } from './kit.js';
export const DUR = 17.6;
const cl = (x) => x < 0 ? 0 : x > 1 ? 1 : x, span = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, p) => a + (b - a) * p;
const sm = (p) => p * p * p * (p * (6 * p - 15) + 10), e = (t, a, b) => sm(span(t, a, b));
/* a hinge under load: it gathers speed, meets its stop, and the stop gives back a hair */
const clack = (t, a, b) => { if (t <= a) return 0; if (t < b) return ((t - a) / (b - a)) ** 2.3; const u = t - b; return 1 - .018 * Math.exp(-u * 16) * Math.abs(Math.sin(u * 30)); };

/* monotone cubic through camera keys: [t, …values] */
function track(rows) {
  const n = rows.length, cols = rows[0].length - 1, m = [];
  for (let c = 1; c <= cols; c++) { const d = [], g = [];
    for (let i = 0; i < n - 1; i++) d[i] = (rows[i + 1][c] - rows[i][c]) / (rows[i + 1][0] - rows[i][0]);
    for (let i = 0; i < n; i++) g[i] = i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
    m[c] = g; }
  return (t) => { if (t <= rows[0][0]) return rows[0].slice(1); if (t >= rows[n - 1][0]) return rows[n - 1].slice(1);
    let i = 0; while (t > rows[i + 1][0]) i++;
    const h = rows[i + 1][0] - rows[i][0], s = (t - rows[i][0]) / h, s2 = s * s, s3 = s2 * s, r = [];
    for (let c = 1; c <= cols; c++) r.push((2 * s3 - 3 * s2 + 1) * rows[i][c] + (s3 - 2 * s2 + s) * h * m[c][i] + (-2 * s3 + 3 * s2) * rows[i + 1][c] + (s3 - s2) * h * m[c][i + 1]);
    return r; };
}

const S = .956, T = .02;                                   /* side of a leaf and of the red square; thickness of a leaf */
const LEAVES = [1, 1, 2, 2, 3, 2, 2, 1, 1];                /* each plate is a column of square leaves, hinged one on the next */
const FACE = [C.ivory, C.blue, C.ivory, C.black, C.red, C.ivory, C.ivory, C.yellow, C.red];
const BACKZ = -.485;
export const T_CATCH = 12.15, T_DROP = 12.62, T_HIT = 12.75;

/* camera: target xyz, distance, azimuth°, elevation°, fov */
const cam = track([
  [0, 0, 1.15, 0, 7.4, -42, 1.5, 38], [3.2, 0, 1.3, 0, 6.6, -33, 2.5, 39], [6.0, 0, 1.35, 0, 6.3, 6, 5, 39],
  [8.6, 0, .85, 0, 5.2, 31, 9, 37], [10.4, 0, .55, -.1, 3.9, 50, 13, 35], [11.5, 0, .38, 0, 3.0, 46, 12.5, 34],
  [T_CATCH + .1, 0, .12, 0, 2.3, 40, 11, 33], [T_DROP, 0, .09, 0, 2.15, 37, 12, 33], [13.5, 0, .05, 0, 3.6, 33, 25, 35],
  [15.0, .2, 0, .2, 7.6, 17, 50, 35], [16.5, 0, .2, .08, 12.4, 2, 82, 31], [DUR, 0, .32, 0, 11.76, 0, 89.9, 31],
]);

function stack(b, t) {
  const fold2 = [clack(t, 6.15, 6.75), clack(t, 7.15, 7.8)];  /* third leaves come down first, then the second */
  const n = LEAVES.length, close = [];
  for (let k = 0; k < n; k++) { const from = Math.abs(k - 4); close[k] = clack(t, 8.55 + (4 - from) * .19, 9.3 + (4 - from) * .19); }
  const yaw = 90 * e(t, 10.25, 11.05);
  /* the fall: gravity, the magnet takes it at 11.5°, a beat of stillness, then it is snatched shut */
  let tip;
  if (t < 11.2) tip = 90;
  else if (t < T_CATCH) { const p = span(t, 11.2, T_CATCH); tip = lerp(90, 11.5, p < .82 ? (p / .82) ** 2.6 * .93 : lerp(.93, 1, 1 - (1 - (p - .82) / .18) ** 3)); }
  else if (t < T_DROP) tip = 11.5 + .22 * Math.sin((t - T_CATCH) * 55) * span(t, T_DROP - .3, T_DROP);
  else tip = 11.5 * (1 - span(t, T_DROP, T_HIT) ** 3);
  const hingeY = .004;
  const world = axis(0, 1, 0, yaw);
  /* plates in plan: a zig-zag that closes like a concertina onto the centre */
  const W = S, dirs = [], steps = [];
  for (let k = 0; k < n; k++) {
    const phi = lerp(57, 90, close[k]) * (k % 2 ? -1 : 1), q = axis(0, 1, 0, phi);
    const lay = LEAVES[k] * T * 1.06, a = Math.abs(phi) * Math.PI / 180, d = rot(q, [1, 0, 0]);
    dirs.push({ q, d }); steps.push([d[0] * W + lay * close[k], 0, d[2] * W]);
  }
  const total = steps.reduce((s, v) => s + v[0], 0);
  let x = -total / 2, z = k0z();
  function k0z() { return -steps[0][2] / 2; }
  const thick = LEAVES.reduce((s, v) => s + v, 0) * T * 1.06;
  for (let k = 0; k < n; k++) {
    const { q, d } = dirs[k], mid = [x + steps[k][0] / 2, 0, z + steps[k][2] / 2], N = rot(q, [0, 0, 1]);
    const L = LEAVES[k];
    for (let j = 0; j < L; j++) {
      let cy = S / 2 + j * S, off = 0, ang = 0;
      const side = k % 2 ? -1 : 1;
      /* leaf 2 folds over leaf 1, leaf 1 (carrying 2) folds over leaf 0; hinged on alternate faces so they nest */
      const hinge = (level, p, s2, y, o) => {
        const hy = level * S, ho = s2 * T * .53 * (level === 2 ? 1 : 2), A = s2 * 180 * p * Math.PI / 180, ry = y - hy, ro = o - ho;
        return [hy + ry * Math.cos(A) - ro * Math.sin(A), ho + ry * Math.sin(A) + ro * Math.cos(A), A];
      };
      if (j === 2) { const [y2, o2, A2] = hinge(2, fold2[0], side, cy, off); cy = y2; off = o2; ang += A2; }
      if (j >= 1) { const [y1, o1, A1] = hinge(1, fold2[1], -side, cy, off); cy = y1; off = o1; ang += A1; }
      const centre = add(mid, add(N.map(v => v * off), [0, cy, 0]));
      const lq = mul(q, axis(1, 0, 0, ang * 180 / Math.PI));
      const parts = [{ c: [0, 0, 0], h: [W / 2 - .004, S / 2 - .003, T / 2], col: C.red, bevel: .005 },
        { c: [0, 0, T / 2 + .002], h: [W / 2 - .022, S / 2 - .022, .0022], col: j === L - 1 || L === 3 ? FACE[k] : C.ivory, bevel: .001, clad: true },
        { c: [0, 0, -T / 2 - .002], h: [W / 2 - .022, S / 2 - .022, .0022], col: C.ivory, bevel: .001, clad: true }];
      const red = e(t, 9.2, 10.2); /* as the screen packs, the cladding is drawn in under the red edges */
      for (const P of parts) {
        if (P.clad && red >= 1) continue;
        let p = add(centre, rot(lq, P.c)), qq = lq, h = P.clad ? [P.h[0] * (1 - red), P.h[1], P.h[2]] : P.h;
        if (t > 10.2) {
          /* from here it is one body: turned on the spot to face the socket, then hinged on its back bottom edge */
          p = rot(world, p); qq = mul(world, qq);
          p = [p[0], p[1], p[2] + lerp(0, BACKZ - thick / 2, e(t, 10.25, 11.05))];
          if (t >= 11.05) {
            const R = axis(1, 0, 0, 90 - tip), v = rot(R, [p[0], p[1], p[2] - BACKZ]);
            p = [v[0], v[1] + hingeY, v[2] + BACKZ]; qq = mul(R, qq);
          }
        }
        b.box(p, h, P.col, { q: qq, bevel: P.bevel });
      }
      if (t < 9.2 && k && j === 0) for (const yy of [.2, .75]) b.box([x, yy, z], [.017, .055, .017], C.steel, { metal: 1, rough: .28, q, bevel: .008 });
    }
    x += steps[k][0]; z += steps[k][2];
  }
  return { tip, thick };
}

const wave = (t) => { const u = Math.max(0, t - T_HIT - .04); return 1.6 * u + 1.35 * u * u; };
function floor(b, t) {
  const night = C.night, open = e(t, 10.3, 11.1), end = e(t, 16.0, 17.2);
  b.box([0, -.6, 0], [40, .5, 40], night, { bevel: 0 });
  const beat = (L) => { let v = 0; for (const a of [.35, 1.25]) { const u = t - a; if (u > 0) v += Math.exp(-((L - u * 4.2) ** 2) * .9) * Math.exp(-u * 1.05); } return v; };
  for (let i = -10; i <= 10; i++) for (let j = -8; j <= 9; j++) {
    const L = Math.hypot(i, j), socket = !i && !j;
    if (socket) {
      const lit = open * (t < T_HIT ? 3.2 + 2.3 * e(t, T_CATCH - .2, T_DROP) : 0);
      if (lit) for (const s of [-1, 1]) { b.box([s * .474, -.052, 0], [.009, .006, .48], night, { emit: lit, bevel: 0 }); b.box([0, -.052, s * .474], [.466, .006, .009], night, { emit: lit, bevel: 0 }); }
      if (open < 1) b.box([0, -.03 - .04 * open, open * .99], [.494, .03, .494], C.slate, { bevel: .009 });
      continue;
    }
    const glow = 1.5 * beat(L);
    const d = Math.abs(i) * .72 + Math.abs(j) * .72 + L * .3, since = (wave(t) - d) / 1.7, p = cl(since);
    /* the slab rises off its bed, turns over once and lands paper side up */
    const k = p < 1 ? sm(p) : 1, th = 180 * k;
    const alongX = Math.abs(i) >= Math.abs(j), s = alongX ? Math.sign(i) : Math.sign(j);
    const q = alongX ? axis(0, 0, 1, s * th) : axis(1, 0, 0, -s * th);
    const gap = .006 * (1 - end);
    b.box([i, -.03 + .56 * Math.sin(Math.PI * k), j], [.5 - gap, .03, .5 - gap], C.night, { q, bevel: .009 * (1 - end * p), top: C.slate, bot: C.paper });
    const under = p > 0 && p < 1 ? 1.7 * Math.sin(Math.PI * p) : 0;
    /* the opening pulse travels in the joints of the floor */
    if (glow > .03 && t < 4.5) { b.box([i + .5, -.001, j], [.005, .004, .5], night, { emit: .42 * glow, bevel: 0 }); b.box([i, -.001, j + .5], [.5, .004, .005], night, { emit: .42 * glow, bevel: 0 }); }
    if (glow > .02 || under > .02) b.box([i, -.082, j], [.499, .006, .499], night, { emit: glow + under, bevel: 0 });
  }
  if (open > .3) for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (t < T_HIT + .5) {
    const y = .012 - .06 * e(t, T_HIT + .1, T_HIT + .5);
    b.box([sx * .60, y, sz * .535], [.085, .012, .02], C.steel, { metal: 1, rough: .25, bevel: .006 }); b.box([sx * .665, y, sz * .47], [.02, .012, .085], C.steel, { metal: 1, rough: .25, bevel: .006 });
  }
}

export function scene(t) {
  const b = builder();
  floor(b, t);
  stack(b, t);
  let [x, y, z, dist, az, el, fov] = cam(t);
  if (t > T_HIT) y += .03 * Math.exp(-(t - T_HIT) * 9) * Math.sin((t - T_HIT) * 48);
  const a = az * Math.PI / 180, c = el * Math.PI / 180;
  const eye = [x + dist * Math.cos(c) * Math.sin(a), y + dist * Math.sin(c), z + dist * Math.cos(c) * Math.cos(a)];
  const up = [-Math.sin(c) * Math.sin(a), Math.cos(c), -Math.sin(c) * Math.cos(a)];
  const dawn = e(t, 1.5, 3.4), day = e(t, 13.4, 16.6);
  const sunDir = [lerp(-.9, -.45, day), lerp(lerp(.16, .5, dawn), .93, day), lerp(.66, .35, day)];
  const k = dawn * lerp(1, .5, day);
  const mixv = (p, q2) => p.map((v, i) => lerp(v, q2[i], day));
  return { boxes: b.boxes, sun: { dir: sunDir, col: [6.0 * k, 5.3 * k, 4.4 * k], size: lerp(.022, .06, day) },
    sky: [mixv([.010 * dawn, .011 * dawn, .014 * dawn], [.42, .40, .37]), mixv([.004 * dawn, .004 * dawn, .005 * dawn], [.24, .225, .21])],
    bg: mixv([.0022 * dawn, .0024 * dawn, .003 * dawn], [.6, .57, .53]), exposure: lerp(1, .93, day),
    cam: { eye, at: [x, y, z], up, fov, aperture: lerp(.012, .022, e(t, 10.5, 12)) * (1 - day) } };
}
