/* Cinematic Intro 04: Grid Activation. One continuous shot, a pure function of time t (seconds), so it can be scrubbed.
   sculpture → red square → charge → magnetic landing → grid activation → the game's own home screen underneath. */
import { track, clamp, span, lerp, out, io } from '../../bauhaus/r15/intro16/film.js';
import { makeNet } from '../../bauhaus/r15/intro16/ending.js';
import { rgb, mix } from '../../bauhaus/r15/intro16/draw.js';

export const END = 20.2;
export const CHAPTERS = [['Sculpture', 0], ['Red square', 5.1], ['Charge', 7.8], ['Magnet', 11], ['Impact', 14.28], ['Activation', 14.5], ['Home', 16.6]];
const C = { red: rgb('#E5212D'), blue: rgb('#1B60DF'), yellow: rgb('#F6B712'), black: rgb('#151314'), ink: rgb('#141112'), paper: rgb('#F7EAE1'), ivory: rgb('#EDE2D8'), gold: rgb('#F1BE00') };
const sm = (p) => p * p * p * (p * (6 * p - 15) + 10);
const e = (t, a, b) => sm(span(t, a, b));

/* ---------- the graphic of the current intro, as sixteen bodies ---------- */
const U = .23, S0 = [-4.6, 0, 3.1], SLAB_Y = .78, T2 = .115; /* tile size; where the sculpture stands; half thickness of the red square */
const FLAT = [ /* column, row, colour, height as architecture */
  [0, 0, 'yellow', .42], [2, 0, 'blue', .78], [0, 1, 'black', .66], [1, 1, 'red', 1.02], [2, 1, 'red', .88], [1, 2, 'blue', .56],
  [3, 2, 'yellow', .72], [0, 3, 'yellow', .3], [3, 3, 'blue', .5], [4, 3, 'blue', .26], [2, 4, 'red', .38], [3, 4, 'black', .6],
];
const PIECES = [
  ...FLAT.map(([c, r, col, H]) => ({ x: (c - 2) * U, z: (r - 2) * U, w: U / 2, h0: .006, H, col: C[col] })),
  ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => ({ x: a * U * .27, z: b * U * .27, w: U * .27, h0: U * .55, H: [1.3, 1.16, 1.22, 1.42][i], col: C.black })),
];
/* each body gets the cell of the 4 × 4 square that lies in its own direction, so no two paths cross */
{ const cells = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) cells.push([(i - 1.5) * U, (j - 1.5) * U]);
  const core = cells.filter(([x, z]) => Math.abs(x) < U && Math.abs(z) < U), rim = cells.filter(c => !core.includes(c));
  const ang = ([x, z]) => Math.atan2(z, x);
  const give = (ps, cs) => { ps = [...ps].sort((a, b) => ang([a.x, a.z]) - ang([b.x, b.z])); cs.sort((a, b) => ang(a) - ang(b)); ps.forEach((p, k) => { p.cell = cs[k]; }); };
  give(PIECES.slice(0, 12), rim); give(PIECES.slice(12), core);
  PIECES.forEach((p, k) => { p.k = k; p.ring = Math.hypot(p.x, p.z) / (2.3 * U); p.q = Math.abs(p.cell[0]) > U && Math.abs(p.cell[1]) > U ? 2 : Math.abs(p.cell[0]) > U || Math.abs(p.cell[1]) > U ? 1 : 0; });
}

/* ---------- time of the landing ---------- */
const LOCK = 13.0, STILL = 13.72, DROP = 14.08, HIT = 14.28;
const REST_Y = .34 - T2; /* seated, the square stands a little proud of the cells */
const slabAt = (t) => {
  if (t < 11) { const c = e(t, 7.9, 10.6), tr = e(t, 10.2, 10.75) * (1 - e(t, 10.75, 11));
    return { p: [S0[0] + Math.sin(t * 61) * .006 * tr, SLAB_Y + .17 * c, S0[2] + Math.cos(t * 53) * .006 * tr], tilt: 0 }; }
  if (t < LOCK) { const s = span(t, 11, LOCK), k = s * s * (2.6 - 1.6 * s); /* drawn in: slow to leave, quick at the end, then caught */
    const u = k < 1 ? sm(k) * .35 + k * .65 : 1;
    return { p: [lerp(S0[0], 0, u), lerp(SLAB_Y + .17, 1.02, u) + .5 * Math.sin(Math.PI * u), lerp(S0[2], 0, u)], tilt: .34 * Math.sin(Math.PI * u) }; }
  if (t < STILL) { const k = span(t, LOCK, STILL), a = .011 * k * k * (1 - k) * 4;
    return { p: [Math.sin(t * 74) * a, 1.02 - .06 * sm(k), Math.cos(t * 91) * a], tilt: 0 }; }
  if (t < DROP) return { p: [0, .96 + .09 * out(span(t, STILL + .14, DROP)), 0], tilt: 0 };
  if (t < HIT) { const k = span(t, DROP, HIT); return { p: [0, lerp(1.05, REST_Y, k * k * k), 0], tilt: 0 }; }
  return { p: [0, REST_Y - .028 * Math.exp(-(t - HIT) * 11) * Math.sin((t - HIT) * 34), 0], tilt: 0 };
};

/* ---------- camera: target x y z, height of the frame at the target, azimuth (turns), elevation, field of view ---------- */
const cam = track([
  [0, 0, 0, 0, 2.12, 0, 90, 7], [1.0, 0, 0, 0, 2.12, 0, 90, 7],
  [2.6, -0, .34, 0, 2.55, .16, 48, 30], [4.2, 0, .6, 0, 2.75, .48, 21, 38], [5.7, 0, .7, 0, 2.45, .78, 33, 36],
  [7.6, 0, .78, 0, 2.0, 1, 43, 32], [9.2, 0, .84, 0, 1.75, 1.04, 25, 34], [10.8, 0, .9, 0, 1.95, 1.09, 22, 38],
]);
const HOME_C = [(590 - 656) / 60, (410 - 301) / 60]; /* the sheet's centre in lattice units */
const cam2 = track([
  [10.8, S0[0], .9, S0[2], 1.95, 1.09, 22, 38], [12.0, -2.2, .8, 1.5, 4.9, 1.0, 33, 38], [13.0, 0, .5, 0, 3.9, .93, 31, 36],
  [14.08, 0, .45, 0, 2.9, .87, 23, 34], [14.5, 0, .3, 0, 3.5, .86, 28, 36], [15.6, 0, .2, 0, 7.4, .9, 42, 38],
  [16.6, -.3, .1, .6, 11.4, .96, 60, 28], [17.55, HOME_C[0], 0, HOME_C[1], 820 / 60, 1, 90, 6], [END, HOME_C[0], 0, HOME_C[1], 820 / 60, 1, 90, 6],
]);
function viewProj(t, aspect) {
  let tx, ty, tz, H, az, el, fov;
  if (t < 10.8) { [tx, ty, tz, H, az, el, fov] = cam(t); tx += S0[0]; tz += S0[2]; } else [tx, ty, tz, H, az, el, fov] = cam2(t);
  if (t > HIT) { const k = Math.exp(-(t - HIT) * 9) * Math.sin((t - HIT) * 46); ty += .045 * k; }
  const a = az * Math.PI * 2, b = Math.min(90, el) * Math.PI / 180, F = fov * Math.PI / 180, dist = H / (2 * Math.tan(F / 2));
  const roll = .07 * Math.sin(Math.PI * span(t, 1, 7.6)) - .05 * Math.sin(Math.PI * span(t, 14.3, 17.5));
  const f = [-Math.cos(b) * Math.sin(a), -Math.sin(b), -Math.cos(b) * Math.cos(a)], r0 = [Math.cos(a), 0, -Math.sin(a)];
  const u0 = [r0[1] * f[2] - r0[2] * f[1], r0[2] * f[0] - r0[0] * f[2], r0[0] * f[1] - r0[1] * f[0]];
  const c = Math.cos(roll), s = Math.sin(roll), r = r0.map((v, i) => v * c + u0[i] * s), u = u0.map((v, i) => v * c - r0[i] * s);
  const eye = [tx - f[0] * dist, ty - f[1] * dist, tz - f[2] * dist], d = (v) => v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2];
  const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -d(r), -d(u), d(f), 1];
  const n = Math.max(.05, dist - 12), z = dist + 40, g = 1 / Math.tan(F / 2);
  const P = [g / aspect, 0, 0, 0, 0, g, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0];
  const M = new Float32Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) M[i * 4 + j] = P[j] * V[i * 4] + P[4 + j] * V[i * 4 + 1] + P[8 + j] * V[i * 4 + 2] + P[12 + j] * V[i * 4 + 3];
  return { M, target: [tx, ty, tz], H };
}

const qAxis = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const Q1 = [0, 0, 0, 1];

function sculpture(R, t) {
  const charge = e(t, 7.9, 10.6);
  for (const p of PIECES) {
    const d = p.ring * .5 + (p.k % 3) * .08;
    const rise = e(t, 1.15 + d, 3.0 + d);                /* the flat graphic extrudes into architecture */
    const lift = e(t, 2.9 + d * .6, 4.7 + d * .6);        /* and comes off the ground in a helix */
    const pack = e(t, 4.75 + d * .7, 6.9 + d * .7);       /* then turns over, red side up, into its cell */
    const close = e(t, 7.15, 7.75);
    const hy = lerp(lerp(p.h0, p.H / 2, rise), T2, pack);
    const hw = lerp(p.w * lerp(1, .93, rise), U / 2 * lerp(.93, 1, close), pack);
    const turn = lift * (1 - pack) * (1.15 - p.ring * .5), ct = Math.cos(turn), st = Math.sin(turn);
    const spread = 1 + .5 * lift * (1 - pack);
    const hx = (p.x * ct - p.z * st) * spread, hz = (p.x * st + p.z * ct) * spread;
    const air = lift * (.22 + .5 * (p.k * 7 % 16) / 16);
    let x = lerp(hx, p.cell[0], pack), z = lerp(hz, p.cell[1], pack);
    let y = lerp(hy + air, SLAB_Y, pack) + .34 * Math.sin(Math.PI * pack);
    const alongX = Math.abs(p.cell[0]) > Math.abs(p.cell[1]), rx = alongX ? 0 : Math.sign(p.cell[1]), rz = alongX ? -Math.sign(p.cell[0]) : 0; /* over its own outer edge: a cardinal axis, so it lands square */
    let q = qMul(qAxis(rx, 0, rz, Math.PI * pack), qAxis(0, 1, 0, -turn));
    /* charging: ring by ring the joints open and let the light inside be seen */
    const open = e(t, 8.0 + p.q * .65, 8.55 + p.q * .65), gap = .016 * open * (1 - e(t, HIT + .15, HIT + 1.2));
    let pos, up = 0;
    if (t < 7.8) pos = [S0[0] + x, y, S0[2] + z];
    else {
      const s = slabAt(t), c = Math.cos(s.tilt), sn = Math.sin(s.tilt), lx = p.cell[0] * (1 + gap / (U / 2)), lz = p.cell[1] * (1 + gap / (U / 2));
      const dir = Math.atan2(S0[2], S0[0]), ax = -Math.sin(dir), az = Math.cos(dir), qt = qAxis(ax, 0, az, -s.tilt);
      const v = [lx, up, lz], k = [ax, 0, az], kv = k[0] * v[0] + k[2] * v[2], cr = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
      pos = [0, 1, 2].map(i => s.p[i] + v[i] * c - cr[i] * sn + k[i] * kv * (1 - c));
      q = qMul(qt, qAxis(rx, 0, rz, Math.PI));
    }
    const red = t < 7.8 ? e(t, 4.6 + d * .7, 6.3 + d * .7) : 1;
    const flash = t > HIT ? Math.exp(-(t - HIT) * 7) * .35 : 0;
    R.box(pos, [hw, hy, hw], q, t < 7.8 ? p.col : C.red, C.red, p.col, [lerp(.004, .014, pack), flash, 0, red]);
  }
  /* the light inside */
  if (t > 7.9) {
    const s = slabAt(t), left = 1 - e(t, HIT, HIT + 1.3), k = charge * left, dir = Math.atan2(S0[2], S0[0]);
    if (k > .01) R.box(s.p, [U * 1.97, T2 * .86, U * 1.97], qAxis(-Math.sin(dir), 0, Math.cos(dir), -s.tilt), C.gold, C.gold, C.gold, [.01, k, 0, 0]);
  }
  /* the graphic's two hairlines draw back before the bodies move */
  const hair = 1 - e(t, .75, 1.45);
  if (hair > .01) {
    const ink = C.ink, w = .0035, bar = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0) / 2; R.box([S0[0] + (x0 + x1) / 2 * U, .004, S0[2] + (z0 + z1) / 2 * U], [L * U + w, .004, w], qAxis(0, 1, 0, -Math.atan2(z1 - z0, x1 - x0)), ink, ink, ink, [.001, 0, 0, 0]); };
    const x0 = .5, z0 = -2.5, sz = 2 * hair;
    bar(x0, z0, x0 + sz, z0); bar(x0 + sz, z0, x0 + sz, z0 + sz); bar(x0 + sz, z0 + sz, x0, z0 + sz); bar(x0, z0 + sz, x0, z0);
    bar(-.5, .5, -.5 - 1.9 * hair, .5 + 1.9 * hair);
  }
}

const pulseR = (t) => { const u = Math.max(0, t - HIT - .04); return u ? 1.7 * u + 1.55 * u * u * u : 0; }; /* it gathers speed as it goes */
function cells(R, t) {
  const flat = e(t, 16.55, 17.35);
  if (t < 10.3 || flat >= 1) return;
  const r = pulseR(t);
  for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
    if (!i && !j) continue;
    const L = Math.hypot(i, j); if (L > 10.2) continue;
    const up = e(t, 10.35 + L * .085, 11.25 + L * .085) * (1 - clamp((L - 7.5) / 3.2));
    if (up <= .002) continue;
    const d = lerp(Math.abs(i) + Math.abs(j), L, .35), since = r - d, on = clamp(since / .5);
    const rise = since > 0 ? .2 * (1 - Math.exp(-since * 2.2) * Math.cos(since * 2.6)) * (.75 + .06 * d) : 0;
    const u = t - HIT, crest = u > 0 ? .11 * Math.exp(-((L - u * 7) ** 2) * 1.6) * Math.exp(-u * 1.7) : 0;
    const h = (.2 * up + (rise + crest) * up) * (1 - flat);
    if (h < .004) continue;
    const alb = mix(C.ivory, C.paper, flat);
    R.box([i, h / 2, j], [.455, h / 2, .455], Q1, alb, alb, alb, [.03, 0, on * (1 - flat), 0]);
  }
}

/* the lit grid draws itself as the network, then unfolds into the home screen's own */
const NET0 = 15.75, UNF = [16.75, 17.95];
export const HAND = [18.2, 18.55];
function network(R, t, net) {
  if (t < NET0) return;
  const un = e(t, ...UNF), W = (p) => [(p[0] - 656) / 60, (p[1] - 301) / 60];
  const node = (i) => { const a = W(net.lat[i]), b = W(net.home[i]); return [lerp(a[0], b[0], un), lerp(a[1], b[1], un)]; };
  const y = lerp(.85, .012, e(t, 16.55, 17.35)), head = out(span(t, NET0, 16.9)) * (Math.max(...net.ids.map(i => net.tau[i])) + 400);
  const gold = 1 - e(t, 17.0, 17.9), col = mix(C.ink, C.gold, gold);
  const seg = (A, B, w) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < .001) return; R.box([(A[0] + B[0]) / 2, y, (A[1] + B[1]) / 2], [L / 2 + w, .006, w], qAxis(0, 1, 0, -Math.atan2(B[1] - A[1], B[0] - A[0])), col, col, col, [.001, gold, 0, 0]); };
  for (const [a, b] of net.links) {
    const A = node(a), B = node(b), lx = Math.abs(net.lat[b][0] - net.lat[a][0]), ly = Math.abs(net.lat[b][1] - net.lat[a][1]), len = lx + ly || 1;
    const E = [lerp(B[0], (A[0] + B[0]) / 2, un), lerp(A[1], (A[1] + B[1]) / 2, un)], k = Math.min(.999, Math.max(.001, lx / len));
    const p = clamp((head - net.tau[a]) / len); if (p <= 0) continue;
    const w = lerp(.032, .017, un), mixp = (P, Q, s) => [lerp(P[0], Q[0], s), lerp(P[1], Q[1], s)];
    if (p <= k) seg(A, mixp(A, E, p / (k || 1)), w); else { seg(A, E, w); seg(E, mixp(E, B, (p - k) / ((1 - k) || 1)), w); }
  }
  for (const i of net.ids) {
    if (i === net.root) continue;
    const pop = out(clamp((head - net.tau[i]) / 120)); if (pop <= 0) continue;
    const [x, z] = node(i), s = lerp(.15, .11, un) * pop, c = mix(C.ink, C.gold, gold);
    R.box([x, y + .012, z], [s, .012, s], Q1, c, c, c, [.002, gold, 0, 0]);
    if (un > .02) R.box([x, y + .03, z], [s * .66 * un, .012, s * .66 * un], Q1, C.paper, C.paper, C.paper, [.002, 0, 0, 0]);
  }
  return node(net.root);
}

export function frame(R, t, net, aspect) {
  const v = viewProj(t, aspect);
  R.clear();
  const root = network(R, t, net);
  if (t < 16.55) sculpture(R, t);
  else { /* the square becomes the plant in Essen */
    const k = e(t, 16.55, UNF[1]), s = lerp(U * 2, 1 / 6, k), h = lerp(T2, .03, k), [x, z] = root;
    R.box([x, lerp(REST_Y, h + .03, k), z], [s, h, s], Q1, C.red, C.red, C.red, [.012, 0, 0, 1]);
  }
  cells(R, t);
  const s = slabAt(Math.max(t, 7.8)), charge = e(t, 7.9, 10.6), left = 1 - e(t, HIT, HIT + 1.6);
  const dockI = e(t, 12.55, LOCK + .25) * (1 - e(t, HIT + .1, HIT + .9));
  R.draw(v.M, {
    shadowAt: [v.target[0], 0, v.target[2]], shadowSize: Math.max(2.4, v.H * .95),
    pool: [s.p[0], s.p[1], s.p[2], .95 * charge * left],
    dim: 1 - .3 * charge * (1 - e(t, 14.4, 16.2)),
    ground: [1 - e(t, 16.85, 17.6), e(t, 10.3, 11.6) * (1 - e(t, 16.5, 17.2)), pulseR(t), .9 * (1 - e(t, 16.2, 17))],
    dock: [dockI * .9, e(t, LOCK, STILL), t > HIT ? Math.exp(-(t - HIT) * 5) : 0, 0],
  });
}

export const buildNet = (home) => makeNet(home.cities(), home.edges(), home.root());
/* the home screen counts in frames of the previous film: its land starts at 724, its title at 756 */
export const homeFrame = (t) => Math.min(800, 700 + Math.max(0, t - 17.0) * 31);
export const canvasAlpha = (t) => 1 - io(span(t, ...HAND));
