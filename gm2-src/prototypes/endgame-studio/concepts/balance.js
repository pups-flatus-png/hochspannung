/* Endgame concept "Balance": the opening's ink line carries the whole game. Every company's powered cities become one block,
   the line becomes a beam on a red fulcrum, and weight decides. A pure function of t: all schedules are made in build(). */
import { W, H, C, FD, FT, FN, clamp, lerp, seg, MECH, DRAW, OUT, IN, IO, DROP, E, spring, knock, mix, alpha, fit, text, textW, fitSize, clip, slab, soft, paper, photo, rise, ORD } from '../lib.js';

const LY = 690, PX = 590, PY = 494, HL = 480, BT = 16, PT = 6, FH = 188, HW = 104, TM = 11 * Math.PI / 180, PL = 300, POSTX = 450, PARK = 118, DEG = Math.PI / 180;
const FIELDS = ['x', 'y', 'rot', 'sc', 'hang', 'sw', 'lx', 'ly', 'wB', 'gs'];
const OFF = [[-6, -5], [6, -5], [-6, 6], [6, 6]];
const hook = (e) => clamp(e * 8);
const BEAM = '#46443F', SHELF_Y = [475, 355, 235];
const wipeR = (g, x, y, w, h, k, fn) => clip(g, x, y, w * clamp(k), h, fn);

/* ---------------- the notice: the same balance in small ---------------- */
function noticeDraw(g, t, M) {
  photo(g, M.photoBefore); const k = E(t, .04, .74); if (k <= 0) return;
  const y0 = H * (1 - k); g.fillStyle = C.paper; g.fillRect(0, y0, 480, H); g.fillStyle = C.ink; g.fillRect(0, y0 - 3, 483, 3); g.fillRect(480, y0, 3, H - y0);
  if (t < .6) return;
  const T = M.trig, by = T.by, idle = T.kind === 'idle', own = by.you, end = T.end, n = idle ? 0 : end - 1, cols = Math.max(1, Math.ceil(Math.sqrt(end * 1.5))), u = 14, cx = 240, by0 = 188, L = 170;
  const tilt = (idle ? 8 : 5) * DEG; let th = tilt * spring(t - .95, 1.2, .4); if (!own && !idle) th -= tilt * spring(t - 1.3, 1.4, .4);
  const gy = 262; g.fillStyle = C.ink; g.fillRect(28, gy - 1, 424, 2);
  const tk = E(t, .55, .9); if (tk <= 0) return;
  g.fillStyle = C.red; g.beginPath(); g.moveTo(cx - 36, gy); g.lineTo(cx, by0 + 5); g.lineTo(cx, gy); g.closePath(); g.fill(); g.fillStyle = mix(C.red, '#000000', .2); g.beginPath(); g.moveTo(cx + 36, gy); g.lineTo(cx, by0 + 5); g.lineTo(cx, gy); g.closePath(); g.fill();
  g.save(); g.translate(cx, by0); g.rotate(th); slab(g, -L * tk, -3.5, 2 * L * tk, 7, BEAM);
  const sqs = (i, a) => [(i % cols - cols / 2) * u - 112 + cols * u / 2 - 0, -3.5 - (Math.floor(i / cols) + 1) * u];
  for (let i = 0; i < n; i++) { const s = OUT(seg(t, .62 + i * .012, .8 + i * .012)); if (s <= 0) continue; const [x, y] = sqs(i); slab(g, x + 1 + (u - 2) * (1 - s) / 2, y + 1 + (u - 2) * (1 - s), (u - 2) * s, (u - 2) * s, by.col); }
  if (idle) for (let i = 0; i < 3; i++) { const [x, y] = sqs(i); g.strokeStyle = C.ink; g.lineWidth = 1.5; const s = OUT(seg(t, .7 + i * .08, .95 + i * .08)); g.strokeRect(x + 1, y + 1 + (u - 2) * (1 - s), (u - 2) * s, (u - 2) * s); }
  const wk = E(t, .7, 1.0), ww = 64, wh = 64; clip(g, 112 - ww / 2 - 2, -3.5 - wh, ww + 4, wh * wk, () => {}); g.save(); g.beginPath(); g.rect(112 - ww / 2 - 2, -3.5 - wh * wk, ww + 4, wh * wk); g.clip(); slab(g, 112 - ww / 2, -3.5 - wh, ww, wh, C.ink); g.restore();
  if (wk > .6) text(g, end, 112, -3.5 - 20, { size: 38, col: C.paper, align: 'center', a: seg(wk, .6, 1) });
  let last = null;
  if (!idle) { const i = n, [x, y] = sqs(i); const lift = own ? (1 - E(t, 1.1, 1.6)) * 70 + 2.5 : (1 - DROP(seg(t, 1.0, 1.3))) * 70; last = { x, y: y - lift }; if (t > .95) slab(g, x + 1, y - lift + 1, u - 2, u - 2, by.col); }
  g.restore();
  if (last && t > .95) { const c = Math.cos(th), s = Math.sin(th), wx = cx + (last.x + u / 2) * c - (last.y) * s, wy = by0 + (last.x + u / 2) * s + (last.y) * c; g.strokeStyle = C.ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(wx, 24); g.lineTo(wx, wy - u + 2); g.stroke(); g.fillStyle = C.ink; g.fillRect(wx - 7, 20, 14, 4);
    if (T.cityName) text(g, T.cityName, wx + 12, wy - u * .35, { size: 14, font: FT, weight: 600, a: seg(t, 1.0, 1.15) }); }
}

/* ---------------- the ending ---------------- */
function plan(M, q) {
  const n = M.n, S = M.strip, P = M.players, sW = 1060 / n, sxk = (k) => 60 + (k + .5) * sW, f = .55 + .45 * q;
  const info = P.map((p) => { const cols = Math.max(1, Math.ceil(Math.sqrt(p.powered * 1.5))); return { cols, rows: Math.ceil(p.powered / cols), k: S.indexOf(p), figT: Infinity, cashT: Infinity, cashTxt: '', nameT: 0, hideT: Infinity, retT: Infinity, rankT: Infinity, rk: 0 }; });
  const maxC = Math.max(...info.map(i => i.cols)), maxR = Math.max(...info.map(i => i.rows));
  const U = Math.min(40, .8 * sW / maxC), UW = Math.min(44, 250 / maxC), SCW = UW / U, SCP = .5, rSW = Math.min(240, 912 / Math.max(1, n - 1)), SCR = Math.min(17 / U, rSW * .6 / (maxC * U));
  const gp = (sc) => Math.max(1.2, 2 * sc), ink = C.ink, FS = 130;

  /* --- beat 1: the squares on the board, the curtain, the fall --- */
  const drops = []; let minT0 = 9;
  P.forEach((p) => { const I = info[p.i], list = p.cities.map(c => { const o = M.owners(c.id), g0 = M.geo(c.id) || M.H(c.x, c.y), off = o.length > 1 ? OFF[o.indexOf(p) % 4] : [0, 0]; return { c, x0: g0[0] + off[0], y0: g0[1] + off[1], own: p.i }; });
    const pw = list.filter(s => s.c.powered).sort((a, b) => b.y0 - a.y0), np = pw.length;
    pw.forEach((s, i) => { s.X = sxk(I.k) + (i % I.cols + .5 - I.cols / 2) * U; s.Y = LY - 1 - (Math.floor(i / I.cols) + .5) * U; const d = Math.max(40, s.Y - s.y0); s.T = .24 + .34 * Math.sqrt(d / 600); s.tl = 1 + i / Math.max(1, np) * .3; s.t0 = s.tl - s.T; minT0 = Math.min(minT0, s.t0); });
    list.filter(s => !s.c.powered).sort((a, b) => b.y0 - a.y0).forEach((s, i) => { s.hollow = true; s.T = .2 + .45 * Math.sqrt((H + 40 - s.y0) / 700); s.t0 = -1 + i * .018; });
    list.forEach(s => { s.ap = .02 + (((s.x0 * 7 + s.y0 * 3) % 100) / 100) * .14; drops.push(s); }); });
  const FALL0 = 1.0, shift = FALL0 - minT0; let TB = 0;
  drops.forEach(s => { if (s.hollow) s.t0 += FALL0 + .12; else { s.t0 += shift; s.tl += shift; TB = Math.max(TB, s.tl); } }); TB += .5;
  const landed = P.map(() => ({ ts: [] })); drops.forEach(s => { if (!s.hollow) landed[s.own].ts.push(s.tl); });

  /* --- scheduling --- */
  const addSeg = (i, sg) => { tracks[i].segs.push(sg); if (sg.to.k === 'b' || sg.to.hang === 0) tracks[i].segs.push({ t0: sg.t1, t1: sg.t1 + .28, to: sg.to, hk: (e) => 1 - E(e, 0, 1) }); };
  const steps = [], imps = [], plates = [], texts = [], tracks = P.map(() => ({ init: null, segs: [] })), marks = [];
  S.forEach((p, k) => { info[p.i].nameT = TB + .06 + k * .05; });
  const H0 = TB + .7 * f, HS = .07, HD = .8 * f, H1 = H0 + HS * (n - 1) + HD, BK0 = H0 + .4, BK1 = BK0 + .3, R0 = BK1 - .05, R1 = R0 + .75;
  const ground = (k) => ({ k: 'w', x: sxk(k), y: LY - 1, sc: 1, hang: 0, gs: 1 }), bspec = (lx, tl) => ({ k: 'b', lx, sc: SCW, tl }), park = (k, t1) => ({ k: 'w', x: sxk(k), y: PARK, sc: SCP, hang: 1, gs: 0, sw0: t1 });
  S.forEach((p, k) => { tracks[p.i].init = ground(k); tracks[p.i].segs.push({ t0: H0 + HS * k, t1: H0 + HS * k + HD, to: park(k, H0 + HS * k + HD) }); });
  const W0 = Math.max(R1 + .3, H1 + .45);
  let now = W0, champ = S[0], tieSeen = 0, tHero = null, tLastLift = 0, winSide = -1, tContact = 0, winner = champ, tTie1 = null;
  const dd = .5 * Math.max(q, .45), ld = .5 * Math.max(q, .45), cd = .6 * Math.max(q, .45);
  const fallOf = (diff) => ({ d: lerp(.8, .4, clamp(diff / 10)) * (.6 + .4 * q), rb: Math.min(.18, .06 + .012 * diff) });
  for (let w = 1; w < n; w++) {
    const ch = S[w], last = w === n - 1, s = now, tie = champ.powered === ch.powered;
    winner = champ.rank < ch.rank ? champ : ch; const loser = winner === champ ? ch : champ, sgnW = winner === champ ? -1 : 1, land = s + dd + (w === 1 ? .08 : 0);
    if (w === 1) addSeg(champ.i, { t0: s, t1: s + dd, to: bspec(-PL, s + dd), path: 'hv', hk: hook });
    addSeg(ch.i, { t0: w === 1 ? s + .08 : s, t1: land, to: bspec(PL, land), path: 'hv', hk: hook });
    let tf, tr;
    if (tie) { steps.push({ t: land, to: 0 }); imps.push({ t: land, a: 3.4 * DEG, f: 1.15, d: 3.2, win: [.65, 1.1] }); tf = land + 1.1; }
    else { const diff = Math.abs(ch.powered - champ.powered), fl = fallOf(diff); steps.push({ t: land, to: (ch.powered > champ.powered ? 1 : -1) * TM, fall: fl }); tf = land + fl.d + .3 + .1 * q; }
    if (w === 1) info[champ.i].figT = tf; info[ch.i].figT = tf;
    if (!tie) tr = tf + .2;
    else {
      const dec = !!M.tie && M.tie.players.includes(champ) && M.tie.players.includes(ch); if (dec) tieSeen++;
      const sil = dec ? (tieSeen === 1 ? .9 : .65) : .35, tTx = tf + .3 + sil, tp0 = dec ? tTx + (tieSeen === 1 ? .35 : .25) : tTx; if (dec && tTie1 == null) { tTie1 = tf; tHero = tf + .3 + .6; }
      const devc = champ.money !== ch.money ? 'cash' : 'built', val = (p) => devc === 'cash' ? p.money : p.built, per = devc === 'cash' ? 20 : 3;
      let nL = Math.max(1, Math.ceil(val(champ) / per)), nR = Math.max(1, Math.ceil(val(ch) / per)); const tot = nL + nR; if (tot > 14) { const r = 14 / tot; nL = Math.max(1, Math.round(nL * r)); nR = Math.max(1, Math.round(nR * r)); } nL = Math.min(nL, 9); nR = Math.min(nR, 9);
      const seq = []; let l = 0, r = 0, turn = -1; while (l < nL || r < nR) { if (turn < 0 && l < nL || r >= nR) { seq.push(-1); l++; } else { seq.push(1); r++; } turn = -turn; }
      const dt = dec ? Math.min(.14, 1.2 / seq.length) : Math.min(.09, 1 / seq.length), pf = dec ? .2 : .18; let lP = 0, rP = 0, tLast = tp0, lastL = tp0, lastR = tp0; const mine = [];
      seq.forEach((sd, i) => { const tl = tp0 + pf + i * dt, pl = { side: sd, idx: sd < 0 ? lP : rP, t0: tl - pf, tl, o0: 0, o1: 0, occ: sd < 0 ? champ : ch }; plates.push(pl); mine.push(pl); if (sd < 0) { lP++; lastL = tl; } else { rP++; lastR = tl; } tLast = tl;
        steps.push({ t: tl, to: clamp((rP - lP) * 1.1 * DEG, -TM, TM) }); imps.push({ t: tl, a: (sd < 0 ? -1 : 1) * .7 * DEG, f: 1.7, d: 5 }); });
      const fmt = (p) => devc === 'cash' ? '€' + p.money : p.built + ' built'; if (!isFinite(info[champ.i].cashT)) { info[champ.i].cashT = lastL; info[champ.i].cashTxt = fmt(champ); } info[ch.i].cashT = lastR; info[ch.i].cashTxt = fmt(ch);
      const tTip = tLast + .3, mag = clamp(3 + Math.abs(val(winner) - val(loser)) / per * 1.4, 3, 11) * DEG; steps.push({ t: tTip, to: sgnW * Math.min(mag, TM), fall: { d: .5, rb: .1 } });
      const tPO = tTip + (dec ? (tieSeen === 1 ? .6 : .45) : .4); mine.forEach((pl, i) => { pl.o0 = tPO + i * .012; pl.o1 = pl.o0 + .3; });
      if (dec) texts.push({ t0: tTx, t1: tPO + .3, str: `Level on ${champ.powered}. ${devc === 'cash' ? 'Cash decides.' : 'Built cities decide.'}`, cnt: champ.powered }); tr = tPO + .3;
    }
    /* the lighter block is hoisted back to its old place in the top row */
    tracks[loser.i].segs.push({ t0: tr, t1: tr + ld, to: park(info[loser.i].k, tr + ld), hk: (e) => clamp(e * 8) });
    steps.push({ t: tr + .06, to: sgnW * TM, fall: { d: .5, rb: .06 } }); tLastLift = tr; winSide = sgnW;
    if (!last) { const tc = tr + ld * .5; addSeg(winner.i, { t0: tc, t1: tc + cd, to: bspec(-PL, tc + cd), arc: -62, hk: hook }); steps.push({ t: tc + .05, to: 0, f: .9, z: .5 }); champ = winner; now = tc + cd - .1; }
  }
  /* contact: the first moment the beam stands on its post */
  const th0 = makeTheta(steps, imps); for (let t = tLastLift; t < tLastLift + 3; t += .004) if (winSide * th0(t) >= TM * .9995) { tContact = t; break; } if (!tContact) tContact = tLastLift + .6;
  let theta = (t) => th0(t) + winSide * .0133 * E(t, tContact, tContact + .12) * (1 - E(t, TS0, TS0 + .25));
  const tUp = tContact + .65, T6 = tUp + .5 + .8, tU = T6, np = winner.powered, FLY = .55, STG = .035;
  P.forEach((p) => { if (p !== winner) tracks[p.i].segs.push({ t0: tUp, t1: tUp + .55, to: { k: 'w', x: sxk(info[p.i].k), y: -190, sc: SCP, hang: 1, gs: 0 } }); });
  const mapF = fit(M, [560, 50, 570, 590]), mp = (id) => { const c = M.cities[id]; return mapF(c.x, c.y); };
  const lastLand = tU + (np - 1) * STG + FLY, tCur2 = lastLand + .08;
  const wi = winner.i, own = new Map(winner.cities.map(c => [c.id, c])), tl = new Map(winner.cities.filter(c => c.powered).map((c, j) => [c.id, tU + j * STG + FLY]));
  const adj = new Map(); winner.links.forEach(([a, b]) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); });
  const depth = new Map(); { const s0 = winner.cities[0].id, qq = [s0]; depth.set(s0, 0); while (qq.length) { const a = qq.shift(); for (const b of adj.get(a) || []) if (!depth.has(b)) { depth.set(b, depth.get(a) + 1); qq.push(b); } } }
  const links = winner.links.filter(([a, b]) => M.cities[a] && M.cities[b]).map(([a, b]) => { const A = mp(a), B = mp(b), ea = own.get(a), eb = own.get(b), cut = (ea && !ea.powered) || (eb && !eb.powered); const ts = [ea && ea.powered ? tl.get(a) : null, eb && eb.powered ? tl.get(b) : null].filter(x => x != null); const t0 = ts.length ? Math.max(...ts) : lastLand; return { A, B, cut, t0, d: Math.min(depth.get(a) ?? 9, depth.get(b) ?? 9) }; });
  const maxD = Math.max(0, ...links.filter(l => !l.cut).map(l => l.d)), T6end = tCur2 + maxD * .04 + .3 + .1;
  const polys = M.land.filter(p => p.length > 8).map(p => { const pa = new Path2D(); let L = 0, lx = 0, ly = 0; p.forEach(([x, y], i) => { const [a, b] = mapF(x, y); if (i) { pa.lineTo(a, b); L += Math.hypot(a - lx, b - ly); } else pa.moveTo(a, b); lx = a; ly = b; }); pa.closePath(); return { pa, L: L + 20 }; });
  const allPath = new Path2D(); polys.forEach(po => allPath.addPath(po.pa));
  /* the beam sinks, the fulcrum withdraws */
  const TS0 = T6end - .25, SK0 = TS0 + .35, SK1 = SK0 + .55; steps.push({ t: TS0 + .15, to: 0, f: .9, z: .5 });
  const T8 = SK1 + .05; let T7 = 0;
  info[winner.i].hideT = tU; info[winner.i].rk = 0;
  /* beat 8: the others return on their wires, in rank order */
  const rankL = (r) => 78 + (r - 1) * rSW; let tEnd = T8;
  P.filter(p => p !== winner).sort((a, b) => a.rank - b.rank).forEach((p, j) => { const r = j + 2, I = info[p.i], t0 = T8 + (j * .2 + .1) * f, t1 = t0 + .65, x = rankL(r) + I.cols * U * SCR / 2; addSeg(p.i, { t0, t1, to: { k: 'w', x, y: LY - 1, sc: SCR, hang: 0, gs: 1 }, path: 'hv', hk: hook }); I.retT = t0; I.rankT = t1; I.rk = r - 1; tEnd = Math.max(tEnd, t1); });
  T7 = tEnd + .1; info[winner.i].rankT = T7; const dur = T7 + .85 + .8;

  /* --- state functions --- */
  const dK = (t) => 330 * (1 - E(t, R0, R1)) + 330 * E(t, SK0, SK1), thK = (t) => 2 + 14 * (E(t, BK0, BK1) - E(t, SK0 + .2, SK1));
  const yb = (t) => { const d = dK(t), k = thK(t); return d >= FH ? LY - k / 2 : PY + d + knock(t - R1, 3); };
  const pk = (t) => E(t, R1, R1 + .3) - E(t, SK0, SK0 + .3), cur = (t) => E(t, tContact, tContact + .6) - E(t, TS0, TS0 + .45);
  const toW = (lx, ly, t) => { const a = theta(t), c = Math.cos(a), s = Math.sin(a); return [PX + lx * c - ly * s, PY + lx * s + ly * c]; };
  const specPose = (sp, t) => {
    if (sp.k === 'b') { const a = theta(t), c = Math.cos(a), s = Math.sin(a), ly = -BT / 2 + (sp.tl != null ? knock(t - sp.tl, 2.4, 10) : 0); return { x: PX + sp.lx * c - ly * s, y: PY + sp.lx * s + ly * c, rot: a, sc: sp.sc, hang: 0, sw: 0, lx: PX + sp.lx, ly: LY + 34, wB: 1, gs: 0 }; }
    const scn = clamp((sp.sc - .45) / .55), s = t - (sp.sw0 ?? 1e9);
    return { x: sp.x, y: sp.y, rot: 0, sc: sp.sc, hang: sp.hang, sw: sp.sw0 != null && s > 0 ? .04 * Math.exp(-3 * s) * Math.sin(2 * Math.PI * .9 * s) : 0, lx: sp.x, ly: sp.y + 20 + 14 * scn, wB: 0, gs: sp.gs || 0 }; };
  const poseAt = (tr, t) => { let i = -1; for (let j = 0; j < tr.segs.length; j++) if (t >= tr.segs[j].t0) i = j; if (i < 0) return specPose(tr.init, t); const sg = tr.segs[i]; if (t >= sg.t1) return specPose(sg.to, t);
    const a = specPose(i > 0 ? tr.segs[i - 1].to : tr.init, sg.t0), b = specPose(sg.to, t), e = MECH(seg(t, sg.t0, sg.t1)), o = {}; for (const k of FIELDS) o[k] = lerp(a[k], b[k], e);
    if (sg.path === 'hv') { const ex = MECH(seg(e, 0, .62)), ey = MECH(seg(e, .3, 1)); o.x = lerp(a.x, b.x, ex); o.lx = lerp(a.lx, b.lx, ex); o.y = lerp(a.y, b.y, ey); o.ly = lerp(a.ly, b.ly, ey); }
    if (sg.arc) { const d = sg.arc * Math.sin(Math.PI * e); o.y += d; o.ly += d; } o.hang = sg.hk ? sg.hk(e) : o.hang; return o; };

  const wp = poseAt(tracks[winner.i], tU), WI = info[winner.i], slotL = (i) => [(i % WI.cols + .5 - WI.cols / 2) * U * wp.sc, -(Math.floor(i / WI.cols) + .5) * U * wp.sc];
  const fly = []; for (let j = 0; j < np; j++) { const i = np - 1 - j, [sx, sy] = slotL(i), c = Math.cos(wp.rot), s = Math.sin(wp.rot), A = [wp.x + sx * c - sy * s, wp.y + sx * s + sy * c], B = mp(winner.cities[j].id); fly.push({ A, B, t0: tU + j * STG }); }
  const cntAt = (t) => t < tU ? np : np - Math.min(np, Math.floor((t - tU) / STG) + 1);

  /* ---------- drawing ---------- */
  let HSZ = 0;
  const label = (g, p, ps, t) => { const I = info[p.i];
    if (t >= I.rankT) { const L = rankL(I.rk + 1), a = E(t, I.rankT, I.rankT + .4); rise(g, `${ORD[I.rk]}  ${p.name}`, L, LY + 34, a, { size: 22, font: FD });
      if (a > .5) { const k = seg(a, .5, 1); rise(g, `${p.powered} powered`, L, LY + 56, k, { size: 16, font: FT, weight: 500, col: C.ink2 }); rise(g, `€${p.money}`, L, LY + 76, k, { size: 16, font: FT, weight: 500, col: C.ink2 }); } return; }
    if (t < I.nameT || t >= I.hideT + .35 || t >= I.retT && t < I.rankT) return; const wB = ps.wB, scn = clamp((ps.sc - .45) / .55), m = Math.max(wB, scn), ns = 16 + 10 * m, lx = ps.lx, ly = ps.ly;
    const body = () => { const nk = E(t, I.nameT, I.nameT + .45), has = t >= I.figT, fs = lerp(22, FS, wB), nw = textW(g, p.name, { size: ns, font: FD }), cw = has ? textW(g, p.powered, { size: fs, font: FD }) : 0, pair = nw + 10 + cw, nx = has ? lerp(lx - pair / 2, lx - nw / 2, wB) : lx - nw / 2;
      if (nk < 1) rise(g, p.name, nx, ly, nk, { size: ns, font: FD }); else text(g, p.name, nx, ly, { size: ns, font: FD });
      if (has) { const fy = ly - 36 * Math.sqrt(wB), fx = lerp(nx + nw + 10, lx - cw / 2, wB), fk = E(t, I.figT, I.figT + .32); if (fk < 1) rise(g, p.powered, fx, fy, fk, { size: fs, font: FD }); else text(g, p.powered, fx, fy, { size: fs, font: FD }); }
      if (t >= I.cashT) { const cs = lerp(15, 20, wB), cy = ly + lerp(22, 28, wB), ck = E(t, I.cashT, I.cashT + .3); wipeR(g, lx - 80, cy - 24, 160, 34, ck, () => text(g, I.cashTxt, lx, cy, { size: cs, font: FN, weight: 500, col: C.ink2, align: 'center' })); } };
    if (t >= I.hideT) { const e = E(t, I.hideT, I.hideT + .3); clip(g, lx - 170, ly - 190 + 250 * e, 340, 250 * (1 - e), body); } else body(); };
  const block = (g, p, ps, cnt) => { const I = info[p.i], us = U * ps.sc, gap = gp(ps.sc), cols = I.cols; if (cnt <= 0) return;
    if (ps.gs > .01) soft(g, ps.x - cols * us / 2, LY - 3, cols * us, 6, .3 * ps.gs);
    g.save(); g.translate(ps.x, 0); g.rotate(ps.sw);
    if (ps.hang > .001) { const h = Math.max(1, Math.floor(cnt / cols) + (cnt % cols > cols / 2 ? 1 : 0)) * us, ax = Math.sin(ps.rot) * h, ay = ps.y - Math.cos(ps.rot) * h; if (ay > 0) { g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax, 0); g.lineTo(ax, ay * ps.hang); g.stroke(); } }
    g.translate(0, ps.y); g.rotate(ps.rot); for (let i = 0; i < cnt; i++) { const c = i % cols, r = Math.floor(i / cols); slab(g, (c - cols / 2) * us + gap / 2, -(r + 1) * us + gap / 2, us - gap, us - gap, p.col); } g.restore(); };
  const plateRect = (g, pl) => { const I = info[pl.occ.i], wd = I.cols * U * SCW * .96; slab(g, -wd / 2, -PT, wd, PT, C.yellow); g.fillStyle = ink; g.fillRect(-wd / 2, -.6, wd, 1.2); };
  const plateLy = (pl) => { const I = info[pl.occ.i]; return -BT / 2 - (I.rows * U * SCW - gp(SCW) / 2) - pl.idx * (PT + 1); };
  const plateAir = (g, pl, t) => { const lx = pl.side * PL, ly = plateLy(pl); let x, y, a;
    if (t < pl.tl) { const k = seg(t, pl.t0, pl.tl), [x1, y1] = toW(lx, ly, t); x = x1; y = lerp(-40, y1, DROP(k)); a = lerp(0, theta(t), k); } else { const [x0, y0] = toW(lx, ly, pl.o0), k = IN(seg(t, pl.o0, pl.o1)); x = x0; y = y0 - 800 * k; a = theta(pl.o0); }
    g.save(); g.translate(x, y); g.rotate(a); plateRect(g, pl); g.restore(); };

  const draw = (g, t) => {
    if (t <= 0) { photo(g, M.photo); return; }
    const off = -H * E(t, .3, .95); if (off === 0) photo(g, M.photo); else { paper(g); if (off > -H) { g.drawImage(M.photo, 0, off, W, H); g.fillStyle = ink; g.fillRect(0, H + off - 1, W, 3); } }
    const lk = DRAW(seg(t, .4, .9)); if (lk > 0) { g.fillStyle = ink; g.fillRect(60, LY - 1, 1060 * lk, 2); }
    if (t < TB) {
      P.forEach((p, i) => { const ts = landed[i].ts; let c = 0; for (const x of ts) if (t >= x) c++; const a = ts.length ? c / ts.length : 0; if (a > 0) { const I = info[i]; soft(g, sxk(I.k) - I.cols * U / 2, LY - 3, I.cols * U, 6, .3 * a); } });
      for (const s of drops) { const a = OUT(seg(t, s.ap, s.ap + .14)); if (a <= 0) continue; const k = seg(t, s.t0, s.t0 + s.T), p = P[s.own];
        if (s.hollow) { const y = s.y0 + (H + 40 - s.y0) * DROP(k); if (y > H + 14) continue; g.strokeStyle = ink; g.lineWidth = 1.5; g.strokeRect(s.x0 - 6.5 * a, y - 6.5 * a, 13 * a, 13 * a); }
        else { const x = lerp(s.x0, s.X, IO(k)), y = s.y0 + (s.Y - s.y0) * DROP(k) + (t >= s.tl ? knock(t - s.tl, 2.2) : 0), z = lerp(13 * a, U - gp(1), k); slab(g, x - z / 2, y - z / 2, z, z, p.col); } } }
    /* beat 6: the winner's network on the map, behind the beam */
    if (t >= tU) {
      const ok = DRAW(seg(t, tU, tU + .9)), fk = E(t, tU + .5, tU + 1.1);
      if (fk > 0) { g.save(); g.beginPath(); g.rect(0, 0, W, 50 + 590 * fk + 14); g.clip(); g.translate(0, 9); g.fillStyle = C.paper3; g.fill(allPath); g.translate(0, -9); g.fillStyle = C.paper2; g.fill(allPath); g.restore(); }
      if (ok > 0) { g.save(); g.strokeStyle = ink; g.lineWidth = 2; g.lineJoin = 'round'; for (const po of polys) { g.setLineDash([po.L * ok, po.L * 2]); g.stroke(po.pa); } g.restore(); }
      for (const l of links) { const k = E(t, l.t0, l.t0 + .22); if (k <= 0) continue; g.strokeStyle = winner.col; g.lineWidth = l.cut ? 2 : 6; trace1(g, l.A, l.B, k); }
      const yc = winner.col === C.yellow ? ink : C.yellow; for (const l of links) { if (l.cut) continue; const k = E(t, tCur2 + l.d * .04, tCur2 + l.d * .04 + .25); if (k <= 0) continue; g.strokeStyle = yc; g.lineWidth = 2.5; trace1(g, l.A, l.B, k); }
      winner.cities.forEach((c, j) => { const B = mp(c.id); if (c.powered) { const k = seg(t, tU + j * STG, tU + j * STG + FLY); if (k >= 1) { const z = 18 + knock(t - (tU + j * STG + FLY), 1.5, 10); slab(g, B[0] - z / 2, B[1] - z / 2, z, z, winner.col); } } else if (t >= lastLand) { g.strokeStyle = ink; g.lineWidth = 1.5; g.strokeRect(B[0] - 5, B[1] - 5, 10, 10); } }); }
    /* ground current, posts, fulcrum, beam */
    const bk = E(t, BK0, BK1), tk = thK(t), a = theta(t), Y = yb(t), d = dK(t), px = PX + winSide * POSTX, ck = cur(t), lit = t >= tContact && t < TS0 + .3;
    if (ck > 0) { g.strokeStyle = C.yellow; g.lineWidth = 6; g.beginPath(); g.moveTo(px, LY); g.lineTo(px - px * ck, LY); g.moveTo(px, LY); g.lineTo(px + (W - px) * ck, LY); g.stroke(); }
    const pkk = pk(t); if (pkk > 0) for (const sd of [-1, 1]) { const x = PX + sd * POSTX, sink = sd === winSide ? 6 * E(t, tContact, tContact + .12) : 0, h = 102 * pkk - sink; slab(g, x - 11, LY - h, 22, h, ink); g.fillStyle = lit && sd === winSide ? C.yellow : C.stone; g.fillRect(x - 11, LY - h, 22, Math.min(6, h)); }
    if (d < 330) { const ax = PX, ay = PY + 8 + d, by = LY + d, hw = HW; g.fillStyle = C.red; g.beginPath(); g.moveTo(ax - hw, by); g.lineTo(ax, ay); g.lineTo(ax, by); g.closePath(); g.fill(); g.fillStyle = mix(C.red, '#000000', .22); g.beginPath(); g.moveTo(ax + hw, by); g.lineTo(ax, ay); g.lineTo(ax, by); g.closePath(); g.fill(); g.strokeStyle = alpha('#FFFFFF', .3); g.lineWidth = 1.2; g.beginPath(); g.moveTo(ax - hw, by); g.lineTo(ax, ay); g.stroke(); }
    if (bk > 0 && tk > 2.05) { g.save(); g.translate(PX, Y); g.rotate(a); const hl = HL * bk; slab(g, -hl, -tk / 2, 2 * hl, tk, tk < 6 ? ink : BEAM); if (bk >= 1 && tk > 10) { slab(g, -HL, -tk / 2 - 14, 9, 14, BEAM); slab(g, HL - 9, -tk / 2 - 14, 9, 14, BEAM); g.fillStyle = ink; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.fillStyle = lit ? C.yellow : C.paper; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); } g.restore(); }
    /* blocks and the plates resting on them: one rigid group in the beam's frame */
    if (t >= TB) P.forEach((p) => { block(g, p, poseAt(tracks[p.i], t), p === winner ? cntAt(t) : p.powered); });
    g.save(); g.translate(PX, PY); g.rotate(theta(t)); for (const pl of plates) if (t >= pl.tl && (pl.o0 === 0 || t < pl.o0)) { g.save(); g.translate(pl.side * PL, plateLy(pl) + knock(t - pl.tl, 1.4, 12)); plateRect(g, pl); g.restore(); } g.restore();
    for (const pl of plates) if (t >= pl.t0 && t < pl.tl || pl.o0 > 0 && t >= pl.o0 && t < pl.o1) plateAir(g, pl, t);
    for (const fl of fly) { const k = seg(t, fl.t0, fl.t0 + FLY); if (k <= 0 || k >= 1) continue; const e = MECH(k), cx = (fl.A[0] + fl.B[0]) / 2, cy = Math.min(fl.A[1], fl.B[1]) - 110, u = 1 - e, x = u * u * fl.A[0] + 2 * u * e * cx + e * e * fl.B[0], y = u * u * fl.A[1] + 2 * u * e * cy + e * e * fl.B[1], z = lerp(U * wp.sc - gp(wp.sc), 18, e); slab(g, x - z / 2, y - z / 2, z, z, winner.col); }
    if (t >= TB) P.forEach((p) => label(g, p, poseAt(tracks[p.i], t), t));
    for (const tx of texts) if (t >= tx.t0 && t < tx.t1) { const e = E(t, tx.t1 - .25, tx.t1), x = PX - PL - textW(g, tx.cnt, { size: FS }) / 2; clip(g, x - 10, 230 + 50 * e, 560, 60 * (1 - e), () => rise(g, tx.str, x, 262, E(t, tx.t0, tx.t0 + .4), { size: 30, font: FT, weight: 600 })); }
    /* beat 7: the name */
    if (t >= T7) {
      if (!HSZ) HSZ = Math.min(...M.headline.map(s => fitSize(g, s, 510, 176, { up: true })));
      const sz = HSZ, b1 = 60 + sz * .74, b2 = b1 + sz * .9, bc = b2 + 30 + 86, ko = E(t, T7, T7 + .5), kf = E(t, T7 + .25, T7 + .7), kc = E(t, T7 + .5, T7 + .85);
      for (const [s, by] of [[M.headline[0], b1], [M.headline[1], b2]]) { wipeR(g, 60, by - sz, 560, sz * 1.3, ko, () => text(g, s, 78, by, { size: sz, up: true, stroke: 2 })); wipeR(g, 60, by - sz, 560, sz * 1.3, kf, () => text(g, s, 78, by, { size: sz, up: true })); }
      if (kc > 0) { const nw = textW(g, winner.powered, { size: 120 }); rise(g, winner.powered, 78, bc, kc, { size: 120 }); rise(g, 'cities powered', 78 + nw + 18, bc, kc, { size: 28, font: FT, weight: 600 }); if (M.tie) rise(g, `Level on ${M.tie.level}. Most cash won it.`, 78, bc + 36, kc, { size: 22, font: FT, weight: 500, col: C.ink2 }); } }
    /* beat 8: the winner's place keeps the outline of its block */
    if (t >= T7) { const us = U * SCR, gap = gp(SCR), cols = WI.cols, k = E(t, T7, T7 + .5), x0 = rankL(1); wipeR(g, x0 - 4, LY - 100, cols * us + 8, 104, k, () => { g.strokeStyle = ink; g.lineWidth = 1.5; for (let i = 0; i < np; i++) g.strokeRect(x0 + (i % cols) * us + gap / 2, LY - (Math.floor(i / cols) + 1) * us + gap / 2 - 1, us - gap, us - gap); }); }
  };
  const trace1 = (g, A, B, k) => { g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(lerp(A[0], B[0], k), lerp(A[1], B[1], k)); g.stroke(); };

  const mk = (t, name, short, text) => marks.push({ t, name, short, text });
  mk(0, 'The board lets go', 'Drop', 'Each company\'s cities appear as squares on the photo, the photo is pulled up like a curtain over the line being drawn, and the powered squares fall to their stations; unpowered ones are hollow and fall through, because what is not powered has no weight.');
  mk(TB, 'Stations', 'Blocks', 'The line carries one block per company, made of its powered cities. Stillness, no figures yet.');
  mk(H0, 'The line becomes a beam', 'Beam', 'The blocks are hoisted away on wires, the line thickens into a steel beam, and a red fulcrum rises under it and locks.');
  mk(W0, 'Weighing', 'Weigh', 'Two blocks at a time are set on the beam. The heavier side falls, hits its post and rebounds; then the counts are written. The lighter block is hoisted back to its place in the top row.');
  if (tTie1 != null) mk(tTie1 + .05, 'Level', 'Level', 'Equal weight: the beam swings, then rests exactly level. Silence. Then each side receives its cash in yellow plates until the beam tips.');
  mk(tContact - .05, 'Contact', 'Contact', 'The winner\'s end presses its post down, the pivot lights, and a yellow current runs along the ground to both edges. The waiting blocks are pulled up out of the stage.');
  mk(T6, 'What carried the weight', 'Network', 'After a still moment the winner\'s block is unpacked: each square flies back to its city, its network is drawn, then lit.');
  mk(T8, 'Ranks on the line', 'Ranks', 'The beam sinks away and the line is the opening\'s line again. The other blocks come down on their wires and stand on the line in rank order.');
  mk(T7, 'The name', 'Name', 'Last, the headline is drawn like the opening\'s wordmark, with the powered count and the winner\'s own place on the line.');
  const hero = tHero != null ? tHero : tContact + .6 + .6;
  return { dur, marks, draw, hero, TB, f, stills: [TB + .9 * f, hero, dur], T: { TB, H0, W0, tContact, tUp, T6, T7, T8, tTie1 } };
}
function makeTheta(steps, imps) {
  return (t) => { let a = 0, prev = 0; for (const e of steps) { const dl = e.to - prev; prev = e.to; const s = t - e.t; if (s <= 0) continue;
      if (e.fall) { const u = s - e.fall.d; a += dl * (s < e.fall.d ? (s / e.fall.d) ** 2 : u < .3 ? 1 - e.fall.rb * Math.sin(Math.PI * u / .3) : 1); } else a += dl * spring(s, e.f || 1.25, e.z || .36); }
    for (const m of imps) { const s = t - m.t; if (s > 0) a += m.a * Math.exp(-m.d * s) * Math.sin(2 * Math.PI * m.f * s) * (m.win ? 1 - seg(s, m.win[0], m.win[1]) : 1); }
    return clamp(a, -TM, TM); };
}
const CACHE = new WeakMap();
export default {
  id: 'balance', name: 'Balance', line: 'The opening\'s ink line becomes a precision balance: every company\'s powered cities are one block, and weight decides.',
  notes: {
    thesis: 'The opening began with one ink line. The ending puts the whole game on that line and lets weight decide: a precision balance seen from the side, with gravity, inertia and contact doing the telling.',
    opening: 'The squares appear exactly where the cities stand on the photo, the photo is pulled up like a curtain and the opening\'s own line is drawn at y 690. The red of the opening returns as the fulcrum, and the headline is drawn like the opening\'s wordmark.',
    noticeNote: 'A paper sheet rises over the desk with a small balance: an ink weight engraved with the end count on one side, the company\'s cities on the other, and the last city hanging on its wire 2 px above the stack. Continue lets it drop.',
    transition: 'Frame 0 is the real last board. The cities become squares in place, then fall to their companies\' stations; cities built but not powered are hollow and fall through the line because they have no weight.',
    reveal: 'There is no announcement: the winner is the block that is still standing when the beam goes down on its post, the circuit closes, and the block is unpacked back onto its own network. Then the name.',
    standings: 'The beaten blocks wait on shelves with their figures, then return on their wires and are set down on the line in rank order, each with its place, powered cities and cash.',
    timing: 'About 19 to 23 s for four companies; steps get faster with more companies and a duel gets one long weighing. A tie adds a silent 600 to 900 ms with the beam exactly level, then cash plates one after another.',
    sound: 'Silent by decision. Cue points only: the squares landing, the beam locking onto the fulcrum, each block landing on a pan, the hard stop on the post, the circuit closing, each plate.',
    tech: 'One canvas, every frame a pure function of t. The beam angle is a sum of spring steps and impulses precomputed in build(); every block follows a keyframed track whose end poses can be live (on the tilting beam). No filters, no per-frame blur.',
    risk: 'Many small moving things at once in the first seconds; six companies make the stations and shelves tight. The shelves hold at most six blocks. A very large cash gap is shown with at most fourteen plates.'
  },
  notice: { dur: 1.6, at: .9, box: () => ({ x: 40, y: 310, w: 410 }), theme: () => ({ ink: C.ink, btn: C.ink, btnInk: C.paper }), draw: noticeDraw },
  actions: () => ({ x: 78, y: 556, ink: C.ink, btnInk: C.paper, bg: C.paper }),
  build(M) { let q = 1, R; for (; ; q -= .05) { R = plan(M, q); if (R.dur <= 23.3 || q <= .45) break; } CACHE.set(M, R); return R; },
  stills: (M, dur) => (CACHE.get(M) || plan(M, 1)).stills,
  hero: (M, run) => run.hero
};
