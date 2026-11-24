/* GM2 — the playable game: new-game screen, Control desk on the real engine, handover, autosave, shortcuts. */
import { createController } from './play.js';
import { mountConcept } from './concepts.js';
import { D, skipAll } from './director.js';
import { COMPANIES } from './state.js';
import { el, emblem } from './hud.js';
import { createAI } from '../engine/ai.js';

const Q = new URLSearchParams(location.search); const app = document.getElementById('app'); const small = document.getElementById('small');
const SAVE = 'gm2-save';
const store = { get: () => { try { return localStorage.getItem(SAVE); } catch { return null; } }, set: (v) => { try { localStorage.setItem(SAVE, v); } catch {} }, del: () => { try { localStorage.removeItem(SAVE); } catch {} } };
if (Q.has('speed')) D.speed = +Q.get('speed'); if (Q.get('reduced') === '1') D.reduced = true;
let ctrl = null, view = null, lastHuman = null;

/* ---------- new game screen ---------- */
function setup() {
  app.replaceChildren(); const s = el('div', 'gm2 setup'); const saved = store.get();
  const st = { players: +(Q.get('players') || 4), humans: +(Q.get('humans') || 1), level: Q.get('level') || 'normal' };
  s.innerHTML = `<div class="su-card card"><div class="su-brand"><span class="su-mark"></span><div><div class="su-t">Grid Master 2</div><div class="su-s">Power plants · fuel · a growing grid</div></div></div>
    <div class="su-row"><span class="lbl">Players</span><div class="seg" data-k="players">${[2, 3, 4, 5, 6].map(n => `<button data-v="${n}">${n}</button>`).join('')}</div></div>
    <div class="su-row"><span class="lbl">On this iPad</span><div class="seg" data-k="humans">${[1, 2, 3, 4].map(n => `<button data-v="${n}">${n} ${n === 1 ? 'player' : 'players'}</button>`).join('')}</div></div>
    <div class="su-row"><span class="lbl">Computer</span><div class="seg" data-k="level">${['easy', 'normal', 'hard'].map(n => `<button data-v="${n}">${n}</button>`).join('')}</div></div>
    <div class="su-co"></div>
    <div class="su-act">${saved ? '<button class="btn" data-continue>Continue game</button>' : ''}<button class="btn act" data-start>New game</button></div></div>`;
  app.appendChild(s);
  const paint = () => { s.querySelectorAll('.seg').forEach(g => g.querySelectorAll('button').forEach(b => { const on = String(st[g.dataset.k]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.disabled = g.dataset.k === 'humans' && +b.dataset.v > st.players; }));
    if (st.humans > st.players) st.humans = st.players;
    s.querySelector('.su-co').innerHTML = Array.from({ length: st.players }, (_, i) => { const co = ['kohle', 'eco', 'petro', 'atom', 'netz', 'recy'][i]; return `<span class="su-p">${emblem(co, 's')}<span class="ell">${COMPANIES[co].name}</span><i>${i < st.humans ? 'you' + (st.humans > 1 ? ' ' + (i + 1) : '') : st.level}</i></span>`; }).join(''); };
  s.querySelectorAll('.seg button').forEach(b => b.onclick = () => { const k = b.parentElement.dataset.k; st[k] = k === 'level' ? b.dataset.v : +b.dataset.v; paint(); });
  s.querySelector('[data-start]').onclick = () => start({ players: st.players, humans: Array.from({ length: st.humans }, (_, i) => i), level: st.level });
  const c = s.querySelector('[data-continue]'); if (c) c.onclick = () => { const d = JSON.parse(saved); start(d.cfg, saved); };
  paint();
}

/* ---------- game ---------- */
function start(cfg, saved) {
  cfg = { ...cfg, seed: cfg.seed ?? (Q.get('seed') ? +Q.get('seed') : (Date.now() >>> 0)), autopilot: false };
  ctrl = createController(cfg); if (saved) ctrl.load(saved); ctrl.cfg = cfg;
  mount(); ctrl.start().then(() => afterTurn());
}
function mount() {
  if (view) view.destroy(); app.replaceChildren();
  const holder = el('div', 'play-host'); app.appendChild(holder);
  view = mountConcept(holder, { concept: 'desk', fit: { w: innerWidth, h: innerHeight }, engine: ctrl, look: 'A-day', tier: Q.get('tier') || 'high' });
  const sync0 = ctrl.hud.sync; ctrl.hud.sync = () => { sync0(); afterTurn(); };
  view.root.appendChild(menu());
  window.gm2 = { ctrl, view, D };
}
function afterTurn() {
  if (!ctrl) return; store.set(ctrl.save());
  if (ctrl.ES.fsm === 'GAME_OVER') { store.del(); return; }
  if (!ctrl.isHumanTurn() || ctrl.running) return; const me = ctrl.me();
  if (ctrl.humans.size > 1 && lastHuman != null && lastHuman !== me) handover(me); lastHuman = me;
  if (Q.get('autoplay') === '1') autoplay();
}
function handover(pid) {
  view.root.querySelectorAll('.handover').forEach(x => x.remove());
  const p = ctrl.ES.players[pid]; const o = el('div', 'gm2 handover'); o.innerHTML = `<div class="card ho-card">${emblem(p.co, 'l')}<div class="ho-t">Pass the iPad to ${p.name}</div><div class="ho-s">It's your move.</div><button class="btn act">I'm ready</button></div>`;
  view.root.appendChild(o); o.querySelector('button').onclick = () => { o.remove(); if (Q.get('autoplay') === '1') autoplay(); };
}
/* settings: speed + reduced motion (full settings come with the front end, Phase 7) */
function menu() {
  const m = el('div', 'play-menu'); m.innerHTML = `<button class="card pm-btn" aria-label="Game menu"><span></span><span></span><span></span></button><div class="card pm-pop" hidden>
    <div class="lbl">Animation speed</div><div class="seg" data-k="speed">${[[1, '1×'], [2, '2×'], [0, 'Instant']].map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div>
    <div class="lbl">Motion</div><div class="seg" data-k="reduced"><button data-v="0">Full</button><button data-v="1">Reduced</button></div>
    <button class="btn" data-new>New game…</button></div>`;
  const pop = m.querySelector('.pm-pop'); m.querySelector('.pm-btn').onclick = () => { pop.hidden = !pop.hidden; paint(); };
  const paint = () => { pop.querySelectorAll('[data-k="speed"] button').forEach(b => b.classList.toggle('on', +b.dataset.v === D.speed)); pop.querySelectorAll('[data-k="reduced"] button').forEach(b => b.classList.toggle('on', +b.dataset.v === (D.reduced ? 1 : 0))); };
  pop.querySelectorAll('[data-k="speed"] button').forEach(b => b.onclick = () => { D.speed = +b.dataset.v; paint(); });
  pop.querySelectorAll('[data-k="reduced"] button').forEach(b => b.onclick = () => { D.reduced = b.dataset.v === '1'; paint(); });
  pop.querySelector('[data-new]').onclick = () => { if (view) view.destroy(); view = null; ctrl = null; setup(); };
  return m;
}
/* ---------- keyboard (Magic Keyboard): Enter commit · Backspace undo · Esc close · 1–8 plants · +/− bid · R rivals · Space skip ---------- */
addEventListener('keydown', (e) => {
  if (!view || e.target.closest('input,textarea')) return; const root = view.root;
  const click = (sel) => { const b = root.querySelector(sel); if (b && !b.disabled) { b.click(); return true; } return false; };
  if (e.key === 'Enter' && !e.target.closest('button,[role="slider"],.track')) { if (click('.s-commit .btn.act')) e.preventDefault(); }
  else if (e.key === 'Backspace' && !e.target.closest('.track')) { if (click('.s-commit .btn.ghost')) e.preventDefault(); }
  else if (e.key === 'Escape') { const rb = root.querySelector('.rboard'); if (rb) rb.remove(); else click('.s-commit .bid .commit .btn:not(.act)'); }
  else if (/^[1-8]$/.test(e.key)) { const cards = root.querySelectorAll('.s-decision .auction > .plants:first-child .plant, .s-decision .bo-row'); const c = cards[+e.key - 1]; if (c) c.click(); }
  else if (e.key === '+' || e.key === '=') click('.quick .btn:nth-child(1)');
  else if (e.key.toLowerCase() === 'r') { const c = root.querySelector('.rmat, .rival'); if (c) c.click(); }
  else if (e.key === ' ') { skipAll(); e.preventDefault(); }
});
/* ---------- window size: Split View / Stage Manager ---------- */
function sizeCheck() { const tooSmall = innerWidth < 700 || innerHeight < 520; small.hidden = !tooSmall; app.style.visibility = tooSmall ? 'hidden' : ''; return !tooSmall; }
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (sizeCheck() && ctrl && view) { const was = view.cam && view.cam.tgt; mount(); } }, 200); });
/* ---------- autoplay (end-to-end tests): your seat is played by the AI through the same HUD paths ---------- */
let autoBusy = false; let AI2 = null;
async function autoplay() {
  if (autoBusy) return; autoBusy = true;
  try { AI2 ??= createAI(ctrl.E); let g = 0;
    while (ctrl.ES.fsm !== 'GAME_OVER' && ctrl.isHumanTurn() && g++ < 50) { if (view.root.querySelector('.handover')) break; const a = AI2.decide(ctrl.ES, ctrl.me()); const ok = await view.G.autoHuman(a); if (!ok) break; await new Promise(r => setTimeout(r, 0)); }
  } finally { autoBusy = false; }
  if (ctrl.ES.fsm !== 'GAME_OVER' && ctrl.isHumanTurn()) setTimeout(autoplay, 0);
}
sizeCheck();
if (Q.get('autostart') === '1') start({ players: +(Q.get('players') || 4), humans: Array.from({ length: +(Q.get('humans') || 1) }, (_, i) => i), level: Q.get('level') || 'normal' });
else setup();
window.ready = true;
