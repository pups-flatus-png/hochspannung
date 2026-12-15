/* Round 2 (DEC-131): three options for the Balance ending. Shared: the Every Sheet notice, Load's colours coming down during the
   last builds, the board sliding away while its cities fall into a comparison, and one end screen (grid on the map, highlights,
   poster). Each option only owns how the stacks are compared and how the winner's colour takes the stage. Pure functions of t. */
import { W, H, C, FT, FN, clamp, lerp, seg, MECH, DRAW, DROP, E, knock, mix, alpha, fit, text, textW, fitSize, clip, rise, slab, soft, paper, photo, landPath, ORD, plural } from '../lib.js';
import sheets from './sheets.js';

const FL = 640, OFF = [[-6, -5], [6, -5], [-6, 6], [6, 6]], INK = C.ink;
const slot = (M, k) => 90 + (k + .5) * 1000 / M.n;
const kOf = (M, p) => M.strip.indexOf(p);
const inkOf = (p) => p.ink;

/* ---------- the colours coming down (last builds, and the first frame of the ending) ---------- */
export function column(g, M, p, x, w, h, big) {
  if (h <= 0) return; g.fillStyle = p.col; g.fillRect(x, 0, w + .5, h);
  clip(g, x, 0, w, h, () => { const s = lerp(17, 40, big); text(g, p.name, x + 14, h - lerp(52, H - 80, big), { size: s, col: inkOf(p) });
    text(g, p.built, x + 14, h - lerp(14, H - 80 - 20 - lerp(34, 120, big), big), { size: lerp(34, 120, big), col: inkOf(p) });
    text(g, 'cities connected', x + 14, h - lerp(2, H - 80 - 50 - 120, big), { size: 15, font: FT, weight: 600, col: inkOf(p), a: seg(big, .7, 1) }); });
}
export const columns = (g, M, lift = 0) => M.strip.forEach((p, k) => { const h = H * (1 - E(lift, k * .05, .7 + k * .05)); column(g, M, p, k * W / M.n, W / M.n, h, 1); });
export function last(M, base) {
  const A = M.trig.after, w0 = .45 + A.length * 1.15;
  return { dur: base.dur, stop: base.stop, marks: [], draw(g, t) {
    base.draw(g, Math.min(t, base.dur - .4));
    const sp = E(t, w0 + .6, Math.min(base.dur, w0 + 1.6));
    M.strip.forEach((p, k) => { const j = A.indexOf(p), at = j < 0 ? .2 + k * .08 : .45 + (j + 1) * 1.15 - .25, d = E(t, at, at + .45); if (d <= 0) return;
      const [fx, fw] = M.stripX(k); column(g, M, p, lerp(fx, k * W / M.n, sp), lerp(fw, W / M.n, sp), lerp(178 * d, H, sp), sp); });
  } };
}

/* ---------- the board slides away, its cities fall ---------- */
const T_FALL = 3.3;
function geometry(M, cols, wMax, bar) {
  const rows = Math.max(1, ...M.players.map(p => Math.ceil(p.powered / cols))), u = Math.min(wMax / cols, Math.floor(360 / rows));
  const bw = bar || u, cell = (p, i) => [(i % cols - cols / 2) * bw, -(Math.floor(i / cols) + 1) * u];
  const squares = [];
  M.players.forEach(p => p.cities.forEach((c, i) => { const o = M.owners(c.id), g0 = M.geo(c.id) || M.H(c.x, c.y), off = o.length > 1 ? OFF[o.indexOf(p) % 4] : [0, 0];
    squares.push({ p, i, c, x0: g0[0] + off[0], y0: g0[1] + off[1], t0: 1.85 + Math.min(.8, i * .045) }); }));
  return { u, bw, cols, cell, squares };
}
const sq = (g, G, x, y, col) => slab(g, x, y, G.bw - 2, G.u - 2, col);
/* one company's stack, its foot at (x, y) */
function stack(g, G, p, x, y, rot = 0, a = 1) { g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); for (let i = 0; i < p.powered; i++) { const [dx, dy] = G.cell(p, i); sq(g, G, dx + 1, dy + 1, p.col); } g.restore(); }
/* t < T_FALL: columns lift, cities show on the board, the board leaves, squares land in stacks; unpowered ones are hollow and fall through */
function intro(g, t, M, G) {
  const off = -H * E(t, 1.5, 2.2); paper(g);
  const floor = DRAW(seg(t, 1.6, 2.2)); g.fillStyle = INK; g.fillRect(60, FL - 1, 1060 * floor, 2);
  if (off > -H) { g.drawImage(M.photo, 0, off, W, H); g.fillStyle = INK; g.fillRect(0, H + off - 1, W, 3); }
  for (const s of G.squares) { const a = E(t, .9 + (s.i % 7) * .04, 1.15 + (s.i % 7) * .04); if (a <= 0) continue; const k = seg(t, s.t0, s.t0 + .62), x1 = slot(M, kOf(M, s.p));
    if (!s.c.powered) { const y = s.y0 + (H + 40 - s.y0) * DROP(k); g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(s.x0 - 6 * a, y - 6 * a, 12 * a, 12 * a); continue; }
    const [dx, dy] = G.cell(s.p, s.i), z = lerp(13 * a, G.u - 2, MECH(k)), zw = lerp(13 * a, G.bw - 2, MECH(k)), x = lerp(s.x0, x1 + dx + G.bw / 2, MECH(k)), y = lerp(s.y0, FL - 1 + dy + G.u / 2, DROP(k)) + (k >= 1 ? knock(t - s.t0 - .62, 2.2) : 0);
    slab(g, x - zw / 2, y - z / 2, zw, z, s.p.col); }
  names(g, M, seg(t, 2.6, 3.1));
  if (t < 1.4) columns(g, M, seg(t, .25, 1.15));
}
const names = (g, M, k, y = FL + 34) => M.strip.forEach((p, i) => { if (k > 0) rise(g, p.name, slot(M, i), y, k, { size: 24, align: 'center' }); });
const figure = (g, p, x, y, k, size = 64) => { if (k > 0) rise(g, p.powered, x, y, k, { size, align: 'center' }); };
const cash = (g, M, p, x, y, k) => { if (M.tie && M.tie.players.includes(p) && k > 0) rise(g, `€${p.money}`, x, y, k, { size: 22, font: FN, weight: 500, col: C.ink2, align: 'center' }); };

/* ---------- the winner's name, on the winner's colour ---------- */
export function crown(g, M, t, { drop = false } = {}) {
  const w = M.winner, k = w.ink; const words = M.headline.map(s => s.toUpperCase()), size = Math.min(250, ...words.map(s => fitSize(g, s, 1040, 250)));
  words.forEach((s, i) => { const y = 300 + i * size * .86, a = .12 + i * .14;
    if (!drop) return rise(g, s, W / 2, y, E(t, a, a + .55, x => x), { size, col: k, align: 'center' });
    let x = W / 2 - textW(g, s, { size }) / 2; [...s].forEach((c, j) => { const t0 = a + j * .07, f = seg(t, t0, t0 + .34); if (f > 0) text(g, c, x, y - (1 - DROP(f)) * 620 + knock(t - t0 - .34, 9), { size, col: k }); x += textW(g, c, { size }); }); });
  const n = Math.round(w.powered * E(t, .75, 1.45)), y = 300 + size * .86 + 180;
  if (t > .75) { const nw = textW(g, w.powered, { size: 150 }), lw = textW(g, 'cities powered', { size: 34, font: FT, weight: 600 }), x0 = W / 2 - (nw + 24 + lw) / 2; text(g, n, x0, y, { size: 150, col: k }); text(g, 'cities powered', x0 + nw + 24, y, { size: 34, font: FT, weight: 600, col: k }); }
  if (M.tie) text(g, `Level on ${M.tie.level}. Most cash wins: €${w.money}.`, W / 2, y + 56, { size: 26, font: FT, weight: 600, col: k, align: 'center', a: seg(t, 1.3, 1.6) });
}

/* ---------- highlights, from the game's own record ---------- */
export function highlights(M) {
  const top = (f) => M.players.map(p => ({ p, v: f(p) })).sort((a, b) => b.v.n - a.v.n)[0];
  const big = top(p => p.hist.reduce((m, v, r) => { const d = v - (p.hist[r - 1] || 0); return d > m.n ? { n: d, r: r + 1 } : m; }, { n: 0, r: 1 }));
  const inc = top(p => ({ n: p.earned })), fuel = top(p => ({ n: p.fuel }));
  let lead = null, changes = 0; for (let r = 0; r < M.round; r++) { const m = Math.max(...M.players.map(p => p.hist[r] || 0)), who = M.players.filter(p => (p.hist[r] || 0) === m); if (who.length === 1 && who[0] !== lead) { if (lead) changes++; lead = who[0]; } }
  return [{ label: 'Biggest build', value: `+${big.v.n}`, note: `${big.p.name}, round ${big.v.r}`, col: big.p.col },
    { label: 'Most income', value: `€${inc.v.n}`, note: inc.p.name, col: inc.p.col },
    { label: 'Most fuel bought', value: `${fuel.v.n}`, note: `${fuel.p.name}, units`, col: fuel.p.col },
    { label: 'Lead changes', value: `${changes}`, note: `in ${plural(M.round, 'round')}`, col: C.ink }];
}

/* ---------- the grid on the map ---------- */
export function gridMap(g, M, box, k, wide = 1) {
  const f = fit(M, box); g.save(); g.lineJoin = 'round';
  g.translate(0, 9); landPath(g, f, M.land); g.fillStyle = C.paper3; g.fill(); g.translate(0, -9); landPath(g, f, M.land); g.fillStyle = C.paper2; g.fill(); g.strokeStyle = INK; g.lineWidth = 2 * wide; g.stroke();
  const line = (a, b, q) => { const A = M.cities[a], B = M.cities[b]; if (!A || !B || q <= 0) return; const [x, y] = f(A.x, A.y), [u, v] = f(B.x, B.y); g.beginPath(); g.moveTo(x, y); g.lineTo(lerp(x, u, q), lerp(y, v, q)); g.stroke(); };
  for (const p of M.players) if (p !== M.winner) { g.strokeStyle = alpha(p.col, .55); g.lineWidth = 2 * wide; for (const [a, b] of p.links) line(a, b, seg(k, 0, .4)); }
  const w = M.winner, n = w.links.length || 1;
  g.strokeStyle = w.col; g.lineWidth = 7 * wide; w.links.forEach(([a, b], i) => line(a, b, seg(k, .25 + .5 * i / n, .25 + .5 * (i + 1.5) / n)));
  g.strokeStyle = w.col === C.yellow ? INK : C.yellow; g.lineWidth = 2.2 * wide; w.links.forEach(([a, b]) => line(a, b, seg(k, .75, 1)));
  for (const p of M.players) if (p !== w) for (const c of p.cities) { const [x, y] = f(c.x, c.y); g.fillStyle = p.col; g.fillRect(x - 3 * wide, y - 3 * wide, 6 * wide, 6 * wide); }
  w.cities.forEach((c, i) => { const q = seg(k, .25 + .5 * i / n, .35 + .5 * i / n); if (q <= 0) return; const [x, y] = f(c.x, c.y), z = 15 * wide * q; if (c.powered) { slab(g, x - z / 2, y - z / 2, z, z, w.col); g.strokeStyle = INK; g.lineWidth = 1.2 * wide; g.strokeRect(x - z / 2, y - z / 2, z, z); } else { g.fillStyle = C.paper; g.fillRect(x - z / 2, y - z / 2, z, z); g.strokeStyle = w.col; g.lineWidth = 2 * wide; g.strokeRect(x - z / 2, y - z / 2, z, z); } });
  g.restore();
}
export const statCell = (g, s, x, y, w, k) => { if (k <= 0) return; clip(g, x, y, w, 112, () => { const dy = (1 - MECH(k)) * 112; g.fillStyle = C.white; g.fillRect(x, y + dy, w - 10, 112); g.fillStyle = s.col; g.fillRect(x, y + dy, w - 10, 6); text(g, s.label, x + 12, y + 30 + dy, { size: 14, font: FT, weight: 600, col: C.grey }); text(g, s.value, x + 12, y + 76 + dy, { size: Math.min(40, fitSize(g, s.value, w - 34, 40)) }); text(g, s.note, x + 12, y + 99 + dy, { size: 14, font: FT, weight: 500, col: C.ink2 }); }); };
/* the end screen: the winner's colour draws back into a column, the map stands beside it */
function endCard(g, t, M) {
  const w = M.winner, ink = w.ink, pw = lerp(W, 430, E(t, 0, .7)); paper(g);
  gridMap(g, M, [480, 34, 650, 552], seg(t, .35, 2.2));
  g.fillStyle = w.col; g.fillRect(0, 0, pw, H);
  const a = E(t, .45, 1.0, x => x); if (a <= 0) return;
  const words = M.headline.map(s => s.toUpperCase()), size = Math.min(128, ...words.map(s => fitSize(g, s, 350, 128)));
  words.forEach((s, i) => rise(g, s, 40, 40 + size * .8 + i * size * .9, a, { size, col: ink }));
  const top = 56 + size * 1.75;
  rise(g, `${w.powered} cities powered in ${M.round} rounds`, 40, top + 14, a, { size: 20, font: FT, weight: 600, col: ink });
  if (M.tie) text(g, `Level on ${M.tie.level}: cash decided.`, 40, top + 40, { size: 17, font: FT, weight: 500, col: ink, a: seg(a, .6, 1) });
  const y0 = top + 64, rh = Math.min(58, (790 - y0) / M.n);
  M.ranking.forEach((p, i) => { const q = E(t, .8 + i * .08, 1.2 + i * .08); if (q <= 0) return; const y = y0 + i * rh; clip(g, 30, y, 380, rh, () => { const dy = (1 - q) * rh; g.fillStyle = ink; g.globalAlpha = .45; g.fillRect(40, y + dy, 350, 1.5); g.globalAlpha = 1;
    text(g, ORD[i], 40, y + 30 + dy, { size: 15, font: FN, weight: 500, col: ink }); g.fillStyle = p.col; g.fillRect(86, y + 13 + dy, 22, 22); g.strokeStyle = ink; g.lineWidth = 1.5; g.strokeRect(86, y + 13 + dy, 22, 22);
    text(g, p.name, 118, y + 32 + dy, { size: 24, col: ink }); text(g, p.powered, 300, y + 32 + dy, { size: 28, col: ink, align: 'right' }); text(g, `€${p.money}`, 390, y + 31 + dy, { size: 17, font: FN, weight: 500, col: ink, align: 'right' }); }); });
  highlights(M).forEach((s, i) => statCell(g, s, 470 + i * 170, 614, 170, seg(t, 1.3 + i * .12, 1.8 + i * .12)));
}

/* ---------- the poster: the end screen's drawing on a tall sheet ---------- */
export function drawPoster(g, M) {
  const w = M.winner; g.fillStyle = C.paper; g.fillRect(0, 0, 1200, 1600); g.fillStyle = w.col; g.fillRect(0, 0, 1200, 430);
  const words = M.headline.join(' ').toUpperCase(); text(g, words, 70, 250, { size: fitSize(g, words, 1060, 220), col: w.ink });
  text(g, `${w.powered} cities powered · ${M.mapName} · ${M.round} rounds`, 74, 350, { size: 38, font: FT, weight: 600, col: w.ink });
  gridMap(g, M, [90, 480, 1020, 640], 1, 1.6);
  highlights(M).forEach((s, i) => statCell(g, s, 75 + i * 265, 1160, 265, 1));
  M.ranking.forEach((p, i) => { const y = 1310 + i * 40; g.fillStyle = p.col; g.fillRect(75, y - 22, 24, 24); text(g, `${ORD[i]}  ${p.name}`, 118, y, { size: 28 }); text(g, `${p.powered} powered`, 700, y, { size: 24, font: FT, weight: 500, align: 'right' }); text(g, `€${p.money}`, 860, y, { size: 22, font: FN, weight: 500, align: 'right' }); });
  text(g, 'GRID MASTER', 1125, 1560, { size: 30, align: 'right', track: 8 });
}
export async function poster(M, btn) {
  const was = btn.textContent; btn.disabled = true;
  try { const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 1600; drawPoster(cv.getContext('2d'), M);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png')), name = `grid-master-${M.map}-${M.round}-rounds.png`, file = new File([blob], name, { type: 'image/png' });
    if (navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'Grid Master' }).catch(() => {});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    btn.textContent = 'Poster saved'; } catch { btn.textContent = 'Could not save'; }
  setTimeout(() => { btn.textContent = was; btn.disabled = false; }, 2200);
}

/* ---------- shell contract ---------- */
function option({ id, name, line, cols, wMax, bar, notes, compare, flood }) {
  const build = (M) => {
    const G = geometry(M, cols, wMax, bar), cmp = compare(M, G), TR = T_FALL + cmp.dur, TC = TR + 3.0, dur = TC + 2.8;
    const draw = (g, t) => {
      if (t < T_FALL) return intro(g, t, M, G);
      if (t >= TC) return endCard(g, t - TC, M);
      paper(g); cmp.draw(g, Math.min(t - T_FALL, cmp.dur));
      if (t >= TR) { const u = t - TR; flood(g, E(u, 0, .6), M, cmp, G); if (u > .45) crown(g, M, u - .45, { drop: id === 'springs' }); }
    };
    const marks = [{ t: 0, name: 'The colours lift', short: 'Lift' }, { t: 1.2, name: 'The board slides away', short: 'Board' }, { t: T_FALL, name: cmp.title, short: cmp.short }, { t: TR, name: 'The winner', short: 'Winner' }, { t: TC, name: 'Grid and highlights', short: 'Grid' }]
      .map((m, i, a) => ({ ...m, shot: i + 1 < a.length ? a[i + 1].t - .05 : dur }));
    return { dur, marks, draw, stills: [T_FALL - .05, TR - .05, TR + 2.9, dur], hero: T_FALL + cmp.dur * .7 };
  };
  return { id, name, line, build, poster, last, notes: { ...notes, opening: 'The opening drew one line; here that line is the floor the whole game lands on, and the end screen gives the map back with the winner’s grid drawn on it.', standings: 'On the end screen: rank, cities powered and cash, four highlights from the game’s own record, the grid on the map, and “Save as poster”.' },
    notice: sheets.notice, actions: () => ({ x: 470, y: 748, ink: C.ink, btnInk: C.paper, bg: C.paper }), stills: (M) => build(M).stills, hero: (M, run) => run.hero };
}

/* A: two at a time on a beam; the heavier stays for the next challenger */
const WAIT = 210;
const beam = option({ id: 'weighoff', name: 'Weigh-off', line: 'Duel by duel on one beam: the heavier stack stays for the next challenger.', cols: 3, wMax: 108,
  notes: { thesis: 'Balance, tightened: the stacks meet on one beam two at a time. The heavier stays, so tension builds towards the last duel.', reveal: 'The beam hits its stop and the winner’s colour bursts out from the point of contact.', transition: 'The colour columns of the last round lift, the board slides off and each city drops into its company’s stack.' },
  compare(M, G) {
    const S = M.strip, D = 2.1, PV = [590, 500], L = 320, TM = .17, duels = [];
    let champ = S[0]; for (let w = 1; w < S.length; w++) { const ch = S[w], win = champ.rank < ch.rank ? champ : ch; duels.push({ a: champ, b: ch, win }); champ = win; }
    const dur = duels.length * D + .5;
    const draw = (g, t) => {
      g.fillStyle = INK; g.fillRect(60, FL - 1, 1060, 2);
      const i = Math.min(duels.length - 1, Math.floor(t / D)), d = duels[i], u = t - i * D, final = i === duels.length - 1, side = d.win === d.a ? -1 : 1;
      const tip = E(u, .65, 1.2, DROP) + (u > 1.2 ? knock(u - 1.2, .09, 5) : 0), th = side * TM * tip;
      g.fillStyle = C.red; g.beginPath(); g.moveTo(PV[0] - 70, FL); g.lineTo(PV[0], PV[1]); g.lineTo(PV[0], FL); g.fill(); g.fillStyle = mix(C.red, '#000000', .22); g.beginPath(); g.moveTo(PV[0] + 70, FL); g.lineTo(PV[0], PV[1]); g.lineTo(PV[0], FL); g.fill();
      g.save(); g.translate(...PV); g.rotate(th); slab(g, -L - 80, -6, 2 * (L + 80), 12, '#46443F'); g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.restore();
      const pan = (sx) => [PV[0] + sx * L * Math.cos(th), PV[1] + sx * L * Math.sin(th) - 6];
      const onBeam = []; for (const [p, sx] of [[d.a, -1], [d.b, 1]]) {
        const home = [slot(M, kOf(M, p)), i ? WAIT : FL - 1], up = [home[0], WAIT], stays = p === d.a && i > 0, go = stays ? 1 : E(u, 0, .6), back = !final && p !== d.win ? E(u, 1.65, 2.05) : 0, from = stays ? pan(1) : home;
        /* the champion slides from the right pan to the left when it moves over */
        const to = pan(sx), m = stays ? E(u, 0, .6) : go, x = lerp(lerp(stays && i > 0 && duels[i - 1].win === duels[i - 1].b ? pan(1)[0] : stays ? to[0] : from[0], to[0], m), up[0], back), y = lerp(lerp(stays ? to[1] : from[1], to[1], m) - Math.sin(Math.PI * (stays ? 0 : m)) * 90, up[1], back);
        onBeam.push(p); soft(g, x - G.u * G.cols / 2, y - 4, G.u * G.cols, 7, .25); stack(g, G, p, x, y, th * go * (1 - back));
        figure(g, p, pan(sx)[0], FL + 120, u > 1.2 ? E(u, 1.2, 1.5) : 0); if (d.a.powered === d.b.powered && u > 1.3) rise(g, `€${p.money}`, pan(sx)[0], FL + 150, E(u, 1.3, 1.6), { size: 22, font: FN, weight: 500, col: C.ink2, align: 'center' });
        rise(g, p.name, pan(sx)[0], FL + 46, 1, { size: 26, align: 'center' }); }
      /* the others wait, pale, at their places */
      S.forEach((p) => { if (onBeam.includes(p)) return; const x = slot(M, kOf(M, p)), y = i ? WAIT : lerp(FL - 1, WAIT, E(u, 0, .6)), done = duels.slice(0, i).some(q => (q.a === p || q.b === p) && q.win !== p); g.save(); g.globalAlpha = i ? .28 : lerp(1, .28, E(u, 0, .6)); stack(g, G, p, x, y, 0, 1); text(g, done ? `${p.name} ${p.powered}` : p.name, x, y + 28, { size: 17, align: 'center' }); g.restore(); });
    };
    return { dur, draw, title: 'Weighing', short: 'Weigh', from: () => [PV[0] + (duels.at(-1).win === duels.at(-1).a ? -1 : 1) * L, PV[1]] };
  },
  flood(g, k, M, cmp) { if (k <= 0) return; const [x, y] = cmp.from(); g.fillStyle = M.winner.col; g.fillRect(lerp(x, 0, k), lerp(y, 0, k), W * k, H * k); } });

/* B: an ink line climbs; a stack is done when the line passes its top; the last one left keeps rising */
const tally = option({ id: 'tally', name: 'Tally', line: 'One ink line climbs the stacks city by city. Each stops at its number, until one is left.', cols: 1, wMax: 118, bar: 104,
  notes: { thesis: 'The count itself is the drama: one line climbs, and company after company runs out under it.', reveal: 'The last stack’s colour widens until it is the whole stage.', transition: 'The colour columns lift, the board slides off and the cities stack one above the other.' },
  compare(M, G) {
    const max = Math.max(...M.players.map(p => p.powered)), second = M.ranking[1]?.powered ?? 0;
    /* steady up to the second place, then each further city takes longer: the wait is the reveal */
    const at = [0]; for (let c = 1; c <= max; c++) at[c] = at[c - 1] + (c <= second ? Math.max(.14, 2.6 / Math.max(1, second)) : .34);
    const dur = at[max] + 1.3;
    const draw = (g, t) => {
      g.fillStyle = INK; g.fillRect(60, FL - 1, 1060, 2);
      let n = 0; while (n < max && t >= at[n + 1]) n++;
      const lv = n >= max ? max : n + seg(t, at[n], at[n + 1]);
      M.strip.forEach((p, k) => { const x = slot(M, k), out = lv >= p.powered && p.powered < max;
        for (let i = 0; i < p.powered; i++) { const [dx, dy] = G.cell(p, i), counted = i < n; sq(g, G, x + dx + 1, FL - 1 + dy + 1 + (counted ? knock(t - at[i + 1], 2) : 0), counted ? p.col : mix(p.col, C.paper, .72)); }
        if (out || (n >= max && p.powered === max)) figure(g, p, x, FL - p.powered * G.u - 18, E(t, at[p.powered] || 0, (at[p.powered] || 0) + .3), out ? 44 : 64);
        cash(g, M, p, x, FL + 62, E(t, at[max], at[max] + .4)); });
      names(g, M, 1);
      if (t < at[max] + .2) { const y = FL - lv * G.u; g.fillStyle = INK; g.fillRect(60, y - 2, 1060, 3); text(g, n, 1166, y + 12, { size: 34, align: 'right' }); }
    };
    return { dur, draw, title: 'The count', short: 'Count' };
  },
  flood(g, k, M, cmp, G) { if (k <= 0) return; const x = slot(M, kOf(M, M.winner)), half = G.bw / 2, y = lerp(FL - M.winner.powered * G.u, 0, k); g.fillStyle = M.winner.col; g.fillRect(lerp(x - half, 0, k), y, lerp(half * 2, W, k), lerp(FL - y, H, k)); } });

/* C: every stack stands on its own spring; all are let go together and the heaviest sinks furthest */
const springs = option({ id: 'springs', name: 'Spring scales', line: 'Every company on its own spring, let go at once: the heaviest sinks to the stop.', cols: 3, wMax: 120,
  notes: { thesis: 'No duels, no counting: everyone is weighed in the same instant and physics gives the ranking. Spring and settle make the order readable before any figure.', reveal: 'The winner’s plate strikes the stop, its colour rises like a shutter and the name drops in letter by letter.', transition: 'The colour columns lift, the board slides off and the cities land on each company’s plate.' },
  compare(M, G) {
    const max = Math.max(...M.players.map(p => p.powered)) || 1, DEEP = 130, TOP = 500;
    const drop = (p, t) => { const s = t - .8; if (s <= 0) return 0; const target = DEEP * Math.pow(p.powered / max, 2.2); return target * (1 - Math.exp(-3.2 * s) * Math.cos(7.5 * s)); };
    const dur = 4.4;
    const draw = (g, t) => {
      const lift = E(t, 0, .7); g.fillStyle = INK; g.fillRect(60, FL - 1, 1060, 2);
      const hit = t > 1.25; g.fillStyle = hit ? C.yellow : C.stone; g.fillRect(60, FL - 8, 1060 * DRAW(seg(t, .2, .8)), 6);
      M.strip.forEach((p, k) => { const x = slot(M, k), y = lerp(FL - 1, TOP, lift) + drop(p, t), wd = G.u * G.cols + 24;
        g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); const coil = FL - 8 - (y + 12); g.moveTo(x, y + 12); for (let j = 1; j <= 8; j++) g.lineTo(x + (j % 2 ? 14 : -14), y + 12 + coil * (j - .5) / 8); g.lineTo(x, FL - 8); g.stroke();
        slab(g, x - wd / 2, y, wd, 12, '#46443F'); stack(g, G, p, x, y);
        const q = E(t, 2.0, 2.4); if (q > 0) rise(g, p.powered, x, FL + 100, q, { size: p === M.winner ? 72 : 48, align: 'center' }); cash(g, M, p, x, FL + 132, E(t, 2.6, 3)); });
      names(g, M, 1);
    };
    return { dur, draw, title: 'Weighed at once', short: 'Weigh' };
  },
  flood(g, k, M) { if (k <= 0) return; g.fillStyle = M.winner.col; g.fillRect(0, H * (1 - k), W, H * k); g.fillStyle = INK; g.fillRect(0, H * (1 - k) - 4, W, 4); } });

export default [beam, tally, springs];
