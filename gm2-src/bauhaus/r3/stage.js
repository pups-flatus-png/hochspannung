/* GM2 Bauhaus round 3 — the world on a tonal stage (no more black).
   Review 2: stage too dark, grid removed, unowned lines quieter and none into regions out of play, region names,
   cities as clusters (one block per company, more complex as more connect), your cities easy to spot,
   plants only during Power, animated route preview, construction burst, the whole network lights in Power. */
import { M4, hex } from '../../studio/gl.js';
import { G, box, lathe, slab } from '../../studio/geo.js';
import { DE } from '../../studio/state.js';
import { wx, wz } from '../../studio/world.js';
import { tween, D, lerp } from '../../studio/director.js';
import { primitives, diagramLayout, octilinear } from '../world.js';
import { regionPolys } from './world.js';
import { PAL, CO_BH } from './tokens.js';

const H = (h) => hex(h).slice(0, 3);
export const TONES = {
  concrete: { name: 'Concrete', bg: '#7D7970', low: '#6C6860', side: '#5B574F', line: '#9C978C', ui: 'mid' },
  slate:    { name: 'Slate',    bg: '#46505F', low: '#56606F', side: '#3B4452', line: '#7C8594', ui: 'dark' },
  stone:    { name: 'Light stone', bg: '#C2BCAE', low: '#ADA698', side: '#979083', line: '#9C968A', ui: 'light' },
};
const LDIR = (() => { const e = 50 * Math.PI / 180, h = Math.cos(e) / Math.SQRT2; return [h, -Math.sin(e), h * .7]; })();
const look = (t) => { const L = { id: 'stage3', ldir: LDIR, wrap: .25, shadows: true, shadowSpan: 11.5, fogD: 400, sat: 1, expo: 1, shoulder: 0,
  bg: H(t.bg), fog: H(t.bg), key: [.52, .5, .48], sky: [1, 1, 1], ground: H('#8E887C'), amb: .6, rim: [0, 0, 0], emit: H(PAL.yellow), shadowK: .3,
  ink: H(PAL.ink), inkA: .45, bloom: .5, bloomTh: .9, vig: .14 }; L.field = new Float32Array([...H(t.bg), ...H(t.bg), ...H(t.bg), ...H(t.bg)]); return L; };
const T = M4.trs;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function beamM(p, q, w, h = w) { const d = sub(q, p), L = Math.hypot(...d) || 1e-4, x = norm(d); let z = cross(x, [0, 1, 0]); if (Math.hypot(...z) < 1e-4) z = [0, 0, 1]; z = norm(z); const y = cross(z, x);
  return new Float32Array([x[0] * L, x[1] * L, x[2] * L, 0, y[0] * h, y[1] * h, y[2] * h, 0, z[0] * w, z[1] * w, z[2] * w, 0, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, 1]); }
const ZERO = T(0, -50, 0, 0, .0001, .0001, .0001);

export function createStage(R, view, opt = {}) {
  const tone = TONES[opt.tone || 'concrete']; R.look = look(tone); const P = primitives(R);
  P.beam = R.mesh(new G().put(box(1, 1, 1, [1, 1, 1, 1]), 0, -.5, 0).out());
  P.tower = R.mesh(lathe([[.5, 0], [.32, .55], [.36, 1]], 32, [1, 1, 1, 1]).out());
  P.disc = R.mesh(lathe([[.5, 0], [.5, .02]], 48, [1, 1, 1, 1]).out());
  const add = (mesh, col, a = 1) => R.add(mesh, ZERO, [...H(col), 1], [0, a, 0, 0]);
  const tint = (it, col) => { it.tint = [...H(col), 1]; };
  const me = opt.me || view.players[0].co;
  const W = { R, P, t: 0, tone, cities: {}, lines: [], plants: [], regions: [], powered: new Set(), plantsK: 0, netLit: null, spot: null };
  /* no ground plane: the clear colour is the stage, so no paper grid shows through */

  const regions = new Set(view.regions); const regOf = Object.fromEntries(DE.cities.map(c => [c.id, c.reg])); const inPlay = (id) => regions.has(regOf[id]);
  const geoPos = Object.fromEntries(DE.cities.map(c => [c.id, [wx(c.x), wz(c.y)]])); const diaPos = diagramLayout(.5);
  W.geoPos = geoPos; W.diaPos = diaPos;
  const TOP = .3, LOW = .12;
  const regH = {}; view.regions.forEach((r, i) => { regH[r] = TOP + i * .07; });
  /* region slabs: paper terraces in play, low tonal slabs out of play */
  const RP = regionPolys(geoPos); W.landPts = Object.values(RP).flat(2); W.regionLabels = [];
  const area = (p) => p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) / 2;
  for (const [reg, polys] of Object.entries(RP)) { const on = regions.has(reg), d = on ? regH[reg] : LOW; const g = new G();
    for (const p of polys) slab(p, d, [...H(on ? PAL.paper : tone.low), 0], [...H(on ? PAL.stone : tone.side), 0], g);
    const it = R.add(R.mesh(g.out()), T(0, d, 0), [1, 1, 1, 0], [0, 1, 0, 0]); W.regions.push({ it, d, on });
    /* label anchor: the centre of the region's cities (always inside the region, away from the coast) */
    const cs = DE.cities.filter(c => c.reg === reg).map(c => geoPos[c.id]); const big = polys.slice().sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0];
    const cx = cs.reduce((a, q) => a + q[0], 0) / cs.length, cz = cs.reduce((a, q) => a + q[1], 0) / cs.length;
    W.regionLabels.push({ reg, name: DE.regions[reg].name, on, p: [cx, cz + .55], d, size: big ? Math.abs(area(big)) : 0 }); }

  const posOf = (id) => { const a = geoPos[id], b = diaPos[id]; return [lerp(a[0], b[0], W.t), lerp(a[1], b[1], W.t)]; };
  const hOf = (id) => lerp(inPlay(id) ? regH[regOf[id]] : LOW, 0, W.t);
  W.posOf = posOf; W.hOf = hOf; W.inPlay = inPlay;
  const pathOf = (a, b) => { const A = geoPos[a], B = geoPos[b], A2 = diaPos[a], B2 = diaPos[b]; const o = octilinear(A2, B2); const c2 = o.length === 3 ? o[1] : [(A2[0] + B2[0]) / 2, (A2[1] + B2[1]) / 2];
    const c1 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; return [posOf(a), [lerp(c1[0], c2[0], W.t), lerp(c1[1], c2[1], W.t)], posOf(b)]; };

  /* ---------- cities: a cluster, one block per company; more companies, more structure ---------- */
  const owners = {}; view.players.forEach(p => p.cities.forEach(c => (owners[c] ||= []).push(p.co)));
  const BIG = ['berlin', 'hamburg', 'muenchen', 'koeln', 'frankfurt'];
  const block = (co, k = 1) => ({ co, k, it: add(P.cube, CO_BH[co].col), band: add(P.cube, PAL.ink2), cap: add(P.cube, PAL.paper) });
  for (const c of DE.cities) { const on = inPlay(c.id); const s = BIG.includes(c.id) ? 1.5 : 1.2;
    const C = { id: c.id, on, s, glow: 0, plinth: add(P.cube, on ? PAL.paper3 : tone.side), house: add(P.cube, on ? PAL.white : tone.line), house2: add(P.cube, on ? PAL.white : tone.line),
      blocks: (owners[c.id] || []).map(co => block(co)), bridge: add(P.cube, PAL.paper), spire: add(P.cyl, PAL.ink2), lamp: add(P.octa, PAL.ink2), beam: add(P.cyl, PAL.yellow, 0), mine: (owners[c.id] || []).includes(me) };
    W.cities[c.id] = C; }
  const PL = .05; const HT = [.62, .48, .38, .32];
  const SLOTS = { 1: [[0, 0]], 2: [[-.085, .02], [.085, -.02]], 3: [[-.09, .06], [.09, .06], [0, -.09]], 4: [[-.09, -.09], [.09, -.09], [-.09, .09], [.09, .09]] };
  W.topOf = (id) => { const C = W.cities[id]; const top = C.blocks.reduce((a, b, i) => Math.max(a, HT[i] * b.k * C.s * .8), .14 * C.s); return hOf(id) + PL + top; };
  W.wireOf = (id) => hOf(id) + PL + .3; /* where cables land: a fixed terminal height */
  function placeCity(C) { const [x, z] = posOf(C.id), h = hOf(C.id), s = C.s, n = C.blocks.length; const y0 = h + PL;
    const pw = (C.mine ? .62 : .5) * s; C.plinth.m = T(x, h, z, 0, pw, PL, pw); tint(C.plinth, C.mine ? CO_BH[me].col : C.on ? PAL.paper3 : tone.side);
    /* the town: two low houses, always there */
    C.house.m = T(x - .07 * s, y0, z + .1 * s, 0, .13 * s, .1 * s, .1 * s); C.house2.m = T(x + .1 * s, y0, z + .11 * s, 0, .08 * s, .07 * s, .08 * s);
    const sl = SLOTS[Math.min(4, n)] || []; let top = .14 * s, tx = x, tz = z;
    C.blocks.forEach((b, i) => { const [ox, oz] = sl[i] || [0, 0]; const w = (n === 1 ? .2 : .15) * s; const ht = Math.max(.001, HT[i] * b.k * s * .8);
      const bx = x + ox * s, bz = z + oz * s - .03 * s; b.it.m = T(bx, y0, bz, 0, w, ht, w);
      b.band.m = b.k > .3 ? T(bx, y0 + ht * .62, bz, 0, w * 1.04, .035 * s, w * 1.04) : ZERO; b.cap.m = b.k > .9 ? T(bx, y0 + ht, bz, 0, w * .5, .03 * s, w * .5) : ZERO;
      tint(b.band, C.glow > .05 ? PAL.yellow : PAL.ink2); b.band.ex = [C.glow > .05 ? 1.2 * C.glow : 0, 1, 0, 0];
      if (ht > top) { top = ht; tx = bx; tz = bz; } });
    /* two or more companies: a bridge links the blocks; three or more: a spire */
    C.bridge.m = n >= 2 ? T(x, y0 + .2 * s, z - .03 * s, 0, .3 * s, .04 * s, .06 * s) : ZERO;
    const sp = n >= 3 ? .22 * s : n >= 1 ? .1 * s : .06; C.spire.m = n >= 1 ? T(tx, y0 + top, tz, 0, .025, sp, .025) : ZERO;
    const g = C.glow; C.lamp.m = n >= 1 ? T(tx, y0 + top + sp, tz, 0, .09 * (1 + g), .11 * (1 + g), .09 * (1 + g)) : ZERO;
    tint(C.lamp, g > .05 ? PAL.yellow : PAL.ink2); C.lamp.ex = [g * 1.4, 1, 0, 0];
    C.beam.m = g > .01 ? T(tx, y0 + top, tz, 0, .07 * s, 2.2 * g, .07 * s) : ZERO; C.beam.ex = [1.5, .35 * g, 0, 0]; }

  /* ---------- lines ---------- */
  const ownerOf = {}; view.players.forEach(p => p.links.forEach(([a, b]) => { ownerOf[a + '|' + b] = ownerOf[b + '|' + a] = p.co; }));
  const MAST = .5;
  function makeLine(a, b, cost, co) {
    const on = inPlay(a) && inPlay(b); const L = { a, b, cost, co, on, segs: [add(P.beam, tone.line), add(P.beam, tone.line)], joint: add(P.cyl, tone.line), hiK: 0 };
    if (co) { const A = geoPos[a], B = geoPos[b]; const n = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / .85));
      L.masts = Array.from({ length: n }, (_, i) => ({ f: (i + 1) / (n + 1), k: 1, pole: add(P.cyl, PAL.ink2), arm: add(P.cube, CO_BH[co].col) }));
      L.cables = Array.from({ length: n + 1 }, () => ({ k: 1, it: add(P.beam, CO_BH[co].col) })); }
    W.lines.push(L); return L; }
  for (const [a, b, cost] of DE.edges) makeLine(a, b, cost, ownerOf[a + '|' + b]);
  const along = (path, f) => { const l1 = Math.hypot(path[1][0] - path[0][0], path[1][1] - path[0][1]), l2 = Math.hypot(path[2][0] - path[1][0], path[2][1] - path[1][1]); const d = f * (l1 + l2);
    if (d <= l1) { const k = d / (l1 || 1); return [lerp(path[0][0], path[1][0], k), lerp(path[0][1], path[1][1], k), path[1][0] - path[0][0], path[1][1] - path[0][1]]; }
    const k = (d - l1) / (l2 || 1); return [lerp(path[1][0], path[2][0], k), lerp(path[1][1], path[2][1], k), path[2][0] - path[1][0], path[2][1] - path[1][1]]; };
  W.along = along;
  function placeLine(L) { const p = pathOf(L.a, L.b); const y = Math.max(hOf(L.a), hOf(L.b)) + .006; L.path = p; L.y = y;
    const show = L.on || L.co; /* no lines into regions out of play */
    const lit = L.hiK > 0; const col = lit ? PAL.yellow : W.t > .5 ? PAL.paper3 : tone.line; const w = lit ? .07 : W.t > .5 ? .05 : .03;
    if (!show) { L.segs.forEach(s => s.m = ZERO); L.joint.m = ZERO; }
    else { L.segs[0].m = beamM([p[0][0], y, p[0][1]], [p[1][0], y, p[1][1]], w, .012); L.segs[1].m = beamM([p[1][0], y, p[1][1]], [p[2][0], y, p[2][1]], w, .012); L.joint.m = T(p[1][0], y - .006, p[1][1], 0, w, .012, w);
      for (const it of [...L.segs, L.joint]) { tint(it, col); it.ex = [lit ? .8 : 0, 1, 0, 0]; } }
    if (L.masts) { const tops = []; const net = W.netLit === L.co, spot = W.spot && W.spot === L.co, dim = W.spot && W.spot !== L.co;
      L.masts.forEach(m => { const [x, z, dx, dz] = along(p, m.f); const ry = Math.atan2(-dz, dx); const hh = MAST * m.k;
        m.pole.m = T(x, y, z, 0, .035, Math.max(.001, hh), .035); m.arm.m = T(x, y + hh, z, ry + Math.PI / 2, .24 * Math.min(1, m.k * 1.4), .04, .05); tops.push([x, y + hh - .01, z]);
        tint(m.arm, net || spot ? PAL.yellow : CO_BH[L.co].col); m.arm.ex = [net || spot ? 1 : 0, dim ? .3 : 1, 0, 0]; m.pole.ex = [0, dim ? .3 : 1, 0, 0]; });
      const ends = [[p[0][0], W.wireOf(L.a), p[0][1]], ...tops, [p[2][0], W.wireOf(L.b), p[2][1]]];
      L.cables.forEach((c, i) => { let q0 = ends[i], q1 = ends[i + 1]; if (L.rev) [q0, q1] = [q1, q0]; const q = [lerp(q0[0], q1[0], c.k), lerp(q0[1], q1[1], c.k), lerp(q0[2], q1[2], c.k)];
        c.it.m = beamM(q0, c.k > .001 ? q : [q0[0] + 1e-3, q0[1], q0[2]], .035, .035); tint(c.it, net || spot ? PAL.yellow : CO_BH[L.co].col); c.it.ex = [net ? 1.6 : spot ? .8 : 0, dim ? .3 : 1, 0, 0]; }); } }

  /* ---------- plants beside your cities: only during Power ---------- */
  const plantParts = (type) => { const p = []; const put = (mesh, col, m) => p.push({ mesh, col, m });
    if (type === 'coal' || type === 'hybrid') { put(P.cube, PAL.ink, T(0, 0, 0, 0, .2, .12, .14)); put(P.cyl, PAL.paper, T(-.05, 0, -.03, 0, .045, .3, .045)); put(P.cyl, PAL.paper, T(.04, 0, -.03, 0, .045, .24, .045)); }
    if (type === 'hybrid') put(P.cyl, PAL.blue, T(.16, 0, .04, 0, .12, .12, .12));
    if (type === 'oil') { put(P.cyl, PAL.blue, T(-.06, 0, 0, 0, .14, .14, .14)); put(P.cyl, PAL.blue, T(.1, 0, .02, 0, .11, .1, .11)); put(P.cube, PAL.paper, T(.02, 0, -.1, 0, .1, .07, .06)); }
    if (type === 'garbage') { put(P.cube, PAL.yellow, T(0, 0, 0, 0, .18, .14, .16)); put(P.cyl, PAL.ink, T(.05, .14, 0, 0, .04, .14, .04)); }
    if (type === 'uranium') { put(P.tower, PAL.paper, T(0, 0, 0, 0, .22, .3, .22)); put(P.cube, PAL.red, T(.15, 0, .05, 0, .12, .1, .12)); }
    if (type === 'eco') { put(P.cyl, PAL.paper, T(0, 0, 0, 0, .025, .34, .025)); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .3; p.push({ mesh: P.beam, col: PAL.green, m: beamM([0, .34, .02], [Math.cos(a) * .17, .34 + Math.sin(a) * .17, .02], .03, .012) }); } put(P.cube, PAL.green, T(.12, 0, .08, 0, .14, .02, .1)); }
    return p; };
  view.players.forEach((pl, pi) => { pl.plants.forEach((pp, k) => { if (!pl.cities.length) return; const type = (opt.plantType || (() => 'coal'))(pp.n);
    const city = pl.cities[k % pl.cities.length]; const ang = pi * 1.05 + k * 2.2 + .6; const parts = plantParts(type).map(q => ({ ...q, it: add(q.mesh, q.col) }));
    W.plants.push({ city, ox: Math.cos(ang) * .5, oz: Math.sin(ang) * .5, parts, owner: pl.co }); }); });
  function placePlant(pp) { const k = W.plantsK; if (k < .001) { pp.parts.forEach(q => q.it.m = ZERO); return; } const [x, z] = posOf(pp.city);
    const base = M4.mul(T(x + pp.ox, hOf(pp.city), z + pp.oz), T(0, 0, 0, 0, 1, k, 1)); for (const q of pp.parts) q.it.m = M4.mul(base, q.m); }

  /* ---------- effects: a runner for the route preview, a burst for construction ---------- */
  const runner = add(P.octa, PAL.yellow); runner.ex = [1.6, 1, 0, 0];
  const fx = []; /* transient items: {it, upd(t)} */
  W.layout = () => { for (const r of W.regions) { const s = Math.max(.001, 1 - W.t); r.it.m = T(0, r.d * s, 0, 0, 1, s, 1); r.it.ex = [0, 1 - W.t * .999, 0, 0]; }
    Object.values(W.cities).forEach(placeCity); W.lines.forEach(placeLine); W.plants.forEach(placePlant); R.invalidate(); };
  W.layout();

  W.morph = (to, ms = 1100) => { const from = W.t; const stop = R.hold(); return tween(D.reduced ? 0 : ms, k => { W.t = lerp(from, to, k); W.layout(); }, { ease: 'inout' }).then(stop); };
  W.setT = (t) => { W.t = t; W.layout(); };
  W.showPlants = (on, ms = 700) => { const from = W.plantsK, stop = R.hold(); return tween(D.reduced ? 0 : ms, k => { W.plantsK = lerp(from, on ? 1 : 0, k); W.layout(); }, { ease: 'inout' }).then(stop); };

  /* route preview: a yellow runner travels the route edge by edge and lights each line behind it */
  let pv = 0;
  W.preview = async (pairs) => { const id = ++pv; W.lines.forEach(l => l.hiK = 0); runner.m = ZERO; W.layout(); if (!pairs.length) return;
    const stop = R.hold(); const find = (a, b) => W.lines.find(l => (l.a === a && l.b === b) || (l.a === b && l.b === a));
    for (const [a, b] of pairs) { const L = find(a, b); if (!L || id !== pv) break; const p = L.a === a ? L.path : [...L.path].reverse();
      await tween(D.reduced ? 0 : 320, k => { if (id !== pv) return; const [x, z] = along(p, k); runner.m = T(x, L.y + .12, z, k * 6, .14, .16, .14); R.invalidate(); }, { ease: 'inout' }); if (id === pv) { L.hiK = 1; W.layout(); } }
    if (id === pv) { runner.m = ZERO; R.invalidate(); } stop(); };
  W.clearPreview = () => { pv++; W.lines.forEach(l => l.hiK = 0); runner.m = ZERO; W.layout(); };

  /* construction burst: a ripple on the ground and sparks thrown off the new block */
  W.burst = (id) => { const [x, z] = posOf(id), y = hOf(id) + PL, top = W.topOf(id); const stop = R.hold();
    const ring = add(P.disc, PAL.yellow, 1); ring.ex = [1.4, 1, 0, 0];
    const sparks = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2 + Math.random() * .3, v = .9 + Math.random() * .8, it = add(P.cube, i % 3 ? PAL.yellow : PAL.white); it.ex = [1.6, 1, 0, 0]; return { it, a, v, up: 1.4 + Math.random() * 1.2, r: Math.random() * 6 }; });
    return tween(D.reduced ? 0 : 900, k => { const r = .2 + k * 1.8; ring.m = T(x, y + .005, z, 0, r, 1, r); ring.ex = [1.4, Math.max(0, 1 - k), 0, 0];
      sparks.forEach(s => { const t = k * .9, d = s.v * t; s.it.m = T(x + Math.cos(s.a) * d, top + s.up * t - 3.2 * t * t, z + Math.sin(s.a) * d, s.r + k * 8, .05 * (1 - k * .6), .05 * (1 - k * .6), .05 * (1 - k * .6)); s.it.ex = [1.6, k > .85 ? (1 - k) / .15 : 1, 0, 0]; }); R.invalidate(); }, { ease: 'out' })
      .then(() => { R.remove(ring); sparks.forEach(s => R.remove(s.it)); R.invalidate(); stop(); }); };

  /* construction: masts rise one by one, cables run, a new block extrudes in the company colour, then the burst */
  W.build = async (co, from, to) => { const stop = R.hold();
    const old = W.lines.find(l => (l.a === from && l.b === to) || (l.a === to && l.b === from)); let L = old;
    if (old && !old.co) { L = makeLine(old.a, old.b, old.cost, co); W.lines.splice(W.lines.indexOf(old), 1); [...old.segs, old.joint].forEach(it => R.remove(it)); }
    const rev = L && L.a !== from; if (L && L.masts) { L.masts.forEach(m => m.k = 0); L.cables.forEach(c => c.k = 0); W.layout();
      const ms = rev ? [...L.masts].reverse() : L.masts; const cs = rev ? [...L.cables].reverse() : L.cables;
      for (const m of ms) await tween(D.reduced ? 0 : 260, k => { m.k = k; W.layout(); }, { ease: 'inout' });
      L.rev = rev; for (const c of cs) await tween(D.reduced ? 0 : 240, k => { c.k = k; W.layout(); }, { ease: 'inout' }); }
    const C = W.cities[to]; if (!C.blocks.some(b => b.co === co)) { const b = block(co, 0); C.blocks.push(b); if (co === me) C.mine = true;
      await tween(D.reduced ? 0 : 620, k => { b.k = k; W.layout(); }, { ease: 'inout' }); }
    await W.burst(to); stop(); };

  /* power: each tower lights (windows, lamp, a light column), then the whole network glows */
  W.light = async (ids, co, onEach) => { const stop = R.hold();
    for (let i = 0; i < ids.length; i++) { const C = W.cities[ids[i]]; W.powered.add(ids[i]); onEach?.(i);
      await tween(D.reduced ? 0 : 480, k => { C.glow = k; W.layout(); }, { ease: 'out' }); }
    W.netLit = co; W.layout(); stop(); };
  W.unlight = () => { W.powered.clear(); W.netLit = null; Object.values(W.cities).forEach(C => C.glow = 0); W.layout(); };
  W.setSpot = (co) => { W.spot = co || null; W.layout(); };

  /* ---------- projection helpers and camera framing ---------- */
  W.project = (id) => { const [x, z] = posOf(id); return R.project([x, W.topOf(id) + .3, z]); };
  W.projectBase = (id) => { const [x, z] = posOf(id); return R.project([x, hOf(id), z]); };
  W.projectLine = (L) => { const p = L.path, m = along(p, .5); return R.project([m[0], L.y + .02, m[1]]); };
  W.projectRegion = (r) => R.project([r.p[0], r.d + .01, r.p[1]]);
  const fit = (pts, aspect, pitch, pad, minSpan) => { const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]); const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, z0 = Math.min(...zs) - pad, z1 = Math.max(...zs) + pad;
    const fov = .3; const span = Math.max(minSpan, (x1 - x0) / aspect, (z1 - z0) * Math.sin(pitch) + .9); return { tx: (x0 + x1) / 2, tz: (z0 + z1) / 2 + .7, ty: 0, fov, pitch, yaw: -.06, dist: 1.05 * span / (2 * Math.tan(fov / 2)) }; };
  W.frameAll = (aspect, mode = 'geo') => mode === 'geo' ? fit(W.landPts, aspect, .86, .15, 6) : fit(Object.values(diaPos), aspect, .86, .6, 6);
  W.frameIds = (ids, aspect, mode = 'diagram') => fit(ids.map(i => (mode === 'geo' ? geoPos : diaPos)[i]), aspect, .92, 1.6, 8);
  return W;
}
