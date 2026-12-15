#!/usr/bin/env node
/* Gameplay performance run, desktop only. Plays real games in headless Chrome by clicking the real buttons with trusted mouse events
   (so Event Timing sees them), with tools/perf-probe.js injected, and writes gm2-src/tests/out/gm-perf-report.json.
   node tools/gm-perf.mjs            all scenarios (~10 min)
   node tools/gm-perf.mjs --quick    boot timing of every map plus one short game
   What it covers: map loading (all 19), phase transitions, power plant market (auction), resource purchasing, city selection and placement
   with the network expansion animation (build phase), AI turn processing, six-player board congestion. Every number is tagged with the phase it
   happened in. NOT covered: pan and zoom (the game has no user camera, checked 15 Dec), the iPad, Safari. Chrome's CPU slowdown is an emulation.
   Nothing here is an iPad measurement; the iPad numbers come from the staging build with ?perf=1. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SRC, ALL_MAPS, sleep, until, withChrome } from './chrome-lib.mjs';

const quick = process.argv.includes('--quick');
const probe = readFileSync(join(ROOT, 'tools/perf-probe.js'), 'utf8');
/* what a person would tap next, in the order of tests/r15-ui.html, plus city picking in the build phase */
const NEXT = `(() => { const g = window.game, S = g?.C?.ES; if (!S) return null;
  if (g.prefs && g.prefs.rivals !== 'fast') g.prefs.rivals = 'fast';
  const vis = (e) => e && !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden', all = (s) => [...document.querySelectorAll(s)].filter(vis), q = (s) => all(s)[0];
  window.__bk = window.__bk && window.__bk.f === S.fsm + S.round ? window.__bk : { f: S.fsm + S.round, picks: 0 };
  let b = q('.hs18-go') || q('.mr-go') || q('.g-go') || q('.brief13'), label = 'continue';
  if (!b && /BIDDING/.test(S.fsm)) { b = q('.commit .ghost'); label = 'pass'; }
  if (!b && /RESOURCES/.test(S.fsm)) { b = q('.rf10[aria-pressed="false"]'); label = 'fuel'; }
  if (!b && /BUILD/.test(S.fsm)) { const sel = all('.op.on').length; if (!sel && window.__bk.picks < 2 && q('.op:not(.on)')) { b = q('.op:not(.on)'); label = 'pick city'; window.__bk.picks++; } else { b = q('.commit .go') || q('.commit button'); label = sel ? 'build' : 'done'; } }
  if (!b) b = q('.commit .go') || q('.commit button');
  if (!b) return { round: S.round, fsm: S.fsm, none: true };
  const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), label, round: S.round, fsm: S.fsm }; })()`;

const out = { when: new Date().toISOString(), kind: 'DESKTOP EMULATION: headless Chrome, Apple GPU via Metal, CPU slowdown emulated. NOT an iPad, NOT Safari.', uncovered: ['pan and zoom (no user camera in the game)', 'iPad', 'Safari'], boot: [], scenarios: [] };
await withChrome(async ({ base, open, version }) => {
  out.chrome = version;
  for (const id of quick ? ['de', 'ind', 'na'] : ALL_MAPS) { /* map loading */
    const p = await open(`${base}/game15.html?auto=classic&seed=4242&map=${id}`, async (send) => send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__GM_PERF_FORCE=1;' + probe }));
    const t0 = Date.now(); const ok = await until(() => p.ev('!!window.game?.C?.ES'), 60000);
    const heap = (await p.send('Runtime.getHeapUsage')).result; out.boot.push({ map: id, ms: ok ? Date.now() - t0 : null, heapMB: heap ? Math.round(heap.usedSize / 1048576) : null }); await p.close(); }
  console.table(out.boot);
  const SC = quick ? [{ name: '4 players, Germany', q: 'map=de', rate: 1, round: 2, secs: 150 }] : [
    { name: '4 players, Germany', q: 'map=de', rate: 1, round: 3, secs: 300 },
    { name: '4 players, Germany, 4x CPU slowdown', q: 'map=de', rate: 4, round: 2, secs: 300 },
    { name: '6 players, Germany (board congestion)', q: 'map=de&players=6', rate: 1, round: 2, secs: 300 },
    { name: '4 players, India', q: 'map=ind', rate: 1, round: 2, secs: 240 }];
  for (const sc of SC) {
    const p = await open(`${base}/game15.html?auto=classic&seed=4242&${sc.q}`, async (send) => { await send('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__GM_PERF_FORCE=1;' + probe }); await send('Emulation.setCPUThrottlingRate', { rate: sc.rate }); });
    await until(() => p.ev('!!window.game?.C?.ES'), 90000); await sleep(1500); await p.ev('window.__gmPerf(true)');
    const t0 = Date.now(); let clicks = 0, lastKey = '', lastChange = Date.now(), state = null, why = 'round reached';
    while (true) { state = await p.ev(NEXT); const el = (Date.now() - t0) / 1000;
      if (state && state.round >= sc.round) { why = 'round reached'; break; }
      if (el > sc.secs) { why = 'time limit'; break; }
      const key = state ? state.round + state.fsm + (state.x ?? '') : '';
      if (key !== lastKey) { lastKey = key; lastChange = Date.now(); } else if (Date.now() - lastChange > 40000) { why = 'stalled at ' + (state && state.fsm); break; }
      if (state && state.x != null) { await p.click(state.x, state.y); clicks++; }
      await sleep(state && state.x != null ? 450 : 700); }
    const r = await p.ev('window.__gmPerf()'); const errs = p.errs.filter((e) => !/serviceWorker|favicon/i.test(e));
    out.scenarios.push({ name: sc.name, cpuSlowdown: sc.rate, seconds: Math.round((Date.now() - t0) / 1000), clicks, ended: why, lastState: state && { round: state.round, fsm: state.fsm }, errors: errs.slice(0, 3), perf: r });
    console.log(`${sc.name}: ${why}, ${clicks} clicks, ${Math.round((Date.now() - t0) / 1000)} s; frames p95 ${r.all.p95} ms, dropped ${r.all.dropped}, tap latency p95 ${r.latency.p95} ms, engine apply p95 ${r.engine.p95} ms (${r.engine.calls} calls), long tasks ${r.longTasks}`);
    await p.close(); }
});
mkdirSync(join(SRC, 'tests/out'), { recursive: true });
writeFileSync(join(SRC, 'tests/out/gm-perf-report.json'), JSON.stringify(out, null, 1));
process.exit(out.scenarios.some((s) => s.errors.length || /stalled/.test(s.ended)) ? 1 : 0);
