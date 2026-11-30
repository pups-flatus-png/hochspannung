/* E · Tile stack. Every map is a thick plaster tile, and all nineteen lie in one stack; its strata are the index.
   Flick the top tile left and it is thrown onto the pile of maps you have seen, revealing the next one beneath;
   flick right or tap the pile to take the last one back. Drag along the strata to cut the deck at any map.
   The tile on top is the chosen map: its regions rise the moment it is uncovered. */
import { MAPS, relief, rising, loop, fit, tick, facts, clamp, ease, RM } from './core.js';

export function mount(host, api) {
  host.innerHTML = `<canvas class="st-cv" aria-hidden="true"></canvas><aside class="st-info"></aside><p class="st-hint">Flick the top tile away. Drag down the strata to jump ahead.</p>`;
  const c = host.querySelector('.st-cv'), info = host.querySelector('.st-info'); const N = MAPS.length;
  let top = api.i, topT = performance.now() / 1000, cache = new Map(), L = null; const fly = []; /* {j, t0, dir: -1 to the seen pile, +1 back} */
  const jit = MAPS.map((_, j) => ({ r: (Math.sin(j * 12.9898) * 43758.5453 % 1) * .09, x: (Math.sin(j * 78.233) * 9631.1 % 1) * 10, y: (Math.sin(j * 3.7) * 512.3 % 1) * 8 }));
  const rel = (j, w, h) => { const k = j + ':' + w; if (!cache.has(k)) cache.set(k, relief(MAPS[j], w, h, { pad: Math.round(w * .07), maxH: 40, dot: Math.max(2, w / 150) })); return cache.get(k); };
  const showInfo = () => { info.innerHTML = facts(MAPS[top]); }; showInfo();
  const setTop = (j, src) => { j = clamp(j, 0, N - 1); if (j === top) return false; const now = performance.now() / 1000;
    if (j > top) for (let k = top; k < j; k++) fly.push({ j: k, t0: now + (k - top) * .045, dir: -1 }); else for (let k = top - 1; k >= j; k--) fly.push({ j: k, t0: now + (top - 1 - k) * .045, dir: 1 });
    top = j; topT = now + Math.min(.4, fly.length * .045) + .1; showInfo(); if (src !== 'ext') api.set(j, 'stack'); return true; };
  const off = api.on((i, src) => src !== 'stack' && setTop(i, 'ext'));

  /* gestures */
  let drag = null; const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  c.onpointerdown = (e) => { if (!L) return; c.setPointerCapture(e.pointerId); const [x, y] = pos(e);
    if (x > L.x0 + L.tw && x < L.x0 + L.tw + 70 && y > L.y0 - 10 && y < L.y0 + L.th + 10 || (y > L.y0 + L.th && y < L.y0 + L.th + L.band + 16 && x > L.x0 && x < L.x0 + L.tw)) { drag = { kind: 'cut' }; cut(y); return; }
    if (x > L.x0 && x < L.x0 + L.tw && y > L.y0 && y < L.y0 + L.th) { drag = { kind: 'tile', sx: x, sy: y, dx: 0, dy: 0, vx: 0, lt: e.timeStamp, lx: x }; tick(); return; }
    if (Math.hypot(x - L.dx, y - L.dy) < L.ds * .7 && top > 0) { setTop(top - 1); tick(); } };
  const cut = (y) => { /* strata: the band under the top tile, one line per tile still in the stack */ const k = Math.floor((y - (L.y0 + L.th)) / L.lay); if (k >= 1 && setTop(top + Math.min(k, N - 1 - top))) tick(); };
  c.onpointermove = (e) => { if (!drag) return; const [x, y] = pos(e); if (drag.kind === 'cut') return cut(y);
    drag.dx = x - drag.sx; drag.dy = (y - drag.sy) * .35; const dt = Math.max(1, e.timeStamp - drag.lt); drag.vx = .7 * drag.vx + .3 * (x - drag.lx) / dt; drag.lx = x; drag.lt = e.timeStamp; };
  c.onpointerup = c.onpointercancel = () => { if (!drag) return; const d = drag; drag = null; if (d.kind !== 'tile') return;
    if ((d.dx < -L.tw * .22 || d.vx < -.6) && top < N - 1) { fly.push({ j: top, t0: performance.now() / 1000, dir: -1, from: [d.dx, d.dy] }); top++; topT = performance.now() / 1000 + .12; showInfo(); api.set(top, 'stack'); }
    else if ((d.dx > L.tw * .22 || d.vx > .6) && top > 0) { back = { dx: d.dx, dy: d.dy, t0: performance.now() / 1000 }; setTop(top - 1); }
    else back = { dx: d.dx, dy: d.dy, t0: performance.now() / 1000 }; };
  let back = null;
  const key = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') setTop(top + 1); if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') setTop(top - 1); }; addEventListener('keydown', key);

  const slab = (g, x, y, w, h, T, rot, red) => { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot); g.shadowColor = 'rgba(60,45,25,.3)'; g.shadowBlur = 16; g.shadowOffsetY = 8;
    g.fillStyle = red ? '#9A1E12' : '#CBC3B2'; g.fillRect(-w / 2, -h / 2, w, h + T); g.shadowColor = 'transparent';
    const tg = g.createLinearGradient(0, -h / 2, 0, h / 2); tg.addColorStop(0, '#F8F6F1'); tg.addColorStop(1, '#ECE7DC'); g.fillStyle = tg; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(-w / 2, -h / 2, w, 1.5); g.restore(); };

  const stop = loop((dt, now) => {
    const { g, w, h } = fit(c); g.clearRect(0, 0, w, h); const narrow = w < 560;
    const tw = Math.round(narrow ? w * .78 : Math.min(h * .74, w * .4)), th = Math.round(tw * .86), lay = clamp(tw * .018, 3, 7);
    const below = N - 1 - top, band = below * lay + 10, x0 = narrow ? (w - tw) / 2 + 14 : w * .5 - tw / 2, y0 = Math.max(4, (h - th - band) / 2 - (narrow ? h * .1 : 0));
    const ds = narrow ? tw * .32 : tw * .5, dx = narrow ? ds * .55 : Math.max(ds * .6, w * .15), dy = narrow ? y0 + th + band + ds * .55 : h * .5;
    L = { x0, y0, tw, th, lay, band, dx, dy, ds };
    /* strata: one line per tile left in the stack; the stack's thickness is how many maps are still ahead */
    g.save(); g.shadowColor = 'rgba(60,45,25,.32)'; g.shadowBlur = 30; g.shadowOffsetY = 18; g.fillStyle = '#C9C1AF'; g.fillRect(x0, y0 + th - 2, tw, band + 2); g.restore();
    for (let k = 0; k <= below; k++) { const yy = y0 + th + k * lay; g.fillStyle = k % 2 ? '#D2CABA' : '#C4BCA9'; g.fillRect(x0, yy, tw, lay); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x0, yy, tw, 1); }
    g.fillStyle = '#161616'; g.font = '600 12px Barlow, sans-serif'; g.textAlign = 'left'; if (!narrow) for (let k = 1; k <= below; k++) if (k === 1 || k === below || k % 5 === 0) g.fillText(String(top + k + 1).padStart(2, '0'), x0 + tw + 10, y0 + th + k * lay + lay * .8);
    /* seen pile: the last few tiles, each at its own small angle; the top one shows its map */
    const seen = []; for (let j = 0; j < top; j++) if (!fly.some(f => f.j === j && now - f.t0 < .5)) seen.push(j);
    const dsh = Math.round(ds * .86); seen.slice(-5).forEach((j, n, arr) => { const J = jit[j]; slab(g, dx - ds / 2 + J.x, dy - dsh / 2 + J.y - n * 2, ds, dsh, 6, J.r, false);
      if (n === arr.length - 1) { const R = rel(j, Math.round(ds * .9), Math.round(dsh * .9)); g.save(); g.translate(dx + J.x, dy + J.y - n * 2); g.rotate(J.r); R.draw(g, -R.W / 2, -R.H / 2, { h0: 3, shadow: .6 }); g.restore(); } });
    if (seen.length) { g.fillStyle = 'rgba(22,22,22,.6)'; g.font = '600 13px Barlow, sans-serif'; g.textAlign = 'center'; g.fillText(narrow ? `${seen.length} seen` : `${seen.length} seen. Tap to take one back`, dx, dy + dsh / 2 + 28); }
    /* the tile beneath (revealed while you drag), then the top tile */
    const d = drag?.kind === 'tile' ? drag : null; let bx = 0, by = 0; if (back) { const k = ease.out((now - back.t0) / .32); bx = back.dx * (1 - k); by = back.dy * (1 - k); if (k >= 1) back = null; }
    const ox = d ? d.dx : bx, oy = d ? d.dy : by, rot = ox * .0009;
    if ((d || back) && top < N - 1) { const R2 = rel(top + 1, tw, th); slab(g, x0, y0 + lay, tw, th, 0, 0, false); R2.draw(g, x0, y0 + lay, { h0: 5 }); }
    slab(g, x0 + ox, y0 + oy, tw, th, 0, rot, true);
    const R = rel(top, tw, th); const rs = rising(R, now - topT, { h: tw * .05 }); g.save(); g.translate(x0 + ox + tw / 2, y0 + oy + th / 2); g.rotate(rot);
    R.draw(g, -tw / 2, -th / 2, { h0: 7, lift: rs.lift, paint: (r) => ({ a: 'plaster', b: 'region', t: rs.prog[r] }) }); g.restore();
    /* flying tiles: an arc between the stack and the seen pile, landing with a short drop */
    for (let n = fly.length - 1; n >= 0; n--) { const f = fly[n], k = RM ? 1 : clamp((now - f.t0) / .46); if (now < f.t0) continue; const e = ease.out(k), J = jit[f.j];
      const ax = x0 + tw / 2 + (f.from ? f.from[0] : 0), ay = y0 + th / 2 + (f.from ? f.from[1] : 0), bx2 = dx + J.x, by2 = dy + J.y; const [sx, sy, ex, ey] = f.dir < 0 ? [ax, ay, bx2, by2] : [bx2, by2, x0 + tw / 2, y0 + th / 2];
      const s = f.dir < 0 ? 1 + (ds / tw - 1) * e : ds / tw + (1 - ds / tw) * e, lx = sx + (ex - sx) * e, ly = sy + (ey - sy) * e - Math.sin(Math.PI * k) * 40, rr = f.dir < 0 ? J.r * e : J.r * (1 - e);
      const ww = tw * s, hh = th * s; slab(g, lx - ww / 2, ly - hh / 2, ww, hh, 8 * s, rr, false); const R3 = rel(f.j, tw, th); g.save(); g.translate(lx, ly); g.rotate(rr); R3.draw(g, -tw * s / 2, -th * s / 2, { scale: s, h0: 4 }); g.restore();
      if (k >= 1) { fly.splice(n, 1); tick(); } }
  });
  return () => { stop(); off(); removeEventListener('keydown', key); };
}
