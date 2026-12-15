/* Motion Identity: the shared stage of the three concepts (review studio only, not in the game).
   One renderer: the game board's (board15/gl15), so materials, light and shadow are the game's own. Every frame is a pure
   function of the time, so a concept can be scrubbed. Units: "sheet px" (1180×820, x right, y down, h towards the viewer),
   origin at the symbol's place on the map. */
import { createBoard, warmBoard } from '../../bauhaus/r15/board15.js';
import { M4, hex } from '../../bauhaus/r15/gl.js';
import { morphMesh, rect, sector, arc, rgb } from '../../bauhaus/r15/solid15.js';
import { G as Geo } from '../../studio/geo.js';
import { DE } from '../../studio/data-de.js';
import { D } from '../../studio/director.js';
import { CO_BH } from '../../bauhaus/r15/tokens.js';

export { rect, sector, arc };
export const TAU = Math.PI * 2;
export const clamp = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
export const span = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, p) => a + (b - a) * p;
export const E = {
  io: (p) => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2,
  out: (p) => p >= 1 ? 1 : 1 - 2 ** (-9 * p), /* the reference's quick arrival and long settle */
  in: (p) => p * p * p,
  /* gathers speed, stops dead, one small knock back */
  snap: (p) => p < .8 ? (p / .8) ** 2.4 : 1 - .03 * Math.sin(Math.PI * (p - .8) / .2),
};
/* 0→1 over [a, a+d] */
export const go = (t, a, d, ease = E.io) => ease(span(t, a, a + d));
export const C = { ink: rgb('#2B2A28'), red: rgb('#D7301F'), yellow: rgb('#F1BE00'), blue: rgb('#1E4D9F'), ivory: rgb('#EDE6D6'), paper: rgb('#E7E5DF'), stone: rgb('#A89E8B') };
export const mix = (a, b, p) => a.map((v, i) => lerp(v, b[i], p));

/* ---------- the brand symbol, at the logo's own proportions (start.js, 40 units between cities) ---------- */
export const U = 43; /* sheet px between two nodes */
export const ROUTE = [[2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [1, 1]];
export const cell = (k) => [(ROUTE[k][0] - 1) * U, (ROUTE[k][1] - 1) * U];
export const LOGO = { bar: U * 9 / 40, node: U * 16 / 40, plant: U * 26 / 40, sun: U * 14 / 40, ring: U * 16 / 40 };

/* The symbol as solids. draw(pose) gives each part a chance to say how it stands this frame:
   pose(kind, k) → null (not there) or {grow 0..1 (bars, along the route), x, y, z (offset, lift), h (height), s (scale), spin, c (colour), warm} */
export function symbol(f) {
  const bars = Array.from({ length: 8 }, () => f.solid()), nodes = Array.from({ length: 7 }, () => f.solid());
  const plant = f.solid(), sun = f.solid(), ring = f.solid();
  const M = f.M;
  const put = (o, x, y, shape, c, p) => {
    const s = p.s ?? 1;
    o.set({ ...shape, h: (p.h ?? shape.h) }, M.chain(M.at(x + (p.x || 0), y + (p.y || 0), p.z || 0), M.spin(p.spin || 0), M.size(s)), p.c || c, p);
  };
  return {
    draw(pose) {
      for (let k = 0; k < 8; k++) {
        const p = pose('bar', k); if (!p) continue;
        const [ax, ay] = cell(k), [bx, by] = cell(k + 1), g = p.grow ?? 1, ex = lerp(ax, bx, g), ey = lerp(ay, by, g);
        if (g <= 0) continue;
        put(bars[k], (ax + ex) / 2, (ay + ey) / 2, { ...rect(Math.hypot(ex - ax, ey - ay) + LOGO.bar, LOGO.bar), h: 10 }, C.ink, { ...p, spin: (p.spin || 0) + (ax === bx ? Math.PI / 2 : 0) });
      }
      for (let k = 1; k < 8; k++) { const p = pose('node', k); if (p) put(nodes[k - 1], ...cell(k), { ...rect(LOGO.node, LOGO.node), h: 17 }, C.ink, p); }
      let p = pose('plant', 8); if (p) put(plant, ...cell(8), { ...rect(LOGO.plant, LOGO.plant), h: 30 }, C.red, p);
      p = pose('sun', 0); if (p) { put(ring, ...cell(0), { ...sector(LOGO.ring), h: 13 }, C.ink, { ...p, c: null }); put(sun, ...cell(0), { ...sector(LOGO.sun), h: 16 }, C.yellow, p); }
    },
  };
}
/* the ignition as it runs round the symbol from the sun to the plant: part k lights, then rests */
export const lit = (t, ig, k, base) => { const a = ig + k * .055, p = span(t, a, a + .12) * (1 - E.io(span(t, a + .25, a + .8))); return { c: mix(base, C.yellow, p), warm: p * .5 }; };

const FEED = ['Chemnitz', 'Nürnberg', 'Regensburg'], AT = [.59, -.24, .65]; /* the widest open ground (intro15.js) */
const HUBS = ['Frankfurt', 'Hamburg', 'Köln', 'Berlin', 'München'];
const SHEET0 = -.012, SHEET1 = -.075, SUNK = -.2, FY = .03, FOV = .32;

export async function createFilm(canvas) {
  await warmBoard();
  const cos = Object.keys(CO_BH), regions = Object.keys(DE.regions);
  const view = { players: cos.slice(0, 6).map(co => ({ co, cities: [], links: [] })), regions, round: 4, step: 1 };
  const tint = []; tint[5] = '#A89E8B';
  const was = D.reduced; D.reduced = true; /* the whole network is built at once; the film only uncovers it */
  const board = createBoard(canvas, view, { me: 0, net: () => 'B', tint });
  const R = board.R;
  if (R.gl.none) throw new Error('This browser has no 3D (WebGL2).');
  for (const [a, b] of DE.edges) await board.build(cos[5], a, b, false);
  const id = (n) => DE.cities.find(c => c.name === n).id;
  for (let i = 0; i < HUBS.length; i++) await board.build(cos[i], null, id(HUBS[i]), true);
  D.reduced = was;

  const LOOK = R.look; board.onFrame = null;
  LOOK.vig = 0; LOOK.bloom = 0; LOOK.lightSize = .34; LOOK.shadowReach = 2.6; LOOK.shadowFit = .92; /* the shadow map must cover the wide home framing */
  LOOK.matC = [LOOK.matC[0], LOOK.matC[1], 0, LOOK.matC[3]];
  const { P } = board.geom();
  const xs = DE.cities.map(c => P[c.id][0]), zs = DE.cities.map(c => P[c.id][1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const K = Math.max((x1 - x0) / 470, (z1 - z0) / 560);
  const tx = (x0 + x1) / 2 - 242 * K, tz = (z0 + z1) / 2 + 2 * K;
  const at = Object.fromEntries(DE.cities.map(c => [c.id, [(P[c.id][0] - tx) / K, (P[c.id][1] - tz) / K]]));
  const spot = [0, 1].map(j => FEED.reduce((a, n, i) => a + at[id(n)][j] * AT[i], 0));
  for (const k in at) at[k] = [at[k][0] - spot[0], at[k][1] - spot[1]]; /* everything is measured from the symbol */
  const home = [-spot[0], -spot[1]]; /* the middle of the sheet, as the title screen frames it */
  const wx = tx + spot[0] * K, wz = tz + spot[1] * K;

  const regionOf = (x, z) => { let best = 1e9, r = 0; for (const c of DE.cities) { const d = (P[c.id][0] - x) ** 2 + (P[c.id][1] - z) ** 2; if (d < best) { best = d; r = regions.indexOf(c.reg); } } return r; };
  const far = (p) => Math.hypot(p[0], p[1]);
  const order = regions.map((reg, i) => [i, Math.min(...DE.cities.filter(c => c.reg === reg).map(c => far(at[c.id])))]).sort((a, b) => a[1] - b[1]).map(([i]) => i);
  const rank = []; order.forEach((r, n) => rank[r] = n);

  /* the board's own pieces, remembered as they stand */
  const built = R.items.map(it => ({ it, m: it.m.slice(), vis: it.visible, at: [(it.m[12] - wx) / K, (it.m[14] - wz) / K], fixed: Math.abs(it.m[12]) + Math.abs(it.m[14]) < 1e-6 }));
  built.filter(b => b.it.ex[3] === 8 || b.it.ex[3] === 15).forEach(b => b.vis = false); /* light pools and lettering */

  let sheetY = SHEET0, ground = SHEET0;
  const T = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const rot = (i, j, a) => { const m = T(0, 0, 0), c = Math.cos(a), s = Math.sin(a); m[i * 5] = c; m[j * 5] = c; m[i * 4 + j] = s; m[j * 4 + i] = -s; return m; };
  const M = {
    at: (x, y, h = 0) => T(wx + x * K, ground + h * K, wz + y * K),
    move: (x, y, h = 0) => T(x * K, h * K, y * K),
    spin: (a) => rot(2, 0, a), /* about the upright axis: anticlockwise on screen */
    tip: (a) => rot(0, 1, a), /* lifts the right-hand end */
    nod: (a) => rot(2, 1, a), /* lifts the lower end */
    size: (x, y = x, z = x) => { const m = T(0, 0, 0); m[0] = x; m[5] = y; m[10] = z; return m; },
    chain: (...ms) => ms.reduce((a, b) => M4.mul(a, b)),
  };
  const finish = (it, m, c, o) => { it.visible = true; it.m = M4.mul(T(0, -R.lift[regionOf(m[12], m[14])], 0), m); it.tint = [...c, 1]; it.ex[0] = o.warm || 0; it.ex[2] = o.band || 0; };
  const mine = [];
  const flatMesh = R.mesh(new Geo().quad([-.5, 0, -.5], [-.5, 0, .5], [.5, 0, .5], [.5, 0, -.5], [1, 1, 1, 1]).out());
  /* a solid whose shape may change every frame (bar, disc, arc); place(matrix, colour) poses it */
  function solid() {
    const mm = morphMesh(R, K), it = R.add(mm.mesh, T(0, 0, 0), [1, 1, 1, 1], [0, 1, 0, 6]);
    const o = { it, set(shape, m, c, opt = {}) { mm.shape({ a: 0, p: 0, b: 1.6, ...shape, rz: 0 }); finish(it, m, c, opt); if (!(shape.L > .05 && shape.T > .05 && shape.h > .05)) it.visible = false; } };
    mine.push(it); return o;
  }
  /* many equal pieces from one mesh: the matrix does the rest */
  function many(n, shape) {
    const mm = morphMesh(R, K); mm.shape({ a: 0, p: 0, b: 1.6, ...shape, rz: 0 });
    return Array.from({ length: n }, () => { const it = R.add(mm.mesh, T(0, 0, 0), [1, 1, 1, 1], [0, 1, 0, 6]); mine.push(it); return { it, set(m, c, opt = {}) { finish(it, m, c, opt); } }; });
  }
  const ribbon = (c) => { const it = R.add(flatMesh, T(0, 0, 0), [...c, 1], [0, 1, 0, 4]); it.visible = false; mine.push(it); return it; };
  /* a drawn line on the sheet from a to b, between the fractions: construction lines, pulses, the network */
  function line(it, a, b, from, to, w, c = C.ink, h = .3) {
    const p = [lerp(a[0], b[0], from), lerp(a[1], b[1], from)], q = [lerp(a[0], b[0], to), lerp(a[1], b[1], to)], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (!(to > from) || l < .4) { it.visible = false; return; }
    const m = M.chain(M.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, h), M.spin(Math.atan2(-(q[1] - p[1]), q[0] - p[0])), M.size(l * K, 1, w * K));
    finish(it, m, c, {});
  }

  /* the sheet the films are made on */
  const sheet = R.add(flatMesh, T(0, 0, 0), [...hex('#E7E5DF').slice(0, 3), 1], [0, .998, 0, 4]); /* just under 1: it receives shadows but casts none, so it cannot shade itself */

  /* ---------- the finale every concept shares: pulse → network → the country rises → the board's own infrastructure ---------- */
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const feeders = FEED.map(n => { const b = at[id(n)], k = U * 1.45 / Math.max(Math.abs(b[0]), Math.abs(b[1])); return { a: [b[0] * k, b[1] * k], b, to: id(n) }; });
  const net = (radial) => {
    const tau = {}, open = new Set(DE.cities.map(c => c.id)), V = 640;
    if (radial) DE.cities.forEach(c => tau[c.id] = .15 + far(at[c.id]) / 560);
    else {
      feeders.forEach(f => tau[f.to] = .15 + len(f.a, f.b) / V);
      while (open.size) {
        const u = [...open].reduce((a, b) => (tau[a] ?? 1e9) <= (tau[b] ?? 1e9) ? a : b); open.delete(u);
        for (const [a, b] of DE.edges) { const v = a === u ? b : b === u ? a : null; if (v && open.has(v)) tau[v] = Math.min(tau[v] ?? 1e9, tau[u] + len(at[u], at[v]) / V); }
      }
    }
    const lines = DE.edges.map(([a, b]) => { const [u, v] = tau[a] <= tau[b] ? [a, b] : [b, a]; return { a: at[u], b: at[v], from: tau[u] }; });
    return { tau, lines: [...feeders.map(f => ({ ...f, from: .02 })), ...lines] };
  };
  const nets = { graph: net(false), radial: net(true) };
  const ribbons = nets.graph.lines.map(() => [ribbon(C.ink), ribbon(C.yellow)]);
  const nodeSet = many(DE.cities.length, { ...rect(12, 12), h: 6 });
  const RISE = 1.0, GAP = .13;
  const seat = (p) => p < .78 ? (p / .78) ** 2.2 : 1 + .05 * Math.sin(Math.PI * (p - .78) / .22);
  const reveal = (d) => RISE + .75 + d / 620; /* when the board's pieces at distance d stand up */

  function finale(t, style, drawn) { /* drawn: the network already lies there, complete (the replica hands over to it) */
    const N = nets[style];
    nets.graph.lines.forEach((_, i) => {
      const l = N.lines[i] || nets.graph.lines[i], [a, b] = ribbons[i];
      const d = len(l.a, l.b) || 1, gone = t > reveal(far([(l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2])) + .2;
      const p = clamp((t - l.from) * 640 / d), head = (t - l.from) * 640;
      if ((t <= 0 && !drawn) || gone || (drawn && i < FEED.length)) { a.visible = b.visible = false; return; }
      if (drawn) { b.visible = false; line(a, l.a, l.b, 0, 1, 2.2); return; }
      line(a, l.a, l.b, 0, p, 2.2);
      line(b, l.a, l.b, clamp((head - 30) / d), clamp(head / d), 4.4, C.yellow, .7);
    });
    DE.cities.forEach((c, i) => {
      const p = drawn ? 1 : t > 0 ? E.snap(span(t, N.tau[c.id], N.tau[c.id] + .18)) : 0, n = nodeSet[i];
      if (p <= 0) { n.it.visible = false; return; }
      const x = wx + at[c.id][0] * K, z = wz + at[c.id][1] * K, y = Math.max(sheetY, R.lift[regionOf(x, z)] + FY);
      n.set(M.chain(T(x, y, z), M.size(p)), drawn ? C.ink : mix(C.yellow, C.ink, E.io(span(t, N.tau[c.id] + .4, N.tau[c.id] + 1))));
    });
  }

  function world(t) { /* the country, t seconds after ignition */
    const rise = t > 0 ? E.io(span(t, RISE, RISE + regions.length * GAP + .5)) : 0;
    sheetY = lerp(SHEET0, SHEET1, rise);
    for (let r = 0; r < regions.length; r++) { const l = SUNK * (1 - seat(span(t, RISE + rank[r] * GAP, RISE + rank[r] * GAP + .6))); R.lift[r] = Math.abs(l - sheetY) < .004 ? sheetY + .004 : l; }
    ground = Math.max(sheetY, R.lift[regionOf(wx, wz)]);
    for (const b of built) {
      if (b.fixed) { b.it.visible = b.vis && t > RISE - .05; continue; }
      const p = E.out(span(t, reveal(far(b.at)), reveal(far(b.at)) + .4));
      b.it.visible = b.vis && p > 0;
      if (!b.it.visible) continue;
      const m = b.m.slice(), long = Math.hypot(m[0], m[2]) > .06 && b.it.ex[3] >= 9 && b.it.ex[3] < 10; /* cables draw out, everything else stands up */
      for (const j of long ? [0, 1, 2] : [4, 5, 6]) m[j] *= Math.max(.001, p);
      b.it.m = m;
    }
    sheet.m = M.chain(T(tx, sheetY - R.lift[regionOf(tx, tz)], tz), M.size(4000 * K, 1, 3200 * K));
  }

  /* cam: x, y (from the symbol), h (sheet px the screen is tall), pitch (1.52 looks straight down), yaw, z (aim height) */
  const HOME = { x: home[0], y: home[1], h: 820, pitch: 1.0, yaw: 0, z: 0 };
  let film = null, now = 0;
  const films = new Map();
  R.onFrame = () => {
    if (!film) return;
    const c = film, ft = now - c.ignite;
    world(ft);
    LOOK.vig = 0;
    c.items.forEach(i => i.visible = false); /* whatever a concept does not pose this frame is not drawn */
    let cam = c.frame(now, films.get(c), this_);
    if (c.flat) cam = HOME;
    else if (ft > 0 && c.pull !== false) {
      const k = E.io(span(ft, c.pull?.[0] ?? .25, c.pull?.[1] ?? 2.5));
      cam = { ...cam }; for (const key of ['x', 'y', 'pitch', 'yaw', 'z']) cam[key] = lerp(cam[key] || 0, HOME[key], k);
      cam.h = Math.exp(lerp(Math.log(cam.h), Math.log(HOME.h), k));
    }
    LOOK.dof = (c.dof ?? .5) * (1 - clamp(ft / 1.5));
    finale(ft, c.wave || 'graph', c.flat);
    Object.assign(R.cam, { tx: wx + cam.x * K, tz: wz + cam.y * K, ty: (cam.z || 0) * K, pitch: cam.pitch, yaw: cam.yaw || 0, fov: FOV, dist: cam.h * K / (2 * Math.tan(FOV / 2)) });
  };

  /* where each city lies on the flat sheet under the home framing, as fractions of the canvas */
  const flat = () => Object.fromEntries(DE.cities.map(c => { const v = M4.xf(R.vp, [wx + at[c.id][0] * K, SHEET0 + .002, wz + at[c.id][1] * K]); return [c.id, [(v[0] + 1) / 2, (1 - v[1]) / 2]]; }));

  const this_ = {
    flat, edges: DE.edges,
    R, K, M, solid, many, ribbon, line, at,
    /* every concept builds its pieces once; showing one hides the others */
    add(concept) { const before = mine.length, parts = concept.build(this); films.set(concept, parts); concept.items = mine.slice(before); concept.items.forEach(i => i.visible = false); this.last = concept; },
    show(concept) { mine.forEach(i => { if (!nodeSet.some(n => n.it === i)) i.visible = false; }); film = concept; R.invalidate(); },
    set(t) { now = t; R.invalidate(); },
    destroy() { R.destroy(); },
  };
  return this_;
}
