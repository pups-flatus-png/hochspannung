"""Phase 5 evidence: a game at 1× speed (your seat autoplayed), frames captured as the AI plays."""
import sys, os, time
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8779'; OUT = os.path.join(os.path.dirname(__file__), '..', 'studio', 'shots', 'play')
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 1194, 'height': 834}, device_scale_factor=1, has_touch=True); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'{BASE}/play.html'); pg.wait_for_function('window.ready'); pg.screenshot(path=os.path.join(OUT, '00-new-game.jpg'), type='jpeg', quality=84)
    pg.goto(f'{BASE}/play.html?autostart=1&autoplay=1&speed=1&players=4&seed=4242&tier=high'); pg.wait_for_function('window.gm2 && window.gm2.ctrl')
    t0 = time.time(); k = 1; seen = set()
    while time.time() - t0 < 75:
        st = pg.evaluate("({ph: gm2.ctrl.ES.phase, r: gm2.ctrl.ES.round, fsm: gm2.ctrl.ES.fsm, spot: !!document.querySelector('.spot'), acting: !!document.querySelector('.rmat.acting'), banner: !!document.querySelector('.phase-banner')})")
        tag = f"r{st['r']}-{st['ph']}-{'spot' if st['spot'] else 'acting' if st['acting'] else 'banner' if st['banner'] else 'x'}"
        if tag not in seen and (st['spot'] or st['acting'] or st['banner']): seen.add(tag); pg.screenshot(path=os.path.join(OUT, f'{k:02d}-{tag}.jpg'), type='jpeg', quality=80); k += 1
        if st['fsm'] == 'GAME_OVER': pg.wait_for_timeout(1500); pg.screenshot(path=os.path.join(OUT, f'{k:02d}-game-over.jpg'), type='jpeg', quality=84); break
        pg.wait_for_timeout(250)
    print('frames', k - 1, 'round', st['r'], 'errors', errs[:3]); b.close()
