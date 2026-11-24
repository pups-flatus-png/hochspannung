"""GM2 Phase 2 overlap test (WebKit). Checks every HUD box in the studio concepts for
   (1) intersections between HUD regions, (2) safe-area / viewport clipping, (3) clipped text.
   Usage: python gm2_overlap.py [base_url]   (serve gm2-src first; default http://127.0.0.1:8779)"""
import sys, json, itertools, os
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8779'
OUT = os.path.join(os.path.dirname(__file__), 'out'); os.makedirs(OUT, exist_ok=True)
DEVICES = ['pro13', 'air13', 'pro11', 'air11', 'mini']; ORIENTS = ['landscape', 'portrait']
CONCEPTS = ['station', 'drawers', 'desk']; PHASES = ['auction', 'resources', 'build', 'power']
STATES = [(4, ''), (6, 'both')]
CHECK = r"""() => {
  const st = document.querySelector('.gm2.stage'); if (!st) return {err: 'no stage'};
  const sc = st.getBoundingClientRect().width / st.offsetWidth; const S = st.getBoundingClientRect();
  const R = (e) => { const r = e.getBoundingClientRect(); return {x: (r.left - S.left) / sc, y: (r.top - S.top) / sc, w: r.width / sc, h: r.height / sc}; };
  const vis = (e) => { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const W = st.offsetWidth, H = st.offsetHeight, safeT = 24, safeB = 20;
  const items = [];
  st.querySelectorAll('.rg:not(.closed) > *, .rail, .grab-tab').forEach(e => { if (!vis(e)) return; const slot = e.closest('.rg'); if (slot && slot.classList.contains('closed')) return; items.push({e, name: (slot ? slot.className.replace('rg ', '') : e.className.split(' ').slice(0,2).join('.')), r: R(e)}); });
  const fails = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i].r, b = items[j].r;
    const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ix > 1 && iy > 1) fails.push({type: 'overlap', a: items[i].name, b: items[j].name, area: Math.round(ix * iy)}); }
  for (const it of items) { const r = it.r; if (r.x < -0.5 || r.y < safeT - 0.5 || r.x + r.w > W + .5 || r.y + r.h > H - safeB + .5) fails.push({type: 'clip/safe-area', a: it.name, rect: [r.x, r.y, r.w, r.h].map(Math.round)}); }
  st.querySelectorAll('.rg *').forEach(e => { if (!vis(e) || !e.childNodes.length) return; const cs = getComputedStyle(e); if (cs.textOverflow === 'ellipsis' || cs.display === 'inline') return;
    const txt = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (!txt) return;
    if (e.scrollWidth > e.clientWidth + 1 && (cs.overflow === 'hidden' || cs.overflowX === 'hidden' || cs.whiteSpace === 'nowrap')) {
      const p = e.closest('.rg > *'); const pr = p && p.getBoundingClientRect(), er = e.getBoundingClientRect();
      fails.push({type: 'text-clip', a: (e.className || e.tagName) + '', text: e.textContent.trim().slice(0, 40)}); } });
  // children escaping their card (e.g. a long name pushing past the card edge)
  st.querySelectorAll('.rg .card').forEach(c => { if (!vis(c)) return; const cr = c.getBoundingClientRect(); c.querySelectorAll('*').forEach(k => { if (!vis(k)) return; const kr = k.getBoundingClientRect(); if (kr.right > cr.right + 1.5 || kr.left < cr.left - 1.5) fails.push({type: 'escapes-card', a: c.className, b: (k.className && k.className.baseVal === undefined ? k.className : k.tagName) + '', text: (k.textContent || '').trim().slice(0, 30)}); }); });
  return {n: items.length, fails};
}"""
def main():
    report = []; total = 0; bad = 0
    with sync_playwright() as p:
        b = p.webkit.launch(); pg = b.new_page(viewport={'width': 1500, 'height': 1500}, device_scale_factor=1, has_touch=True)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + '/studio.html?scale=1&tier=low#concepts'); pg.wait_for_function('window.ready', timeout=20000)
        for dev, orient, concept, (n, stress) in itertools.product(DEVICES, ORIENTS, CONCEPTS, STATES):
            pg.evaluate(f"""() => {{ const s = window.studio.st; Object.assign(s, {{device:'{dev}', orient:'{orient}', concept:'{concept}', compare:false, players:{n}, stress:'{stress}', phase:'resources', section:'concepts'}}); window.studio.D.speed = 0; window.studio.go(); }}""")
            pg.wait_for_timeout(350)
            for ph in PHASES:
                pg.evaluate(f"() => window.studio.mounted[0].setPhase('{ph}')"); pg.wait_for_timeout(120)
                ACT = {'auction': "async () => { const G = window.studio.mounted[0].G; await G.demo.pick(28); }",
                       'resources': "async () => { const G = window.studio.mounted[0].G; await G.demo.addRes('coal'); await G.demo.addRes('oil'); }",
                       'build': "async () => { const G = window.studio.mounted[0].G; G.demo.plan('osnabrueck'); G.demo.plan('kassel'); G.demo.plan('bremen'); }",
                       'power': None}
                for stage_ in ['static', 'active']:
                    if stage_ == 'active':
                        if not ACT[ph]: continue
                        pg.evaluate(ACT[ph]); pg.wait_for_timeout(150)
                    res = pg.evaluate(CHECK); total += 1
                    key = f'{dev}-{orient}-{concept}-{n}p{"-stress" if stress else ""}-{ph}-{stage_}'
                    if res.get('fails'):
                        bad += 1; report.append({'case': key, 'fails': res['fails'][:12]})
                        pg.query_selector('.gm2.stage').screenshot(path=os.path.join(OUT, f'overlap-{key}.png'))
        b.close()
    json.dump({'cases': total, 'failing': bad, 'pageErrors': errs[:10], 'report': report}, open(os.path.join(OUT, 'overlap-report.json'), 'w'), indent=1)
    print(f'{total} cases, {bad} failing, page errors: {len(errs)}')
    from collections import Counter
    c = Counter((f['type'], f.get('a'), f.get('b')) for r in report for f in r['fails']); [print(v, k) for k, v in c.most_common(25)]
    for r in report[:400]:
        print(r['case'], '|', '; '.join(sorted(set(f"{f['type']}:{f.get('a')}/{f.get('b','')}{(' '+f['text']) if f.get('text') else ''}" for f in r['fails'])))[:300])
if __name__ == '__main__': main()
