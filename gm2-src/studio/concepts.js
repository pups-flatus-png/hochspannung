/* GM2 studio — three structurally different iPad layout concepts sharing one world + game controller. */
import { createRenderer } from './gl.js';
import { LOOKS } from './looks.js';
import { createWorld, attachCamera } from './world.js';
import { makeState, DE, CITY } from './state.js';
import { createGame } from './game.js';
import { el } from './hud.js';

export const CONCEPTS = {
  station: { name: '1 · Station camera', blurb: 'One station at a time. The camera is the navigation: it flies between Map, Plant market and Exchange. Maximum focus and drama, but you compare across stations from memory.' },
  drawers: { name: '2 · Board + edge drawers', blurb: 'The map is always full-screen. Your mat, the market and rivals live in drawers pulled from the edges where thumbs rest. Map-first, flexible, but drawers cover the board.' },
  world: { name: 'World (free camera)', blurb: 'The 3D world on its own: free camera (drag to pan, pinch or ctrl-wheel to zoom, right-drag or two-finger twist to rotate). Pylons switch detail with distance.' },
  desk: { name: '3 · Control desk', blurb: 'World on top, a tactile console below with your mat, the active market and the commit button side by side. Everything for the decision is visible at once.' },
};
export const DEVICES = {
  'pro13': { name: 'iPad Pro 13″', w: 1376, h: 1032 }, 'air13': { name: 'iPad Air 13″', w: 1366, h: 1024 },
  'pro11': { name: 'iPad Pro 11″', w: 1194, h: 834 }, 'air11': { name: 'iPad Air 11″', w: 1180, h: 820 }, 'mini': { name: 'iPad mini', w: 1133, h: 744 },
};
const SAFE = { top: 24, bottom: 20, side: 0 }; // status bar + home indicator (landscape side insets are 0 on iPad)

export function mountConcept(host, o) {
  const dev = DEVICES[o.device || 'pro11']; let land = o.orient !== 'portrait'; let w = land ? dev.w : dev.h, h = land ? dev.h : dev.w;
  if (o.fit) { w = o.fit.w; h = o.fit.h; land = w >= h; }
  const look = LOOKS[o.look || 'A-day']; const night = ['A-dusk', 'B-blueprint', 'C-dusk', 'C-night'].includes(look.id);
  const root = el('div', 'gm2 stage c-' + o.concept + (land ? ' land' : ' port')); root.style.width = w + 'px'; root.style.height = h + 'px'; root.dataset.theme = night ? 'night' : 'day';
  root.style.setProperty('--safe-t', o.fit ? 'max(20px, env(safe-area-inset-top))' : SAFE.top + 'px'); root.style.setProperty('--safe-b', o.fit ? 'max(12px, env(safe-area-inset-bottom))' : SAFE.bottom + 'px');
  const world = el('div', 'world'); const canvas = el('canvas'); world.appendChild(canvas); const labels = el('div', 'labels'); const fx = el('div', 'fx');
  root.append(world, labels);
  // slots
  const S = o.engine ? o.engine.view() : makeState(o.players || 4, o.stress || {}); if (!o.engine) S.phase = o.phase || 'resources';
  const slot = (cls) => { const d = el('div', 'rg ' + cls); root.appendChild(d); return d; };
  const slots = { phase: slot('s-phase'), turn: slot('s-turn'), rivals: slot('s-rivals'), since: slot('s-since'), decision: slot('s-decision'), mat: slot('s-mat'), commit: slot('s-commit') };
  if (o.concept !== 'desk' || !land) slots.needs = slot('s-needs');
  slots.spot = slot('s-spot');
  root.appendChild(fx); host.appendChild(root);
  // uniform press acknowledgement on the same frame as the touch (doesn't rely on iOS :active)
  const PRESS = 'button, [role="button"], [role="option"], .ctag, .rival, .plant, .track';
  root.addEventListener('pointerdown', e => { const t = e.target.closest(PRESS); if (t && root.contains(t)) { t.classList.add('pressed'); const off = () => { t.classList.remove('pressed'); removeEventListener('pointerup', off, true); removeEventListener('pointercancel', off, true); }; addEventListener('pointerup', off, true); addEventListener('pointercancel', off, true); } }, true);

  let R = null, W = null, cam = null;
  const opts = { compactRivals: !land || o.concept === 'station', shortPhase: !land, largeMarket: o.concept === 'station', desk: o.concept === 'desk' };
  const env = { root, fx, labels, slots, opts, S, lookDef: look, world, engine: o.engine || null };
  try {
    R = createRenderer(canvas, { shadowSize: o.tier === 'high' ? 2048 : 1024, maxDpr: o.tier === 'low' ? 1.5 : 2, preserve: !!o.preserve, post: (o.tier || 'high') === 'high' }); R.look = null;
    W = createWorld(R, look, S, { tier: o.tier || 'high' }); env.R = R; env.W = W; env.duskLook = duskFor(look); if (o.tier === 'low') R.look.shadows = false;
  } catch (err) { world.innerHTML = `<div style="padding:20px;color:#b00">WebGL2 unavailable: ${err.message}</div>`; }
  const G = createGame(env);
  if (R) {
    cam = attachCamera(R, canvas, { claim: (e) => G.claimWorld(e), onMove: () => G.placeLabels() }); env.cam = cam;
    const frame = FRAMES[o.concept][land ? 'land' : 'port']; cam.set(frame.map, true); R.resize();
    R.onFrame = () => { G.placeLabels(); W.lod(R.cam.dist); };
  }
  // concept-specific chrome
  const C = { root, G, R, W, cam, env, w, h };
  if (o.concept === 'station') stationChrome(C, land);
  if (o.concept === 'drawers') drawerChrome(C, land);
  env.onLayout = (ph) => { root.dataset.phase = ph; if (C.onPhase) C.onPhase(ph); };
  if (o.engine) { o.engine.hud = { onAI: G.onAI, onEvents: G.onEvents, sync: G.sync, onOver: () => G.sync() }; G.phase = null; G.sync(); } else G.renderAll();
  C.destroy = () => { R && R.destroy(); root.remove(); };
  C.setPhase = (ph) => G.setPhase(ph);
  return C;
}
function duskFor(look) { if (look.id === 'A-day') return LOOKS['A-dusk']; if (look.id === 'B-paper') return LOOKS['B-blueprint']; if (look.id === 'C-dusk') return LOOKS['C-night']; return null; }

/* camera framings per concept (world units). The desk frames the map above the console. */
const FRAMES = {
  world: { land: { map: { tx: 0, tz: .4, dist: 19, pitch: 1.0, yaw: 0 } }, port: { map: { tx: -.7, tz: .2, dist: 29, pitch: 1.12, yaw: 0 } } },
  desk: { land: { map: { tx: 0.3, tz: -.6, dist: 16.5, pitch: 1.0, yaw: 0 } }, port: { map: { tx: 0.2, tz: -.2, dist: 19.5, pitch: 1.08, yaw: 0 } } },
  drawers: { land: { map: { tx: 0.2, tz: -.2, dist: 17.5, pitch: 1.0, yaw: 0 } }, port: { map: { tx: 0.2, tz: 1.2, dist: 21, pitch: 1.05, yaw: 0 } } },
  station: { land: { map: { tx: 0.4, tz: -.2, dist: 17, pitch: 1.0, yaw: 0 }, exchange: { tx: -2.4, tz: 4.8, dist: 9, pitch: .7, yaw: -.25 }, plants: { tx: 5.4, tz: -3.2, dist: 7, pitch: .62, yaw: .35 } },
    port: { map: { tx: 0.2, tz: .6, dist: 22, pitch: 1.05, yaw: 0 }, exchange: { tx: -2.2, tz: 5.2, dist: 11, pitch: .75, yaw: -.25 }, plants: { tx: 5.6, tz: -2.8, dist: 9, pitch: .65, yaw: .35 } } },
};
const STATION_OF = { auction: 'plants', resources: 'exchange', build: 'map', power: 'map' };

function stationChrome(C, land) {
  const rail = el('div', 'card rail'); rail.setAttribute('role', 'tablist');
  const st = [['map', 'Map'], ['plants', 'Plants'], ['exchange', 'Exchange']];
  rail.innerHTML = st.map(([k, l]) => `<button role="tab" data-st="${k}">${l}</button>`).join('');
  C.root.appendChild(rail); let cur = 'map';
  const go = (k, fly = true) => { cur = k; C.root.dataset.station = k; rail.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.st === k));
    const f = FRAMES.station[land ? 'land' : 'port'][k]; if (C.cam) { C.cam.resetTouched(); fly ? C.cam.fly(f, 1100) : C.cam.set(f, true); } };
  rail.querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.st));
  // swipe with two fingers? keep: swipe on rail area
  C.onPhase = (ph) => { const k = STATION_OF[ph]; if (k !== cur) go(k); };
  go(STATION_OF[C.G.phase] || 'map', false);
}
function drawerChrome(C, land) {
  const tabs = [['s-mat', 'Your mat', 'tab-mat'], ['s-decision', 'Market', 'tab-dec'], ['s-rivals', 'Rivals', 'tab-riv']];
  for (const [cls, label, tcls] of tabs) { const s = C.root.querySelector('.' + cls); const g = el('button', 'card grab-tab ' + tcls, `<span class="lbl">${label}</span>`); g.setAttribute('aria-expanded', 'true');
    g.onclick = () => { const open = !s.classList.contains('closed'); s.classList.toggle('closed', open); g.classList.toggle('closed', open); g.setAttribute('aria-expanded', String(!open)); }; C.root.appendChild(g); }
}
