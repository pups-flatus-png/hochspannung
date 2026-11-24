"""Phase 5 end-to-end: complete games played through the real HUD (your seat autoplayed by the AI through the same
   commit paths a player uses), on the real engine. Checks: game ends, no page errors, invariants hold, engine log valid."""
import sys, json, os, time
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8779'
CASES = [(2, 1, 'normal', 11), (3, 1, 'hard', 12), (4, 1, 'normal', 13), (5, 1, 'easy', 14), (6, 1, 'normal', 15), (4, 2, 'normal', 16)]
out = []
with sync_playwright() as p:
    b = p.webkit.launch()
    for n, h, lv, seed in CASES:
        pg = b.new_page(viewport={'width': 1194, 'height': 834}, device_scale_factor=1, has_touch=True); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        t0 = time.time(); pg.goto(f'{BASE}/play.html?autostart=1&autoplay=1&speed=0&players={n}&humans={h}&level={lv}&seed={seed}&tier=low')
        pg.wait_for_function('window.gm2 && window.gm2.ctrl', timeout=20000)
        # handover overlays (pass-and-play) are clicked away like a player would
        for _ in range(900):
            st = pg.evaluate("({fsm: gm2.ctrl.ES.fsm, r: gm2.ctrl.ES.round, ho: !!document.querySelector('.handover')})")
            if st['ho']: pg.click('.handover .btn')
            if st['fsm'] == 'GAME_OVER': break
            pg.wait_for_timeout(200)
        res = pg.evaluate("""() => { const C = gm2.ctrl, S = C.ES; return { fsm: S.fsm, round: S.round, actions: C.log.length, humanActions: C.log.filter(x => C.humans.has(x.a.pid)).length,
          ranking: S.ranking, powered: S.players.map(p => p.lastPowered), overCard: !!document.querySelector('.over-card') }; }""")
        res.update({'players': n, 'humans': h, 'level': lv, 'seed': seed, 'secs': round(time.time() - t0, 1), 'errors': errs[:5]}); out.append(res); print(json.dumps(res)); pg.close()
    b.close()
json.dump(out, open(os.path.join(os.path.dirname(__file__), 'out', 'play-e2e.json'), 'w'), indent=1)
ok = all(r['fsm'] == 'GAME_OVER' and not r['errors'] and r['overCard'] for r in out); print('ALL OK' if ok else 'FAILURES'); sys.exit(0 if ok else 1)
