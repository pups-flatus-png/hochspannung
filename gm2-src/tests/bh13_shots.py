"""GM2 Bauhaus round 13: play a whole game in WebKit through the real UI (start, setup, every phase, round posters, win),
report errors, and screenshot the first time each moment appears."""
import sys, json, time
from playwright.sync_api import sync_playwright
RED = '--reduced' in sys.argv
BASE = 'http://127.0.0.1:8779/bauhaus13.html'; OUT = 'studio/shots/bauhaus13/' + ('reduced/' if RED else '')
MAXR = next((int(a.split('=')[1]) for a in sys.argv if a.startswith('--rounds=')), 99)
STEP = r"""() => { const g = window.game; const k = g.kind; const q = (s) => g.root && g.root.querySelector(s);
  if (k === 'round') { const b = q('.mr-go'); if (!b) return 'round-wait'; b.click(); return 'round'; }
  if (k === 'win') return 'win';
  if (k === 'start') return 'start';
  if (q('.gate')) { q('.g-go').click(); return 'gate'; }
  if (q('.endph-go')) { q('.endph-go').click(); return 'end'; }
  const S = g.C.ES; const E = g.C.E; if (E.actor(S) !== 0) return 'rival';
  const br = q('.brief13'); if (br) { br.click(); return 'brief'; }
  const go = q('.commit .go'), gh = q('.commit .ghost');
  if (k === 'auction') { if (S.fsm === 'PHASE_2_DISCARD') { const d = q('.dsc-b'); if (d) { d.click(); return 'discard'; } return 'busy'; }
    if (S.fsm === 'PHASE_2_BIDDING') { const r = S.round % 3 === 0 && S.auc.bid < 30; if (r && go && !go.disabled) { go.click(); return 'raise'; } if (gh) { gh.click(); return 'drop'; } return 'busy'; }
    if (go && !go.disabled) { go.click(); return 'open'; } if (gh && !gh.disabled) { gh.click(); return 'pass'; } return 'busy'; }
  if (k === 'resources') { const f = q('.rf10'); if (f && !f.disabled && !f.classList.contains('on')) { f.click(); return 'fill'; } if (go && !go.disabled) { go.click(); return 'buy'; } if (gh) { gh.click(); return 'skip'; } return 'busy'; }
  if (k === 'build') { const built = g.root.querySelectorAll('.op.on').length; const foc = q('.op.foc'); const op = q('.op:not(.no):not(.on)');
    if (foc && go && !go.disabled) { go.click(); return 'build1'; } if (!go || go.disabled) { if (op && built < 2 && g.C.ES.players[0].money > 12 && !foc) { op.click(); return 'pick'; } }
    if (gh && !gh.disabled) { gh.click(); return 'done'; } return 'busy'; }
  if (k === 'power') { if (go && !go.disabled) { go.click(); return 'power'; } return 'busy'; }
  return 'idle'; }"""
with sync_playwright() as p:
    b = p.webkit.launch(); pg = b.new_page(viewport={'width': 1300, 'height': 1000}, device_scale_factor=1)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(BASE + '?shot=1&seed=4242&rivals=fast' + ('&reduced=1' if RED else '')); pg.wait_for_function('window.bh && window.bh.ready', timeout=30000)
    shot = lambda n: pg.locator('#frame').screenshot(path=f'{OUT}{n}.png')
    pg.wait_for_timeout(700); shot('00-poster-dark'); pg.wait_for_timeout(900); shot('01-poster-current'); pg.wait_for_timeout(1300); shot('02-poster-flood'); pg.wait_for_timeout(2400); shot('02b-poster')
    pg.click('#frame .h9-play'); pg.wait_for_timeout(420); shot('02c-morph'); pg.wait_for_timeout(2600); shot('02d-menu')
    for k, n in (('how', '02e-how'), ('stats', '02f-stats'), ('settings', '02g-settings')):
        pg.click(f'#frame [data-go={k}]'); pg.wait_for_timeout(700); shot(n); pg.click('#frame .h9-panel .h9-x'); pg.wait_for_timeout(600)
    pg.click('#frame .s5-new'); pg.wait_for_timeout(1200); shot('03-setup-game')
    pg.click('#frame .su7-m.m-classic'); pg.wait_for_timeout(1300); shot('03c-setup-colour')
    pg.click('#frame .su10-cols button[data-co="kohle"]'); pg.wait_for_timeout(1300); shot('03d-setup-players')
    pg.click('#frame [data-pl="4"]'); pg.wait_for_timeout(1500); shot('03e-setup-map')
    pg.click('#frame .su12-side.next i'); pg.wait_for_timeout(700); shot('03f-setup-map-next')
    pg.click('#frame .su12-side.prev i'); pg.wait_for_timeout(700)
    pg.click('#frame .su10-next'); pg.wait_for_timeout(1300); shot('04-setup-regions')
    pg.click('#frame .su11-shuf'); pg.wait_for_timeout(700); shot('04b-setup-regions-shuffled')
    pg.click('#frame .su10-next'); pg.wait_for_timeout(1500); shot('05-setup-level')
    pg.click('#frame [data-lv="expert"]'); pg.wait_for_timeout(900)
    pg.click('#frame .su-go'); pg.wait_for_timeout(1200); shot('07-round-poster')
    seen = set(); t0 = time.time(); last = None; n = 0; resumed = False
    while time.time() - t0 < 1500:
        if not resumed and pg.evaluate('() => game.kind === "resources" && game.C.ES.round === 2'):
            resumed = True; pg.reload(); pg.wait_for_function('window.bh && window.bh.ready', timeout=30000); pg.wait_for_timeout(600); pg.evaluate("() => document.querySelector('#frame .p9-poster')?.dispatchEvent(new Event('pointerdown'))"); pg.wait_for_timeout(300); pg.click('#frame .h9-play'); pg.wait_for_timeout(2600); shot('50-menu-continue')
            pg.click('#frame .h9-cont'); pg.wait_for_timeout(1200); shot('51-resumed')
        st = pg.evaluate(STEP); k = pg.evaluate('() => game.kind'); r = pg.evaluate('() => game.C && game.C.ES.round')
        if k in ('auction', 'resources', 'build', 'power') and (k, r) not in seen and r in (1, 2, 5):
            seen.add((k, r)); pg.wait_for_timeout(150); shot(f'r{r}-{k}-a')
        if st in ('brief', 'open', 'fill', 'buy', 'build1', 'power', 'pick', 'gate', 'end') and (st, r) not in seen and r in (1, 2, 5):
            seen.add((st, r)); pg.wait_for_timeout(900); shot(f'r{r}-{k}-{st}')
        if st == 'rival' and ('rival', k, r) not in seen and r in (2, 5):
            seen.add(('rival', k, r)); pg.wait_for_timeout(500); shot(f'r{r}-{k}-rival')
        if k == 'win': pg.wait_for_timeout(1500); shot('90-win-first'); pg.wait_for_timeout(3500); shot('91-win-grow'); pg.wait_for_timeout(5000); shot('92-win-wide'); pg.wait_for_timeout(5000); shot('93-win-on'); pg.wait_for_timeout(3000); shot('94-win-plate'); pg.wait_for_timeout(5000); shot('95-win-final'); pg.evaluate('() => game.start()'); pg.wait_for_timeout(1500); pg.click('#frame [data-go=stats]'); pg.wait_for_timeout(800); shot('96-stats-after'); break
        if r and r > MAXR: break
        n += 1; pg.wait_for_timeout(250 if st in ('rival', 'busy', 'round-wait') else 350)
    res = pg.evaluate('() => ({ kind: game.kind, round: game.C && game.C.ES.round, fsm: game.C && game.C.ES.fsm, ranking: game.C && game.C.ES.ranking, cities: game.C && game.C.ES.players.map(p => p.cities.length), money: game.C && game.C.ES.players.map(p => p.money) })')
    print(json.dumps({'errors': errs[:20], 'n_errors': len(errs), 'end': res, 'secs': round(time.time() - t0)}, indent=1))
    b.close()
