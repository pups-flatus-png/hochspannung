/* GM2 Bauhaus round 6 — the whole game, start to end.
   Start screen → setup → round poster → Auction, Resources, Build, Power (each behind its gate) → round poster → … → win.
   The rules come from the engine; each phase is its own screen, mounted fresh and destroyed when the phase ends. */
import { createController } from '../../studio/play.js';
import { mountScreen, phaseOf } from './screen.js';
import { mountStart } from './start.js';
import { mountMoment } from './moments.js';
import { CO_BH } from './tokens.js';

export function mountGame(host, o = {}) {
  let cur = null, C = null, cfg = null; const prefs = { rivals: o.rivals || 'watch' };
  const T = { host, prefs, get cur() { return cur; }, get C() { return C; }, get root() { return cur?.root; }, get R() { return cur?.R || { resize() {} }; }, kind: null };
  const swap = (kind, make) => { cur?.destroy?.(); host.replaceChildren(); T.kind = kind; cur = make(); o.onMount?.(T); return cur; };
  function start() { swap('start', () => mountStart(host, { still: o.still, prefs, setup: cfg || undefined, resume: C && phaseOf(C.ES) !== 'over' ? { round: C.ES.round, cos: C.ES.players.map(p => p.co) } : null, onResume: () => next(), onPlay: (s) => newGame(s) })); }
  function newGame(s) { cfg = s; const cos = [s.me, ...s.rivals].slice(0, s.players); const seed = s.seed ?? o.seed ?? (Date.now() >>> 0);
    C = createController({ players: cos.length, humans: [0], seed, level: s.level });
    C.ES = C.E.newGame({ seed, players: cos.map((co, i) => ({ name: CO_BH[co].name, co, ai: i ? s.level : null })) });
    T.mode = s.mode; round(); }
  function round() { swap('round', () => mountMoment(host, 'round', { C, auto: prefs.auto, onDone: () => phase() })); }
  function phase() { const r0 = C.ES.round;
    swap(phaseOf(C.ES), () => mountScreen(host, { C, prefs, mode: cfg.mode, preserve: o.preserve, gate: o.gate,
      onLeave: () => start(), onDone: (nx) => { if (nx === 'over') win(); else if (C.ES.round !== r0) round(); else phase(); } })); }
  function next() { if (phaseOf(C.ES) === 'over') win(); else phase(); }
  function win() { swap('win', () => mountMoment(host, 'win', { C, onAgain: () => { C = null; start(); } })); }
  Object.assign(T, { start, newGame, round, phase, win, next, destroy: () => { cur?.destroy?.(); host.replaceChildren(); } });
  if (o.autostart) newGame(o.autostart); else start();
  return T;
}
