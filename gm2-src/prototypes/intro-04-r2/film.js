/* Cinematic Intro 04, round 2 (user notes, 16 Dec): black → a pulse → the round composition of the current intro in 3D →
   one cube that is placed like a city (four light streams, Magnetic Lock) → ripples power the grid → the home screen.
   One shot, a pure function of time t in seconds. */
import { track, clamp, span, lerp, out, io } from '../../bauhaus/r15/intro16/film.js';
import { makeNet } from '../../bauhaus/r15/intro16/ending.js';
import { rgb, mix } from '../../bauhaus/r15/intro16/draw.js';

export const END = 22.4;
export const CHAPTERS = [['Pulse', 0], ['Object', 3], ['Cube', 9.5], ['Lock', 13.3], ['Impact', 15.7], ['Grid', 16.2], ['Home', 18.6]];
const lin = (h) => rgb(h).map(v => v ** 2.2);
const C = { red: lin('#E5212D'), blue: lin('#1765D6'), yellow: lin('#F6B712'), black: lin('#242429'), line: lin('#CFC6B8'), gold: lin('#F1BE00') };
const FLAT = { red: rgb('#E5212D'), ink: rgb('#141112'), paper: rgb('#F7EAE1'), gold: rgb('#F1BE00') }; /* after daybreak: screen colours */
const sm = (p) => p * p * p * (p * (6 * p - 15) + 10);
const e = (t, a, b) => sm(span(t, a, b));

const Y0 = 1.75, CUBE = .42, REST_Y = CUBE; /* the object floats here; the cube's half side */
const LOCK = 13.3, STILL = 15.02, DROP = 15.48, HIT = 15.7;
const bodyY = (t) => {
  if (t < 3.3) return lerp(.02, Y0, e(t, 2.45, 3.3));
  if (t < LOCK) return Y0 + .035 * Math.sin((t - 3.3) * 1.15) * (1 - e(t, 12.4, LOCK));
  if (t < STILL) return lerp(Y0, 1.55, e(t, LOCK, STILL));
  if (t < DROP) return 1.55 + .11 * out(span(t, STILL + .2, DROP));
  if (t < HIT) return lerp(1.66, REST_Y, span(t, DROP, HIT) ** 3);
  return REST_Y - .04 * Math.exp(-(t - HIT) * 10) * Math.sin((t - HIT) * 32);
};

/* ---------- camera: target y, height of the frame at the target, azimuth (turns), elevation (negative: from below), fov, target x, z ---------- */
const HOME_C = [(590 - 656) / 60, (410 - 301) / 60];
const cam = track([
  [0, .25, 3.6, -.06, 16, 34, 0, 0], [2.4, .5, 3.3, -.04, 9, 34, 0, 0], [3.6, Y0, 3.5, -.02, -7, 34, 0, 0], [5.2, Y0, 3.15, .02, -13, 36, 0, 0],
  [7.0, Y0, 3.05, .34, -17, 40, 0, 0], [8.6, Y0, 3.2, .72, 8, 38, 0, 0], [10.0, Y0, 2.75, .97, -6, 36, 0, 0], [11.7, Y0, 2.15, 1.07, -15, 38, 0, 0],
  [13.3, 1.5, 2.9, 1.12, -4, 38, 0, 0], [15.0, .85, 3.55, 1.07, 14, 36, 0, 0], [15.6, .8, 3.3, 1.055, 15, 35, 0, 0], [16.1, .45, 3.9, 1.04, 21, 36, 0, 0],
  [17.3, .2, 7.8, .99, 38, 38, 0, 0], [18.6, .05, 11.6, .99, 62, 27, -.3, .6], [19.75, 0, 820 / 60, 1, 90, 6, HOME_C[0], HOME_C[1]], [END, 0, 820 / 60, 1, 90, 6, HOME_C[0], HOME_C[1]],
]);
function camera(t, aspect) {
  let [ty, H, az, el, fov, tx, tz] = cam(t);
  if (t > HIT) ty += .07 * Math.exp(-(t - HIT) * 8) * Math.sin((t - HIT) * 44);
  const a = az * Math.PI * 2, b = Math.min(90, el) * Math.PI / 180, V0 = fov * Math.PI / 180, dist = H / (2 * Math.tan(V0 / 2));
  const roll = .06 * Math.sin(Math.PI * span(t, 5, 10)) - .045 * Math.sin(Math.PI * span(t, 15.8, 19.6));
  const f = [-Math.cos(b) * Math.sin(a), -Math.sin(b), -Math.cos(b) * Math.cos(a)], r0 = [Math.cos(a), 0, -Math.sin(a)];
  const u0 = [r0[1] * f[2] - r0[2] * f[1], r0[2] * f[0] - r0[0] * f[2], r0[0] * f[1] - r0[1] * f[0]];
  const c = Math.cos(roll), s = Math.sin(roll), r = r0.map((v, i) => v * c + u0[i] * s), u = u0.map((v, i) => v * c - r0[i] * s);
  const eye = [tx - f[0] * dist, ty - f[1] * dist, tz - f[2] * dist], d = (v) => v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2];
  const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -d(r), -d(u), d(f), 1];
  const n = Math.max(.05, dist - 14), z = dist + 40, g = 1 / Math.tan(V0 / 2);
  const P = [g / aspect, 0, 0, 0, 0, g, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0];
  const M = new Float32Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) M[i * 4 + j] = P[j] * V[i * 4] + P[4 + j] * V[i * 4 + 1] + P[8 + j] * V[i * 4 + 2] + P[12 + j] * V[i * 4 + 3];
  return { M, eye, target: [tx, ty, tz], H };
}

const qAxis = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const Q1 = [0, 0, 0, 1];
const rot = (q, v) => { const [x, y, z, w] = q, c = [y * v[2] - z * v[1] + w * v[0], z * v[0] - x * v[2] + w * v[1], x * v[1] - y * v[0] + w * v[2]];
  return [v[0] + 2 * (y * c[2] - z * c[1]), v[1] + 2 * (z * c[0] - x * c[2]), v[2] + 2 * (x * c[1] - y * c[0])]; };

/* ---------- the object: red sphere, blue bowl, black bowl, yellow plate, a square and a circle in line ---------- */
function object(R, t) {
  if (t < 2.45) { /* the pulse: a point of light in the floor that beats twice */
    const beat = (a) => t > a ? Math.exp(-(t - a) * 3.2) * out(span(t, a, a + .12)) : 0, k = beat(.55) + beat(1.55);
    const s = .015 + .075 * k;
    if (k > .005) R.box([0, .03, 0], [s, s, s], Q1, C.gold, [s, 1, 0, 0], undefined, undefined, true);
    return;
  }
  const y = bodyY(t), born = e(t, 2.9, 3.7);
  const close = e(t, 9.5, 10.5);       /* the bowls close */
  const square = e(t, 10.35, 11.9);    /* the sphere they make contracts and squares off */
  const sway = Math.sin(Math.PI * e(t, 4.8, 9.4)); /* gimbal: each part turns on its own axis and comes back */
  const P = [0, y, 0];
  if (t < 10.6) {
    /* black bowl: the upper half, leaning, open towards the front */
    const gB = e(t, 3.45, 4.7), rB = lerp(.3, 1, gB) * lerp(1, .76, square);
    if (gB > 0) { const q = qMul(qAxis(0, 1, 0, .9 * sway), qAxis(0, 0, 1, .38 + 1.1 * sway));
      R.box(P, [rB, rB, rB], q, C.black, [rB, 0, 0, .9], [0, -1, 0, lerp(lerp(-1.02, 0, gB), 1.05, close)], [0, 0, 1, lerp(.03, 1.05, close)], true); }
    const gU = e(t, 3.25, 4.4), rU = lerp(.26, .68, gU);
    if (gU > 0) { const q = qMul(qAxis(1, 0, 0, -1.25 * sway), qAxis(0, 1, 0, -.7 * sway));
      R.box(P, [rU, rU, rU], q, C.blue, [rU, 0, 0, .8], [1, 0, 0, lerp(lerp(-1.02, 0, gU), 1.05, close)], [0, 0, 1, lerp(.03, 1.05, close)], true); }
    /* red: first the pulse's own light, then pigment */
    const rR = lerp(.09, .27, born);
    R.box(P, [rR, rR, rR], Q1, C.red.map(v => v * lerp(1, 2.6, born)), [rR, 1 - e(t, 2.95, 3.55), 0, 1], undefined, undefined, true);
    /* yellow plate, behind */
    const gY = e(t, 3.9, 5.0) * (1 - e(t, 9.3, 10.1));
    if (gY > 0) { const q = qAxis(0, 1, 0, -1.4 * sway), o = rot(q, [-.62, .62, -.55]);
      R.box([o[0], y + o[1], o[2]], [.5 * gY, .5 * gY, .012], q, C.yellow, [.004, 0, 0, .4]); }
    /* the square and the circle, drawn in line, turning against each other */
    const draw = e(t, 4.0, 5.3) * (1 - e(t, 9.2, 10.0));
    if (draw > 0) {
      const col = C.line, w = .006, qs = qAxis(0, 1, 0, 1.7 * sway), qc = qMul(qAxis(1, 0, 0, 1.45 * sway), qAxis(0, 1, 0, -.6 * sway));
      const bar = (q, A, B) => { const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, A[2]], o = rot(q, m), L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        R.box([o[0], y + o[1], o[2]], [L / 2 + w, w, w], qMul(q, qAxis(0, 0, 1, Math.atan2(B[1] - A[1], B[0] - A[0]))), col, [.002, .12, 0, 0]); };
      const S = 1.0, K = [[-S, S], [S, S], [S, -S], [-S, -S], [-S, S]];
      for (let i = 0; i < 4; i++) { const p = clamp(draw * 4 - i); if (p > 0) bar(qs, [...K[i], .34], [lerp(K[i][0], K[i + 1][0], p), lerp(K[i][1], K[i + 1][1], p), .34]); }
      const N = 120, Rr = 1.5, pt = (u) => [Math.cos(u) * Rr, Math.sin(u) * Rr, 0];
      for (let i = 0; i < N * draw; i++) bar(qc, pt(i / N * Math.PI * 2 + 2), pt(Math.min(i + 1, N * draw) / N * Math.PI * 2 + 2));
    }
  } else {
    /* one body: black sphere → red cube */
    const half = lerp(.76, CUBE, square), fil = lerp(half, .028, out(square)), red = e(t, 10.7, 11.75);
    const charge = e(t, 11.7, 13.2) * (1 - e(t, HIT, HIT + .7)), flash = t > HIT ? Math.exp(-(t - HIT) * 14) * .12 : 0;
    const seam = Math.sin(Math.PI * red) * .05, q = qAxis(0, 1, 0, -.5 * Math.PI * (1 - square));
    if (t < 18.6) R.box(P, [half, half, half], q, mix(C.black, C.red, red), [fil, flash + seam, charge, .9], undefined, undefined, t < 11.95);
  }
  /* four light streams from the cube's underside to the corners of the square it is meant for */
  if (t > LOCK && t < HIT + .1) {
    const k = e(t, LOCK, LOCK + .7) * (1 - e(t, DROP + .12, HIT + .08)), close2 = e(t, LOCK, STILL), c = CUBE * .93, sq = lerp(.82, .5, close2);
    const reach = out(span(t, LOCK, LOCK + .55));
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, z], i) => {
      const A = [x * c, y - CUBE * .96, z * c], B = [x * sq, .004, z * sq];
      R.ray(A, A.map((v, j) => lerp(v, B[j], reach)), .075, k * (.75 + .5 * close2), i * .23);
    });
  }
}

const rippleR = (t) => { const u = Math.max(0, t - HIT - .03); return u ? 2.1 * u + 1.5 * u * u * u : 0; }; /* it gathers speed */
function nodes(R, t) {
  const flat = e(t, 18.55, 19.35), r = rippleR(t);
  if (!r || flat >= 1) return;
  for (let i = -10; i <= 9; i++) for (let j = -10; j <= 9; j++) {
    const x = i + .5, z = j + .5, L = Math.hypot(x, z); if (L > 10.5) continue;
    const since = r - lerp(Math.abs(x) + Math.abs(z), L, .35); if (since <= 0) continue;
    const up = (1 - Math.exp(-since * 2.4) * Math.cos(since * 2.8)) * (1 - clamp((L - 7.5) / 3)) * (1 - flat);
    const h = .09 * up * (.8 + .05 * L); if (h < .004) continue;
    R.box([x, h, z], [.085, h, .085], Q1, C.gold, [.02, .25 + .75 * Math.exp(-since * .8), 0, .6]);
  }
}

const NET0 = 17.75, UNF = [18.95, 20.15];
export const HAND = [20.4, 20.75];
function network(R, t, net) {
  if (t < NET0) return null;
  const un = e(t, ...UNF), W = (p) => [(p[0] - 656) / 60, (p[1] - 301) / 60], day = e(t, 18.6, 19.5);
  const node = (i) => { const a = W(net.lat[i]), b = W(net.home[i]); return [lerp(a[0], b[0], un), lerp(a[1], b[1], un)]; };
  const y = lerp(.55, .012, e(t, 18.55, 19.35)), head = out(span(t, NET0, 18.9)) * (Math.max(...net.ids.map(i => net.tau[i])) + 400);
  const glow = 1 - e(t, 19.0, 19.9), col = mix(FLAT.ink, C.gold, glow);
  const seg = (A, B, w) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < .001) return; R.box([(A[0] + B[0]) / 2, y, (A[1] + B[1]) / 2], [L / 2 + w, .006, w], qAxis(0, 1, 0, -Math.atan2(B[1] - A[1], B[0] - A[0])), col, [.001, glow, 0, 0]); };
  for (const [a, b] of net.links) {
    const A = node(a), B = node(b), lx = Math.abs(net.lat[b][0] - net.lat[a][0]), ly = Math.abs(net.lat[b][1] - net.lat[a][1]), len = lx + ly || 1;
    const E = [lerp(B[0], (A[0] + B[0]) / 2, un), lerp(A[1], (A[1] + B[1]) / 2, un)], k = Math.min(.999, Math.max(.001, lx / len));
    const p = clamp((head - net.tau[a]) / len); if (p <= 0) continue;
    const w = lerp(.03, .017, un), at = (P, Q, s) => [lerp(P[0], Q[0], s), lerp(P[1], Q[1], s)];
    if (p <= k) seg(A, at(A, E, p / k), w); else { seg(A, E, w); seg(E, at(E, B, (p - k) / (1 - k)), w); }
  }
  for (const i of net.ids) {
    if (i === net.root) continue;
    const pop = out(clamp((head - net.tau[i]) / 120)); if (pop <= 0) continue;
    const [x, z] = node(i), s = lerp(.14, .11, un) * pop;
    R.box([x, y + .012, z], [s, .012, s], Q1, col, [.002, glow, 0, 0]);
    if (day > .02) R.box([x, y + .03, z], [s * .66 * day, .012, s * .66 * day], Q1, FLAT.paper, [.002, 0, 0, 0]);
  }
  return node(net.root);
}

export function frame(R, t, net, aspect) {
  const c = camera(t, aspect);
  R.clear();
  const root = network(R, t, net);
  object(R, t);
  if (t >= 18.6) { /* the cube becomes the plant in Essen */
    const k = e(t, 18.6, UNF[1]), s = lerp(CUBE, 1 / 6, k), h = lerp(CUBE, .03, k), [x, z] = root;
    R.box([x, h + .03 * k, z], [s, h, s], Q1, mix(C.red, FLAT.red, e(t, 18.9, 19.6)), [.02, 0, 0, .9 * (1 - k)]);
  }
  nodes(R, t);
  const beat = (a) => t > a ? [(t - a) * 2.6, Math.exp(-(t - a) * 1.5)] : [0, 0], b1 = beat(.55), b2 = beat(1.55);
  const charge = e(t, 11.7, 13.2) * (1 - e(t, HIT + .2, HIT + 1.6)), y = bodyY(t);
  const spark = t < 2.45 ? 0 : (1 - e(t, 3.1, 3.9)) * .8;
  const night = 1 - e(t, 18.6, 19.25);
  R.draw(c, {
    t, night, day: e(t, 18.75, 19.45), fade: 1,
    bloom: .5 * (1 - e(t, 18.6, 19.5)),
    shadowAt: [c.target[0], 0, c.target[2]], shadowSize: Math.max(2.6, c.H * .95),
    pool: [0, t > DROP ? y + 1.1 : y, 0, (1.1 * charge + spark) * (1 - .7 * e(t, DROP, HIT))],
    beat: [b1[0], b2[0], b1[1], b2[1]],
    dawn: t < 18.45 ? 0 : 19 * e(t, 18.45, 19.6),
    ground: [1 - e(t, 19.5, 19.95), e(t, 11.5, 13.6), rippleR(t), 1 - e(t, 18.3, 19.1)],
    dock: [e(t, LOCK + .2, LOCK + .9) * (1 - e(t, HIT + .1, HIT + 1)) * .85, e(t, LOCK, STILL), t > HIT ? Math.exp(-(t - HIT) * 6) * .5 : 0, 0],
  });
}

export const buildNet = (home) => makeNet(home.cities(), home.edges(), home.root());
export const homeFrame = (t) => Math.min(800, 700 + Math.max(0, t - 19.2) * 31);
export const canvasAlpha = (t) => 1 - io(span(t, ...HAND));
