"""Phase 5: overlap + latency on the real game flow (play.html) at every iPad viewport.
   The game is autoplayed at instant speed; at every human turn the HUD is checked for overlaps/clipping,
   and on a sample of turns every interactive element is probed for touch latency."""
import sys, json, os, importlib.util
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8779'
here = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location('ov', os.path.join(here, 'gm2_overlap.py')); ov = importlib.util.module_from_spec(spec); spec.loader.exec_module(ov)
spec2 = importlib.util.spec_from_file_location('lt', os.path.join(here, 'gm2_latency.py')); lt = importlib.util.module_from_spec(spec2); spec2.loader.exec_module(lt)
SIZES = {'pro13': (1376, 1032), 'air13': (1366, 1024), 'pro11': (1194, 834), 'air11': (1180, 820), 'mini': (1133, 744)}
rep = {'checks': 0, 'failing': 0, 'fails': [], 'latency': [], 'errors': []}
with sync_playwright() as p:
    b = p.webkit.launch()
    for d, (W, H) in SIZES.items():
        for orient in ['landscape', 'portrait']:
            w, h = (W, H) if orient == 'landscape' else (H, W)
            for n in ([4, 6] if d == 'pro11' else [6]):
                pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
                pg.goto(f'{BASE}/play.html?autostart=1&speed=0&players={n}&seed={n * 7 + w}&tier=low'); pg.wait_for_function('window.gm2 && window.gm2.ctrl', timeout=20000); pg.wait_for_timeout(400)
                seen = 0
                for step in range(400):
                    st = pg.evaluate("({fsm: gm2.ctrl.ES.fsm, human: gm2.ctrl.isHumanTurn(), running: gm2.ctrl.running})")
                    if st['fsm'] == 'GAME_OVER': break
                    if st['human'] and not st['running']:
                        if step % 3 == 0:
                            res = pg.evaluate(ov.CHECK); rep['checks'] += 1
                            if res.get('fails'): rep['failing'] += 1; key = f'{d}-{orient}-{n}p-{st["fsm"]}'; rep['fails'].append({'case': key, 'fails': res['fails'][:6]}); pg.screenshot(path=os.path.join(here, 'out', f'play-overlap-{key}.png'))
                        if step % 25 == 0 and d == 'pro11' and orient == 'landscape':
                            for sel in ['.track', '.s-commit .btn', '.rmat', '.auction .plant', '.bo-row', '.s-mat .plant']:
                                for q in pg.evaluate(lt.PROBE, sel): q['sel'] = sel; q['fsm'] = st['fsm']; rep['latency'].append(q)
                        pg.evaluate("(async () => { const a = (await import('/engine/ai.js')).createAI(gm2.ctrl.E).decide(gm2.ctrl.ES, gm2.ctrl.me()); await gm2.view.G.autoHuman(a); })()")
                    pg.wait_for_timeout(30)
                rep['errors'] += errs; pg.close(); print(d, orient, n, 'checks so far', rep['checks'], 'failing', rep['failing'])
    b.close()
lat = rep['latency']; flagged = [q for q in lat if q['handlerMs'] > 8 or not (q['mutatedBeforeFrame'] or q['cssActive'])]
rep['latencySummary'] = {'probes': len(lat), 'worstHandlerMs': max([q['handlerMs'] for q in lat] or [0]), 'flagged': len(flagged)}
json.dump(rep, open(os.path.join(here, 'out', 'play-ui-report.json'), 'w'), indent=1)
print(json.dumps({k: rep[k] for k in ['checks', 'failing']}), rep['latencySummary'], 'page errors', len(rep['errors']))
from collections import Counter; c = Counter((f['type'], f.get('a'), f.get('b')) for r in rep['fails'] for f in r['fails']); [print(v, k) for k, v in c.most_common(12)]
