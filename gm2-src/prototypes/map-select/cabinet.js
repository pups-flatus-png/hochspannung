/* B · Specimen cabinet. An index of drawers on the left, one plinth in the middle, the facts on the right.
   Pulling a drawer sinks the old map into the table region by region; the new map is then set down piece by piece
   from above, each region taking its colour the moment it lands. Dragging on the map tilts the plinth in your hand. */
import { MAPS, relief, Spring, loop, fit, tick, facts, clamp, ease, riseOrder, RM } from './core.js';

export function mount(host, api) {
  host.innerHTML = `<nav class="cb-ix" aria-label="Maps"><div class="cb-list" role="radiogroup">${MAPS.map((m, j) => `<button role="radio" aria-checked="${j === api.i}" data-j="${j}"><canvas></canvas><span>${m.name}</span></button>`).join('')}</div></nav>
    <div class="cb-stage"><div class="cb-tilt"><canvas class="cb-cv" aria-hidden="true"></canvas></div><p class="cb-reg" aria-live="polite"></p></div>
    <aside class="cb-info"></aside>`;
  const list = host.querySelector('.cb-list'), btns = [...list.children], c = host.querySelector('.cb-cv'), tilt = host.querySelector('.cb-tilt'), info = host.querySelector('.cb-info'), regEl = host.querySelector('.cb-reg');
  /* drawer thumbnails: small plaster casts, drawn once (in region colours when it is the open drawer) */
  const thumbs = new Map();
  const drawThumb = (j) => { const cv = btns[j].querySelector('canvas'); const { g, w, h } = fit(cv); if (w < 4) return; const k = j + ':' + w; if (!thumbs.has(k)) thumbs.set(k, relief(MAPS[j], w, h, { pad: 3, maxH: 8, dots: false, bevel: .8 }));
    g.clearRect(0, 0, w, h); thumbs.get(k).draw(g, 0, 0, { h0: 2.5, paint: () => ({ a: j === api.i ? 'region' : 'plaster' }), shadow: .6 }); };
  const drawThumbs = () => btns.forEach((_, j) => drawThumb(j));
  requestAnimationFrame(drawThumbs);
  const ro = new ResizeObserver(() => { thumbs.clear(); drawThumbs(); }); ro.observe(list);

  let cur = api.i, prev = null, t0 = performance.now() / 1000 + .25, S = 0, cache = new Map();
  const rel = (j, w, h) => { const k = j + ':' + w + 'x' + h; if (!cache.has(k)) cache.set(k, relief(MAPS[j], w, h, { pad: 10, maxH: 120, dot: Math.max(2.4, w / 150) })); return cache.get(k); };
  const showInfo = () => { info.innerHTML = facts(MAPS[cur]); btns.forEach((b, j) => b.setAttribute('aria-checked', j === cur)); };
  showInfo();
  const choose = (j, src) => { if (j === cur) return; prev = cur; cur = j; t0 = performance.now() / 1000; showInfo(); drawThumbs(); if (src !== 'ext') api.set(j, 'cabinet');
    btns[j].scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' }); };
  list.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; tick(true); choose(+b.dataset.j); };
  list.onkeydown = (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const j = clamp(cur + d, 0, MAPS.length - 1); choose(j); btns[j].focus(); };
  const off = api.on((i, src) => src !== 'cabinet' && choose(i, 'ext'));

  /* tilt: the plinth follows your finger a few degrees, then swings back on a spring */
  const rx = new Spring(0, 140, 14), ry = new Spring(0, 140, 14), press = new Spring(0, 420, 30); let pr = null, down = false, box = null;
  const local = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r]; };
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); down = true; const [x, y, r] = local(e); box = r; const R = layout().R; const hit = R.hit(x - layout().x, y - layout().y + 12);
    if (hit) { pr = hit; press.t = 1; regEl.textContent = MAPS[cur].regs[hit].name; regEl.classList.add('on'); tick(); } move(e); };
  const move = (e) => { if (!down) return; const nx = (e.clientX - box.left) / box.width - .5, ny = (e.clientY - box.top) / box.height - .5; ry.t = nx * 14; rx.t = -ny * 12; };
  c.onpointermove = move;
  c.onpointerup = c.onpointercancel = () => { down = false; rx.t = ry.t = 0; press.t = 0; pr = null; setTimeout(() => regEl.classList.remove('on'), 700); };

  let L = null; const layout = () => L;
  const stop = loop((dt, now) => {
    rx.step(dt); ry.step(dt); press.step(dt); tilt.style.transform = `perspective(1400px) rotateX(${(18 + rx.x).toFixed(2)}deg) rotateY(${ry.x.toFixed(2)}deg)`;
    const { g, w, h } = fit(c); g.clearRect(0, 0, w, h);
    const mw = Math.round(Math.min(w * .9, h * 1.05)), mh = Math.round(Math.min(h * .86, w * .8)); const R = rel(cur, mw, mh); L = { R, x: (w - mw) / 2, y: (h - mh) / 2 + 6 };
    /* Bauhaus furniture of the stage: a red disc behind, a black arc, the plinth line */
    const dx = w * .62, dy = h * .4, dr = Math.min(w, h) * .44; g.fillStyle = '#D7301F'; g.beginPath(); g.arc(dx, dy, dr, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#161616'; g.lineWidth = 1.5; g.beginPath(); g.arc(w * .5, h * .5, Math.min(w, h) * .47, Math.PI * .9, Math.PI * 2.05); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.05)'; g.beginPath(); g.ellipse(w / 2, h * .94, w * .36, 10, 0, 0, Math.PI * 2); g.fill();
    const t = now - t0, out = prev != null ? rel(prev, mw, mh) : null; const sinkDur = .36;
    if (out && t < sinkDur + .2) { const ord = riseOrder(out).reverse(); const lift = {}, al = {}; ord.forEach((r, i) => { const k = clamp((t - i * .03) / sinkDur); lift[r] = -10 * ease.inOut(k); al[r] = 1 - ease.inOut(k); });
      out.draw(g, L.x, L.y, { h0: 12, lift, alpha: r => al[r], paint: () => ({ a: 'region' }) }); }
    /* set down: each region drops from above as plaster and takes its colour on landing */
    const T = RM ? 9 : t - (out ? sinkDur * .7 : 0); const ord = riseOrder(R), lift = {}, al = {}, col = {};
    ord.forEach((r, i) => { const k = clamp((T - i * .085) / .5); const f = k < .72 ? 1 - ease.out(k / .72) * 1.06 : -.06 + .06 * ease.inOut((k - .72) / .28); lift[r] = 70 * Math.max(-.06, f); al[r] = clamp(k * 4); col[r] = clamp((k - .7) / .25); });
    if (pr) lift[pr] -= 8 * press.x;
    R.draw(g, L.x, L.y, { h0: 12, lift, alpha: r => al[r], paint: r => ({ a: 'plaster', b: 'region', t: col[r] }) });
  });
  return () => { stop(); off(); ro.disconnect(); };
}
