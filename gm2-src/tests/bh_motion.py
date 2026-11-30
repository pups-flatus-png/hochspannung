"""Run every kinetic sample on the Bauhaus page (full and reduced motion) and the build commit; report errors; frame captures."""
import json
from playwright.sync_api import sync_playwright
OUT = 'studio/shots/bauhaus/'
with sync_playwright() as p:
    b = p.webkit.launch(); res = {}
    for red in ['0', '1']:
        pg = b.new_page(viewport={'width': 1300, 'height': 1000}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://127.0.0.1:8779/bauhaus.html?shot=1&reduced={red}'); pg.wait_for_function('window.bh && window.bh.ready', timeout=20000)
        for k in ['snap', 'turn', 'assemble', 'flip', 'construct']:
            fig = pg.locator('#mo-' + k); fig.scroll_into_view_if_needed(); fig.locator('.mo-play').click()
            if red == '0' and k in ('snap', 'construct'): pg.wait_for_timeout(900 if k == 'snap' else 1100); fig.screenshot(path=f'{OUT}mo-{k}-mid.png')
            pg.wait_for_timeout(2600)
            if red == '0': fig.screenshot(path=f'{OUT}mo-{k}-end.png')
        # build commit through the play screen
        pg.evaluate("() => { Object.assign(bh.st, {phase:'build', map:'diagram', type:'dessau', orient:'land'}); bh.show(); }"); pg.wait_for_timeout(800)
        pins = pg.locator('#frame .pin'); n = pins.count(); pins.nth(0).click(); pg.wait_for_timeout(200); pins.nth(1).click(); pg.wait_for_timeout(200)
        label = pg.locator('#frame .panel .btn.go').inner_text(); pg.locator('#frame .panel .btn.go').click(); pg.wait_for_timeout(3500)
        if red == '0': pg.locator('#frame > .screen').screenshot(path=f'{OUT}screen-build-after.png')
        res[red] = {'errors': errs, 'pins': n, 'commit': label}
        pg.close()
    print(json.dumps(res, indent=1)); b.close()
