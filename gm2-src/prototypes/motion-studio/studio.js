/* GM2 Motion & Layout Studio: the shell. Lists the studies, plays one at a time in a device frame, measures every
   play, and shows the current game beside a proposal when asked. State lives in the URL hash and localStorage. */
import { S, DIRS, stopAll, measure, PERF, $, $$, T } from './core.js';
import { HEROES, SPECIMENS, SCREENS } from './screens.js';

const DEV = { mac: [1440, 900], ipad: [1180, 820], iphone: [852, 393] };
const GROUPS = [
  { k: 'screens', t: 'Screen layouts', items: SCREENS },
  { k: 'heroes', t: 'Hero reveals', items: HEROES },
  { k: 'motion', t: 'Motion vocabulary', items: SPECIMENS },
  { k: 'about', t: 'Research and directions', items: [{ id: 'sources', t: 'Sources, licences, decisions', doc: true }, { id: 'bench', t: 'Performance bench', doc: true }] },
];
const ALL = GROUPS.flatMap(g => g.items.map(i => ({ ...i, g: g.k })));
/* where the current game shows the same moment (heroes and screens; specimens are compared inside their screens) */
const CUR_HERO = { 'h-expand': '../../game15.html', 'h-logo': '../../game15.html', 'h-video': '../../game15.html', 'h-min': '../../game15.html', 'h-shrink': '../../bauhaus15.html', 'h-type': '../../game15.html?auto=founders&seed=4242', 'h-circle': '../../endgame15.html?mode=founders' };
const PRIO = new Set(['line', 'over', 'sweep', 'mask', 'count', 'flip', 'morph']);

/* embed (#s-build.e): only the stage and its playback tools, for the review questionnaire */
const EMBED = location.hash.endsWith('.e'); if (EMBED) document.body.classList.add('embed');
const pref = JSON.parse(localStorage.getItem('gm2-ms') || '{}');
Object.assign(S, { dir: pref.dir || 'mech', speed: pref.speed || 1, ease: pref.ease || 'auto', intensity: pref.intensity ?? 1, edition: pref.edition || 'founders' });
let dev = pref.dev || 'ipad', cmp = false, cur = null;
const save = () => localStorage.setItem('gm2-ms', JSON.stringify({ dir: S.dir, speed: S.speed, ease: S.ease, intensity: S.intensity, edition: S.edition, dev }));

/* list */
$('#list').innerHTML = GROUPS.map(g => `<h2>${g.t}</h2><ol>${g.items.map(i => `<li><button data-id="${i.id}"><span class="n">${i.n ?? ''}</span><span class="t">${i.t}${PRIO.has(i.id) ? '<i class="pri" title="Priority technique">priority</i>' : ''}</span>${i.verdict ? `<span class="v v-${i.verdict.split(' ')[0]}">${i.verdict}</span>` : ''}</button></li>`).join('')}</ol>`).join('');
$('#list').onclick = (e) => { const b = e.target.closest('button[data-id]'); if (b) location.hash = b.dataset.id; };

/* tools */
$('#dir').innerHTML = Object.entries(DIRS).map(([k, d]) => `<button data-v="${k}">${d.name}</button>`).join('');
const seg = (id, val, on) => { $$(`#${id} button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === val)); $(`#${id}`).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; $$(`#${id} button`).forEach(x => x.setAttribute('aria-pressed', x === b)); on(b.dataset.v); }; };
seg('dir', S.dir, (v) => { S.dir = v; dirNote(); save(); play(); });
seg('dev', dev, (v) => { dev = v; save(); fit(); play(); });
seg('ed', S.edition, (v) => { S.edition = v; save(); play(); });
const sl = (id, o, key, fmt) => { const el = $(`#${id}`); el.value = S[key]; $(`#${o}`).textContent = fmt(S[key]); el.oninput = () => { S[key] = +el.value; $(`#${o}`).textContent = fmt(S[key]); }; el.onchange = () => { save(); play(); }; };
sl('speed', 'speedO', 'speed', v => `×${(1 / v).toFixed(2)}`); /* shown as a duration factor: right = faster */
sl('int', 'intO', 'intensity', v => `${Math.round(v * 100)} %`);
$('#ease').value = S.ease; $('#ease').onchange = (e) => { S.ease = e.target.value; save(); play(); };
$('#rm').checked = S.reduced; $('#rm').onchange = (e) => { S.reduced = e.target.checked; play(); };
$('#replay').onclick = () => play();
$('#cmp').onclick = () => { cmp = !cmp; $('#cmp').setAttribute('aria-pressed', cmp); showCompare(); fit(); };
addEventListener('keydown', (e) => { if (EMBED || e.target.closest('input, select, textarea')) return;
  if (e.key === 'r' || e.key === 'R') play();
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const i = ALL.findIndex(x => x.id === cur?.id); const n = ALL[(i + (e.key === 'ArrowDown' ? 1 : -1) + ALL.length) % ALL.length]; location.hash = n.id; e.preventDefault(); } });
function dirNote() { const d = DIRS[S.dir]; $('#dirnote').innerHTML = `<b>${d.name}.</b> ${d.idea} <span>Beat ${d.base} ms, stagger ${d.stagger} ms, overshoot ${Math.round(d.over * 100)} %, contact knock ${d.shake} px.</span>`; }

/* device frame: the stage is the device's logical size, scaled to fit the view */
function fit() { const [W, H] = DEV[dev]; const st = $('#stage'), fr = $('#devFrame'); st.style.width = W + 'px'; st.style.height = H + 'px'; fr.className = 'dev dev-' + dev;
  st.dataset.dev = dev; const view = $('#view'); const cols = cmp && !$('#curWrap').hidden ? 2 : 1; const avW = (view.clientWidth - (cols - 1) * 24) / cols - 28, avH = view.clientHeight - 56;
  const k = Math.max(.1, Math.min(avW / W, avH / H, 1.2)); st.style.transform = `scale(${k})`; fr.style.width = W * k + 'px'; fr.style.height = H * k + 'px';
  const cf = $('#curFrame'), cd = $('#curDev'); cd.className = 'dev dev-' + dev; cf.style.width = W + 'px'; cf.style.height = H + 'px'; cf.style.transform = `scale(${k})`; cd.style.width = W * k + 'px'; cd.style.height = H * k + 'px'; }
new ResizeObserver(() => fit()).observe($('#view'));
function curURL() { if (!cur) return null; return cur.current || CUR_HERO[cur.id] || null; }
function showCompare() { const u = curURL(); const w = $('#curWrap'); w.hidden = !(cmp && u); $('#cmp').disabled = !u; $('#cmp').title = u ? '' : 'Motion specimens are compared inside the screens that use them';
  if (cmp && u) { const f = $('#curFrame'); if (f.dataset.u !== u) { f.dataset.u = u; f.src = u; } $('#curOpen').href = u; } }

/* sheet: what the study is for, what it costs, what it measured */
const CX = { S: 'Small: a few lines on the existing feel15.js helpers', M: 'Medium: one new helper or a screen-level sequence', L: 'Large: touches a phase screen and its state' };
function sheet(r) { const i = cur; if (!i || i.doc) return;
  $('#sheet').innerHTML = `<div class="sh-a"><h2>${i.n ? `<span>${i.n}</span>` : ''}${i.t}</h2>${i.where ? `<p class="where">For: ${i.where}</p>` : ''}${i.heroes ? `<p class="where">Hero: ${i.heroes}</p>` : ''}<p>${i.app}</p></div>
    <dl class="sh-b"><dt>Reference</dt><dd>${i.ref || i.refs}</dd>${i.verdict ? `<dt>Verdict</dt><dd>${i.verdict}</dd>` : ''}<dt>Complexity</dt><dd>${CX[i.cx]}</dd><dt>Cost</dt><dd>${i.perf}</dd>
    <dt>Measured</dt><dd class="ms-r">${r && !r.frames ? 'Nothing animated (reduced motion: end states only).' : r ? `${r.fps} fps average, p95 frame ${r.p95} ms, worst ${r.worst} ms, ${r.drops} frames over 20 ms${r.long ? `, ${r.long} ms long tasks` : ''}. This browser on this machine, ${dev} frame at ${Math.round(r.ms / 100) / 10} s.` : 'measuring…'}</dd></dl>`; }

/* play: interrupt whatever runs, rebuild the study, measure until every animation has finished */
let playing = 0;
async function play() { if (!cur) return; stopAll(); const id = ++playing; const st = $('#stage'); st.innerHTML = ''; showCompare(); fit();
  if (cur.doc) { st.innerHTML = ''; return doc(cur.id); }
  $('#sheet').hidden = false; sheet(null); $('#proCap').textContent = `Proposal · ${DIRS[S.dir].name}`;
  const m = measure(cur.id, 600); try { await cur.run(st); } catch (e) { console.error(e); st.insertAdjacentHTML('beforeend', `<p class="err">This study failed to play: ${e.message}</p>`); }
  const r = await m; if (id === playing) sheet(r); return r; }
function route() { $('#docArea')?.remove(); const id = location.hash.slice(1).replace(/\.e$/, '') || 's-open'; cur = ALL.find(x => x.id === id) || ALL[0];
  $$('#list button[data-id]').forEach(b => b.setAttribute('aria-current', b.dataset.id === cur.id)); document.body.classList.toggle('docmode', !!cur.doc); play(); }
addEventListener('hashchange', route);

/* research and bench pages */
async function doc(id) { $('#sheet').hidden = true; const st = $('#stage'); document.body.classList.add('docmode');
  if (id === 'sources') { $('#docArea')?.remove(); $('#view').insertAdjacentHTML('afterend', `<article class="doc" id="docArea">${SOURCES}</article>`); return; }
  $('#docArea')?.remove(); $('#view').insertAdjacentHTML('afterend', `<article class="doc" id="docArea"><h2>Performance bench</h2><p>Plays every study once at the current settings and records frame times with requestAnimationFrame. It measures this browser on this machine; an iPad run is still needed before anything ships (open this page on the iPad and press Run).</p><p><button class="tb go" id="runB">Run all ${ALL.filter(x => !x.doc).length} studies</button> <span id="benchS"></span></p><table class="btab"><thead><tr><th>Study</th><th>fps</th><th>p95 ms</th><th>worst ms</th><th>&gt;20 ms</th><th>long tasks</th></tr></thead><tbody id="benchB"></tbody></table></article>`);
  void st; $('#runB').onclick = async () => { const items = ALL.filter(x => !x.doc); $('#benchB').innerHTML = ''; const back = cur;
    for (const [n, it] of items.entries()) { $('#benchS').textContent = `${n + 1} / ${items.length}: ${it.t}`; cur = it; document.body.classList.remove('docmode'); fit(); const r = await play(); document.body.classList.add('docmode');
      $('#benchB').insertAdjacentHTML('beforeend', `<tr class="${r.drops > 2 ? 'warn' : ''}"><td>${it.t}</td><td>${r.fps}</td><td>${r.p95}</td><td>${r.worst}</td><td>${r.drops}</td><td>${r.long}</td></tr>`); }
    cur = back; stopAll(); $('#stage').innerHTML = ''; const all = PERF.history.slice(-items.length); const worst = all.reduce((a, b) => b.p95 > a.p95 ? b : a);
    $('#benchS').textContent = `Done on ${dev}. Median fps ${all.map(x => x.fps).sort((a, b) => a - b)[all.length >> 1]}; highest p95 ${worst.p95} ms (${worst.label}).`; window.benchResult = { dev, ua: navigator.userAgent, results: all }; }; }

const SOURCES = `<h2>What the five sites offer Grid Master</h2>
<p>All five are MIT-licensed (checked 9 Dec 2026 on GitHub: ibelick/motion-primitives, WatermelonCorp/watermelon-platform, kokonut-labs/kokonutui, bklit/bklit-ui, juliangarnier/anime). Four of them are React + Tailwind + Motion (framer-motion) component kits; GM2 is vanilla JS with no build step and no dependencies, so <b>none of their code is imported</b>. Their techniques are rebuilt here on the Web Animations API, SVG and CSS, the stack GM2 already uses (feel15.js). If any snippet is ever copied verbatim, the MIT notice has to travel with it.</p>
<table class="src"><thead><tr><th>Site</th><th>What it is</th><th>Taken into the studio</th><th>Left out, and why</th></tr></thead><tbody>
<tr><td>motion-primitives.com</td><td>~33 React/Motion primitives (text-effect, sliding-number, animated-number, border-trail, morphing-dialog, transition-panel, tilt, spotlight). The docs site refused automated reading; the component source was read on GitHub.</td><td>Sliding number (per-digit column, spring 280/18) → the income odometer. Morphing dialog → panels that open out of their key (already P-M16 in the game). Text effect stagger 50 ms → masked letter rises.</td><td>Blur-in text presets (filter blur is costly on iPad and soft, against material fidelity); spotlight, glow, border-trail (decorative light, principle 5).</td></tr>
<tr><td>ui.watermelon.sh</td><td>A large registry (800+ examples) of React 19 + Tailwind 4 + Motion blocks for marketing pages and dashboards.</td><td>Nothing specific: the category pages expose no per-component detail without its MCP, and the blocks are landing-page sections.</td><td>Landing-page aesthetics. Its terms ask adopters to check per-component licensing; not needed since nothing is copied.</td></tr>
<tr><td>kokonutui.com</td><td>~190 React/Motion components. The most physical of the five.</td><td>Flick Card (lift and thickness while turning; own spring, stiffness 170, damping 20) → plant flip. Detent Dial → bid dial in 1 € detents. Split-flap text (WAAPI, 56 ms per flap, the same verb as GM2's round-1 order). Hold Button (1200 ms hold, 300 ms drain) → candidate for irreversible commits such as discarding a plant. Slide to Confirm spring 520/42.</td><td>Liquid gauge, particle button, gradient button, glitch text: decoration or organic forms.</td></tr>
<tr><td>ui.bklit.com (now bklit.com)</td><td>React chart kit on d3-shape, d3-geo, Motion and Number Flow.</td><td>Bars that draw to length with their figure counting on the same clock → endgame standings. Choropleth idea → region-coloured stats (not built).</td><td>The d3 + React stack; GM2 draws its own SVG.</td></tr>
<tr><td>animejs.com</td><td>Anime.js v4, framework-free, ES modules, tree-shakeable. Full library 49 KB as stated on the site; SVG module ~1 KB, WAAPI module ~2 KB, spring ~1 KB.</td><td>Its ideas, reimplemented: createDrawable (line draw) = stroke-dashoffset; stagger grid/from-centre = delay by grid or graph distance; spring() = a damped spring sampled into CSS linear() (core.js, 20 lines); morphTo = 24-ray clip-path polygons.</td><td>The library itself. Everything the studio needs runs on WAAPI with no new dependency (house rule). It would earn its place only for FLIP layout of reflowing grids or scroll-linked sequences, which GM2 does not need.</td></tr></tbody></table>
<h2>Three motion directions</h2>
<table class="src"><thead><tr><th></th><th>Mechanical Bauhaus</th><th>Architectural Precision</th><th>Electric Modernism</th></tr></thead><tbody>
<tr><td>Idea</td><td>${DIRS.mech.idea}</td><td>${DIRS.arch.idea}</td><td>${DIRS.elec.idea}</td></tr>
<tr><td>Beat / stagger</td><td>${DIRS.mech.base} / ${DIRS.mech.stagger} ms, ordered by grid</td><td>${DIRS.arch.base} / ${DIRS.arch.stagger} ms, ordered left to right</td><td>${DIRS.elec.base} / ${DIRS.elec.stagger} ms, ordered by network distance</td></tr>
<tr><td>Easing</td><td>${DIRS.mech.ease}</td><td>${DIRS.arch.ease}</td><td>${DIRS.elec.ease}</td></tr>
<tr><td>Landing</td><td>3.5 % spring, 3 px knock</td><td>no overshoot, no knock</td><td>9 % spring, 1.5 px knock</td></tr>
<tr><td>Closest to</td><td>DEC-005 kinetic geometry, MOTION-TILES beat grid, today's tile verbs</td><td>REF-003 / REF-007 line → outline → solid, today's panel masks</td><td>REF-004 light travels then matter responds, today's Power phase</td></tr>
<tr><td>Risk</td><td>Can feel stiff if every move holds</td><td>Can feel slow in repeated actions (P-M20 damping needed)</td><td>Fast and bright; needs the one-sweep rule or it becomes spectacle</td></tr></tbody></table>
<h2>Constraints kept</h2>
<ul><li>Gameplay unchanged: every study uses real data (Germany map, de deck plants, market price ladders, payout table) and no rule is simulated differently from the engine.</li>
<li>Classic stays colours only (no names, initials or abilities); Founders Era shows marks, initials and abilities. Switch Edition at the top to check every study.</li>
<li>Readability: names, link costs, prices and figures arrive, then hold still; nothing you must read moves while you read it.</li>
<li>Transform, opacity, stroke-dashoffset and clip-path only, except the mode plinths (one flex-grow change per tap) and the endgame iris (clip-path circle; measure on iPad).</li>
<li>Every animation is interruptible (Replay or switching cancels it) and reduced motion shows end states at once.</li>
<li>Devices: GM2 is iPad-first (DEC-006); the Mac and iPhone frames are previews, as asked. iPhone landscape uses the same compositions with the panel narrowed.</li></ul>
<h2>Not reached</h2><ul><li>motion-primitives.com docs pages (HTTP 403 to automated reading): read from its GitHub source instead.</li><li>REF-017 #7 Circular hero reveal: the recording ends on its title, so the endgame iris is designed from the name.</li><li>No iPad measurement yet: the bench page runs on any device.</li></ul>`;

dirNote(); route();
