/* GM2 Bauhaus round 6 — the whole game, start to end.
   Start screen → setup → round poster → Auction, Resources, Build, Power (each behind its gate) → round poster → … → win.
   The rules come from the engine; each phase is its own screen, mounted fresh and destroyed when the phase ends. */
import { gameRecord } from './stats13.js';
import { createController } from '../../studio/play.js';
import { mountScreen, phaseOf } from './screen.js';
import { warmBoard } from './board15.js';
import { mountStart } from './start.js';
import { mountMoment } from './moments.js';
import { CO_BH, MODE, MAP, RES_BH, PLANT_BH } from './tokens.js';
import { MAPS } from './maps.js';
import { D } from '../../studio/director.js';
import { MAP_ID } from './mapdata.js';
import { PROMOS } from '../../engine/engine.js';
import { scenOf } from './scen18.js';
import { setLang } from './i18n.js';
/* round 15 (user): on the deluxe maps garbage is natural gas, so every label says so */
if (MAPS.find(m => m.id === MAP_ID)?.rules?.some(r => /natural gas/i.test(r.t))) { RES_BH.garbage.name = 'Natural gas'; PLANT_BH.garbage.label = 'Gas'; }

/* Round 9: one saved game (gm2-save), settings (gm2-prefs) and lifetime records (gm2-stats) live in localStorage. */
const LS = { get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };

/* round 11: plants you picked in Resources get their fuel first in how your stores are shown (the engine keeps one pool).
   The split shown last is kept (C.split) and only changed by what the pool forces: fuel burnt or dropped leaves the fullest
   plant, new fuel fills picked plants first. So stores never reshuffle between phases (review: "coal was on both, now on one") */
function prioView(C) { if (C.view.p11) return C; const v0 = C.view; const RS = ['coal', 'oil', 'garbage', 'uranium'];
  C.view = () => { const V = v0(); const pr = C.prio || []; const P = V.players[0]; const S = C.ES.players[0];
    const burns = (n) => { const t = C.E.PLANTS[n].type; return RS.includes(t) ? [t] : t === 'hybrid' ? ['coal', 'oil'] : t === 'flux' ? RS : []; };
    const room = (n, st) => (C.E.PLANTS[n].store ?? C.E.PLANTS[n].need * 2) - RS.reduce((a, r) => a + (st[r] || 0), 0);
    const out = Object.fromEntries(S.plants.map(n => [n, { n, store: Object.fromEntries(burns(n).map(r => [r, C.split?.[n]?.[r] || 0])) }]));
    for (const n of S.plants) { let x = -room(n, out[n].store); for (const r of burns(n)) while (x > 0 && out[n].store[r] > 0) { out[n].store[r]--; x--; } } /* the cap shrank */
    for (const r of RS) { const has = () => S.plants.reduce((a, n) => a + (out[n].store[r] || 0), 0);
      while (has() > S.pool[r]) { const n = S.plants.filter(n => out[n].store[r] > 0).sort((a, b) => out[b].store[r] - out[a].store[r])[0]; out[n].store[r]--; }
      const order = [...S.plants].sort((x, y) => (pr.includes(y) - pr.includes(x)) || (burns(x).length - burns(y).length)); /* picked first, hybrids last */
      for (const n of order) { if (!burns(n).includes(r)) continue; const k = Math.max(0, Math.min(room(n, out[n].store), S.pool[r] - has())); out[n].store[r] += k; } }
    C.split = Object.fromEntries(S.plants.map(n => [n, { ...out[n].store }]));
    P.plants = S.plants.map(n => out[n]); return V; }; C.view.p11 = true; return C; }
export function mountGame(host, o = {}) {
  let cur = null, C = null, cfg = null;
  const prefs = { rivals: 'watch', ...(LS.get('gm2-14-prefs') || {}), ...(o.rivals ? { rivals: o.rivals } : {}), ...(o.opening != null ? { opening: o.opening } : {}) };
  /* round 11: Monument is the opening (the other four stay reachable from the concept page's Opening buttons) */
  prefs.opening = o.opening != null ? o.opening : 1; /* round 15: the Sun is the default opening */
  if (prefs.motion === 'reduced') D.reduced = true;
  setLang(prefs.lang);
  if (['cream', 'tone', 'color'].includes(prefs.map)) MAP.style = prefs.map; /* round 13 (q06): map style lives in Settings */
  const save = () => { if (C && cfg && phaseOf(C.ES) !== 'over') LS.set('gm2-14-save', { v: 1, cfg, ES: C.ES }); };
  const load = () => { const s = LS.get('gm2-14-save'); if (!s?.ES || !s.cfg || s.v !== 1) return false;
    try { cfg = s.cfg; C = createController({ players: s.ES.players.length, humans: s.ES.players.filter(p => !p.ai).map(p => p.id), seed: s.ES.seed, level: cfg.level }); prioView(C); C.ES = s.ES; C.lastSeen = { ...C.ES.resMarket }; T.mode = cfg.mode; MODE.classic = cfg.mode !== 'founders'; return phaseOf(C.ES) !== 'over'; }
    catch { C = null; LS.del('gm2-14-save'); return false; } };
  const resumeInfo = () => { let ES = C && phaseOf(C.ES) !== 'over' ? C.ES : LS.get('gm2-14-save')?.ES; if (!ES) return null;
    const me = ES.players[0], rk = C ? C.E.queries.rankPlayers(ES) : ES.players.map(p => p.id).sort((a, b) => ES.players[b].cities.length - ES.players[a].cities.length || ES.players[b].money - ES.players[a].money);
    return { co: me.co, round: ES.round, cities: me.cities.length, cash: me.money, rank: rk.indexOf(me.id) + 1, of: ES.players.length }; };
  const record = () => { const ES = C.ES, me = ES.players[0], rk = ES.ranking || C.E.queries.rankPlayers(ES), rank = rk.indexOf(me.id) + 1;
    const s = LS.get('gm2-14-stats') || { played: 0, wins: 0, bestCities: 0, bestCash: 0, bestRank: 0 };
    s.played++; if (rank === 1) s.wins++; s.bestCities = Math.max(s.bestCities, me.cities.length); s.bestCash = Math.max(s.bestCash, me.money); s.bestRank = s.bestRank ? Math.min(s.bestRank, rank) : rank;
    s.last = { win: rank === 1, rank, co: me.co, cities: me.cities.length, round: ES.round }; if (cfg?.daily) { s.daily = s.daily || {}; const was = s.daily[cfg.daily]; if (!was || rank < was.rank || (rank === was.rank && ES.round < was.round)) s.daily[cfg.daily] = { win: rank === 1, rank, round: ES.round, cities: me.cities.length }; } /* q38: your best result of each day */ if (cfg?.scenario) { const x = scenOf(cfg.scenario), r = x?.check(ES, C); if (r) { s.scen = s.scen || {}; if (!s.scen[x.id]?.ok) s.scen[x.id] = { ok: r.ok, why: r.why || '', round: ES.round }; T.scenRes = { name: x.name, ...r }; } } s.hist = [...(s.hist || []), { ...s.last, ...gameRecord(C, cfg) }].slice(-150); try { if (localStorage.getItem('gm2-18-guide') === 'on') localStorage.removeItem('gm2-18-guide'); } catch {} /* DEC-084: a guided game asked for in How to play guides once */ LS.set('gm2-14-stats', s); LS.del('gm2-14-save'); };
  const T = { host, prefs, get cur() { return cur; }, get C() { return C; }, get root() { return cur?.root; }, get R() { return cur?.R || { resize() {} }; }, kind: null };
  /* round 11: round poster ↔ table is a sideways push (the poster comes in from the right and leaves to the left) instead of a curtain */
  /* round 14: the next phase screen is built ahead (behind the poster or the finished phase), so a tap on Start or
     Continue moves at once instead of freezing while the 3D table is built */
  const swap = (kind, make, push) => { const prev = cur; const pre = T.pre; T.pre = null; let olds = push && !D.reduced && !o.preserve ? [...host.children] : null;
    const next = make === 'pre' ? pre : null; if (pre && !next) pre.destroy?.();
    if (!olds) { prev?.destroy?.(); [...host.children].forEach(e => e !== next?.root && e.remove()); }
    else { olds = olds.filter(e => e !== next?.root); olds.forEach(e => Object.assign(e.style, { position: 'absolute', left: '0', top: '0', zIndex: push === 'out' ? '3' : '1' })); }
    T.kind = kind; cur = next || make(); if (next) Object.assign(next.root.style, { visibility: '', zIndex: '' }); o.onMount?.(T);
    if (olds) { const nEl = cur.root || host.lastElementChild; nEl.style.position = 'absolute'; nEl.style.left = '0'; nEl.style.top = '0'; nEl.style.zIndex = '2'; const ez = 'cubic-bezier(.7, 0, .2, 1)', ms = 760;
      const an = push === 'gate' ? [nEl.animate([{ translate: '-100% 0' }, { translate: '0 0' }], { duration: ms, easing: ez }), ...olds.map(e => e.animate([{ translate: '0 0', filter: 'none' }, { translate: '22% 0', filter: 'brightness(.6)' }], { duration: ms, easing: ez, fill: 'forwards' }))]
        : push === 'in' ? [nEl.animate([{ translate: '100% 0' }, { translate: '0 0' }], { duration: ms, easing: ez }), ...olds.map(e => e.animate([{ translate: '0 0', filter: 'none' }, { translate: '-28% 0', filter: 'brightness(.6)' }], { duration: ms, easing: ez, fill: 'forwards' }))]
        : [nEl.animate([{ translate: '28% 0' }, { translate: '0 0' }], { duration: ms, easing: ez }), ...olds.map(e => e.animate([{ translate: '0 0' }, { translate: '-100% 0' }], { duration: ms, easing: ez, fill: 'forwards' }))];
      Promise.all(an.map(x => x.finished.catch(() => {}))).then(() => { prev?.destroy?.(); olds.forEach(e => e.remove()); nEl.style.zIndex = ''; }); }
    cur.begin?.(); return cur; };
  const screenOpts = (r0, hold, gate) => ({ C, prefs, mode: cfg.mode, preserve: o.preserve, gate: gate === false ? false : o.gate, hold,
      onLeave: () => start(), onQuit: () => quit(), onUndo: () => phase(true), onReady: () => prebuild(), onDone: (nx) => { if (nx === 'over') win(); else if (C.ES.round !== r0) round(); else phase(); } });
  /* build the coming phase's screen hidden behind what is on screen; the round poster already names the phase, so the screen after it has no gate */
  function prebuild(afterPoster) { if (o.preserve || !C || T.pre || phaseOf(C.ES) === 'over') return; if (!afterPoster && C.ES.round !== T.r0) return;
    const sc = mountScreen(host, screenOpts(C.ES.round, true, afterPoster ? false : undefined)); Object.assign(sc.root.style, { position: 'absolute', left: '0', top: '0', zIndex: '0', visibility: 'hidden' }); host.prepend(sc.root); T.pre = sc; T.preFor = phaseOf(C.ES); }
  function start() { MODE.classic = (C && cfg ? cfg.mode : LS.get('gm2-14-save')?.cfg?.mode) === 'classic'; swap('start', () => mountStart(host, { still: o.still, prefs, menu: T.played, poster: T.opening, setup: undefined, /* user, 10 Dec: New game always starts at step 1, nothing carried over from the last game */ resume: resumeInfo(), onQuit: () => quit(), onResume: () => { if (C && phaseOf(C.ES) !== 'over' || load()) resume(); }, onPrefs: () => LS.set('gm2-14-prefs', prefs), onPlay: (s) => newGame(s) })); warm(); }
  /* the board's shared geometry is built once the home menu has settled, one piece per task, so Continue and New game don't freeze */
  let warmed = false; function warm() { if (warmed) return; warmed = true; const go = (i) => { if (i < warmBoard.length) setTimeout(() => { warmBoard[i](); go(i + 1); }, 120); };
    const settle = () => host.querySelector('.h9-menu') ? setTimeout(() => go(0), 900) : setTimeout(settle, 300); settle(); }
  /* Continue goes through the round poster, as a new round does: it answers the tap at once and the table is built behind it */
  function resume() { if (phaseOf(C.ES) === 'over') win(); else round(phaseOf(C.ES)); }
  function newGame(s) { if (s.map && s.map !== MAP_ID) { LS.set('gm2-15-next', s); location.reload(); return; } /* round 15: another map needs its data loaded first */
    cfg = s; MODE.classic = s.mode !== 'founders'; const cos = [s.me, ...s.rivals].slice(0, s.players); const seed = s.seed ?? o.seed ?? (Date.now() >>> 0);
    const H = Math.max(1, Math.min(cos.length, s.humans || 1)); /* DEC-086 hot-seat: the first H seats are people */
    C = prioView(createController({ players: cos.length, humans: Array.from({ length: H }, (_, i) => i), seed, level: s.level })); T.recorded = false;
    C.ES = C.E.newGame({ seed, promos: Array.isArray(s.promos) ? s.promos : s.promos ? Object.keys(PROMOS) : undefined /* DEC-074: a chosen subset; true from older saves means all */, regions: s.regions?.length ? s.regions.slice() : undefined, players: cos.map((co, i) => ({ name: CO_BH[co].name, co, ai: i >= H ? s.level : null })) });
    { const x = scenOf(s.scenario); if (x?.setup) C.ES = x.setup(C.ES); } /* DEC-086: a scenario may change the start */
    T.mode = s.mode; save(); round(); }
  function round(at) { const fromTable = T.kind && T.kind !== 'start'; T.played = true; let ready; const built = new Promise(r => { ready = r; });
    swap('round', () => mountMoment(host, 'round', { C, at, auto: !!prefs.auto, ready: built, onDone: () => phase(true) }), fromTable ? 'in' : null);
    /* the next 3D scene is built while the poster comes in, and Start appears only once it is ready: a tap during the
       build used to land on a frozen page and seemed lost (user, 30 Nov: "buttons react only after repeated presses") */
    /* round 16 (DEC-032): in round 1 the turn order is drawn on a split-flap board; building the 3D table blocks the page for a
       second on iPad and made the flaps stutter, so the table is built only once the last name has landed */
    setTimeout(() => { if (T.kind === 'round') prebuild(true); ready(); }, D.reduced ? 0 : C.ES.round === 1 && !at ? 1100 + (C.ES.players.length - 1) * 380 + 16 * 70 + 400 : 950); }
  function phase(fromPoster) { const r0 = C.ES.round; T.r0 = r0; save(); T.played = true; const usePre = T.pre && T.preFor === phaseOf(C.ES);
    swap(phaseOf(C.ES), usePre ? 'pre' : () => mountScreen(host, screenOpts(r0, false, fromPoster ? false : undefined)), fromPoster ? 'out' : T.kind && T.kind !== 'start' && T.kind !== 'round' ? 'gate' : null); }
  function quit() { C = null; LS.del('gm2-14-save'); T.played = true; start(); }
  function next() { if (phaseOf(C.ES) === 'over') win(); else phase(); }
  function win() { if (!T.recorded) { T.recorded = true; record(); } swap('win', () => mountMoment(host, 'win', { C, level: cfg?.level, scen: cfg?.scenario ? T.scenRes : null, onAgain: () => { C = null; T.recorded = false; start(); } })); }
  Object.assign(T, { opening: false, replay: () => { T.opening = true; start(); T.opening = false; }, start, newGame, round, phase, win, next, destroy: () => { cur?.destroy?.(); host.replaceChildren(); } });
  /* round 18 (q33): a lost WebGL context rebuilds the phase screen from the saved state instead of leaving a blank board */
  addEventListener('gm2-gl-lost', () => { if (C && T.kind && !['start', 'round', 'win'].includes(T.kind)) setTimeout(() => { T.pre?.destroy?.(); T.pre = null; phase(true); }, 300); });
  const next15 = LS.get('gm2-15-next'); LS.del('gm2-15-next');
  if (o.autostart) newGame(o.autostart); else if (next15) newGame(next15); else start();
  return T;
}
