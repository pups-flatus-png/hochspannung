/* DEC-140: the opening, "Architectural Assembly". One black block lands, is nine pieces, and unfolds: piece after piece
   tips over its outer edge into a flat net round the red core, tips once more into a ring of towers, closes into nodes,
   travels along the axes and locks onto its city while the ivory board rises under it. One camera angle throughout: the
   movement is the pieces'. The stage is the game board itself (board15.js, gl15.js), with its light, shadows, materials
   and buildings; no region pigment. Written in sheet pixels (1180×820, origin at the centre, y down), K converts. */
import { createBoard, warmBoard } from './board15.js';
import { M4, hex } from './gl.js';
import { G } from '../../studio/geo.js';
import { DE } from '../../studio/data-de.js';
import { D } from '../../studio/director.js';
import { CO_BH } from './tokens.js';
import { morphMesh, rect, rgb } from './solid15.js';

export const END = 6.5;
const SHEET = -.075, SUNK = -.14, FY = .03, FOV = .32, PITCH = 1.0, CERAMIC = 4, PIECE = 6, CONTACT = 7;
const clamp = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
const span = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, p) => a + (b - a) * p;
const glide = (p) => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
const settle = (p) => 1 - (1 - p) ** 4;
const drive = (p) => p === 1 ? 1 : p < .5 ? 2 ** (20 * p - 10) / 2 : (2 - 2 ** (-20 * p + 10)) / 2;
const fall = (p) => p * p * p;
/* a magnetic lock: it gathers speed into the seat, stops dead and gives one small knock back */
const snap = (p) => p < .8 ? (p / .8) ** 2.4 : 1 - .022 * Math.sin(Math.PI * (p - .8) / .2);
/* a region seats itself like a plate: accelerating up, a stop, one small knock */
const seat = (p) => p < .78 ? (p / .78) ** 2.2 : 1 + .05 * Math.sin(Math.PI * (p - .78) / .22);
const C = { ink: rgb('#2B2A28'), red: rgb('#D7301F'), yellow: rgb('#F1BE00'), blue: rgb('#1E4D9F') };

const byName = (n) => (DE.cities.find(c => c.name === n) || DE.cities[0]).id;
const SRC = byName('Essen');
const HUBS = ['Hamburg', 'Berlin', 'Dresden', 'München', 'Stuttgart', 'Frankfurt', 'Hannover', 'Nürnberg'].map(byName);

/* ---------- the nine pieces ---------- */
/* cut from a 200 block: [x, y, w, d]. The first eight become hubs, the ninth is the core that becomes the plant */
const CUT = [[-60, -55, 80, 90], [-60, 15, 80, 50], [15, -70, 70, 60], [75, -70, 50, 60], [70, 0, 60, 80], [70, 70, 60, 60], [0, 70, 80, 60], [-70, 70, 60, 60], [10, 0, 60, 80]];
const COL = [C.blue, C.ink, C.yellow, C.ink, C.red, C.blue, C.yellow, C.ink, C.red];
/* outward edge each piece tips over, and the order: once round the block */
const TIP = [[-1, 0], [-1, 0], [0, -1], [0, -1], [1, 0], [1, 0], [0, 1], [0, 1]];
const ROUND = [2, 3, 4, 5, 6, 7, 1, 0];
const lockAt = (i) => i === 8 ? 5.3 : 4.95 + i * .045;
/* where a box comes to lie after tipping a quarter turn over that edge: its height becomes its length along the way */
const tipped = (s, [dx, dy]) => dx ? { ...s, x: s.x + dx * (s.L + s.h) / 2, L: s.h, h: s.L } : { ...s, y: s.y + dy * (s.T + s.h) / 2, T: s.h, h: s.T };

function pieces(at) {
  return CUT.map(([x, y, w, d], i) => {
    const base = { x, y, ...rect(w, d), h: 150, z: 190, rz: 0, b: 0, c: C.ink };
    const m = [[0, .42, { z: 0 }, fall], [.42, .12, { h: 141 }, settle], [.54, .2, { h: 150 }, glide], /* lands, gives, holds */
      [.62, .2, { x: x * 1.03, y: y * 1.03, b: 3 }, snap]]; /* the cuts open */
    if (i < 8) {
      const n = ROUND.indexOf(i);
      m.push([.84 + n * .11, .44, { tip: TIP[i] }, snap], [.84 + n * .11, .22, { c: COL[i] }, glide]);
      m.push([2.08 + n * .09, .46, { tip: TIP[i] }, snap]);
    } else m.push([.84, .3, { c: COL[i] }, glide], [1.1, .7, { h: 112 }, glide], [2.3, .6, { h: 164 }, glide]);
    /* close up, travel along the axes, lock onto the city as the footprint of a real building */
    const [hx, hy] = i === 8 ? at[SRC] : at[HUBS[i]], go = 3.18 + i * .035, r = i === 8 ? 31 : 20;
    m.push([go, .58, { L: r, T: r, h: i === 8 ? 24 : 15, z: 26 }, glide], [go + .08, .5, { x: hx }, drive], [go + .38, .5, { y: hy }, drive],
      [lockAt(i) - .42, .3, { L: 13, T: 13, h: 6 }, glide], [lockAt(i) - .17, .17, { z: 0 }, fall]);
    return { base, moves: m };
  });
}

function state({ base, moves }, t) {
  let s = { ...base };
  for (const [from, dur, to, ease] of moves) {
    if (t <= from) continue;
    const p = span(t, from, from + dur), e = ease(p);
    if (to.tip) { if (p < 1) s.fold = { dir: to.tip, angle: e * Math.PI / 2 }; else { s = tipped(s, to.tip); delete s.fold; } continue; }
    for (const k in to) s[k] = k === 'c' ? s.c.map((v, j) => lerp(v, to.c[j], e)) : lerp(s[k], to[k], e);
  }
  return s;
}

/* the drawn lines: where each piece is about to lie, and the conductors from the plant to the hubs and between them */
function lines(P, S, t, ground) {
  const out = [];
  const bar = (ax, ay, bx, by, { from = 0, to = 1, w = 1.6, h = 1, z = 0 } = {}) => {
    if (to - from <= .002) return;
    const x0 = ax + (bx - ax) * from, y0 = ay + (by - ay) * from, x1 = ax + (bx - ax) * to, y1 = ay + (by - ay) * to;
    out.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z, rz: Math.atan2(-(y1 - y0), x1 - x0) * 180 / Math.PI, ...rect(Math.hypot(x1 - x0, y1 - y0), w), h, c: C.ink });
  };
  for (let n = 0; n < 8; n++) {
    const i = ROUND[n], s = tipped(state(P[i], .84), TIP[i]), a = .66 + n * .11;
    const on = glide(span(t, a, a + .28)), off = glide(span(t, a + .5, a + .85));
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [s.x + u * s.L / 2, s.y + v * s.T / 2]);
    q.forEach((p, k) => bar(...p, ...q[(k + 1) % 4], { from: off, to: on }));
  }
  const wire = (a, b, on, gone, w) => {
    if (on <= 0 || gone >= 1) return;
    const o = { w, h: 2.5, z: ground + 1 }, l = Math.abs(b.x - a.x) / (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) || 1);
    bar(a.x, a.y, b.x, a.y, { ...o, from: span(gone, 0, l), to: span(on, 0, l) });
    bar(b.x, a.y, b.x, b.y, { ...o, from: span(gone, l, 1), to: span(on, l, 1) });
  };
  for (let i = 0; i < 8; i++) wire(S[8], S[i], drive(span(t, 3.6 + i * .045, 4.15 + i * .045)), glide(span(t, 4.25 + i * .02, 4.65 + i * .02)), 2);
  [[0, 1], [1, 2], [2, 7], [7, 3], [3, 4], [4, 5], [5, 6], [6, 0]].forEach(([i, j], n) => wire(S[i], S[j], drive(span(t, 3.85 + n * .04, 4.35 + n * .04)), glide(span(t, 4.2 + n * .02, 4.6 + n * .02)), 1.5));
  return out;
}

/* ---------- the stage ---------- */
/* tipping about the piece's outer bottom edge: a turn by `angle` about the horizontal axis (up × way) through that edge */
function hinge(px, py, pz, [ux, uz], angle) {
  const ax = uz, az = -ux, c = Math.cos(angle), s = Math.sin(angle), k = 1 - c;
  const R = [c + ax * ax * k, az * s, az * ax * k, 0, -az * s, c, ax * s, 0, ax * az * k, -ax * s, c + az * az * k, 0, 0, 0, 0, 1];
  return M4.mul([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, px, py, pz, 1], M4.mul(R, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -px, -py, -pz, 1]));
}

function createStage(canvas) {
  D.reduced = true; /* the board places its own pieces at once; all motion here is the intro's timeline (this page is its own) */
  const cos = Object.keys(CO_BH), regions = Object.keys(DE.regions), cities = [SRC, ...HUBS];
  const owners = Object.fromEntries(cities.map((id, i) => [id, i ? [i % Math.min(6, cos.length)] : [0, 1, 2]])); /* the plant grows the three-building landmark */
  const view = { players: cos.slice(0, 6).map(co => ({ co, cities: [], links: [] })), regions, round: 4, step: 1 };
  const board = createBoard(canvas, view, { owners, me: 0, names: () => 'all' });
  const R = board.R;
  if (R.gl.none) return null;
  const LOOK = R.look;
  LOOK.vig = 0; /* the sheet around the board is one even tone, like the menu's paper */
  LOOK.bloom = 0; /* nothing is supplied yet: without this a window's glint flares */
  LOOK.matC = [LOOK.matC[0], LOOK.matC[1], 0, LOOK.matC[3]]; /* ivory board, no region pigment */
  const { P } = board.geom(), own = R.items.slice();

  /* sheet pixels to board units: the country stands where the flat sheet draws it (draft15 BOX), so the hand-off matches */
  const xs = DE.cities.map(c => P[c.id][0]), zs = DE.cities.map(c => P[c.id][1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const K = Math.max((x1 - x0) / 470, (z1 - z0) / 560);
  const tx = (x0 + x1) / 2 - 242 * K, tz = (z0 + z1) / 2 + 2 * K, DIST = 820 * K / (2 * Math.tan(FOV / 2));
  const P0 = pieces(Object.fromEntries(DE.cities.map(c => [c.id, [(P[c.id][0] - tx) / K, (P[c.id][1] - tz) / K]])));

  /* the region under a point, as the renderer decides it: the nearest city's */
  const regionOf = (x, z) => { let best = 1e9, r = 0; for (const c of DE.cities) { const d = (P[c.id][0] - x) ** 2 + (P[c.id][1] - z) ** 2; if (d < best) { best = d; r = regions.indexOf(c.reg); } } return r; };
  /* regions come up outwards from the plant's */
  const order = regions.map((reg, i) => [i, Math.min(...DE.cities.filter(c => c.reg === reg).map(c => Math.hypot(P[c.id][0] - P[SRC][0], P[c.id][1] - P[SRC][1])))]).sort((a, b) => a[1] - b[1]).map(([i]) => i);
  const rank = []; order.forEach((r, n) => rank[r] = n);
  const liftAt = (r, t) => SUNK * (1 - seat(span(t, 4.15 + rank[r] * .085, 4.75 + rank[r] * .085)));

  const flat = R.mesh(new G().quad([-.5, 0, -.5], [-.5, 0, .5], [.5, 0, .5], [.5, 0, -.5], [1, 1, 1, 1]).out());
  const sheet = R.add(flat, M4.id(), [...hex('#E7E5DF').slice(0, 3), 1], [0, 1, 0, CERAMIC]); /* lit, this lands on --paper */

  const solid = () => { const m = morphMesh(R, K); return { m, it: R.add(m.mesh, M4.id(), [1, 1, 1, 1], [0, 1, 0, PIECE]) }; };
  const modules = Array.from({ length: 9 }, () => ({ ...solid(), blob: R.add(flat, M4.id(), [1, 1, 1, 0], [.02, 0, 0, CONTACT]) }));
  const drawn = [];

  /* the board's own buildings on the hubs and the plant, found where the board put them */
  const near = (it, id) => Math.hypot(it.m[12] - P[id][0], it.m[14] - P[id][1]) < .2;
  const buildings = cities.flatMap((id, i) => {
    const blobs = own.filter(it => it.ex[3] === CONTACT && near(it, id) && it.ex[1] > .2 && it.m[13] > FY * .9);
    return own.filter(it => it.ex[3] === PIECE && near(it, id)).map((it, n) => ({ it, blob: blobs[n], m: it.m.slice(), lock: lockAt(i === 0 ? 8 : i - 1) + n * .09, module: i === 0 ? 8 : i - 1, pigment: null }));
  });
  own.filter(it => it.ex[3] === 8).forEach(it => it.visible = false); /* light pools: nothing is affordable in an opening */

  let T = 0, nudge = 0;
  const place = (s, o) => {
    /* a solid stands on the sheet, or on the country once that has risen past it */
    const x = tx + s.x * K, z = tz + s.y * K, y = SHEET + (s.z || 0) * K, lift = R.lift[regionOf(x, z)];
    const changed = o.m.shape({ a: 0, p: 0, ...s });
    o.it.visible = s.L > .05 && s.T > .05 && s.h > .05;
    o.it.tint = [...s.c, 1];
    o.it.m = o.m.matrix(x, y - lift, z, s.rz);
    if (s.fold) { const [dx, dy] = s.fold.dir; o.it.m = M4.mul(hinge(x + dx * s.L / 2 * K, y - lift, z + dy * s.T / 2 * K, s.fold.dir, s.fold.angle), o.it.m); }
    if (changed) o.it.m[13] += (nudge ^= 1) * 1e-6; /* a new shape needs a new shadow map */
    return { x, z, y };
  };

  board.onFrame = null;
  R.onFrame = () => {
    const rise = glide(span(T, 4.15, 5.2)), ground = (-SHEET / K) * rise;
    /* a plate passes the sheet in one step: flush, they would flicker */
    for (let r = 0; r < regions.length; r++) { const l = liftAt(r, T); R.lift[r] = Math.abs(l - SHEET) < .004 ? SHEET + .004 : l; }
    /* one camera angle; it only draws back a little as the network spreads */
    Object.assign(R.cam, { tx, tz, ty: 0, yaw: 0, pitch: PITCH, dist: DIST / lerp(1.1, 1, glide(span(T, 3.1, 4.9))), fov: FOV });
    sheet.m = M4.trs(tx, SHEET - R.lift[regionOf(tx, tz)], tz, 0, 4000 * K, 1, 3200 * K);
    const S = P0.map(p => state(p, T));
    S.forEach((s, i) => {
      const o = modules[i], done = buildings.some(q => q.module === i && T >= q.lock);
      const at = place({ ...s, z: s.z + rise * (FY - SHEET) / K }, o);
      if (done) o.it.visible = false;
      const h = Math.max(0, s.z) * K;
      o.blob.visible = o.it.visible && !s.fold;
      o.blob.m = M4.trs(at.x, at.y + .001 - h - R.lift[regionOf(at.x, at.z)], at.z, 0, s.L * K + .05, 1, s.T * K + .05);
      o.blob.ex = [.03, .3 * (.04 / (.04 + h)), 0, CONTACT];
      buildings.forEach(q => { if (q.module === i) q.pigment = o.it.tint; });
    });
    const L = lines(P0, S, T, ground);
    L.forEach((s, i) => place(s, drawn[i] ||= solid()));
    for (let i = L.length; i < drawn.length; i++) drawn[i].it.visible = false;
    for (const b of buildings) {
      const after = T - b.lock, on = after >= 0;
      b.it.visible = on; if (b.blob) b.blob.visible = on;
      if (!on) continue;
      /* contact, a small give and a knock back: the magnetic lock */
      const give = after < .26 ? Math.sin(after / .26 * Math.PI * 2) * (1 - after / .26) * .014 : 0;
      const m = b.m.slice(); m[13] = FY - give * .4; for (const j of [4, 5, 6]) m[j] *= 1 - give * 4;
      b.it.m = m; b.it.tint = b.pigment || b.it.tint;
    }
  };
  return { R, set(t) { T = t; R.invalidate(); } };
}

/* ---------- playback ---------- */
const frames = (n) => new Promise(res => { const f = () => n-- ? requestAnimationFrame(f) : res(); f(); });

/* tell('play') as the first frame is up, tell('end') when the film has run; tell('fail') if there is no 3D board */
export async function run(canvas, tell) {
  await warmBoard(); /* the board's geometry is built in a worker: the page stays live meanwhile */
  const stage = createStage(canvas);
  if (!stage) return tell('fail');
  const R = stage.R;
  let t = 0, done = false, release = null, last = 0;
  const stop = () => { done = true; release?.(); release = null; };
  window.intro = {
    stage,
    skip() { stop(); stage.set(END); },
    at(s) { stop(); stage.set(s); return frames(2); }, /* stills and recordings */
    destroy() { stop(); R.destroy(); },
  };
  stage.set(0); R.resize(); await frames(2); /* shaders compile before the clock starts */
  if (done) return;
  tell('play'); release = R.hold(); last = performance.now();
  requestAnimationFrame(function tick(now) {
    if (done) return;
    t = Math.min(END, t + Math.max(0, Math.min(now - last, 50)) / 1000); last = now; /* a hitch pauses the film, it never jumps */
    stage.set(t);
    if (t < END) requestAnimationFrame(tick); else { stop(); tell('end'); }
  });
}
