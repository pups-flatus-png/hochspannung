/* Elevation: the opening drew a plan, the ending builds it. Every powered city becomes one storey of its company's tower;
   the camera turns from plan to axonometric to a pure front elevation, a datum line measures the roofs, the tallest lit tower is the name. */
import { W, H, C, FD, FT, FN, clamp, lerp, seg, MECH, OUT, IO, DROP, E, knock, mix, alpha, camera, lerpCam, fit, OPENING_BOX, poly, trace, text, textW, fitSize, clip, rise, dim, soft, paper, photo, ORD } from '../lib.js';

const SA = Math.sin(32 * Math.PI / 180), CA = Math.cos(32 * Math.PI / 180), OCHRE = '#D2A200', LAND = '#F7F6F1', TU = 14;
const cache = new WeakMap();

/* ---------- a box in any camera. Visible walls come from the camera's own yaw (lib's block() picks the wrong side wall). ---------- */
function box(g, P, x, y, z, w, d, h, col, o = {}) {
  if (h <= 0 || w <= 0) return; const a = P.yaw * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), p = (X, Y, Z) => P(X, Y, Z), cp = P.cp > .02;
  const T = [p(x, y, z + h), p(x + w, y, z + h), p(x + w, y + d, z + h), p(x, y + d, z + h)], F = [p(x, y + d, z + h), p(x + w, y + d, z + h), p(x + w, y + d, z), p(x, y + d, z)];
  const side = sa < -.02 ? [p(x, y, z + h), p(x, y + d, z + h), p(x, y + d, z), p(x, y, z)] : sa > .02 ? [p(x + w, y, z + h), p(x + w, y + d, z + h), p(x + w, y + d, z), p(x + w, y, z)] : null;
  g.save(); g.lineJoin = 'miter';
  if (o.hollow) { g.strokeStyle = o.line || C.ink; g.lineWidth = o.lw || 1.3; const fl = (f) => { g.fillStyle = C.paper; poly(g, f); g.fill(); }; if (cp && side) { fl(side); poly(g, side); g.stroke(); } if (cp && ca > .02) { fl(F); poly(g, F); g.stroke(); } if (P.sp > .01) { fl(T); poly(g, T); g.stroke(); } g.restore(); return; }
  const face = (f, c) => { poly(g, f); g.fillStyle = c; g.fill(); g.strokeStyle = c; g.lineWidth = .7; g.stroke(); };
  if (cp && side) face(side, mix(col, '#000000', .3)); if (cp && ca > .02) { face(F, mix(col, '#000000', .07)); g.fillStyle = alpha('#000000', .15); poly(g, [lerpP(F[3], F[0], .14), lerpP(F[2], F[1], .14), F[2], F[3]]); g.fill();
    g.strokeStyle = alpha('#FFFFFF', .4); g.lineWidth = 1.2; g.beginPath(); g.moveTo(...F[0]); g.lineTo(...F[1]); g.stroke(); if (o.win) windows(g, F, o.win.lit, col); }
  if (P.sp > .01) face(T, mix(col, '#FFFFFF', .14)); g.restore(); }
const lerpP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
/* four window openings on a front face F (top-left, top-right, bottom-right, bottom-left) */
function windows(g, F, lit, col) { g.fillStyle = lit ? (col.toLowerCase() === '#f1be00' ? '#FFFBEA' : C.yellow) : C.ink2; const [A, B, , D] = F; g.beginPath();
  for (let i = 0; i < 4; i++) { const u0 = .14 + .72 * i / 4 + .02, u1 = u0 + .12; for (const [a, b, c, d] of [[u0, .3, u1, .72]]) { const q = (u, v) => [A[0] + (B[0] - A[0]) * u + (D[0] - A[0]) * v, A[1] + (B[1] - A[1]) * u + (D[1] - A[1]) * v]; const r = [q(a, b), q(c, b), q(c, d), q(a, d)]; r.forEach((s, k) => k ? g.lineTo(...s) : g.moveTo(...s)); g.closePath(); } } g.fill(); }

/* ---------- fixed geometry, the same for every sheet length ---------- */
function geometry(M) {
  const n = M.n, PL = M.players, f = fit(M, OPENING_BOX), [bx0, by0, bx1, by1] = M.box, mcx = (bx0 + bx1) / 2, mcy = (by0 + by1) / 2;
  const maxB = Math.max(...PL.map(p => p.built)), maxP = Math.max(...PL.map(p => p.powered)), pitchPx = Math.min(143, 650 / n), se = pitchPx / 130;
  const hu = 620 / (maxB + 1.4) / se, wU = clamp(hu * 3.2, 66, 100), inset = (130 - wU) / 2, x0px = n >= 4 ? 1150 - n * pitchPx : 815 - n * pitchPx / 2;
  const Ys = by1 + 30, Xs = (CA * bx1 + SA * by1 + 30 - SA * Ys) / CA, sU = 9 / f.s;
  const PLN = { yaw: 0, pitch: 90, s: f.s, cx: mcx, cy: mcy, cz: 0, x: OPENING_BOX[0] + OPENING_BOX[2] / 2, y: OPENING_BOX[1] + OPENING_BOX[3] / 2 };
  const c0 = camera({ yaw: -32, pitch: 38, s: 1, cx: mcx, cy: mcy, cz: 0, x: 0, y: 0 }), pts = []; for (const X of [bx0, bx1]) for (const Y of [by0, by1]) for (const Z of [-TU, 0]) pts.push(c0(X, Y, Z));
  for (const X of [Xs - 50, Xs + n * 130 + 90]) for (const Y of [Ys - 30, Ys + wU]) for (const Z of [0, (maxB + .6) * hu]) pts.push(c0(X, Y, Z));
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), qx0 = Math.min(...xs), qx1 = Math.max(...xs), qy0 = Math.min(...ys), qy1 = Math.max(...ys), R = [40, 1100, 70, 672];
  const s = Math.min((R[1] - R[0]) / (qx1 - qx0), (R[3] - R[2]) / (qy1 - qy0), 1.2);
  const AX = { yaw: -32, pitch: 38, s, cx: mcx, cy: mcy, cz: 0, x: (R[0] + R[1]) / 2 - s * (qx0 + qx1) / 2, y: (R[2] + R[3]) / 2 - s * (qy0 + qy1) / 2 };
  const EL = { yaw: 0, pitch: 0, s: se, cx: Xs, cy: Ys, cz: 0, x: x0px, y: 690 };
  return { n, PL, f, mcx, mcy, maxB, maxP, pitchPx, se, hu, wU, inset, x0px, Ys, Xs, sU, PLN, AX, EL };
}

/* ---------- the schedule: every number here is seconds, scaled so the whole stays under 24 s ---------- */
function plan(M, G, sc) {
  const { n, PL, f, maxB, maxP, pitchPx, se, hu, wU, inset, x0px, Ys, Xs, sU, PLN, AX, EL } = G, S = (x) => x * sc, fn = clamp(1 - .05 * (n - 4), .78, 1.12) * sc, win = M.winner, tie = M.tie;
  const T = {}; T.sw = [0, S(.32)]; T.st = [S(.85), S(2.05)]; T.dim = [S(2.1), S(2.65)]; T.tilt = [S(2.95), S(4.15)]; T.dimOut = [S(2.95), S(3.35)];
  const stg = S(.1); T.street = [S(4.25), S(4.25) + S(.8) + (n - 1) * stg]; T.s0 = T.street[1] + S(.3);
  const tau = [], fd = []; let c = T.s0; for (let k = 0; k < maxP; k++) { const b = lerp(.42, .17, maxP > 1 ? k / (maxP - 1) : 0) * fn; tau.push(c); fd.push(Math.max(S(.42), 1.6 * b)); c += b; }
  const L = Math.max(...tau.map((q, k) => q + fd[k])), hs = S(.075) * fn / sc, fdH = S(.55) * fn / sc, maxH = Math.max(0, ...PL.map(p => p.built - p.powered)); T.h0 = L + S(.12); const Hend = maxH ? T.h0 + (maxH - 1) * hs + fdH : L;
  T.lvOut = [Hend + S(.1), Hend + S(.5)]; T.el = [Hend + S(.6), Hend + S(.6) + S(1.3)]; T.dat = [T.el[1] + S(.6), T.el[1] + S(.6) + S(1.25)]; const R = T.dat[1];
  const lvl = tie ? M.tie.players : [win], money = Math.max(...lvl.map(p => p.money)), capPx = 64;
  T.sl = [R + S(.9), R + S(.9) + S(.55) + (lvl.length - 1) * S(.12)]; T.lab = [T.sl[1], T.sl[1] + S(.45)];
  T.n0 = (tie ? T.lab[1] : R) + S(.6); const tOut = [T.n0 + S(.2), T.n0 + S(.8)], tFill = [T.n0 + S(.7), T.n0 + S(1.3)]; T.nEnd = tFill[1];
  /* sliding into rank order: one company at a time takes its place and passes in front of the others */
  const strip = M.strip.map(p => p.i), rankIdx = M.ranking.map(p => p.i), steps = []; let cur = strip.slice(), cs = T.nEnd + S(.75);
  for (let j = 0; j < n; j++) { const who = rankIdx[j]; if (cur[j] === who) continue; const nx = cur.filter(q => q !== who); nx.splice(j, 0, who); const d = S(.55) * fn / sc;
    steps.push({ t0: cs, t1: cs + d, lead: who, from: Object.fromEntries(cur.map((q, s) => [q, s])), to: Object.fromEntries(nx.map((q, s) => [q, s])) }); cur = nx; cs += d + S(.06); }
  T.slEnd = steps.length ? cs - S(.06) : T.nEnd + S(.2); T.cols = T.slEnd + S(.1); T.dimN = [T.slEnd + S(.15), T.slEnd + S(.75)]; const colEnd = T.cols + S(.4) + (n - 1) * S(.08), dur = Math.max(colEnd, T.dimN[1]) + S(.8);
  const slots = (t) => { const o = {}; strip.forEach((q, s) => o[q] = s); for (const st of steps) { if (t >= st.t1) { for (const q in st.to) o[q] = st.to[q]; } else { if (t > st.t0) { const k = MECH((t - st.t0) / (st.t1 - st.t0)); for (const q in st.to) o[q] = lerp(st.from[q], st.to[q], k); } break; } } return o; };
  const lead = (t) => { for (const st of steps) if (t > st.t0 && t < st.t1) return st.lead; return -1; };
  const stripSlot = {}; strip.forEach((q, s) => stripSlot[q] = s);

  /* pieces: one per city, each the storey it becomes */
  const pcs = []; PL.forEach(p => p.cities.forEach(ct => { const ow = M.owners(ct.id), oi = ow.findIndex(q => q.i === p.i), ox = (oi - (ow.length - 1) / 2) * (sU + 4), pw = ct.powered, j = ct.k - p.powered;
    const t0 = pw ? tau[ct.k] : T.h0 + j * hs, t1 = pw ? t0 + fd[ct.k] : t0 + fdH; pcs.push({ i: p.i, s: ct.k, hollow: !pw, ax: ct.x + ox, ay: ct.y, t0, t1, col: p.col }); }));
  const tw = PL.map(p => pcs.filter(q => q.i === p.i).sort((a, b) => a.s - b.s));
  const yEl = (z) => 690 - se * z, roofY = yEl(maxP * hu), dRise = (t) => lerp(-10, roofY, MECH(seg(t, T.dat[0], T.dat[1])));
  const cashPx = {}; lvl.forEach(p => cashPx[p.i] = Math.max(6, capPx * p.money / money)); const slabE = (p, t) => { const j = lvl.findIndex(q => q.i === p.i); return E(t, T.sl[0] + j * S(.12), T.sl[0] + j * S(.12) + S(.55)); };
  const slabPx = (t) => tie ? Math.max(...lvl.map(p => cashPx[p.i] * slabE(p, t))) : 0, dTop = (t) => dRise(t) + (t >= T.dat[1] ? knock(t - T.dat[1], 3) : 0) - slabPx(t);
  const foldT = PL.map((p, i) => T.dat[1] + S(.2) + [...PL].sort((a, b) => a.i - b.i).filter(q => q.built > q.powered).findIndex(q => q.i === i) * S(.07));
  const lines = M.headline.map(s => s.toUpperCase()), xd0 = x0px + inset * se - 16;

  const camAt = (t) => t >= T.el[0] ? camera(lerpCam(AX, EL, E(t, T.el[0], T.el[1]))) : t >= T.tilt[0] ? camera(lerpCam(PLN, AX, E(t, T.tilt[0], T.tilt[1]))) : null;
  const planP = camera(PLN), PH = (x, y) => M.H(x, y);

  /* ---------- drawing ---------- */
  function drawMap(g, t, P, flat, dy, a = 1) {
    const polys = M.landLo.map(pl => pl.map(([x, y]) => P(x, y, 0))), fillP = (off) => { g.beginPath(); for (const pl of polys) { pl.forEach((q, k) => k ? g.lineTo(q[0], q[1] + off) : g.moveTo(q[0], q[1] + off)); g.closePath(); } };
    g.save(); g.lineJoin = 'round';
    if (dy > .4) { g.fillStyle = C.paper3; for (let d = dy; d > 0; d -= 2) { fillP(d); g.fill(); } fillP(dy); g.fill(); g.strokeStyle = alpha(C.ink, .85 * a); g.lineWidth = 1.4; g.stroke(); }
    fillP(0); g.fillStyle = LAND; g.fill(); g.strokeStyle = alpha(C.ink, a); g.lineWidth = 2; g.stroke();
    g.lineWidth = 1.2; g.strokeStyle = alpha(C.grey, .8 * a); g.beginPath(); for (const [u, v] of M.edges) { const A = M.cities[u], B = M.cities[v], p = P(A.x, A.y, 0), q = P(B.x, B.y, 0); g.moveTo(...p); g.lineTo(...q); } g.stroke();
    g.lineWidth = 2.2; for (const p of PL) { g.strokeStyle = alpha(p.col, a); g.beginPath(); for (const [u, v] of p.links) { const A = M.cities[u], B = M.cities[v]; if (!A || !B) continue; g.moveTo(...P(A.x, A.y, 0)); g.lineTo(...P(B.x, B.y, 0)); } g.stroke(); }
    g.restore();
    for (const q of pcs) { const hol = t >= q.t0, col = q.col; if (flat) { const [x, y] = P(q.ax, q.ay, 0); if (hol) { g.strokeStyle = col; g.lineWidth = 1.8; g.strokeRect(x - 4.5, y - 4.5, 9, 9); } else { g.fillStyle = mix(col, '#FFFFFF', .14); g.fillRect(x - 4.5, y - 4.5, 9, 9); } }
      else if (a > .02) { g.save(); g.globalAlpha *= a; box(g, P, q.ax - sU / 2, q.ay - sU / 2, 0, sU, sU, hol ? 0.01 : 6, col, hol ? { hollow: true, line: col, lw: 1.6 } : {}); g.restore(); } } }

  function pose(q, t, X) { /* the storey q at time t: {x,y,z,w,d,h,u} (u = 1 once it has landed) */
    const tx = X + inset, u = clamp((t - q.t0) / (q.t1 - q.t0)), z1 = q.s * hu, x1 = tx, y1 = Ys; if (u >= 1) return { x: x1, y: y1, z: z1, w: wU, d: wU, h: hu, u: 1 };
    const gr = OUT(seg(u, .05, .75)), e = IO(seg(u, .08, .92)), cx = lerp(q.ax, x1 + wU / 2, e), cy = lerp(q.ay, y1 + wU / 2, e), zp = z1 + hu * 3 + 36, z = u < .4 ? lerp(0, zp, OUT(u / .4)) : lerp(zp, z1, DROP((u - .4) / .6));
    const w = lerp(sU, wU, gr), h = lerp(6, hu, gr); return { x: cx - w / 2, y: cy - w / 2, z, w, d: w, h, u, tz: z1, gr }; }

  function plots(g, t, P) { const k0 = E(t, T.street[0], T.street[0] + S(.4), MECH); if (k0 <= 0) return; const ex = E(t, T.el[0], T.el[1]), Xa = lerp(Xs - 30, Xs + (60 - x0px) / se, ex), Xb = lerp(Xs + n * 130 + 30, Xs + (1120 - x0px) / se, ex), yb = Ys + wU;
    g.strokeStyle = C.ink; g.lineWidth = 2; trace(g, [P(Xa, yb, 0), P(Xb, yb, 0)], k0 * (t >= T.street[0] + S(.4) ? 1 : 1));
    if (t < T.el[1]) for (let j = 0; j < n; j++) { const k = E(t, T.street[0] + S(.35) + j * stg, T.street[0] + S(.35) + j * stg + S(.45), IO); if (k <= 0) continue; const X = Xs + j * 130 + inset; g.strokeStyle = C.ink; g.lineWidth = 1.5; trace(g, [P(X, Ys, 0), P(X + wU, Ys, 0), P(X + wU, yb, 0), P(X, yb, 0), P(X, Ys, 0)], k); } }

  function level(g, t, P) { if (t < tau[0] - S(.3) || t > T.lvOut[1]) return; let k = 0; while (k < maxP && tau[k] <= t) k++; const e = k ? E(t, tau[k - 1], tau[k - 1] + S(.14)) : 0, lv = k ? (k - 1) + e : 0, z = lv * hu, a = E(t, T.lvOut[0], T.lvOut[1]), b = E(t, tau[0] - S(.3), tau[0]);
    const p1 = P(Xs - 40, Ys - 24, z), p2 = P(Xs + n * 130 + 40, Ys - 24, z), A = lerpP(p1, p2, a), B = lerpP(p1, p2, b * (1 - 0)); if (a >= 1) return; g.strokeStyle = alpha(C.ink, .9); g.lineWidth = 1.2; g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); g.beginPath(); g.moveTo(B[0], B[1] - 7); g.lineTo(B[0], B[1] + 7); g.stroke();
    const x = B[0] + 14, y = B[1] + 14, sz = 38, prev = k ? k - 1 : 0, cur = t > T.lvOut[0] ? '' : String(k), er = t > T.lvOut[0] ? E(t, T.lvOut[0], T.lvOut[0] + S(.25)) : e, pv = t > T.lvOut[0] ? String(maxP) : String(prev);
    clip(g, x - 2, y - sz * .8, 90, sz * .9, () => { if (er < 1) text(g, pv, x, y - sz * er, { size: sz }); if (cur !== '') text(g, cur, x, y + sz * (1 - er), { size: sz }); }); if (t < T.lvOut[0]) text(g, 'powered', x, y + 20, { size: 14, font: FT, weight: 500, col: C.grey }); }

  function tower(g, t, P, i, X, tint, litFn) { const p = PL[i], col = mix(p.col, C.paper, tint), Q = tw[i], solid = Q.filter(q => !q.hollow), hol = Q.filter(q => q.hollow), yc = t >= T.dat[0] ? dRise(t) : null;
    const fp = [P(X + inset, Ys, 0), P(X + inset + wU, Ys, 0), P(X + inset + wU, Ys + wU, 0), P(X + inset, Ys + wU, 0)], fx = fp.map(q => q[0]), fy = fp.map(q => q[1]), x0 = Math.min(...fx), x1 = Math.max(...fx), y0 = Math.min(...fy), y1 = Math.max(...fy);
    if (Q.some(q => t >= q.t1 - .05)) soft(g, x0 - 5, y0 + (y1 - y0) * .35, x1 - x0 + 10, Math.max(12, (y1 - y0) * .8 + 6), .34);
    for (const q of solid) { if (t < q.t1) continue; const ps = pose(q, t, X), ky = knock(t - q.t1, 2.4); g.save(); g.translate(0, ky); box(g, P, ps.x, ps.y, ps.z, ps.w, ps.d, ps.h, col, { win: { lit: litFn(i, q.s, t) } }); g.restore(); }
    const ef = t >= foldT[i] ? E(t, foldT[i], foldT[i] + S(.4)) : 0; if (ef < 1) { g.save(); if (yc !== null) { g.beginPath(); g.rect(0, yc, W, H); g.clip(); } const cf = 1 - ef;
      for (const q of hol) { if (t < q.t1) continue; const ps = pose(q, t, X), dz = (q.s - p.powered) * hu * (1 - cf); box(g, P, ps.x, ps.y, ps.z - dz, ps.w, ps.d, ps.h * cf, col, { hollow: true, line: C.ink }); } g.restore(); } }

  function flying(g, t, P, X) { for (let i = 0; i < n; i++) for (const q of tw[i]) { if (t < q.t0 || t >= q.t1) continue; const ps = pose(q, t, X[i]), col = PL[i].col, tz = ps.tz;
      if (!q.hollow) { const sh = .3 * (1 - clamp((ps.z - tz) / (hu * 2.5))) * ps.gr; if (sh > .01) { g.fillStyle = alpha('#000000', sh); poly(g, [P(X[i] + inset, Ys, tz), P(X[i] + inset + wU, Ys, tz), P(X[i] + inset + wU, Ys + wU, tz), P(X[i] + inset, Ys + wU, tz)]); g.fill(); } }
      box(g, P, ps.x, ps.y, ps.z, ps.w, ps.d, ps.h, col, q.hollow ? { hollow: true, line: C.ink, lw: 1.5 } : { win: { lit: false } }); } }

  const litAt = (i, s, t) => i === win.i && s < win.powered && t >= T.n0 + s * S(.045);
  const headline = (g, t) => { const sz = Math.min(...lines.map(s => fitSize(g, s, 380, 150, { up: false }))), y1 = 112 + sz * .78, y2 = y1 + sz * .9, o = E(t, tOut[0], tOut[1], MECH), fl = E(t, tFill[0], tFill[1], MECH), ws = lines.map(s => textW(g, s, { size: sz })), mw = Math.max(...ws) + 10;
    if (o <= 0) return; lines.forEach((s, k) => { const y = k ? y2 : y1; clip(g, 60, y - sz, mw * o, sz * 1.15, () => text(g, s, 78, y, { size: sz, stroke: 2.4, col: C.ink })); if (fl > 0) clip(g, 60, y - sz, mw * fl, sz * 1.15, () => text(g, s, 78, y, { size: sz, col: C.ink })); }); };

  const draw = (g, t) => {
    if (t <= 0) { photo(g, M.photo); return; }
    if (t < T.tilt[0]) { const run = () => { paper(g); const w = E(t, T.st[0], T.st[1]), P = w <= 0 ? (x, y) => PH(x, y) : (x, y) => { const a = PH(x, y), b = planP(x, y); return [lerp(a[0], b[0], w), lerp(a[1], b[1], w)]; };
        drawMap(g, t, P, true, 14); if (t >= T.dim[0]) { const k = E(t, T.dim[0], T.dim[1], MECH) * (1 - E(t, T.dimOut[0], T.dimOut[1])); dim(g, 80, 190, 440, `${M.round} rounds`, k, { size: 13 }); } };
      if (t < T.sw[1]) { photo(g, M.photo); const xe = W * MECH(seg(t, T.sw[0], T.sw[1])); clip(g, 0, 0, xe, H, run); if (xe > .5) { g.fillStyle = C.ink; g.fillRect(xe - 1.5, 0, 3, H); } } else run(); return; }
    paper(g); const P = camAt(t), tk = E(t, T.tilt[0], T.tilt[1]), ek = E(t, T.el[0], T.el[1]), TUt = TU * (1 - seg(ek, .45, 1)), dy = P.s * TUt * P.cp + 14 * (1 - tk) * (1 - ek);
    if (t < T.tilt[1] + 0 || ek < 1) { const oa = 1 - seg(ek, .35, .75); if (oa > .01) drawMap(g, t, P, false, dy, oa); }
    if (t < T.tilt[0] + (T.tilt[1] - T.tilt[0]) * 1) { const k = E(t, T.dimOut[0], T.dimOut[1]); if (k < 1) dim(g, 80, 190, 440, `${M.round} rounds`, 1 - k, { size: 13 }); }
    level(g, t, P); plots(g, t, P);
    const sl = slots(t), X = PL.map((p, i) => Xs + sl[i] * 130), ld = lead(t), tint = (i) => i === win.i || t < T.n0 ? 0 : .45 * E(t, T.n0, T.n0 + S(.5));
    const order = PL.map((p, i) => i).sort((a, b) => (a === ld) - (b === ld) || P.depth(X[a] + inset, Ys, 0) - P.depth(X[b] + inset, Ys, 0));
    for (const i of order) tower(g, t, P, i, X[i], tint(i), litAt);
    /* cash on the roofs (tie) */
    if (tie && t >= T.sl[0]) for (const p of lvl) { const hPx = cashPx[p.i] * slabE(p, t); if (hPx > .2) box(g, P, X[p.i] + inset, Ys, p.powered * hu, wU, wU, hPx / P.s, OCHRE, {}); }
    flying(g, t, P, X);
    /* names at the foot */
    for (const p of PL) { const j = stripSlot[p.i], k = E(t, T.street[0] + S(.35) + j * stg + S(.3), T.street[0] + S(.35) + j * stg + S(.65), MECH) * (1 - E(t, T.nEnd + S(.45), T.nEnd + S(.72))); if (k <= 0) continue; const q = P(X[p.i] + inset, Ys + wU, 0), w = textW(g, p.name, { size: 20 }); clip(g, q[0] - 3, q[1] + 6, (w + 8) * k, 28, () => text(g, p.name, q[0], q[1] + 27, { size: 20 })); }
    /* the datum */
    if (t >= T.dat[0]) { const yd = dTop(t), xl = lerp(60, xd0, E(t, T.n0, T.n0 + S(.5))); g.strokeStyle = C.ink; g.lineWidth = 2.4; g.beginPath(); g.moveTo(xl, yd); g.lineTo(1120, yd); g.moveTo(xl, yd - 8); g.lineTo(xl, yd + 8); g.moveTo(1120, yd - 8); g.lineTo(1120, yd + 8); g.stroke();
      if (tie && t >= T.lab[0]) for (const p of lvl) { const cx = P(X[p.i] + inset + wU / 2, Ys, 0)[0], ty = yEl(p.powered * hu) - cashPx[p.i]; if (ty > yd + 2) { g.strokeStyle = C.ink; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, ty); g.lineTo(cx, yd + 3); g.stroke(); }
        rise(g, '€' + p.money, cx - textW(g, '€' + p.money, { size: 24 }) / 2, yd - 12, E(t, T.lab[0], T.lab[1], MECH), { size: 24 }); } }
    if (t >= T.n0) headline(g, t);
    if (t >= T.dimN[0]) { const w = M.winner, xd = x0px + inset * se - 16, k = E(t, T.dimN[0], T.dimN[1], MECH), top = yEl(w.powered * hu); g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(xd, 690); g.lineTo(xd, 690 + (top - 690) * k); g.moveTo(xd - 8, 690); g.lineTo(xd + 8, 690); if (k >= 1) { g.moveTo(xd - 8, top); g.lineTo(xd + 8, top); } g.stroke();
      const nm = String(w.powered), sz = 120; rise(g, nm, xd - 18, 650, E(t, T.dimN[0] + S(.1), T.dimN[1], MECH), { size: sz, align: 'right' }); clip(g, 0, 660, xd - 10, 22 * k, () => text(g, 'cities powered', xd - 18, 678, { size: 16, font: FT, weight: 500, align: 'right' })); }
    /* the columns */
    if (t >= T.cols) PL.forEach((p) => { const j = M.ranking.indexOf(p), k = E(t, T.cols + j * S(.08), T.cols + j * S(.08) + S(.4), MECH), x = x0px + j * pitchPx + inset * se; if (k <= 0) return; const tag = ORD[j];
      clip(g, x - 2, 694, pitchPx - 2, 100 * k, () => { const pw = `${p.powered} of ${p.built} powered`, one = textW(g, pw, { size: 15, font: FT, weight: 500 }) <= pitchPx - 10; let y = 732; text(g, tag, x, 709, { size: 13, font: FN, weight: 500, col: C.grey }); text(g, p.name, x, y, { size: 20 });
        if (one) text(g, pw, x, y += 23, { size: 15, font: FT, weight: 500 }); else { text(g, `${p.powered} of ${p.built}`, x, y += 23, { size: 15, font: FT, weight: 600 }); text(g, 'powered', x, y += 18, { size: 15, font: FT, weight: 500 }); } text(g, '€' + p.money, x, y + 21, { size: 14, font: FN, weight: 500, col: C.grey }); }); });
  };

  const marks = [
    { t: 0, shot: T.sw[1] + .2, name: 'Board to drawing', short: 'Draw', text: 'A mask sweeps over the last photograph and leaves the same board as a line drawing, cities and links exactly where they were.' },
    { t: T.st[0], shot: T.dim[1] + .1, name: 'Straightened', short: 'Plan', text: 'The perspective straightens into the opening’s own plan, and its dimension line counts the rounds.' },
    { t: T.tilt[0], shot: T.street[1] + .2, name: 'Tilted, street drafted', short: 'Tilt', text: 'The plan tips into an axonometric view, the map gains a slab, and one equal plot per company is drafted in front of it.' },
    { t: T.s0, shot: T.s0 + (L - T.s0) * .6, name: 'Floor by floor', short: 'Floors', text: 'On every beat each company that can still power a city lifts that city off the map and lands it as the next storey of its tower; the beats quicken.' },
    { t: T.h0, shot: Hend + .2, name: 'Built, not lit', short: 'Built', text: 'Cities that are built but not powered rise onto the towers as empty outlines, so the lines show what was built and the solids what counts.' },
    { t: T.el[0], shot: T.el[1] + .3, name: 'Elevation', short: 'Front', text: 'The camera turns to a flat front view, the map shrinks into the ground line and the towers stand as plain elevations.' },
    { t: T.dat[0], shot: tie ? T.lab[1] + .1 : T.dat[1] + .2, name: 'Measured', short: 'Datum', text: tie ? 'A datum line comes down, sweeps the outlines away and rests on several roofs at once; each level company then lays its cash on its roof and the highest slab lifts the line.' : 'A datum line comes down, sweeps the empty outlines away and rests on the highest powered roof.' },
    { t: T.n0, shot: T.nEnd + .2, name: 'The name', short: 'Name', text: 'The winning tower lights its windows storey by storey while the others step back to a pale tint, and the headline is drawn outline first, then filled.' },
    { t: steps.length ? steps[0].t0 : T.slEnd, shot: dur - .1, name: 'The street', short: 'Street', text: 'The towers slide along the ground line into rank order as a stepped skyline, and the powered count and the figures are set under them.' } ];
  return { T, dur, marks, draw, stills: [Hend + S(.35), T.nEnd + S(.3), dur], hero: T.nEnd + S(.2) };
}

function get(M) { let p = cache.get(M); if (!p) { const G = geometry(M); p = plan(M, G, 1); if (p.dur > 22.8) p = plan(M, G, 22.8 / p.dur); cache.set(M, p); } return p; }

/* ---------- the notice: the company's own tower as a drawing on a sheet laid over the desk ---------- */
function notice(g, t, M) {
  photo(g, M.photoBefore); const k = E(t, 0, .55); if (k <= 0) return; const by = M.trig.by, idle = M.trig.kind === 'idle', end = M.end, col = by.col, edge = col === C.yellow ? C.ink : col;
  clip(g, 0, 0, 480 * k, H, () => { g.fillStyle = C.paper; g.fillRect(0, 0, 480, H); const hu = idle ? 40 : 16, nS = idle ? 3.2 : end + 1.4, s = idle ? .8 : Math.min(.75, 232 / (nS * hu * .788 + 85));
    const P = camera({ yaw: -32, pitch: 38, s, cx: 50, cy: 50, cz: 0, x: 300, y: 288 - 42.4 * s }), top = (z) => P(0, 100, z)[1], topC = (z) => P(100, 0, z)[1] - 4;
    g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(40, 292); g.lineTo(440, 292); g.stroke();
    const tag = (str, x, y, o, kk) => { const w = textW(g, str, o); if (kk > 0) clip(g, x - w - 6, y - 24, (w + 12) * kk, 34, () => { g.fillStyle = C.paper; g.fillRect(x - w - 6, y - 20, w + 12, 28); text(g, str, x, y, { ...o, align: 'right' }); }); };
    if (idle) { [M.round - 2, M.round - 1, M.round].forEach((r, j) => { const kk = E(t, .45 + j * .14, .8 + j * .14, MECH); if (kk <= 0) return; const z = j * hu; clip(g, 0, topC(z + hu) + (1 - kk) * (hu * s * .8 + 8), 480, 400, () => box(g, P, 0, 0, z, 100, 100, hu, col, { hollow: true, line: C.ink, lw: 1.6 }));
        const y = top(z + hu * .5), kl = E(t, .85 + j * .14, 1.1 + j * .14, MECH), x0 = P(0, 50, 0)[0] - 26; if (kl > 0) { g.strokeStyle = C.ink; g.lineWidth = 1; g.beginPath(); g.moveTo(x0 + 6, y); g.lineTo(x0 + 6 + 20 * kl, y); g.stroke(); tag(`Round ${r}`, x0, y + 5, { size: 14, font: FT, weight: 500 }, kl); } }); }
    else { const kg = E(t, .4, 1.0, MECH), zTop = (end - 1) * hu, yTop = topC(zTop); clip(g, 0, yTop + (288 - yTop) * (1 - kg), 480, 400, () => { for (let j = 0; j < end - 1; j++) box(g, P, 0, 0, j * hu, 100, 100, hu, col, { win: { lit: false } }); });
      const kh = E(t, .9, 1.2, MECH), z0 = zTop + hu * .8; if (kh > 0) clip(g, 0, topC(z0 + hu) + (1 - kh) * 40, 480, 200, () => box(g, P, 0, 0, z0, 100, 100, hu, col, { hollow: true, line: edge, lw: 1.8 }));
      const kd = E(t, 1.0, 1.35, MECH), yd = top(end * hu); if (kd > 0) { g.strokeStyle = C.ink; g.lineWidth = 1.5; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(40, yd); g.lineTo(40 + 400 * kd, yd); g.stroke(); g.setLineDash([]); }
      const kl = E(t, 1.2, 1.45, MECH); if (kl > 0) { clip(g, 380, yd - 46, 62 * kl + 2, 44, () => text(g, String(end), 440, yd - 10, { size: 32, align: 'right' })); const cn = M.trig.cityName; if (cn) { const lx = P(0, 50, z0 + hu * .5)[0] - 24, ly = top(z0 + hu * .5) - 10; g.strokeStyle = C.ink; g.lineWidth = 1; g.beginPath(); g.moveTo(lx + 6, ly - 4); g.lineTo(lx + 6 + 18 * kl, ly - 4); g.stroke(); tag(cn, lx, ly, { size: 16, font: FT, weight: 600 }, kl); } } } });
  g.fillStyle = C.ink; g.fillRect(480 * k - 1.5, 0, 3, H); }

export default {
  id: 'elevation', name: 'Elevation', line: 'The opening drew a plan; the ending builds it, one storey per powered city, and measures the towers against a datum.',
  notes: {
    thesis: 'The opening drew a plan. The ending builds it: every powered city becomes one storey of its company’s tower, the plan tips into an elevation, and a datum line measures the street of towers. A built but unpowered city is only an outline, so you see at a glance why it does not count.',
    opening: 'It continues the opening’s own sheet: the plan sits in the very same box, the dimension line returns above it, the ground line stands at y = 690 and the headline is drawn outline first, then filled, exactly like the wordmark.',
    noticeNote: 'A sheet of paper slides over the left desk and shows the triggering company’s tower as a drawing: one storey short, the last one hovering as an outline with its city, and a dashed datum at the end count. For the idle ending, three empty outlines carry the last three rounds.',
    transition: 'The photograph of the last board is swept away by an ink edge and becomes the same board as a line drawing in its own perspective, then the perspective straightens into the plan. There is no cut: frame 0 is the photo.',
    reveal: 'The datum line comes down onto the highest powered roof (several roofs in a tie, then cash slabs decide). After a still moment the winner’s windows light storey by storey, the others turn pale, and the headline is drawn.',
    standings: 'The towers slide along the ground line into rank order, one at a time, as a stepped skyline. Under each: rank and name, cities powered of built, and cash. The winner’s count stands beside its tower in large type.',
    timing: 'About 19 s for four companies, up to about 24 s for a tie or a long game. Beats quicken from 420 to 170 ms; more companies make the steps faster. Two real stillnesses: before the datum comes down and before the name.',
    sound: 'Silent. Cue points only: each landing storey (small knock), the datum stopping on the roof, the lit windows, the final slide.',
    tech: 'One 2D canvas, orthographic camera from lib.js, about 150 polygons per frame at most, no filters or per-frame offscreen work. The frame is a pure function of t.',
    risk: 'The tallest tower can look like the winner while it is still built up, which is the point of the tension, but hollow storeys above it may mislead until the datum sweeps them away. With six companies the storeys get narrow and the names under the line are tight.' },
  notice: { dur: 1.6, at: 1.05, box: () => ({ x: 40, y: 330, w: 410 }), theme: () => ({ ink: C.ink, btn: C.ink, btnInk: C.paper }), draw: notice },
  actions: () => ({ x: 60, y: 742, ink: C.ink, btnInk: C.paper, bg: C.paper }),
  build(M) { const p = get(M); return { dur: p.dur, marks: p.marks, draw: p.draw }; },
  stills: (M, dur) => get(M).stills.map(x => Math.min(x, dur)),
  hero: (M) => get(M).hero
};
