"""GM2 Bauhaus round 2: load in WebKit, report errors, screenshot each phase (gate, settled, after its moment) and the sections."""
import sys, json
from playwright.sync_api import sync_playwright
BASE = 'http://127.0.0.1:8779/bauhaus2.html'; OUT = 'studio/shots/bauhaus2/' + ('reduced/' if '--reduced' in sys.argv else '')
only = sys.argv[1] if len(sys.argv) > 1 else None
red = '&reduced=1' if '--reduced' in sys.argv else ''
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 1300, 'height': 1000}, device_scale_factor=1)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(BASE + '?shot=1' + red); pg.wait_for_function('window.bh && window.bh.ready', timeout=30000); pg.wait_for_timeout(600)
    shot = lambda n: pg.locator('#frame > .screen').screenshot(path=f'{OUT}{n}.png')
    for ph in ['auction', 'resources', 'build', 'power']:
        if only and only != ph: continue
        pg.evaluate(f"() => {{ bh.st.phase = '{ph}'; bh.show(); }}"); pg.wait_for_timeout(1400); shot(f'{ph}-0-gate')
        pg.click('#frame .g-go'); pg.wait_for_timeout(2600); shot(f'{ph}-1-play')
        if ph == 'auction':
            pg.evaluate("() => scr.rivalBid(2, 3)"); pg.wait_for_timeout(250); shot('auction-2-raise-mid'); pg.wait_for_timeout(1200); shot('auction-3-raised')
            pg.click('#frame .rv >> nth=0'); pg.wait_for_timeout(500); shot('auction-4-rival-open')
        if ph == 'resources':
            pg.evaluate("() => { window._p = scr.snapAll(); }"); pg.wait_for_timeout(700); shot('resources-2-snap-mid'); pg.wait_for_function('() => !document.querySelector(".fx")', timeout=20000); shot('resources-3-bought')
        if ph == 'build':
            pg.evaluate("() => [...scr.root.querySelectorAll('.op:not(.no)')].slice(0, 2).forEach(x => x.click())"); pg.wait_for_timeout(500); shot('build-2-picked')
            pg.evaluate("() => { window._p = scr.buildAll().then(() => window._done = 1); }"); pg.wait_for_timeout(2200); shot('build-3-construct-mid')
            pg.wait_for_function('() => window._done', timeout=40000); pg.wait_for_timeout(300); shot('build-4-built')
        if ph == 'power':
            pg.evaluate("() => { window._p = scr.powerSeq().then(() => window._pd = 1); }"); pg.wait_for_timeout(1500); shot('power-2-lights')
            pg.wait_for_timeout(3000); shot('power-3-flyover'); pg.wait_for_function('() => window._pd', timeout=40000); shot('power-4-tally')
    if not only:
        for sec in ['posters', 'system']:
            pg.locator('#' + sec).scroll_into_view_if_needed(); pg.wait_for_timeout(300); pg.locator('#' + sec).screenshot(path=f'{OUT}sec-{sec}.png')
    print(json.dumps({'errors': errs}, indent=1))
    b.close()
