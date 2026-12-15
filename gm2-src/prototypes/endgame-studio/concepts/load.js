/* Load: the opening filled an outline; the ending puts load on everyone and shows who stays solid.
   Pure type and colour field. Every frame is a pure function of t; all schedules are made once in build(). */
import { W, H, C, FD, FT, FN, clamp, lerp, seg, bez, MECH, DROP, IN, E, knock, mix, text, textW, fitSize, clip, rise, photo, paper } from '../lib.js';

const GW = 248, LY0 = 108, SW = 46, FLD = 543, RULE = 716, HS = bez(.6, 0, .75, .7);
let MG; const WM = new Map();
const w100 = (s, wt = 700) => { const k = wt + s; let v = WM.get(k); if (v == null) { MG = MG || document.createElement('canvas').getContext('2d'); MG.font = `${wt} 100px ${FD}`; v = MG.measureText(s).width; WM.set(k, v); } return v; };
/* a name that fits: shrinks to 14 px, then is squeezed sideways */
function nm(g, s, x, y, size, maxW, o) { let sz = size, w = w100(s, o.weight || 700) * sz / 100; if (w > maxW) { sz = Math.max(14, size * maxW / w); w = w100(s, o.weight || 700) * sz / 100; }
  if (w > maxW) { g.save(); g.translate(x, y); g.scale(Math.max(.8, maxW / w), 1); text(g, s, 0, 0, { ...o, size: sz }); g.restore(); } else text(g, s, x, y, { ...o, size: sz }); }
/* vertical digit roll inside cells: a and b are strings of equal length, r 0 → 1 */
function roll(g, a, b, r, x, base, size, cw, o, from = 0) { const cap = size * .74;
  for (let j = 0; j < b.length; j++) { const cx = x + (j + .5) * cw, A = a[j], B = b[j]; if (A === B) { if (B !== ' ') text(g, B, cx, base, { ...o, size, align: 'center' }); continue; }
    clip(g, x + j * cw, base - cap - 6, cw, cap + 12, () => { const d = cap * 1.35; if (A !== ' ') text(g, A, cx, base - r * d, { ...o, size, align: 'center' }); if (B !== ' ') text(g, B, cx, base + (1 - r) * d, { ...o, size, align: 'center' }); }); } }
const pad = (v, n) => String(v).padStart(n, ' ');

export default {
  id: 'load', name: 'Load',
  line: 'Everyone is loaded, one city at a time, until only one colour is still standing: a running poster in type and colour.',
  notes: {
    thesis: 'The opening filled an outline; the ending puts load on everyone and shows who stays solid. No map, no pieces: only colour bands, typeset city names and one line that drops a row at a time.',
    opening: 'The opening drew; this one weighs. The player cards at the top right drop their colour as blinds over the board, so the last photo turns into the field the whole ending is set on.',
    noticeNote: 'A band in the colour of the company that ends the game comes down over the desk, and the end count rolls in as an outlined numeral that fills solid at the stop.',
    transition: 'After the last builds the board is already covered. Each company stands as a band with its cities as a column of names; the line starts at the top.',
    reveal: 'Companies that run out of powered cities lose their colour downwards and close to a thin strip. When one is left, everything holds, then its colour takes the stage and its name is set in giant capitals with the count filling like a tank. In a tie the line stops and shakes, and the bands move to the proportion of their cash.',
    standings: 'The field draws back to the left; the others return as horizontal bars, length equal to cities powered, with built-but-unpowered cities as outlined extensions. No table lines.',
    timing: 'About 19 to 22 s. Beats get shorter as the load rises, and the beat before a company falls waits 350 ms longer. Two stills of 0.7 to 0.9 s frame the reveal.',
    sound: 'Silent. Cue points only: blind landings, each line stop, each fall (the drain), the flood, the headline.',
    tech: 'One 2D canvas, rectangles, clips and text only, no offscreen work per frame. Text widths are measured once. Frame cost is small.',
    risk: 'Names of many characters shrink to the 14 px floor and are squeezed sideways in the narrowest bands. The poster reads the winner as soon as bands fall, which is the point of the concept.'
  },
  notice: {
    dur: 1.5, at: 1.0, box: () => ({ x: 40, y: 300, w: 400 }), theme: (M) => ({ ink: M.trig.by.ink, btn: M.trig.by.ink, btnInk: M.trig.by.col }),
    draw(g, t, M) { photo(g, M.photoBefore); const by = M.trig.by, idle = M.trig.kind === 'idle', end = idle ? 3 : M.trig.end, h = H * E(t, 0, .7, HS), ls = .7; if (h <= 0) return;
      const bot = h >= H ? H - knock(t - ls, 6, 9) : h; g.fillStyle = by.col; g.fillRect(0, 0, 480, bot);
      if (h < H) { g.fillStyle = mix(by.col, '#000000', .4); g.fillRect(0, h - 4, 480, 4); }
      const size = 270, cw = size * .62, base = 250, a = pad(end - 1, end > 9 ? 2 : 1), b = pad(end, end > 9 ? 2 : 1), r = E(t, .5, 1.0), f = E(t, 1.05, 1.35), o = { weight: 700, col: by.ink, stroke: 3 };
      if (t > .3) { roll(g, a, b, r, 40, base, size, cw, o); if (f > 0) clip(g, 40, base - size * .74 + size * .74 * (1 - f) - 6, 2 * cw + 20, size * .74 * f + 12, () => roll(g, b, b, 1, 40, base, size, cw, { weight: 700, col: by.ink })); }
      if (idle) clip(g, 40, 258, 400 * E(t, 1.0, 1.3), 30, () => text(g, 'rounds without a new city', 42, 278, { size: 18, font: FT, weight: 600, col: by.ink })); }
  },
  actions: (M) => ({ x: 40, y: 744, ink: M.winner.ink, btnInk: M.winner.col }),
  skip: 'background:#EEEDE8;color:#161616',
  build(M) {
    const n = M.n, bands = M.strip.map((p, pos) => ({ p, pos, P: p.powered, B: p.built, col: p.col, ink: p.ink, names: p.cities.map(c => c.name), kf: 0 }));
    const win = bands.find(b => b.p === M.winner), iw = win.pos, Pw = win.P, K = Pw + 1, tie = !!M.tie, lvl = tie ? bands.filter(b => M.tie.players.includes(b.p)) : [];
    const maxB = Math.max(...bands.map(b => b.B)), R = Math.max(K, maxB), pitch = Math.min(32, (690 - LY0) / R), Ly = k => LY0 + k * pitch, rowBase = k => Ly(k) - pitch * .26;
    const cards = bands.map((b, i) => M.stripX(i)), pf = n <= 4 ? 1 : n === 5 ? .9 : .8;
    /* beat 1: blinds, spread, heads */
    const stag = n <= 4 ? .11 : .08, bd = .5, bs = bands.map((b, i) => .05 + stag * i), S0 = .05 + stag * (n - 1) + bd - .05, S1 = S0 + .6, T0 = S1 + .2;
    /* beat 2: gutter pushes in, line draws, still */
    const tg = T0 + .3, tl = tg + .4, tStart = tl + .3 + .6;
    /* beat 3 + 4: the rows */
    const fallRows = {}; bands.forEach(b => { if (b !== win && !lvl.includes(b)) (fallRows[b.P + 1] = fallRows[b.P + 1] || []).push(b); });
    const land = [0, tStart], mv = [0, .15]; for (let k = 1; k < K; k++) { let gap = lerp(.43, .2, (k - 1) / Math.max(1, K - 2)) * pf; const fr = fallRows[k]; if (fr) gap = Math.max(gap, (1.15 + .09 * (fr.length - 1)) * (n > 4 ? .9 : 1)); if (fallRows[k + 1]) gap += .35; land[k + 1] = land[k] + gap; mv[k + 1] = Math.min(.15, gap * .45); }
    const falls = []; Object.entries(fallRows).forEach(([k, arr]) => arr.sort((a, b) => a.pos - b.pos).forEach((b, j) => { b.kf = +k; b.dr = land[k] + .09 * j; b.sq = b.dr + .55; falls.push(b); }));
    const nFall = falls.length, F = W - GW - SW * nFall;
    /* tie: cash decides; widths in proportion, 60 px at least */
    const tcash = land[K] + .8, cw = {}; if (tie) { const fixed = new Set(); for (;;) { const free = lvl.filter(b => !fixed.has(b)), rem = F - 60 * fixed.size, tot = free.reduce((s, b) => s + b.p.money, 0); let again = false; free.forEach(b => { if (rem * b.p.money / tot < 60) { fixed.add(b); again = true; } }); if (!again) { free.forEach(b => cw[b.pos] = rem * b.p.money / tot); fixed.forEach(b => cw[b.pos] = 60); break; } } }
    const tf = tie ? tcash + .9 + .7 : land[K] + .75, tfe = tf + .7;
    /* beat 6 + 7 */
    const tb = tf + 1.0, th = tb + .4, t7 = th + 1.9, tn = t7 + .5, tfill = tn + .6, tbar = tfill + .5, others = M.ranking.slice(1), dur = tbar + .12 * (others.length - 1) + .45 + 1.4;
    /* headline layout */
    const hl = M.headline.map(s => s.toUpperCase()), numStr = String(Pw);
    const longW = Math.max(...hl.map(s => w100(s))) / 100, S6 = Math.min(1100 / longW, 730 / 1.58), HX = 30;
    const S7 = Math.min(463 / longW, 170), N7 = 250, oc = (b) => b.col === C.yellow ? '#C79A00' : b.col;
    const nSize = Math.min(250, (GW - 40) / (2 * w100('0') / 100));

    const geo = (t) => { const gk = E(t, tg, tg + .5), GWt = GW * gk, WT = W - GWt, f = bands.map(b => b.kf ? E(t, b.sq, b.sq + .5) : 0), sf = f.reduce((a, b) => a + b, 0), u = (WT - SW * sf) / (n - sf), c = tie ? E(t, tcash + .1, tcash + .8) : 0;
      const ws = bands.map((b, i) => f[i] * SW + (1 - f[i]) * lerp(u, tie && cw[i] != null ? cw[i] : u, c)); let x = GWt; const xs = ws.map(w => { const r = x; x += w; return r; }); return { gk, GWt, f, sf, ws, xs }; };
    const lineY = (t) => { let k = 0; while (k < K && t >= land[k + 1] - mv[k + 1]) k++; if (!k) return LY0; const a = land[k] - mv[k]; return Ly(k - 1) + pitch * DROP(seg(t, a, land[k])) + (t > land[k] ? knock(t - land[k], tie && k === K ? 2.4 : 1.8, 12) : 0); };
    const numVal = (t) => { let k = 0; while (k < Pw && t >= land[k + 1]) k++; return k; };

    function band(g, i, x, w, top, bot, t, gs) {
      const b = bands[i], d = b.kf ? E(t, b.dr, b.dr + .45) : 0, f = b.kf ? E(t, b.sq, b.sq + .5) : 0, nsz = pitch * (.78 + .1 * gs), wi = w - 32, hs = clamp(w * .2, 28, 76);
      if (w < .5 || bot <= top) return; const hk = seg(t, S0 + .35 + .04 * i, S0 + .75 + .04 * i);
      clip(g, x, top, w, bot - top, () => {
        if (d <= 0) { g.fillStyle = b.col; g.fillRect(x, top, w, bot - top); } else { g.fillStyle = C.paper; g.fillRect(x, top, w, bot - top); if (d < 1) { g.fillStyle = b.col; g.fillRect(x, d * H, w, H - d * H); g.fillStyle = mix(b.col, '#000000', .35); g.fillRect(x, d * H - 3, w, 3); } g.strokeStyle = b.col; g.lineWidth = 2; g.strokeRect(x + 1, top + 1, w - 2, bot - top - 2); }
        const content = (outline) => { const o = outline ? { col: oc(b), stroke: 1.7 } : { col: b.ink }, wiH = i === n - 1 && x + w > 1075 ? Math.max(40, 1075 - x - 16) : wi;
          if (hk > 0 && hk < 1 && !outline) rise(g, b.p.name, x + 16, LY0 - 24, hk, { size: hs, weight: 700, col: b.ink }); else if (hk >= 1) nm(g, b.p.name, x + 16, LY0 - 24, hs, wiH, o);
          for (let k = 1; k <= Math.min(b.P, K); k++) { const tk = land[k]; if (t < tk) break; const m = E(t, tk, tk + .12), y = rowBase(k), s = b.names[k - 1];
            if (m >= 1) nm(g, s, x + 16, y, nsz, wi, o); else clip(g, x, Ly(k) - pitch - 3, w * m, pitch + 3, () => nm(g, s, x + 16, y, nsz, wi, o)); } };
        g.save(); g.beginPath(); g.rect(x, top, Math.max(.1, w - SW * f), bot - top); g.clip();
        if (d <= 0) content(false); else if (d >= 1) content(true); else { clip(g, x, 0, w, d * H, () => content(true)); clip(g, x, d * H, w, H, () => content(false)); }
        if (b.kf && d >= 1) for (let k = b.P + 1; k <= b.B; k++) { const tk = b.dr + .45 + (k - b.P - 1) * .03, m = E(t, tk, tk + .14); if (m <= 0) break; clip(g, x, Ly(k) - pitch - 3, w * m, pitch + 3, () => nm(g, b.names[k - 1], x + 16, rowBase(k), nsz, wi, { col: oc(b), stroke: 1.3 })); }
        g.restore();
        const q = seg(f, .85, 1); if (q > 0) clip(g, x, 0, w, 150 * q, () => { text(g, String(b.P), x + w / 2, 70, { size: 30, col: C.ink, align: 'center' }); const nw = w100(b.p.name, 600) * 17 / 100; g.save(); g.translate(x + w / 2 + 6, 90 + nw); g.rotate(-Math.PI / 2); text(g, b.p.name, 0, 0, { size: 17, weight: 600, col: C.ink }); g.restore(); });
      }); }

    function draw(g, t) {
      if (t <= 0) { photo(g, M.photo); return; }
      const fe = E(t, tf, tfe), bands_on = t < tb + .5, gm = geo(t), gs = gm.sf / Math.max(1, n - 1);
      if (t < S1) { /* blinds and spread */ const e = E(t, S0, S1); photo(g, M.photo);
        const x0 = lerp(cards[0][0], 0, e); g.save(); g.beginPath(); g.rect(0, 0, x0, H); g.clip(); g.translate(x0 - cards[0][0], 0); photo(g, M.photo); g.restore();
        bands.forEach((b, i) => { const hh = (H - 8) * E(t, bs[i], bs[i] + bd, HS); if (hh <= 0) return; const x = lerp(cards[i][0], i * W / n, e), w = lerp(cards[i][1], W / n, e), top = lerp(8, 0, e), ls = bs[i] + bd, bot = hh >= H - 8 ? H - knock(t - ls, 6, 9) : top + hh;
          band(g, i, x, w, top, bot, t, 0); if (hh < H - 8) { g.fillStyle = mix(b.col, '#000000', .4); g.fillRect(x, bot - 4, w, 4); } }); return; }
      /* the field */
      const Lw = gm.xs[iw], Rw = Lw + gm.ws[iw], kn = t > tfe && t < tb ? knock(t - tfe, 5, 9) : 0; const pos = (i) => { let x = gm.xs[i], w = gm.ws[i]; if (i < iw) x -= Lw * fe; else if (i > iw) x += (W - Rw) * fe; else { x = Lw * (1 - fe); w = lerp(w, W, fe); } return [x, w]; };
      if (bands_on) { g.save(); if (kn) g.translate(kn, 0); g.fillStyle = win.col; g.fillRect(-10, 0, W + 20, H);
        const yb = H * (1 - E(t, tb, tb + .5)); bands.forEach((b, i) => { const [x, w] = pos(i); if (i === iw && yb < H) { clip(g, x, 0, w, yb, () => band(g, i, x, w, 0, H, t, gs)); g.fillStyle = mix(win.col, '#000000', .35); g.fillRect(x, yb, w, 4); } else band(g, i, x, w, 0, H, t, i === iw ? 1 : gs); });
        g.restore(); } else { g.fillStyle = win.col; g.fillRect(0, 0, W, H); }
      /* contraction and the paper at the right */
      const c7 = E(t, t7, t7 + .8), fw = lerp(W, FLD, c7); if (t >= tb) { if (c7 > 0) { paper(g); g.fillStyle = win.col; g.fillRect(0, 0, fw, H); } else if (!bands_on) { g.fillStyle = win.col; g.fillRect(0, 0, W, H); } }
      /* the load line */
      const ly = t < tb ? lineY(t) : Ly(K), lk = E(t, tl, tl + .3, bez(.16, 1, .3, 1)), lx0 = Math.max(0, gm.GWt - Lw * fe), lx0r = lerp(lx0, W, E(t, tb + .1, tb + .6)), lx1 = lx0 + (W - lx0) * lk;
      if (t > tl && lx1 > lx0r + .5) { g.fillStyle = C.ink; g.fillRect(lx0r, ly - 1.5, lx1 - lx0r, 3); }
      /* the gutter and its numeral */
      if (t < tb + .45 && gm.gk > 0) { const gx = gm.GWt - GW - Lw * fe; g.fillStyle = C.ink; g.fillRect(gx, 0, GW + .5, H);
        const v = numVal(t); let k = 0; while (k < Pw && t >= land[k + 1]) k++; const r = k ? E(t, land[k], land[k] + .16) : 1, a = pad(k ? k - 1 : 0, 2), b = pad(k, 2), cwid = w100('0') * nSize / 100, base = Math.min(ly, 690) + nSize * .37, nk = E(t, tg + .2, tg + .5);
        text(g, 'Cities', gx + 18, 768, { size: 17, font: FT, weight: 600, col: C.paper }); text(g, 'powered', gx + 18, 790, { size: 17, font: FT, weight: 600, col: C.paper });
        clip(g, gx, 0, GW, H, () => { if (nk > 0) clip(g, gx + GW - 18 - 2 * cwid, base - nSize * .74 - 6, 2 * cwid, nSize * .74 + 12, () => roll(g, a, b, r, gx + GW - 18 - 2 * cwid, base + (1 - nk) * nSize * .9, nSize, cwid, { weight: 700, col: C.paper })); }); void v; }
      /* tie: euros count up in the level bands */
      if (tie && t >= tcash && t < tf + .7) { const q = IN(seg(t, tcash, tcash + .9)); lvl.forEach(b => { const [x, w] = pos(b.pos), s = '€' + Math.round(b.p.money * q), size = Math.min(64, 100 * (w - 28) / w100(s)); clip(g, x, 0, w, H, () => text(g, s, x + 14, 790, { size: Math.max(14, size), col: b.ink })); }); }
      if (t < th) return;
      /* beat 6: the name, the whole stage; then it scales into the standings while the count rises */
      const c = c7, sz = lerp(S6, S7, c), px = lerp(HX, 40, c), by1 = lerp(70 + .74 * S6, 44 + .74 * S7, c), by2 = by1 + .84 * sz, ho = { size: sz, weight: 700, col: win.ink };
      const hk = seg(t, th, th + 1.0); if (hk < 1) { rise(g, hl[0], px, by1, clamp(hk * 1.6), ho); rise(g, hl[1], px, by2, clamp(hk * 1.6 - .6), ho); } else { text(g, hl[0], px, by1, ho); text(g, hl[1], px, by2, ho); }
      const nk = E(t, tn, tn + .6), fk = E(t, tfill, tfill + .6), nb = 548 + (1 - nk) * 380;
      if (nk > 0) clip(g, 0, 0, fw, H, () => { text(g, numStr, 40, nb, { size: N7, col: win.ink, stroke: 3 }); if (fk > 0) clip(g, 30, nb - N7 * .74 + N7 * .74 * (1 - fk) - 4, w100(numStr) * N7 / 100 + 24, N7 * .74 * fk + 20, () => text(g, numStr, 40, nb, { size: N7, col: win.ink })); });
      /* beat 7: bars grow out of the field's edge, the facts stand in the field */
      const info = (p) => `${p.powered} of ${p.built} powered · €${p.money}`, ik = E(t, tfill + .3, tfill + .8);
      if (ik > 0) { clip(g, 40, 606 - 24, 460 * ik, 40, () => text(g, info(win.p), 40, 606, { size: 20, font: FT, weight: 500, col: win.ink })); if (tie) clip(g, 40, 636 - 24, 460 * ik, 40, () => text(g, `Level on ${M.tie.level} cities. Most cash wins.`, 40, 638, { size: 20, font: FT, weight: 500, col: win.ink })); }
      const BX = FLD, BW = 1140 - FLD, m = others.length, slot = 700 / Math.max(1, m), barH = Math.min(slot * (m <= 3 ? .52 : .44), m === 1 ? 400 : 240), nS = barH * (m === 1 ? .3 : .46), cS0 = barH * (m === 1 ? .5 : .7), rS = clamp(slot * .1, 18, 22), iS = clamp(slot * .14, 16, 20), blk = rS + 8 + barH + 10 + iS + 6;
      others.forEach((p, j) => { const k = E(t, tbar + .12 * j, tbar + .12 * j + .45, HS); if (k <= 0) return; const y0 = 60 + j * slot + (slot - blk) / 2, yb = y0 + rS + 8, bl = BW * p.powered / Pw, ul = Math.min(BW, BW * p.built / Pw), cs = String(p.powered), nw = w100(p.name) * nS / 100, cS = clamp((bl - 60 - nw) * 100 / w100(cs), cS0 * .45, cS0), cw = w100(cs) * cS / 100;
        clip(g, BX, y0 - 4, (BW + 40) * k, blk + 8, () => { text(g, ['1st', '2nd', '3rd', '4th', '5th', '6th'][p.rank - 1], BX + 20, y0 + rS, { size: rS, col: C.ink });
          g.fillStyle = p.col; g.fillRect(BX, yb, bl, barH); if (ul > bl) { g.strokeStyle = p.col; g.lineWidth = 2; g.strokeRect(BX + bl, yb + 1, ul - bl - 1, barH - 2); }
          nm(g, p.name, BX + 20, yb + barH / 2 + nS * .36, nS, Math.max(30, bl - 40), { col: p.ink });
          const cy = yb + barH / 2 + cS * .36; if (bl >= nw + cw + 60) text(g, cs, BX + bl - 20, cy, { size: cS, col: p.ink, align: 'right' }); else if (ul - bl >= cw + 30) text(g, cs, BX + ul - 20, cy, { size: cS, col: C.ink, align: 'right' }); else text(g, cs, Math.min(BX + ul + 16, W - 16 - cw), cy, { size: cS, col: C.ink });
          text(g, info(p), BX + 20, yb + barH + 10 + iS, { size: iS, font: FT, weight: 500, col: C.ink }); }); }); }

    const marks = [{ t: 0, name: 'Blinds', short: 'Blinds', text: 'The player cards drop their colour over the board, then spread to share the stage.' }, { t: tg, name: 'At rest', short: 'Rest', text: 'The load line and a zero lie at the top; nothing moves.' }, { t: land[1] - .2, name: 'Load rises', short: 'Load', text: 'The line drops a row at a time; every company still standing sets its next city.' }];
    if (nFall) marks.push({ t: falls[0].dr - .1, name: 'Failure', short: 'Fail', text: 'A company with nothing left to set loses its colour and closes to a strip with its count.' });
    if (tie) marks.push({ t: land[K] - .1, name: 'Level', short: 'Level', text: 'The line stops and shakes: those left have the same count.' }, { t: tcash, name: 'Cash decides', short: 'Cash', text: 'The bands take the proportion of their cash: the decision shown as area.' });
    marks.push({ t: tf - .1, name: 'One colour left', short: 'Flood', text: 'After a still moment the winner\'s colour takes the whole stage.' }, { t: th, name: 'The name', short: 'Name', text: 'The headline in giant capitals; the powered count fills like a tank.' }, { t: t7 + .5, name: 'Standings', short: 'Ranks', text: 'The field draws back; the others return as bars measured in cities powered.' });
    return { dur, marks, draw, _land: land, _K: K, _t7: t7 };
  },
  stills(M, dur) { const r = this.build(M), K = r._K; return [r._land[K] + .4, r._t7 - .3, dur]; },
  hero(M, run) { return run._land[Math.max(1, Math.round(run._K * .62))] + .8; }
};
