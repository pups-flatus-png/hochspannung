"""GM2 Bauhaus round 5: load in WebKit, report errors, screenshot each phase (gate, settled, after its moment) and the sections."""
import sys, json
from playwright.sync_api import sync_playwright
BASE = 'http://127.0.0.1:8779/bauhaus5.html'; OUT = 'studio/shots/bauhaus5/' + ('reduced/' if '--reduced' in sys.argv else '')
only = next((a for a in sys.argv[1:] if not a.startswith('--')), None)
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
            pg.click('#frame .pl >> nth=1'); pg.wait_for_timeout(500); shot('auction-4-rival-open'); pg.click('#frame .pl >> nth=1')
            pg.evaluate("() => { window._sd = 0; scr.sold(2).then(() => window._sd = 1); }"); pg.wait_for_timeout(500); shot('auction-5-sold-mid'); pg.wait_for_function('() => window._sd', timeout=20000); pg.wait_for_timeout(300); shot('auction-6-sold')
            pg.click('#frame .mat-mk'); pg.wait_for_timeout(400); shot('auction-7-company'); pg.click('#frame .mat-mk')
            pg.evaluate("() => scr.menu()"); pg.wait_for_timeout(400); shot('auction-8-menu'); pg.evaluate("() => scr.menu()")
        if ph == 'resources':
            pg.evaluate("() => { window._p = scr.snapAll(); }"); pg.wait_for_timeout(700); shot('resources-2-snap-mid'); pg.wait_for_function('() => !document.querySelector(".fx")', timeout=20000); shot('resources-3-bought')
        if ph == 'build':
            pg.evaluate("() => scr.root.querySelector('.op:not(.no)').click()"); pg.wait_for_timeout(450); shot('build-2a-preview-mid'); pg.wait_for_timeout(1500); shot('build-2b-preview')
            pg.evaluate("() => { const o = [...scr.root.querySelectorAll('.op.no')]; o[o.length - 1].click(); }"); pg.wait_for_timeout(1400); shot('build-2c-preview-far')
            pg.evaluate("() => { const o = [...scr.root.querySelectorAll('.op.no')]; o[o.length - 1].click(); }"); pg.wait_for_timeout(300)
            pg.evaluate("() => [...scr.root.querySelectorAll('.op:not(.no):not(.on)')].slice(0, 1).forEach(x => x.click())"); pg.wait_for_timeout(1800); shot('build-2-picked')
            pg.evaluate("() => { window._p = scr.buildAll().then(() => window._done = 1); }"); pg.wait_for_timeout(2600); shot('build-3-construct-mid')
            pg.wait_for_function('() => window._done', timeout=40000); pg.wait_for_timeout(300); shot('build-4-built')
        if ph == 'power':
            pg.evaluate("() => { window._p = scr.powerSeq().then(() => window._pd = 1); }"); pg.wait_for_timeout(2300); shot('power-2-lights')
            pg.wait_for_timeout(1500); shot('power-2b-beam'); pg.wait_for_timeout(1500); shot('power-3-flyover'); pg.wait_for_function('() => window._pd', timeout=40000); shot('power-4-tally')
    if not only:
        for bid in ['slider', 'dial']:
            pg.evaluate(f"() => {{ bh.st.phase = 'auction'; bh.st.bid = '{bid}'; bh.show(); }}"); pg.wait_for_timeout(1300); pg.click('#frame .g-go'); pg.wait_for_timeout(1500); shot(f'bid-{bid}')
        pg.evaluate("() => { bh.st.bid = 'buttons'; }")
        pg.locator('#start').scroll_into_view_if_needed(); pg.evaluate("() => showStart('start')"); pg.wait_for_timeout(700); pg.locator('#startw').screenshot(path=f'{OUT}start-intro.png'); pg.wait_for_timeout(5000); pg.locator('#startw').screenshot(path=f'{OUT}start-grow.png')
        pg.evaluate("() => showStart('start', true)"); pg.wait_for_timeout(2400); pg.locator('#startw').screenshot(path=f'{OUT}start.png')
        pg.evaluate("() => showStart('setup', true)"); pg.wait_for_timeout(900); pg.locator('#startw').screenshot(path=f'{OUT}setup.png')
        pg.evaluate("() => showStart('picker')"); pg.wait_for_timeout(1200); pg.locator('#startw').screenshot(path=f'{OUT}picker-1.png')
        pg.click('#startw .pk-a[data-d="1"]'); pg.wait_for_timeout(250); pg.locator('#startw').screenshot(path=f'{OUT}picker-mid.png'); pg.wait_for_timeout(700); pg.locator('#startw').screenshot(path=f'{OUT}picker-2.png')
        pg.evaluate("() => stw.picker.go(4, 0)"); pg.wait_for_timeout(300); pg.locator('#startw').screenshot(path=f'{OUT}picker-rules.png')
        for m in ['round', 'win', 'resources', 'auction']:
            pg.evaluate(f"() => showMoment('{m}')"); pg.locator('#postermode').scroll_into_view_if_needed(); pg.wait_for_timeout(2400); pg.locator('#poster').screenshot(path=f'{OUT}moment-{m}.png')
            if m == 'win': pg.wait_for_timeout(9000); pg.locator('#poster').screenshot(path=f'{OUT}moment-win-lit.png')
        pg.locator('#posters').scroll_into_view_if_needed(); pg.wait_for_timeout(300); pg.locator('#posters').screenshot(path=f'{OUT}sec-posters.png')
    print(json.dumps({'errors': errs}, indent=1))
    b.close()
