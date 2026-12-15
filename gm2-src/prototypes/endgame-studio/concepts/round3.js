/* Round 3 (DEC-132): four endings that plug into Load, the approved layout. Each starts on the colour columns the last builds
   leave standing, takes Load's ink gutter with its big figure, replaces the list of city names with its own way of counting,
   gives the winner's column the whole stage and ends on one Load-style end screen. Every frame is a pure function of t. */
import { W, H, C, FT, FN, clamp, lerp, seg, MECH, DROP, IN, OUT, E, knock, mix, alpha, fit, text, textW, fitSize, clip, rise, slab, paper, photo, ORD, plural } from '../lib.js';
import sheets from './sheets.js';
import { columns, last, highlights, gridMap, statCell, crown, poster } from './round2.js';

const GW = 248, INTRO = .9;
const tone = (p) => mix(p.col, '#000000', .22);
/* x and width of every column, for any set of weights */
const split = (ws) => { const sum = ws.reduce((a, b) => a + b, 0); let x = GW; return ws.map(w => { const q = [x, (W - GW) * w / sum]; x += q[1]; return q; }); };
const equal = (M) => split(M.strip.map(() => 1));
/* a column: the colour field and the name at its head, as in Load */
function field(g, p, x, w, { top = 0, h = H, col = p.col, name = true, ink = p.ink } = {}) { if (w <= 0 || h <= 0) return; g.fillStyle = col; g.fillRect(x, top, w + .6, h);
  if (name && w > 70) clip(g, x, top, w, h, () => { const s = Math.min(40, fitSize(g, p.name, w - 28, 40)); text(g, p.name, x + 14, 58, { size: s, col: ink }); }); }
/* the gutter with its figure; k slides it in */
function gutter(g, k, figure, label, y = 560) { const x = -GW * (1 - k); g.fillStyle = C.ink; g.fillRect(x, 0, GW, H);
  if (figure !== '') text(g, figure, x + GW - 20, y, { size: Math.min(190, fitSize(g, figure, GW - 36, 190)), col: C.paper, align: 'right' });
  label.split('\n').forEach((l, i) => text(g, l, x + 20, 750 + i * 24, { size: 19, font: FT, weight: 600, col: C.paper })); }
/* 0 → INTRO: the gutter pushes in and the columns make room; "cities connected" gives way */
function intro(g, t, M, label) { const k = E(t, .1, .75);
  if (k <= 0) return columns(g, M);
  M.strip.forEach((p, i) => { const [a, b] = [i * W / M.n, W / M.n], [x, w] = equal(M)[i]; field(g, p, lerp(a, x, k), lerp(b, w, k)); });
  gutter(g, k, '', label); }

/* ---------- the winner takes the stage, then the end screen in Load's composition ---------- */
function takeover(g, u, M, box) { const k = E(u, 0, .65); if (k <= 0) return; const [x, w] = box; g.fillStyle = M.winner.col; g.fillRect(lerp(x, 0, k), 0, lerp(w, W, k), H); }
function finale(g, t, M) {
  const w = M.winner, ink = w.ink, c = E(t, 0, .75), pw = lerp(W, 370, c); paper(g);
  if (c > .5) {
    gridMap(g, M, [748, 30, 400, 545], seg(t, .6, 2.6));
    M.ranking.forEach((p, i) => { const q = E(t, .7 + i * .1, 1.2 + i * .1); if (q <= 0) return; const rh = Math.min(104, 545 / M.n), y = 36 + i * rh, bw = Math.max(108, 330 * p.powered / Math.max(1, w.powered));
      clip(g, 385, y, 350 * q, rh, () => { text(g, ORD[i], 392, y + 18, { size: 15, col: C.ink }); g.fillStyle = p.col; g.fillRect(392, y + 26, bw, rh - 52); text(g, p.name, 404, y + 26 + (rh - 52) / 2 + 8, { size: 22, col: p.ink });
        text(g, p.powered, 392 + bw - 10, y + 26 + (rh - 52) / 2 + 11, { size: 30, col: p.ink, align: 'right' }); text(g, `of ${p.built} · €${p.money}`, 392, y + rh - 10, { size: 14, font: FT, weight: 500, col: C.ink2 }); }); });
    highlights(M).forEach((s, i) => statCell(g, s, 385 + i * 194, 612, 194, seg(t, 1.5 + i * .12, 2 + i * .12)));
  }
  g.fillStyle = w.col; g.fillRect(0, 0, pw, H);
  const a = E(t, .45, 1.0, x => x); if (a <= 0) return;
  const words = M.headline.map(s => s.toUpperCase()), size = Math.min(150, ...words.map(s => fitSize(g, s, 310, 150)));
  words.forEach((s, i) => rise(g, s, 30, 44 + size * .8 + i * size * .88, a, { size, col: ink }));
  rise(g, w.powered, 30, 660, a, { size: 250, col: ink });
  rise(g, 'cities powered', 32, 700, a, { size: 27, font: FT, weight: 600, col: ink });
  rise(g, M.tie ? `Level on ${M.tie.level}: cash decided.` : `in ${plural(M.round, 'round')}`, 32, 734, a, { size: 20, font: FT, weight: 500, col: ink });
}
/* the whole run of one ending: cmp draws the field up to the decision, then the winner, then the end screen */
function option({ id, name, line, notes, label, compare }) {
  const build = (M) => {
    const cmp = compare(M), TR = INTRO + cmp.dur, TC = TR + 2.9, dur = TC + 3;
    const draw = (g, t) => {
      if (t < INTRO) return intro(g, t, M, label);
      if (t >= TC) return finale(g, t - TC, M);
      cmp.draw(g, Math.min(t - INTRO, cmp.dur));
      if (t >= TR) { const u = t - TR; takeover(g, u, M, cmp.box); if (u > .45) crown(g, M, u - .45, { drop: true }); }
    };
    const marks = [{ t: 0, name: 'The columns make room', short: 'Columns' }, { t: INTRO, name: cmp.title, short: cmp.short }, { t: TR, name: 'The winner', short: 'Winner' }, { t: TC, name: 'Standings, grid, highlights', short: 'End' }]
      .map((m, i, a) => ({ ...m, shot: i + 1 < a.length ? a[i + 1].t - .05 : dur }));
    return { dur, marks, draw, stills: [INTRO + cmp.dur * .5, TR - .05, TR + 2.8, dur], hero: INTRO + cmp.dur * .7 };
  };
  return { id, name, line, build, last, poster, notice: sheets.notice, actions: () => ({ x: 385, y: 748, ink: C.ink, btnInk: C.paper, bg: C.paper }),
    notes: { ...notes, opening: 'The opening built one shape out of one line; the ending keeps the last builds’ colour columns and lets one of them become the whole stage.', standings: 'End screen: the winner’s column, ranked bars, the grid on the map, four highlights and “Save as poster”.' },
    stills: (M) => build(M).stills, hero: (M, run) => run.hero };
}
/* seconds at which the count reaches 1, 2, 3 …: quick up to second place, then every further city takes longer */
function beats(M, quick = 2.6) { const max = Math.max(...M.players.map(p => p.powered)), second = M.ranking[1]?.powered ?? 0, at = [0];
  for (let c = 1; c <= max; c++) at[c] = at[c - 1] + (c <= second ? clamp(quick / Math.max(1, second), .12, .3) : .42);
  return { max, at, n: (t) => { let n = 0; while (n < max && t >= at[n + 1]) n++; return n; } }; }
const cashLine = (g, M, p, x, w, k, y = 700) => { if (M.tie && M.tie.players.includes(p) && k > 0) rise(g, `€${p.money}`, x + w / 2, y, k, { size: Math.min(40, w / 4.2), col: p.ink, align: 'center' }); };

/* A: a city is a slab; a company with no slab left is squeezed to a strip and the others take its room */
const squeeze = option({ id: 'squeeze', name: 'Squeeze', label: 'cities\npowered', line: 'Slabs stack city by city. Whoever runs out is squeezed aside, and the survivors widen.',
  notes: { thesis: 'Load’s own drama without the names: the count rises, companies run out, and the space they lose goes to those still standing.', reveal: 'The last column already fills most of the stage; it takes the rest.', transition: 'The gutter pushes in from the left and the columns make room.' },
  compare(M) {
    const B = beats(M), END = 56, dur = B.at[B.max] + 1.5, outAt = (p) => p.powered < B.max ? B.at[p.powered] + .32 : 1e9;
    const widths = (t) => { const out = M.strip.map(p => E(t, outAt(p), outAt(p) + .5)); const free = W - GW - END * out.reduce((a, b) => a + b, 0), live = out.reduce((a, b) => a + 1 - b, 0); let x = GW; return out.map(q => { const w = q * END + (1 - q) * free / live; const r = [x, w, q]; x += w; return r; }); };
    const draw = (g, t) => { const n = B.n(t), ws = widths(t), ph = Math.min(44, 620 / B.max);
      M.strip.forEach((p, i) => { const [x, w, q] = ws[i], shake = M.tie && n === B.max && p.powered === B.max ? knock(t - B.at[B.max], 7, 8) : 0; field(g, p, x + shake, w, { col: mix(p.col, C.paper, .62 * q), name: q < .5, ink: p.ink });
        for (let c = 0; c < Math.min(n, p.powered); c++) { const land = DROP(seg(t, B.at[c + 1] - .14, B.at[c + 1])), y = 770 - (c + 1) * ph + knock(t - B.at[c + 1], 2.5) - (1 - land) * 60; slab(g, x + 8, y, Math.max(4, w - 16), ph - 4, q > .5 ? mix(p.col, C.paper, .25) : p.ink); }
        if (q > .5) { text(g, p.powered, x + w / 2, 770 - p.powered * ph - 14, { size: 26, col: C.ink, align: 'center', a: seg(q, .5, 1) }); g.save(); g.translate(x + w / 2 + 6, 20); g.rotate(Math.PI / 2); text(g, p.name, 0, 0, { size: 17, col: C.ink, a: seg(q, .5, 1) }); g.restore(); }
        else cashLine(g, M, p, x, w, E(t, B.at[B.max] + .3, B.at[B.max] + .8), 770 - p.powered * ph - 20); });
      gutter(g, 1, String(n), 'cities\npowered'); };
    const w = widths(dur)[M.strip.indexOf(M.winner)];
    return { dur, draw, box: [w[0], w[1]], title: 'The count', short: 'Count' };
  } });

/* B: all the blinds are let go at once; each catches at its length, then the figures are turned over from last to first */
const blinds = option({ id: 'blinds', name: 'Blinds', label: 'cities\npowered', line: 'Every colour drops at once and catches at its count. Then the figures turn over, last place first.',
  notes: { thesis: 'One release, one glance: length is the ranking. The figures then confirm it from the bottom up, keeping the winner for last.', reveal: 'The longest blind keeps running to the floor and then over the whole stage.', transition: 'The columns retract to a short head behind the gutter, then fall together.' },
  compare(M) {
    const max = Math.max(...M.players.map(p => p.powered)) || 1, HEAD = 92, U = 560 / max, order = [...M.ranking].reverse(), T1 = .7, FALL = 1.5, TN = T1 + FALL + .8, gap = .42, dur = TN + (order.length - 1) * gap + 1.7;
    const len = (p, t) => { if (t < T1) return lerp(H, HEAD, E(t, 0, T1 - .15)); const L = HEAD + p.powered * U, need = Math.sqrt(p.powered / max) * FALL, s = t - T1; return s < need ? HEAD + (L - HEAD) * (s / need) ** 2 : L + knock(s - need, 16, 3.5); };
    const draw = (g, t) => { paper(g, C.paper); const ws = equal(M);
      M.strip.forEach((p, i) => { const [x, w] = ws[i], h = len(p, t), r = order.indexOf(p), at = TN + r * gap + (p === M.winner ? .7 : 0);
        field(g, p, x, w, { h }); g.fillStyle = tone(p); g.fillRect(x, h - 16, w + .6, 16); g.fillStyle = C.ink; g.fillRect(x + w / 2 - 1, h, 2, t > T1 ? 26 : 0); g.fillRect(x + w / 2 - 9, h + 24, 18, t > T1 ? 12 : 0);
        const q = E(t, at, at + .35); if (q > 0) rise(g, p.powered, x + w / 2, h - 34, q, { size: p === M.winner ? Math.min(150, w * .62) : Math.min(84, w * .46), col: p.ink, align: 'center' });
        cashLine(g, M, p, x, w, q, h + 82 > 790 ? h - 190 : h + 82); });
      gutter(g, 1, t > TN + (order.length - 1) * gap + .7 ? String(max) : '', 'cities\npowered'); };
    const [x, w] = equal(M)[M.strip.indexOf(M.winner)];
    return { dur, draw, box: [x, w], title: 'The release', short: 'Release' };
  } });

/* C: every column draws its own company's grid, one city at a time */
const networks = option({ id: 'networks', name: 'Networks', label: 'cities\npowered', line: 'Each column draws its company’s own grid, city by city, until only one is still lighting.',
  notes: { thesis: 'The grid is what was built, so the grid is what counts: the same count as Load, but the names become a map.', reveal: 'The winner’s column is the last one still lighting; then it takes the stage.', transition: 'The gutter pushes in and each column is given the country’s outline.' },
  compare(M) {
    const B = beats(M, 3), dur = B.at[B.max] + 1.5;
    const maps = M.strip.map((p, i) => { const [x, w] = equal(M)[i], f = fit(M, [x + 12, 150, w - 24, 450]); return { p, x, w, f, land: M.landLo }; });
    const draw = (g, t) => { const n = B.n(t);
      maps.forEach(({ p, x, w, f, land }) => { const out = p.powered < B.max ? E(t, B.at[p.powered] + .35, B.at[p.powered] + .75) : 0; field(g, p, x, w, { col: mix(p.col, C.ink, .38 * out) });
        g.save(); g.strokeStyle = alpha(p.ink, .45); g.lineWidth = 1.2; g.lineJoin = 'round'; g.beginPath(); for (const pl of land) { pl.forEach(([a, b], j) => { const q = f(a, b); j ? g.lineTo(...q) : g.moveTo(...q); }); g.closePath(); } g.stroke();
        const lit = Math.min(n, p.powered), shown = new Set(p.cities.slice(0, lit).map(c => c.id));
        g.strokeStyle = p.ink; g.lineWidth = 3.5; g.beginPath(); for (const [a, b] of p.links) if (shown.has(a) && shown.has(b)) { g.moveTo(...f(M.cities[a].x, M.cities[a].y)); g.lineTo(...f(M.cities[b].x, M.cities[b].y)); } g.stroke();
        p.cities.forEach((c, j) => { const [a, b] = f(c.x, c.y); if (j < lit) { const z = 11 + knock(t - B.at[j + 1], 6); slab(g, a - z / 2, b - z / 2, z, z, p.ink); } else { g.strokeStyle = alpha(p.ink, .5); g.lineWidth = 1.2; g.strokeRect(a - 3.5, b - 3.5, 7, 7); } }); g.restore();
        const size = Math.min(110, w * .55); text(g, lit, x + w / 2, 712 + knock(t - B.at[lit], 4), { size, col: p.ink, align: 'center', a: lit ? 1 : .4 }); cashLine(g, M, p, x, w, E(t, B.at[B.max] + .3, B.at[B.max] + .8), 772); });
      gutter(g, 1, String(n), 'cities\npowered'); };
    const [x, w] = equal(M)[M.strip.indexOf(M.winner)];
    return { dur, draw, box: [x, w], title: 'The grids light', short: 'Grids' };
  } });

/* D: the statistics are the reveal; rows drop across the columns and the row that decides comes last */
const scorecard = option({ id: 'scorecard', name: 'Scorecard', label: '', line: 'The game’s record drops in row by row across the colours. The row that decides comes last.',
  notes: { thesis: 'The highlights are not an afterword but the build-up: income, fuel and growth first, then the one figure that decides.', reveal: 'The last row is three times the size and turns over in every column at once; the winner’s column takes the stage.', transition: 'The gutter pushes in and names each row as it drops.' },
  compare(M) {
    const rows = [{ label: 'Income\nearned', v: p => p.earned, f: v => `€${v}` }, { label: 'Fuel\nbought', v: p => p.fuel }, { label: 'Biggest\nbuild', v: p => p.hist.reduce((m, x, r) => Math.max(m, x - (p.hist[r - 1] || 0)), 0), f: v => `+${v}` }, { label: 'Cities\nconnected', v: p => p.built }];
    const step = 1.15, T2 = .25 + rows.length * step, TF = T2 + .9, dur = TF + 2.6, RH = 112;
    const draw = (g, t) => { const ws = equal(M); M.strip.forEach((p, i) => field(g, p, ...ws[i]));
      gutter(g, 1, '', t < T2 ? 'the record' : 'what decides:');
      rows.forEach((r, k) => { const q = E(t, .25 + k * step, .25 + k * step + .4), y = 92 + k * RH; if (q <= 0) return; const best = Math.max(...M.players.map(r.v));
        g.fillStyle = C.paper; g.fillRect(20, y, (GW - 40) * q, 2); r.label.split('\n').forEach((l, j) => text(g, l, 20, y + 36 + j * 28, { size: 25, col: C.paper, a: q }));
        M.strip.forEach((p, i) => { const [x, w] = ws[i], a = E(t, .25 + k * step + i * .05, .25 + k * step + i * .05 + .4), v = r.v(p), s = r.f ? r.f(v) : String(v), top = v === best && t > .25 + k * step + .6, size = Math.min(52, fitSize(g, s, w - 34, 52));
          clip(g, x, y, w, RH, () => { const dy = (1 - a) * -RH; g.fillStyle = p.ink; g.globalAlpha = .5; g.fillRect(x + 12, y + dy, w - 24, 2); g.globalAlpha = 1; if (top) { g.fillStyle = p.ink; g.fillRect(x + 8, y + 18 + dy + knock(t - (.25 + k * step + .6), 4), w - 16, 72); } text(g, s, x + w / 2, y + 54 + dy + size * .37, { size, col: top ? p.col : p.ink, align: 'center' }); }); }); });
      const q = E(t, T2, T2 + .4), y = 92 + rows.length * RH; if (q > 0) { g.fillStyle = C.yellow; g.fillRect(20, y, (GW - 40) * q, 6); ['Cities', 'powered'].forEach((l, j) => text(g, l, 20, y + 52 + j * 40, { size: 36, col: C.paper, a: q }));
        M.strip.forEach((p, i) => { const [x, w] = ws[i], a = E(t, TF, TF + .55), size = Math.min(150, w * .68); g.fillStyle = p.ink; g.fillRect(x + 12, y, (w - 24) * q, 6); if (a > 0) rise(g, p.powered, x + w / 2, y + 150, a, { size, col: p.ink, align: 'center' }); cashLine(g, M, p, x, w, E(t, TF + .8, TF + 1.2), 790); }); } };
    const [x, w] = equal(M)[M.strip.indexOf(M.winner)];
    return { dur, draw, box: [x, w], title: 'The record', short: 'Record' };
  } });

export default [squeeze, blinds, networks, scorecard];
