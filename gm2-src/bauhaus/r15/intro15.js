/* DEC-140, DEC-141: the opening, "Architectural Assembly" and its finale, "The First Connection". One black block lands,
   is nine pieces, and unfolds: piece after piece tips over its outer edge into a flat net round the red core, tips once
   more into a ring of towers, and the nine close up into the GRID MASTER symbol, the logo's G as one solid object. The
   board's own Magnetic Lock takes it and strikes it onto the sheet; from the contact a pulse runs out along new lines,
   each lit node starting the next; then the country rises under the network, the board's own line construction replaces
   the drawn lines and the first cities are built. One camera angle. The stage is the game board itself (board15.js,
   gl15.js); no region pigment. Written in sheet pixels (1180×820, origin at the centre, y down), K converts. */
import { createBoard, warmBoard } from './board15.js';
import { M4, hex } from './gl.js';
import { G } from '../../studio/geo.js';
import { DE } from '../../studio/data-de.js';
import { D } from '../../studio/director.js';
import { CO_BH } from './tokens.js';
import { morphMesh, rect, sector, rgb } from './solid15.js';

/* C0: the symbol's contact; everything after it is counted from there */
const C0 = 4.75, SHEET0 = -.012, SHEET1 = -.075, SUNK = -.07, FY = .03, FOV = .32, PITCH = 1.0, CERAMIC = 4, PIECE = 6, CONTACT = 7;
const HOVER = 100, UNIT = 43, SLAB = 10, PLATE = 128, V = 430 /* the pulse, sheet px a second */, RISE = C0 + 1.25, RISE_GAP = .15;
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
const C = { ink: rgb('#2B2A28'), red: rgb('#D7301F'), yellow: rgb('#F1BE00'), blue: rgb('#1E4D9F'), ivory: rgb('#EDE6D6') };

const byName = (n) => (DE.cities.find(c => c.name === n) || DE.cities[0]).id;
/* the symbol lands in the widest open ground of the map, between these three, and its pulse enters the grid through them.
   The weights place it (draft15 uses the same pair on the flat map) */
const FEED = ['Chemnitz', 'Nürnberg', 'Regensburg'].map(byName), AT = [.59, -.24, .65];
const HUBS = ['Frankfurt', 'Hamburg', 'Köln', 'Berlin', 'München'].map(byName);
/* the logo (start.js): one route through a 3×3 grid, from the sun to the plant in the middle */
const G_ROUTE = [[2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [1, 1]];
const cell = ([gx, gy]) => [(gx - 1) * UNIT, (gy - 1) * UNIT];
/* which place in the G each piece takes: once round, so no two cross; the yellow piece is the sun, the core the plant */
const SLOT = { 2: 0, 3: 7, 4: 6, 5: 5, 6: 4, 7: 3, 1: 2, 0: 1, 8: 8 };
const lockAt = (i) => 3.72 + SLOT[i] * .075;
/* ---------- the nine pieces ---------- */
/* cut from a 200 block: [x, y, w, d]. The first eight become hubs, the ninth is the core that becomes the plant */
const CUT = [[-60, -55, 80, 90], [-60, 15, 80, 50], [15, -70, 70, 60], [75, -70, 50, 60], [70, 0, 60, 80], [70, 70, 60, 60], [0, 70, 80, 60], [-70, 70, 60, 60], [10, 0, 60, 80]];
const COL = [C.blue, C.ink, C.yellow, C.ink, C.red, C.blue, C.yellow, C.ink, C.red];
/* outward edge each piece tips over, and the order: once round the block */
const TIP = [[-1, 0], [-1, 0], [0, -1], [0, -1], [1, 0], [1, 0], [0, 1], [0, 1]];
const ROUND = [2, 3, 4, 5, 6, 7, 1, 0];
/* where a box comes to lie after tipping a quarter turn over that edge: its height becomes its length along the way */
const tipped = (s, [dx, dy]) => dx ? { ...s, x: s.x + dx * (s.L + s.h) / 2, L: s.h, h: s.L } : { ...s, y: s.y + dy * (s.T + s.h) / 2, T: s.h, h: s.T };

function pieces(spot) {
  return CUT.map(([x, y, w, d], i) => {
    const base = { x, y, ...rect(w, d), h: 150, z: 190, rz: 0, b: 0, c: C.ink };
    const m = [[0, .42, { z: 0 }, fall], [.42, .12, { h: 141 }, settle], [.54, .2, { h: 150 }, glide], /* lands, gives, holds */
      [.62, .2, { x: x * 1.03, y: y * 1.03, b: 3 }, snap]]; /* the cuts open */
    if (i < 8) {
      const n = ROUND.indexOf(i);
      m.push([.84 + n * .11, .44, { tip: TIP[i] }, snap], [.84 + n * .11, .22, { c: COL[i] }, glide]);
      m.push([2.08 + n * .09, .46, { tip: TIP[i] }, snap]);
    } else m.push([.84, .3, { c: COL[i] }, glide], [1.1, .7, { h: 112 }, glide], [2.3, .6, { h: 164 }, glide]);
    /* close up into nodes, travel over the country, lock into their places in the G */
    const k = SLOT[i], [gx, gy] = cell(G_ROUTE[k]), sun = k === 0, plant = k === 8, r = plant ? 30 : 19, go = 3.05 + k * .03, lock = lockAt(i);
    m.push([go, .45, { L: r, T: r, h: plant ? 32 : sun ? 15 : 13, z: HOVER + SLAB, b: 2, c: plant ? C.red : sun ? C.yellow : C.ink }, glide],
      [go, lock - go, { x: spot[0] + gx, y: spot[1] + gy }, snap]);
    if (sun) m.push([go + .2, .4, sector(15), glide]);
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

/* where each piece is about to lie, drawn before it tips */
function outlines(P, t) {
  const out = [];
  const bar = (ax, ay, bx, by, from, to) => {
    if (to - from <= .002) return;
    const x0 = ax + (bx - ax) * from, y0 = ay + (by - ay) * from, x1 = ax + (bx - ax) * to, y1 = ay + (by - ay) * to;
    out.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0, rz: Math.atan2(-(y1 - y0), x1 - x0) * 180 / Math.PI, ...rect(Math.hypot(x1 - x0, y1 - y0), 1.6), h: 1, c: C.ink });
  };
  for (let n = 0; n < 8; n++) {
    const i = ROUND[n], s = tipped(state(P[i], .84), TIP[i]), a = .66 + n * .11;
    const on = glide(span(t, a, a + .28)), off = glide(span(t, a + .5, a + .85));
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [s.x + u * s.L / 2, s.y + v * s.T / 2]);
    q.forEach((p, k) => bar(...p, ...q[(k + 1) % 4], off, on));
  }
  return out;
}

/* the symbol's own route and its ivory plate */
function frame(spot, t) {
  const out = [];
  for (let k = 0; k < 8; k++) {
    const p = snap(span(t, lockAt(Number(Object.keys(SLOT).find(i => SLOT[i] === k + 1))) - .1, lockAt(Number(Object.keys(SLOT).find(i => SLOT[i] === k + 1))) + .05));
    if (p <= 0) { out.push(null); continue; }
    const [ax, ay] = cell(G_ROUTE[k]), [bx, by] = cell(G_ROUTE[k + 1]), ex = lerp(ax, bx, p), ey = lerp(ay, by, p);
    out.push({ x: spot[0] + (ax + ex) / 2, y: spot[1] + (ay + ey) / 2, z: HOVER + SLAB, rz: ax === bx ? 90 : 0, ...rect(Math.hypot(ex - ax, ey - ay) + 11, 11), h: 8, c: C.ink });
  }
  const q = snap(span(t, 4.2, 4.5));
  out.push(q > 0 ? { x: spot[0], y: spot[1], z: HOVER, rz: 0, ...rect(PLATE * q, PLATE * q), h: SLAB, b: 2.5, c: C.ivory } : null);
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
  const cos = Object.keys(CO_BH), regions = Object.keys(DE.regions);
  const view = { players: cos.slice(0, 6).map(co => ({ co, cities: [], links: [] })), regions, round: 4, step: 1 };
  /* the network is the sixth seat's, in quiet stone: the finished map stays uncoloured. Only its running light is warm */
  const tint = []; tint[5] = '#A89E8B';
  const board = createBoard(canvas, view, { me: 0, net: () => 'B', tint });
  const R = board.R;
  if (R.gl.none) return null;
  const LOOK = R.look;
  LOOK.bloom = 0; /* nothing is supplied yet: without this a window's glint flares */
  LOOK.matC = [LOOK.matC[0], LOOK.matC[1], 0, LOOK.matC[3]]; /* ivory board, no region pigment */
  LOOK.pcol.splice(15, 3, ...C.yellow);
  const { P } = board.geom();
  R.items.filter(it => it.ex[3] === 8).forEach(it => it.visible = false); /* light pools: nothing is affordable in an opening */

  /* sheet pixels to board units: the country stands where the flat sheet draws it (draft15 BOX), so the hand-off matches */
  const xs = DE.cities.map(c => P[c.id][0]), zs = DE.cities.map(c => P[c.id][1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const K = Math.max((x1 - x0) / 470, (z1 - z0) / 560);
  const tx = (x0 + x1) / 2 - 242 * K, tz = (z0 + z1) / 2 + 2 * K, DIST = 820 * K / (2 * Math.tan(FOV / 2));
  const at = Object.fromEntries(DE.cities.map(c => [c.id, [(P[c.id][0] - tx) / K, (P[c.id][1] - tz) / K]]));
  const spot = [0, 1].map(j => FEED.reduce((a, id, i) => a + at[id][j] * AT[i], 0));
  const P0 = pieces(spot);

  /* the region under a point, as the renderer decides it: the nearest city's */
  const regionOf = (x, z) => { let best = 1e9, r = 0; for (const c of DE.cities) { const d = (P[c.id][0] - x) ** 2 + (P[c.id][1] - z) ** 2; if (d < best) { best = d; r = regions.indexOf(c.reg); } } return r; };
  /* regions come up outwards from the symbol's */
  const order = regions.map((reg, i) => [i, Math.min(...DE.cities.filter(c => c.reg === reg).map(c => Math.hypot(at[c.id][0] - spot[0], at[c.id][1] - spot[1])))]).sort((a, b) => a[1] - b[1]).map(([i]) => i);
  const rank = []; order.forEach((r, n) => rank[r] = n);
  const seated = (r) => RISE + rank[r] * RISE_GAP + .6;
  const liftAt = (r, t) => SUNK * (1 - seat(span(t, RISE + rank[r] * RISE_GAP, seated(r))));

  /* the pulse: from the symbol's edge through the three feeders, then city to city; each arrival starts the next lines */
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const edge = (p) => { const l = len(spot, p), k = PLATE / 2 / Math.max(Math.abs(p[0] - spot[0]), Math.abs(p[1] - spot[1]), 1); return [spot[0] + (p[0] - spot[0]) * Math.min(k, 40 / l + .5), spot[1] + (p[1] - spot[1]) * Math.min(k, 40 / l + .5)]; };
  const tau = {}, open = new Set(DE.cities.map(c => c.id));
  FEED.forEach(id => tau[id] = C0 + .1 + len(edge(at[id]), at[id]) / V);
  while (open.size) {
    const u = [...open].reduce((a, b) => (tau[a] ?? 1e9) <= (tau[b] ?? 1e9) ? a : b); open.delete(u);
    for (const [a, b] of DE.edges) { const v = a === u ? b : b === u ? a : null; if (v && open.has(v)) tau[v] = Math.min(tau[v] ?? 1e9, tau[u] + len(at[u], at[v]) / V); }
  }
  const links = DE.edges.map(([a, b]) => { const [u, v] = tau[a] <= tau[b] ? [a, b] : [b, a]; return { u, v, a: at[u], b: at[v], from: tau[u], w: 2.2, built: false }; });
  const lines = [...FEED.map(id => ({ a: edge(at[id]), b: at[id], from: C0 + .05, w: 4, built: false })), ...links];

  const flat = R.mesh(new G().quad([-.5, 0, -.5], [-.5, 0, .5], [.5, 0, .5], [.5, 0, -.5], [1, 1, 1, 1]).out());
  const sheet = R.add(flat, M4.id(), [...hex('#E7E5DF').slice(0, 3), 1], [0, 1, 0, CERAMIC]); /* lit, this lands on --paper */

  const solid = () => { const m = morphMesh(R, K); return { m, it: R.add(m.mesh, M4.id(), [1, 1, 1, 1], [0, 1, 0, PIECE]) }; };
  const modules = Array.from({ length: 9 }, () => ({ ...solid(), blob: R.add(flat, M4.id(), [1, 1, 1, 0], [.02, 0, 0, CONTACT]) }));
  const route = Array.from({ length: 9 }, solid), symBlob = R.add(flat, M4.id(), [1, 1, 1, 0], [.03, 0, 0, CONTACT]);
  const drawn = [];
  /* the network's flat lines, the pulse's head on each and the node it lights: thin quads and one small block */
  const ribbon = (c) => Object.assign(R.add(flat, M4.id(), [...c, 1], [0, 1, 0, CERAMIC]), { visible: false });
  const nodeMesh = morphMesh(R, K); nodeMesh.shape({ ...rect(12, 12), rz: 0, h: 6, b: 1.5 });
  const nodes = DE.cities.map(c => ({ id: c.id, r: regions.indexOf(c.reg), built: false, it: Object.assign(R.add(nodeMesh.mesh, M4.id(), [...C.yellow, 1], [0, 1, 0, PIECE]), { visible: false }) }));

  let T = 0, sheetY = SHEET0, pose = null, locals = null;
  const set = (o, x, y, z, rz = 0) => { o.m = M4.trs(x, y - R.lift[regionOf(x, z)], z, rz); }; /* absolute height: the shader adds the region's lift */
  const place = (s, o) => {
    /* a solid stands on the sheet, or on the country once that has risen past it */
    const x = tx + s.x * K, z = tz + s.y * K, y = sheetY + (s.z || 0) * K;
    o.m.shape({ a: 0, p: 0, ...s });
    o.it.visible = s.L > .05 && s.T > .05 && s.h > .05;
    o.it.tint = [...s.c, 1];
    set(o.it, x, y, z, s.rz * Math.PI / 180);
    if (s.fold) { const [dx, dy] = s.fold.dir; o.it.m = M4.mul(hinge(x + dx * s.L / 2 * K, y - R.lift[regionOf(x, z)], z + dy * s.T / 2 * K, s.fold.dir, s.fold.angle), o.it.m); }
    return { x, z };
  };
  const line = (o, a, b, from, to, w, y) => { /* a ribbon from a to b between the fractions, riding the ground */
    const p = [lerp(a[0], b[0], from), lerp(a[1], b[1], from)], q = [lerp(a[0], b[0], to), lerp(a[1], b[1], to)], l = len(p, q);
    o.visible = to > from && l > .5; if (!o.visible) return;
    const x = tx + (p[0] + q[0]) / 2 * K, z = tz + (p[1] + q[1]) / 2 * K;
    set(o, x, Math.max(sheetY, R.lift[regionOf(x, z)]) + y, z, Math.atan2(-(q[1] - p[1]), q[0] - p[0]));
    o.m = M4.mul(o.m, M4.trs(0, 0, 0, 0, l * K, 1, w * K));
  };

  /* the symbol's footing: the highest plate under it */
  const corners = [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => regionOf(tx + (spot[0] + u * PLATE / 2) * K, tz + (spot[1] + v * PLATE / 2) * K));
  const footing = () => Math.max(sheetY, ...corners.map(r => R.lift[r]));

  board.onFrame = null;
  R.onFrame = () => {
    const rise = glide(span(T, RISE, RISE + regions.length * RISE_GAP + .5));
    sheetY = lerp(SHEET0, SHEET1, rise);
    /* a plate passes the sheet in one step: flush, they would flicker */
    for (let r = 0; r < regions.length; r++) { const l = liftAt(r, T); R.lift[r] = Math.abs(l - sheetY) < .004 ? sheetY + .004 : l; }
    LOOK.vig = 0; /* the sheet around the board is one even tone, like the menu's paper */
    /* one camera angle; it only draws back a little as the pieces travel out over the country */
    Object.assign(R.cam, { tx, tz, yaw: 0, pitch: PITCH, dist: DIST / lerp(1.1, 1, glide(span(T, 3.0, 4.6))), fov: FOV });
    set(sheet, tx, sheetY, tz); sheet.m = M4.mul(sheet.m, M4.trs(0, 0, 0, 0, 4000 * K, 1, 3200 * K));

    if (!pose) {
      const S = P0.map(p => state(p, T)), F = frame(spot, T);
      S.forEach((s, i) => {
        const o = modules[i], q = place(s, o), h = Math.max(0, s.z) * K;
        o.blob.visible = o.it.visible && !s.fold && s.z < 40;
        set(o.blob, q.x, sheetY + .001, q.z); o.blob.m = M4.mul(o.blob.m, M4.trs(0, 0, 0, 0, s.L * K + .05, 1, s.T * K + .05));
        o.blob.ex = [.03, .3 * (.04 / (.04 + h)), 0, CONTACT];
      });
      F.forEach((s, i) => { if (s) place(s, route[i]); else route[i].it.visible = false; });
    } else {
      const dy = footing() - SHEET0; /* the plate that rises under the symbol carries it up */
      for (const [it, local, x, z] of locals) { it.m = M4.mul(pose, local); it.m[13] += dy - R.lift[regionOf(x, z)]; }
    }
    set(symBlob, tx + spot[0] * K, footing() + .001, tz + spot[1] * K); symBlob.m = M4.mul(symBlob.m, M4.trs(0, 0, 0, 0, PLATE * K + .06, 1, PLATE * K + .06));
    symBlob.visible = T > 4.2; symBlob.ex = [.03, T >= C0 ? .34 : .06, 0, CONTACT];

    const L = outlines(P0, T);
    L.forEach((s, i) => place(s, drawn[i] ||= solid()));
    for (let i = L.length; i < drawn.length; i++) drawn[i].it.visible = false;

    lines.forEach(l => {
      l.it ||= ribbon(C.ink); l.head ||= ribbon(C.yellow);
      const d = len(l.a, l.b) || 1, p = l.built ? 0 : clamp((T - l.from) * V / d), run = (T - l.from) * V;
      line(l.it, l.a, l.b, 0, p, l.w, .002);
      line(l.head, l.a, l.b, clamp((run - 26) / d), l.built || T < l.from ? 0 : clamp(run / d), l.w + 2, .0026);
    });
    for (const n of nodes) {
      const p = snap(span(T, tau[n.id], tau[n.id] + .18));
      n.it.visible = p > 0 && !n.built; if (!n.it.visible) continue;
      const x = tx + at[n.id][0] * K, z = tz + at[n.id][1] * K;
      n.it.tint = [...C.yellow.map((v, j) => lerp(v, C.ink[j], glide(span(T, tau[n.id] + .45, tau[n.id] + 1.1)))), 1]; /* lit as the pulse arrives, then it rests */
      set(n.it, x, Math.max(sheetY, R.lift[n.r] + FY), z); n.it.m = M4.mul(n.it.m, M4.trs(0, 0, 0, 0, p, p, p));
    }
  };

  /* the hand-over to the board: from here the Magnetic Lock poses the whole symbol */
  const lockSymbol = () => {
    const x = tx + spot[0] * K, z = tz + spot[1] * K, y = SHEET0 + HOVER * K;
    T = C0; R.onFrame(); /* the finished symbol, at rest in the air */
    const inv = M4.trs(-x, -y, -z);
    locals = [...modules, ...route].filter(o => o.it.visible).map(o => {
      const m = o.it.m.slice(), px = m[12], pz = m[14]; m[13] += R.lift[regionOf(px, pz)];
      return [o.it, M4.mul(inv, m), px, pz];
    });
    modules.forEach(o => o.blob.visible = false);
    return board.seat({ x, z, y: SHEET0 - SUNK, fp: [PLATE * K, PLATE * K], lift: HOVER * K, place: (m) => { pose = m.slice(); pose[13] += SUNK; } });
  };
  /* skipped before the lock: the symbol simply stands */
  const stand = () => { if (!locals) { const lock = lockSymbol; lock(); } pose = M4.trs(tx + spot[0] * K, SHEET0, tz + spot[1] * K); };

  /* the build-out: the game's own line construction, then the Magnetic Lock on the first cities. [time, what] */
  const builds = [];
  const events = [
    ...links.map((l, n) => [Math.max(seated(regions.indexOf(DE.cities.find(c => c.id === l.u).reg)), seated(regions.indexOf(DE.cities.find(c => c.id === l.v).reg))) - .15 + (l.from - C0) * .4,
      () => { l.built = true; builds.push(board.build(cos[5], l.u, l.v, false)); }]),
    ...HUBS.map((id, i) => [seated(regions.indexOf(DE.cities.find(c => c.id === id).reg)) + .35 + i * .5,
      () => { nodes.find(n => n.id === id).built = true; builds.push(board.build(cos[i], null, id, true)); }]),
  ].sort((a, b) => a[0] - b[0]);
  const last = events[events.length - 1][0];
  return { R, events, builds, last, lockSymbol, stand, set(t) { T = t; R.invalidate(); } };
}

/* ---------- playback ---------- */
const frames = (n) => new Promise(res => { const f = () => n-- ? requestAnimationFrame(f) : res(); f(); });

/* tell('play') as the first frame is up, tell('title') as the country stands, tell('end') when the last city is built;
   tell('fail') if there is no 3D board */
export async function run(canvas, tell) {
  await warmBoard(); /* the board's geometry is built in a worker: the page stays live meanwhile */
  const stage = createStage(canvas);
  if (!stage) return tell('fail');
  const R = stage.R, events = stage.events.slice();
  let t = 0, done = false, release = null, last = 0, locked = false, waiting = false, titled = false;
  const stop = () => { done = true; release?.(); release = null; };
  const due = (now) => { while (events.length && events[0][0] <= now) events.shift()[1](); };
  const title = () => { if (!titled) { titled = true; tell('title'); } };
  window.intro = {
    stage,
    /* a tap: the whole of it is standing at once. The board's own motions run out at speed, they do not stop halfway */
    skip() { if (done) return; stop(); D.speed = 60; [...D.active].forEach(a => a.finish()); if (!locked) { locked = true; stage.stand(); }
      t = stage.last + 1; due(t); stage.set(t); title(); },
    destroy() { stop(); R.destroy(); },
  };
  stage.set(0); R.resize(); await frames(2); /* shaders compile before the clock starts */
  if (done) return;
  tell('play'); release = R.hold(); last = performance.now();
  requestAnimationFrame(function tick(now) {
    if (done) return;
    if (!waiting) t += Math.max(0, Math.min(now - last, 50)) / 1000; /* a hitch pauses the film, it never jumps */
    last = now;
    if (!locked && t >= C0) { /* the clock waits while the lock takes the symbol and strikes it home */
      locked = waiting = true; t = C0; stage.lockSymbol().then(() => { waiting = false; }); }
    if (!waiting) { if (t > C0) D.speed = t > RISE ? 1.5 : 1; due(t); stage.set(t); }
    if (t > RISE + 1.1) title();
    if (t < stage.last + .1) return requestAnimationFrame(tick);
    Promise.all(stage.builds).then(() => { if (done) return; stop(); D.speed = 1; tell('end'); });
    const run = () => { if (done) return; t += .016; stage.set(t); requestAnimationFrame(run); }; run(); /* nodes and sheet come to rest */
  });
}
