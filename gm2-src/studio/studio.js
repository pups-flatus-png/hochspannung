/* GM2 Studio page: concept comparison, art directions, feel prototype, rendering proposal, palette. */
import { mountConcept, CONCEPTS, DEVICES } from './concepts.js';
import { mountTable } from './table.js';
import { LOOKS, LOOK_IDS } from './looks.js';
import { D, skipAll, wait } from './director.js';
import { createRenderer } from './gl.js';
import { createWorld, attachCamera } from './world.js';
import { makeState, COMPANIES } from './state.js';

const Q = new URLSearchParams(location.search);
const st = {
  section: location.hash.slice(1) || 'concepts', tv: Q.get('tv') || 'both', tph: Q.get('tph') || 'resources', concept: Q.get('concept') || 'desk', compare: Q.get('compare') === '1', device: Q.get('device') || 'pro11', orient: Q.get('orient') || 'landscape',
  players: +(Q.get('players') || 4), phase: Q.get('phase') || 'resources', look: Q.get('look') || 'A-day', speed: 1, tier: Q.get('tier') || 'high', stress: Q.get('stress') || '',
  scale: Q.get('scale') ? +Q.get('scale') : null, theme: localStorageGet('gm2-studio-theme') || 'auto',
};
function localStorageGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function localStorageSet(k, v) { try { localStorage.setItem(k, v); } catch {} }
if (Q.get('reduced') === '1') D.reduced = true;
if (st.theme !== 'auto') document.documentElement.dataset.theme = st.theme;
const main = document.getElementById('main'), bar = document.getElementById('bar');
let mounted = [];

function sel(name, val, opts, on) { const l = document.createElement('label'); l.innerHTML = `${name} <select>${opts.map(([v, t]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${t}</option>`).join('')}</select>`; l.querySelector('select').onchange = e => on(e.target.value); return l; }
function btn(text, on, isOn) { const b = document.createElement('button'); b.textContent = text; if (isOn) b.classList.add('on'); b.onclick = on; return b; }
const sep = () => { const s = document.createElement('span'); s.className = 'sep'; return s; };

function renderBar() {
  bar.replaceChildren();
  if (st.section === 'concepts' || st.section === 'feel' || st.section === 'world') {
    if (st.section === 'concepts' && st.section !== 'world') {
      bar.append(sel('Concept', st.compare ? 'all' : st.concept, [['all', 'Compare all 3'], ...Object.entries(CONCEPTS).map(([k, v]) => [k, v.name])], v => { st.compare = v === 'all'; if (v !== 'all') st.concept = v; go(); }));
    }
    bar.append(sel('Device', st.device, Object.entries(DEVICES).map(([k, v]) => [k, `${v.name} (${v.w}×${v.h})`]), v => { st.device = v; go(); }),
      sel('Orientation', st.orient, [['landscape', 'Landscape'], ['portrait', 'Portrait']], v => { st.orient = v; go(); }),
      sel('Players', st.players, [2, 3, 4, 5, 6].map(n => [n, n + ' players']), v => { st.players = +v; go(); }),
      sel('Phase', st.phase, [['auction', 'Auction'], ['resources', 'Resources'], ['build', 'Build'], ['power', 'Power']], v => { st.phase = v; mounted.forEach(m => m.setPhase(v)); }),
      sel('Look', st.look, LOOK_IDS.map(k => [k, LOOKS[k].title + ' · ' + LOOKS[k].variant]), v => { st.look = v; go(); }), sep(),
      sel('Speed', D.speed, [[.25, 'Slow-mo ¼×'], [1, '1×'], [2, '2×'], [0, 'Instant']], v => { D.speed = +v; }),
      btn('Reduced motion', (e) => { D.reduced = !D.reduced; e.target.classList.toggle('on', D.reduced); }, D.reduced),
      sel('Stress', st.stress, [['', 'Normal'], ['long', 'Long names'], ['money', 'Max money'], ['both', 'Long names + max money']], v => { st.stress = v; go(); }),
      sel('Tier', st.tier, [['high', 'High (M-series)'], ['medium', 'Medium'], ['low', 'Low (A-series)']], v => { st.tier = v; go(); }),
      btn('Reset state', () => go()), btn('Skip ▸▸', () => skipAll()));
  }
  if (st.section === 'table') {
    bar.append(sel('Concept', st.tv, [['both', 'Compare both'], ['round', 'A · Round table'], ['focus', 'B · Focus card']], v => { st.tv = v; go(); }),
      sel('Moment', st.tph, [['gate', 'Phase gate (Continue)'], ['auction', 'Auction'], ['resources', 'Resources (shared exchange)'], ['build', 'Build (map-first)'], ['power', 'Power / payday']], v => { st.tph = v; go(); }),
      sel('Device', st.device, Object.entries(DEVICES).map(([k, v]) => [k, `${v.name} (${v.w}×${v.h})`]), v => { st.device = v; go(); }),
      sel('Orientation', st.orient, [['landscape', 'Landscape'], ['portrait', 'Portrait']], v => { st.orient = v; go(); }),
      btn('▶ Rivals buy (slow)', () => tables.forEach(t => t.rivalsBuy && t.rivalsBuy())), btn('▶ Phase gate', () => tables.forEach(t => t.gate('resources'))), btn('Reset', () => go()));
  }
  bar.append(sep(), sel('Studio theme', st.theme, [['auto', 'Follow device'], ['light', 'Light'], ['dark', 'Dark']], v => { st.theme = v; localStorageSet('gm2-studio-theme', v); if (v === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v; }));
  const perf = btn('Perf overlay', (e) => { const p = document.getElementById('perf'); const on = p.style.display !== 'block'; p.style.display = on ? 'block' : 'none'; e.target.classList.toggle('on', on); }); bar.append(perf);
}

let tables = [];
function unmount() { mounted.forEach(m => m.destroy()); mounted = []; tables.forEach(t => t.destroy()); tables = []; main.replaceChildren(); }
function showTable() {
  const intro = document.createElement('div'); intro.className = 'doc'; intro.style.marginBottom = '14px';
  intro.innerHTML = `<h2>Play concepts — after your Phase 5 review</h2><p><b>Readability first</b> (≈2× type, 56–64 px targets, far fewer elements), <b>one shared exchange in the middle with every company's plants around it</b>, a <b>central phase gate that waits for Continue</b>, <b>map-first building</b>, and <b>slow rival turns</b> with a pause after each action. Both run on a real seeded game from the engine. Try <i>Resources</i> → “Rivals buy (slow)”.</p>`;
  main.appendChild(intro); const wrap = document.createElement('div'); wrap.className = 'stagewrap'; main.appendChild(wrap);
  const list = st.tv === 'both' ? ['round', 'focus'] : [st.tv];
  for (const v of list) { const dev = DEVICES[st.device]; const land = st.orient !== 'portrait'; const w = land ? dev.w : dev.h, h = land ? dev.h : dev.w; const sc = fitScale(w, h, list.length);
    const f = document.createElement('div'); f.className = 'frame'; f.innerHTML = `<div class="cap"><span>${v === 'round' ? 'A · Round table' : 'B · Focus card'}</span><span>${dev.name} · ${Math.round(sc * 100)}%</span></div>`;
    const devEl = document.createElement('div'); devEl.className = 'dev'; const box = document.createElement('div'); Object.assign(box.style, { width: w * sc + 'px', height: h * sc + 'px', position: 'relative', overflow: 'hidden', borderRadius: '12px' });
    const scaler = document.createElement('div'); scaler.className = 'scaler'; scaler.style.transform = `scale(${sc})`; scaler.style.width = w + 'px'; scaler.style.height = h + 'px'; box.appendChild(scaler); devEl.appendChild(box); f.appendChild(devEl); wrap.appendChild(f);
    tables.push(mountTable(scaler, { variant: v, phase: st.tph, device: st.device, orient: st.orient })); }
}
function fitScale(w, h, n) { const availW = (main.clientWidth - 32 - (n - 1) * 16) / n - 24, availH = innerHeight - main.getBoundingClientRect().top - 120; return st.scale || Math.min(1, availW / w, Math.max(.25, availH / h)); }
function stress() { return { longNames: st.stress === 'long' || st.stress === 'both', maxMoney: st.stress === 'money' || st.stress === 'both' }; }

function frame(concept, n) {
  const dev = DEVICES[st.device]; const land = st.orient !== 'portrait'; const w = land ? dev.w : dev.h, h = land ? dev.h : dev.w; const sc = fitScale(w, h, n);
  const f = document.createElement('div'); f.className = 'frame';
  f.innerHTML = `<div class="cap"><span>${CONCEPTS[concept].name}</span><span>${dev.name} · ${w}×${h} · ${Math.round(sc * 100)}%</span></div>`;
  const devEl = document.createElement('div'); devEl.className = 'dev'; const box = document.createElement('div'); box.style.width = w * sc + 'px'; box.style.height = h * sc + 'px'; box.style.position = 'relative'; box.style.overflow = 'hidden'; box.style.borderRadius = '12px';
  const scaler = document.createElement('div'); scaler.className = 'scaler'; scaler.style.transform = `scale(${sc})`; scaler.style.width = w + 'px'; scaler.style.height = h + 'px';
  box.appendChild(scaler); devEl.appendChild(box); f.appendChild(devEl);
  const blurb = document.createElement('div'); blurb.className = 'blurb'; blurb.textContent = CONCEPTS[concept].blurb; f.appendChild(blurb);
  const m = mountConcept(scaler, { concept, device: st.device, orient: st.orient, players: st.players, phase: st.phase, look: st.look, tier: st.tier, stress: stress() });
  mounted.push(m); return f;
}

const REPLAYS = {
  resources: [['Drop 2 coal + 1 oil', async (m) => { await m.G.demo.addRes('coal'); await m.G.demo.addRes('coal'); await m.G.demo.addRes('oil'); }], ['Buy + rivals', async (m) => { if (!m.G.res.basket.length) { await m.G.demo.addRes('coal'); } await m.G.demo.buy(); }]],
  auction: [['Open auction on 28', (m) => m.G.demo.pick(28)], ['Raise to 31 and bid', async (m) => { if (!m.G.auc.sel) { await m.G.demo.pick(28); } m.G.demo.raise(31); await m.G.demo.bid(); }]],
  build: [['Plan Osnabrück + Kassel', async (m) => { m.G.demo.plan('osnabrueck'); await wait(250); m.G.demo.plan('kassel'); }], ['Build (pylons grow, skyline rises)', async (m) => { if (!m.G.bld.plan.length) { m.G.demo.plan('osnabrueck'); } await m.G.demo.build(); }]],
  power: [['Power up (dusk, flow, lights, income)', (m) => m.G.demo.power()]],
};
function replayBar() {
  const r = document.createElement('div'); r.className = 'replays';
  const add = (t, fn) => { const b = document.createElement('button'); b.textContent = '▶ ' + t; b.onclick = async () => { for (const m of mounted) fn(m); }; r.appendChild(b); };
  for (const ph of ['auction', 'resources', 'build', 'power']) for (const [t, fn] of REPLAYS[ph]) add(`${ph}: ${t}`, async (m) => { if (m.G.phase !== ph) { m.setPhase(ph); await wait(50); } fn(m); });
  add('Phase camera flight', (m) => { if (m.cam) { m.cam.resetTouched(); m.cam.fly({ tx: 5.2, tz: -3.4, dist: 7, pitch: .62, yaw: .35 }, 1200).then(() => wait(500)).then(() => { m.cam.resetTouched(); m.cam.fly({ tx: .4, tz: 1.6, dist: 18.5, pitch: 1.02, yaw: 0 }, 1200); }); } });
  return r;
}

function showConcepts() {
  const rec = document.createElement('div'); rec.className = 'doc'; rec.style.marginBottom = '14px';
  rec.innerHTML = `<h2>Recommendation: 3 · Control desk</h2><p>The only concept that passes the two-second test (what can I afford, at what price, where does it go, whose turn) without navigating. Borrow Station's camera flights for payoff moments and Drawers' rival pop-over. Open question: the desk takes ~36 % of landscape height (principle says ≤ 18 %); proposal is to collapse it in Build and Power. Full reasoning in <code>GATE-2.md</code>.</p>`;
  main.appendChild(rec);
  const wrap = document.createElement('div'); wrap.className = 'stagewrap'; main.appendChild(wrap);
  const list = st.compare ? ['station', 'drawers', 'desk'] : [st.concept];
  list.forEach(c => wrap.appendChild(frame(c, list.length)));
  main.appendChild(replayBar());
}
function showFeel() {
  const d = document.createElement('div'); d.className = 'doc'; d.style.marginBottom = '14px';
  d.innerHTML = `<h2>Feel prototype</h2><p>The defining interaction, at full polish, inside the recommended layout (Control desk), iPad Pro 11″. <b>Resources:</b> touch a row → the cheapest figure lifts on the next frame; drag it onto a plant (valid slots glow, wrong plants say why); release → heavy landing, cost ticks, the market price steps up. Tap a row to auto-place, <b>hold</b> to scoop several, tap an orange slot to return a unit. <b>Auction:</b> switch Phase → Auction, tap a plant, push the chip stack up to raise, Bid.</p><p>Keyboard: Tab to a market row, Enter adds, Backspace undoes. Pointer/Pencil: same gestures with mouse or trackpad.</p>`;
  main.appendChild(d); st.concept = 'desk'; const wrap = document.createElement('div'); wrap.className = 'stagewrap'; main.appendChild(wrap); wrap.appendChild(frame('desk', 1)); main.appendChild(replayBar());
}

async function showLooks() {
  const g = document.createElement('div'); g.className = 'looks'; main.appendChild(g);
  const intro = document.createElement('div'); intro.className = 'doc'; intro.style.marginBottom = '14px';
  intro.innerHTML = `<h2>Art directions</h2><p>Three directions, each with two variants, all rendered live from code with the same seeded 4-player state (no models, no textures). Click a tile to open it with a free camera (drag to pan, pinch / ctrl-wheel to zoom, right-drag or two-finger twist to rotate).</p>`;
  main.insertBefore(intro, g);
  // render snapshots sequentially with one renderer

  const notes = { 'A-day': 'Islanders/Dorfromantik miniature. Warm key, patchwork fields, pylons with coloured cables and right-of-way strips.', 'A-dusk': 'Same world at dusk: the powering payoff. Windows and light pools switch on.', 'B-paper': 'Architectural maquette on planning paper. Networks as flat schematic ribbons (Aicher / operator map).', 'B-blueprint': 'Maquette at night: blueprint table, lit windows.', 'C-dusk': 'Becher industrial blue hour. The grid itself is the light source.', 'C-night': 'Full night. Maximum drama; weakest legibility of land and regions.' };
  for (const id of LOOK_IDS) {
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;left:-3000px;top:0;width:1194px;height:834px'; document.body.appendChild(cv);
    const R = createRenderer(cv, { preserve: true }); const W = createWorld(R, LOOKS[id], makeState(4)); Object.assign(R.cam, { tx: -.8, tz: -1.2, dist: 12.5, pitch: .88, yaw: .12 }); R.resize();
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const url = cv.toDataURL('image/jpeg', .86); R.destroy();
    const f = document.createElement('figure'); f.innerHTML = `<img alt="${LOOKS[id].title} ${LOOKS[id].variant}" src="${url}"><figcaption><b>${id[0]} · ${LOOKS[id].title}</b> — ${LOOKS[id].variant}<br>${notes[id]}</figcaption>`;
    f.onclick = () => { st.look = id; st.section = 'concepts'; st.concept = 'desk'; location.hash = 'concepts'; }; g.appendChild(f);
    cv.remove();
  }
  window.looksReady = true;
}

function showRender() {
  const d = document.createElement('div'); d.className = 'doc'; d.innerHTML = RENDER_DOC; main.appendChild(d);
}
function showPalette() {
  const d = document.createElement('div'); d.className = 'doc'; main.appendChild(d);
  const lum = (h) => { const n = parseInt(h.slice(1), 16); const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const pairs = [['Ink on card (day)', '#23262B', '#FBF7EE', 4.5], ['Ink-2 on card (day)', '#555960', '#FBF7EE', 4.5], ['Ink-3 on card (day, small labels)', '#62656A', '#FBF7EE', 4.5], ['Ink-3 on card-2 (market cells)', '#62656A', '#F2EBDC', 4.5], ['Night ink-3 on night card', '#A29E97', '#2A2D33', 4.5], ['Ink on action orange', '#23262B', '#F26A1B', 4.5], ['White on action orange (rejected)', '#FFFFFF', '#F26A1B', 4.5], ['Ink on paper', '#23262B', '#EFE7D7', 4.5], ['Night ink on night card', '#EEE8DB', '#2A2D33', 4.5], ['Night ink-2 on night card', '#B9B4AA', '#2A2D33', 4.5], ['Bad red on card', '#B23A2E', '#FBF7EE', 4.5], ['OK green on card', '#2E7D4F', '#FBF7EE', 4.5],
    ...Object.values(COMPANIES).map(c => [`White glyph on ${c.name}`, '#FFFFFF', c.col, 3])];
  const sim = { deut: [[.625, .375, 0], [.7, .3, 0], [0, .3, .7]], prot: [[.567, .433, 0], [.558, .442, 0], [0, .242, .758]], trit: [[.95, .05, 0], [0, .433, .567], [0, .475, .525]] };
  const simC = (h, m) => { const n = parseInt(h.slice(1), 16); const c = [n >> 16 & 255, n >> 8 & 255, n & 255]; const o = m.map(r => Math.round(r[0] * c[0] + r[1] * c[1] + r[2] * c[2])); return '#' + o.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join(''); };
  const cos = Object.values(COMPANIES);
  d.innerHTML = `<h2>Palette &amp; type check</h2>
    <h3>Contrast (WCAG 2.x, computed live)</h3><table><tr><th>Pair</th><th>Ratio</th><th>Need</th><th></th></tr>${pairs.map(([n, f, b, need]) => { const r = cr(f, b); return `<tr><td><span class="sw"><i style="background:${b}"></i><i style="background:${f}"></i></span>${n}</td><td>${r.toFixed(2)}:1</td><td>${need}:1</td><td><span class="pill ${r >= need ? 'pass' : 'fail'}">${r >= need ? 'pass' : 'fail'}</span></td></tr>`; }).join('')}</table>
    <p>Decision taken from this table: text on the action orange is <b>ink, not white</b> (white fails at ${cr('#FFFFFF', '#F26A1B').toFixed(2)}:1).</p>
    <h3>Player identities under colour-vision deficiency (approximate simulation)</h3>
    <table><tr><th>Company</th><th>Normal</th><th>Deuteranopia</th><th>Protanopia</th><th>Tritanopia</th><th>Pattern · glyph</th></tr>${cos.map(c => `<tr><td>${c.name}</td>${[null, sim.deut, sim.prot, sim.trit].map(m => `<td><span class="sw"><i style="background:${m ? simC(c.col, m) : c.col}"></i></span></td>`).join('')}<td>${c.pat} · ${c.emblem}</td></tr>`).join('')}</table>
    <p>Colours alone collapse in pairs under deuteranopia/protanopia (e.g. Petronord vs Kohle &amp; Stahl hues converge); every identity therefore also carries a pattern band and a glyph in the emblem, and city slots show the emblem, not a dot.</p>
    <h3>Type</h3><p style="font:700 28px 'Barlow Condensed'">BARLOW CONDENSED 700 — PHASE TITLES 0123456789</p><p style="font:600 22px Barlow;font-variant-numeric:tabular-nums">Barlow 600 tabular: 1 111 € · 47 € · 9999 €</p><p style="font:400 15px Barlow">Barlow 400 body text for tooltips and the tutorial.</p>`;
}

const RENDER_DOC = `<h2>Rendering technology proposal</h2>
<p><b>Recommendation: keep raw WebGL2 (our own ~350-line renderer, as used by every prototype on this page) for Phases 4–6, with a WebGPU path deferred.</b> Approval needed before anything else is vendored.</p>
<table><tr><th></th><th>Raw WebGL2 (current studio)</th><th>three.js, vendored (WebGLRenderer)</th><th>WebGPU (three/webgpu or own)</th></tr>
<tr><td>iPad Safari support</td><td>All supported iPads (WebGL2 since iPadOS 15)</td><td>Same (uses WebGL2)</td><td>Safari 26 / iPadOS 26+ only (Sept 2025); older iPads need a WebGL fallback anyway</td></tr>
<tr><td>Bundle (gzip)</td><td id="sz-own">measured below</td><td id="sz-three">measured below</td><td>three r180 WebGPU build (webgpu + core): 961 KB minified, 260 KB gzip (measured 2026-11-23)</td></tr>
<tr><td>Performance (this scene)</td><td>~50 draw calls via instancing, 60–70k triangles, render-on-demand</td><td>Similar with InstancedMesh; more per-object overhead</td><td>Reported slower than WebGL on many-mesh scenes in three r176–r183 (forum reports); no gain expected for us</td></tr>
<tr><td>What we'd gain</td><td>Full control of the matte material, tiny payload, no dependency</td><td>Loaders, post-processing (outline, bloom), docs, community</td><td>Compute (particles, flow) later</td></tr>
<tr><td>What we'd pay</td><td>Write our own post-processing (outline, bloom) – ~150 lines each</td><td>~3× payload; fight its default materials to avoid the "plastic" look; skinning/high-performance Safari bug noted</td><td>Two code paths</td></tr></table>
<h3>Measured in the studio</h3><div id="perfnums">Open a concept and turn on “Perf overlay”: CPU frame time and draw calls per frame are shown live.</div>
<h3>Rules carried into Phase 4</h3><ul><li>Render only when something moves (the renderer already idles).</li><li>No <code>powerPreference:"high-performance"</code>, no skinned meshes (WebKit bug 276959).</li><li>Quality tiers: shadow map 2048 / 1024 / off, tree count 1400 / 700 / 250, DPR cap 2 / 2 / 1.5.</li></ul>`;

async function measureSizes() {
  try { const own = await Promise.all(['gl.js', 'geo.js', 'world.js', 'director.js'].map(f => fetch('studio/' + f).then(r => r.text()))); const bytes = own.reduce((a, s) => a + s.length, 0);
    const z = await gz(own.join('')); const el = document.getElementById('sz-own'); if (el) el.textContent = `${(bytes / 1024).toFixed(0)} KB source, ${(z / 1024).toFixed(1)} KB gzip (renderer + geometry + world + director)`; } catch {}
  const t = document.getElementById('sz-three'); if (t && window.THREE_SIZE) t.textContent = window.THREE_SIZE;
  else if (t) t.textContent = 'three r180 WebGL build (three.module.min.js + three.core.min.js): 720 KB minified, 179 KB gzip -9 (measured 2026-11-23), before post-processing add-ons';
}
async function gz(s) { if (!('CompressionStream' in window)) return NaN; const cs = new Blob([s]).stream().pipeThrough(new CompressionStream('gzip')); return (await new Response(cs).arrayBuffer()).byteLength; }

function go() {
  unmount(); const s = st.section;
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.s === s));
  renderBar();
  if (s === 'table') showTable();
  else if (s === 'world') { const wrap = document.createElement('div'); wrap.className = 'stagewrap'; main.appendChild(wrap); wrap.appendChild(frame('world', 1)); main.appendChild(replayBar()); }
  else if (s === 'concepts') showConcepts(); else if (s === 'looks') showLooks(); else if (s === 'feel') showFeel(); else if (s === 'render') { showRender(); measureSizes(); } else if (s === 'palette') showPalette();
  window.studio = { st, mounted, D, go, tables: () => tables }; window.ready = true;
}
addEventListener('hashchange', () => { st.section = location.hash.slice(1) || 'concepts'; go(); });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (st.section === 'concepts' || st.section === 'feel' || st.section === 'world') go(); }, 250); });
setInterval(() => { const p = document.getElementById('perf'); if (p.style.display !== 'block' || !mounted[0] || !mounted[0].R) return; const s = mounted[0].R.stats; p.textContent = `cpu ${s.ms.toFixed(2)} ms · draws ${s.draws} · tris ${(s.tris / 1000).toFixed(0)}k · frames ${s.frames}`; }, 250);
go();
