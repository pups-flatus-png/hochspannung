/* D · Rotary dial. The Bauhaus disc is a machined turntable with all maps cast into its rim. Turn it with a finger
   (or scroll, or the arrow keys): it carries momentum, and a ratchet clicks at every map. The map at the red pawl is
   lifted off the rim onto the centre of the disc, where its regions rise. */
import { MAPS, relief, rising, Spring, loop, fit, tick, facts, chev, clamp, ease } from './core.js';

export function mount(host, api) {
  host.innerHTML = `<canvas class="dl-cv" aria-hidden="true"></canvas><aside class="dl-info"></aside>
    <div class="dl-nav"><button class="dl-a" data-d="-1" aria-label="Previous map">${chev(-1)}</button><button class="dl-a" data-d="1" aria-label="Next map">${chev(1)}</button></div>`;
  const c = host.querySelector('.dl-cv'), info = host.querySelector('.dl-info'); const N = MAPS.length, STEP = Math.PI * 2 / N;
  const P = new Spring(api.i, 200, 26); let mode = 'rest', v = 0, det = api.i, setT = performance.now() / 1000, cache = new Map(), D = null, swap = 1;
  const rel = (j, w, h, o) => { const k = j + ':' + w + ':' + h; if (!cache.has(k)) cache.set(k, relief(MAPS[j], w, h, o)); return cache.get(k); };
  const showInfo = (i) => { info.innerHTML = facts(MAPS[i]); }; showInfo(det);
  const wrap = (i) => ((Math.round(i) % N) + N) % N;
  const goTo = (i) => { mode = 'snap'; P.t = i; };
  const off = api.on((i, src) => { if (src === 'dial') return; let t = Math.round(P.x); const d = ((i - wrap(t)) % N + N) % N; goTo(t + (d > N / 2 ? d - N : d)); });

  /* turning: the angle swept around the hub becomes dial travel */
  let down = false, a0 = 0, p0 = 0, la = 0, lt = 0, moved = 0;
  const ang = (e) => { const r = c.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - D.cy, e.clientX - r.left - D.cx); };
  c.onpointerdown = (e) => { if (!D) return; c.setPointerCapture(e.pointerId); down = true; a0 = la = ang(e); lt = e.timeStamp; p0 = P.x; v = 0; moved = 0; mode = 'drag'; };
  c.onpointermove = (e) => { if (!down) return; const a = ang(e); let da = a - la; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; la = a; moved += Math.abs(da);
    P.x -= da / STEP; const dt = Math.max(1, e.timeStamp - lt) / 1000; lt = e.timeStamp; v = .75 * v + .25 * (-da / STEP / dt); };
  c.onpointerup = c.onpointercancel = (e) => { if (!down) return; down = false;
    if (moved < .05) { /* a tap on the rim turns that map to the pawl */ const r = c.getBoundingClientRect(), x = e.clientX - r.left - D.cx, y = e.clientY - r.top - D.cy, rr = Math.hypot(x, y);
      if (rr > D.R * .66 && rr < D.R * 1.1) { let a = Math.atan2(y, x) - D.notch; a = Math.atan2(Math.sin(a), Math.cos(a)); const k = Math.round(a / STEP); goTo(Math.round(P.x) + k); return; } mode = 'snap'; P.t = Math.round(P.x); return; }
    mode = Math.abs(v) > .8 ? 'coast' : 'snap'; if (mode === 'snap') P.t = Math.round(P.x); P.v = 0; };
  let wt = 0; c.onwheel = (e) => { e.preventDefault(); P.x += (e.deltaY || e.deltaX) / 140; mode = 'drag'; clearTimeout(wt); wt = setTimeout(() => { mode = 'snap'; P.t = Math.round(P.x); P.v = 0; }, 120); };
  host.querySelectorAll('.dl-a').forEach(b => b.onclick = () => goTo(Math.round(P.t) + +b.dataset.d));
  const key = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') goTo(Math.round(P.t) + 1); if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') goTo(Math.round(P.t) - 1); }; addEventListener('keydown', key);

  const stop = loop((dt, now) => {
    if (mode === 'coast') { P.x += v * dt; v *= Math.exp(-dt * 2.6); if (Math.abs(v) < 1.2) { mode = 'snap'; P.t = Math.round(P.x + v * .2); P.v = v; } }
    else if (mode === 'snap') { P.step(dt); if (P.rest) { P.x = P.t; mode = 'rest'; setT = now; api.set(wrap(P.x), 'dial'); tick(true); } }
    const d2 = wrap(P.x); if (d2 !== det) { det = d2; swap = 0; showInfo(det); if (mode !== 'rest') tick(); }
    swap = Math.min(1, swap + dt / .32);
    const { g, w, h } = fit(c); g.clearRect(0, 0, w, h);
    const narrow = w < 560; const R = narrow ? Math.min(w * .46, h * .3) : Math.min(h * .47, w * .29); const cx = narrow ? w / 2 : Math.max(R + 8, w * .34), cy = narrow ? R + 14 : h / 2; const notch = -Math.PI / 2;
    D = { cx, cy, R, notch };
    /* the disc: a thick red turntable with an engraved rim scale; it turns with P */
    const rot = -P.x * STEP, T = 16;
    g.save(); g.shadowColor = 'rgba(70,30,15,.35)'; g.shadowBlur = 40; g.shadowOffsetY = 22; g.fillStyle = '#9A1E12'; g.beginPath(); g.arc(cx, cy + T, R, 0, Math.PI * 2); g.fill(); g.restore();
    g.fillStyle = '#9A1E12'; g.fillRect(cx - R, cy, R * 2, T);
    const dg = g.createRadialGradient(cx - R * .3, cy - R * .4, R * .1, cx, cy, R); dg.addColorStop(0, '#E2412F'); dg.addColorStop(1, '#CF2A1A'); g.fillStyle = dg; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,220,210,.5)'; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, R - 1, Math.PI * 1.05, Math.PI * 1.7); g.stroke();
    for (let k = 0; k < N * 4; k++) { const a = rot + notch + k * STEP / 4, major = k % 4 === 0, r1 = R - 4, r0 = R - (major ? 16 : 9); g.strokeStyle = major ? 'rgba(255,240,235,.85)' : 'rgba(255,240,235,.4)'; g.lineWidth = major ? 2 : 1;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
    /* inner plate: the paper well the lifted map sits in */
    const ri = R * .64; g.fillStyle = '#F2EFE7'; g.beginPath(); g.arc(cx, cy, ri, 0, Math.PI * 2); g.fill();
    const ig = g.createRadialGradient(cx, cy, ri * .7, cx, cy, ri); ig.addColorStop(0, 'rgba(0,0,0,0)'); ig.addColorStop(1, 'rgba(70,40,20,.22)'); g.fillStyle = ig; g.fill();
    /* the maps cast into the rim, sitting between the scale and the well */
    const ts = Math.round(R * .26), rr = (R + ri) / 2 - 2;
    for (let j = 0; j < N; j++) { let o = j - P.x; o = ((o % N) + N + N / 2) % N - N / 2; const a = notch + o * STEP, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, at = Math.abs(o) < .5;
      const tr = rel(j, ts, ts, { pad: 2, maxH: 8, dots: false, bevel: .7 }); g.save(); g.globalAlpha = at ? clamp(Math.abs(o) * 2 + (1 - swap)) : 1; tr.draw(g, x - ts / 2, y - ts / 2, { h0: 2, paint: () => ({ a: 'plaster' }), shadow: .5 }); g.restore(); }
    /* the pawl: fixed, black, points at the map being lifted */
    g.fillStyle = '#161616'; g.beginPath(); g.moveTo(cx - 13, cy - R - 20); g.lineTo(cx + 13, cy - R - 20); g.lineTo(cx, cy - R + 6); g.closePath(); g.fill();
    /* the lifted map: arrives from the rim (rises from the pawl to the centre), then its regions rise */
    const ms = Math.round(ri * 1.46); const M = rel(det, ms, ms, { pad: 6, maxH: 48, dot: Math.max(2, ms / 140) }); const k = ease.out(swap);
    const mx = cx - ms / 2, my = cy - ms / 2 + (1 - k) * -(rr * .55), sc = .45 + .55 * k;
    let lift = {}, paint = () => ({ a: 'plaster' }); if (mode === 'rest' && swap >= 1) { const rs = rising(M, now - setT - .05, { h: ms * .05 }); lift = rs.lift; paint = (r) => ({ a: 'plaster', b: 'region', t: rs.prog[r] }); }
    g.save(); g.globalAlpha = clamp(k * 1.6); M.draw(g, mx + ms * (1 - sc) / 2, my + ms * (1 - sc) / 2, { scale: sc, h0: 6 + 10 * (1 - k), lift, paint }); g.restore();
  });
  return () => { stop(); off(); removeEventListener('keydown', key); };
}
