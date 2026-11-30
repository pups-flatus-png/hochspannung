/* GM2 Bauhaus round 4 — start screen and map picker.
   Start: the 3D map turns slowly behind a printed title panel. Map picker: one big map at a time; swipe, arrow keys or the arrows. */
import { createController } from '../../studio/play.js';
import { createAI } from '../../engine/ai.js';
import { createRenderer } from '../../studio/gl.js';
import { attachCamera } from '../../studio/world.js';
import { D } from '../../studio/director.js';
import { createStage } from './stage.js';
import { PAL, CO_BH, coMark } from './tokens.js';
import { MAPS } from './maps.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const MECH = 'cubic-bezier(.7,0,.2,1)';
const A = (el, kf, ms, o = {}) => el.animate(kf, { duration: D.reduced ? 1 : ms, easing: MECH, fill: 'both', ...o, delay: D.reduced ? 0 : (o.delay || 0) }).finished;

/* a map as a printed silhouette: every city a square on a coarse grid, the grid itself faint */
export function silhouette(m, w = 520, hgt = 420, o = {}) {
  const lat0 = m.c.reduce((a, p) => a + p[0], 0) / m.c.length; const k = Math.cos(lat0 * Math.PI / 180);
  const pts = m.c.map(([la, lo]) => [lo * k, -la]); const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); const pad = 30;
  const s = Math.min((w - 2 * pad) / Math.max(.01, x1 - x0), (hgt - 2 * pad) / Math.max(.01, y1 - y0)); const g = 14;
  const ox = (w - (x1 - x0) * s) / 2, oy = (hgt - (y1 - y0) * s) / 2;
  const q = pts.map(([x, y]) => [Math.round((ox + (x - x0) * s) / g) * g, Math.round((oy + (y - y0) * s) / g) * g]);
  const sz = o.size || 12, col = o.col || PAL.ink;
  return `<svg viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}" role="img" aria-label="${m.name}, ${m.c.length} cities">
    ${q.map(([x, y]) => `<rect x="${x - sz / 2}" y="${y - sz / 2}" width="${sz}" height="${sz}" fill="${col}"/>`).join('')}</svg>`;
}

export function mountStart(host, o = {}) {
  const W0 = 1180, H0 = 820; const root = h('div', 'bh3 bh4 start'); Object.assign(root.style, { width: W0 + 'px', height: H0 + 'px' }); host.appendChild(root);
  const C = createController({ players: 4, humans: [0], seed: o.seed || 2031 }); const AI = createAI(C.E); let g = 0;
  while (!(C.ES.round >= 6) && C.ES.fsm !== 'GAME_OVER' && g++ < 9000) C.ES = C.E.apply(C.ES, AI.decide(C.ES, C.E.actor(C.ES))).state;
  const V = C.view(); let mapI = 0; let players = 4;
  root.innerHTML = `<div class="st-world"><canvas></canvas></div>
    <section class="st-panel">
      <div class="st-shapes" aria-hidden="true"><i class="c"></i><i class="s"></i><i class="t"></i></div>
      <h1 class="st-title"><span>Grid</span><span>Master</span></h1>
      <p class="st-sub">Build a power network. Outbid your rivals. Power the most cities.</p>
      <div class="st-map"><span class="lbl">Map</span><button class="st-mapb"><b class="st-mapn">${MAPS[0].name}</b><span class="num">${MAPS[0].c.length} cities</span><i aria-hidden="true">›</i></button></div>
      <div class="st-pl"><span class="lbl">Players</span><div class="st-seg" role="radiogroup" aria-label="Players">${[2, 3, 4, 5, 6].map(n => `<button role="radio" aria-checked="${n === 4}" data-n="${n}" class="num">${n}</button>`).join('')}</div></div>
      <div class="st-rv"><span class="lbl">Rivals</span><div class="st-cos">${Object.keys(CO_BH).slice(1, 4).map(k => coMark(k, 40)).join('')}</div></div>
      <div class="st-go"><button class="btn ghost">Continue</button><button class="btn go">New game</button></div>
    </section>`;
  const cv = root.querySelector('canvas'); const R = createRenderer(cv, { shadowSize: 2048, post: true, preserve: !!o.preserve });
  const W = createStage(R, V, { plantType: (n) => C.E.PLANTS[n].type, style: o.style || 'relief', me: V.players[0].co });
  const cam = attachCamera(R, cv, { onMove: () => {}, lim: { dist: [8, 90], x: [-14, 14], z: [-14, 14], pitch: [.3, 1.35] } });
  const asp = () => cv.clientWidth / Math.max(1, cv.clientHeight); R.resize();
  const base = W.frameAll(asp()); const t0 = performance.now(); let live = true;
  const spin = () => { if (!live) return; const t = D.reduced ? 0 : (performance.now() - t0) / 1000; cam.set({ ...base, tx: base.tx + 2.2, pitch: .78, dist: base.dist * .86, yaw: -.5 + t * .05 }, true); R.invalidate(); requestAnimationFrame(spin); };
  const stop = R.hold(); spin();
  root.querySelectorAll('.st-seg button').forEach(b => b.onclick = () => { players = +b.dataset.n; root.querySelectorAll('.st-seg button').forEach(x => x.setAttribute('aria-checked', x === b)); });
  root.querySelector('.st-mapb').onclick = () => openPicker();
  if (!D.reduced) { const p = root.querySelector('.st-panel'); A(p, [{ transform: 'translateX(-104%)' }, { transform: 'none' }], 800);
    A(root.querySelector('.st-title'), [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], 700, { delay: 400 });
    root.querySelectorAll('.st-shapes i').forEach((e, i) => A(e, [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'none' }], 600, { delay: 600 + i * 120 })); }

  /* ---------- map picker ---------- */
  function openPicker() { const pk = h('div', 'pk'); pk.setAttribute('role', 'dialog'); pk.setAttribute('aria-label', 'Choose a map');
    pk.innerHTML = `<header class="pk-h"><span class="lbl">Choose a map</span><span class="pk-c num"></span><button class="pk-x" aria-label="Close">×</button></header>
      <div class="pk-track">${MAPS.map((m, i) => `<article class="pk-card${i === 0 ? ' ready' : ''}" aria-roledescription="slide" aria-label="${m.name}"><div class="pk-sil">${silhouette(m, 560, 470, { col: i === 0 ? PAL.ink : PAL.ink2 })}</div>
        <div class="pk-t"><span class="num pk-i">${String(i + 1).padStart(2, '0')}</span><h2>${m.name}</h2><p class="num">${m.c.length} cities</p>${i === 0 ? '<span class="pk-ok">Ready to play</span>' : '<span class="pk-soon">Arrives with the map port</span>'}</div></article>`).join('')}</div>
      <div class="pk-nav"><button class="pk-a" data-d="-1" aria-label="Previous map">‹</button><div class="pk-dots">${MAPS.map((_, i) => `<i data-i="${i}"></i>`).join('')}</div><button class="pk-a" data-d="1" aria-label="Next map">›</button><button class="btn go pk-use">Play this map</button></div>`;
    root.appendChild(pk); const tr = pk.querySelector('.pk-track'); let i = mapI, dx = 0, sx = null;
    const go = (n, ms = 520) => { i = Math.max(0, Math.min(MAPS.length - 1, n)); tr.style.transition = D.reduced ? 'none' : `transform ${ms}ms ${MECH}`; tr.style.transform = `translateX(${-i * 100}%)`;
      pk.querySelector('.pk-c').textContent = `${i + 1} / ${MAPS.length}`; pk.querySelectorAll('.pk-dots i').forEach((d, j) => d.classList.toggle('on', j === i));
      const ok = i === 0; const u = pk.querySelector('.pk-use'); u.disabled = !ok; u.textContent = ok ? 'Play this map' : 'Not yet playable'; };
    go(i, 0);
    pk.querySelectorAll('.pk-a').forEach(b => b.onclick = () => go(i + +b.dataset.d)); pk.querySelectorAll('.pk-dots i').forEach(d => d.onclick = () => go(+d.dataset.i));
    tr.onpointerdown = (e) => { sx = e.clientX; dx = 0; tr.setPointerCapture(e.pointerId); tr.style.transition = 'none'; };
    tr.onpointermove = (e) => { if (sx == null) return; dx = e.clientX - sx; tr.style.transform = `translateX(calc(${-i * 100}% + ${dx}px))`; };
    tr.onpointerup = () => { if (sx == null) return; sx = null; go(Math.abs(dx) > 60 ? i - Math.sign(dx) : i); };
    pk.onkeydown = (e) => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'Escape') close(); };
    const close = () => A(pk, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 420).then(() => pk.remove());
    pk.querySelector('.pk-x').onclick = close; pk.querySelector('.pk-use').onclick = () => { mapI = i; root.querySelector('.st-mapn').textContent = MAPS[i].name; close(); };
    A(pk, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 520); setTimeout(() => pk.querySelector('.pk-a[data-d="1"]').focus({ preventScroll: true }), 60);
    T.picker = { go, close }; }
  const T = { root, R, openPicker, destroy: () => { live = false; stop(); R.destroy(); root.remove(); } };
  return T;
}
