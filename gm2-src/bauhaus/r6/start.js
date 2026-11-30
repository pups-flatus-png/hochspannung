/* GM2 Bauhaus round 6 — start screen, game setup and map picker.
   Review 5: "Braver, but following game logic": a pulse at a starting city, then the grid builds out across the whole
   network, slowly at first and faster and faster, lighting every city it reaches. Setup adds difficulty and the
   choice of Classic or Founders' Era (companies and their abilities only in Founders' Era). Picker: smooth map
   shapes (Voronoi regions inside a soft outline, not pixels) and rules as icons, title only, description on tap. */
import { DE } from '../../studio/state.js';
import { D } from '../../studio/director.js';
import { diagramLayout, octilinear } from '../world.js';
import { PAL, CO_BH, coMark } from './tokens.js';
import { MAPS } from './maps.js';
import { abilityIc, TAG } from './screen.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const MECH = 'cubic-bezier(.7,0,.2,1)';
const A = (el, kf, ms, o = {}) => el.animate(kf, { duration: D.reduced ? 1 : ms, easing: MECH, fill: 'both', ...o, delay: D.reduced ? 0 : (o.delay || 0) }).finished;
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export const LEVELS = [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']];

/* ---------- the logo: a G drawn as one route through all nine cities of a 3×3 grid, starting at a power plant ---------- */
const G_ROUTE = [[2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [1, 1]];
export function logoMark(size = 120, o = {}) { const p = (q) => 20 + q * 40; const d = 'M' + G_ROUTE.map(([x, y]) => `${p(x)} ${p(y)}`).join(' L');
  return `<svg class="gm-logo" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="Grid Master">
    <path class="gl-r" d="${d}" fill="none" stroke="${o.line || PAL.ink}" stroke-width="9" stroke-linejoin="miter" stroke-linecap="square" pathLength="1"/>
    ${G_ROUTE.slice(1, -1).map(([x, y], i) => `<rect class="gl-n" style="--i:${i}" x="${p(x) - 8}" y="${p(y) - 8}" width="16" height="16" fill="${o.node || PAL.ink}"/>`).join('')}
    <rect class="gl-e" x="${p(1) - 13}" y="${p(1) - 13}" width="26" height="26" fill="${PAL.red}"/>
    <circle class="gl-s" cx="${p(2)}" cy="${p(0)}" r="14" fill="${PAL.yellow}" stroke="${o.line || PAL.ink}" stroke-width="4"/></svg>`; }
export const wordmark = () => `<span class="gm-word"><b>Grid</b><b>Master</b></span>`;

/* ---------- map silhouette (round 6): each city owns its Voronoi cell, clipped to a soft outline made of discs.
   Straight white lines between regions, one ink outline round the land. ---------- */
let SIL = 0;
function clip(poly, M, Dv, lab) { const out = []; const f = (p) => (p.x - M[0]) * Dv[0] + (p.y - M[1]) * Dv[1];
  for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length]; const fa = f(a), fb = f(b);
    if (fa <= 0) out.push({ x: a.x, y: a.y, l: a.l });
    if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, l: fa <= 0 ? lab : a.l }); } }
  return out; }
export function silhouette(m, w = 520, hgt = 420, o = {}) { const id = 'sl' + (++SIL);
  const lat0 = m.c.reduce((a, p) => a + p[0], 0) / m.c.length; const k = Math.cos(lat0 * Math.PI / 180);
  const pts = m.c.map(([la, lo]) => [lo * k, -la]); const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); const pad = o.pad ?? 46;
  const s = Math.min((w - 2 * pad) / Math.max(.01, x1 - x0), (hgt - 2 * pad) / Math.max(.01, y1 - y0));
  const ox = (w - (x1 - x0) * s) / 2, oy = (hgt - (y1 - y0) * s) / 2; const P = pts.map(([x, y]) => [ox + (x - x0) * s, oy + (y - y0) * s]);
  const nn = P.map((p, i) => Math.min(...P.filter((_, j) => j !== i).map(q => Math.hypot(q[0] - p[0], q[1] - p[1])))).sort((a, b) => a - b); const r = Math.max(14, nn[Math.floor(nn.length * .6)] * 1.4);
  const reg = m.c.map(c => c[2]); const regCol = (q) => mix(m.regs[q]?.col || '#aaaaaa', '#F2EFE7', o.pale ?? .18);
  let cells = '', lines = '';
  P.forEach((p, i) => { let poly = [{ x: -10, y: -10, l: -1 }, { x: w + 10, y: -10, l: -1 }, { x: w + 10, y: hgt + 10, l: -1 }, { x: -10, y: hgt + 10, l: -1 }];
    P.forEach((q, j) => { if (j === i || Math.hypot(q[0] - p[0], q[1] - p[1]) > r * 6) return; poly = clip(poly, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [q[0] - p[0], q[1] - p[1]], j); });
    if (poly.length < 3) return; cells += `<path d="M${poly.map(v => `${v.x.toFixed(1)} ${v.y.toFixed(1)}`).join('L')}Z" fill="${regCol(reg[i])}" stroke="${regCol(reg[i])}" stroke-width="1"/>`;
    poly.forEach((v, n) => { const j = v.l; if (j > i && reg[j] !== reg[i]) { const b = poly[(n + 1) % poly.length]; lines += `M${v.x.toFixed(1)} ${v.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`; } }); });
  const disc = (rr, extra = '') => P.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}"${extra}/>`).join('');
  const sz = o.size || 9; const col = o.col || PAL.ink;
  return `<svg viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}" role="img" aria-label="${m.name}, ${m.c.length} cities in ${Object.keys(m.regs).length} regions">
    <defs><clipPath id="${id}">${disc(r)}</clipPath></defs><g fill="${col}">${disc(r + (o.stroke ?? 3))}</g>
    <g clip-path="url(#${id})">${cells}<path d="${lines}" stroke="#fff" stroke-width="${o.border ?? 2.2}" fill="none"/></g>
    ${P.map(([x, y]) => `<rect x="${(x - sz / 2).toFixed(1)}" y="${(y - sz / 2).toFixed(1)}" width="${sz}" height="${sz}" fill="${col}"/>`).join('')}</svg>`;
}

/* ---------- rules as icons ---------- */
const RI = {
  city: '<path d="M6 30V15L18 6l12 9v15z"/>', cycle: '<path d="M18 6a12 12 0 1 1-11 7" fill="none" stroke="currentColor" stroke-width="4"/><path d="M2 8l9-1-2 9z"/>',
  deck: '<rect x="4" y="11" width="20" height="20"/><rect x="9" y="6" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3"/>',
  jump: '<path d="M4 28C8 6 26 6 30 24" fill="none" stroke="currentColor" stroke-width="4"/><rect x="1" y="25" width="7" height="7"/><path d="M24 22l9 0-4 9z"/>',
  mine: '<path d="M4 30L18 8l14 22z"/><rect x="14" y="20" width="8" height="10" fill="var(--paper)"/>', nodisc: '<circle cx="18" cy="18" r="12" fill="none" stroke="currentColor" stroke-width="4"/><path d="M9 27L27 9" stroke="currentColor" stroke-width="4"/>',
  nuke: '<circle cx="18" cy="18" r="4"/><path d="M18 18L11 6a14 14 0 0 1 14 0zM18 18l14 0a14 14 0 0 1-7 12zM18 18L11 30a14 14 0 0 1-7-12z"/>',
  order: '<rect x="4" y="6" width="28" height="6"/><rect x="4" y="15" width="20" height="6"/><rect x="4" y="24" width="12" height="6"/>',
  plant: '<path d="M4 30V16l8 5v-5l8 5V8h6v22z"/>', res: '<rect x="4" y="18" width="12" height="12"/><rect x="20" y="18" width="12" height="12"/><rect x="12" y="4" width="12" height="12"/>',
  step: '<path d="M4 30V22h9v-8h9V6h10v24z"/>',
};
export const ruleIc = (ic, s = 36) => `<svg viewBox="0 0 36 36" width="${s}" height="${s}" fill="currentColor" aria-hidden="true">${RI[ic] || RI.plant}</svg>`;

/* ---------- the abstract network: every line of the map grows out from one starting city ---------- */
function network(W0, H0) { const dia = diagramLayout(.5); const ids = Object.keys(dia); const xs = ids.map(i => dia[i][0]), zs = ids.map(i => dia[i][1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2; const S = 50, rot = -Math.PI / 8;
  const pr = (x0, z0) => { const x = (x0 - cx) * S, z = (z0 - cz) * S; return [W0 * .71 + x * Math.cos(rot) - z * Math.sin(rot), H0 * .52 + x * Math.sin(rot) + z * Math.cos(rot)]; };
  const P = (id) => pr(dia[id][0], dia[id][1]);
  const path = (a, b) => { const o = octilinear(dia[a], dia[b]); const pa = P(a), pb = P(b); if (o.length !== 3) return `M${pa[0]} ${pa[1]}L${pb[0]} ${pb[1]}`; const pm = pr(o[1][0], o[1][1]); return `M${pa[0]} ${pa[1]}L${pm[0]} ${pm[1]}L${pb[0]} ${pb[1]}`; };
  /* the start: the city closest to the sun's centre that is on screen */
  const sun = [W0 * .74, H0 * .6]; const vis = ids.filter(id => { const [x, y] = P(id); return x > 520 && x < W0 - 40 && y > 40 && y < H0 - 40; });
  const first = (vis.length ? vis : ids).slice().sort((a, b) => Math.hypot(P(a)[0] - sun[0], P(a)[1] - sun[1]) - Math.hypot(P(b)[0] - sun[0], P(b)[1] - sun[1]))[0];
  const adj = {}; DE.edges.forEach(([a, b]) => { (adj[a] ||= []).push(b); (adj[b] ||= []).push(a); });
  const seen = new Set([first]), q = [first], order = []; while (q.length) { const x = q.shift(); for (const y of (adj[x] || []).slice().sort((u, v) => Math.hypot(P(u)[0] - P(x)[0], P(u)[1] - P(x)[1]) - Math.hypot(P(v)[0] - P(x)[0], P(v)[1] - P(x)[1]))) if (!seen.has(y)) { seen.add(y); q.push(y); order.push([x, y]); } }
  const [fx, fy] = P(first);
  return { first, order, svg: `<svg class="st-net st6" viewBox="0 0 ${W0} ${H0}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <circle class="sn-sun" cx="${sun[0]}" cy="${sun[1]}" r="330"/><rect class="sn-sq" x="${W0 * .52}" y="${-40}" width="150" height="150"/><g class="sn-base">${DE.edges.map(([a, b]) => `<path d="${path(a, b)}"/>`).join('')}</g>
    <g class="sn-grow">${order.map(([a, b]) => `<path d="${path(a, b)}" pathLength="1"/>`).join('')}</g>
    <g class="sn-city">${ids.map(id => { const [x, y] = P(id); return `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" data-id="${id}"/>`; }).join('')}</g>
    <g class="sn-pulse" style="transform:translate(${fx}px, ${fy}px)"><rect class="sn-p" x="-16" y="-16" width="32" height="32"/><rect class="sn-p" x="-16" y="-16" width="32" height="32"/><rect class="sn-st" x="-13" y="-13" width="26" height="26"/></g></svg>` }; }

export function mountStart(host, o = {}) {
  const W0 = 1180, H0 = 820; const root = h('div', 'bh3 bh4 bh5 bh6 start5'); Object.assign(root.style, { width: W0 + 'px', height: H0 + 'px' }); host.appendChild(root);
  const T = {}; let mapI = 0; const setup = { players: 4, me: 'kohle', rivals: ['eco', 'atom', 'petro', 'netz', 'recy'], level: 'normal', mode: 'classic', ...(o.setup || {}) };
  const net = network(W0, H0); const rs = o.resume;
  root.innerHTML = `${net.svg}
    <div class="s5-block" aria-hidden="true"></div>
    <section class="s5-panel">
      <div class="s5-logo">${logoMark(132)}${wordmark()}</div>
      <p class="s5-sub">Build a power network.<br>Outbid your rivals.<br>Power the most cities.</p>
      <nav class="s5-menu" aria-label="Start">
        ${rs ? `<button class="s5-cont"><span class="lbl">Continue</span><b>Round ${rs.round} · Germany</b><span class="s5-cos">${rs.cos.map(c => coMark(c, 26)).join('')}</span></button>` : ''}
        <button class="btn go s5-new">New game</button>
        <div class="s5-row"><button class="s5-l">How to play</button><button class="s5-l">Settings</button></div>
      </nav>
    </section>`;
  if (rs) root.querySelector('.s5-cont').onclick = () => o.onResume?.();
  const svg = root.querySelector('.st-net'); const paths = [...svg.querySelectorAll('.sn-grow path')]; const rect = (id) => svg.querySelector(`.sn-city rect[data-id="${id}"]`);
  /* the build-out: two pulses at the starting city, then line after line in breadth-first order; each line is quicker
     than the one before, every city lights as the grid reaches it. Hold, fade, start again. */
  let live = true; const timers = []; const later = (ms, f) => timers.push(setTimeout(() => live && f(), ms));
  const litKF = [{ fill: PAL.white, stroke: PAL.ink2, transform: 'scale(1)' }, { fill: PAL.yellow, stroke: PAL.ink, transform: 'scale(2)', offset: .35 }, { fill: PAL.ink, stroke: PAL.yellow, transform: 'scale(1)' }];
  const allLit = () => { paths.forEach(p => p.style.strokeDashoffset = 0); svg.querySelectorAll('.sn-city rect').forEach(r => r.classList.add('lit')); };
  function cycle() { if (!live) return; const anims = [];
    svg.querySelector('.sn-grow').style.opacity = 1; svg.querySelectorAll('.sn-city rect').forEach(r => r.classList.remove('lit'));
    const st = svg.querySelector('.sn-st'); anims.push(st.animate([{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'none' }], { duration: 500, easing: MECH, fill: 'both' }));
    svg.querySelectorAll('.sn-p').forEach((p, i) => anims.push(p.animate([{ transform: 'scale(1)', opacity: .9 }, { transform: 'scale(5)', opacity: 0 }], { duration: 1300, delay: 400 + i * 650, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both' })));
    anims.push(rect(net.first).animate(litKF, { duration: 600, delay: 600, easing: MECH, fill: 'forwards' }));
    let t = 1900; paths.forEach((p, i) => { const d = 26 + 640 * Math.pow(.88, i); const dur = Math.max(140, d * 1.7);
      anims.push(p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: dur, delay: t, easing: MECH, fill: 'both' }));
      anims.push(rect(net.order[i][1]).animate(litKF, { duration: 520, delay: t + dur * .8, easing: MECH, fill: 'forwards' })); t += d; });
    later(t + 4200, () => { svg.querySelector('.sn-grow').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: 'forwards' }).finished.then(() => { if (!live) return; anims.forEach(a => a.cancel()); svg.querySelector('.sn-grow').getAnimations().forEach(a => a.cancel()); later(400, cycle); }); });
    T.anims = anims; T.total = t; }
  if (o.still || D.reduced) allLit(); else cycle();
  if (!D.reduced) { A(root.querySelector('.s5-block'), [{ transform: 'scaleY(0)' }, { transform: 'none' }], 700);
    const lg = root.querySelector('.gm-logo'); lg.querySelector('.gl-r').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1100, delay: 300, easing: MECH, fill: 'both' });
    lg.querySelectorAll('.gl-n').forEach((n, i) => A(n, [{ transform: 'scale(0)' }, { transform: 'none' }], 260, { delay: 300 + 1100 * (i + 1) / 8 }));
    A(lg.querySelector('.gl-s'), [{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: .7 }, { transform: 'none' }], 500, { delay: 150 });
    A(lg.querySelector('.gl-e'), [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'none' }], 500, { delay: 1400 });
    root.querySelectorAll('.gm-word b').forEach((b, i) => A(b, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], 600, { delay: 700 + i * 160 }));
    A(root.querySelector('.s5-menu'), [{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 600, { delay: 1100 }); }
  root.querySelector('.s5-new').onclick = () => openSetup();

  /* ---------- second screen: game setup ---------- */
  const seg = (key, items, label) => `<div class="su-seg su-seg6" role="radiogroup" aria-label="${label}" data-k="${key}">${items.map(([v, t]) => `<button role="radio" aria-checked="${String(setup[key]) === String(v)}" data-v="${v}">${t}</button>`).join('')}</div>`;
  function openSetup() { const sh = h('div', 'setup setup6'); sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', 'New game');
    const draw = () => { const m = MAPS[mapI]; const rv = setup.rivals.slice(0, setup.players - 1); const fe = setup.mode === 'founders'; const lv = LEVELS.find(l => l[0] === setup.level)[1];
      sh.innerHTML = `<header class="su-h"><button class="su-back" aria-label="Back">‹</button><h2>New game</h2><span class="su-lg">${logoMark(44)}</span></header>
        <div class="su-grid">
          <section class="su-map"><span class="lbl">Map</span><button class="su-mapb"><span class="su-sil">${silhouette(m, 300, 300, { size: 7, pad: 30 })}</span><span class="su-mt"><b>${m.name}</b><span class="num">${m.c.length} cities · ${Object.keys(m.regs).length} regions</span><span class="su-r">${m.rules.length ? `${m.rules.length} special ${m.rules.length === 1 ? 'rule' : 'rules'}` : 'Standard rules'}</span><i>Change map ›</i></span></button></section>
          <div class="su-r2">
            <section class="su-pl"><span class="lbl">Players</span>${seg('players', [2, 3, 4, 5, 6].map(n => [n, `<span class="num">${n}</span>`]), 'Players')}</section>
            <section class="su-lv"><span class="lbl">Difficulty</span>${seg('level', LEVELS, 'Difficulty')}</section></div>
          <section class="su-mode"><span class="lbl">Game</span><div class="su-modes" role="radiogroup" aria-label="Game">
            <button role="radio" aria-checked="${!fe}" data-m="classic"><span class="su-mi" aria-hidden="true"><i></i><i></i><i></i><i></i></span><b>Classic</b><small>The board game's rules. Companies are colours only.</small></button>
            <button role="radio" aria-checked="${fe}" data-m="founders"><span class="su-mi fe" aria-hidden="true">${['kohle', 'eco', 'petro', 'netz'].map(c => coMark(c, 20)).join('')}</span><b>Founders' Era</b><small>Pick a company with its own ability.</small></button></div></section>
          ${fe ? `<section class="su-you"><span class="lbl">Your company</span><div class="su-cos" role="radiogroup" aria-label="Your company">${Object.keys(CO_BH).map(k => `<button role="radio" aria-checked="${k === setup.me}" data-co="${k}" style="--c:${CO_BH[k].col}">${coMark(k, 48)}<b>${CO_BH[k].name}</b><span class="su-ab">${abilityIc(k, 18)}<small>${TAG[k]}</small></span></button>`).join('')}</div></section>` : ''}
          <section class="su-rv"><span class="lbl">${fe ? 'Rivals' : 'At the table'}</span><ol>${fe ? '' : `<li class="me" style="--c:${CO_BH[setup.me].col}">${coMark(setup.me, 40)}<span><b>You</b><small>${CO_BH[setup.me].name}</small></span></li>`}${rv.map((k, i) => `<li style="--c:${CO_BH[k].col}">${coMark(k, 40)}<span><b>${CO_BH[k].name}</b><small>Computer · ${lv}</small></span>${fe ? `<button class="su-sw" data-i="${i}">Change</button>` : ''}</li>`).join('')}</ol></section>
        </div>
        <footer class="su-f"><button class="btn ghost su-cancel">Cancel</button><button class="btn go su-go">Start · ${m.name}</button></footer>`;
      sh.querySelector('.su-back').onclick = sh.querySelector('.su-cancel').onclick = close; sh.querySelector('.su-mapb').onclick = () => openPicker(draw);
      sh.querySelectorAll('.su-seg6').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => { const v = b.dataset.v; setup[g.dataset.k] = g.dataset.k === 'players' ? +v : v; draw(); }));
      sh.querySelectorAll('.su-modes button').forEach(b => b.onclick = () => { setup.mode = b.dataset.m; draw(); });
      sh.querySelectorAll('.su-cos button').forEach(b => b.onclick = () => { setup.me = b.dataset.co; const pool = Object.keys(CO_BH).filter(k => k !== setup.me); setup.rivals = [...setup.rivals.filter(k => k !== setup.me), ...pool.filter(k => !setup.rivals.includes(k))].slice(0, 5); draw(); });
      sh.querySelectorAll('.su-sw').forEach(b => b.onclick = () => { const i = +b.dataset.i; const used = new Set([setup.me, ...setup.rivals.slice(0, setup.players - 1)]); const pool = Object.keys(CO_BH).filter(k => !used.has(k)); if (!pool.length) return; const old = setup.rivals[i]; setup.rivals[i] = pool[0]; const j = setup.rivals.indexOf(pool[0], setup.players - 1); if (j >= 0) setup.rivals[j] = old; draw(); });
      sh.querySelector('.su-go').onclick = () => o.onPlay?.({ ...setup, rivals: setup.rivals.slice(0, setup.players - 1), map: m.id }); };
    const close = () => A(sh, [{ transform: 'none' }, { transform: 'translateX(100%)' }], 420).then(() => sh.remove());
    draw(); root.appendChild(sh); A(sh, [{ transform: 'translateX(100%)' }, { transform: 'none' }], 520); T.setup = { draw, close, state: setup }; return sh; }

  /* ---------- map picker: one big map at a time; regions, outline and the map's special rules as icons ---------- */
  function openPicker(after) { const pk = h('div', 'pk pk5 pk6'); pk.setAttribute('role', 'dialog'); pk.setAttribute('aria-label', 'Choose a map');
    pk.innerHTML = `<header class="pk-h"><span class="lbl">Choose a map</span><span class="pk-c num"></span><button class="pk-x" aria-label="Close">×</button></header>
      <div class="pk-track">${MAPS.map((m, i) => `<article class="pk-card${i === 0 ? ' ready' : ''}" aria-roledescription="slide" aria-label="${m.name}"><div class="pk-sil">${silhouette(m, 600, 520, { size: 10, stroke: 4, border: 2.6 })}</div>
        <div class="pk-t"><span class="num pk-i">${String(i + 1).padStart(2, '0')}</span><h2>${m.name}</h2><p class="num">${m.c.length} cities · ${Object.keys(m.regs).length} regions</p>
          <ul class="pk-regs">${Object.values(m.regs).map(r => `<li><i style="background:${mix(r.col, '#F2EFE7', .18)}"></i>${r.name}</li>`).join('')}</ul>
          <div class="pk-ri">${m.rules.length ? m.rules.map((r, j) => `<button class="pk-rule" aria-expanded="false" data-j="${j}">${ruleIc(r.ic, 34)}<b>${r.t}</b><span class="pk-rd">${r.d}</span></button>`).join('') : `<div class="pk-rule std">${ruleIc('order', 34)}<b>Standard rules</b></div>`}</div>
          ${i === 0 ? '<span class="pk-ok">Ready to play</span>' : '<span class="pk-soon">Arrives with the map port</span>'}</div></article>`).join('')}</div>
      <div class="pk-nav"><button class="pk-a" data-d="-1" aria-label="Previous map">‹</button><div class="pk-dots">${MAPS.map((_, i) => `<i data-i="${i}"></i>`).join('')}</div><button class="pk-a" data-d="1" aria-label="Next map">›</button><button class="btn go pk-use">Play this map</button></div>`;
    root.appendChild(pk); const tr = pk.querySelector('.pk-track'); let i = mapI, dx = 0, sx = null;
    pk.querySelectorAll('.pk-rule[data-j]').forEach(b => b.onclick = (e) => { e.stopPropagation(); const on = b.getAttribute('aria-expanded') !== 'true'; b.parentElement.querySelectorAll('.pk-rule').forEach(x => x.setAttribute('aria-expanded', 'false')); b.setAttribute('aria-expanded', on); });
    const go = (n, ms = 520) => { i = Math.max(0, Math.min(MAPS.length - 1, n)); tr.style.transition = D.reduced ? 'none' : `transform ${ms}ms ${MECH}`; tr.style.transform = `translateX(${-i * 100}%)`;
      pk.querySelector('.pk-c').textContent = `${i + 1} / ${MAPS.length}`; pk.querySelectorAll('.pk-dots i').forEach((d, j) => d.classList.toggle('on', j === i));
      const ok = i === 0; const u = pk.querySelector('.pk-use'); u.disabled = !ok; u.textContent = ok ? 'Play this map' : 'Not yet playable'; };
    go(i, 0);
    pk.querySelectorAll('.pk-a').forEach(b => b.onclick = () => go(i + +b.dataset.d)); pk.querySelectorAll('.pk-dots i').forEach(d => d.onclick = () => go(+d.dataset.i));
    tr.onpointerdown = (e) => { if (e.target.closest('.pk-rule')) return; sx = e.clientX; dx = 0; tr.setPointerCapture(e.pointerId); tr.style.transition = 'none'; };
    tr.onpointermove = (e) => { if (sx == null) return; dx = e.clientX - sx; tr.style.transform = `translateX(calc(${-i * 100}% + ${dx}px))`; };
    tr.onpointerup = () => { if (sx == null) return; sx = null; go(Math.abs(dx) > 60 ? i - Math.sign(dx) : i); };
    pk.onkeydown = (e) => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'Escape') close(); };
    const close = () => A(pk, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 420).then(() => pk.remove());
    pk.querySelector('.pk-x').onclick = close; pk.querySelector('.pk-use').onclick = () => { mapI = i; close(); after?.(); };
    A(pk, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 520); setTimeout(() => pk.querySelector('.pk-a[data-d="1"]').focus({ preventScroll: true }), 60);
    T.picker = { go, close }; }
  Object.assign(T, { root, R: { resize() {} }, openPicker, openSetup, destroy: () => { live = false; timers.forEach(clearTimeout); root.remove(); } });
  return T;
}
