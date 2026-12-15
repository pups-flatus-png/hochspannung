/* The choreography. Nine modules are cut from one black block and stay the same nine objects to the end: they
   assemble, bend into a sculpture, travel as nodes and settle as cities; the red one is the plant. All times are
   seconds on a 6.5 s clock; x, y are offsets from the sheet's centre, y down. A move is [start, length, target, ease];
   moves overlap, so nothing waits for anything else. */
import { rect, arc, sector, rgb } from '../../bauhaus/r15/solid15.js';
import { DE } from '../../studio/data-de.js';

export const END = 6.5;
export const C = { paper: rgb('#EEEDE8'), side: rgb('#D5D1C6'), ink: rgb('#161616'), red: rgb('#D7301F'), yellow: rgb('#F1BE00'), blue: rgb('#1E4D9F') };
const TAU = Math.PI * 2;
const clamp = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
export const span = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, p) => a + (b - a) * p;
/* no bounce anywhere: mass is in the long tails */
const glide = (p) => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
const settle = (p) => 1 - (1 - p) ** 4;
const drive = (p) => p === 1 ? 1 : p < .5 ? 2 ** (20 * p - 10) / 2 : (2 - 2 ** (-20 * p + 10)) / 2; /* slow, fast, slow */
const fall = (p) => p * p * p;

/* ---------- the cities, where the board has them (in sheet pixels, filled in by the page once the board exists) ---------- */
const at = {};
const byName = (n) => (DE.cities.find(c => c.name === n) || DE.cities[0]).id;
export const SRC = byName('Essen');
export const HUBS = ['Hamburg', 'Berlin', 'Dresden', 'München', 'Stuttgart', 'Frankfurt', 'Hannover', 'Nürnberg'].map(byName);
/* a magnetic lock: it gathers speed into the seat, stops dead and gives one small knock back */
const snap = (p) => p < .8 ? (p / .8) ** 2.4 : 1 - .022 * Math.sin(Math.PI * (p - .8) / .2);

/* ---------- the nine modules ---------- */
/* cut from a 200 block: [x, y, w, d]. Order: the eight that become hubs, then the core that becomes the plant. */
const CUT = [[-60, -55, 80, 90], [-60, 15, 80, 50], [15, -70, 70, 60], [75, -70, 50, 60], [70, 0, 60, 80], [70, 70, 60, 60], [0, 70, 80, 60], [-70, 70, 60, 60], [10, 0, 60, 80]];
const ink = { c: C.ink }, red = { c: C.red }, blue = { c: C.blue }, yellow = { c: C.yellow };

/* composition: asymmetric, one dominant black volume, one red field */
const ASSEMBLY = [
  [-165, -60, rect(86, 232), 92, blue], [-128, 108, rect(214, 36), 24, ink], [96, -122, rect(118, 118), 56, yellow], [194, -168, rect(40, 40), 84, ink],
  [202, 24, rect(58, 204), 32, red], [88, 96, rect(164, 52), 66, blue], [-250, 44, rect(46, 156), 36, yellow], [72, -6, rect(100, 100), 128, ink], [-34, -8, rect(132, 132), 42, red]];
/* A, structure: the same plan turned a quarter and stacked higher, one aligned industrial block */
const STRUCTURE = [
  [-84, -150, rect(232, 56), 70, blue], [-216, -10, rect(36, 224), 46, ink], [148, -96, rect(92, 92), 150, yellow], [208, -150, rect(28, 92), 108, ink],
  [-22, 152, rect(316, 38), 52, red], [62, -96, rect(56, 92), 188, blue], [-20, 112, rect(230, 18), 30, yellow], [148, 40, rect(92, 150), 116, ink], [-42, -2, rect(150, 150), 84, red]];
/* sculpture: concentric about the centre, stacked in height so each casts on the one below */
const SCULPT = [
  [0, 0, sector(132, Math.PI), 40, blue, -150, 34], [0, 0, arc(262, 3, 4.3), 8, ink, 20, 0], [0, 0, sector(178, Math.PI / 2), 16, yellow, 135, 0], [208, 0, sector(17), 46, ink, 0, 40],
  [0, 0, arc(164, 14, 1.7), 30, red, -10, 48], [0, 0, arc(226, 26, 2.3), 22, blue, 120, 24], [0, 0, arc(98, 16, 3.7), 62, yellow, 60, 66], [0, 0, sector(196, Math.PI), 26, ink, 32, 6], [0, 0, sector(52), 84, red, 0, 50]];
const orbit = ([x, y], deg) => { const a = deg * Math.PI / 180; return [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)]; };
const pose = ([x, y, shape, h, col, rz = 0, z = 0]) => ({ x, y, ...shape, h, rz, z, ...col });

/* every module's last acts are the same: close up, travel, lock onto its city as the footprint of a real building */
export const lockAt = (i) => i === 8 ? 5.3 : 4.95 + i * .045;
function arrive(m, i, from, { alongAxes = false, square = false } = {}) {
  const [hx, hy] = i === 8 ? at[SRC] : at[HUBS[i]], go = from + i * .035;
  const r = i === 8 ? 17 : 11, node = { ...(square ? rect(r * 1.8, r * 1.8) : sector(r)), h: i === 8 ? 24 : 15, rz: 0, z: 26 };
  const { a, p, ...body } = node;
  m.push([go, .3, { a, p }, settle], [go, .58, body, glide]);
  if (alongAxes) m.push([go + .08, .5, { x: hx }, drive], [go + .38, .5, { y: hy }, drive]);
  else m.push([go + .1, .78, { x: hx }, glide], [go + .1, .78, { y: hy }, i % 2 ? settle : glide]);
  /* square up over the seat, then drop */
  m.push([lockAt(i) - .42, .3, { ...rect(13, 13), h: 6 }, glide], [lockAt(i) - .17, .17, { z: 0 }, fall]);
}

/* ---------- the three directions ---------- */
function architectural() {
  return CUT.map(([x, y, w, d], i) => {
    const base = { x, y, ...rect(w, d), h: 170, z: 170, rz: 0, b: 0, c: C.ink };
    const m = [[0, .42, { z: 0 }, fall], [.42, .12, { h: 160 }, settle], [.54, .2, { h: 170 }, glide]]; /* lands, gives, holds */
    m.push([.62 + i * .025, .34, { x: x * 1.16, y: y * 1.16, b: 3 }, snap]);
    const { c, ...A } = pose(ASSEMBLY[i]);
    m.push([.86 + i * .04, .72, A, snap], [.92 + i * .055, .16, { c }, glide]);
    const S = pose(STRUCTURE[i]);
    m.push([1.86 + i * .03, .6, { x: S.x }, snap], [2.12 + i * .03, .6, { y: S.y }, snap], [1.96 + i * .045, .76, { L: S.L, T: S.T, h: S.h }, glide]);
    arrive(m, i, 3.0, { alongAxes: true, square: true });
    return { base, moves: m };
  });
}
const plinth = (t) => 90 * drive(span(t, 1.72, 2.95)) * (1 - glide(span(t, 3.0, 3.5)));
function sculptural() {
  const drum = (i) => i === 8 ? { x: 0, y: 0, ...sector(46), rz: 0 } : { x: 0, y: 0, ...arc(78, 64, TAU / 8), rz: -i * 45 };
  return CUT.map((_, i) => {
    const base = { ...drum(i), h: 150, z: 170, b: 0, c: C.ink };
    const m = [[0, .42, { z: 0 }, fall], [.42, .12, { h: 141 }, settle], [.54, .2, { h: 150 }, glide]];
    const S = pose(SCULPT[i]), mid = i === 8 ? 0 : -i * 45;
    /* the drum opens like a diaphragm: sectors step out, take colour and different heights */
    const [ox, oy] = i === 8 ? [0, 0] : [-Math.sin(mid * Math.PI / 180) * 62, -Math.cos(mid * Math.PI / 180) * 62];
    m.push([.62 + i * .03, .62, { x: ox, y: oy, rz: mid + 38, b: 2, h: 30 + (i * 47) % 100 }, drive], [.72 + i * .055, .16, { c: S.c }, glide]);
    const [sx, sy] = orbit([S.x, S.y], 0);
    m.push([1.5 + i * .045, .9, { ...S, x: sx, y: sy }, drive]);
    const dir = i % 2 ? -1 : 1, turn = i === 8 ? 0 : dir * (70 + i * 14);
    m.push([2.2, 1.0, { rz: S.rz + turn }, glide]);
    if (i === 3) m.push([2.2, 1.0, { x: orbit([208, 0], 210)[0], y: orbit([208, 0], 210)[1] }, glide]);
    arrive(m, i, 3.02);
    return { base, moves: m };
  });
}
function integrated() {
  return architectural().map((piece, i) => {
    const m = piece.moves.filter(([s]) => s < 1.8); /* the block and the assembly as in A */
    const S = pose(SCULPT[i]), dir = i % 2 ? -1 : 1, turn = i === 8 ? 0 : dir * (58 + i * 12);
    /* each rectangle bends into its arc: length, sweep and radius travel together, the object never changes */
    m.push([i === 8 ? 1.68 : 1.7 + i * .042, i === 8 ? .52 : .86, { ...S, rz: S.rz - turn * .5 }, drive]); /* the core closes first: no slit */
    m.push([2.25, .95, { rz: S.rz + turn * .5 }, glide]);
    if (i === 3) m.push([2.3, .9, { x: orbit([208, 0], 160)[0], y: orbit([208, 0], 160)[1] }, glide]);
    arrive(m, i, 3.02);
    return { base: piece.base, moves: m };
  });
}
export const CONCEPTS = {
  A: { name: 'Architectural Assembly', build: architectural, links: 'axes', lines: [[.95, 1.9]], note: 'Rectangles only. The block is cut, assembled, turned a quarter into an industrial plan, then wired along axes.' },
  B: { name: 'Kinetic Sculpture', build: sculptural, links: 'taut', lines: [[1.55, 3.0]], note: 'Circles only. A black drum opens like a diaphragm into a turning sculpture; curved conductors pull taut.' },
  C: { name: 'Geometry Becomes Infrastructure', build: integrated, links: 'straight', lines: [[.95, 1.8], [2.1, 3.0]], note: 'The full narrative: block, assembly, rectangles bending into a sculpture, nodes, grid, map.' },
};

/* ---------- one frame ---------- */
export function setCities(pos) { Object.assign(at, pos); for (const K of Object.values(CONCEPTS)) K.pieces = K.build(); }
function state({ base, moves }, t) {
  const s = { ...base, c: base.c };
  for (const [from, dur, to, ease] of moves) {
    if (t <= from) continue;
    const e = ease(span(t, from, from + dur));
    for (const k in to) s[k] = k === 'c' ? s.c.map((v, j) => lerp(v, to.c[j], e)) : lerp(s[k], to[k], e);
  }
  return s;
}

/* everything the intro adds to the board at time t: the nine modules (always first, in the same order) and the drawn
   lines. ground: how high the country stands above the sheet, in sheet pixels */
export function frame(key, t, ground) {
  const K = CONCEPTS[key], lines = [];
  const line = (s) => lines.push({ h: 2, z: 0, c: C.ink, p: 0, a: 0, b: 0, rz: 0, ...s });
  const bar = (ax, ay, bx, by, { from = 0, to = 1, w = 2, h = 2, z = 0 } = {}) => {
    if (to - from <= .002) return;
    const x0 = ax + (bx - ax) * from, y0 = ay + (by - ay) * from, x1 = ax + (bx - ax) * to, y1 = ay + (by - ay) * to;
    line({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z, rz: Math.atan2(-(y1 - y0), x1 - x0) * 180 / Math.PI, L: Math.hypot(x1 - x0, y1 - y0), T: w, h });
  };
  const S = K.pieces.map(p => state(p, t));
  /* the block lands still turning and squares itself; in A the plan later turns a quarter, as one body */
  const yaw = 34 * (1 - settle(span(t, 0, 1.05))) + (key === 'A' ? plinth(t) : 0);
  if (yaw) for (const s of S) { [s.x, s.y] = orbit([s.x, s.y], yaw); s.rz += yaw; }

  /* technical drawing: construction lines draw on, then retract from where they began */
  if (key !== 'B') {
    const [a, z] = K.lines[0], on = (d) => glide(span(t, a + d, a + d + .5)), off = (d) => glide(span(t, z - .15 + d, z + .3 + d));
    for (const [i, [x1, y1, x2, y2]] of [[-330, -186, 290, -186], [-122, -270, -122, 210], [40, 140, 262, 262], [-300, 132, 120, 132]].entries()) bar(x1, y1, x2, y2, { to: on(i * .07), from: off(i * .05), w: 1.6, h: 1 });
    const q = [[-232, -228], [-78, -228], [-78, -74], [-232, -74]];
    q.forEach((p, i) => bar(...p, ...q[(i + 1) % 4], { to: on(.15 + i * .09), from: off(.1 + i * .04), w: 1.6, h: 1 }));
  }
  if (K.lines.length > 1 || key === 'B') {
    const [a, z] = K.lines.at(-1), g = glide(span(t, a, a + .55)) * (1 - glide(span(t, z, z + .35))), turn = t * 38;
    if (g > 0) for (const [r, rz] of [[292, 40 + turn], [120, 210 - turn * 1.6], [244, -70 - turn * .6]]) line({ x: 0, y: 0, rz, ...arc(r, 1.6, 4.4 * g), h: 1 });
  }

  /* the network: conductors from the plant to the hubs and between them; they run into their cities as the board arrives */
  const wire = (a, b, on, gone, w, i) => {
    if (on <= 0 || gone >= 1) return;
    const o = { w, h: 2.5, z: ground + 1 };
    if (K.links === 'axes') {
      const l = Math.abs(b.x - a.x) / (Math.abs(b.x - a.x) + Math.abs(b.y - a.y) || 1);
      bar(a.x, a.y, b.x, a.y, { ...o, from: span(gone, 0, l), to: span(on, 0, l) });
      bar(b.x, a.y, b.x, b.y, { ...o, from: span(gone, l, 1), to: span(on, l, 1) });
    } else if (K.links === 'taut' && i != null) {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, bend = 1.7 * (1 - glide(span(t, 3.9 + i * .03, 4.5 + i * .03))) * (i % 2 ? 1 : -1);
      const mag = Math.abs(bend), sinc = mag > 1e-3 ? Math.sin(mag / 2) / (mag / 2) : 1, L = d / sinc * (on - gone), m = (on + gone) / 2;
      const sag = mag > 1e-3 ? (d / sinc / mag) * (1 - Math.cos(mag / 2)) / 2 : 0, nx = -dy / d * Math.sign(bend), ny = dx / d * Math.sign(bend);
      line({ x: a.x + dx * m + nx * sag, y: a.y + dy * m + ny * sag, z: o.z, rz: Math.atan2(-dy, dx) * 180 / Math.PI + (bend < 0 ? 0 : 180), L, T: w, a: mag * (on - gone), h: 2.5 });
    } else bar(a.x, a.y, b.x, b.y, { ...o, from: gone, to: on });
  };
  HUBS.forEach((id, i) => wire(S[8], S[i], drive(span(t, 3.55 + i * .045, 4.1 + i * .045)), glide(span(t, 4.2 + i * .02, 4.6 + i * .02)), 2, i));
  [[0, 1], [1, 2], [2, 7], [7, 3], [3, 4], [4, 5], [5, 6], [6, 0]].forEach(([i, j], n) => wire(S[i], S[j], drive(span(t, 3.8 + n * .04, 4.3 + n * .04)), glide(span(t, 4.15 + n * .02, 4.55 + n * .02)), 1.5));

  /* one steady camera: it only stands up a little from a low view to the board's own playing angle */
  const view = { pitch: lerp(lerp(.9, .98, glide(span(t, 0, 1.6))), 1.04, glide(span(t, 3.0, 5.4))), zoom: lerp(1.34, 1, glide(span(t, .5, 2.1))) };
  return { view, solids: S, lines };
}
