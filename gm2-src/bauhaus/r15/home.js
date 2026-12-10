/* GM2 Bauhaus round 9 — home.
   Review 8: "build up power generation and power-line silhouettes from bottom to top, with Grid Master on top";
   centred, calmer composition; a smaller sun; wind, solar and a skyline; a printed grain; daylight from the plant;
   a bigger PLAY. The poster then turns into the menu (the title travels to the menu, the scene steps aside).
   Menu: Continue only for a saved game (round, company, cities, cash, rank), New game, How to play, Statistics,
   Settings, as panels over the menu; on the right the real German grid with many pulses — tap a city for a big one.
   Everything drawn in code. Reduced motion shows finished states and never loops. */
import { D } from '../../studio/director.js';
import { DE } from '../../studio/state.js';
import { CO_BH, coMark, MAP } from './tokens.js';
import { confirm2 } from './screen.js';
import { statsHTML } from './stats13.js';
import { setLang } from './i18n.js';
import { MAPS } from './maps.js';
import { SCEN } from './scen18.js';

const W = 1180, H = 820, HZ = 560;
export const HC = { paper: '#EEEDE8', ink: '#161616', red: '#D7301F', blue: '#24587F', yellow: '#F1BE00', night: '#121212', smoke: '#E2DCCD', dark: '#2B2B2B', ink2: '#3A3936' };
const f1 = (v) => +(+v).toFixed(1);
const cl = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
const ease = (x) => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const out = (x) => { x = cl(x); return 1 - Math.pow(1 - x, 3); };
const back = (x) => { x = cl(x); const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const smooth = (x) => { x = cl(x); return x * x * (3 - 2 * x); };

/* ---------- geometry ---------- */
function pylon(x, by, h) {
  const top = by - h, nk = by - h * .6, w = h * .17, wn = h * .045;
  const hw = (y) => y >= nk ? wn + (w - wn) * (y - nk) / (by - nk) : wn * (y - top) / (nk - top);
  const L = (y) => `${f1(x - hw(y))} ${f1(y)}`, R = (y) => `${f1(x + hw(y))} ${f1(y)}`;
  const legs = `M${L(by)}L${L(nk)}L${x} ${f1(top)}L${R(nk)}L${R(by)}`;
  const a1 = by - h * .66, a2 = by - h * .83, s1 = h * .27, s2 = h * .2, ins = h * .045, dp = h * .045;
  let lat = ''; const lv = [0, .3, .55, .78, 1].map(k => by - (by - nk) * k);
  for (let k = 0; k < lv.length - 1; k++) { const a = lv[k], b = lv[k + 1]; lat += `M${L(a)}L${R(b)}M${R(a)}L${L(b)}M${L(b)}L${R(b)}`; }
  const up = [nk, a1 + dp, a1, a2 + dp, a2]; for (let k = 0; k < up.length - 1; k++) { const a = up[k], b = up[k + 1]; lat += `M${L(a)}L${R(b)}M${R(a)}L${L(b)}`; }
  for (const [ay, s] of [[a1, s1], [a2, s2]]) { lat += `M${f1(x - s)} ${f1(ay)}L${f1(x + s)} ${f1(ay)}`;
    for (const sg of [-1, 1]) { const tx = x + sg * s, ix = x + sg * hw(ay + dp); lat += `M${f1(tx)} ${f1(ay)}L${f1(ix)} ${f1(ay + dp)}M${f1(tx)} ${f1(ay)}L${f1(tx)} ${f1(ay + ins)}`; } }
  return { legs, lat, sw: Math.max(1.1, h * .011), tips: [[x - s1, a1 + ins], [x + s1, a1 + ins], [x - s2, a2 + ins], [x + s2, a2 + ins]] };
}
const sag = (a, b, k = .06) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return `Q${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2 + d * k)} ${f1(b[0])} ${f1(b[1])}`; };
const seg = (a, b, k) => `M${f1(a[0])} ${f1(a[1])}${sag(a, b, k)}`;
const PL = pylon(118, 664, 340), PR = pylon(1062, 664, 340);
const SUN = { x: 936, y: 404, r: 70 };
const BLUE = `M120 ${HZ}V332Q120 292 160 292H1020Q1060 292 1060 332V${HZ}Z`;
/* the grid: feeders from the plant to both pylons, then out of the picture on both sides */
const FEED = [seg([482, 476], PL.tips[1], .05), seg([600, 432], PL.tips[3], .05), seg([698, 476], PR.tips[0], .05), seg([700, 432], PR.tips[2], .05)];
const OUT = [seg(PL.tips[0], [-30, PL.tips[0][1] + 50], .04), seg(PL.tips[2], [-30, PL.tips[2][1] + 46], .04), seg(PR.tips[1], [W + 30, PR.tips[1][1] + 50], .04), seg(PR.tips[3], [W + 30, PR.tips[3][1] + 46], .04)];
const CABLES = [...FEED, ...OUT];
/* the scene as parts that rise from the ground one after the other: [time, base y, day markup, night markup] */
const r = (x, y, w, h, f, a = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${a}/>`;
const rn = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const blade = (cx, cy, L) => [0, 120, 240].map(a => `<path d="M${cx} ${cy}L${f1(cx - 4)} ${f1(cy - L * .25)}L${cx} ${cy - L}L${f1(cx + 3)} ${f1(cy - L * .3)}Z" transform="rotate(${a} ${cx} ${cy})"/>`).join('');
const TURB = [[372, 330, 58], [438, 384, 44]];
const PANELS = [0, 1, 2].map(j => { const x = 768 + j * 58, y = 598; return `M${x} ${y}L${x + 46} ${y}L${x + 62} ${y + 38}L${x + 16} ${y + 38}Z`; });
const PARTS = [
  [420, HZ, r(480, 470, 220, 90, HC.smoke) + r(480, 466, 220, 8, HC.ink) + Array.from({ length: 9 }, (_, i) => r(492 + i * 13, 498, 7, 34, HC.blue)).join(''), rn(480, 466, 220, 94) + Array.from({ length: 9 }, (_, i) => r(492 + i * 13, 498, 7, 34, HC.yellow, 'class="h9-win" stroke="none"')).join('')],
  [560, HZ, r(600, 428, 100, 132, HC.dark) + [0, 1, 2, 3].map(i => r(612 + i * 22, 448, 10, 92, HC.smoke)).join(''), rn(600, 428, 100, 132)],
  [700, 470, r(512, 300, 26, 170, HC.smoke) + r(512, 312, 26, 16, HC.red) + r(512, 338, 26, 7, HC.red), rn(512, 300, 26, 170)],
  [790, 470, r(556, 322, 26, 148, HC.smoke) + r(556, 334, 26, 16, HC.red) + r(556, 360, 26, 7, HC.red), rn(556, 322, 26, 148)],
  [880, HZ, `<path d="M716 ${HZ}Q742 500 730 432L794 432Q782 500 808 ${HZ}Z" fill="${HC.smoke}"/><path d="M730 432H794" stroke="${HC.ink}" stroke-width="3"/>`, `<path d="M716 ${HZ}Q742 500 730 432L794 432Q782 500 808 ${HZ}Z"/>`],
  [980, HZ, r(150, 482, 36, 78, HC.ink2) + r(192, 452, 28, 108, HC.ink2) + r(226, 500, 40, 60, HC.ink2) + r(272, 470, 26, 90, HC.ink2) + r(244, 372, 6, 188, HC.ink) + `<circle cx="247" cy="412" r="11" fill="${HC.ink}"/>` + [0, 1, 2, 3, 4].map(i => r(196 + (i % 2) * 12, 462 + Math.floor(i / 2) * 22, 6, 10, HC.yellow)).join(''),
    rn(150, 482, 36, 78) + rn(192, 452, 28, 108) + rn(226, 500, 40, 60) + rn(272, 470, 26, 90) + rn(244, 372, 6, 188) + '<circle cx="247" cy="412" r="11"/>'],
  ...TURB.map(([x, y, L], i) => [1080 + i * 90, HZ, `<path d="M${x - 5} ${HZ}L${x - 2} ${y}L${x + 2} ${y}L${x + 5} ${HZ}Z" fill="${HC.paper}"/><g class="h9-rot" style="transform-origin:${x}px ${y}px;--d:${7 + i * 2}s" fill="${HC.paper}">${blade(x, y, L)}</g><circle cx="${x}" cy="${y}" r="5" fill="${HC.ink}"/>`,
    `<path d="M${x - 5} ${HZ}L${x - 2} ${y}L${x + 2} ${y}L${x + 5} ${HZ}Z"/><g>${blade(x, y, L)}</g>`]),
  [1240, 636, PANELS.map(d => `<path d="${d}" fill="${HC.blue}"/>`).join('') + `<path d="${PANELS.map(d => d).join('')}" fill="none" stroke="${HC.paper}" stroke-width="1.5"/><path d="M790 617H948M823 598L839 636M881 598L897 636" stroke="${HC.paper}" stroke-width="1.2"/>`, PANELS.map(d => `<path d="${d}"/>`).join('')],
  [1380, 664, `<g fill="none" stroke="${HC.ink}" stroke-linejoin="round"><path d="${PL.legs}" stroke-width="${f1(PL.sw * 2.2)}"/><path d="${PL.lat}" stroke-width="${f1(PL.sw)}"/></g>`, `<path d="${PL.legs}" stroke-width="${f1(PL.sw * 1.6)}"/><path d="${PL.lat}" stroke-width="${f1(PL.sw * .8)}"/>`],
  [1450, 664, `<g fill="none" stroke="${HC.ink}" stroke-linejoin="round"><path d="${PR.legs}" stroke-width="${f1(PR.sw * 2.2)}"/><path d="${PR.lat}" stroke-width="${f1(PR.sw)}"/></g>`, `<path d="${PR.legs}" stroke-width="${f1(PR.sw * 1.6)}"/><path d="${PR.lat}" stroke-width="${f1(PR.sw * .8)}"/>`],
];
const T9 = { ground: 150, run: 1650, runD: 1100, sun: 2350, flood: 2750, floodD: 850, title: 3450, rule: 3950, tag: 4100, play: 4250, END: 4950 };

function posterSVG() {
  return `<svg class="h8-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
    <defs><clipPath id="h9flood"><circle class="h9-fl" cx="600" cy="480" r="0"/></clipPath>
      <clipPath id="h9blue"><path d="${BLUE}"/></clipPath><clipPath id="h9sky"><rect width="${W}" height="${HZ}"/></clipPath>
      <filter id="h9grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch" seed="7"/><feColorMatrix values="0 0 0 0 .09  0 0 0 0 .08  0 0 0 0 .07  0 0 0 .6 -.12"/></filter></defs>
    <g class="h9-night">
      <rect width="${W}" height="${H}" fill="${HC.night}"/>
      <path class="h9-gl" d="M0 ${HZ}H${W}" stroke="${HC.yellow}" stroke-width="1.6" transform="translate(590 0) scale(0 1) translate(-590 0)"/>
      <circle class="h9-n-sun" cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r}" fill="none" stroke="${HC.red}" stroke-width="3" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" clip-path="url(#h9sky)" transform="rotate(180 ${SUN.x} ${SUN.y})"/>
      ${PARTS.map(([, by, , n]) => `<g class="h9-part" data-by="${by}" fill="none" stroke="${HC.yellow}" stroke-width="1.6" stroke-linejoin="round" transform="translate(0 ${by}) scale(1 0) translate(0 ${-by})">${n}</g>`).join('')}
      ${CABLES.map(d => `<path class="h9-cab" d="${d}" fill="none" stroke="${HC.yellow}" stroke-width="1.5"/>`).join('')}
      ${CABLES.map(() => `<rect class="h9-head" width="14" height="14" fill="${HC.yellow}" stroke="${HC.night}" stroke-width="2" opacity="0"/>`).join('')}
    </g>
    <g class="h9-day" clip-path="url(#h9flood)">
      <rect width="${W}" height="${H}" fill="${HC.paper}"/>
      <path d="${BLUE}" fill="${HC.blue}"/>
      <path d="M690 ${HZ}L1060 318L1060 ${HZ}Z" fill="${HC.yellow}" clip-path="url(#h9blue)"/>
      <circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r}" fill="${HC.red}" clip-path="url(#h9sky)"/>
      ${PARTS.slice(0, -3).map(([, , d]) => d).join('')}
      <rect y="${HZ}" width="${W}" height="${H - HZ}" fill="${HC.paper}"/>
      ${PARTS.slice(-3).map(([, , d]) => d).join('')}
      <g fill="none" stroke="${HC.ink}" stroke-width="1.6">${CABLES.map(d => `<path d="${d}"/>`).join('')}</g>
      <g fill="none" stroke="${HC.paper}" stroke-width="1.6" clip-path="url(#h9blue)">${CABLES.map(d => `<path d="${d}"/>`).join('')}</g>
      <g class="h8-pulse" fill="none" stroke="${HC.yellow}" stroke-width="4" stroke-linecap="square">${CABLES.map((d, k) => `<path d="${d}" pathLength="1" stroke-dasharray=".08 2" stroke-dashoffset=".08" style="--k:${k}"/>`).join('')}</g>
      <path d="M0 702L${W} 640L${W} ${H}L0 ${H}Z" fill="${HC.red}"/>
      <path d="M910 ${H}L${W} 738L${W} ${H}Z" fill="${HC.ink}"/>
      <rect width="${W}" height="${H}" filter="url(#h9grain)" opacity=".55"/>
    </g>
  </svg>`;
}

/* ---------- 1. the poster ---------- */
export function mountPoster(root, o = {}) {
  const el = document.createElement('div'); el.className = 'h8-poster h9-poster';
  el.innerHTML = `${posterSVG()}
    <div class="h9-title"><h1 aria-label="Grid Master">${[...'Grid Master'].map((c, i) => c === ' ' ? '<span class="h9-sp"> </span>' : `<span class="h8-l" style="--i:${i}">${c}</span>`).join('')}</h1>
      <i class="h8-rule" aria-hidden="true"></i><p class="h8-tag">The energy strategy game</p></div>
    <button class="h8-play h9-play" aria-label="Play"><span class="h8-led" aria-hidden="true"></span>PLAY</button>`;
  root.appendChild(el);
  const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];
  const fl = $('.h9-fl'), gl = $('.h9-gl'), nSun = $('.h9-n-sun'), parts = $$('.h9-part'), wins = $$('.h9-win'), cabs = $$('.h9-cab'), heads = $$('.h9-head');
  const letters = $$('.h8-l'), rule = $('.h8-rule'), tag = $('.h8-tag'), play = $('.h8-play');
  const LC = cabs.map(p => p.getTotalLength()); cabs.forEach((p, k) => { p.style.strokeDasharray = `${LC[k]} ${LC[k]}`; p.style.strokeDashoffset = LC[k]; });
  /* feeders first (plant → pylons), then the lines out of the picture */
  const runOf = (k, t) => k < 4 ? smooth((t - T9.run) / (T9.runD * .55)) : smooth((t - T9.run - T9.runD * .5) / (T9.runD * .5));
  function u(t) {
    gl.setAttribute('transform', `translate(590 0) scale(${f1(out((t - T9.ground) / 500))} 1) translate(-590 0)`);
    parts.forEach((g, i) => { const by = +g.dataset.by; const k = back((t - PARTS[i][0]) / 460); g.setAttribute('transform', `translate(0 ${f1(by)}) scale(1 ${Math.max(0, k).toFixed(3)}) translate(0 ${f1(-by)})`); });
    wins.forEach((w, i) => w.setAttribute('opacity', (t - 820 - i * 50) > 0 ? 1 : 0));
    cabs.forEach((p, k) => { const q = runOf(k, t); p.style.strokeDashoffset = LC[k] * (1 - q); const hd = heads[k];
      if (q > 0 && q < 1) { const pt = p.getPointAtLength(LC[k] * q); hd.setAttribute('x', f1(pt.x - 7)); hd.setAttribute('y', f1(pt.y - 7)); hd.setAttribute('opacity', 1); } else hd.setAttribute('opacity', 0); });
    nSun.setAttribute('stroke-dashoffset', 1 - ease((t - T9.sun) / 500));
    fl.setAttribute('r', f1(1500 * ease((t - T9.flood) / T9.floodD)));
    letters.forEach((l, i) => { const k = out((t - T9.title - i * 55) / 260); l.style.opacity = k; l.style.transform = `translateY(${f1((1 - k) * -26)}px)`; });
    rule.style.transform = `scaleX(${ease((t - T9.rule) / 350)})`; tag.style.opacity = cl((t - T9.tag) / 300);
    const pp = cl((t - T9.play) / 620); const s = pp <= 0 ? 0 : back(pp); play.style.opacity = cl(pp * 3); play.style.transform = `scale(${(.35 + .65 * s).toFixed(3)})`; play.style.pointerEvents = pp > .9 ? '' : 'none';
  }
  const st = { live: true, t: 0, done: false };
  const finish = () => { st.done = true; u(T9.END + 1); el.classList.add('ready'); if (!D.reduced && !o.still) el.classList.add('live'); };
  if (D.reduced || o.still) finish();
  else { let t0 = null, skip = 0;
    const loop = (now) => { if (!st.live || st.done) return; t0 ??= now; st.t = now - t0 + skip; if (st.t >= T9.END) return finish(); u(st.t); requestAnimationFrame(loop); };
    u(0); requestAnimationFrame(loop);
    st.skip = () => { if (!st.done) skip += T9.END - st.t; };
    el.addEventListener('pointerdown', (e) => { if (!st.done) st.skip(); }); }
  play.onclick = () => { if (!st.done) return st.skip?.(); o.onPlay?.(); };
  el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !st.done) { e.preventDefault(); st.skip?.(); } });
  setTimeout(() => play.focus({ preventScroll: true }), 30);
  return Object.assign(st, { el, T: T9, u, finish, destroy: () => { st.live = false; el.remove(); } });
}

/* ---------- 2. the menu map: the real German grid (cities, every link) with pulses running on it ---------- */
export function gridArt(w = 560, h = 720) {
  const xs = DE.cities.map(c => c.x), ys = DE.cities.map(c => c.y); const land = DE.land.flat();
  const x0 = Math.min(...xs, ...land.map(p => p[0])), x1 = Math.max(...xs, ...land.map(p => p[0])), y0 = Math.min(...ys, ...land.map(p => p[1])), y1 = Math.max(...ys, ...land.map(p => p[1]));
  const s = Math.min((w - 16) / (x1 - x0), (h - 16) / (y1 - y0)); const ox = (w - (x1 - x0) * s) / 2, oy = (h - (y1 - y0) * s) / 2;
  const X = (x, y) => [ox + (x - x0) * s, oy + (y - y0) * s];
  const P = Object.fromEntries(DE.cities.map(c => [c.id, X(c.x, c.y)])); const ids = DE.cities.map(c => c.id);
  const landD = DE.land.map(pl => 'M' + pl.map(([x, y]) => X(x, y).map(f1).join(' ')).join('L') + 'Z').join('');
  const adj = Object.fromEntries(ids.map(i => [i, []])); DE.edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  const cx = ids.reduce((a, i) => a + P[i][0], 0) / ids.length, cy = ids.reduce((a, i) => a + P[i][1], 0) / ids.length;
  const root = ids.slice().sort((a, b) => Math.hypot(P[a][0] - cx, P[a][1] - cy) - Math.hypot(P[b][0] - cx, P[b][1] - cy))[0];
  const depth = { [root]: 0 }; const q = [root]; while (q.length) { const a = q.shift(); adj[a].forEach(b => { if (depth[b] == null) { depth[b] = depth[a] + 1; q.push(b); } }); }
  const svg = `<svg class="h9-map" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
    <path class="h8-land" d="${landD}" fill="${HC.blue}"/>
    <g class="h8-net" fill="none" stroke="${HC.paper}" stroke-width="1.6" stroke-opacity=".85">${DE.edges.map(([a, b]) => `<path d="M${P[a].map(f1).join(' ')}L${P[b].map(f1).join(' ')}" pathLength="1" data-d="${Math.min(depth[a], depth[b])}"/>`).join('')}</g>
    <g class="h9-fx"></g>
    <g class="h8-cities">${ids.map(i => `<rect x="${f1(P[i][0] - 5)}" y="${f1(P[i][1] - 5)}" width="10" height="10" fill="${HC.paper}" data-c="${i}" data-d="${depth[i]}"/>`).join('')}</g>
  </svg>`;
  return { svg, P, adj, ids, depth, maxD: Math.max(...Object.values(depth)) };
}

export function mountMenu(root, o = {}) {
  const el = document.createElement('div'); el.className = 'h8-menu h9-menu'; const rs = o.resume; const art = gridArt(560, 720);
  const ic = { how: '<path d="M4 4H11Q13 4 13 6V20Q13 18 11 18H4Z M22 4H15Q13 4 13 6V20Q13 18 15 18H22Z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>',
    stats: '<path d="M4 21V13M10 21V7M16 21V10M22 21V3" stroke="currentColor" stroke-width="3.2"/>',
    settings: '<path d="M3 7H21M3 17H21" stroke="currentColor" stroke-width="2.4"/><rect x="6" y="4" width="6" height="6" fill="currentColor"/><rect x="13" y="14" width="6" height="6" fill="currentColor"/>' };
  const row = (k, t, d) => `<li><button data-go="${k}"><svg viewBox="0 0 26 24" width="26" height="24" aria-hidden="true">${ic[k]}</svg><span><b>${t}</b><small>${d}</small></span><i aria-hidden="true">›</i></button></li>`;
  el.innerHTML = `<section class="h8-side">
      <div class="h8-mt h9-mt"><h1 aria-label="Grid Master">${o.logo ? `<span class="g16" aria-hidden="true">${o.logo}</span><span aria-hidden="true">rid Master</span>` : 'Grid Master'}</h1><i class="h8-rule" aria-hidden="true"></i><p class="h8-tag">The energy strategy game</p></div>
      <nav class="h8-nav" aria-label="Main menu">
        ${rs ? `<button class="h9-cont s5-cont" style="--c:${CO_BH[rs.co].col}"><span class="h9-ct"><span class="lbl">Continue</span><b>${CO_BH[rs.co].name}</b></span>${coMark(rs.co, 46)}
          <dl class="h9-cs"><div><dt>Round</dt><dd class="num">${rs.round}</dd></div><div><dt>Cities</dt><dd class="num">${rs.cities}</dd></div><div><dt>Cash</dt><dd class="num">€${rs.cash}</dd></div><div><dt>Rank</dt><dd class="num">${rs.rank}<small>/${rs.of}</small></dd></div></dl></button>` : ''}
        ${rs ? '<button class="h9-quit">Abandon this game</button>' : ''}
        <button class="h8-new s5-new"><span>New game</span><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M5 12H19M13 6L19 12L13 18" fill="none" stroke="currentColor" stroke-width="3"/></svg></button>
        <div class="h18-qs">${o.scen ? `<button class="h18-scen"><b>Scenarios</b><small>${o.scen}</small></button>` : ''}${o.quick ? `<button class="h18-quick"><b>Quick start</b><small>Germany · 4 players · Expert</small></button>` : ''}${o.daily ? `<button class="h18-daily"><b>Daily challenge</b><small>${o.daily.label}</small>${o.daily.today ? `<em>${o.daily.today}</em>` : ''}</button>` : ''}</div>
        <ul class="h8-more h9-more">${row('how', 'How to play', 'The five steps of a round')}${row('stats', 'Statistics', 'Your games and records')}${row('settings', 'Settings', 'Rivals, pace, names, motion')}</ul>
      </nav>
      <p class="h8-foot">Round 9 study · no audio</p>
    </section>
    <section class="h8-right" aria-label="Germany, the grid">
      <div class="h9-mapw">${art.svg}</div>
      <p class="h8-cap"><b>${DE.name}</b><span class="num">${art.ids.length} cities · ${DE.edges.length} links · tap a city</span></p>
    </section>`;
  root.appendChild(el);
  const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];
  $$('.h8-nav [data-go]').forEach(b => b.onclick = () => o.onGo?.(b.dataset.go));
  $('.h8-new').onclick = () => o.onNew?.(); $('.h18-quick')?.addEventListener('click', () => o.onQuick?.()); $('.h18-daily')?.addEventListener('click', () => o.onDaily?.()); $('.h18-scen')?.addEventListener('click', () => o.onScen?.()); if (rs) { $('.h9-cont').onclick = () => o.onResume?.(); confirm2($('.h9-quit'), 'Tap again to abandon it', () => o.onQuit?.()); }
  const st = { live: true }; const edgesEl = $$('.h8-net path'), cities = $$('.h8-cities rect'), fx = $('.h9-fx');
  const still = D.reduced || o.still; const STEP = 60, T0 = 300;
  const u = (t) => { edgesEl.forEach(e => { const dd = +e.dataset.d; e.setAttribute('stroke-dasharray', '1 1'); e.setAttribute('stroke-dashoffset', 1 - ease((t - T0 - dd * STEP) / 200)); });
    cities.forEach(c => { const dd = +c.dataset.d; c.setAttribute('opacity', (t - T0 - dd * STEP) > 0 ? 1 : 0); }); };
  /* pulses: small yellow squares walking from city to city along the links; a tap sends a big wave from that city */
  const NS = 'http://www.w3.org/2000/svg'; const sparks = [];
  /* round 10: "comets with a tail": each small pulse drags a fading yellow tail behind it */
  const mkTail = () => { const e = document.createElementNS(NS, 'line'); e.setAttribute('stroke', HC.yellow); e.setAttribute('stroke-width', 3.5); e.setAttribute('stroke-linecap', 'round'); e.setAttribute('opacity', 0); fx.appendChild(e); return e; };
  const mk = (big) => { const e = document.createElementNS(NS, 'rect'); const z = big ? 10 : 7; e.setAttribute('width', z); e.setAttribute('height', z); e.setAttribute('fill', HC.yellow); if (big) { e.setAttribute('stroke', HC.ink); e.setAttribute('stroke-width', 1.5); } fx.appendChild(e); return e; };
  const spark = (from, to, t0, dur, big = false, onEnd) => sparks.push({ from, to, t0, dur, big, el: mk(big), tail: big ? null : mkTail(), onEnd });
  const wander = (t) => { const a = art.ids[Math.floor(Math.random() * art.ids.length)]; const step = (from, tt) => { const nx = art.adj[from][Math.floor(Math.random() * art.adj[from].length)]; spark(from, nx, tt, 520 + Math.random() * 300, false, (te) => { if (Math.random() < .82) step(nx, te); }); }; step(a, t); };
  st.wave = (id, t) => { const seen = new Set([id]); let front = [id]; let d = 0;
    const ring = document.createElementNS(NS, 'rect'); const [x, y] = art.P[id]; ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', HC.yellow); ring.setAttribute('stroke-width', 3); fx.appendChild(ring); sparks.push({ ring, x, y, t0: t, dur: 700 });
    while (front.length && d < 6) { const nxt = []; front.forEach(a => art.adj[a].forEach(b => { if (!seen.has(b)) { seen.add(b); nxt.push(b); spark(a, b, t + d * 260, 300, true); } })); front = nxt; d++; } };
  let now = 0;
  if (still) { u(1e6); }
  else { const items = $$('.h8-mt > *, .h8-nav > button, .h8-more, .h8-foot');
    items.forEach((it, i) => it.animate([{ transform: 'translateY(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: (o.delay || 0) + 80 + i * 60, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' }));
    $('.h9-mapw').animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], { duration: 560, delay: (o.delay || 0) + 100, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' });
    const END = T0 + (art.maxD + 2) * STEP + 300; let t0 = null; let nextW = END;
    const loop = (ts) => { if (!st.live) return; t0 ??= ts; const t = ts - t0 - (o.delay || 0); now = t; if (t < END + 200) u(Math.max(0, t)); else if (!st.drawn) { st.drawn = true; u(1e6); } /* q33: a late first frame (iPad waking, app in the background) jumped past the build-up and left the network undrawn, only the pulses running */
      if (t > nextW && sparks.filter(s => !s.big && !s.ring).length < 30) { wander(t); nextW = t + 180; }
      for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; const k = (t - s.t0) / s.dur;
        if (s.ring) { if (k >= 1) { s.ring.remove(); sparks.splice(i, 1); continue; } const z = 10 + k * 60; s.ring.setAttribute('x', f1(s.x - z / 2)); s.ring.setAttribute('y', f1(s.y - z / 2)); s.ring.setAttribute('width', f1(z)); s.ring.setAttribute('height', f1(z)); s.ring.setAttribute('opacity', f1(1 - k)); continue; }
        if (k < 0) { s.el.setAttribute('opacity', 0); s.tail?.setAttribute('opacity', 0); continue; }
        if (k >= 1) { s.el.remove(); s.tail?.remove(); sparks.splice(i, 1); s.onEnd?.(t); continue; }
        const A = art.P[s.from], B = art.P[s.to], z = s.big ? 10 : 7; s.el.setAttribute('opacity', 1); s.el.setAttribute('x', f1(A[0] + (B[0] - A[0]) * k - z / 2)); s.el.setAttribute('y', f1(A[1] + (B[1] - A[1]) * k - z / 2));
        if (s.tail) { const k0 = Math.max(0, k - .55); s.tail.setAttribute('x1', f1(A[0] + (B[0] - A[0]) * k0)); s.tail.setAttribute('y1', f1(A[1] + (B[1] - A[1]) * k0)); s.tail.setAttribute('x2', f1(A[0] + (B[0] - A[0]) * k)); s.tail.setAttribute('y2', f1(A[1] + (B[1] - A[1]) * k)); s.tail.setAttribute('opacity', .55); } }
      requestAnimationFrame(loop); };
    u(0); requestAnimationFrame(loop);
    cities.forEach(c => { c.style.cursor = 'pointer'; c.addEventListener('pointerdown', () => { st.wave(c.dataset.c, now); c.animate([{ fill: HC.yellow }, { fill: HC.paper }], { duration: 700 }); }); }); }
  el.classList.add('ready');
  return Object.assign(st, { el, destroy: () => { st.live = false; el.remove(); } });
}

/* ---------- poster → menu: the title travels to the menu's title, the scene slides right and fades, the menu steps in ---------- */
export async function morph(root, poster, makeMenu) {
  const menu = makeMenu(D.reduced ? 0 : 380); if (D.reduced) { poster.destroy(); return menu; }
  const E = 'cubic-bezier(.7,0,.2,1)'; const pel = poster.el; pel.style.zIndex = 5; pel.style.background = 'transparent';
  const day = pel.querySelector('.h8-svg'); day.style.background = 'transparent'; menu.el.style.zIndex = 1;
  const h1 = pel.querySelector('.h9-title h1'), m1 = menu.el.querySelector('.h9-mt h1'); m1.style.visibility = 'hidden';
  const sc = root.getBoundingClientRect().width / root.offsetWidth; const a = h1.getBoundingClientRect(), b = m1.getBoundingClientRect();
  const k = b.height / a.height;
  const go = [
    h1.animate([{ transformOrigin: '0 0', transform: 'none' }, { transformOrigin: '0 0', transform: `translate(${(b.left - a.left) / sc}px, ${(b.top - a.top) / sc}px) scale(${k})` }], { duration: 760, easing: E, fill: 'both' }).finished,
    pel.querySelector('.h8-svg').animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(28%) scale(.82)', opacity: 0 }], { duration: 700, easing: E, fill: 'both' }).finished,
    ...[...pel.querySelectorAll('.h8-rule, .h8-tag, .h8-play')].map(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'both' }).finished)];
  await Promise.all(go); m1.style.visibility = ''; poster.destroy(); return menu;
}

/* ---------- panels over the menu: how to play, statistics, settings ---------- */
const HOW = [
  ['Turn order', 'Whoever powers the most cities goes first, and that is a disadvantage: the leader buys and builds last.'],
  ['Auction', 'Each player may put one power plant up for auction. Bid or pass; you can own up to three plants.'],
  ['Resources', 'Buy coal, oil, garbage and uranium for your plants. The last in turn order buys first; prices rise as the market empties.'],
  ['Build', 'Connect new cities to your network, one at a time: you pay the city and the line to it.'],
  ['Power', 'Plants burn their fuel and power your cities; you are paid for each city powered. The biggest powered network at the end wins.'],
];
/* round 10: "add a small chart and more". Your last games as bars of cities (red when you won), the end threshold as a
   rule, and a few derived figures: average cities, current and best win streak, your most played company. */
function statsChart(s) { const H = s.hist || []; if (!H.length) return '';
  const W0 = 620, H0 = 190, n = H.length, bw = Math.min(40, (W0 - 40) / n - 6), mx = 21; const y = (v) => H0 - 24 - (H0 - 44) * v / mx;
  const bars = H.map((g, i) => { const x = 30 + i * (bw + 6); return `<rect x="${x}" y="${f1(y(g.cities))}" width="${f1(bw)}" height="${f1(H0 - 24 - y(g.cities))}" fill="${g.win ? HC.red : HC.ink}"/><text x="${f1(x + bw / 2)}" y="${f1(y(g.cities) - 6)}" text-anchor="middle" font-size="12" font-weight="700" fill="${HC.ink}">${g.cities}</text><rect x="${f1(x + bw / 2 - 5)}" y="${H0 - 16}" width="10" height="10" fill="${CO_BH[g.co]?.col || HC.ink}"/>`; }).join('');
  const avg = (H.reduce((a, g) => a + g.cities, 0) / n).toFixed(1); let cur = 0, best = 0; H.forEach(g => { cur = g.win ? cur + 1 : 0; best = Math.max(best, cur); });
  const fav = Object.entries(H.reduce((a, g) => (a[g.co] = (a[g.co] || 0) + 1, a), {})).sort((a, b) => b[1] - a[1])[0]?.[0];
  return `<figure class="h10-ch"><figcaption><span class="lbl">Cities per game · last ${n}</span><span class="h10-key"><i style="background:${HC.red}"></i>won <i style="background:${HC.ink}"></i>lost</span></figcaption>
    <svg viewBox="0 0 ${W0} ${H0}" width="100%" role="img" aria-label="Cities in your last ${n} games"><line x1="24" x2="${W0}" y1="${f1(y(17))}" y2="${f1(y(17))}" stroke="${HC.ink}" stroke-dasharray="4 4" stroke-width="1"/><text x="${W0}" y="${f1(y(17) - 5)}" text-anchor="end" font-size="11" fill="${HC.ink}">17 ends the game</text><line x1="24" x2="${W0}" y1="${H0 - 24}" y2="${H0 - 24}" stroke="${HC.ink}" stroke-width="2"/>${bars}</svg></figure>
    <dl class="h9-st h10-st"><div><dt>Average cities</dt><dd class="num">${avg}</dd></div><div><dt>Win streak now</dt><dd class="num">${cur}</dd></div><div><dt>Best streak</dt><dd class="num">${best}</dd></div><div><dt>Most played</dt><dd>${fav ? `${coMark(fav, 26)} <span>${CO_BH[fav].name}</span>` : '—'}</dd></div></dl>
    ${(() => { /* round 11: "stats should show more": average rank, game length and cash, and how you do at each difficulty */
      const av = (k) => (H.reduce((a, g) => a + (g[k] || 0), 0) / n); const lv = ['normal', 'hard', 'expert'].map(l => { const gs = H.filter(g => g.level === l); return [l, gs.length, gs.filter(g => g.win).length]; });
      return `<dl class="h9-st h11-st"><div><dt>Average rank</dt><dd class="num">${av('rank').toFixed(1)}</dd></div><div><dt>Average length</dt><dd class="num">${av('round').toFixed(0)} rounds</dd></div><div><dt>Average cash at the end</dt><dd class="num">€${av('cash').toFixed(0)}</dd></div></dl>
      <div class="h11-lv"><span class="lbl">By difficulty</span>${lv.map(([l, g, w]) => `<div><b>${l[0].toUpperCase() + l.slice(1)}</b><span class="h11-bar"><i style="width:${g ? Math.round(100 * w / g) : 0}%"></i></span><span class="num">${g ? `${w} of ${g} won` : 'not played'}</span></div>`).join('')}</div>`; })()}`; }
export function readStats() { try { return JSON.parse(localStorage.getItem('gm2-14-stats') || 'null') || null; } catch { return null; } }
export function panel(root, kind, o = {}) {
  const wrap = document.createElement('div'); wrap.className = 'h9-pwrap'; const sh = document.createElement('div'); sh.className = 'h9-panel'; sh.setAttribute('role', 'dialog');
  const scrim = document.createElement('div'); scrim.className = 'h9-scrim'; wrap.append(scrim, sh);
  const p = o.prefs || {}; p.motion ??= D.reduced ? 'reduced' : 'full'; p.auto = !!p.auto; p.names ??= 'chosen'; p.level ??= 'normal'; p.rivals ??= 'watch'; p.map ??= MAP.style; p.chroma ??= 'A';
  const seg = (k, items, label, note) => `<section><span class="lbl">${label}</span><div class="su-seg su-seg6" role="radiogroup" aria-label="${label}" data-k="${k}">${items.map(([v, t]) => `<button role="radio" aria-checked="${String(p[k]) === String(v)}" data-v="${v}">${t}</button>`).join('')}</div><small>${note}</small></section>`;
  const head = (t) => `<header class="h9-ph"><h2>${t}</h2><button class="h9-x" aria-label="Close">×</button></header>`;
  if (kind === 'how') { sh.setAttribute('aria-label', 'How to play');
    sh.innerHTML = `${head('How to play')}<p class="h8-lead">Build a power network across the map. Every round has five steps.</p>
      <ol class="h9-how">${HOW.map(([t, d], i) => `<li><span class="h8-hn num">${i + 1}</span><div><b>${t}</b><p>${d}</p></div></li>`).join('')}</ol>
      <div class="h9-tut"><b>Guided game</b><span>Your first game shows one sentence and an arrow at each step. Want it again?</span><button class="btn h18-gd">Guide my next game</button></div>`; }
  else if (kind === 'stats') { sh.setAttribute('aria-label', 'Statistics'); const s = readStats();
    /* round 13: the full statistics (stats13.js), with filters that redraw the sheet */
    const f = {}; const draw = () => { sh.innerHTML = `${head('Statistics')}<div class="st13">${s && s.played ? statsHTML(s.hist || [], f) : '<p class="h8-lead">No finished games yet. Your records start with your first game.</p>'}</div>`;
      sh.querySelector('.h9-x').onclick = () => close(); sh.querySelectorAll('.st13-f select').forEach(x => x.onchange = () => { f[x.dataset.k] = x.value || undefined; draw(); sh.querySelector(`.st13-f select[data-k="${x.dataset.k}"]`)?.focus(); }); };
    draw(); }
  else if (kind === 'scen') { sh.setAttribute('aria-label', 'Scenarios'); const done = readStats()?.scen || {}; /* round 18 (q43, DEC-086) */
    sh.innerHTML = `${head('Scenarios')}<p class="h8-lead">Short games with a brief. Win, and keep the condition.</p><ol class="sc18">${SCEN.map((x, i) => `<li><button data-sc="${x.id}"><span class="sc18-k num">${i + 1}</span><span class="sc18-t"><b>${x.name}</b><small>${x.text}</small><em>${MAPS.find(m => m.id === x.map)?.name || x.map} · ${x.players} companies · ${x.level[0].toUpperCase() + x.level.slice(1)}</em></span><span class="sc18-s${done[x.id]?.ok ? ' ok' : ''}">${done[x.id]?.ok ? 'Done' : done[x.id] ? 'Tried' : 'New'}</span></button></li>`).join('')}</ol>`;
    sh.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => { close(); o.onPick?.(b.dataset.sc); }); }
  else { sh.setAttribute('aria-label', 'Settings');
    sh.innerHTML = `${head('Settings')}<div class="h8-set">
      ${seg('lang', [['en', 'English'], ['de', 'Deutsch']], 'Language', 'Sprache / language of every screen.')}
      ${seg('rivals', [['step', 'Step'], ['watch', 'Watch'], ['fast', 'Fast']], 'Rival turns', 'Step waits for your tap before every rival move; Watch plays them at reading pace; Fast skips ahead.')}
      ${seg('auto', [['false', 'On tap'], ['true', 'Automatic']], 'Next phase', 'On tap waits for Continue when a phase is done.')}
      ${seg('level', [['normal', 'Normal'], ['hard', 'Hard'], ['expert', 'Expert']], 'Default difficulty', 'Used when you start a new game.')}
      ${seg('chroma', [['A', 'Bauhaus'], ['B', 'Mineral'], ['C', 'Porcelain']], 'Board edition', 'The pigments of the regions: Architectural Bauhaus, Mineral Modernism or Pigmented Porcelain. Applies to the next screen you open.')}
      ${seg('motion', [['full', 'Full'], ['reduced', 'Reduced']], 'Motion', 'Reduced shows every finished picture at once.')}</div>`;
    sh.querySelectorAll('.su-seg').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => { const k = g.dataset.k, v = b.dataset.v;
      p[k] = k === 'auto' ? v === 'true' : v; if (k === 'motion') D.reduced = v === 'reduced'; if (k === 'map') MAP.style = v; if (k === 'lang') setLang(v); o.onChange?.(k, p[k]);
      g.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === b)); })); }
  root.appendChild(wrap);
  const E = 'cubic-bezier(.7,0,.2,1)';
  const close = () => (D.reduced ? Promise.resolve() : Promise.all([sh.animate([{ transform: 'none' }, { transform: 'translateX(-100%)' }], { duration: 380, easing: E, fill: 'both' }).finished, scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'both' }).finished])).then(() => wrap.remove());
  sh.querySelector('.h18-gd')?.addEventListener('click', (e) => { try { localStorage.setItem('gm2-18-guide', 'on'); } catch {} e.currentTarget.textContent = 'Your next game is guided'; e.currentTarget.disabled = true; }); sh.querySelector('.h9-x').onclick = close; scrim.onclick = close; wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  if (!D.reduced) { sh.animate([{ transform: 'translateX(-100%)' }, { transform: 'none' }], { duration: 460, easing: E, fill: 'both' }); scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 460, fill: 'both' }); }
  setTimeout(() => sh.querySelector('.h9-x').focus({ preventScroll: true }), 30);
  return { el: wrap, close };
}
