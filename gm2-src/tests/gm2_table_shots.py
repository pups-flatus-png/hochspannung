"""Play-concept evidence: every moment for both concepts (landscape), portrait samples, a mid-flight rival purchase."""
import sys, os
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8779'; OUT = os.path.join(os.path.dirname(__file__), '..', 'studio', 'shots', 'table')
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 1500, 'height': 1300}, device_scale_factor=1); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    for v in ['round', 'focus']:
        for ph in ['gate', 'auction', 'resources', 'build', 'power']:
            for orient in (['landscape', 'portrait'] if ph in ('resources', 'build') else ['landscape']):
                pg.goto(f'{BASE}/studio.html?scale=1&tv={v}&tph={ph}&orient={orient}#table'); pg.wait_for_function('window.ready'); pg.wait_for_timeout(1800)
                if ph == 'build': pg.evaluate("(() => { const p = document.querySelector('.t-pin'); p && p.click(); })()"); pg.wait_for_timeout(500)
                if ph == 'auction': pg.evaluate("(() => { const c = document.querySelector('.t-mk'); c && c.click(); })()"); pg.wait_for_timeout(400)
                pg.query_selector('.gm2.stage').screenshot(path=os.path.join(OUT, f'{v}-{ph}-{orient}.jpg'), type='jpeg', quality=84)
        pg.goto(f'{BASE}/studio.html?scale=1&tv={v}&tph=resources#table'); pg.wait_for_function('window.ready'); pg.wait_for_timeout(1800)
        pg.evaluate("(() => { const r = document.querySelector('.tx-row[data-r=\"oil\"]'); r && r.click(); })()"); pg.wait_for_timeout(700)
        pg.evaluate("window.studio.tables()[0].rivalsBuy()"); pg.wait_for_timeout(1500)
        pg.query_selector('.gm2.stage').screenshot(path=os.path.join(OUT, f'{v}-rival-buying.jpg'), type='jpeg', quality=84)
    print('errors', errs); b.close()
