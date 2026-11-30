/* C · Letterpress. All nineteen maps are pressed into one sheet of paper, so you see the whole collection at once.
   Put a finger on a plate and hold: it embosses out of the sheet under the pressure, the longer the higher. Slide the
   finger and the pressure moves with it. Let go and the plate locks up with a clack, turns red, and its regions rise;
   the previous plate sinks back into the paper. A plain tap does the whole press in one go. */
import { MAPS, relief, rising, Spring, loop, fit, tick, facts, clamp, ease, RM } from './core.js';

export function mount(host, api) {
  host.innerHTML = `<div class="pr-sheet"><canvas class="pr-cv" role="img" aria-label="All maps, pressed into paper"></canvas></div><aside class="pr-info"></aside>
    <div class="pr-ring" aria-hidden="true"></div>`;
  const c = host.querySelector('.pr-cv'), info = host.querySelector('.pr-info'), ring = host.querySelector('.pr-ring'); const N = MAPS.length;
  const E = MAPS.map((_, j) => new Spring(j === api.i ? 1 : 0, 210, 24)); let sel = api.i, lockT = performance.now() / 1000, cache = new Map(), G = null;
  let held = -1, hold = 0, down = false;
  const rel = (j, s) => { const k = j + ':' + s; if (!cache.has(k)) cache.set(k, relief(MAPS[j], s, s * .86, { pad: 4, maxH: 40, dot: Math.max(1.8, s / 95), bevel: 1.1 })); return cache.get(k); };
  const showInfo = () => { info.innerHTML = facts(MAPS[sel]); };
  showInfo();
  const lock = (j, src) => { if (j === sel) { E[j].t = 1; return; } E[sel].t = 0; sel = j; E[j].t = 1; lockT = performance.now() / 1000; showInfo(); tick(true); if (src !== 'ext') api.set(j, 'press'); };
  const off = api.on((i, src) => src !== 'press' && lock(i, 'ext'));
  const cellAt = (x, y) => { if (!G) return -1; const col = Math.floor((x - G.ox) / G.cw), row = Math.floor((y - G.oy) / G.ch); if (col < 0 || row < 0 || col >= G.cols) return -1; const j = row * G.cols + col; return j < N ? j : -1; };
  const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const grab = (j) => { if (j === held) return; if (held >= 0 && held !== sel) E[held].t = 0; held = j; hold = j === sel ? 1 : .15; if (j >= 0) tick(); };
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); down = true; grab(cellAt(...pos(e))); ringAt(e); };
  c.onpointermove = (e) => { if (!down) return; grab(cellAt(...pos(e))); ringAt(e); };
  c.onpointerup = c.onpointercancel = (e) => { if (!down) return; down = false; ring.classList.remove('on'); if (held >= 0 && e.type === 'pointerup') lock(held); held = -1; };
  const ringAt = (e) => { const r = host.getBoundingClientRect(); ring.style.translate = `${e.clientX - r.left}px ${e.clientY - r.top}px`; ring.classList.toggle('on', held >= 0); };
  const key = (e) => { if (!G) return; const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: G.cols, ArrowUp: -G.cols }[e.key]; if (d) { e.preventDefault(); lock(clamp(sel + d, 0, N - 1)); } }; addEventListener('keydown', key);

  const stop = loop((dt, now) => {
    if (held >= 0 && down) { hold = Math.min(1, hold + dt / .45); if (held !== sel) E[held].t = .2 + .7 * ease.out(hold); }
    E.forEach(s => s.step(dt));
    const { g, w, h } = fit(c); g.clearRect(0, 0, w, h);
    /* grid: the column count that gives the biggest plates for this sheet */
    let best = null; for (let cols = 3; cols <= 8; cols++) { const rows = Math.ceil(N / cols), s = Math.min(w / cols, (h - 4) / rows / 1.08); if (!best || s > best.s) best = { cols, rows, s }; }
    const cw = best.s, ch = best.s * 1.08; G = { cols: best.cols, cw, ch, ox: (w - cw * best.cols) / 2, oy: (h - ch * best.rows) / 2 };
    const sz = Math.floor(cw * .84); const since = now - lockT;
    for (let j = 0; j < N; j++) { const col = j % G.cols, row = Math.floor(j / G.cols), x = G.ox + col * cw + (cw - sz) / 2, y = G.oy + row * ch + 4; const R = rel(j, sz), e = clamp(E[j].x, -.1, 1.1);
      /* the recess stays in the paper; the raised plate fades in above it as soon as there is pressure */
      R.draw(g, x, y, { h0: 0, shadow: 0, dots: false, paint: () => ({ a: 'sunk' }) });
      const up = clamp(e * 5); if (up > 0) { let lift = {}, paint = () => ({ a: 'plaster', b: 'red', t: clamp((e - .55) / .4) });
        if (j === sel && E[j].t === 1) { const rs = rising(R, since - .12, { h: sz * .035 }); lift = rs.lift; paint = (r) => ({ a: 'red', b: 'region', t: rs.prog[r] }); }
        g.save(); g.globalAlpha = up; R.draw(g, x, y, { h0: Math.max(0, e) * sz * .035, lift, paint, shadow: 1 }); g.restore(); }
      g.font = `${j === sel ? 700 : 600} ${Math.round(clamp(cw * .085, 11, 15))}px Barlow, sans-serif`; g.textAlign = 'center'; g.fillStyle = j === sel ? '#161616' : 'rgba(22,22,22,.58)';
      g.fillText(MAPS[j].name, x + sz / 2, y + sz * .86 + Math.max(14, cw * .11), cw - 6); }
  });
  return () => { stop(); off(); removeEventListener('keydown', key); };
}
