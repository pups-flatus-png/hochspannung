"""Phase 4: World screenshots at every iPad size and orientation, plus frame time per quality tier (camera orbit)."""
import sys, os, json
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8779'
OUT = os.path.join(os.path.dirname(__file__), '..', 'studio', 'shots', 'world')
ORBIT = r"""async () => { const m = window.studio.mounted[0]; const R = m.R; const fr = []; let last = performance.now(); const t0 = last;
  await new Promise(res => { const tick = (t) => { fr.push(t - last); last = t; const k = (t - t0) / 3000; m.cam.set({ yaw: k * 1.2, dist: 16 - k * 8, tx: -k * 2, tz: -k * 1.5 }, true); R.invalidate(); if (t - t0 < 3000) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); });
  const s = fr.slice(3).sort((a, b) => a - b); return { frames: s.length, p50: s[s.length >> 1], p95: s[Math.floor(s.length * .95)], max: s[s.length - 1], draws: R.stats.draws, tris: R.stats.tris, cpu: R.stats.ms }; }"""
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 1500, 'height': 1500}, device_scale_factor=1, has_touch=True)
    for d in ['pro13', 'air13', 'pro11', 'air11', 'mini']:
        for o in ['landscape', 'portrait']:
            pg.goto(f'{BASE}/studio.html?scale=1&device={d}&orient={o}#world'); pg.wait_for_function('window.ready'); pg.wait_for_timeout(1300)
            pg.query_selector('.gm2.stage').screenshot(path=os.path.join(OUT, f'world-{d}-{o}.jpg'), type='jpeg', quality=82)
    for look in ['A-dusk']:
        pg.goto(f'{BASE}/studio.html?scale=1&look={look}#world'); pg.wait_for_function('window.ready'); pg.wait_for_timeout(1300)
        pg.query_selector('.gm2.stage').screenshot(path=os.path.join(OUT, f'world-pro11-{look}.jpg'), type='jpeg', quality=82)
    pg.close(); perf = {}
    for tier in ['high', 'medium', 'low']:
        pg = b.new_page(viewport={'width': 1300, 'height': 1000}, device_scale_factor=2)
        pg.goto(f'{BASE}/studio.html?scale=1&tier={tier}#world'); pg.wait_for_function('window.ready'); pg.wait_for_timeout(1200)
        perf[tier] = pg.evaluate(ORBIT); pg.close(); print(tier, perf[tier])
    json.dump(perf, open(os.path.join(os.path.dirname(__file__), 'out', 'world-perf.json'), 'w'), indent=1)
    b.close()
