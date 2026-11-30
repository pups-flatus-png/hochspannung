/* GM2 Bauhaus round 8 — home.
   1. Poster: the screen starts dark. The power plant switches on, current runs out along the cables from pylon to
      pylon to the horizon, each pylon lighting as the current passes, the sun draws itself, then daylight floods out
      of the sun and the poster is there: title, red rule, PLAY. All drawn in code (no images).
   2. Menu: Grid Master, Continue / New game / Maps / How to play / Settings, and a minimal map on the right whose
      network lights from the middle outwards.
   Reduced motion shows every finished state at once and never loops. */
import { D } from '../../studio/director.js';
import { MAPS, LANDS } from './maps.js';
import { coMark } from './tokens.js';

const W = 1180, H = 820;
export const HC = { paper: '#F2EFE7', ink: '#161616', red: '#D7301F', blue: '#24587F', yellow: '#F1BE00', night: '#121212', smoke: '#E2DCCD', dark: '#2B2B2B' };
const f1 = (v) => +v.toFixed(1);
const cl = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
const ease = (x) => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const smooth = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
/* a fluorescent tube starting: on, dip, on, dip, on */
const flick = (dt) => dt < 0 ? 0 : dt < 50 ? 1 : dt < 110 ? .2 : dt < 150 ? 1 : dt < 190 ? .45 : 1;

/* ---------- geometry ---------- */
function pylon(x, by, h) {
  const top = by - h, nk = by - h * .6, w = h * .17, wn = h * .045;
  const hw = (y) => y >= nk ? wn + (w - wn) * (y - nk) / (by - nk) : wn * (y - top) / (nk - top);
  const L = (y) => `${f1(x - hw(y))} ${f1(y)}`, R = (y) => `${f1(x + hw(y))} ${f1(y)}`;
  const ext = by + h * .06;
  const legs = `M${L(ext)}L${L(nk)}L${x} ${f1(top)}L${R(nk)}L${R(ext)}`;
  const a1 = by - h * .66, a2 = by - h * .83, s1 = h * .27, s2 = h * .2, ins = h * .045, dp = h * .045;
  let lat = '';
  const lv = [0, .3, .55, .78, 1].map(k => by - (by - nk) * k);
  for (let k = 0; k < lv.length - 1; k++) { const a = lv[k], b = lv[k + 1]; lat += `M${L(a)}L${R(b)}M${R(a)}L${L(b)}M${L(b)}L${R(b)}`; }
  const up = [nk, a1 + dp, a1, a2 + dp, a2];
  for (let k = 0; k < up.length - 1; k++) { const a = up[k], b = up[k + 1]; lat += `M${L(a)}L${R(b)}M${R(a)}L${L(b)}`; }
  for (const [ay, s] of [[a1, s1], [a2, s2]]) {
    lat += `M${f1(x - s)} ${f1(ay)}L${f1(x + s)} ${f1(ay)}`;
    for (const sg of [-1, 1]) { const tx = x + sg * s, ix = x + sg * hw(ay + dp), mx = (tx + ix) / 2;
      lat += `M${f1(tx)} ${f1(ay)}L${f1(ix)} ${f1(ay + dp)}M${f1(mx)} ${f1(ay)}L${f1(mx + (ix - mx) * .45)} ${f1(ay + dp * .5)}M${f1(tx)} ${f1(ay)}L${f1(tx)} ${f1(ay + ins)}`; } }
  return { legs, lat, sw: Math.max(1.1, h * .011), tips: [[x - s1, a1 + ins], [x + s1, a1 + ins], [x - s2, a2 + ins], [x + s2, a2 + ins]] };
}
/* near to far: the big one stands in front of the sun, the others recede to the horizon on the left */
const PY = [[780, 654, 452], [392, 694, 214], [196, 706, 112], [78, 714, 60]].map(a => pylon(...a));
const SUN = { x: 860, y: 250, r: 210 };
const sag = (a, b, k = .05) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return `Q${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2 + d * k)} ${f1(b[0])} ${f1(b[1])}`; };
const chain = (pts) => `M${f1(pts[0][0])} ${f1(pts[0][1])}` + pts.slice(1).map((p, i) => sag(pts[i], p)).join('');
const CABLES = [0, 1, 2, 3].map(k => { const t = PY.map(p => p.tips[k]);
  const far = [t[3][0] + (t[3][0] - t[2][0]) * 1.6, t[3][1] + (t[3][1] - t[2][1]) * 1.6];
  const out = [t[0][0] + (t[0][0] - t[1][0]) * 2.4, t[0][1] + (t[0][1] - t[1][1]) * 2.4];
  return { hz: chain([...t, far]), up: chain([t[0], out]), full: chain([out, ...t, far]) }; });
const BLUE = 'M0 412Q0 372 40 372L700 372L700 600L0 700Z';
const PLANT = { hall: [935, 548, 245, 112], block: [1050, 494, 130, 166], stacks: [[1000, 318, 30, 240], [1076, 292, 30, 210]], win: Array.from({ length: 8 }, (_, i) => [950 + i * 12, 588, 7, 30]) };
const FEED = `M965 548${sag([965, 548], PY[0].tips[1], .02)}`;

function posterSVG() {
  const P = PLANT; const rect = ([x, y, w, h], a = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${a}/>`;
  const plantDay = `${P.stacks.map(s => rect(s, `fill="${HC.smoke}"`) + rect([s[0], s[1] + 10, s[2], 16], `fill="${HC.red}"`) + rect([s[0], s[1] + 36, s[2], 7], `fill="${HC.red}"`)).join('')}
    ${rect(P.hall, `fill="${HC.smoke}"`)}${rect(P.block, `fill="${HC.dark}"`)}${rect([935, 548, 245, 8], `fill="${HC.ink}"`)}
    ${P.win.map(w => rect(w, `fill="${HC.blue}"`)).join('')}${[0, 1, 2, 3].map(i => rect([1072 + i * 24, 560, 12, 60], `fill="${HC.smoke}"`)).join('')}`;
  const plantNight = `${P.stacks.map(s => rect([s[0], s[1], s[2], (s[0] >= P.block[0] ? P.block[1] : P.hall[1]) - s[1]])).join('')}${rect(P.hall)}${rect(P.block)}`;
  return `<svg class="h8-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
    <defs><clipPath id="h8flood"><circle class="h8-fl" cx="${SUN.x}" cy="${SUN.y}" r="0"/></clipPath>
      <clipPath id="h8cream"><path d="${BLUE}"/><circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r}"/></clipPath></defs>
    <g class="h8-night">
      <rect width="${W}" height="${H}" fill="${HC.night}"/>
      <circle class="h8-n-sun" cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r}" fill="none" stroke="${HC.red}" stroke-width="3" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" transform="rotate(-90 ${SUN.x} ${SUN.y})"/>
      <g class="h8-n-plant" fill="none" stroke="${HC.yellow}" stroke-width="1.6" opacity="0">${plantNight}</g>
      <g class="h8-n-win" fill="${HC.yellow}">${P.win.map(w => rect(w, 'opacity="0"')).join('')}</g>
      <path class="h8-n-feed" d="${FEED}" fill="none" stroke="${HC.yellow}" stroke-width="1.6" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>
      ${CABLES.map(c => `<path class="h8-n-hz" d="${c.hz}" fill="none" stroke="${HC.yellow}" stroke-width="1.4"/><path class="h8-n-up" d="${c.up}" fill="none" stroke="${HC.yellow}" stroke-width="1.4"/>`).join('')}
      ${PY.map(p => `<g class="h8-n-py" fill="none" stroke="${HC.yellow}" opacity="0"><path d="${p.legs}" stroke-width="${f1(p.sw * 1.5)}"/><path d="${p.lat}" stroke-width="${f1(p.sw * .8)}"/></g>`).join('')}
      ${CABLES.map(() => `<rect class="h8-head" width="9" height="9" fill="${HC.yellow}" opacity="0"/>`).join('')}
    </g>
    <g class="h8-day" clip-path="url(#h8flood)">
      <rect width="${W}" height="${H}" fill="${HC.paper}"/>
      <path d="${BLUE}" fill="${HC.blue}"/>
      <circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r}" fill="${HC.red}"/>
      <path d="M880 640L1180 470L1180 560L980 650Z" fill="${HC.yellow}"/>
      ${plantDay}
      <path d="${FEED}" fill="none" stroke="${HC.ink}" stroke-width="1.6"/>
      <g fill="none" stroke="${HC.ink}" stroke-width="1.6">${CABLES.map(c => `<path d="${c.full}"/>`).join('')}</g>
      <g fill="none" stroke="${HC.paper}" stroke-width="1.6" clip-path="url(#h8cream)">${CABLES.map(c => `<path d="${c.full}"/>`).join('')}</g>
      <g class="h8-pulse" fill="none" stroke="${HC.yellow}" stroke-width="3" stroke-linecap="square" clip-path="url(#h8cream)">${CABLES.map((c, k) => `<path d="${c.full}" pathLength="1" stroke-dasharray=".05 2" stroke-dashoffset=".05" style="--k:${k}"/>`).join('')}</g>
      ${PY.map(p => `<g fill="none" stroke="${HC.ink}" stroke-linejoin="round"><path d="${p.legs}" stroke-width="${f1(p.sw * 2.2)}"/><path d="${p.lat}" stroke-width="${f1(p.sw)}"/></g>`).join('')}
      <path d="M0 740L1180 610L1180 820L0 820Z" fill="${HC.red}"/>
      <path d="M760 820L1180 700L1180 820Z" fill="${HC.ink}"/>
    </g>
  </svg>`;
}

/* ---------- 1. the poster ---------- */
export function mountPoster(root, o = {}) {
  const el = document.createElement('div'); el.className = 'h8-poster';
  const word = (s, row) => [...s].map((c, i) => `<span class="h8-l" style="--i:${row * 4 + i}">${c}</span>`).join('');
  el.innerHTML = `${posterSVG()}
    <div class="h8-title"><h1 aria-label="Grid Master"><span class="h8-w">${word('GRID', 0)}</span><span class="h8-w">${word('MASTER', 1)}</span></h1>
      <i class="h8-rule" aria-hidden="true"></i><p class="h8-tag">The energy strategy game</p></div>
    <button class="h8-play" aria-label="Play"><span class="h8-led" aria-hidden="true"></span>PLAY</button>`;
  root.appendChild(el);
  const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];
  const fl = $('.h8-fl'), nSun = $('.h8-n-sun'), nPlant = $('.h8-n-plant'), nWin = $$('.h8-n-win rect'), feed = $('.h8-n-feed');
  const hz = $$('.h8-n-hz'), up = $$('.h8-n-up'), npy = $$('.h8-n-py'), heads = $$('.h8-head');
  const letters = $$('.h8-l'), rule = $('.h8-rule'), tag = $('.h8-tag'), play = $('.h8-play');
  const LH = hz.map(p => p.getTotalLength()), LU = up.map(p => p.getTotalLength()), LF = feed.getTotalLength();
  hz.forEach((p, k) => { p.style.strokeDasharray = `${LH[k]} ${LH[k]}`; }); up.forEach((p, k) => { p.style.strokeDasharray = `${LU[k]} ${LU[k]}`; });
  /* timeline (ms) */
  const T = { plant: 250, feed: 800, run: 1100, runD: 1500, sun: 2300, flood: 2700, title: 3300, rule: 3950, tag: 4100, play: 4300, END: 4800 };
  const pRun = (t) => smooth((t - T.run) / T.runD);
  /* the moment the current reaches each pylon on the lower-left cable */
  const reach = PY.map((p, j) => { if (!j) return T.run; const seg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    seg.setAttribute('d', chain(PY.slice(0, j + 1).map(q => q.tips[0]))); el.querySelector('svg').appendChild(seg); const f = seg.getTotalLength() / LH[0]; seg.remove();
    let a = T.run, b = T.run + T.runD; for (let n = 0; n < 24; n++) { const m = (a + b) / 2; if (pRun(m) < f) a = m; else b = m; } return b; });
  const at = (path, len, p, hd) => { const q = path.getPointAtLength(len * p); hd.setAttribute('x', f1(q.x - 4.5)); hd.setAttribute('y', f1(q.y - 4.5)); hd.setAttribute('opacity', p > 0 && p < 1 ? 1 : 0); };
  function u(t) {
    nPlant.setAttribute('opacity', flick(t - T.plant)); nWin.forEach((w, i) => w.setAttribute('opacity', flick(t - 500 - i * 45)));
    const pf = cl((t - T.feed) / (T.run - T.feed)); feed.setAttribute('stroke-dashoffset', 1 - pf);
    const pr = pRun(t), pu = smooth((t - T.run) / 600);
    hz.forEach((p, k) => { p.style.strokeDashoffset = LH[k] * (1 - pr); }); up.forEach((p, k) => { p.style.strokeDashoffset = LU[k] * (1 - pu); });
    heads.forEach((hd, k) => t < T.run ? (k === 0 && pf > 0 && pf < 1 ? at(feed, LF, pf, hd) : hd.setAttribute('opacity', 0)) : at(hz[k], LH[k], pr, hd));
    npy.forEach((g, j) => g.setAttribute('opacity', flick(t - reach[j])));
    nSun.setAttribute('stroke-dashoffset', 1 - ease((t - T.sun) / 600));
    fl.setAttribute('r', f1(1500 * ease((t - T.flood) / 800)));
    letters.forEach((l, i) => { l.style.opacity = flick(t - T.title - i * 70); });
    rule.style.transform = `scaleX(${ease((t - T.rule) / 350)})`; tag.style.opacity = cl((t - T.tag) / 300);
    const pp = ease((t - T.play) / 400); play.style.clipPath = `inset(0 ${f1(100 * (1 - pp))}% 0 0)`; play.style.pointerEvents = pp > .9 ? '' : 'none';
  }
  const st = { live: true, t: 0, done: false };
  const finish = () => { st.done = true; u(T.END + 1); el.classList.add('ready'); if (!D.reduced && !o.still) el.classList.add('live'); };
  if (D.reduced || o.still) finish();
  else { let t0 = null, skip = 0;
    const loop = (now) => { if (!st.live || st.done) return; t0 ??= now; st.t = now - t0 + skip; if (st.t >= T.END) return finish(); u(st.t); requestAnimationFrame(loop); };
    u(0); requestAnimationFrame(loop);
    st.skip = () => { if (!st.done) skip += T.END - st.t; };
    el.addEventListener('pointerdown', (e) => { if (!st.done && !e.target.closest('.h8-play.ready')) st.skip(); }); }
  play.onclick = () => { if (!st.done) return st.skip?.(); o.onPlay?.(); };
  el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !st.done) { e.preventDefault(); st.skip?.(); } });
  setTimeout(() => play.focus({ preventScroll: true }), 30);
  return Object.assign(st, { el, T, u, finish, destroy: () => { st.live = false; el.remove(); } });
}

/* ---------- 2. the menu map: land in one flat blue, cities as squares, the shortest network joining them ---------- */
export function mapArt(m = MAPS[0], w = 560, h = 700) {
  const lat0 = m.c.reduce((a, p) => a + p[0], 0) / m.c.length; const k = Math.cos(lat0 * Math.PI / 180); const pj = (la, lo) => [lo * k, -la];
  const land = (LANDS[m.id] || []).map(pl => pl.map(([lo, la]) => pj(la, lo))); const all = land.flat().concat(m.c.map(([la, lo]) => pj(la, lo)));
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min((w - 8) / (x1 - x0), (h - 8) / (y1 - y0)); const ox = (w - (x1 - x0) * s) / 2, oy = (h - (y1 - y0) * s) / 2;
  const X = ([x, y]) => [ox + (x - x0) * s, oy + (y - y0) * s];
  const landD = land.map(pl => 'M' + pl.map(q => X(q).map(f1).join(' ')).join('L') + 'Z').join('');
  const P = m.c.map(([la, lo]) => X(pj(la, lo)));
  /* Prim: shortest network joining every city; then breadth-first from the city nearest the middle */
  const n = P.length, d = (i, j) => Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
  const cx = P.reduce((a, p) => a + p[0], 0) / n, cy = P.reduce((a, p) => a + p[1], 0) / n;
  const root = P.map((p, i) => i).sort((a, b) => Math.hypot(P[a][0] - cx, P[a][1] - cy) - Math.hypot(P[b][0] - cx, P[b][1] - cy))[0];
  const inT = new Set([root]), best = P.map((_, i) => [d(i, root), root]), edges = [], adj = P.map(() => []);
  while (inT.size < n) { let bi = -1; for (let i = 0; i < n; i++) if (!inT.has(i) && (bi < 0 || best[i][0] < best[bi][0])) bi = i;
    inT.add(bi); edges.push([best[bi][1], bi]); adj[bi].push(best[bi][1]); adj[best[bi][1]].push(bi);
    for (let i = 0; i < n; i++) if (!inT.has(i) && d(i, bi) < best[i][0]) best[i] = [d(i, bi), bi]; }
  const depth = P.map(() => -1); depth[root] = 0; const q = [root]; while (q.length) { const a = q.shift(); adj[a].forEach(b => { if (depth[b] < 0) { depth[b] = depth[a] + 1; q.push(b); } }); }
  const svg = `<svg class="h8-map" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${m.name}: ${n} cities">
    <path class="h8-land" d="${landD}" fill="${HC.blue}"/>
    <g class="h8-net" fill="none" stroke="${HC.paper}" stroke-width="2">${edges.map(([a, b]) => `<path d="M${P[a].map(f1).join(' ')}L${P[b].map(f1).join(' ')}" pathLength="1" data-d="${depth[b]}"/>`).join('')}</g>
    <g class="h8-cities">${P.map((p, i) => `<rect x="${f1(p[0] - 4)}" y="${f1(p[1] - 4)}" width="8" height="8" fill="${i === root ? HC.yellow : HC.paper}" data-d="${depth[i]}"/>`).join('')}</g>
    <rect class="h8-spark" width="10" height="10" fill="${HC.yellow}" opacity="0"/>
  </svg>`;
  return { svg, edges, P, depth, root, adj, maxD: Math.max(...depth) };
}

/* ---------- 2. the menu ---------- */
export function mountMenu(root, o = {}) {
  const el = document.createElement('div'); el.className = 'h8-menu'; const rs = o.resume; const m = MAPS[0]; const art = mapArt(m, 520, 690);
  const shp = (k) => ({ sq: `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><rect x="2" y="2" width="16" height="16" fill="${HC.yellow}"/></svg>`,
    ci: `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="${HC.blue}"/></svg>`,
    tr: `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M10 2L19 18H1Z" fill="${HC.red}"/></svg>`,
    ln: `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M2 6H18M2 14H18" stroke="${HC.ink}" stroke-width="3"/></svg>` })[k];
  el.innerHTML = `<section class="h8-side">
      <div class="h8-mt"><h1>Grid<br>Master</h1><i class="h8-rule" aria-hidden="true"></i><p class="h8-tag">The energy strategy game</p></div>
      <nav class="h8-nav" aria-label="Main menu">
        ${rs ? `<button class="h8-cont s5-cont"><span class="h8-ct"><b>Continue</b><small>Round ${rs.round} · ${m.name}</small></span><span class="h8-cos">${rs.cos.map(c => coMark(c, 30)).join('')}</span></button>` : ''}
        <button class="h8-new s5-new"><span>New game</span><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M5 12H19M13 6L19 12L13 18" fill="none" stroke="currentColor" stroke-width="3"/></svg></button>
        <ul class="h8-more">
          <li><button data-go="maps">${shp('sq')}<span>Maps</span></button></li>
          <li><button data-go="how">${shp('tr')}<span>How to play</span></button></li>
          <li><button data-go="settings">${shp('ci')}<span>Settings</span></button></li>
        </ul>
      </nav>
      <p class="h8-foot">Round 8 study · no audio</p>
    </section>
    <section class="h8-right" aria-label="Map">
      <div class="h8-sun" aria-hidden="true"></div>
      <div class="h8-mapw">${art.svg}</div>
      <p class="h8-cap"><b>${m.name}</b><span class="num">${m.c.length} cities · ${Object.keys(m.regs).length} regions</span></p>
    </section>`;
  root.appendChild(el);
  const $ = (s) => el.querySelector(s), $$ = (s) => [...el.querySelectorAll(s)];
  $$('.h8-nav [data-go]').forEach(b => b.onclick = () => o.onGo?.(b.dataset.go));
  $('.h8-new').onclick = () => o.onNew?.(); if (rs) $('.h8-cont').onclick = () => o.onResume?.();
  /* entrance: the column steps in, the land appears, the network lights from the middle outwards; then now and then
     a spark runs from the middle out along the network */
  const st = { live: true }; const edgesEl = $$('.h8-net path'), cities = $$('.h8-cities rect'), spark = $('.h8-spark');
  const still = D.reduced || o.still; const STEP = 110, T0 = 500;
  const u = (t) => { edgesEl.forEach(e => { const dd = +e.dataset.d; e.setAttribute('stroke-dasharray', '1 1'); e.setAttribute('stroke-dashoffset', 1 - ease((t - T0 - (dd - 1) * STEP) / 220)); });
    cities.forEach(c => { const dd = +c.dataset.d; c.setAttribute('opacity', flick(t - T0 - dd * STEP + 30)); }); };
  if (still) { u(1e6); el.classList.add('ready'); }
  else { const items = $$('.h8-mt > *, .h8-nav > button, .h8-more li, .h8-foot');
    items.forEach((it, i) => it.animate([{ transform: 'translateY(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: 80 + i * 60, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' }));
    $('.h8-mapw').animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], { duration: 620, delay: 150, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' });
    $('.h8-sun').animate([{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 700, delay: 100, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' });
    const END = T0 + (art.maxD + 2) * STEP; let t0 = null; let path = null, ps = 0;
    const loop = (now) => { if (!st.live) return; t0 ??= now; const t = now - t0; if (t < END + 300) u(t);
      /* spark: every 2.6 s walk from the middle out to a far city */
      if (t > END + 600) { const k = Math.floor((t - END - 600) / 2600), ph = (t - END - 600) % 2600;
        if (!path || path.k !== k) { let a = art.root; const seq = [a]; const rnd = ((k * 9301 + 49297) % 233280) / 233280; let r = rnd;
          while (true) { const nx = art.adj[a].filter(b => art.depth[b] > art.depth[a]); if (!nx.length) break; a = nx[Math.floor(r * nx.length) % nx.length]; r = (r * 7.31 + .37) % 1; seq.push(a); }
          path = { k, seq }; }
        const sq = path.seq, dur = 1600, f = ph / dur; if (f <= 1 && sq.length > 1) { const x = f * (sq.length - 1), i = Math.min(sq.length - 2, Math.floor(x)), g = x - i;
          const A = art.P[sq[i]], B = art.P[sq[i + 1]]; spark.setAttribute('x', f1(A[0] + (B[0] - A[0]) * g - 5)); spark.setAttribute('y', f1(A[1] + (B[1] - A[1]) * g - 5)); spark.setAttribute('opacity', 1); }
        else spark.setAttribute('opacity', 0); }
      requestAnimationFrame(loop); };
    u(0); requestAnimationFrame(loop); el.classList.add('ready'); }
  return Object.assign(st, { el, destroy: () => { st.live = false; el.remove(); } });
}

/* ---------- play → menu: a red curtain with the poster's slanted edge rises over the poster and carries on upwards,
   uncovering the menu ---------- */
export function curtain(root, swapFn) {
  if (D.reduced) { swapFn(); return Promise.resolve(); }
  const c = document.createElement('div'); c.className = 'h8-curtain'; c.setAttribute('aria-hidden', 'true'); root.appendChild(c);
  const E = 'cubic-bezier(.7,0,.2,1)';
  return c.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(-12%)' }], { duration: 520, easing: E, fill: 'both' }).finished
    .then(() => { swapFn(); root.appendChild(c); return c.animate([{ transform: 'translateY(-12%)' }, { transform: 'translateY(-115%)' }], { duration: 560, easing: E, fill: 'both' }).finished; })
    .then(() => c.remove());
}

/* ---------- small sheets: how to play, settings ---------- */
const HOW = [
  ['Turn order', 'Whoever powers the most cities goes first, and that is a disadvantage: the leader buys and builds last.'],
  ['Auction', 'Each player may put one power plant up for auction. Bid or pass; you can own up to three plants (four with two players).'],
  ['Resources', 'Buy coal, oil, garbage and uranium for your plants. The last in turn order buys first; prices rise as the market empties.'],
  ['Build', 'Connect new cities to your network: pay the city and the link to it. Later steps let a second and third company share a city.'],
  ['Power', 'Burn fuel, power as many of your cities as your plants allow and get paid. The first to reach the target and power the most cities wins.'],
];
export function sheet(root, kind, o = {}) {
  const sh = document.createElement('div'); sh.className = 'h8-sheet'; sh.setAttribute('role', 'dialog');
  const seg = (k, items, label) => `<div class="su-seg su-seg6" role="radiogroup" aria-label="${label}" data-k="${k}">${items.map(([v, t]) => `<button role="radio" aria-checked="${String(o.prefs?.[k] ?? '') === String(v)}" data-v="${v}">${t}</button>`).join('')}</div>`;
  if (kind === 'how') { sh.setAttribute('aria-label', 'How to play');
    sh.innerHTML = `<header class="su-h"><button class="su-back" aria-label="Back">‹</button><h2>How to play</h2></header>
      <p class="h8-lead">Build a power network across the map. Every round has five steps.</p>
      <ol class="h8-how">${HOW.map(([t, d], i) => `<li><span class="h8-hn num">${i + 1}</span><b>${t}</b><p>${d}</p></li>`).join('')}</ol>`; }
  else { sh.setAttribute('aria-label', 'Settings'); const p = o.prefs || {}; p.motion ??= D.reduced ? 'reduced' : 'full'; p.auto = !!p.auto;
    sh.innerHTML = `<header class="su-h"><button class="su-back" aria-label="Back">‹</button><h2>Settings</h2></header>
      <div class="h8-set">
        <section><span class="lbl">Rival turns</span>${seg('rivals', [['watch', 'Watch'], ['fast', 'Fast']], 'Rival turns')}<small>Watch each rival bid, buy and build, or skip ahead.</small></section>
        <section><span class="lbl">Next phase</span>${seg('auto', [['false', 'On tap'], ['true', 'Automatic']], 'Next phase')}<small>On tap waits for Continue between phases.</small></section>
        <section><span class="lbl">Motion</span>${seg('motion', [['full', 'Full'], ['reduced', 'Reduced']], 'Motion')}<small>Reduced shows every finished picture at once.</small></section>
      </div>`;
    sh.querySelectorAll('.su-seg').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => { const k = g.dataset.k, v = b.dataset.v;
      p[k] = k === 'auto' ? v === 'true' : v; if (k === 'motion') D.reduced = v === 'reduced';
      g.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === b)); })); }
  root.appendChild(sh);
  const close = () => (D.reduced ? Promise.resolve() : sh.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 400, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' }).finished).then(() => sh.remove());
  sh.querySelector('.su-back').onclick = close; sh.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  if (!D.reduced) sh.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' });
  setTimeout(() => sh.querySelector('.su-back').focus({ preventScroll: true }), 30);
  return { el: sh, close };
}
