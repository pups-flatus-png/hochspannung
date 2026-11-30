/* GM2 Bauhaus — concept page: play screen (switchable), the two maps, colour and shape, type, kinetic motion. */
import { mountScreen, plantCard } from './screen.js';
import { createBHWorld } from './world.js';
import { createRenderer } from '../studio/gl.js';
import { attachCamera } from '../studio/world.js';
import { createController, ENGINE } from '../studio/play.js';
import { createAI } from '../engine/ai.js';
import { PAL, RES, RES_BH, PLANT_BH, CO_BH, PHASES, shapeSVG, resGlyph, coMark } from './tokens.js';

const Q = new URLSearchParams(location.search); const $ = (s) => document.querySelector(s);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches || Q.get('reduced') === '1';
const MECH = 'cubic-bezier(.7,0,.2,1)';

/* ---------- 01 play screen ---------- */
const st = { phase: Q.get('phase') || 'resources', map: Q.get('map') || 'geo', type: Q.get('type') || 'dessau', orient: Q.get('orient') || 'land' };
let scr = null; const frame = $('#frame');
function fit() { if (!scr) return; const r = scr.root; const W = r.offsetWidth, H = r.offsetHeight; const avail = Math.min(frame.clientWidth, 1180);
  const s = Math.min(1, avail / W); r.style.transform = `scale(${s})`; r.style.transformOrigin = '0 0'; frame.style.height = H * s + 'px'; frame.style.width = W * s + 'px'; }
function show() {
  if (scr) scr.destroy(); frame.replaceChildren();
  scr = mountScreen(frame, { phase: st.phase, map: st.map, type: st.type, orient: st.orient === 'port' ? 'portrait' : 'landscape', preserve: Q.has('shot') });
  document.body.dataset.type = st.type; fit();
  document.querySelectorAll('#ctl .seg').forEach(g => g.querySelectorAll('button').forEach(b => { const on = st[g.dataset.k] === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
  window.scr = scr;
}
document.querySelectorAll('#ctl .seg button').forEach(b => b.onclick = () => { st[b.parentElement.dataset.k] = b.dataset.v; show(); });
addEventListener('resize', fit);

/* ---------- 02 maps ---------- */
function ffwd(C, cond) { const AI = createAI(C.E); let g = 0; while (!cond(C.ES) && g++ < 6000) C.ES = C.E.apply(C.ES, AI.decide(C.ES, C.E.actor(C.ES))).state; }
const mapC = createController({ players: 4, humans: [0], seed: 2027 }); ffwd(mapC, s => s.round >= 4 && s.fsm === 'PHASE_4_BUILD_CITIES');
const maps = {};
for (const v of ['diagram', 'geo', 'mosaic']) { const host = $('#map-' + v); const cv = document.createElement('canvas'); host.appendChild(cv);
  const R = createRenderer(cv, { shadowSize: 2048, post: true, preserve: Q.has('shot') }); const Wd = createBHWorld(R, mapC.view(), { variant: v });
  const f = Wd.frame(host.clientWidth / host.clientHeight); const cam = attachCamera(R, cv, { lim: { dist: [f.dist * .3, f.dist * 1.25] } }); cam.set(f, true); R.resize(); maps[v] = { R, Wd, cam }; }

/* ---------- 03 colour and shape ---------- */
$('#swatches').innerHTML = [['red', 'Red', '#D7301F'], ['yellow', 'Yellow', '#F1BE00'], ['blue', 'Blue', '#1E4D9F'], ['ink', 'Black', '#161616'], ['paper', 'Paper', '#F2EFE7'],
  ['green', 'Green', '#1D7F55'], ['orange', 'Orange', '#E26B12'], ['violet', 'Violet', '#653C93']]
  .map(([k, n, v], i) => `<div class="sw ${i < 5 ? 'pri' : 'sec'}" style="--c:${v}"><i></i><b>${n}</b><span>${v}</span><small>${i < 5 ? (i < 3 ? 'Primary' : 'Base') : 'Companies'}</small></div>`).join('');
$('#res').innerHTML = RES.map(r => `<div class="tk-i">${resGlyph(r, 44)}<b>${RES_BH[r].name}</b><small>${RES_BH[r].solid}</small></div>`).join('');
$('#cos').innerHTML = Object.entries(CO_BH).map(([k, c]) => `<div class="tk-i">${coMark(k, 48)}<b>${c.name}</b><small>${c.ability}</small></div>`).join('');
$('#pts').innerHTML = [3, 4, 5, 6, 11, 13].map(n => plantCard(ENGINE, n, { size: 'md', slots: false })).join('');

/* ---------- 04 type ---------- */
const SPECS = [
  { k: 'dessau', n: 'A · Dessau', d: 'Futura + Avenir Next', note: 'The canonical geometric sans of the period (1927) for display and numbers, Avenir Next for text. Warmest and most "Bauhaus". On every iPad.' },
  { k: 'norm', n: 'B · Norm', d: 'DIN Condensed + Avenir Next, DIN Alternate figures', note: 'The industrial-standard letter: narrower, engineered, uppercase headings. Fits more in the panel; colder. On every iPad.' },
  { k: 'werkbund', n: 'C · Werkbund', d: 'Futura + Barlow, IBM Plex Mono figures', note: 'Futura headings, a sturdier grotesque for text, monospaced figures so prices align like a ledger. Barlow and Plex are open-licence, already vendored.' },
];
$('#specs').innerHTML = SPECS.map(s => `<article class="spec bh" data-type="${s.k}"><p class="lbl">${s.n}</p><p class="sp-d">${s.d}</p>
  <div class="sp-big">Auction</div><div class="sp-num num"><span class="eur">€</span>128 · 07 · 3/4</div>
  <p class="sp-t">Buy fuel for the next power phase. Kohle &amp; Stahl stores three times the coal; the next coal costs <b class="num">€3</b>.</p>
  <div class="sp-ui"><span class="btn go">Buy for <span class="eur">€</span>14</span><span class="lbl">Round 05 · Step II</span></div><p class="sp-note">${s.note}</p></article>`).join('');

/* ---------- 05 motion ---------- */
const MO = [
  { id: 'snap', n: 'Snap into the slot', d: 'Fuel slides along the grid into the plant, one unit after another, and stops dead with a 2 px recoil.' },
  { id: 'turn', n: 'Phase turn', d: 'The red phase marker travels to the next phase and turns a quarter while it moves; the label changes as it lands.' },
  { id: 'assemble', n: 'Card assembly', d: 'A plant card builds itself: the band wipes in, the number rises from a mask, fuel and output step in from the left.' },
  { id: 'flip', n: 'Bid change', d: 'The old bid slides out upward, the new one follows; a red bar marks the raise.' },
  { id: 'construct', n: 'Construction (3D)', d: 'A line extends along its route, then the city drum gains a tier in your colour: extruded, not faded.' },
];
$('#mo').innerHTML = MO.map(m => `<figure class="mo-c" id="mo-${m.id}"><div class="mo-st"></div><figcaption><b>${m.n}</b><span>${m.d}</span><button class="btn ghost mo-play">Replay</button></figcaption></figure>`).join('');
const A = (el, kf, o) => el.animate(kf, { easing: MECH, fill: 'both', ...o, duration: reduced() ? Math.min(160, o.duration) : o.duration }).finished;

function snapStage(st) { st.innerHTML = `<div class="sn"><div class="sn-src">${Array.from({ length: 4 }, (_, i) => `<i class="tok" data-i="${i}">${resGlyph(i < 3 ? 'coal' : 'coal', 30)}</i>`).join('')}</div>
  <div class="sn-dst">${plantCard(ENGINE, 10, { size: 'md' })}</div></div>`; }
async function snapRun(st) { snapStage(st); await new Promise(r => requestAnimationFrame(r)); const toks = [...st.querySelectorAll('.tok')], slots = [...st.querySelectorAll('.slot')];
  for (let i = 0; i < toks.length; i++) { const a = toks[i].getBoundingClientRect(), b = slots[i].getBoundingClientRect(); const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    if (reduced()) { await A(toks[i], [{ opacity: 1 }, { opacity: 0 }], { duration: 120 }); }
    else { await A(toks[i], [{ transform: 'translate(0,0)' }, { transform: `translate(${dx}px,0)`, offset: .55 }, { transform: `translate(${dx}px,${dy}px) scale(${b.width / a.width})` }], { duration: 520 }); toks[i].style.opacity = 0; }
    slots[i].classList.add('on'); slots[i].innerHTML = resGlyph('coal', 18); A(slots[i], [{ transform: 'translateY(2px)' }, { transform: 'none' }], { duration: 140 }); } }

function turnStage(st, k = 0) { st.innerHTML = `<div class="tu"><ol class="rail">${PHASES.map((p, i) => `<li class="${i < k ? 'done' : i === k ? 'now' : ''}">${shapeSVG(p.shape, 'currentColor', 18)}<span>${p.name}</span></li>`).join('')}</ol><i class="tu-m"></i></div>`; }
let turnK = 0;
async function turnRun(st) { const from = turnK % 4, to = (turnK + 1) % 4; turnK++; turnStage(st, from); await new Promise(r => requestAnimationFrame(r));
  const lis = st.querySelectorAll('li'); const m = st.querySelector('.tu-m'); const base = st.querySelector('.tu').getBoundingClientRect(); const a = lis[from].getBoundingClientRect(), b = lis[to].getBoundingClientRect();
  Object.assign(m.style, { left: a.left - base.left + 'px', top: a.top - base.top + 'px', width: a.width + 'px', height: a.height + 'px' }); lis[from].classList.remove('now'); lis[from].classList.add('ghost');
  await A(m, [{ transform: 'translateX(0) rotate(0)' }, { transform: `translateX(${(b.left - a.left) / 2}px) rotate(45deg) scale(.6)`, offset: .5 }, { transform: `translateX(${b.left - a.left}px) rotate(90deg)` }], { duration: 640 });
  lis[from].classList.remove('ghost'); lis[from].classList.add('done'); lis[to].classList.add('now'); m.remove(); }

function asmStage(st) { st.innerHTML = `<div class="as">${plantCard(ENGINE, 21, { size: 'lg', slots: true })}</div>`; }
async function asmRun(st) { asmStage(st); const c = st.querySelector('.pc'); const band = c.querySelector('.pc-band'), n = c.querySelector('.pc-n'), t = c.querySelector('.pc-t'), io = [...c.querySelectorAll('.pc-in, .pc-arrow, .pc-out')], sl = [...c.querySelectorAll('.slot')];
  [n, t, ...io, ...sl].forEach(e => e.style.opacity = 0); const body = c.querySelector('.pc-body'); body.style.opacity = 0;
  await A(band, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 360 });
  n.style.opacity = 1; n.style.clipPath = 'inset(0)'; await A(n, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 280 }); t.style.opacity = 1;
  body.style.opacity = 1; A(body, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], { duration: 240 });
  for (const e of io) { e.style.opacity = 1; await A(e, [{ transform: 'translateX(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200 }); }
  for (const e of sl) { e.style.opacity = 1; await A(e, [{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 110 }); } }

let bidV = 14;
function flipStage(st) { st.innerHTML = `<div class="fl"><span class="lbl">Highest bid</span><div class="fl-w"><b class="num fl-v"><span class="eur">€</span>${bidV}</b></div><i class="fl-bar"></i>${coMark('netz', 56)}</div>`; }
async function flipRun(st) { if (!st.querySelector('.fl')) flipStage(st); const w = st.querySelector('.fl-w'); const old = w.querySelector('.fl-v'); bidV += [1, 2, 5][bidV % 3];
  const nw = old.cloneNode(); nw.innerHTML = `<span class="eur">€</span>${bidV}`; nw.classList.add('in'); w.appendChild(nw); const bar = st.querySelector('.fl-bar');
  A(bar, [{ transform: 'scaleX(0)', transformOrigin: 'left' }, { transform: 'scaleX(1)', transformOrigin: 'left' }], { duration: 300 });
  await Promise.all([A(old, [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { duration: 300 }), A(nw, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 300 })]); old.remove(); nw.classList.remove('in'); }

let cons = null;
function consStage(st) { if (cons) { cons.R.destroy(); } st.innerHTML = ''; const cv = document.createElement('canvas'); st.appendChild(cv);
  const C = createController({ players: 4, humans: [0], seed: 2027 }); ffwd(C, s => s.round >= 4 && s.fsm === 'PHASE_4_BUILD_CITIES' && s.seq[s.seqIdx] === 0);
  const R = createRenderer(cv, { shadowSize: 2048, post: true, preserve: Q.has('shot') }); const V = C.view(); const Wd = createBHWorld(R, V, { variant: 'diagram' });
  const me = V.players[0]; const opt = C.Q.buildOptions(C.ES, C.ES.players[0])[0]; const own = me.cities; const L = Wd.links.find(l => (l.a === opt.city && own.includes(l.b)) || (l.b === opt.city && own.includes(l.a)));
  const from = L ? (L.a === opt.city ? L.b : L.a) : own[0]; const A2 = Wd.city[from], B2 = Wd.city[opt.city];
  const cam = attachCamera(R, cv, { lim: { dist: [8, 40] } }); cam.set({ tx: (A2.x + B2.x) / 2, tz: (A2.z + B2.z) / 2, ty: 0, fov: .3, dist: 17, pitch: .72, yaw: -.5 }, true); R.resize(); cons = { R, Wd, me, from, to: opt.city }; }
async function consRun(st) { consStage(st); await new Promise(r => setTimeout(r, 250)); await cons.Wd.build(cons.me.co, cons.from, cons.to); }

const RUN = { snap: [snapStage, snapRun], turn: [(s) => turnStage(s, 0), turnRun], assemble: [asmStage, asmRun], flip: [flipStage, flipRun], construct: [consStage, consRun] };
for (const m of MO) { const fig = $('#mo-' + m.id), stg = fig.querySelector('.mo-st'); const [mk, run] = RUN[m.id]; mk(stg); fig.querySelector('.mo-play').onclick = () => run(stg); }

show();
window.bh = { st, show, maps, RUN, ready: true };
