#!/usr/bin/env node
/* One test command for Grid Master 2. No dependencies beyond Node and a local Google Chrome (headless, own temporary profile).
   node tools/gm-test.mjs                 engine + map rule tests, service-worker manifest, every map boots in Chrome, service worker   (~3 min)
   node tools/gm-test.mjs --ui            plus the hot-seat interface test (tests/r15-ui.html, ~1-2 min per map) on de, ind, na
   node tools/gm-test.mjs --ui --maps de,fr,au    choose the UI maps ("all" = every map, ~25 min; "rest" = all except de, ind, na)
   node tools/gm-test.mjs --perf          plus the gameplay performance run (tools/gm-perf.mjs)
   node tools/gm-test.mjs --no-browser    engine + manifest only (no Chrome needed)
   Writes gm2-src/tests/out/gm-test-report.json (git-ignored). UI results accumulate per map across runs. Mission Control reads it.
   Exit code 1 on any failure. Desktop Chrome only: this proves nothing about an iPad or Safari. */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SRC, ALL_MAPS, sleep, until, withChrome } from './chrome-lib.mjs';

const A = process.argv.slice(2), has = (f) => A.includes(f), arg = (f) => A[A.indexOf(f) + 1];
const OUTF = join(SRC, 'tests/out/gm-test-report.json');
const prev = existsSync(OUTF) ? JSON.parse(readFileSync(OUTF, 'utf8')) : {};
const report = { when: new Date().toISOString(), node: process.version, device: 'desktop headless Chrome (NOT an iPad, NOT Safari)', steps: [], uiResults: prev.uiResults || {} };
const step = (name, ok, detail) => { report.steps.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); };

{ const r = spawnSync('node', ['--test', 'engine/engine.test.mjs', 'engine/maps.test.mjs', 'engine/saves.test.mjs'], { cwd: SRC, encoding: 'utf8' });
  const n = (k) => +(new RegExp(`ℹ ${k} (\\d+)`).exec(r.stdout) || [0, 0])[1];
  step('engine + map rule tests', r.status === 0 && n('fail') === 0 && n('tests') > 0, `${n('pass')}/${n('tests')} pass`); }
{ const r = spawnSync('node', [join(ROOT, 'tools/swmanifest.mjs'), '--check'], { encoding: 'utf8' }); step('service-worker manifest current', r.status === 0, (r.stdout + r.stderr).trim()); }
{ const m = {}; new Function('self', readFileSync(join(SRC, 'sw-manifest15.js'), 'utf8'))(m);
  const miss = m.GM2_FILES.filter((f) => !existsSync(join(SRC, f))); step('manifest files exist', !miss.length, miss.join(', ')); }

if (!has('--no-browser')) try { await browserSteps(); } catch (e) { step('browser steps', false, String(e.message || e)); }
if (has('--perf')) { const r = spawnSync('node', [join(ROOT, 'tools/gm-perf.mjs')], { stdio: 'inherit' }); step('gameplay performance run (desktop emulation)', r.status === 0, 'see tests/out/gm-perf-report.json'); }
const bad = report.steps.filter((s) => !s.ok).length;
mkdirSync(join(SRC, 'tests/out'), { recursive: true });
writeFileSync(OUTF, JSON.stringify(report, null, 1));
console.log(bad ? `\n${bad} step(s) FAILED` : '\nALL PASSED (desktop only)'); process.exit(bad ? 1 : 0);

async function browserSteps() {
  await withChrome(async ({ base, open, version, setBuildOverride }) => {
    report.chrome = version;
    /* every map boots to the round poster, on the map that was asked for (an unknown id silently loads Germany) */
    const fails = [];
    for (const id of ALL_MAPS) {
      const p = await open(`${base}/game15.html?auto=classic&seed=4242&map=${id}`);
      const got = await until(() => p.ev('window.game?.C?.ES?.map'), 45000); await sleep(2500);
      const errs = p.errs.filter((e) => !/serviceWorker|favicon/i.test(e));
      if (got !== id || errs.length) fails.push(`${id}: ${got === id ? '' : 'loaded ' + got + ' '}${errs.slice(0, 2).join(' | ')}`);
      await p.close(); }
    step(`every map boots in Chrome (${ALL_MAPS.length} maps, no errors)`, !fails.length, fails.join('; '));

    /* service worker: installs the whole manifest, a new build replaces the old store, staging stores are never touched */
    { const p = await open(`${base}/game15.html?auto=classic&seed=4242&map=de`); let why = '';
      try { const m = {}; new Function('self', readFileSync(join(SRC, 'sw-manifest15.js'), 'utf8'))(m); const old = /GM2_BUILD = '([^']+)'/.exec(readFileSync(join(SRC, 'version15.js'), 'utf8'))[1];
        const names = () => p.ev('caches.keys().then(k=>k.sort())');
        const first = await until(async () => { const k = await names(); return k?.includes('gm2-r15-' + old) ? k : null; }, 30000);
        if (!first) why = 'no store gm2-r15-' + old + ' after install';
        else { await sleep(3000); const n = await p.ev(`caches.open('gm2-r15-${old}').then(c=>c.keys()).then(k=>k.length)`); if (n < m.GM2_FILES.length) why = `store holds ${n} of ${m.GM2_FILES.length} files`; }
        if (!why) { await p.ev("caches.open('gm2s15-keepme').then(c=>c.put('/x', new Response('1')))"); await p.ev("caches.open('gm2-r15-stale').then(c=>c.put('/x', new Response('1')))");
          setBuildOverride('testbuild'); await p.ev('navigator.serviceWorker.getRegistration().then(r=>r.update())');
          const after = await until(async () => { const k = await names(); return k?.includes('gm2-r15-testbuild') && !k.includes('gm2-r15-' + old) ? k : null; }, 30000);
          if (!after) why = 'new build did not replace the old store: ' + JSON.stringify(await names());
          else if (!after.includes('gm2s15-keepme')) why = 'a staging store was deleted by production';
          else if (after.includes('gm2-r15-stale')) why = 'a stale production store survived'; } }
      catch (e) { why = String(e.message || e); }
      setBuildOverride(null); await p.close(); step('service worker installs, updates and keeps staging stores apart', !why, why); }

    /* hot-seat interface test (existing page, plays with the real buttons) */
    if (has('--ui')) {
      const sel = has('--maps') ? arg('--maps') : 'de,ind,na';
      const maps = sel === 'all' ? ALL_MAPS : sel === 'rest' ? ALL_MAPS.filter((m) => !['de', 'ind', 'na'].includes(m)) : sel.split(',');
      for (const id of maps) { const p = await open(`${base}/tests/r15-ui.html?map=${id}`);
        const t0 = Date.now(); const t = await until(() => p.ev('/^(PASS|FAIL)/.test(document.title)?document.title:""'), 8 * 60 * 1000); await p.close();
        const ok = !!t && t.startsWith('PASS'); report.uiResults[id] = { ok, result: t || 'no result within 8 min', when: new Date().toISOString(), seconds: Math.round((Date.now() - t0) / 1000) };
        step(`UI hot-seat test, map ${id}`, ok, t || 'no result within 8 min'); }
    } else console.log('(UI hot-seat test skipped: add --ui)');
  });
}
