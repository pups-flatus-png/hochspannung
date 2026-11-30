"""GM2 Bauhaus concept page: load in WebKit, report errors, screenshot every play-screen variant and the sections."""
import sys, json
from playwright.sync_api import sync_playwright
BASE = 'http://127.0.0.1:8779/bauhaus.html'; OUT = 'studio/shots/bauhaus/'
only = sys.argv[1] if len(sys.argv) > 1 else None
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 1300, 'height': 1000}, device_scale_factor=1)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(BASE + '?shot=1'); pg.wait_for_function('window.bh && window.bh.ready', timeout=20000); pg.wait_for_timeout(800)
    combos = [('resources','diagram','dessau','land'),('resources','mosaic','dessau','land'),('build','mosaic','dessau','land'),('auction','geo','dessau','land'),('auction','diagram','dessau','land'),('build','diagram','dessau','land'),('resources','geo','dessau','land'),
              ('resources','diagram','norm','land'),('resources','diagram','werkbund','land'),('build','geo','dessau','port'),('auction','diagram','dessau','port')]
    for ph, mp, ty, ori in combos:
        if only and only not in f'{ph}-{mp}-{ty}-{ori}': continue
        pg.evaluate(f"() => {{ Object.assign(bh.st, {{phase:'{ph}', map:'{mp}', type:'{ty}', orient:'{ori}'}}); bh.show(); }}"); pg.wait_for_timeout(900)
        pg.locator('#frame > .screen').screenshot(path=f'{OUT}screen-{ph}-{mp}-{ty}-{ori}.png')
    if not only:
        for sec in ['maps', 'system', 'type', 'motion']:
            pg.locator('#' + sec).scroll_into_view_if_needed(); pg.wait_for_timeout(500); pg.locator('#' + sec).screenshot(path=f'{OUT}sec-{sec}.png')
    print(json.dumps({'errors': errs}, indent=1))
    b.close()
