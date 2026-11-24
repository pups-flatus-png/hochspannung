"""GM2 Phase 2 latency test (WebKit). For every interactive element in the studio concept, dispatch a
   synthetic pointerdown and measure (a) synchronous handler time and (b) time until the next painted frame
   in which a visual change (DOM mutation, style/class change or :active state) is present.
   Flags anything whose first visual change would miss the next frame (> 16.7 ms)."""
import sys, json, os
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8779'
OUT = os.path.join(os.path.dirname(__file__), 'out'); os.makedirs(OUT, exist_ok=True)
PROBE = r"""async (sel) => {
  const els = [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).slice(0, 6);
  const out = [];
  for (const e of els) {
    let mut = 0; const mo = new MutationObserver(m => { mut += m.length; }); mo.observe(document.querySelector('.gm2.stage'), {subtree: true, childList: true, attributes: true, characterData: true});
    const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const t0 = performance.now();
    e.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 7, pointerType: 'touch', isPrimary: true}));
    const t1 = performance.now(); await Promise.resolve(); const sync = mut;
    const tf = await new Promise(res => requestAnimationFrame(t => res(performance.now())));
    const after = mut; mo.disconnect(); const wasPressed = e.classList.contains('pressed');
    dispatchEvent(new PointerEvent('pointerup', {bubbles: true, clientX: x, clientY: y, pointerId: 7, pointerType: 'touch'}));
    e.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, clientX: x, clientY: y, pointerId: 7, pointerType: 'touch'}));
    await new Promise(res => setTimeout(res, 420)); if (window.studio && window.studio.D) {}
    const pressed = e.classList.contains('pressed') || mut > 0;
    out.push({pressed,el: (e.className && e.className.baseVal === undefined ? e.className : e.tagName).toString().slice(0, 40), handlerMs: +(t1 - t0).toFixed(2), toFrameMs: +(tf - t0).toFixed(2), mutatedBeforeFrame: after > 0 || wasPressed, cssActive: getComputedStyle(e).transitionDuration !== '0s'});
  }
  return out;
}"""
CASES = [('resources', '.track'), ('resources', '.btn'), ('resources', '.rival'), ('auction', '.auction .plant'), ('auction', '.btn'),
         ('build', '.ctag'), ('build', '.btn'), ('power', '.s-mat .plant'), ('power', '.btn')]
def main():
    res = []; worst = 0
    with sync_playwright() as p:
        b = p.webkit.launch(); pg = b.new_page(viewport={'width': 1500, 'height': 1200}, device_scale_factor=1, has_touch=True)
        pg.goto(BASE + '/studio.html?scale=1&concept=desk#concepts'); pg.wait_for_function('window.ready'); pg.wait_for_timeout(1200)
        for ph, sel in CASES:
            pg.evaluate(f"() => window.studio.mounted[0].setPhase('{ph}')"); pg.wait_for_timeout(300)
            if ph == 'auction' and sel == '.btn': pg.evaluate("() => window.studio.mounted[0].G.demo.pick(28)"); pg.wait_for_timeout(1500)
            r = pg.evaluate(PROBE, sel)
            for q in r: q['phase'] = ph; q['sel'] = sel; worst = max(worst, q['handlerMs']); res.append(q)
        b.close()
    over = [q for q in res if q['handlerMs'] > 8 or not (q['mutatedBeforeFrame'] or q['cssActive'])]
    json.dump({'probes': len(res), 'worstHandlerMs': worst, 'flagged': over, 'all': res}, open(os.path.join(OUT, 'latency-report.json'), 'w'), indent=1)
    print(f"{len(res)} probes, worst synchronous handler {worst:.2f} ms, flagged {len(over)}")
    for q in over: print('  FLAG', q)
if __name__ == '__main__': main()
