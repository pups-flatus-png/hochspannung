/* GM2 Bauhaus round 5 — start screen, game setup and map picker.
   Review 4: "Make it much braver, the map should not be the centrepiece. Think of ways without a map or an abstract representation."
   Start: the logo (a G drawn as one route through a 3×3 grid of cities) and an abstract network: lines only, no land.
   The companies' grids grow across it one after another and their cities light up.
   Setup moves to a second screen. Picker: region colours, a border, and each map's special rules. */
import { createController } from '../../studio/play.js';
import { createAI } from '../../engine/ai.js';
import { DE } from '../../studio/state.js';
import { D } from '../../studio/director.js';
import { diagramLayout, octilinear } from '../world.js';
import { PAL, CO_BH, coMark } from './tokens.js';
import { MAPS } from './maps.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const MECH = 'cubic-bezier(.7,0,.2,1)';
const A = (el, kf, ms, o = {}) => el.animate(kf, { duration: D.reduced ? 1 : ms, easing: MECH, fill: 'both', ...o, delay: D.reduced ? 0 : (o.delay || 0) }).finished;
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

/* ---------- the logo: a G drawn as one route through all nine cities of a 3×3 grid, starting at a power plant ---------- */
const G_ROUTE = [[2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [1, 1]];
export function logoMark(size = 120, o = {}) { const p = (q) => 20 + q * 40; const d = 'M' + G_ROUTE.map(([x, y]) => `${p(x)} ${p(y)}`).join(' L');
  return `<svg class="gm-logo" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="Grid Master">
    <path class="gl-r" d="${d}" fill="none" stroke="${o.line || PAL.ink}" stroke-width="9" stroke-linejoin="miter" stroke-linecap="square" pathLength="1"/>
    ${G_ROUTE.slice(1, -1).map(([x, y], i) => `<rect class="gl-n" style="--i:${i}" x="${p(x) - 8}" y="${p(y) - 8}" width="16" height="16" fill="${o.node || PAL.ink}"/>`).join('')}
    <rect class="gl-e" x="${p(1) - 13}" y="${p(1) - 13}" width="26" height="26" fill="${PAL.red}"/>
    <circle class="gl-s" cx="${p(2)}" cy="${p(0)}" r="14" fill="${PAL.yellow}" stroke="${o.line || PAL.ink}" stroke-width="4"/></svg>`; }
export const wordmark = () => `<span class="gm-word"><b>Grid</b><b>Master</b></span>`;

/* ---------- map silhouette: land as blocks in region colours, an outer border, cities as squares ---------- */
export function silhouette(m, w = 520, hgt = 420, o = {}) {
  const lat0 = m.c.reduce((a, p) => a + p[0], 0) / m.c.length; const k = Math.cos(lat0 * Math.PI / 180);
  const pts = m.c.map(([la, lo]) => [lo * k, -la]); const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); const pad = 44;
  const s = Math.min((w - 2 * pad) / Math.max(.01, x1 - x0), (hgt - 2 * pad) / Math.max(.01, y1 - y0)); const g = o.cell || 10;
  const ox = (w - (x1 - x0) * s) / 2, oy = (hgt - (y1 - y0) * s) / 2;
  const P = pts.map(([x, y]) => [ox + (x - x0) * s, oy + (y - y0) * s]);
  const nn = P.map((p, i) => Math.min(...P.filter((_, j) => j !== i).map(q => Math.hypot(q[0] - p[0], q[1] - p[1])))).sort((a, b) => a - b); const R = Math.max(g * 2.6, nn[Math.floor(nn.length / 2)] * 1.3);
  const NI = Math.ceil(w / g), NJ = Math.ceil(hgt / g); const cell = new Map();
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) { const cx = (i + .5) * g, cy = (j + .5) * g; let bd = 1e9, bi = -1;
    P.forEach((p, n) => { const d = Math.hypot(p[0] - cx, p[1] - cy); if (d < bd) { bd = d; bi = n; } }); if (bd <= R) cell.set(i + ',' + j, m.c[bi][2]); }
  const regCol = (r) => o.mono ? (o.monoCol || PAL.paper3) : mix(m.regs[r]?.col || '#aaaaaa', '#F2EFE7', .38);
  let rects = '', inner = '', outer = '';
  for (const [key, r] of cell) { const [i, j] = key.split(',').map(Number); const x = i * g, y = j * g; rects += `<rect x="${x}" y="${y}" width="${g + .4}" height="${g + .4}" fill="${regCol(r)}"/>`;
    const nb = (di, dj) => cell.get((i + di) + ',' + (j + dj));
    for (const [di, dj, ax, ay, bx, by] of [[-1, 0, x, y, x, y + g], [1, 0, x + g, y, x + g, y + g], [0, -1, x, y, x + g, y], [0, 1, x, y + g, x + g, y + g]]) { const n = nb(di, dj);
      if (n == null) outer += `M${ax} ${ay}L${bx} ${by}`; else if (n !== r && (di > 0 || dj > 0)) inner += `M${ax} ${ay}L${bx} ${by}`; } }
  const sz = o.size || 9; const col = o.col || PAL.ink;
  return `<svg viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}" role="img" aria-label="${m.name}, ${m.c.length} cities in ${Object.keys(m.regs).length} regions">
    ${rects}<path d="${inner}" stroke="#fff" stroke-width="1.6" fill="none"/><path d="${outer}" stroke="${col}" stroke-width="3" stroke-linecap="square" fill="none"/>
    ${P.map(([x, y]) => `<rect x="${x - sz / 2}" y="${y - sz / 2}" width="${sz}" height="${sz}" fill="${col}"/>`).join('')}</svg>`;
}

/* ---------- the abstract network: lines and nodes only, rotated and cropped, growing company grids ---------- */
function network(V, W0, H0) { const dia = diagramLayout(.5); const ids = Object.keys(dia); const xs = ids.map(i => dia[i][0]), zs = ids.map(i => dia[i][1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2; const S = 50, rot = -Math.PI / 8;
  const P = (id) => { const x = (dia[id][0] - cx) * S, z = (dia[id][1] - cz) * S; return [W0 * .71 + x * Math.cos(rot) - z * Math.sin(rot), H0 * .52 + x * Math.sin(rot) + z * Math.cos(rot)]; };
  const path = (a, b) => { const A2 = dia[a], B2 = dia[b]; const o = octilinear(A2, B2); const mid = o.length === 3 ? o[1] : null; const pa = P(a), pb = P(b);
    if (!mid) return `M${pa[0]} ${pa[1]}L${pb[0]} ${pb[1]}`; const x = (mid[0] - cx) * S, z = (mid[1] - cz) * S; const pm = [W0 * .71 + x * Math.cos(rot) - z * Math.sin(rot), H0 * .52 + x * Math.sin(rot) + z * Math.cos(rot)];
    return `M${pa[0]} ${pa[1]}L${pm[0]} ${pm[1]}L${pb[0]} ${pb[1]}`; };
  /* decorative grids: each company grows a tree of 9 cities from its own corner of the country */
  const adj = {}; DE.edges.forEach(([a, b]) => { (adj[a] ||= []).push(b); (adj[b] ||= []).push(a); }); const taken = new Set();
  const nets = ['kohle', 'eco', 'petro', 'netz'].map((co, k) => { const p = { co }; const st = ['hamburg', 'berlin', 'koeln', 'muenchen', 'frankfurt', 'dresden'][k]; const cities = [st], links = []; taken.add(st);
    for (let n = 0; n < 8; n++) { let best = null; for (const c of cities) for (const d of adj[c] || []) if (!taken.has(d)) { const dd = Math.hypot(dia[d][0] - dia[st][0], dia[d][1] - dia[st][1]); if (!best || dd < best[2]) best = [c, d, dd]; }
      if (!best) break; taken.add(best[1]); cities.push(best[1]); links.push([best[0], best[1]]); } return { co: p.co, links, cities }; });
  return `<svg class="st-net" viewBox="0 0 ${W0} ${H0}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <circle class="sn-sun" cx="${W0 * .74}" cy="${H0 * .6}" r="330"/><rect class="sn-sq" x="${W0 * .52}" y="${-40}" width="150" height="150"/><g class="sn-base">${DE.edges.map(([a, b]) => `<path d="${path(a, b)}"/>`).join('')}</g>
    ${nets.map((n, k) => `<g class="sn-co" data-k="${k}" style="--c:${CO_BH[n.co].col}">${n.links.map(([a, b], i) => `<path d="${path(a, b)}" pathLength="1" style="--i:${i}"/>`).join('')}</g>`).join('')}
    <g class="sn-city">${ids.map(id => { const [x, y] = P(id); const own = nets.findIndex(n => n.cities.includes(id)); return `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" data-own="${own}"/>`; }).join('')}</g></svg>`; }

export function mountStart(host, o = {}) {
  const W0 = 1180, H0 = 820; const root = h('div', 'bh3 bh4 bh5 start5'); Object.assign(root.style, { width: W0 + 'px', height: H0 + 'px' }); host.appendChild(root);
  const C = createController({ players: 4, humans: [0], seed: o.seed || 2031 }); const AI = createAI(C.E); let g = 0;
  while (!(C.ES.round >= 7) && C.ES.fsm !== 'GAME_OVER' && g++ < 9000) C.ES = C.E.apply(C.ES, AI.decide(C.ES, C.E.actor(C.ES))).state;
  const V = C.view(); let mapI = 0; const setup = { players: 4, me: 'kohle', rivals: ['eco', 'atom', 'petro'] };
  root.innerHTML = `${network(V, W0, H0)}
    <div class="s5-block" aria-hidden="true"></div>
    <section class="s5-panel">
      <div class="s5-logo">${logoMark(132)}${wordmark()}</div>
      <p class="s5-sub">Build a power network.<br>Outbid your rivals.<br>Power the most cities.</p>
      <nav class="s5-menu" aria-label="Start">
        <button class="s5-cont"><span class="lbl">Continue</span><b>Round 7 · Germany</b><span class="s5-cos">${V.players.map(p => coMark(p.co, 26)).join('')}</span></button>
        <button class="btn go s5-new">New game</button>
        <div class="s5-row"><button class="s5-l">How to play</button><button class="s5-l">Settings</button></div>
      </nav>
    </section>`;
  const net = root.querySelector('.st-net'); const groups = [...net.querySelectorAll('.sn-co')];
  /* the grids grow one company at a time; cities fill when their company reaches them */
  let live = true; const grow = async () => { let k = 0;
    while (live) { const gr = groups[k % groups.length]; const co = +gr.dataset.k; const ps = [...gr.querySelectorAll('path')];
      if (D.reduced) { groups.forEach(x => x.querySelectorAll('path').forEach(p => p.style.strokeDashoffset = 0)); net.querySelectorAll('.sn-city rect').forEach(r => { if (+r.dataset.own >= 0) r.classList.add('lit'); }); return; }
      for (const p of ps) { if (!live) return; await p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 420, easing: MECH, fill: 'forwards' }).finished; }
      net.querySelectorAll(`.sn-city rect[data-own="${co}"]`).forEach((r, i) => { r.classList.add('lit'); r.animate([{ transform: 'scale(1.8)' }, { transform: 'none' }], { duration: 400, delay: i * 80, easing: MECH }); });
      await new Promise(r => setTimeout(r, 900)); k++;
      if (k % groups.length === 0) { await new Promise(r => setTimeout(r, 6000)); if (!live) return; await Promise.all(groups.map(x => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' }).finished));
        groups.forEach(x => { x.getAnimations().forEach(a => a.cancel()); x.querySelectorAll('path').forEach(p => p.getAnimations().forEach(a => a.cancel())); }); net.querySelectorAll('.sn-city rect').forEach(r => r.classList.remove('lit')); } } };
  if (o.still) { groups.forEach(x => x.querySelectorAll('path').forEach(p => p.style.strokeDashoffset = 0)); net.querySelectorAll('.sn-city rect').forEach(r => { if (+r.dataset.own >= 0) r.classList.add('lit'); }); } else grow();
  if (!D.reduced) { A(root.querySelector('.s5-block'), [{ transform: 'scaleY(0)' }, { transform: 'none' }], 700);
    const lg = root.querySelector('.gm-logo'); lg.querySelector('.gl-r').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1100, delay: 300, easing: MECH, fill: 'both' });
    lg.querySelectorAll('.gl-n').forEach((n, i) => A(n, [{ transform: 'scale(0)' }, { transform: 'none' }], 260, { delay: 300 + 1100 * (i + 1) / 8 }));
    A(lg.querySelector('.gl-s'), [{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: .7 }, { transform: 'none' }], 500, { delay: 150 });
    A(lg.querySelector('.gl-e'), [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'none' }], 500, { delay: 1400 });
    root.querySelectorAll('.gm-word b').forEach((b, i) => A(b, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 600, { delay: 700 + i * 160 }));
    A(root.querySelector('.s5-menu'), [{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 600, { delay: 1100 }); }
  root.querySelector('.s5-new').onclick = () => openSetup();

  /* ---------- second screen: game setup ---------- */
  function openSetup() { const sh = h('div', 'setup'); sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', 'New game');
    const draw = () => { const m = MAPS[mapI]; const rv = setup.rivals.slice(0, setup.players - 1);
      sh.innerHTML = `<header class="su-h"><button class="su-back" aria-label="Back">‹</button><h2>New game</h2><span class="su-lg">${logoMark(44)}</span></header>
        <div class="su-grid">
          <section class="su-map"><span class="lbl">Map</span><button class="su-mapb"><span class="su-sil">${silhouette(m, 300, 300, { cell: 8, size: 7 })}</span><span class="su-mt"><b>${m.name}</b><span class="num">${m.c.length} cities · ${Object.keys(m.regs).length} regions</span><span class="su-r">${m.rules.length ? `${m.rules.length} special ${m.rules.length === 1 ? 'rule' : 'rules'}` : 'Standard rules'}</span><i>Change map ›</i></span></button></section>
          <section class="su-pl"><span class="lbl">Players</span><div class="su-seg" role="radiogroup" aria-label="Players">${[2, 3, 4, 5, 6].map(n => `<button role="radio" aria-checked="${n === setup.players}" data-n="${n}" class="num">${n}</button>`).join('')}</div>
            <p class="su-note">You and ${setup.players - 1} ${setup.players === 2 ? 'rival' : 'rivals'}. Regions in play: ${[3, 3, 4, 5, 5, 6][setup.players - 1] ?? 5}.</p></section>
          <section class="su-you"><span class="lbl">Your company</span><div class="su-cos" role="radiogroup" aria-label="Your company">${Object.keys(CO_BH).map(k => `<button role="radio" aria-checked="${k === setup.me}" data-co="${k}" style="--c:${CO_BH[k].col}">${coMark(k, 52)}<b>${CO_BH[k].name}</b><small>${CO_BH[k].ability}</small></button>`).join('')}</div></section>
          <section class="su-rv"><span class="lbl">Rivals</span><ol>${rv.map((k, i) => `<li style="--c:${CO_BH[k].col}">${coMark(k, 40)}<span><b>${CO_BH[k].name}</b><small>Computer · ${['steady', 'aggressive', 'thrifty', 'steady', 'aggressive'][i]}</small></span><button class="su-sw" data-i="${i}">Change</button></li>`).join('')}</ol></section>
        </div>
        <footer class="su-f"><button class="btn ghost su-cancel">Cancel</button><button class="btn go">Start · ${m.name}</button></footer>`;
      sh.querySelector('.su-back').onclick = sh.querySelector('.su-cancel').onclick = close; sh.querySelector('.su-mapb').onclick = () => openPicker(draw);
      sh.querySelectorAll('.su-seg button').forEach(b => b.onclick = () => { setup.players = +b.dataset.n; draw(); });
      sh.querySelectorAll('.su-cos button').forEach(b => b.onclick = () => { setup.me = b.dataset.co; const pool = Object.keys(CO_BH).filter(k => k !== setup.me); setup.rivals = [...setup.rivals.filter(k => k !== setup.me), ...pool.filter(k => !setup.rivals.includes(k))].slice(0, 5); draw(); });
      sh.querySelectorAll('.su-sw').forEach(b => b.onclick = () => { const i = +b.dataset.i; const used = new Set([setup.me, ...setup.rivals.slice(0, setup.players - 1)]); const pool = Object.keys(CO_BH).filter(k => !used.has(k)); if (!pool.length) return; const old = setup.rivals[i]; setup.rivals[i] = pool[0]; const j = setup.rivals.indexOf(pool[0], setup.players - 1); if (j >= 0) setup.rivals[j] = old; draw(); }); };
    const close = () => A(sh, [{ transform: 'none' }, { transform: 'translateX(100%)' }], 420).then(() => sh.remove());
    draw(); root.appendChild(sh); A(sh, [{ transform: 'translateX(100%)' }, { transform: 'none' }], 520); T.setup = { draw, close }; return sh; }

  /* ---------- map picker: one big map at a time; regions, border and the map's special rules ---------- */
  function openPicker(after) { const pk = h('div', 'pk pk5'); pk.setAttribute('role', 'dialog'); pk.setAttribute('aria-label', 'Choose a map');
    pk.innerHTML = `<header class="pk-h"><span class="lbl">Choose a map</span><span class="pk-c num"></span><button class="pk-x" aria-label="Close">×</button></header>
      <div class="pk-track">${MAPS.map((m, i) => `<article class="pk-card${i === 0 ? ' ready' : ''}" aria-roledescription="slide" aria-label="${m.name}"><div class="pk-sil">${silhouette(m, 600, 520)}</div>
        <div class="pk-t"><span class="num pk-i">${String(i + 1).padStart(2, '0')}</span><h2>${m.name}</h2><p class="num">${m.c.length} cities · ${Object.keys(m.regs).length} regions</p>
          <ul class="pk-regs">${Object.values(m.regs).map(r => `<li><i style="background:${mix(r.col, '#F2EFE7', .38)}"></i>${r.name}</li>`).join('')}</ul>
          <div class="pk-rules"><span class="lbl">${m.rules.length ? `Special ${m.rules.length === 1 ? 'rule' : 'rules'}` : 'Rules'}</span>${m.rules.length ? `<ol>${m.rules.map(r => `<li><b>${r.t}</b><span>${r.d}</span></li>`).join('')}</ol>` : '<p>Standard rules. No changes on this map.</p>'}</div>
          ${i === 0 ? '<span class="pk-ok">Ready to play</span>' : '<span class="pk-soon">Arrives with the map port</span>'}</div></article>`).join('')}</div>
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
    pk.querySelector('.pk-x').onclick = close; pk.querySelector('.pk-use').onclick = () => { mapI = i; close(); after?.(); };
    A(pk, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 520); setTimeout(() => pk.querySelector('.pk-a[data-d="1"]').focus({ preventScroll: true }), 60);
    T.picker = { go, close }; }
  const T = { root, R: { resize() {} }, openPicker, openSetup, destroy: () => { live = false; root.remove(); } };
  return T;
}
