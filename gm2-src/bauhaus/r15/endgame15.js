/* GM2 round 14 — Endgame Design Studio. Five endgame concepts on one deterministic timeline: every concept builds its SVG once
   and draws any moment t with at(t), so Play, Replay, Skip and the scrubber are the same call. Production endgame is untouched.
   Victory rule (unchanged): most cities powered in the last round; tie → most cash; then most cities. */
import { DE } from '../../studio/data-de.js';
import { CO_BH } from './tokens.js';

const NS = 'http://www.w3.org/2000/svg';
const S = (tag, a = {}, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
const cl = (k) => k < 0 ? 0 : k > 1 ? 1 : k, seg = (t, a, b) => cl((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
const eo = (k) => 1 - (1 - k) ** 3, ei = (k) => k * k * k, eio = (k) => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
const back = (k) => { const c = 1.5; return k <= 0 ? 0 : 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const f1 = (v) => (+v).toFixed(1), op = (e, v) => e.setAttribute('opacity', cl(v).toFixed(3));
const hash = (...xs) => { let h = 2166136261; for (const x of xs) for (const ch of String(x)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const hex2 = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex2(a), B = hex2(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], cl(k)))).join(',')})`; };

/* palette: the game's paper and ink, the storyboard's Last Pulse colours */
const P = { paper: '#EEEDE8', paper2: '#E3E0D7', paper3: '#D5D1C6', stone: '#B3AD9F', grey: '#6A665F', ink: '#161616', ink2: '#3A3936', red: '#D7301F', yellow: '#F1BE00', blue: '#1E4D9F', white: '#FFFFFF' };
const LP = { iv: '#F6F1E6', ink: '#111111', red: '#D43C2E', blue: '#2E4F85', yel: '#F2B530' };
const FD = "Futura, 'Futura PT', 'Century Gothic', 'Avenir Next', sans-serif", FT = "Barlow, 'Avenir Next', sans-serif", FN = "'IBM Plex Mono', 'SF Mono', monospace";

/* ---------- words ---------- */
const WORDS = {
  en: { win: 'WINNER', victory: 'VICTORY', rank: 'Rank', company: 'Company', powered: 'Cities powered', cash: 'Cash', cities: 'Cities', plants: 'Power plants', km: 'Network', regions: 'Regions', auctions: 'Auctions won',
    final: 'FINAL RESULT', round: 'Round', tieN: (n) => `Tie on ${n} cities powered: cash decides`, clearN: (d) => `Clear win by ${d} ${d === 1 ? 'city' : 'cities'}`, tieF: (n) => `TIE ${n}=${n} CASH DECIDES`, clearF: (d) => `CLEAR WIN BY ${d}`,
    proof: 'Final proof', printed: 'Printed after the last round', stamp: 'WINNER', poweredS: 'powered', rule: 'Most cities powered in the last round wins. Tie: most cash, then most cities.',
    classic: { kohle: 'Brown', eco: 'Green', petro: 'Blue', atom: 'Yellow', netz: 'Red', recy: 'Orange' }, unitKm: 'km' },
  de: { win: 'SIEGER', victory: 'SIEG', rank: 'Rang', company: 'Gesellschaft', powered: 'Versorgte Städte', cash: 'Geld', cities: 'Städte', plants: 'Kraftwerke', km: 'Netz', regions: 'Regionen', auctions: 'Auktionen gewonnen',
    final: 'ENDSTAND', round: 'Runde', tieN: (n) => `Gleichstand bei ${n} versorgten Städten: das Geld entscheidet`, clearN: (d) => `Klarer Sieg mit ${d} ${d === 1 ? 'Stadt' : 'Städten'} Vorsprung`, tieF: (n) => `${n}=${n} GELD ENTSCHEIDET`, clearF: (d) => `KLARER SIEG MIT ${d}`,
    proof: 'Letzter Abzug', printed: 'Gedruckt nach der letzten Runde', stamp: 'SIEGER', poweredS: 'versorgt', rule: 'Wer in der letzten Runde die meisten Städte versorgt, gewinnt. Gleichstand: mehr Geld, dann mehr Städte.',
    classic: { kohle: 'Braun', eco: 'Grün', petro: 'Blau', atom: 'Gelb', netz: 'Rot', recy: 'Orange' }, unitKm: 'km' },
};

/* ---------- board geometry ---------- */
const CXY = Object.fromEntries(DE.cities.map(c => [c.id, [c.x, c.y]]));
const CREG = Object.fromEntries(DE.cities.map(c => [c.id, c.reg]));
const MAIN = DE.land.slice().sort((a, b) => b.length - a.length)[0];
const ADJ = {}; DE.edges.forEach(([a, b, c]) => { (ADJ[a] ??= []).push([b, c]); (ADJ[b] ??= []).push([a, c]); });
const dist = (a, b) => Math.hypot(CXY[a][0] - CXY[b][0], CXY[a][1] - CXY[b][1]);

/* ---------- six-player final data ---------- */
const SCN = {
  clear: [['netz', 15, 15, 43, ['uranium', 'eco', 'oil'], 7], ['petro', 15, 14, 61, ['oil', 'oil', 'eco'], 6], ['eco', 13, 13, 22, ['eco', 'eco', 'garbage'], 8], ['atom', 13, 13, 80, ['uranium', 'coal', 'eco'], 5], ['kohle', 12, 11, 12, ['coal', 'coal', 'hybrid'], 6], ['recy', 10, 9, 35, ['garbage', 'garbage', 'oil'], 5]],
  tie: [['petro', 15, 14, 52, ['oil', 'uranium', 'eco'], 6], ['netz', 15, 14, 38, ['uranium', 'eco', 'oil'], 7], ['eco', 13, 13, 22, ['eco', 'eco', 'garbage'], 8], ['atom', 13, 12, 80, ['uranium', 'coal', 'eco'], 5], ['kohle', 12, 11, 12, ['coal', 'coal', 'hybrid'], 6], ['recy', 10, 9, 35, ['garbage', 'garbage', 'oil'], 5]],
};
export function makeData(scn = 'clear', mode = 'founders', lang = 'en') {
  const W = WORDS[lang]; const players = SCN[scn].map(([co, cities, powered, money, plants, auctions], i) => ({ i, co, cities, powered, money, plants, auctions,
    name: mode === 'classic' ? W.classic[co] : CO_BH[co].name, ini: CO_BH[co].ini, col: CO_BH[co].col, ink: CO_BH[co].ink, mark: CO_BH[co].mark, net: [], edges: [] }));
  /* networks: start cities spread apart, then each company grows by its cheapest free link, round-robin, up to 3 companies per city */
  const starts = [DE.cities.find(c => c.id === 'kiel') ? 'kiel' : DE.cities[0].id]; while (starts.length < players.length) { let best = null, bd = -1; for (const c of DE.cities) { const d = Math.min(...starts.map(s => dist(s, c.id))); if (d > bd) { bd = d; best = c.id; } } starts.push(best); }
  const owners = {}; players.forEach((p, k) => { p.net.push(starts[k]); (owners[starts[k]] ??= []).push(p.i); });
  for (let g = 0; g < 40; g++) { let moved = false; for (const p of players) { if (p.net.length >= p.cities) continue; let best = null;
    for (const a of p.net) for (const [b, c] of ADJ[a] || []) { if (p.net.includes(b) || (owners[b] || []).length >= 3) continue; const sc = c + hash(p.co, a, b) * 4; if (!best || sc < best.sc) best = { a, b, sc }; }
    if (best) { p.net.push(best.b); p.edges.push([best.a, best.b]); (owners[best.b] ??= []).push(p.i); moved = true; } } if (!moved) break; }
  players.forEach(p => { p.km = Math.round(p.edges.reduce((s, [a, b]) => s + dist(a, b), 0) * .92 / 10) * 10; p.regs = new Set(p.net.map(c => CREG[c])).size; });
  const rank = players.slice().sort((a, b) => b.powered - a.powered || b.money - a.money || b.cities - a.cities);
  const exps = [1.7, .75, 1.05, .6, 1.25, .9]; const R = 13; rank.forEach((p, r) => { p.rank = r + 1; p.hist = Array.from({ length: R }, (_, k) => Math.round(p.powered * Math.pow((k + 1) / R, exps[r]))); });
  const tie = rank[0].powered === rank[1].powered;
  return { players, rank, owners, tie, margin: rank[0].powered - rank[1].powered, R, W, lang, mode, win: rank[0], date: new Date().toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB') };
}
/* self-check of the victory rule (runs once per load, cheap) */
{ const d = makeData('tie'); console.assert(d.win.co === 'petro' && d.tie, 'tie goes to cash'); const c = makeData('clear'); console.assert(c.win.co === 'netz' && !c.tie, 'clear winner'); }

/* ---------- shared drawing ---------- */
function fit(box) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of MAIN) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const k = Math.min(box.w / (x1 - x0), box.h / (y1 - y0)); const ox = box.x + (box.w - (x1 - x0) * k) / 2 - x0 * k, oy = box.y + (box.h - (y1 - y0) * k) / 2 - y0 * k;
  return { k, P: (x, y) => [ox + x * k, oy + y * k], cx: ox + (x0 + x1) / 2 * k, cy: oy + (y0 + y1) / 2 * k }; }
const pathOf = (poly, F) => 'M' + poly.map(([x, y]) => F.P(x, y).map(f1).join(' ')).join('L') + 'Z';
/* the final board as the game leaves it: land, every link, each company's network, cities */
function board(p, box, D) { const F = fit(box), g = S('g', {}, p); const w = Math.max(3, F.k * 5.2);
  const land = DE.land.map(poly => S('path', { d: pathOf(poly, F), fill: P.paper2, stroke: P.ink2, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, g));
  const base = DE.edges.map(([a, b]) => { const A = F.P(...CXY[a]), B = F.P(...CXY[b]); return S('line', { x1: f1(A[0]), y1: f1(A[1]), x2: f1(B[0]), y2: f1(B[1]), stroke: P.stone, 'stroke-width': 1.4 }, g); });
  const share = {}; D.players.forEach(pl => pl.edges.forEach(([a, b]) => (share[[a, b].sort().join('|')] ??= []).push(pl)));
  const own = []; for (const [key, list] of Object.entries(share)) { const [a, b] = key.split('|'); const A = F.P(...CXY[a]), B = F.P(...CXY[b]); const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
    list.forEach((pl, j) => { const o = (j - (list.length - 1) / 2) * w * 1.15; own.push({ pl, el: S('line', { x1: f1(A[0] + nx * o), y1: f1(A[1] + ny * o), x2: f1(B[0] + nx * o), y2: f1(B[1] + ny * o), stroke: pl.col, 'stroke-width': f1(w), 'stroke-linecap': 'square' }, g) }); }); }
  const cities = {}; DE.cities.forEach(c => { const [x, y] = F.P(c.x, c.y); const n = (D.owners[c.id] || []).length; const s = Math.max(7, F.k * 11) + n * 2;
    cities[c.id] = { x, y, el: S('rect', { x: f1(x - s / 2), y: f1(y - s / 2), width: f1(s), height: f1(s), fill: n ? P.ink : P.paper, stroke: P.ink, 'stroke-width': 1.5 }, g) }; });
  return { g, F, land, base, own, cities, w };
}
const T = (p, x, y, str, o = {}) => { const e = S('text', { x: f1(x), y: f1(y), 'font-family': o.f || FD, 'font-size': f1(o.s || 24), 'font-weight': o.w || 700, fill: o.c || P.ink, 'text-anchor': o.a || 'start', ...(o.ls ? { 'letter-spacing': o.ls } : {}), ...(o.attr || {}) }, p); e.textContent = str; return e; };
const fitS = (str, maxW, maxS, k = .62) => Math.min(maxS, maxW / Math.max(1, String(str).length * k));
const eur = (v) => `€${Math.round(v)}`;
/* company mark: Founders show initials, Classic a glyph in the company colour, like the game */
function mark(p, x, y, s, pl, mode) { const g = S('g', { transform: `translate(${f1(x)} ${f1(y)})` }, p); S('rect', { x: -s / 2, y: -s / 2, width: s, height: s, fill: pl.col }, g);
  if (mode === 'founders') T(g, 0, s * .17, pl.ini, { s: s * .44, c: pl.ink, a: 'middle' });
  else { const r = s * .22, k = pl.ink; ({ square: () => S('rect', { x: -r, y: -r, width: 2 * r, height: 2 * r, fill: k }, g), circle: () => S('circle', { r, fill: k }, g), semi: () => S('path', { d: `M${-r} ${r * .4}A${r} ${r} 0 0 1 ${r} ${r * .4}Z`, fill: k }, g),
    diamond: () => S('path', { d: `M0 ${-r * 1.2}L${r * 1.2} 0L0 ${r * 1.2}L${-r * 1.2} 0Z`, fill: k }, g), cross: () => S('path', { d: `M${-r} ${-r * .3}H${r}V${r * .3}H${-r}ZM${-r * .3} ${-r}H${r * .3}V${r}H${-r * .3}Z`, fill: k }, g), triangle: () => S('path', { d: `M0 ${-r}L${r} ${r * .8}H${-r}Z`, fill: k }, g) }[pl.mark] || (() => 0))(); }
  return g; }

/* ======================================================================================================
   01 PRESS PROOF — the board flattens into a sheet; four ink passes print the result; a big rubber stamp lands
   ====================================================================================================== */
function press(sv, C) { const { W, H, po, D } = C, Wd = D.W; const dur = 11.6;
  S('rect', { width: W, height: H, fill: P.paper }, sv);
  const sh = po ? H * .54 : H * .8, sw = sh * (po ? .74 : .72), sx = po ? (W - sw) / 2 : W * .36 - sw / 2, sy = po ? H * .04 : H * .045;
  /* tickets go behind the sheet so they slide out from under it */
  const tk = []; const tW = po ? (W - 60) / 2 - 10 : W * .27, tH = po ? H * .085 : Math.min(H * .12, (sh - 50) / 6);
  D.rank.forEach((pl, i) => { const fx = po ? 30 + (i % 2) * (tW + 20) : sx + sw + 36, fy = po ? sy + sh + 30 + Math.floor(i / 2) * (tH + 14) : sy + 10 + i * (tH + 10);
    const g = S('g', {}, sv); const win = i === 0; S('rect', { width: tW, height: tH, fill: win ? P.red : P.white, stroke: P.ink, 'stroke-width': 2 }, g);
    for (let k = 0; k < 6; k++) S('circle', { cx: 0, cy: tH * (k + .5) / 6, r: 4, fill: P.paper }, g);
    T(g, 22, tH * .68, String(pl.rank), { s: tH * .56, c: win ? P.white : P.ink, f: FN });
    mark(g, tH * .95 + 10, tH / 2, tH * .42, pl, D.mode); T(g, tH * 1.3 + 16, tH * .44, pl.name, { s: fitS(pl.name, tW - tH * 1.4 - 30, tH * .26), c: win ? P.white : P.ink });
    T(g, tH * 1.3 + 16, tH * .78, `${pl.powered} ${Wd.poweredS} · ${eur(pl.money)}`, { s: fitS(`${pl.powered} ${Wd.poweredS} · ${eur(pl.money)}`, tW - tH * 1.3 - 30, tH * .2, .62), f: FN, w: 600, c: win ? P.white : P.ink2 });
    tk.push({ g, fx, fy, hx: po ? fx : sx + sw - tW - 10, hy: po ? sy + sh - tH - 10 : fy }); });
  const shadow = S('rect', { x: sx + 12, y: sy + 12, width: sw, height: sh, fill: P.ink }, sv); const sheetG = S('g', {}, sv);
  const sheet = S('rect', { x: sx, y: sy, width: sw, height: sh, fill: '#FBF9F3' }, sheetG);
  const B = board(sv, po ? { x: 20, y: H * .1, w: W - 40, h: H * .5 } : { x: W * .2, y: H * .04, w: W * .6, h: H * .92 }, D);
  const ghostBox = { x: sx + sw * .1, y: sy + sh * .06, w: sw * .8, h: sh * .5 };
  /* the poster, one layer per ink, each revealed by the roller */
  const L = {}, clips = {}; const defs = S('defs', {}, sv);
  ['y', 'r', 'b', 'k'].forEach(k => { const cp = S('clipPath', { id: `pp-${k}${C.uid}` }, defs); clips[k] = S('rect', { x: sx, y: sy - 20, width: 0, height: sh + 40 }, cp); L[k] = S('g', { 'clip-path': `url(#pp-${k}${C.uid})` }, sheetG); });
  const X = (u) => sx + u * sw, Y = (v) => sy + v * sh, win = D.win;
  S('rect', { x: X(.52), y: Y(.05), width: sw * .43, height: sh * .3, fill: P.yellow }, L.y); S('rect', { x: X(.05), y: Y(.6), width: sw * .9, height: sh * .015, fill: P.yellow }, L.y);
  S('circle', { cx: X(.36), cy: Y(.27), r: sw * .25, fill: P.red }, L.r);
  const maxP = D.rank[0].powered; D.rank.forEach((pl, i) => S('rect', { x: X(.05), y: Y(.65 + i * .045), width: sw * .5 * pl.powered / maxP, height: sh * .028, fill: i ? P.blue : P.ink }, L.b));
  S('rect', { x: X(.86), y: Y(.05), width: sw * .09, height: sh * .5, fill: P.blue }, L.b);
  T(L.k, X(.05), Y(.075), Wd.win, { s: sh * .028, ls: '.3em', f: FT }); T(L.k, X(.36), Y(.27) + sw * .09, String(win.powered), { s: sw * .26, c: P.white, a: 'middle', f: FN });
  T(L.k, X(.05), Y(.555), win.name.toUpperCase(), { s: fitS(win.name, sw * .9, sh * .085, .68) });
  D.rank.forEach((pl, i) => T(L.k, X(.58), Y(.672 + i * .045), `${pl.rank} ${pl.name}  ${pl.powered} · ${eur(pl.money)}`, { s: sh * .021, f: FN, w: 600 }));
  T(L.k, X(.05), Y(.96), `${D.date} · ${D.players.length} · ${D.tie ? Wd.tieN(win.powered) : Wd.clearN(D.margin)}`, { s: sh * .017, f: FT, w: 600, c: P.ink2 });
  const roller = S('g', {}, sv); S('rect', { x: -9, y: sy - 24, width: 18, height: sh + 48, fill: P.ink }, roller); const rInk = S('rect', { x: -4, y: sy - 18, width: 8, height: sh + 36, fill: P.yellow }, roller);
  /* the stamp */
  const st = S('g', {}, sv), stx = X(.66), sty = Y(.43), stw = sw * .5, sth = sh * .13;
  const stIn = S('g', { transform: `translate(${f1(stx)} ${f1(sty)}) rotate(-11)` }, st);
  S('rect', { x: -stw / 2, y: -sth / 2, width: stw, height: sth, fill: 'none', stroke: P.red, 'stroke-width': sh * .011 }, stIn); S('rect', { x: -stw / 2 + 9, y: -sth / 2 + 9, width: stw - 18, height: sth - 18, fill: 'none', stroke: P.red, 'stroke-width': 2.5 }, stIn);
  T(stIn, 0, sth * .12, Wd.stamp, { s: fitS(Wd.stamp, stw * .78, sth * .4, .8), c: P.red, a: 'middle', ls: '.12em' }); T(stIn, 0, sth * .38, D.date, { s: sth * .13, c: P.red, a: 'middle', f: FN });
  const spread = S('rect', { x: -stw / 2, y: -sth / 2, width: stw, height: sth, fill: 'none', stroke: P.red, 'stroke-width': 2, transform: `translate(${f1(stx)} ${f1(sty)}) rotate(-11)` }, sv);
  const at = (t) => { const kF = eio(seg(t, .8, 2)); /* board → sheet */
    const bF = B.F, tx = lerp(0, (ghostBox.x + ghostBox.w / 2) - bF.cx, kF), ty = lerp(0, (ghostBox.y + ghostBox.h / 2) - bF.cy, kF), sc = lerp(1, Math.min(ghostBox.w / (bF.k * 610), ghostBox.h / (bF.k * 760)), kF);
    B.g.setAttribute('transform', `translate(${f1(bF.cx + tx)} ${f1(bF.cy + ty)}) scale(${sc.toFixed(3)}) translate(${f1(-bF.cx)} ${f1(-bF.cy)})`); op(B.g, lerp(1, .16, seg(t, 1.6, 2.2)));
    op(sheet, kF); op(shadow, kF); /* shake on impact */
    const imp = seg(t, 8.2, 8.8), sk = t > 8.2 ? Math.sin((t - 8.2) * 70) * (1 - imp) * 12 : 0; sheetG.setAttribute('transform', `translate(${f1(sk)} ${f1(-sk * .4)})`); shadow.setAttribute('transform', `translate(${f1(sk * .5)} 0)`);
    const passes = [['y', 2.2, P.yellow], ['r', 3.5, P.red], ['b', 4.8, P.blue], ['k', 6.1, P.ink]]; let rx = -100, ink = P.yellow;
    passes.forEach(([k, a, c], j) => { const pr = eio(seg(t, a, a + 1.15)); clips[k].setAttribute('width', f1(sw * pr)); const mis = (1 - eo(seg(t, a + .9, a + 1.6))) * 5 * (j % 2 ? -1 : 1); L[k].setAttribute('transform', `translate(${f1(mis)} ${f1(mis * .6)})`); if (t >= a - .1 && t <= a + 1.25) { rx = sx + sw * pr; ink = c; } });
    roller.setAttribute('transform', `translate(${f1(rx)} 0)`); op(roller, rx > 0 ? 1 : 0); rInk.setAttribute('fill', ink);
    const kd = seg(t, 7.6, 8.2); const s2 = lerp(2.7, 1, ei(kd)); st.setAttribute('transform', `translate(${f1(stx)} ${f1(sty - (1 - ei(kd)) * 220)}) scale(${s2.toFixed(3)}) translate(${f1(-stx)} ${f1(-sty)})`); op(st, t < 7.6 ? 0 : kd < 1 ? .35 + .65 * kd : 1);
    const ks = seg(t, 8.2, 8.75); spread.setAttribute('transform', `translate(${f1(stx)} ${f1(sty)}) rotate(-11) scale(${(1 + ks * .14).toFixed(3)})`); op(spread, ks > 0 && ks < 1 ? (1 - ks) * .8 : 0);
    tk.forEach((o, i) => { const k = eo(seg(t, 9 + i * .14, 9.7 + i * .14)); o.g.setAttribute('transform', `translate(${f1(lerp(o.hx, o.fx, k))} ${f1(lerp(o.hy, o.fy, k))})`); op(o.g, k > 0 ? 1 : 0); }); };
  return { dur, endAt: 10.4, at };
}

/* ======================================================================================================
   02 TERRITORY — the map turns into tiles; each tile flips to the company that holds the nearest city; a pen tallies the powered cities
   ====================================================================================================== */
function territory(sv, C) { const { W, H, po, D } = C, Wd = D.W; const dur = 12.4;
  S('rect', { width: W, height: H, fill: P.paper }, sv);
  const mbox = po ? { x: 30, y: H * .04, w: W - 60, h: H * .42 } : { x: W * .03, y: H * .05, w: W * .46, h: H * .9 };
  const B = board(sv, mbox, D), F = B.F;
  /* hex tiles over the land, each owned by the first builder of its nearest city */
  const inside = (x, y) => { let c = false; for (let i = 0, j = MAIN.length - 1; i < MAIN.length; j = i++) { const [xi, yi] = MAIN[i], [xj, yj] = MAIN[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const r = 17, hw = Math.sqrt(3) * r, tiles = []; const tg = S('g', {}, sv);
  for (let row = 0, y = 0; y < 900; row++, y += r * 1.5) for (let x = (row % 2) * hw / 2; x < 720; x += hw) { if (!inside(x, y)) continue;
    let best = null, bd = 1e9; for (const c of DE.cities) { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; best = c.id; } }
    const ow = (D.owners[best] || [])[0], pl = ow != null ? D.players[ow] : null; const [sx, sy] = F.P(x, y), rr = r * F.k * .94;
    const pts = Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 6 + k * Math.PI / 3; return `${f1(sx + rr * Math.cos(a))},${f1(sy + rr * Math.sin(a))}`; }).join(' ');
    const sh = S('polygon', { points: pts, fill: P.ink, transform: 'translate(3 4)', opacity: 0 }, tg); const e = S('polygon', { points: pts, fill: P.paper3, stroke: P.paper, 'stroke-width': 1.2 }, tg);
    tiles.push({ e, sh, sx, sy, pl, ft: 2 + (sy - mbox.y) / mbox.h * 2.4 + hash(x, y) * .4 }); }
  /* the ledger */
  const lx = po ? 40 : W * .54, ly = po ? H * .52 : H * .2, rowH = po ? H * .055 : H * .1, markH = rowH * .52;
  const title = T(sv, lx, ly - rowH * .7, '', { s: po ? 40 : 52 }); const sub = T(sv, lx, ly - rowH * .7 + (po ? 34 : 40), D.tie ? Wd.tieN(D.win.powered) : Wd.clearN(D.margin), { s: po ? 18 : 20, f: FT, w: 600, c: P.ink2 }); op(sub, 0);
  const rows = D.rank.map((pl, i) => { const y = ly + i * rowH; const g = S('g', {}, sv); const ul = S('rect', { x: lx, y: y + rowH * .78, width: po ? W - 80 : W * .42, height: 5, fill: P.red }, g); const ul2 = S('rect', { x: lx, y: y + rowH * .78 + 9, width: po ? W - 80 : W * .42, height: 5, fill: P.red }, g);
    mark(g, lx + markH / 2, y + rowH * .42, markH, pl, D.mode); T(g, lx + markH + 14, y + rowH * .5, pl.name, { s: fitS(pl.name, (po ? 270 : W * .19) - markH - 30, rowH * .26) });
    const tx0 = lx + (po ? 270 : W * .19), ms = []; const mh = markH * .95, gw = mh * 1.15;
    for (let j = 0; j < pl.powered; j++) { const grp = Math.floor(j / 5), k = j % 5, gx = tx0 + grp * (gw + 14); const L2 = k < 4 ? [gx + k * gw / 4.2, y + rowH * .18, gx + k * gw / 4.2 + 2, y + rowH * .18 + mh] : [gx - 6, y + rowH * .18 + mh * .8, gx + gw * .78, y + rowH * .18 + mh * .18];
      const len = Math.hypot(L2[2] - L2[0], L2[3] - L2[1]); ms.push({ e: S('line', { x1: f1(L2[0]), y1: f1(L2[1]), x2: f1(L2[2]), y2: f1(L2[3]), stroke: P.ink, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': f1(len), 'stroke-dashoffset': f1(len) }, g), len }); }
    const cash = T(g, po ? W - 40 : W * .96, y + rowH * .5, '', { s: rowH * .24, f: FN, a: 'end', w: 600 });
    return { pl, g, ms, cash, ul, ul2 }; });
  const tied = D.rank.filter(p => p.powered === D.win.powered);
  const at = (t) => { const kB = seg(t, .8, 1.6); B.own.forEach(o => op(o.el, 1 - kB)); B.base.forEach(e => op(e, 1 - kB)); Object.values(B.cities).forEach(c => op(c.el, 1 - kB)); B.land.forEach(e => op(e, 1 - kB * .9));
    tiles.forEach(o => { const ka = back(seg(t, 1 + hash(o.sx) * .5, 1.5 + hash(o.sx) * .5)); const kf = seg(t, o.ft, o.ft + .36); const sy = kf > 0 && kf < 1 ? Math.abs(Math.cos(Math.PI * kf)) : 1;
      const lift = o.pl === D.win ? eo(seg(t, 10, 10.6)) : 0, dim = o.pl && o.pl !== D.win ? seg(t, 10, 10.6) : 0;
      const fill = kf > .5 && o.pl ? mix(o.pl.col, P.paper2, dim * .75) : P.paper3; o.e.setAttribute('fill', fill);
      o.e.setAttribute('transform', `translate(${f1(o.sx)} ${f1(o.sy - lift * 5)}) scale(${(ka).toFixed(3)} ${(ka * sy).toFixed(3)}) translate(${f1(-o.sx)} ${f1(-o.sy)})`); op(o.e, ka > 0 ? 1 : 0); op(o.sh, lift); });
    rows.forEach((R, i) => { op(R.g, eo(seg(t, 4.6 + i * .08, 5.2 + i * .08)));
      R.ms.forEach((m, j) => { const a = 5.4 + j * .19; m.e.setAttribute('stroke-dashoffset', f1(m.len * (1 - eo(seg(t, a, a + .16))))); });
      const showCash = D.tie ? tied.includes(R.pl) : true; const kc = D.tie ? eo(seg(t, 8.8, 9.7)) : seg(t, 9, 9.3); R.cash.textContent = showCash || t > 10 ? eur(R.pl.money * (D.tie && tied.includes(R.pl) ? kc : 1)) : ''; op(R.cash, D.tie && !tied.includes(R.pl) ? seg(t, 10, 10.4) * .5 : kc);
      const win = R.pl === D.win; R.ul.setAttribute('width', f1((po ? W - 80 : W * .42) * (win ? eo(seg(t, 9.8, 10.2)) : 0))); R.ul2.setAttribute('width', f1((po ? W - 80 : W * .42) * (win ? eo(seg(t, 10, 10.4)) : 0)));
      if (!win) op(R.g, eo(seg(t, 4.6 + i * .08, 5.2 + i * .08)) * (1 - .55 * seg(t, 10, 10.5))); });
    const str = `${Wd.win} · ${D.win.name.toUpperCase()}`; title.textContent = str.slice(0, Math.round(str.length * seg(t, 10.2, 11.2))); op(sub, seg(t, 11, 11.4)); };
  return { dur, endAt: 11.4, at };
}

/* ======================================================================================================
   03 FINISH LINE — the city track becomes a race: tokens run round by round to their powered cities; a photo finish settles a tie
   ====================================================================================================== */
function finish(sv, C) { const { W, H, po, D } = C, Wd = D.W; const dur = 11.4, maxV = 16;
  S('rect', { width: W, height: H, fill: P.paper }, sv);
  const B = board(sv, po ? { x: 20, y: H * .08, w: W - 40, h: H * .6 } : { x: W * .2, y: H * .04, w: W * .6, h: H * .92 }, D);
  const x0 = po ? W * .2 : W * .2, x1 = po ? W * .92 : W * .93, y0 = po ? H * .26 : H * .27, lh = po ? H * .075 : H * .1; const X = (v) => x0 + (x1 - x0) * v / maxV;
  const track = S('g', {}, sv); const lanes = D.rank.map((pl, i) => { const y = y0 + i * lh; const bg = S('rect', { x: x0 - 12, y, width: x1 - x0 + 24, height: lh - 6, fill: P.paper2 }, track);
    const ln = S('line', { x1: x0, y1: y + lh / 2 - 3, x2: x1, y2: y + lh / 2 - 3, stroke: P.stone, 'stroke-width': 2, 'stroke-dasharray': `${x1 - x0}`, 'stroke-dashoffset': `${x1 - x0}` }, track);
    const lbl = S('g', {}, track); mark(lbl, po ? x0 - lh * .5 : W * .035, y + lh / 2 - 3, lh * .5, pl, D.mode); if (!po) T(lbl, W * .035 + lh * .4, y + lh / 2 + 5, pl.name, { s: fitS(pl.name, W * .2 - W * .035 - lh * .4 - 30, lh * .26) });
    return { pl, bg, ln, lbl, y }; });
  const ticks = S('g', {}, track); for (let v = 0; v <= maxV; v++) { S('line', { x1: X(v), y1: y0 - 14, x2: X(v), y2: y0 - (v % 5 ? 4 : -2), stroke: P.ink, 'stroke-width': v % 5 ? 1.5 : 3 }, ticks); if (v % (po ? 4 : 2) === 0) T(ticks, X(v), y0 - 22, String(v), { s: po ? 20 : 18, f: FN, a: 'middle', w: 600 }); }
  const rnd = T(sv, po ? 40 : W * .035, po ? H * .16 : H * .14, '', { s: po ? 64 : 72, f: FN }); const rl = T(sv, po ? 40 : W * .035, po ? H * .16 - 70 : H * .14 - 78, Wd.round.toUpperCase(), { s: po ? 18 : 20, f: FT, ls: '.25em' });
  const toks = lanes.map(L => { const g = S('g', {}, sv); const trail = [0, 1, 2].map(k => S('rect', { x: 0, y: -lh * .18 + k * lh * .16, width: 0, height: 4, fill: L.pl.col }, g)); mark(g, 0, 0, lh * .62, L.pl, D.mode); return { L, g, trail }; });
  const fin = S('rect', { x: X(D.win.powered) - 4, y: y0 - 30, width: 8, height: 0, fill: P.red }, sv);
  /* photo finish */
  const pf = S('g', {}, sv); const pfw = po ? W - 80 : W * .44, pfh = po ? H * .13 : y0 - H * .07, pfx = po ? 40 : W * .52, pfy = po ? H * .73 : H * .03;
  S('rect', { x: pfx, y: pfy, width: pfw, height: pfh, fill: P.ink }, pf); T(pf, pfx + 24, pfy + 40, D.tie ? Wd.tieN(D.win.powered) : Wd.clearN(D.margin), { s: fitS(D.tie ? Wd.tieN(1) : Wd.clearN(1), pfw - 48, 22, .5), c: P.paper, f: FT, w: 600 });
  const tied = D.rank.filter(p => p.powered === D.win.powered); const pfc = (D.tie ? tied : [D.rank[0], D.rank[1]]).map((pl, k) => { const g = S('g', {}, pf); const yy = pfy + pfh * (.45 + k * .3);
    mark(g, pfx + 50, yy, pfh * .2, pl, D.mode); const v = T(g, pfx + pfw - 24, yy + 10, '', { s: pfh * .17, f: FN, c: P.paper, a: 'end' }); const bar = S('rect', { x: pfx + 80, y: yy - 4, width: 0, height: 8, fill: pl === D.win ? P.red : P.stone }, g); return { pl, v, bar }; });
  const big = T(sv, po ? 40 : W * .035, po ? H * .16 : H * .14, '', { s: fitS(`${Wd.win} ${D.win.name}`, po ? W - 80 : W * .45, po ? 50 : 60, .7) });
  const at = (t) => { const kB = eio(seg(t, .8, 1.8)); B.g.setAttribute('transform', `translate(${f1(-kB * W * .5)} 0)`); op(B.g, 1 - kB);
    lanes.forEach((L, i) => { const k = eo(seg(t, 1.2 + i * .07, 2 + i * .07)); L.ln.setAttribute('stroke-dashoffset', f1((x1 - x0) * (1 - k))); op(L.bg, k); op(L.lbl, k); }); op(ticks, seg(t, 1.4, 2)); op(rnd, seg(t, 1.8, 2.1) * (1 - seg(t, 9.3, 9.6))); op(rl, seg(t, 1.8, 2.1) * (1 - seg(t, 9.3, 9.6)));
    const fr = seg(t, 2, 7.4) * (D.R - 1), r0 = Math.floor(fr), r1 = Math.min(D.R - 1, r0 + 1), kk = eio(fr - r0); rnd.textContent = String(Math.min(D.R, Math.round(fr) + 1)).padStart(2, '0');
    let lead = null; const vs = toks.map(o => { const h = o.L.pl.hist; const v = t < 2 ? 0 : lerp(h[r0], h[r1], kk); const vel = t > 2 && t < 7.4 ? Math.abs(h[r1] - h[r0]) * (1 - Math.abs(kk - .5) * 2) : 0; return { o, v, vel }; });
    const tb = D.tie ? seg(t, 8, 9.2) : 0; vs.forEach(({ o, v, vel }) => { const nudge = o.L.pl === D.win ? eo(tb) * .45 : 0; o.g.setAttribute('transform', `translate(${f1(X(v + nudge))} ${f1(o.L.y + lh / 2 - 3)})`); op(o.g, seg(t, 1.6, 2));
      o.trail.forEach((tr, k) => { set(tr, { x: f1(-lh * .35 - vel * (24 + k * 10)), width: f1(vel * (24 + k * 10)) }); op(tr, vel > .05 ? .8 - k * .2 : 0); }); if (!lead || v > lead.v) lead = { v, o }; });
    lanes.forEach(L => { const w = L.pl === D.win, k = seg(t, 9.4, 10); L.bg.setAttribute('fill', w ? mix(P.paper2, P.red, k) : P.paper2); op(L.bg, w ? 1 : 1 - .5 * k); op(L.lbl, 1 - (w ? 0 : .5 * k)); });
    toks.forEach(o => { if (o.L.pl !== D.win) o.g.setAttribute('opacity', (seg(t, 1.6, 2) * (1 - .6 * seg(t, 9.4, 10))).toFixed(3)); });
    set(fin, { height: f1(eo(seg(t, 7.4, 8)) * (lh * 6 + 30)) });
    op(pf, seg(t, 7.9, 8.3) * (1 - seg(t, 10.2, 10.6) * (po ? 0 : 0))); pfc.forEach(c => { const k = D.tie ? eo(seg(t, 8.2, 9.2)) : eo(seg(t, 8.2, 8.8)); const val = D.tie ? c.pl.money : c.pl.powered; c.v.textContent = D.tie ? eur(val * k) : String(Math.round(val * k)); c.bar.setAttribute('width', f1((pfw - 220) * k * val / (D.tie ? Math.max(...pfc.map(x => x.pl.money)) : D.win.powered))); });
    const str = `${Wd.win} ${D.win.name.toUpperCase()}`; big.textContent = str.slice(0, Math.round(str.length * seg(t, 9.6, 10.4))); };
  return { dur, endAt: 10.5, at };
}

/* ======================================================================================================
   04 THE LAST PULSE — storyboard: one pulse from the winner's first city runs through the network, waves leave the map,
   the board becomes a constructivist composition, the winner's bar rises highest, then ranking, statistics and a skyline under a red sun
   ====================================================================================================== */
function lastPulse(sv, C) { const { W, H, po, D } = C, Wd = D.W; const s = .48, b = (x) => x * s, dur = b(30); /* round 15 (user): under 15 s, the same storyboard at 0.48 speed */
  S('rect', { width: W, height: H, fill: LP.iv }, sv); const dark = S('rect', { width: W, height: H, fill: LP.ink }, sv);
  const box = po ? { x: 30, y: H * .1, w: W - 60, h: H * .5 } : { x: W * .2, y: H * .04, w: W * .6, h: H * .92 }; const B = board(sv, box, D), F = B.F;
  const win = D.win, origin = win.net[0];
  /* Dijkstra over every link, by length, from the origin */
  const dd = Object.fromEntries(DE.cities.map(c => [c.id, Infinity])); dd[origin] = 0; const done = new Set();
  while (done.size < DE.cities.length) { let u = null; for (const c of DE.cities) if (!done.has(c.id) && (u == null || dd[c.id] < dd[u])) u = c.id; if (dd[u] === Infinity) break; done.add(u); for (const [v] of ADJ[u] || []) dd[v] = Math.min(dd[v], dd[u] + dist(u, v)); }
  const maxD = Math.max(...Object.values(dd).filter(Number.isFinite)); const winE = new Set(win.edges.map(e => e.slice().sort().join('|')));
  const lit = DE.edges.map(([a, b2]) => { const [n, f] = dd[a] <= dd[b2] ? [a, b2] : [b2, a]; const A = F.P(...CXY[n]), Bp = F.P(...CXY[f]); const len = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]);
    const w = winE.has([a, b2].sort().join('|')); return { el: S('line', { x1: f1(A[0]), y1: f1(A[1]), x2: f1(Bp[0]), y2: f1(Bp[1]), stroke: w ? LP.red : LP.yel, 'stroke-width': w ? B.w * 1.1 : 3, 'stroke-linecap': 'round', 'stroke-dasharray': f1(len + 1), 'stroke-dashoffset': f1(len + 1) }, B.g), len, d0: dd[n], d1: dd[f] }; });
  const cityLit = DE.cities.map(c => { const { x, y } = B.cities[c.id]; return { el: S('circle', { cx: f1(x), cy: f1(y), r: 0, fill: LP.iv }, B.g), d: dd[c.id], x, y }; });
  const [ox, oy] = [B.cities[origin].x, B.cities[origin].y]; const oDot = S('circle', { cx: ox, cy: oy, r: 0, fill: LP.iv }, sv); const oRing = S('circle', { cx: ox, cy: oy, r: 0, fill: 'none', stroke: LP.iv, 'stroke-width': 3 }, sv);
  const rings = Array.from({ length: 6 }, (_, i) => S('circle', { cx: ox, cy: oy, r: 0, fill: 'none', stroke: i % 3 === 1 ? LP.red : i % 3 === 2 ? LP.blue : LP.iv, 'stroke-width': i % 2 ? 2 : 5 }, sv));
  /* composition */
  const cx = po ? W * .5 : W * .27, cy = po ? H * .2 : H * .45, R0 = po ? W * .3 : H * .3; const comp = S('g', {}, sv);
  const sun = S('circle', { cx, cy, r: R0, fill: LP.red }, comp);
  const arc = (r, a0, a1, col, w) => { const p = S('path', { d: `M${f1(cx + r * Math.cos(a0))} ${f1(cy + r * Math.sin(a0))}A${f1(r)} ${f1(r)} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${f1(cx + r * Math.cos(a1))} ${f1(cy + r * Math.sin(a1))}`, fill: 'none', stroke: col, 'stroke-width': w, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, comp); return p; };
  const arcs = [arc(R0 * 1.2, -2.7, -.4, LP.iv, R0 * .09), arc(R0 * 1.4, .7, 2.9, LP.blue, R0 * .16), arc(R0 * .62, 3.4, 5.6, LP.iv, 6), arc(R0 * 1.6, 2.1, 3.3, LP.yel, 4)];
  const dots = [[1.1, -.6, .1, LP.iv], [-1.05, .75, .07, LP.blue], [.55, 1.15, .045, LP.yel]].map(([u, v, r, c]) => S('circle', { cx: cx + u * R0, cy: cy + v * R0, r: 0, fill: c, 'data-r': r * R0 }, comp));
  const maxP = win.powered, bw = po ? W * .085 : W * .034, gap = po ? W * .04 : W * .016, bx0 = po ? (W - (6 * bw + 5 * gap)) / 2 : W * .06, by = po ? H * .37 : H * .9, uh = (po ? H * .17 : H * .5) / maxP;
  const bars = [5, 3, 1, 0, 2, 4].map(r => D.rank[r]).map((pl, i) => { const x = bx0 + i * (bw + gap); const r = S('rect', { x: f1(x), y: by, width: f1(bw), height: 0, fill: LP.iv }, comp); const cap = S('rect', { x: f1(x), y: by, width: f1(bw), height: pl === win ? 16 : 6, fill: pl === win ? LP.red : pl.col }, comp); const n = T(comp, x + bw / 2, by + 30, String(pl.powered), { s: po ? 22 : 20, f: FN, c: LP.iv, a: 'middle' }); return { pl, r, cap, n, h: pl.powered * uh }; });
  /* title */
  const rx = po ? 40 : W * .53, colW = po ? W - 80 : W * .43; const ty = po ? H * .435 : H * .14;
  const titleG = S('g', {}, sv); const tW = T(titleG, rx, ty, Wd.win, { s: po ? 26 : 30, c: LP.iv, f: FT, ls: '.5em', w: 600 }); const nmS = fitS(win.name, colW, po ? 88 : 104, .8);
  const nmClip = S('clipPath', { id: `lpn${C.uid}` }, S('defs', {}, sv)); const nmR = S('rect', { x: rx, y: ty, width: 0, height: nmS * 1.3 }, nmClip);
  const nm = T(titleG, rx, ty + nmS * 1.08, win.name.toUpperCase(), { s: nmS, c: LP.iv, ls: '.06em', attr: { 'clip-path': `url(#lpn${C.uid})` } }); const ul = S('rect', { x: rx, y: ty + nmS * 1.28, width: 0, height: po ? 8 : 10, fill: LP.red }, titleG);
  const sumY = ty + nmS * 1.28 + (po ? 52 : 58); const sumT = `${win.powered} ${Wd.powered[0].toLowerCase() + Wd.powered.slice(1).replace(/Cities|Powered/g, m => m.toLowerCase())} · ${eur(win.money)} · ${D.tie ? Wd.tieN(win.powered) : Wd.clearN(D.margin)}`; const sum = T(titleG, rx, sumY, sumT, { s: fitS(sumT, colW, po ? 22 : 24, .5), c: LP.iv, f: FT, w: 600 });
  /* ranking table */
  const tY = po ? H * .53 : H * .4, rh = po ? H * .032 : H * .058; const tbl = S('g', {}, sv); const cols = po ? [0, .1, .62, .86] : [0, .09, .6, .85];
  const hd = S('g', {}, tbl); [Wd.rank, Wd.company, Wd.powered, Wd.cash].forEach((h, k) => T(hd, rx + colW * cols[k] + (k > 1 ? colW * .12 : 0), tY, h.toUpperCase(), { s: po ? 15 : 16, c: LP.yel, f: FT, w: 600, ls: '.1em', a: k > 1 ? 'end' : 'start' }));
  const trs = D.rank.map((pl, i) => { const g = S('g', {}, tbl); const y = tY + (i + 1) * rh; S('rect', { x: rx, y: y - rh * .7, width: colW, height: 1, fill: '#3a3a3a' }, g);
    T(g, rx, y, String(pl.rank), { s: rh * .46, f: FN, c: i ? LP.iv : LP.red }); mark(g, rx + colW * cols[1] + rh * .2, y - rh * .17, rh * .42, pl, D.mode);
    T(g, rx + colW * cols[1] + rh * .55, y, pl.name, { s: fitS(pl.name, colW * .45, rh * .44), c: LP.iv }); T(g, rx + colW * cols[2] + colW * .12, y, String(pl.powered), { s: rh * .46, f: FN, c: LP.iv, a: 'end' }); T(g, rx + colW * cols[3] + colW * .12, y, eur(pl.money), { s: rh * .46, f: FN, c: LP.iv, a: 'end' }); return g; });
  /* statistics */
  const sY = po ? H * .78 : H * .83, sW = colW / 5; const stats = [['city', win.powered, Wd.powered], ['coin', win.money, Wd.cash], ['plant', win.plants.length, Wd.plants], ['net', win.km, `${Wd.km} ${Wd.unitKm}`], ['reg', win.regs, Wd.regions]];
  const icon = (g, k, x, y, z) => { const c = LP.iv; ({ city: () => S('path', { d: `M${x - z} ${y + z}V${y - z * .1}L${x} ${y - z}L${x + z} ${y - z * .1}V${y + z}Z`, fill: c }, g), coin: () => { S('circle', { cx: x, cy: y, r: z, fill: LP.yel }, g); T(g, x, y + z * .36, '€', { s: z * 1.1, c: LP.ink, a: 'middle' }); },
    plant: () => S('path', { d: `M${x - z} ${y + z}V${y}L${x - z * .4} ${y + z * .35}V${y}L${x + z * .2} ${y + z * .35}V${y - z}H${x + z * .65}V${y + z}Z`, fill: c }, g), net: () => { S('line', { x1: x - z, y1: y + z * .6, x2: x + z, y2: y - z * .6, stroke: LP.red, 'stroke-width': 5 }, g); S('circle', { cx: x - z, cy: y + z * .6, r: z * .32, fill: c }, g); S('circle', { cx: x + z, cy: y - z * .6, r: z * .32, fill: c }, g); },
    reg: () => S('polygon', { points: Array.from({ length: 6 }, (_, i) => `${f1(x + z * Math.cos(i * Math.PI / 3))},${f1(y + z * Math.sin(i * Math.PI / 3))}`).join(' '), fill: LP.blue, stroke: c, 'stroke-width': 3 }, g) })[k](); };
  const sts = stats.map(([k, v, l], i) => { const g = S('g', {}, sv); const x = rx + sW * i + sW * .1; const z = po ? 26 : 26; const ig = S('g', {}, g); icon(ig, k, x + z, sY, z); const n = T(g, x, sY + z + (po ? 46 : 48), '', { s: po ? 38 : 44, f: FN, c: LP.iv }); T(g, x, sY + z + (po ? 72 : 76), l, { s: po ? 16 : 17, f: FT, c: LP.iv, w: 600 }); return { g, ig, n, v: k === 'coin' ? (x2) => eur(x2) : (x2) => String(Math.round(x2)), val: v, x: x + z, y: sY }; });
  /* skyline under a red sun */
  const base = po ? H * .97 : H * .94; const skc = S('clipPath', { id: `lps${C.uid}` }, S('defs', {}, sv)); S('rect', { x: 0, y: 0, width: W, height: base }, skc); const skyAll = S('g', {}, sv); const sky = S('g', { 'clip-path': `url(#lps${C.uid})` }, skyAll); const sk = []; const N = po ? 9 : 15; const tower = (x, w, h) => `M${f1(x - w / 2)} ${base}C${f1(x - w * .28)} ${f1(base - h * .55)} ${f1(x - w * .28)} ${f1(base - h * .7)} ${f1(x - w * .36)} ${f1(base - h)}H${f1(x + w * .36)}C${f1(x + w * .28)} ${f1(base - h * .7)} ${f1(x + w * .28)} ${f1(base - h * .55)} ${f1(x + w / 2)} ${base}Z`;
  for (let i = 0; i < N; i++) { const x = W * (i + .5) / N + (hash(i, 'x') - .5) * W / N * .4, kind = ['tower', 'stack', 'hall', 'tower', 'tank', 'pylon'][i % 6], h = (po ? H * .15 : H * .2) * (.6 + hash(i) * .7), w = (po ? W * .14 : W * .07) * (.7 + hash(i, 'w') * .5);
    const g = S('g', {}, sky); const col = i % 4 === 1 ? LP.blue : i % 5 === 2 ? '#2a2a2a' : LP.iv;
    if (kind === 'tower') S('path', { d: tower(x, w, h), fill: col }, g); else if (kind === 'stack') { S('rect', { x: f1(x - w * .12), y: f1(base - h * 1.3), width: f1(w * .24), height: f1(h * 1.3), fill: col }, g); S('rect', { x: f1(x - w * .12), y: f1(base - h * 1.2), width: f1(w * .24), height: f1(h * .07), fill: LP.red }, g); }
    else if (kind === 'hall') S('path', { d: `M${f1(x - w * .6)} ${base}V${f1(base - h * .45)}L${f1(x - w * .2)} ${f1(base - h * .6)}V${f1(base - h * .45)}L${f1(x + w * .2)} ${f1(base - h * .6)}V${f1(base - h * .45)}L${f1(x + w * .6)} ${f1(base - h * .6)}V${base}Z`, fill: col }, g);
    else if (kind === 'tank') { S('rect', { x: f1(x - w * .4), y: f1(base - h * .4), width: f1(w * .8), height: f1(h * .4), fill: col }, g); S('ellipse', { cx: f1(x), cy: f1(base - h * .4), rx: f1(w * .4), ry: f1(h * .06), fill: col }, g); }
    else S('path', { d: `M${f1(x - w * .3)} ${base}L${f1(x)} ${f1(base - h * 1.2)}L${f1(x + w * .3)} ${base}M${f1(x - w * .4)} ${f1(base - h * .8)}H${f1(x + w * .4)}`, fill: 'none', stroke: col, 'stroke-width': 4 }, g);
    sk.push({ g, h: h * 1.4, d: hash(i, 'd') }); }
  const ground = S('rect', { x: 0, y: base, width: W, height: H - base, fill: LP.iv }, skyAll);
  const at = (t) => { const k0 = eio(seg(t, 0, b(1))); op(dark, k0);
    B.land.forEach(e => { e.setAttribute('fill', mix(P.paper2, '#1E1E1E', k0)); e.setAttribute('stroke', mix(P.ink2, '#4A4A4A', k0)); }); B.base.forEach(e => e.setAttribute('stroke', mix(P.stone, '#3A3A3A', k0))); B.own.forEach(o => op(o.el, 1 - .7 * k0));
    const breathe = seg(t, b(1), b(1.4)); Object.values(B.cities).forEach((c, i) => { c.el.setAttribute('fill', mix(P.ink, '#8C8C8C', k0)); c.el.setAttribute('stroke', mix(P.ink, '#8C8C8C', k0)); const sc = 1 + breathe * .22 * Math.sin((t - b(1)) * 4 + i * .7) * (1 - seg(t, b(5), b(6))); c.el.setAttribute('transform', `translate(${f1(c.x)} ${f1(c.y)}) scale(${sc.toFixed(3)}) translate(${f1(-c.x)} ${f1(-c.y)})`); });
    /* the last pulse */
    const kp = seg(t, b(3), b(3.6)); oDot.setAttribute('r', f1(back(kp) * 12 + (t > b(3.6) ? Math.sin((t - b(3.6)) * 9) * 2 * (1 - seg(t, b(5), b(5.4))) : 0))); op(oDot, kp > 0 ? 1 - seg(t, b(10), b(11)) : 0);
    const kr = seg(t, b(3.6), b(5)); oRing.setAttribute('r', f1(eo(kr) * 140)); op(oRing, kr > 0 && kr < 1 ? 1 - kr : 0);
    const front = seg(t, b(5), b(8)) * maxD * 1.02; lit.forEach(l => { const k = cl((front - l.d0) / Math.max(1, l.d1 - l.d0 || l.len)); l.el.setAttribute('stroke-dashoffset', f1((l.len + 1) * (1 - k))); });
    const glow = seg(t, b(8), b(8.6)); cityLit.forEach(c => { const k = eo(cl((front - c.d) / 30)); c.el.setAttribute('r', f1(k * (4 + 2 * glow))); });
    rings.forEach((r, i) => { const a = b(8) + i * b(.32), ph = seg(t, a, a + b(1.8)); r.setAttribute('r', f1(lerp(10, Math.hypot(W, H), eo(ph)))); op(r, ph > 0 && ph < 1 ? (1 - ph) * .9 : 0); });
    /* transformation */
    const kT = eio(seg(t, b(10), b(12))); B.g.setAttribute('transform', `translate(${f1(F.cx)} ${f1(F.cy)}) scale(${(1 - .45 * kT).toFixed(3)}) translate(${f1(-F.cx)} ${f1(-F.cy)})`); op(B.g, 1 - kT);
    const kS = eio(seg(t, b(23), b(24.4))); const sunK = back(seg(t, b(10.3), b(11.6)));
    const scx = lerp(cx, po ? W * .5 : W * .27, kS), scy = lerp(cy, po ? H * .62 : H * .62, kS); set(sun, { cx: f1(scx), cy: f1(scy), r: f1(R0 * sunK * lerp(1, po ? 1.15 : .85, kS)) });
    arcs.forEach((a, i) => { a.setAttribute('stroke-dashoffset', f1(1 - eo(seg(t, b(10.4) + i * b(.25), b(11.6) + i * b(.25))))); op(a, 1 - kS); });
    dots.forEach((d, i) => { d.setAttribute('r', f1(+d.getAttribute('data-r') * back(seg(t, b(11.2) + i * b(.15), b(11.8) + i * b(.15))))); op(d, 1 - kS); });
    bars.forEach((o, i) => { const k = eo(seg(t, b(12) + i * b(.14), b(13.3) + i * b(.14))) * (o.pl === win ? 1 + .06 * Math.sin(Math.PI * seg(t, b(13.3), b(13.9))) : 1); const h = o.h * k; set(o.r, { y: f1(by - h), height: f1(h) }); set(o.cap, { y: f1(by - h - (o.pl === win ? 16 : 6)) }); op(o.cap, k > 0 ? 1 : 0); op(o.n, seg(t, b(13.4), b(13.8)) * (1 - kS)); op(o.r, 1 - kS); op(o.cap, (k > 0 ? 1 : 0) * (1 - kS)); });
    /* winner */
    const kW = seg(t, b(14), b(14.8)); op(tW, kW); tW.setAttribute('letter-spacing', `${(.9 - .4 * eo(kW)).toFixed(2)}em`);
    nmR.setAttribute('width', f1(colW * eio(seg(t, b(14.3), b(15.3))))); ul.setAttribute('width', f1(Math.min(colW, nmS * win.name.length * .66) * eo(seg(t, b(15.1), b(15.9))))); op(sum, seg(t, b(24.4), b(25.2)));
    op(hd, seg(t, b(16), b(16.4)) * (1 - kS)); trs.forEach((g, i) => { const k = eo(seg(t, b(16.3) + i * b(.45), b(16.9) + i * b(.45))); g.setAttribute('transform', `translate(${f1((1 - k) * 40)} 0)`); op(g, k * (1 - kS)); });
    sts.forEach((o, i) => { const k = seg(t, b(20) + i * b(.35), b(20.7) + i * b(.35)); const z = back(k); o.ig.setAttribute('transform', `translate(${f1(o.x)} ${f1(o.y)}) scale(${z.toFixed(3)}) translate(${f1(-o.x)} ${f1(-o.y)})`); o.n.textContent = k > 0 ? o.v(o.val * eo(seg(t, b(20.2) + i * b(.35), b(21.6) + i * b(.35)))) : ''; op(o.g, (k > 0 ? 1 : 0) * (1 - kS)); });
    sk.forEach(o => { const k = eo(seg(t, b(23.6) + o.d * b(1.4), b(24.8) + o.d * b(1.4))); o.g.setAttribute('transform', `translate(0 ${f1((1 - k) * o.h)})`); }); op(ground, seg(t, b(23.4), b(23.8)));
    if (po) titleG.setAttribute('transform', `translate(0 ${f1(-kS * (ty - H * .14))})`); };
  return { dur, endAt: b(26.2), at };
}

/* ======================================================================================================
   05 SPLIT-FLAP — the board shutters into a black departure board; every result flips into place character by character
   ====================================================================================================== */
function flap(sv, C) { const { W, H, po, D } = C, Wd = D.W; const dur = 11.4;
  S('rect', { width: W, height: H, fill: P.paper }, sv); const B = board(sv, po ? { x: 20, y: H * .08, w: W - 40, h: H * .6 } : { x: W * .2, y: H * .04, w: W * .6, h: H * .92 }, D);
  const NS2 = 12, slats = Array.from({ length: NS2 }, (_, i) => S('rect', { x: 0, y: f1(H * i / NS2), width: W, height: f1(H / NS2 + 1), fill: '#151515' }, sv));
  const short = { kohle: 'KOHLE ST.', eco: 'ECOSTAR', petro: 'PETRONORD', atom: 'ATOMIX', netz: 'NETZBAU', recy: 'RECYCLA' };
  const nmL = po ? 9 : 13; const name = (pl) => (D.mode === 'founders' && po ? short[pl.co] : pl.name.toUpperCase()).slice(0, nmL).padEnd(nmL);
  const cols = po ? 1 + 1 + nmL + 1 + 2 : 1 + 1 + nmL + 1 + 2 + 1 + 4; const cw = Math.min((W * (po ? .92 : .9)) / cols, po ? 1e9 : (H - 210) / (8.6 * 1.42 + 1)), ch = cw * 1.42, gx = (W - cw * cols) / 2;
  const line = (pl) => po ? `${pl.rank} ${name(pl)} ${String(pl.powered).padStart(2)}` : `${pl.rank} ${name(pl)} ${String(pl.powered).padStart(2)} ${('€' + pl.money).padStart(4)}`;
  const head2 = (D.tie ? Wd.tieF(D.win.powered) : Wd.clearF(D.margin)).toUpperCase(); const head1a = Wd.final, head1b = `${Wd.win} ${D.win.name.toUpperCase()}`.length <= cols ? `${Wd.win} ${D.win.name.toUpperCase()}` : D.win.name.toUpperCase();
  const rowsTxt = [head1a, head2, ...D.rank.map(line)].map(s2 => s2.slice(0, cols).padEnd(cols)); const nR = rowsTxt.length; const gy = po ? H * .14 : (H - 110 - (nR + .6) * (ch + 10)) / 2 + 24;
  const rowY = (r) => gy + r * (ch + 10) + (r >= 2 ? ch * .6 : 0);
  const lab = S('g', {}, sv); if (!po) [[2, Wd.rank], [2 + 2, Wd.company], [cols - 7, Wd.powered], [cols - 4, Wd.cash]].forEach(([c, s2]) => T(lab, gx + c * cw, rowY(2) - 14, s2.toUpperCase(), { s: 13, c: '#9a968c', f: FT, w: 600, ls: '.1em' }));
  const AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789€=·'; const cells = [];
  rowsTxt.forEach((txt, r) => { for (let c = 0; c < cols; c++) { const x = gx + c * cw, y = rowY(r); const g = S('g', {}, sv); const bg = S('rect', { x: f1(x + 2), y: f1(y), width: f1(cw - 4), height: f1(ch), rx: 3, fill: '#222' }, g);
    const tx = T(g, x + cw / 2, y + ch * .74, '', { s: ch * .66, c: LP.iv, a: 'middle', f: FD }); S('rect', { x: f1(x + 2), y: f1(y + ch / 2 - .75), width: f1(cw - 4), height: 1.5, fill: '#0d0d0d' }, g);
    const st = 2.1 + r * .32 + c * .035 + hash(r, c) * .35 + (r === 0 ? 0 : .3); cells.push({ g, bg, tx, r, c, x, y, fin: txt[c], st, spin: .5 + hash(c, r, 's') * .7, alt: r === 0 ? head1b.slice(0, cols).padEnd(cols)[c] : null }); } });
  const chips = D.rank.map((pl, i) => S('rect', { x: f1(gx - cw * .5), y: f1(rowY(i + 2)), width: f1(cw * .3), height: f1(ch), fill: pl.col }, sv));
  const wr = D.rank.indexOf(D.win) + 2;
  const at = (t) => { slats.forEach((e, i) => { const k = eio(seg(t, .9 + i * .06, 1.3 + i * .06)); set(e, { height: f1((H / NS2 + 1) * k) }); }); op(B.g, 1 - seg(t, 1.6, 1.8));
    cells.forEach(o => { let ch2 = ' ', sq = 1; const st2 = o.alt != null && t > 8.6 ? 8.6 + o.c * .04 + hash(o.c, 'b') * .3 : o.st; const fin = o.alt != null && t > 8.6 ? o.alt : o.fin;
      if (t >= st2 - o.spin && t < st2) { const tick = Math.floor((t - (st2 - o.spin)) * 16); ch2 = fin === ' ' && tick % 3 ? ' ' : AL[Math.floor(hash(o.r, o.c, tick) * AL.length)]; sq = .35 + .65 * eo(cl(((t - (st2 - o.spin)) * 16) % 1 / .5)); }
      else if (t >= st2) { ch2 = fin; sq = 1; } else if (o.alt != null && t > 8.6) ch2 = o.fin;
      if (o.tx.textContent !== ch2) o.tx.textContent = ch2; const cy = o.y + o.tx.getAttribute('font-size') * .0 + 0; o.tx.setAttribute('transform', sq < 1 ? `translate(0 ${f1(o.y + ch * .5)}) scale(1 ${sq.toFixed(3)}) translate(0 ${f1(-(o.y + ch * .5))})` : '');
      const red = o.r === wr ? seg(t, 9.4 + o.c * .03, 9.6 + o.c * .03) : o.r === 0 ? seg(t, 9.9 + o.c * .02, 10.1 + o.c * .02) : 0; o.bg.setAttribute('fill', red ? mix('#222222', LP.red, red) : '#222'); op(o.g, seg(t, 1.6, 1.9)); });
    chips.forEach((e, i) => op(e, seg(t, 2.3 + i * .3, 2.6 + i * .3))); op(lab, seg(t, 2, 2.4)); };
  return { dur, endAt: 10.4, at };
}

export const CONCEPTS = [
  { id: 'press', n: '01', name: 'Press Proof', tech: 'Print: four ink passes and a heavy stamp', axis: 'Sweep left to right, then a vertical drop', build: press },
  { id: 'territory', n: '02', name: 'Territory', tech: 'Map tiles flip to their owners; a pen tallies the score', axis: 'Wave north to south, then a hand-drawn count', build: territory },
  { id: 'finish', n: '03', name: 'Finish Line', tech: 'The city track becomes a race, round by round', axis: 'Horizontal: overtakes and a photo finish', build: finish },
  { id: 'pulse', n: '04', name: 'The Last Pulse', tech: 'One pulse through the network becomes a composition', axis: 'Radial from one city, then a constructivist layout', build: lastPulse },
  { id: 'flap', n: '05', name: 'Split-Flap', tech: 'A departure board: every result flips into place', axis: 'Character by character, top to bottom', build: flap },
];

/* mount: one concept into an <svg>; returns the timeline the page drives */
let UID = 0;
export function mountConcept(sv, id, o) { sv.replaceChildren(); const W = o.portrait ? 900 : 1600, H = Math.round(W * o.h / o.w); sv.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const D = makeData(o.scn, o.mode, o.lang); const c = CONCEPTS.find(x => x.id === id); const tl = c.build(sv, { W, H, po: !!o.portrait, D, uid: ++UID }); tl.D = D; return tl; }
