/* Concept "Every sheet": the opening drew one sheet; the game laid down one sheet per round. The ending lifts the pile, looks through it,
   turns it edge-on, and the history of the game reads as a drawing of its own. Every frame is a pure function of t. */
import { W, H, C, FD, FT, FN, clamp, lerp, seg, MECH, DRAW, OUT, IN, IO, E, DROP, knock, mix, alpha, camera, text, textW, fitSize, clip, rise, block, photo, paper, trace, fit, ORD } from '../lib.js';

const INK = C.ink, GR = C.paper2, OUT4 = (k) => 1 - (1 - clamp(k)) ** 4, SINE = (k) => .5 - .5 * Math.cos(Math.PI * clamp(k));
const SX = 850, SY = 415;
let MC; const mctx = () => MC || (MC = document.createElement('canvas').getContext('2d'));

/* ---------- the schedule: every number the draw needs, a function of the outcome only ---------- */
function timeline(M) {
  const R = M.round, n = M.n, tie = !!M.tie, PL = M.players, tgt = tie ? 23.6 : 22.6;
  const mk = (f) => { const T = { f, R, n, ex0: 2.2, stg: Math.min(.035, .3 / R), b3: 3.4, dl: [], ds: [], d: [] }; let Lt = 0;
    for (let r = 2; r <= R; r++) { const d = f * lerp(.72, .38, (r - 2) / Math.max(1, R - 3)), dd = clamp(d * 1.45, .5, .85); Lt = r === 2 ? 3.4 + dd : Lt + d; T.d[r] = d; T.dl[r] = Lt; T.ds[r] = Lt - dd; }
    T.b4 = T.dl[R] + .15; T.b5 = T.b4 + 1.7; T.c5a = T.b5 + .2; T.c5b = T.c5a + 1.2; T.sl0 = T.c5a + .25; T.wv = Math.min(.05, .5 / R); T.sg2 = .05; T.pt = T.sl0 + .5;
    T.b6 = Math.max(T.c5b + .55, T.pt + (n - 1) * .1 + 1.0) + .5;
    const order = PL.map((p, j) => j).sort((a, b) => PL[a].powered - PL[b].powered || a - b); T.order = order; T.rs = []; T.f = []; T.fd = []; let q = T.b6 + 1.2;
    order.forEach((j, oi) => { T.rs[j] = T.b6 + .55 + oi * .08; const lost = PL[j].built - PL[j].powered, d = lost > 0 ? clamp(.2 + .1 * lost, .3, .9) : .2; T.f[j] = q; T.fd[j] = d; q += d; }); T.Fe = q;
    if (tie) { T.Cr = q + .7; T.b7 = T.Cr + 1.9 + .5; } else T.b7 = q + .6;
    T.b8 = T.b7 + 1.7 + .8; T.end = T.b8 + (n - 1) * .22 + .7; T.dur = T.end + 1.2; return T; };
  let T; for (let f = 1; f > .49; f -= .04) { T = mk(f); if (T.dur <= tgt) break; } return T; }

/* ---------- the notice ---------- */
const noticeDraw = (g, t, M) => { photo(g, M.photoBefore); const R = M.round, TR = M.trig, step = Math.min(3, 24 / R), SH = [14, 22, 452, 760];
  const idle = TR.kind === 'idle' || !TR.city, byc = TR.by.col, f = fit(M, [44, 52, 240, 232]);
  for (let i = R; i >= 0; i--) { const a = i === 0 ? .3 : (R - i) / R * .2, k = E(t, a, a + .75); if (k <= 0) continue; const o = i * step;
    g.save(); g.translate(14 + o - 540 * (1 - k), 782 + o); g.rotate(-2 * Math.PI / 180 * (1 - k)); g.translate(-14, -782);
    g.fillStyle = i === 0 ? '#FBFAF7' : C.paper; g.fillRect(SH[0], SH[1], SH[2], SH[3]); g.strokeStyle = i === 0 ? INK : alpha(INK, .6); g.lineWidth = i === 0 ? 2 : 1; g.strokeRect(SH[0], SH[1], SH[2], SH[3]);
    if (i === 0) { const km = E(t, .7, 1.15), kd = seg(t, 1.05, 1.4), cityP = TR.city && TR.by.cities.find(c => c.id === TR.city);
      g.lineJoin = 'miter'; const outl = (dx, dy, a2) => { g.strokeStyle = alpha(INK, a2); g.lineWidth = 1; for (const pl of M.landLo) { const pts = pl.map(([x, y]) => { const q = f(x, y); return [q[0] + dx, q[1] + dy]; }); pts.push(pts[0]); trace(g, pts, km); } };
      if (idle) { outl(30, 18, .35); outl(15, 9, .5); outl(0, 0, .8); } else outl(0, 0, .8);
      if (!idle) { const P = (c) => f(c.x, c.y); g.lineWidth = 1; g.strokeStyle = alpha(INK, .35);
        for (const p of M.players) if (p !== TR.by) { g.beginPath(); for (const [a, b] of p.links) { const A = M.cities[a], B = M.cities[b]; if (!A || !B) continue; g.moveTo(...f(A.x, A.y)); g.lineTo(...f(B.x, B.y)); } g.globalAlpha = km; g.stroke(); g.globalAlpha = 1; }
        g.strokeStyle = byc; g.lineWidth = 2.2; g.beginPath(); for (const [a, b] of TR.by.links) { const A = M.cities[a], B = M.cities[b]; if (!A || !B || a === TR.city || b === TR.city) continue; g.moveTo(...f(A.x, A.y)); g.lineTo(...f(B.x, B.y)); } g.globalAlpha = km; g.stroke(); g.globalAlpha = 1;
        g.fillStyle = byc; for (const c of TR.by.cities) { if (c.id === TR.city) continue; const q = P(c); g.fillRect(q[0] - 3.5, q[1] - 3.5, 7 * km, 7 * km); }
        if (cityP && kd > 0) { const q = P(cityP), dy = -(1 - DROP(kd)) * 150 + knock(t - 1.4, 3), s = 13; g.strokeStyle = byc; g.lineWidth = 2.2; g.beginPath(); for (const [a, b] of TR.by.links) { const A = M.cities[a], B = M.cities[b]; if (!A || !B) continue; if (a === TR.city || b === TR.city) { g.moveTo(...f(A.x, A.y)); g.lineTo(...f(B.x, B.y)); } } g.globalAlpha = seg(t, 1.4, 1.6); g.stroke(); g.globalAlpha = 1;
          g.fillStyle = byc; g.fillRect(q[0] - s / 2, q[1] - s / 2 + dy, s, s); g.fillStyle = alpha('#FFFFFF', .35); g.fillRect(q[0] - s / 2, q[1] - s / 2 + dy, s, 2);
          if (t > 1.42) text(g, TR.cityName, q[0] + 12, q[1] + 24 > 282 ? q[1] - 10 : q[1] + 24, { size: 15, font: FT, weight: 600, a: seg(t, 1.42, 1.55) }); } }
      /* title block */
      g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(310, 50, 136, 96); g.beginPath(); g.moveTo(310, 112); g.lineTo(446, 112); g.stroke(); text(g, R, 438, 101, { size: 50, align: 'right' }); text(g, 'Last sheet', 322, 135, { size: 16, font: FT, weight: 600, col: INK }); }
    g.restore(); } };

/* ---------- the ending ---------- */
function buildEnding(M) {
  const T = timeline(M), R = M.round, n = M.n, PL = M.players, tie = M.tie, [bx0, by0, bx1, by1] = M.box, cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2, bw = bx1 - bx0, bh = by1 - by0, L = Math.max(bw, bh), mg = L * .05, hw = bw / 2 + mg, hh = bh / 2 + mg;
  const spF = L * .1 * Math.pow(12 / Math.max(12, R), .6), zFull = (R - 1) * spF, RW = 320, RH = 358;
  const fitS = (yaw, pitch, zs) => { const P = camera({ yaw, pitch, s: 1, cx, cy, cz: zs / 2, x: 0, y: 0 }); let mx = 1, my = 1; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const z of [0, zs]) { const q = P(cx + a * hw, cy + b * hh, z); mx = Math.max(mx, Math.abs(q[0])); my = Math.max(my, Math.abs(q[1])); } return Math.min(RW / mx, RH / my); };
  const sPile = Math.min(fitS(-38, 30, zFull), fitS(-26, 26, zFull), fitS(-16, 22, zFull), fitS(-12, 20, zFull)) / 1.05 * .98, s1 = fitS(-38, 30, 0) * .97, sE = sPile * 1.05;
  const bsz = 16 / sPile, bhg = bsz * .9, mkh = bsz * .36;
  /* chart geometry: R lines edge to edge, round 1 at y 735 */
  const YB = 735, yTopR = tie ? 170 : 130, DY = (YB - yTopR) / (R - 1), yL = (r) => YB - (r - 1) * DY, yP = yL(R) - DY, yC = yP - DY, yTop = tie ? yC : yP, spE = DY / sE, syE = YB - DY * (R - 1) / 2, AX = 90;
  const mc = mctx(), hl = M.headline.map(s => s.toUpperCase()), wordW = (s, S) => textW(mc, s, { size: S, font: FD, weight: 700 }), maxB = Math.max(...PL.map(p => p.built));
  /* the unit, the headline size and the table: find the biggest profile that leaves the lower right free */
  const WT = 450, TL = 1120 - WT, xr = (r, U) => AX + U * Math.max(...PL.map(p => r >= R ? p.built : p.hist[r - 1]));
  const fits = (U, S) => { for (let r = 1; r <= n; r++) if (xr(r, U) + 24 > TL) return 0; const cap = .74 * S, m = Math.ceil(cap * 1.12 / DY), top = n + 1 + m; if (top > R) return 0; const left = 1120 - Math.max(...hl.map(s => wordW(s, S))), yH = yL(top) - cap - 22;
    for (let r = n + 1; r <= R; r++) { const yt = r < R ? yL(r + 1) : yP; if (yt < yL(n + 1) && yL(r) > yH && xr(r, U) + 24 > left) return 0; } return m; };
  const U0 = (1040 - AX) / maxB, target = Math.max(...hl.map(s => s.length)) > 3 ? 120 : 150; let lay = null;
  for (let u = 1; u >= .5 && !lay; u -= .04) for (let S = 190; S >= target; S -= 10) { const m = fits(U0 * u, S); if (m) { lay = { U: U0 * u, S, m }; break; } }
  for (let S = target - 10; S >= 50 && !lay; S -= 10) { const m = fits(U0 * .5, S); if (m) lay = { U: U0 * .5, S, m }; } if (!lay) lay = { U: U0 * .5, S: 50, m: 3 };
  const U = lay.U, HS = lay.S, HM = lay.m;
  const off = PL.map((_, j) => n > 1 ? (j - (n - 1) / 2) * (n > 4 ? 10 : n === 2 ? 6 : 10) / (n - 1) : 0), lw0 = n > 4 ? 4 : 5;
  /* items: one per city per company, sorted by the round it joined */
  const items = [], byKey = {}, mine = PL.map(() => []);
  PL.forEach((p, j) => p.cities.slice().sort((a, b) => a.round - b.round || a.k - b.k).forEach((c, k) => { const ow = M.owners(c.id), i = Math.max(0, ow.indexOf(p)); const it = { j, x: c.x + (i - (ow.length - 1) / 2) * bsz * 1.3, y: c.y, r: c.round, slot: k + 1, col: p.col, id: c.id }; items.push(it); mine[j].push(it); byKey[j + '|' + c.id] = it; }));
  items.sort((a, b) => a.r - b.r); items.forEach((it, i) => it.i = i); const NI = items.length, firstAbove = []; for (let r = 0; r <= R + 1; r++) { const i = items.findIndex(it => it.r > r); firstAbove[r] = i < 0 ? NI : i; }
  const links = PL.map((p, j) => p.links.map(([a, b]) => [byKey[j + '|' + a], byKey[j + '|' + b]]).filter(([a, b]) => a && b).map(([a, b]) => ({ a, b, rd: Math.max(a.r, b.r) })));
  const blocksBy = Array.from({ length: R + 2 }, () => []); for (const it of items) blocksBy[it.r].push(it);
  const prof = PL.map((p, j) => { const pts = [[AX, yL(1) + off[j]]]; for (let r = 1; r <= R; r++) { const x = AX + p.hist[r - 1] * U; pts.push([x, yL(r) + off[j]]); if (r < R) pts.push([x, yL(r + 1) + off[j]]); } return { pts }; });
  const xb = PL.map(p => AX + p.built * U), xp = PL.map(p => AX + p.powered * U), lvl = tie ? tie.players.map(p => p.i) : [], maxM = tie ? Math.max(...tie.players.map(p => p.money), 1) : 1, CASHW = tie ? clamp(1110 - Math.max(...lvl.map(j => xp[j])), 40, 110) : 0, xc = PL.map((p, j) => lvl.includes(j) ? xp[j] + p.money / maxM * CASHW : xp[j]);
  const win = M.winner.i;
  const Z = new Float64Array(R + 2), yoff = new Float64Array(R + 2), wp = new Float64Array(R + 2), dep = new Float64Array(R + 2), gw = new Float64Array(R + 2), hbk = new Float64Array(R + 2), bX = new Float64Array(NI), bY = new Float64Array(NI);
  const sheetOff = (r, t) => { if (r === 1) return 0; const a = T.ex0 + (R - r) * T.stg, ex = IN(seg(t, a, a + .42)); if (t < T.ds[r]) return -1150 * ex; return -1150 * (1 - OUT4(seg(t, T.ds[r], T.dl[r]))); };
  const sheetW = (r, t) => { if (r === 1) return 1; const a = T.ex0 + (R - r) * T.stg; if (t < T.ds[r]) return 1 - IN(seg(t, a, a + .42)); return OUT4(seg(t, T.ds[r], T.dl[r])); };
  const slS = (r, j) => T.sl0 + (r - 1) * T.wv + j * T.sg2;

  function state(t) { const e3 = SINE(seg(t, T.b3, T.b4)), push = IO(seg(t, T.b4, T.b4 + 1)), k5 = E(t, T.c5a, T.c5b);
    let yaw = lerp(-38, -16, e3) + 4 * push, pitch = lerp(30, 22, e3) - 1.5 * push; yaw *= 1 - k5; pitch *= 1 - k5; const s = lerp(s1, sPile, E(t, 1.7, 2.6)) * (1 + .05 * push), sy = lerp(SY, syE, k5), gs = Math.min(.018, .27 / R);
    Z[1] = 0; for (let j = 1; j < R; j++) { const g1 = 1 + (spF - 1) * E(t, 1.75 + (j - 1) * gs, 2.25 + (j - 1) * gs); Z[j + 1] = Z[j] + lerp(g1, spE, k5); } const cz = Z[R] / 2;
    const P = camera({ yaw, pitch, s, cx, cy, cz, x: SX, y: sy }), o = P(cx, cy, cz), ex = P(cx + 1, cy, cz), ey = P(cx, cy + 1, cz), ez = P(cx, cy, cz + 1);
    const v = { yaw, pitch, s, sy, cz, P, o0: o[0], o1: o[1], ex0: ex[0] - o[0], ex1: ex[1] - o[1], ey0: ey[0] - o[0], ey1: ey[1] - o[1], ez1: ez[1] - o[1], Z, fa: clamp(pitch / 6), k5 };
    v.pr = (X, Y, Zz) => [v.o0 + (X - cx) * v.ex0 + (Y - cy) * v.ey0, v.o1 + (X - cx) * v.ex1 + (Y - cy) * v.ey1 + (Zz - cz) * v.ez1]; return v; }

  /* ---- beat 1: the photo is replaced by the drawing, in its own perspective, then the camera swings ---- */
  const quadT = (X1, Y1, tw, th) => [[X1 - tw * 1.2, Y1 - th * 1.2], [X1 - tw * .2, Y1 - th * 1.2], [X1 - tw * .2, Y1 - th * .2], [X1 - tw * 1.2, Y1 - th * .2]];
  function beat1(g, t) { const k = E(t, 0, .6), m = E(t, .6, 1.7); photo(g, M.photo); if (k <= 0) return; const v = state(1.7), zt = v.Z[R];
    const Q = (x, y) => { const h = M.H(x, y), p = v.pr(x, y, zt); return [lerp(h[0], p[0], m), lerp(h[1], p[1], m)]; };
    clip(g, 0, 0, W, k >= 1 ? H : H * k, () => { paper(g, GR); const X0 = bx0 - mg, Y0 = by0 - mg, X1 = bx1 + mg, Y1 = by1 + mg, rc = [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]].map(([x, y]) => Q(x, y)); g.beginPath(); rc.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = 'rgba(255,255,255,.94)'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.lineJoin = 'miter'; g.stroke();
      g.beginPath(); for (const pl of M.landLo) { pl.forEach(([x, y], i) => { const q = Q(x, y); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); } g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = 2; g.stroke();
      PL.forEach((p, j) => { g.strokeStyle = p.col; g.lineWidth = 2.5; g.beginPath(); for (const l of links[j]) { const a = Q(l.a.x, l.a.y), b = Q(l.b.x, l.b.y); g.moveTo(...a); g.lineTo(...b); } g.stroke(); });
      PL.forEach((p, j) => { g.fillStyle = p.col; g.beginPath(); for (const it of mine[j]) { const q0 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([dx, dy]) => Q(it.x + dx * mkh, it.y + dy * mkh)); q0.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); } g.fill(); });
      const fs = 22 / sPile, tw = fs * 2.0, th = fs * 1.5, qq = quadT(X1, Y1, tw, th).map(([x, y]) => Q(x, y)); g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); qq.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.stroke(); });
    if (k < 1) { g.fillStyle = INK; g.fillRect(0, H * k - 1.5, W, 3); } }

  /* ---- the pile: sheets first, then the threads and the founding blocks in front of them ---- */
  function drawSheet(g, r, v, t) { const nw = 1 - clamp(dep[r]), fa = v.fa, dyS = v.ez1 * (v.Z[r] - v.cz) + yoff[r], aF = lerp(.12, .5, nw), s = v.s;
    g.save(); g.translate(0, dyS); g.lineJoin = 'miter';
    const c4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [v.o0 + a * hw * v.ex0 + b * hh * v.ey0, v.o1 + a * hw * v.ex1 + b * hh * v.ey1]);
    g.beginPath(); c4.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = `rgba(255,255,255,${aF})`; g.fill(); if (fa > 0) { g.strokeStyle = alpha(INK, lerp(.38, .85, nw) * fa); g.lineWidth = 1.5; g.stroke(); }
    if (fa > 0) { g.beginPath(); for (const pl of M.landLo) { pl.forEach(([x, y], i) => { const X = v.o0 + (x - cx) * v.ex0 + (y - cy) * v.ey0, Y = v.o1 + (x - cx) * v.ex1 + (y - cy) * v.ey1; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); } g.fillStyle = `rgba(255,255,255,${lerp(.06, .3, nw) * fa})`; g.fill(); g.strokeStyle = alpha(INK, lerp(.3, .85, nw) * fa); g.lineWidth = 1.5; g.stroke(); }
    const lim = firstAbove[r];
    if (fa > 0) PL.forEach((p, j) => { g.strokeStyle = alpha(p.col, lerp(.35, .95, nw) * fa); g.lineWidth = lerp(1, 2.5, nw); g.beginPath(); for (const l of links[j]) { if (l.rd > r) continue; g.moveTo(bX[l.a.i], bY[l.a.i]); g.lineTo(bX[l.b.i], bY[l.b.i]); } g.stroke(); });
    PL.forEach((p, j) => { if (t >= slS(r, j)) return; g.fillStyle = alpha(p.col, lerp(.5, 1, nw)); g.beginPath(); for (let i = 0; i < lim; i++) { const it = items[i]; if (it.j !== j) continue; const X = bX[i], Y = bY[i], ax = v.ex0 * mkh, ay = v.ex1 * mkh, bx = v.ey0 * mkh, by = v.ey1 * mkh; g.moveTo(X - ax - bx, Y - ay - by); g.lineTo(X + ax - bx, Y + ay - by); g.lineTo(X + ax + bx, Y + ay + by); g.lineTo(X - ax + bx, Y - ay + by); g.closePath(); } g.fill(); });
    if (r === R && t < T.ex0 + .6) { const fs = 22 / s, tw = fs * 2.0, th = fs * 1.5, X1 = bx1 + mg, Y1 = by1 + mg, kd = E(t, 1.75, 2.1); g.save(); g.transform(v.ex0, v.ex1, v.ey0, v.ey1, v.o0 - cx * v.ex0 - cy * v.ey0, v.o1 - cx * v.ex1 - cy * v.ey1); g.strokeStyle = INK; g.lineWidth = 1.5 / s; g.strokeRect(X1 - tw * 1.2, Y1 - th * 1.2, tw, th);
      clip(g, X1 - tw * 1.2, Y1 - th * 1.2, tw, th, () => text(g, R, X1 - tw * .7, Y1 - th * .2 - fs * .22 + (1 - kd) * th, { size: fs * 1.05, align: 'center' })); g.restore(); }
    g.restore(); }
  function blocksOf(g, r, v, t) { const hb = hbk[r]; if (hb <= .01 || t >= T.b5 + .45) return; const dyS = v.ez1 * (v.Z[r] - v.cz) + yoff[r]; g.save(); g.translate(0, dyS);
    const P2 = (X, Y, Zz = 0) => [v.o0 + (X - cx) * v.ex0 + (Y - cy) * v.ey0, v.o1 + (X - cx) * v.ex1 + (Y - cy) * v.ey1 + Zz * v.ez1]; P2.yaw = v.yaw; P2.pitch = v.pitch; P2.cp = Math.cos(v.pitch * Math.PI / 180); P2.sp = Math.sin(v.pitch * Math.PI / 180);
    const a = v.yaw * Math.PI / 180, sa = Math.sin(a), ca = Math.cos(a), bl = blocksBy[r].slice().sort((p, q) => ((p.x - cx) * sa + (p.y - cy) * ca) - ((q.x - cx) * sa + (q.y - cy) * ca)); for (const it of bl) block(g, P2, it.x - bsz / 2, it.y - bsz / 2, 0, bsz, bsz, bhg * hb, it.col, {}); g.restore(); }
  function threads(g, r, v) { const k = gw[r + 1]; if (k <= 0 || yoff[r + 1] < -1100) return; const dy0 = v.ez1 * (v.Z[r] - v.cz) + yoff[r], dy1 = v.ez1 * (v.Z[r + 1] - v.cz) + yoff[r + 1], lim = firstAbove[r];
    PL.forEach((p, j) => { g.strokeStyle = alpha(p.col, .85); g.lineWidth = 2.5; g.beginPath(); let any = false; for (let i = 0; i < lim; i++) { const it = items[i]; if (it.j !== j) continue; let y0 = bY[i] + dy0; if (it.r === r) y0 += v.ez1 * bhg * hbk[r]; const y1 = bY[i] + dy1; g.moveTo(bX[i], y0); g.lineTo(bX[i], lerp(y0, y1, k)); any = true; } if (any) g.stroke(); }); }
  function numeral(g, t) { const sz = 400, bx = 14, by = 752, out = E(t, T.b5, T.b5 + .45); if (out >= 1 || t < 2.85) return; let rs = 1; for (let r = 2; r <= R; r++) if (t >= T.dl[r] - .2) rs = r;
    const q = rs > 1 ? MECH(seg(t, T.dl[rs] - .2, T.dl[rs] + .15)) : 1, yo = out * sz * 1.1, o = { size: sz, stroke: 2, col: INK };
    clip(g, 0, by - sz * .8, 700, sz * .96, () => { if (rs === 1 && t < 3.4) { rise(g, '1', bx, by + yo, seg(t, 2.85, 3.3), o); return; } if (q < 1) { text(g, rs - 1, bx, by - q * sz * 1.05 + yo, o); text(g, rs, bx, by + (1 - q) * sz * 1.05 + yo, o); } else text(g, rs, bx, by + yo, o); }); }

  /* ---- the lines (beats 5 to 8) ---- */
  function sq(g, x, y, s, col) { if (s <= 0) return; g.fillStyle = col; g.fillRect(x - s / 2, y - s / 2, s, s); g.strokeStyle = mix(col, '#000000', .35); g.lineWidth = 1; g.strokeRect(x - s / 2 + .5, y - s / 2 + .5, s - 1, s - 1); }
  function word(g, s, xr0, base, S, ko, kf) { const ch = [...s], ws = ch.map(c => textW(g, c, { size: S, font: FD, weight: 700 })), tot = ws.reduce((a, b) => a + b, 0); let x = xr0 - tot; const cap = S * .8;
    ch.forEach((c, i) => { const w = ws[i]; if (kf >= 1) text(g, c, x, base, { size: S }); else { const q = MECH(clamp(ko * (1 + .12 * (ch.length - 1)) - .12 * i)); if (q > 0) clip(g, x - S * .06, base - cap, w + S * .12, cap + S * .2, () => text(g, c, x, base + (1 - q) * S * 1.1, { size: S, stroke: 2 })); if (kf > 0) clip(g, x - 4, base + 3 - (cap * kf + 3), w + 8, cap * kf + 3, () => text(g, c, x, base, { size: S })); } x += w; }); }
  function chart(g, t, v) { const ra = 1 - clamp(v.pitch / 4), ke = E(t, T.c5b, T.c5b + .55), rx0 = lerp(SX - v.s * hw, 0, ke), rx1 = lerp(SX + v.s * hw, W, ke);
    if (ra > 0) { g.strokeStyle = alpha(INK, .5 * ra); g.lineWidth = 1.5; for (let r = 1; r <= R; r++) { const y = v.o1 + v.ez1 * (v.Z[r] - v.cz); g.beginPath(); g.moveTo(rx0, y); g.lineTo(rx1, y); g.stroke(); } }
    const k7 = E(t, T.b7, T.b7 + .9), k7o = E(t, T.b7 + .2, T.b7 + .9), yTf = tie ? yC : yP;
    if (k7 > 0) { const o = off[win], poly = prof[win].pts.slice(); poly.push([xp[win], yL(R) + o]); if (tie) poly.push([xp[win], yC + o], [AX, yC + o]); else poly.push([xp[win], yP + o], [AX, yP + o]); const h = (yL(1) - yTf + 10) * k7;
      clip(g, 0, yL(1) + o + 1 - h, W, h, () => { g.beginPath(); poly.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = PL[win].col; g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.5; g.beginPath(); for (let r = 1; r <= R; r++) { g.moveTo(0, yL(r)); g.lineTo(W, yL(r)); } g.stroke(); g.restore(); }); }
    const kP = DRAW(seg(t, T.b6, T.b6 + .6)); if (kP > 0) { g.strokeStyle = INK; g.lineWidth = 3; trace(g, [[0, yP], [W, yP]], kP); }
    if (tie) { const kC = DRAW(seg(t, T.Cr, T.Cr + .5)); if (kC > 0) { g.strokeStyle = INK; g.lineWidth = 3; trace(g, [[0, yC], [W, yC]], kC); } }
    for (let r = 1; r <= R; r++) { const k = E(t, T.c5b + .15 + (r - 1) * .02, T.c5b + .45 + (r - 1) * .02); if (k > 0) rise(g, r, 14, yL(r) + 5, k, { size: 14, font: FN, weight: 500 }); }
    const lab = (s, y, t0) => { const k = E(t, t0, t0 + .45); if (k > 0) rise(g, s, 100, y - 12, k, { size: 22, font: FD }); }; lab('Powered', yP, T.b6 + .3); if (tie) lab('Cash', yC, T.Cr + .2);
    PL.forEach((p, j) => { const tp = E(t, T.pt + j * .1, T.pt + j * .1 + 1), lw = j === win ? lw0 : lerp(lw0, 2, k7o); if (tp <= 0) return; g.strokeStyle = p.col; g.lineWidth = lw; g.lineJoin = 'miter'; g.lineCap = 'butt'; trace(g, prof[j].pts, tp); if (tp < 1) return;
      const o = off[j], yy = yP + o, lost = p.built - p.powered, rs = E(t, T.rs[j], T.rs[j] + .35); let hx = xb[j], hy = yL(R) + o;
      if (rs > 0) { trace(g, [[xb[j], yL(R) + o], [xb[j], yy]], rs); hy = lerp(yL(R) + o, yy, rs); }
      if (rs >= 1) { const pw = seg(t, T.f[j], T.f[j] + T.fd[j]), kk = pw * lost, i = Math.min(lost, Math.floor(kk)), step = pw >= 1 ? lost : i + MECH(kk - i), xw = xb[j] - step * U; hx = xw; hy = yy;
        if (lost > 0 && step > 0) trace(g, [[xb[j], yy], [xw, yy]], 1);
        if (lost > 0) { g.lineWidth = 2; for (let m = p.powered + 1; m <= p.built; m++) { const x = AX + m * U; if (x > xw + U * .5) g.strokeRect(x - 6, yy - 6, 12, 12); } } }
      if (tie && lvl.includes(j)) { const rc = E(t, T.Cr + .4, T.Cr + .9), pc = E(t, T.Cr + .9, T.Cr + 1.9), yc = yC + o; if (rc > 0) { g.lineWidth = lw; trace(g, [[xp[j], yy], [xp[j], yc]], rc); hy = lerp(yy, yc, rc); hx = xp[j]; if (rc >= 1) { hy = yc; hx = lerp(xp[j], xc[j], pc); g.lineWidth = lw; trace(g, [[xp[j], yc], [hx, yc]], 1); if (pc > 0) { g.fillStyle = C.yellow; g.fillRect(hx - 2, yc - 14, 4, 28); } } } }
      if (rs > 0) sq(g, hx, hy, 12, p.col); });
    if (tie) { const pc = E(t, T.Cr + .9, T.Cr + 1.9); if (pc > 0) PL.forEach((p, j) => { if (!lvl.includes(j)) return; const x = lerp(xp[j], xc[j], pc); text(g, '€' + p.money, x, yC + off[j] + (lvl.indexOf(j) % 2 ? 34 : -20), { size: 14, font: FN, weight: 500, align: 'center', a: seg(pc, .7, 1) }); }); }
    /* the cities flying into the count, in a wave from the bottom sheet to the top */
    PL.forEach((p, j) => { g.fillStyle = p.col; for (const it of mine[j]) for (let r = it.r; r <= R; r++) { const sj = slS(r, j); if (t < sj) continue; const k = E(t, sj, sj + .45), shr = 1 - E(t, sj + .45, sj + .7); if (shr <= 0) continue; const a = v.pr(it.x, it.y, v.Z[r]), x = lerp(a[0], AX + it.slot * U, k), y = lerp(a[1], yL(r) + off[j], k), h = lerp(Math.max(2, mkh * v.s * 1.4), 8, E(k, 0, .3)) * shr, w = 8 * shr; g.fillRect(x - w / 2, y - h / 2, w, h); } }); }
  function finale(g, t) { const k1 = E(t, T.b7 + .5, T.b7 + 1.15), k2 = E(t, T.b7 + 1.15, T.b7 + 1.7);
    if (k1 > 0) { word(g, hl[1], 1120, yL(n + 1) - 1, HS, k1, k2); word(g, hl[0], 1120, yL(n + 1 + HM) - 1, HS, k1, k2); }
    if (t < T.b8) return; M.ranking.forEach((p, i) => { const y = yL(n - i) - 6, kT = E(t, T.b8 + i * .22, T.b8 + i * .22 + .6); if (kT <= 0) return;
      clip(g, TL - 4, y - 30, (WT + 8) * kT, 40, () => { g.fillStyle = p.col; g.fillRect(TL, y - 20, 22, 22); text(g, i + 1, TL + 11, y - 3.5, { size: 15, col: p.ink, align: 'center' }); text(g, p.name, TL + 34, y, { size: 22 }); text(g, `${p.powered} of ${p.built} powered`, TL + 170, y, { size: 17, font: FT, weight: 500 }); text(g, '€' + p.money, TL + WT, y, { size: 22, align: 'right' }); }); }); }

  const marks = [[0, 'The last sheet', 'sheet', 'The photo of the board is redrawn in its own perspective, then the camera swings round: the board is now the top sheet of a pile.'], [1.7, 'The pile', 'pile', 'The camera pulls back, the pile opens like a drawer and lifts away until only the first sheet is left.'], [T.b3, 'Round by round', 'rounds', 'Sheet by sheet the game is rebuilt, each round a sheet that lands, with its new cities standing on it.'], [T.b4, 'Standing history', 'forest', 'The whole pile at rest: a thread joins every city to the round it was built. This is the game.'], [T.b5, 'Edge-on', 'edge', 'The pile turns edge-on in a wave, the country disappears and every company becomes a growth profile on the ruled lines.'], [T.b6, 'The last line', 'power', tie ? 'One ink line: powered. Companies walk back to what they can power. The level ones then part by cash.' : 'One ink line: powered. Companies walk back to what they can power, fewest first.'], [T.b7, 'The solid profile', 'solid', 'The winner\'s whole game fills in as stacked terraces, ending at its powered count, and the headline lands beside it.'], [T.b8, 'Standings', 'ranks', 'The ranking is written on the ruled lines below the headline.']].map(([t, name, short, text]) => ({ t, name, short, text }));

  return { dur: T.dur, marks, T,
    draw(g, t) { if (t <= 0) { photo(g, M.photo); return; } if (t < 1.7) { beat1(g, t); return; }
      const v = state(t); paper(g, GR); numeral(g, t);
      for (let r = 1; r <= R; r++) { yoff[r] = sheetOff(r, t); wp[r] = sheetW(r, t); gw[r] = r === 1 ? 1 : t < T.ds[r] ? 1 : E(t, T.dl[r] - .3, T.dl[r]); }
      const kRet = E(t, T.b5, T.b5 + .4); for (let r = 1; r <= R; r++) { gw[r] *= 1 - kRet; hbk[r] = (r === 1 || t < T.ds[r] ? E(t, 1.9, 2.35) : E(t, T.dl[r] - .3, T.dl[r] + .1)) * (1 - kRet); }
      { let a = 0; for (let r = R; r >= 1; r--) { dep[r] = a; a += wp[r]; } }
      for (let i = 0; i < NI; i++) { bX[i] = v.o0 + (items[i].x - cx) * v.ex0 + (items[i].y - cy) * v.ey0; bY[i] = v.o1 + (items[i].x - cx) * v.ex1 + (items[i].y - cy) * v.ey1; }
      for (let r = 1; r <= R; r++) if (yoff[r] > -1100) drawSheet(g, r, v, t);
      for (let r = 1; r < R; r++) if (yoff[r] > -1100) threads(g, r, v);
      for (let r = 1; r <= R; r++) if (yoff[r] > -1100) blocksOf(g, r, v, t);
      if (t >= T.c5a) chart(g, t, v); finale(g, t); },
    dispose() {} }; }

export default {
  id: 'sheets', name: 'Every sheet', line: 'The game was drawn one sheet per round; the ending lifts the pile, turns it edge-on and reads the history as a drawing.',
  notes: {
    thesis: 'The opening drew one sheet. The game laid down one sheet per round. The ending lifts the whole pile and looks through it: time becomes depth, then the pile is turned edge-on and the history of the game reads as a drawing of its own.',
    opening: 'It answers the opening literally: the same country outline on drafting paper, the same ink line, the same outlined numeral as the wordmark, only now there are as many sheets as there were rounds.',
    noticeNote: 'A last drawing sheet slides in over the left panel and lands on a pile of edges, one per round. The triggering company\'s network is the only coloured thing on it, and its last city drops in with a knock. If the game ends by idling, three empty sheets lie there instead.',
    transition: 'The photo of the final board is wiped away top to bottom by an ink edge and redrawn in its own perspective; then each point glides into an axonometric camera, so the board becomes the top sheet of a pile.',
    reveal: 'The pile turns edge-on and the rounds become ruled lines across the whole stage. A single ink line "Powered" is ruled above them; companies that built more than they can power walk back left square by square. The winner\'s area then fills as stacked terraces ending at its powered count, with the headline in the empty lower right. A tie is parted by cash on its own line.',
    standings: 'The ranking is written on the ruled lines under the headline like handwriting on ruled paper: rank, colour, name, "15 of 17 powered", cash. No leader lines.',
    timing: 'About 21 to 23.6 s, never more than 24: the pile builds faster with more rounds (700 ms down to 380 ms per sheet, scaled). The full pile has a 1 s slow push and 700 ms of stillness; 800 ms of stillness follows the solid fill.',
    sound: 'Silent. Cue points only: the ink edge wiping the photo, each sheet landing, the pile turning edge-on, the Powered line being ruled, each step of a walk-back, the winner\'s fill, the final line of the table.',
    tech: 'One 2D canvas, no filters. A sheet is one cached projection translated per layer; threads and blocks are plain paths drawn after the sheets; the photo is redrawn through the lib homography.',
    risk: 'The perspective-to-axonometric swing relies on the homography extrapolating well at the corners of the sheet. On a very wide winner the profile unit shrinks to leave the lower right free for headline and table.' },
  notice: { dur: 1.6, at: 1.1, box: () => ({ x: 44, y: 322, w: 400 }), theme: () => ({ ink: C.ink, btn: C.ink, btnInk: C.paper }), draw: noticeDraw },
  actions: () => ({ x: 36, y: 742, ink: C.ink, btnInk: C.paper, bg: 'transparent' }),
  build: buildEnding,
  stills(M, dur) { const T = timeline(M); return [T.b4 + 1.6, T.b6 - .1, dur]; },
  hero(M, run) { const T = run?.T || timeline(M); return T.b4 + 1.6; } };
