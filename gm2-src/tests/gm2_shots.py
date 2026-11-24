"""Capture Phase 2 gate screenshots of the studio (own renders only)."""
import sys, os
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8779'
OUT = os.path.join(os.path.dirname(__file__), '..', 'studio', 'shots')
def shot(pg, q, name, js=None, wait=1600):
    pg.goto(f'{BASE}/studio.html?scale=1&{q}#concepts'); pg.wait_for_function('window.ready'); pg.wait_for_timeout(wait)
    if js: pg.evaluate(js); pg.wait_for_timeout(wait)
    pg.query_selector('.gm2.stage').screenshot(path=os.path.join(OUT, name + '.jpg'), type='jpeg', quality=84)
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 1500, 'height': 1500}, device_scale_factor=1, has_touch=True)
    for c in ['station', 'drawers', 'desk']:
        for o in ['landscape', 'portrait']: shot(pg, f'concept={c}&orient={o}', f'concept-{c}-{o}')
    for d in ['pro13', 'air13', 'pro11', 'air11', 'mini']:
        for o in ['landscape', 'portrait']: shot(pg, f'concept=desk&device={d}&orient={o}', f'desk-{d}-{o}')
    shot(pg, 'concept=desk&phase=auction', 'desk-auction-open', "window.studio.mounted[0].G.demo.pick(28)")
    shot(pg, 'concept=desk&phase=build', 'desk-build-plan', "(()=>{const G=window.studio.mounted[0].G;G.demo.plan('osnabrueck');G.demo.plan('kassel')})()")
    shot(pg, 'concept=desk&phase=power', 'desk-power-after', "window.studio.mounted[0].G.demo.power()", 4500)
    shot(pg, 'concept=desk&players=6&stress=both', 'desk-stress-6p')
    for lk in ['B-paper', 'C-dusk']: shot(pg, f'concept=desk&look={lk}', f'desk-look-{lk}')
    b.close()
print('ok')
