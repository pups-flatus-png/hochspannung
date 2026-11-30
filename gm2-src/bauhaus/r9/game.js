/* GM2 Bauhaus round 6 — the whole game, start to end.
   Start screen → setup → round poster → Auction, Resources, Build, Power (each behind its gate) → round poster → … → win.
   The rules come from the engine; each phase is its own screen, mounted fresh and destroyed when the phase ends. */
import { createController } from '../../studio/play.js';
import { mountScreen, phaseOf } from './screen.js';
import { mountStart } from './start.js';
import { mountMoment } from './moments.js';
import { CO_BH } from './tokens.js';
import { D } from '../../studio/director.js';

/* Round 9: one saved game (gm2-save), settings (gm2-prefs) and lifetime records (gm2-stats) live in localStorage. */
const LS = { get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };

export function mountGame(host, o = {}) {
  let cur = null, C = null, cfg = null;
  const prefs = { rivals: 'watch', ...(LS.get('gm2-prefs') || {}), ...(o.rivals ? { rivals: o.rivals } : {}), ...(o.opening != null ? { opening: o.opening } : {}) };
  prefs.opening ??= 1;
  if (prefs.motion === 'reduced') D.reduced = true;
  const save = () => { if (C && cfg && phaseOf(C.ES) !== 'over') LS.set('gm2-save', { v: 1, cfg, ES: C.ES }); };
  const load = () => { const s = LS.get('gm2-save'); if (!s?.ES || !s.cfg || s.v !== 1) return false;
    try { cfg = s.cfg; C = createController({ players: s.ES.players.length, humans: [0], seed: s.ES.seed, level: cfg.level }); C.ES = s.ES; C.lastSeen = { ...C.ES.resMarket }; T.mode = cfg.mode; return phaseOf(C.ES) !== 'over'; }
    catch { C = null; LS.del('gm2-save'); return false; } };
  const resumeInfo = () => { let ES = C && phaseOf(C.ES) !== 'over' ? C.ES : LS.get('gm2-save')?.ES; if (!ES) return null;
    const me = ES.players[0], rk = C ? C.E.queries.rankPlayers(ES) : ES.players.map(p => p.id).sort((a, b) => ES.players[b].cities.length - ES.players[a].cities.length || ES.players[b].money - ES.players[a].money);
    return { co: me.co, round: ES.round, cities: me.cities.length, cash: me.money, rank: rk.indexOf(me.id) + 1, of: ES.players.length }; };
  const record = () => { const ES = C.ES, me = ES.players[0], rk = ES.ranking || C.E.queries.rankPlayers(ES), rank = rk.indexOf(me.id) + 1;
    const s = LS.get('gm2-stats') || { played: 0, wins: 0, bestCities: 0, bestCash: 0, bestRank: 0 };
    s.played++; if (rank === 1) s.wins++; s.bestCities = Math.max(s.bestCities, me.cities.length); s.bestCash = Math.max(s.bestCash, me.money); s.bestRank = s.bestRank ? Math.min(s.bestRank, rank) : rank;
    s.last = { win: rank === 1, rank, co: me.co, cities: me.cities.length, round: ES.round }; s.hist = [...(s.hist || []), { ...s.last, cash: me.money, n: ES.players.length, level: cfg?.level, d: Date.now() }].slice(-24); LS.set('gm2-stats', s); LS.del('gm2-save'); };
  const T = { host, prefs, get cur() { return cur; }, get C() { return C; }, get root() { return cur?.root; }, get R() { return cur?.R || { resize() {} }; }, kind: null };
  const swap = (kind, make) => { cur?.destroy?.(); host.replaceChildren(); T.kind = kind; cur = make(); o.onMount?.(T); return cur; };
  function start() { swap('start', () => mountStart(host, { still: o.still, prefs, menu: T.played, poster: T.opening, setup: cfg || undefined, resume: resumeInfo(), onQuit: () => quit(), onResume: () => { if (C && phaseOf(C.ES) !== 'over' || load()) next(); }, onPrefs: () => LS.set('gm2-prefs', prefs), onPlay: (s) => newGame(s) })); }
  function newGame(s) { cfg = s; const cos = [s.me, ...s.rivals].slice(0, s.players); const seed = s.seed ?? o.seed ?? (Date.now() >>> 0);
    C = createController({ players: cos.length, humans: [0], seed, level: s.level }); T.recorded = false;
    C.ES = C.E.newGame({ seed, players: cos.map((co, i) => ({ name: CO_BH[co].name, co, ai: i ? s.level : null })) });
    T.mode = s.mode; save(); round(); }
  function round() { T.played = true; swap('round', () => mountMoment(host, 'round', { C, auto: !!prefs.auto, onDone: () => phase() })); }
  function phase() { const r0 = C.ES.round; save(); T.played = true;
    swap(phaseOf(C.ES), () => mountScreen(host, { C, prefs, mode: cfg.mode, preserve: o.preserve, gate: o.gate,
      onLeave: () => start(), onQuit: () => quit(), onDone: (nx) => { if (nx === 'over') win(); else if (C.ES.round !== r0) round(); else phase(); } })); }
  function quit() { C = null; LS.del('gm2-save'); T.played = true; start(); }
  function next() { if (phaseOf(C.ES) === 'over') win(); else phase(); }
  function win() { if (!T.recorded) { T.recorded = true; record(); } swap('win', () => mountMoment(host, 'win', { C, onAgain: () => { C = null; T.recorded = false; start(); } })); }
  Object.assign(T, { opening: false, replay: () => { T.opening = true; start(); T.opening = false; }, start, newGame, round, phase, win, next, destroy: () => { cur?.destroy?.(); host.replaceChildren(); } });
  if (o.autostart) newGame(o.autostart); else start();
  return T;
}
