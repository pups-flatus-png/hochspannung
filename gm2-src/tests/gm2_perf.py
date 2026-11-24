"""GM2 Phase 2 frame-time report for the heaviest sequence (powering) per quality tier, WebKit headless on this Mac.
   Indicative only: a real iPad (A-series and M-series) must confirm."""
import sys, json, os, statistics as stt
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8779'
OUT = os.path.join(os.path.dirname(__file__), 'out'); os.makedirs(OUT, exist_ok=True)
RUN = r"""async () => { const m = window.studio.mounted[0]; const R = m.R; const fr = []; const cpu = []; let on = true; let last = performance.now();
  const tick = (t) => { if (!on) return; fr.push(t - last); last = t; cpu.push(R.stats.ms); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  window.studio.D.speed = 1; await m.G.demo.power(); on = false; return {fr: fr.slice(2), cpu, draws: R.stats.draws, tris: R.stats.tris}; }"""
def pct(a, p): a = sorted(a); return a[min(len(a) - 1, int(len(a) * p))] if a else 0
def main():
    rep = {}
    with sync_playwright() as p:
        b = p.webkit.launch()
        for tier in ['high', 'medium', 'low']:
            pg = b.new_page(viewport={'width': 1300, 'height': 1000}, device_scale_factor=2)
            pg.goto(f'{BASE}/studio.html?scale=1&concept=desk&phase=power&tier={tier}#concepts'); pg.wait_for_function('window.ready'); pg.wait_for_timeout(1500)
            r = pg.evaluate(RUN); fr = r['fr']; cpu = [c for c in r['cpu'] if c > 0]
            rep[tier] = {'frames': len(fr), 'frame_ms_p50': round(pct(fr, .5), 2), 'frame_ms_p95': round(pct(fr, .95), 2), 'frame_ms_max': round(max(fr), 2),
                         'over_20ms': sum(1 for f in fr if f > 20), 'render_cpu_ms_p50': round(pct(cpu, .5), 2), 'render_cpu_ms_p95': round(pct(cpu, .95), 2), 'draws': r['draws'], 'tris': r['tris']}
            print(tier, rep[tier]); pg.close()
        b.close()
    json.dump(rep, open(os.path.join(OUT, 'perf-report.json'), 'w'), indent=1)
if __name__ == '__main__': main()
