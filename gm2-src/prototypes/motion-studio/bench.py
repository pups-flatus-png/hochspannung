"""GM2 Motion Studio bench: plays every study once in WebKit (the engine iPad Safari uses) at an iPad-sized
viewport and records frame timings from the studio's own meter. A proxy for the iPad, not a replacement for it.
Run: ~/.gm2-venv/bin/python bench.py [base-url] [direction]  ->  bench-<direction>.json next to this file."""
import sys, json, pathlib
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8823/prototypes/motion-studio/index.html'
DIR = sys.argv[2] if len(sys.argv) > 2 else 'mech'
with sync_playwright() as p:
    b = p.webkit.launch()
    pg = b.new_page(viewport={'width': 1600, 'height': 1000}, device_scale_factor=2)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script(f"localStorage.setItem('gm2-ms', JSON.stringify({{dir:'{DIR}', dev:'ipad', speed:1, ease:'auto', intensity:1, edition:'founders'}}))")
    pg.goto(BASE + '#bench'); pg.wait_for_selector('#runB')
    pg.click('#runB')
    pg.wait_for_function('window.benchResult', timeout=600000, polling=1000)
    res = pg.evaluate('window.benchResult')
    res['errors'] = errs; res['direction'] = DIR
    out = pathlib.Path(__file__).with_name(f'bench-{DIR}.json'); out.write_text(json.dumps(res, indent=1))
    r = res['results']; print(DIR, 'studies', len(r), 'errors', len(errs))
    for x in sorted(r, key=lambda x: -x['p95'])[:8]: print(f"{x['label']:12} fps {x['fps']:3} p95 {x['p95']:5} worst {x['worst']:6} drops {x['drops']}")
    b.close()
