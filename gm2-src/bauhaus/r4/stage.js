/* GM2 Bauhaus round 4 — the diagram is the map.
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
const shade = (h, k) => '#' + hex(h).slice(0, 3).map(v => Math.round(Math.max(0, Math.min(1, v * k)) * 255).toString(16).padStart(2, '0')).join('');
/* round 4: the diagram is the map for the whole game. Three studies of what that map is made of. */
export const STYLES = {
  transit: { name: 'Transit', bg: '#CEC8BA', on: ['#EDE9E0'], off: '#BCB5A6', h: [.1], hOff: .05, gap: .05, line: '#A29B8D', lineW: .07, flat: true,
    house: '#FFFFFF', houseOff: '#B0A999', plinth: '#DCD6C9', lbl: '#161616', key: [.5, .48, .46], amb: .6 },
  relief: { name: 'Relief', bg: '#C2BCAE', on: ['#EAD7A2', '#C3CFDE', '#E5C3B2', '#C9D7C0', '#EFEADD', '#D6CDE0'], off: '#ADA698', h: [.18, .3, .42, .54, .66, .78], hOff: .06, gap: .0, line: '#8F887B', lineW: .035,
    house: '#FFFFFF', houseOff: '#9F988A', plinth: '#E3DDD0', lbl: '#161616', key: [.6, .57, .52], amb: .55 },
  night: { name: 'Night', bg: '#202838', on: ['#344055'], off: '#283142', h: [.12], hOff: .06, gap: .04, line: '#4E5A70', lineW: .04, night: true,
    house: '#56627A', houseOff: '#323C4E', plinth: '#3E4A60', lbl: '#F2EFE7', key: [.36, .4, .55], amb: .42 },
};
export const TONES = STYLES;
const LDIR = (() => { const e = 50 * Math.PI / 180, h = Math.cos(e) / Math.SQRT2; return [h, -Math.sin(e), h * .7]; })();
const look = (t) => { const L = { id: 'stage4', ldir: LDIR, wrap: .25, shadows: true, shadowSpan: 11.5, fogD: 400, sat: 1, expo: 1, shoulder: 0,
  bg: H(t.bg), fog: H(t.bg), key: t.key, sky: [1, 1, 1], ground: H(t.bg), amb: t.amb, rim: [0, 0, 0], emit: H(PAL.yellow), shadowK: t.night ? .45 : .3,
  ink: H(PAL.ink), inkA: .45, bloom: t.night ? .9 : .25, bloomTh: t.night ? .6 : .97, vig: t.night ? .3 : .12 }; L.field = new Float32Array([...H(t.bg), ...H(t.bg), ...H(t.bg), ...H(t.bg)]); return L; };
const pip = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const T = M4.trs;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function beamM(p, q, w, h = w) { const d = sub(q, p), L = Math.hypot(...d) || 1e-4, x = norm(d); let z = cross(x, [0, 1, 0]); if (Math.hypot(...z) < 1e-4) z = [0, 0, 1]; z = norm(z); const y = cross(z, x);
  return new Float32Array([x[0] * L, x[1] * L, x[2] * L, 0, y[0] * h, y[1] * h, y[2] * h, 0, z[0] * w, z[1] * w, z[2] * w, 0, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, 1]); }
const ZERO = T(0, -50, 0, 0, .0001, .0001, .0001);


export function createStage(R, view, opt = {}) {
  const sty = STYLES[opt.style || opt.tone || 'transit'] || STYLES.transit; R.look = look(sty); const P = primitives(R);
  P.beam = R.mesh(new G().put(box(1, 1, 1, [1, 1, 1, 1]), 0, -.5, 0).out());
  P.tower = R.mesh(lathe([[.5, 0], [.32, .55], [.36, 1]], 32, [1, 1, 1, 1]).out());
  const add = (mesh, col, a = 1) => R.add(mesh, ZERO, [...H(col), 1], [0, a, 0, 0]);
  const tint = (it, col) => { it.tint = [...H(col), 1]; };
  const me = opt.me || view.players[0].co;
  const W = { R, P, t: 1, sty, tone: sty, cities: {}, lines: [], plants: [], regions: [], powered: new Set(), plantsK: 0, netLit: null, spot: null };

  const regions = new Set(view.regions); const regOf = Object.fromEntries(DE.cities.map(c => [c.id, c.reg])); const inPlay = (id) => regions.has(regOf[id]);
  const geoPos = Object.fromEntries(DE.cities.map(c => [c.id, [wx(c.x), wz(c.y)]])); const diaPos = diagramLayout(.5);
  W.geoPos = geoPos; W.diaPos = diaPos;
  const regIdx = {}; view.regions.forEach((r, i) => { regIdx[r] = i; });
  const plateH = (reg) => regions.has(reg) ? sty.h[regIdx[reg] % sty.h.length] : sty.hOff;
  const plateCol = (reg) => regions.has(reg) ? sty.on[regIdx[reg] % sty.on.length] : sty.off;

  /* ---------- the map: a field of grid cells, each owned by its nearest city's region (diagram coordinates) ---------- */
  const RP = regionPolys(geoPos); const polys = Object.values(RP).flat(1); const ids = DE.cities.map(c => c.id);
  const allPts = [...polys.flat(1), ...Object.values(diaPos)]; const ST = .25;
  const bx0 = Math.min(...allPts.map(p => p[0])) - .5, bx1 = Math.max(...allPts.map(p => p[0])) + .5, bz0 = Math.min(...allPts.map(p => p[1])) - .5, bz1 = Math.max(...allPts.map(p => p[1])) + .5;
  const NI = Math.ceil((bx1 - bx0) / ST), NJ = Math.ceil((bz1 - bz0) / ST); const cell = new Map();
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) { const c = [bx0 + (i + .5) * ST, bz0 + (j + .5) * ST]; let best = null, bd = 1e9;
    for (const id of ids) { const q = diaPos[id]; const d = Math.hypot(q[0] - c[0], q[1] - c[1]); if (d < bd) { bd = d; best = id; } }
    if (bd > 2.6) continue; if (bd > .5 && !polys.some(pl => pip(c, pl))) continue; cell.set(i + ',' + j, regOf[best]); }
  const plates = {};
  for (const [k, reg] of cell) { const [i, j] = k.split(',').map(Number); const nb = (di, dj) => cell.get((i + di) + ',' + (j + dj)); const gp = sty.gap / 2;
    const ix0 = nb(-1, 0) && nb(-1, 0) !== reg ? gp : 0, ix1 = nb(1, 0) && nb(1, 0) !== reg ? gp : 0, iz0 = nb(0, -1) && nb(0, -1) !== reg ? gp : 0, iz1 = nb(0, 1) && nb(0, 1) !== reg ? gp : 0;
    const x0 = bx0 + i * ST + ix0, x1 = bx0 + (i + 1) * ST - ix1, z0 = bz0 + j * ST + iz0, z1 = bz0 + (j + 1) * ST - iz1; const hgt = plateH(reg), col = plateCol(reg);
    plates[reg] ||= new G(); plates[reg].put(box(x1 - x0, hgt, z1 - z0, [...H(shade(col, .78)), 0], 0, new G(), [...H(col), 0]), (x0 + x1) / 2, 0, (z0 + z1) / 2); }
  for (const [reg, g] of Object.entries(plates)) W.regions.push({ reg, it: R.add(R.mesh(g.out()), M4.id(), [1, 1, 1, 0], [0, 1, 0, 0]), d: plateH(reg), on: regions.has(reg) });
  W.landPts = Object.values(diaPos); W.regionLabels = [];
  for (const reg of Object.keys(DE.regions)) { const cs = DE.cities.filter(c => c.reg === reg).map(c => diaPos[c.id]); if (!cs.length) continue;
    const cx = cs.reduce((a, q) => a + q[0], 0) / cs.length, cz = cs.reduce((a, q) => a + q[1], 0) / cs.length;
    W.regionLabels.push({ reg, name: DE.regions[reg].name, on: regions.has(reg), p: [cx, cz + .3], d: plateH(reg) }); }

  const posOf = (id) => diaPos[id];
  const hOf = (id) => plateH(regOf[id]);
  W.posOf = posOf; W.hOf = hOf; W.inPlay = inPlay;
  const pathOf = (a, b) => { const A2 = diaPos[a], B2 = diaPos[b]; const o = octilinear(A2, B2); const c2 = o.length === 3 ? o[1] : [(A2[0] + B2[0]) / 2, (A2[1] + B2[1]) / 2]; return [A2, c2, B2]; };

  /* ---------- cities: a cluster, one block per company; power fills each block with strips, bottom to top ---------- */
  const owners = {}; view.players.forEach(p => p.cities.forEach(c => (owners[c] ||= []).push(p.co)));
  const BIG = ['berlin', 'hamburg', 'muenchen', 'koeln', 'frankfurt'];
  const NS = 4;
  const block = (co, k = 1) => ({ co, k, it: add(P.cube, CO_BH[co].col), band: add(P.cube, PAL.ink2), cap: add(P.cube, PAL.paper), strips: Array.from({ length: NS }, () => add(P.cube, PAL.yellow)) });
  for (const c of DE.cities) { const on = inPlay(c.id); const s = BIG.includes(c.id) ? 1.5 : 1.2;
    const C = { id: c.id, on, s, glow: 0, spotK: 0, plinth: add(P.cube, sty.plinth), house: add(P.cube, on ? sty.house : sty.houseOff), house2: add(P.cube, on ? sty.house : sty.houseOff),
      blocks: (owners[c.id] || []).map(co => block(co)), bridge: add(P.cube, PAL.paper), spire: add(P.cyl, PAL.ink2), lamp: add(P.octa, PAL.ink2), mine: (owners[c.id] || []).includes(me) };
    W.cities[c.id] = C; }
  const PL = .05; const HT = [.62, .48, .38, .32];
  const SLOTS = { 1: [[0, 0]], 2: [[-.085, .02], [.085, -.02]], 3: [[-.09, .06], [.09, .06], [0, -.09]], 4: [[-.09, -.09], [.09, -.09], [-.09, .09], [.09, .09]] };
  W.topOf = (id) => { const C = W.cities[id]; const top = C.blocks.reduce((a, b, i) => Math.max(a, HT[i] * b.k * C.s * .8), .14 * C.s); return hOf(id) + PL + top; };
  W.wireOf = (id) => hOf(id) + PL + .3;
  function placeCity(C) { const [x, z] = posOf(C.id), h = hOf(C.id), s = C.s, n = C.blocks.length; const y0 = h + PL;
    const pw = (C.mine ? .62 : .5) * s; C.plinth.m = T(x, h, z, 0, pw, PL, pw); tint(C.plinth, C.mine ? CO_BH[me].col : C.on ? sty.plinth : shade(sty.off, .9));
    C.house.m = T(x - .07 * s, y0, z + .1 * s, 0, .13 * s, .1 * s, .1 * s); C.house2.m = T(x + .1 * s, y0, z + .11 * s, 0, .08 * s, .07 * s, .08 * s);
    const sl = SLOTS[Math.min(4, n)] || []; let top = .14 * s, tx = x, tz = z;
    C.blocks.forEach((b, i) => { const [ox, oz] = sl[i] || [0, 0]; const w = (n === 1 ? .2 : .15) * s; const ht = Math.max(.001, HT[i] * b.k * s * .8);
      const bx = x + ox * s, bz = z + oz * s - .03 * s; b.it.m = T(bx, y0, bz, 0, w, ht, w);
      const lit = Math.max(C.glow, b.co === W.spot ? C.spotK : 0);
      b.band.m = b.k > .3 && lit < .05 ? T(bx, y0 + ht * .62, bz, 0, w * 1.04, .035 * s, w * 1.04) : ZERO; tint(b.band, sty.night ? PAL.yellow : PAL.ink2); b.band.ex = [sty.night ? .5 : 0, 1, 0, 0];
      b.cap.m = b.k > .9 ? T(bx, y0 + ht, bz, 0, w * .5, .03 * s, w * .5) : ZERO;
      /* power strips: four bands light one after another from the base up, each wrapping the block */
      b.strips.forEach((st, j) => { const f = Math.max(0, Math.min(1, lit * NS - j)); const sh = ht / NS * .72;
        st.m = f > .001 ? T(bx, y0 + ht * j / NS + ht / NS * .14, bz, 0, w * (1.02 + .1 * f), sh * f, w * (1.02 + .1 * f)) : ZERO; st.ex = [1.3, 1, 0, 0]; });
      if (ht > top) { top = ht; tx = bx; tz = bz; } });
    C.bridge.m = n >= 2 ? T(x, y0 + .2 * s, z - .03 * s, 0, .3 * s, .04 * s, .06 * s) : ZERO;
    const sp = n >= 3 ? .22 * s : n >= 1 ? .1 * s : .06; C.spire.m = n >= 1 ? T(tx, y0 + top, tz, 0, .025, sp, .025) : ZERO;
    const g = Math.max(C.glow, C.spotK); C.lamp.m = n >= 1 ? T(tx, y0 + top + sp, tz, 0, .09 * (1 + g * .6), .11 * (1 + g * .6), .09 * (1 + g * .6)) : ZERO;
    tint(C.lamp, g > .05 ? PAL.yellow : PAL.ink2); C.lamp.ex = [g * 1.4, 1, 0, 0]; }

  /* ---------- lines: flat transit bands, or pylons and cables ---------- */
  const ownerOf = {}; view.players.forEach(p => p.links.forEach(([a, b]) => { ownerOf[a + '|' + b] = ownerOf[b + '|' + a] = p.co; }));
  const MAST = .5;
  function makeLine(a, b, cost, co) {
    const on = inPlay(a) && inPlay(b); const L = { a, b, cost, co, on, k: 1, segs: [add(P.beam, sty.line), add(P.beam, sty.line)], joint: add(P.cyl, sty.line), hiK: 0 };
    if (co && !sty.flat) { const A = diaPos[a], B = diaPos[b]; const n = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / .85));
      L.masts = Array.from({ length: n }, (_, i) => ({ f: (i + 1) / (n + 1), k: 1, pole: add(P.cyl, PAL.ink2), arm: add(P.cube, CO_BH[co].col) }));
      L.cables = Array.from({ length: n + 1 }, () => ({ k: 1, it: add(P.beam, CO_BH[co].col) })); }
    W.lines.push(L); return L; }
  for (const [a, b, cost] of DE.edges) makeLine(a, b, cost, ownerOf[a + '|' + b]);
  const plen = (p) => Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) + Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]);
  const along = (path, f) => { const l1 = Math.hypot(path[1][0] - path[0][0], path[1][1] - path[0][1]), l2 = Math.hypot(path[2][0] - path[1][0], path[2][1] - path[1][1]); const d = f * (l1 + l2);
    if (d <= l1) { const k = d / (l1 || 1); return [lerp(path[0][0], path[1][0], k), lerp(path[0][1], path[1][1], k), path[1][0] - path[0][0], path[1][1] - path[0][1]]; }
    const k = (d - l1) / (l2 || 1); return [lerp(path[1][0], path[2][0], k), lerp(path[1][1], path[2][1], k), path[2][0] - path[1][0], path[2][1] - path[1][1]]; };
  W.along = along;
  function placeLine(L) { const p0 = pathOf(L.a, L.b); const p = L.rev ? [...p0].reverse() : p0; L.path = p0; const y = Math.max(hOf(L.a), hOf(L.b)) + .006; L.y = y;
    const show = L.on || L.co; const net = L.co && W.netLit === L.co, spot = W.spot && W.spot === L.co, dim = W.spot && L.co && W.spot !== L.co;
    const lit = L.hiK > 0 || (sty.flat && (net || spot)); const own = sty.flat && L.co;
    const col = lit ? PAL.yellow : own ? CO_BH[L.co].col : sty.line; const w = own ? .15 : lit ? sty.lineW * 1.8 : sty.lineW;
    if (!show) { L.segs.forEach(s => s.m = ZERO); L.joint.m = ZERO; }
    else { const l1 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), tot = plen(p); const kk = own ? L.k : 1; const d = kk * tot;
      const e0 = d >= l1 ? p[1] : along(p, kk); const e1 = d > l1 ? along(p, kk) : null;
      L.segs[0].m = d > .001 ? beamM([p[0][0], y, p[0][1]], [e0[0], y, e0[1]], w, .014) : ZERO; L.segs[1].m = e1 ? beamM([p[1][0], y, p[1][1]], [e1[0], y, e1[1]], w, .014) : ZERO;
      L.joint.m = d >= l1 ? T(p[1][0], y - .007, p[1][1], 0, w, .014, w) : ZERO;
      for (const it of [...L.segs, L.joint]) { tint(it, col); it.ex = [lit ? (sty.night ? 1.4 : .9) : 0, dim ? .3 : 1, 0, 0]; } }
    if (L.masts) { const tops = [];
      L.masts.forEach(m => { const [x, z, dx, dz] = along(p0, m.f); const ry = Math.atan2(-dz, dx); const hh = MAST * m.k;
        m.pole.m = T(x, y, z, 0, .035, Math.max(.001, hh), .035); m.arm.m = T(x, y + hh, z, ry + Math.PI / 2, .24 * Math.min(1, m.k * 1.4), .04, .05); tops.push([x, y + hh - .01, z]);
        tint(m.arm, net || spot ? PAL.yellow : CO_BH[L.co].col); m.arm.ex = [net || spot ? 1 : 0, dim ? .3 : 1, 0, 0]; m.pole.ex = [0, dim ? .3 : 1, 0, 0]; });
      const ends = [[p0[0][0], W.wireOf(L.a), p0[0][1]], ...tops, [p0[2][0], W.wireOf(L.b), p0[2][1]]];
      L.cables.forEach((c, i) => { let q0 = ends[i], q1 = ends[i + 1]; if (L.rev) [q0, q1] = [q1, q0]; const q = [lerp(q0[0], q1[0], c.k), lerp(q0[1], q1[1], c.k), lerp(q0[2], q1[2], c.k)];
        c.it.m = beamM(q0, c.k > .001 ? q : [q0[0] + 1e-3, q0[1], q0[2]], .035, .035); tint(c.it, net || spot ? PAL.yellow : CO_BH[L.co].col); c.it.ex = [net ? 1.6 : spot ? .9 : sty.night ? .35 : 0, dim ? .3 : 1, 0, 0]; }); } }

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
    W.plants.push({ city, ox: Math.cos(ang) * .42, oz: Math.sin(ang) * .42, parts, owner: pl.co, n: pp.n }); }); });
  function placePlant(pp) { const k = W.plantsK; if (k < .001) { pp.parts.forEach(q => q.it.m = ZERO); return; } const [x, z] = posOf(pp.city);
    const hi = W.plantHi == null || W.plantHi === pp.n; const base = M4.mul(T(x + pp.ox, hOf(pp.city), z + pp.oz), T(0, 0, 0, 0, 1, k, 1)); for (const q of pp.parts) { q.it.m = M4.mul(base, q.m); q.it.ex = [0, pp.owner === me && !hi ? .3 : 1, 0, 0]; } }

  W.layout = () => { Object.values(W.cities).forEach(placeCity); W.lines.forEach(placeLine); W.plants.forEach(placePlant); R.invalidate(); };
  W.layout();
  W.morph = () => Promise.resolve(); W.setT = () => {};
  W.showPlants = (on, ms = 700) => { const from = W.plantsK, stop = R.hold(); return tween(D.reduced ? 0 : ms, k => { W.plantsK = lerp(from, on ? 1 : 0, k); W.layout(); }, { ease: 'inout' }).then(stop); };
  W.focusPlant = (n) => { W.plantHi = n; W.layout(); };

  /* ---------- route preview: square dots march along the route and pulse until the choice changes ---------- */
  let pv = 0, dots = [];
  const findL = (a, b) => W.lines.find(l => (l.a === a && l.b === b) || (l.a === b && l.b === a));
  W.clearPreview = () => { pv++; dots.forEach(d => R.remove(d)); dots = []; W.lines.forEach(l => l.hiK = 0); W.layout(); };
  W.preview = (pairs) => { W.clearPreview(); if (!pairs.length) return; const id = pv;
    const segs = pairs.map(([a, b]) => { const L = findL(a, b); return L ? { L, p: L.a === a ? L.path : [...L.path].reverse() } : null; }).filter(Boolean); if (!segs.length) return;
    const lens = segs.map(s => plen(s.p)), tot = lens.reduce((a, b) => a + b, 0); const n = Math.max(6, Math.round(tot / .3));
    dots = Array.from({ length: n }, () => { const it = add(P.cube, PAL.yellow); it.ex = [1.5, 1, 0, 0]; return it; });
    const at = (f) => { let d = f * tot; for (let i = 0; i < segs.length; i++) { if (d <= lens[i] || i === segs.length - 1) { const q = along(segs[i].p, Math.min(1, d / (lens[i] || 1))); return [q[0], segs[i].L.y, q[1], Math.atan2(-q[3], q[2])]; } d -= lens[i]; } };
    segs.forEach(s => s.L.hiK = 1); W.layout(); const stop = R.hold(); const t0 = performance.now(); const rev = Math.max(.35, .22 * segs.length);
    const tick = () => { if (id !== pv) { stop(); return; } const t = (performance.now() - t0) / 1000; const shown = D.reduced ? 1 : Math.min(1, t / rev);
      dots.forEach((it, i) => { const f = ((i / n) + (D.reduced ? 0 : t * .5 / tot)) % 1; if (f > shown) { it.m = ZERO; return; } const [x, y, z, ry] = at(f);
        const s = .16 + (D.reduced ? 0 : .05 * Math.sin(t * 7 - i * .7)); it.m = T(x, y + .04, z, ry, s, .07, s); });
      R.invalidate(); requestAnimationFrame(tick); };
    tick(); };

  /* ---------- construction stamp: a square frame drops onto the city and settles, then lifts away ---------- */
  W.burst = (id, co = me) => { const [x, z] = posOf(id), y = hOf(id) + PL; const hs = .42 * W.cities[id].s; const stop = R.hold();
    const bars = Array.from({ length: 4 }, () => add(P.cube, CO_BH[co].col));
    const set = (yy, sc, a) => { const e = hs * sc, t = .06; bars[0].m = T(x, yy, z - e, 0, 2 * e + t, .05, t); bars[1].m = T(x, yy, z + e, 0, 2 * e + t, .05, t); bars[2].m = T(x - e, yy, z, 0, t, .05, 2 * e); bars[3].m = T(x + e, yy, z, 0, t, .05, 2 * e); bars.forEach(b => b.ex = [0, a, 0, 0]); R.invalidate(); };
    return tween(D.reduced ? 0 : 380, k => set(y + 1.6 * (1 - k), 1.6 - .6 * k, 1), { ease: t => t * t * t })
      .then(() => tween(D.reduced ? 0 : 420, k => set(y + .002, 1 + .18 * k, 1 - k), { ease: 'out' }))
      .then(() => { bars.forEach(b => R.remove(b)); R.invalidate(); stop(); }); };

  W.build = async (co, from, to) => { const stop = R.hold();
    const old = findL(from, to); let L = old;
    if (old && !old.co) { L = makeLine(old.a, old.b, old.cost, co); W.lines.splice(W.lines.indexOf(old), 1); [...old.segs, old.joint].forEach(it => R.remove(it)); }
    const rev = L && L.a !== from; if (L) L.rev = sty.flat ? rev : false;
    if (L && sty.flat) { L.k = 0; W.layout(); await tween(D.reduced ? 0 : 700, k => { L.k = k; W.layout(); }, { ease: 'inout' }); }
    if (L && L.masts) { L.masts.forEach(m => m.k = 0); L.cables.forEach(c => c.k = 0); W.layout();
      const ms = rev ? [...L.masts].reverse() : L.masts; const cs = rev ? [...L.cables].reverse() : L.cables;
      for (const m of ms) await tween(D.reduced ? 0 : 260, k => { m.k = k; W.layout(); }, { ease: 'inout' });
      L.rev = rev; for (const c of cs) await tween(D.reduced ? 0 : 240, k => { c.k = k; W.layout(); }, { ease: 'inout' }); L.rev = false; }
    const C = W.cities[to]; if (!C.blocks.some(b => b.co === co)) { const b = block(co, 0); C.blocks.push(b); if (co === me) C.mine = true;
      await tween(D.reduced ? 0 : 620, k => { b.k = k; W.layout(); }, { ease: 'inout' }); }
    await W.burst(to, co); stop(); };

  /* power: each city's blocks fill strip by strip, then the whole network glows */
  W.light = async (ids, co, onEach) => { const stop = R.hold();
    for (let i = 0; i < ids.length; i++) { const C = W.cities[ids[i]]; W.powered.add(ids[i]); onEach?.(i);
      await tween(D.reduced ? 0 : 560, k => { C.glow = k; W.layout(); }, { ease: 'inout' }); }
    W.netLit = co; W.layout(); stop(); };
  W.unlight = () => { W.powered.clear(); W.netLit = null; Object.values(W.cities).forEach(C => C.glow = 0); W.layout(); };
  /* tap a player: their network lights and their cities fill */
  W.setSpot = (co) => { Object.values(W.cities).forEach(C => C.spotK = 0); W.spot = co || null; if (!co) { W.layout(); return; } const stop = R.hold(); const cs = Object.values(W.cities).filter(C => C.blocks.some(b => b.co === co));
    tween(D.reduced ? 0 : 700, k => { cs.forEach(C => C.spotK = k); W.layout(); }, { ease: 'out' }).then(stop); };

  /* ---------- projection helpers and camera framing ---------- */
  W.project = (id) => { const [x, z] = posOf(id); return R.project([x, W.topOf(id) + .3, z]); };
  W.projectBase = (id) => { const [x, z] = posOf(id); return R.project([x, hOf(id), z]); };
  W.projectLine = (L) => { const p = L.path, m = along(p, .5); return R.project([m[0], L.y + .02, m[1]]); };
  W.projectRegion = (r) => R.project([r.p[0], r.d + .01, r.p[1]]);
  const fit = (pts, aspect, pitch, pad, minSpan) => { const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]); const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, z0 = Math.min(...zs) - pad, z1 = Math.max(...zs) + pad;
    const fov = .3; const span = Math.max(minSpan, (x1 - x0) / aspect, (z1 - z0) * Math.sin(pitch) + .9); return { tx: (x0 + x1) / 2, tz: (z0 + z1) / 2 + .7, ty: 0, fov, pitch, yaw: -.06, dist: 1.05 * span / (2 * Math.tan(fov / 2)) }; };
  W.frameAll = (aspect) => fit(Object.values(diaPos), aspect, .9, .5, 6);
  W.frameIds = (ids, aspect) => fit(ids.map(i => diaPos[i]), aspect, .95, 1.6, 8);
  return W;
}
