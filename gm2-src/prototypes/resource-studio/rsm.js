/* Resource studio, motion questions (DEC-102): the real game runs in a frame, jumps to the resources phase of round 2,
   lets the rivals buy as they really do, then presses "Your turn". Its build-up and hand-over are handed to the option
   picked through a hook in bauhaus/r15/screen.js (window.GM2_RSM); E0 and H0 leave the game's own motion untouched. */
import { CO_BH, PAL, coMark } from '../../bauhaus/r15/tokens.js';

const $ = (s) => document.querySelector(s);
let V = Math.min(2, Math.max(.25, +localStorage.getItem('gm2-rs-speed') || 1)), run = 0, ifr = null, win = null;
export const speed = () => V;
export function setSpeed(v) { V = Math.min(2, Math.max(.25, +v)); localStorage.setItem('gm2-rs-speed', V); director()?.then(m => { m.D.speed = V; }); }
const director = () => win && new win.Function("return import('/studio/director.js')")();
const T = (ms) => ms / V;
const sleep = (ms) => new Promise(r => setTimeout(r, T(ms)));
const until = async (f, ms = 60000) => { const t0 = Date.now(); while (!f()) { if (Date.now() - t0 > ms) return false; await new Promise(r => setTimeout(r, 80)); } return true; };

function frame() { if (ifr) return ifr; ifr = document.createElement('iframe'); ifr.className = 'rs-stage rs-game'; ifr.title = 'The real game, resources phase';
  $('#wrap').appendChild(ifr); const fit = () => { ifr.style.transform = $('#stage').style.transform; }; addEventListener('resize', fit); fit(); return ifr; }
export function stop() { run++; if (ifr) { ifr.hidden = true; ifr.src = 'about:blank'; } win = null; $('#stage').hidden = false; }

export async function play(id, cfg) { const my = ++run, f = frame(); $('#stage').hidden = true; f.hidden = false; f.style.transform = $('#stage').style.transform;
  f.src = `../../game15.html?auto=1&nogate&guide=0&seed=4242&players=5&rs=${my}`; /* five players: four rivals on the right */
  await new Promise(r => { f.onload = r; }); if (my !== run) return; win = f.contentWindow;
  win.document.addEventListener('click', (e) => { const d = win.document, you = e.target.closest?.('.desk:not(.ws13on) .you'); d.querySelectorAll('.rsm-pop').forEach(x => x.remove());
    const po = you && !e.target.closest('.rsm-pop') && e.target.closest('.po[data-n]'); if (!po || !d.documentElement.classList.contains('rsm-h4')) return;
    const c = po.cloneNode(true); c.classList.add('rsm-pop'); const k = you.getBoundingClientRect().width / you.offsetWidth || 1; c.style.left = (po.getBoundingClientRect().left - you.getBoundingClientRect().left) / k + 'px'; you.appendChild(c);
    A0(c, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220); });
  const css = win.document.createElement('style'); css.textContent = CSS; win.document.head.appendChild(css);
  win.document.documentElement.classList.toggle('rsm-h8', cfg.hand === 'H8'); win.document.documentElement.classList.toggle('rsm-h4', cfg.hand === 'H4');
  win.document.documentElement.classList.add('rsm-' + (cfg.ladder || 'L0'), 'rsm-' + (cfg.marker || 'K0'));
  const mo = new win.MutationObserver(() => marks(win.document, cfg.marker || 'K0', cfg.ladder)); mo.observe(win.document.body, { childList: true, subtree: true });
  win.GM2_RSM = { enter: cfg.build === 'E0' ? undefined : (x) => enter(x, cfg.build, my), hand: cfg.hand === 'H0' ? undefined : (x) => hand(x, cfg.hand, my), back: cfg.hand === 'H4' ? (x) => hand(x, 'H4', my, -1) : undefined, snap };
  if (!await until(() => win?.jump && win.game?.C?.ES, 15000) || my !== run) return;
  (await director()).D.speed = V; await sleep(300); if (my !== run) return;
  win.jump(cfg.scene === 'mid' ? (S => S.fsm === 'PHASE_3_BUY_RESOURCES' && S.round >= 2 && S.seq.indexOf(0) < S.seq.length - 1) /* a rival buys after you */ : (S => S.fsm === 'PHASE_3_BUY_RESOURCES' && S.round >= 2));
  if (id === 'marker') { await until(() => my !== run || win.document.querySelector('.commit .btn.go.brief13'), Infinity); if (my !== run) return;
    await sleep(700); win.document.querySelector('.commit .btn.go.brief13')?.click(); await until(() => my !== run || win.document.querySelector('.ws13 .ps13 button, .ws13 .qty button[data-d="1"]'), 20000);
    for (const d of [1, 1, 1, 1, -1, -1, 1]) { await sleep(900); if (my !== run) return; win.document.querySelector(`.ws13-r:not(.off) .qty button[data-d="${d}"]`)?.click(); } return; }
  if (id !== 'hand') return;
  await until(() => my !== run || win.document.querySelector('.commit .btn.go.brief13'), Infinity); if (my !== run) return;
  await sleep(900); if (my !== run) return; win.document.querySelector('.commit .btn.go.brief13')?.click(); }

/* ---- price marker (K1–K3) and the next-price figure of L2/L4: after each render, the game's hop is replaced ---- */
const mk = new WeakMap();
function marks(doc, K, L) { const seen = mk.get(doc) || {}; mk.set(doc, seen);
  if (L === 'L2' || L === 'L4') doc.querySelectorAll('.desk:not(.ws13on) .lr').forEach(lr => { const p = lr.querySelector('.pm15')?.closest('.lc')?.querySelector(':scope > span')?.textContent || '—';
    let f = lr.querySelector('.rsm-nx'); if (!f) { f = doc.createElement('b'); f.className = 'rsm-nx num'; lr.querySelector('.lr-h')?.appendChild(f); } if (f.dataset.p !== p) { f.dataset.p = p; f.innerHTML = `<small>next</small>${p}`; } });
  if (L === 'L3') { const main = doc.querySelector('.desk:not(.ws13on) .r14-main'), lad = main?.querySelector('.lad'), u = lad?.querySelector('.lr[data-r="uranium"]');
    if (u && !main.querySelector('.rsm-ruler')) { const r = doc.createElement('div'); r.className = 'rsm-ruler'; r.innerHTML = [...u.querySelectorAll('.lc > span')].map(x => `<span>${x.textContent}</span>`).join(''); main.insertBefore(r, lad); } }
  doc.querySelectorAll('.pm15').forEach(m => { const row = m.closest('[data-r]'); if (!row) return; const key = (m.closest('.ws13') ? 'w' : 'l') + row.dataset.r + (row.dataset.s || '');
    const cell = m.parentElement, i = [...cell.parentElement.children].indexOf(cell), b = m.getBoundingClientRect(), k = (b.width / m.offsetWidth) || 1, was = seen[key];
    seen[key] = { i, x: b.left / k, y: b.top / k };
    if (K === 'K0' || !was || was.i === i) return; m.getAnimations().forEach(a => a.cancel());
    const dx = was.x - b.left / k, dy = was.y - b.top / k, at = (f, s = '') => `translate(${dx * (1 - f)}px, ${dy * (1 - f)}px)${s}`;
    if (K === 'K1') An(m, [{ transform: at(0) }, { transform: at(1.22), offset: .55, easing: 'cubic-bezier(.3,0,.5,1)' }, { transform: at(.96), offset: .8 }, { transform: 'none' }], 240, { easing: 'cubic-bezier(.2,.8,.3,1)' });
    else if (K === 'K2') An(m, [{ transform: at(0) }, { transform: at(.5) + ' translateY(-16px)', offset: .3, easing: 'cubic-bezier(.4,0,1,.6)' }, { transform: 'scale(1.3,.7)', offset: .55, easing: 'cubic-bezier(0,.4,.6,1)' }, { transform: 'translateY(-6px)', offset: .72, easing: 'cubic-bezier(.4,0,1,.6)' }, { transform: 'scale(1.1,.9)', offset: .86 }, { transform: 'translateY(-1.5px)', offset: .93 }, { transform: 'none' }], 520, { easing: 'linear' });
    else { An(m, [{ transform: at(0) }, { transform: at(1.3), offset: .4 }, { transform: at(.88), offset: .62 }, { transform: at(1.05), offset: .8 }, { transform: 'none' }], 520, { easing: 'cubic-bezier(.3,.7,.4,1)' });
      const c = cell.closest('.lc') || cell; An(c, [{ boxShadow: 'inset 0 0 0 0 transparent' }, { boxShadow: `inset 0 0 0 3px ${PAL.red}`, offset: .45 }, { boxShadow: 'inset 0 0 0 0 transparent' }], 700, { delay: 180 }); } }); }

/* ---- helpers on the frame's own screen ---- */
const CSS = `/* K3: the price marker as a needle across the cell */
.rsm-K3 .pm15 { border: 0 !important; width: 3px !important; height: calc(100% + 6px) !important; top: -3px !important; bottom: auto !important; left: 50%; margin-left: -1.5px !important; background: var(--red, #D7301F) !important; z-index: 3; }
.rsm-K3.rsm-L4 .desk:not(.ws13on) .lad .pm15 { width: auto !important; height: 4px !important; left: 0 !important; margin: 0 !important; }
/* DEC-107 study: ladder layouts while the rivals buy (L1–L4) */
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .dec { grid-template-rows: minmax(0, 1fr) !important; }
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .rv-strip { min-height: 0; }
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .r14-main { display: flex !important; flex-direction: column; align-self: stretch; height: 100%; min-height: 0; }
:is(.rsm-L1, .rsm-L2, .rsm-L3) .desk:not(.ws13on) .lad { flex: 1 1 0; min-height: 0; display: grid !important; grid-template-rows: repeat(4, minmax(0, 1fr)) !important; grid-template-columns: minmax(0, 1fr) !important; gap: 6px !important; overflow: hidden !important; }
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .lad .lr { grid-template-columns: minmax(0, 1fr) !important; grid-template-rows: auto minmax(0, 1fr) !important; min-height: 0; height: 100%; padding: 0 !important; }
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .lad .lr-l { grid-template-columns: repeat(var(--cols), minmax(0, 1fr)) !important; height: 100%; min-height: 0; align-items: stretch; }
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .lad .lc { display: flex !important; flex-direction: column; justify-content: center; align-items: center; gap: 6px !important; position: relative; }
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .lad .lc > div { display: flex; gap: 3px !important; }
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .lad .lc i { width: 24px !important; height: 28px !important; display: grid; place-items: center; }
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .lad .lc i svg, :is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .lad .lc i .fuel { width: 20px !important; height: 20px !important; }
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .lad .lc > span { font-size: 15px !important; font-weight: 700 !important; color: var(--ink) !important; opacity: 1 !important; }
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .lad .lr-h { min-height: 30px !important; }
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .lad .lr-n { font-size: 19px !important; }
:is(.rsm-L1, .rsm-L2, .rsm-L3, .rsm-L4) .desk:not(.ws13on) .lad .pm15 { bottom: 2px; }
/* L2: facts in a fixed column on the left, next price as one large figure */
.rsm-L2 .desk:not(.ws13on) .lad .lr { grid-template-columns: 150px minmax(0, 1fr) !important; grid-template-rows: minmax(0, 1fr) !important; column-gap: 10px !important; }
.rsm-L2 .desk:not(.ws13on) .lad .lr-h { grid-column: 1 !important; grid-row: 1 !important; display: grid !important; grid-template-columns: 24px 1fr; align-content: center; column-gap: 8px; row-gap: 2px; height: 100%; padding: 0 0 0 4px; border-left: 4px solid var(--ink); }
.rsm-L2 .desk:not(.ws13on) .lad .lr-h > * { grid-column: 2; } .rsm-L2 .desk:not(.ws13on) .lad .lr-h > svg, .rsm-L2 .desk:not(.ws13on) .lad .lr-h > .fuel { grid-column: 1; grid-row: 1; width: 22px; height: 22px; }
.rsm-L2 .desk:not(.ws13on) .lad .lr-n { grid-row: 1; grid-column: 2; }
.rsm-L2 .desk:not(.ws13on) .lad .lr-left { grid-row: 3; } .rsm-L2 .desk:not(.ws13on) .lad .lr-up { grid-row: 4; } .rsm-L2 .desk:not(.ws13on) .lad .tk15w { grid-row: 5; }
.rsm-L2 .desk:not(.ws13on) .lad .lr-left, .rsm-L2 .desk:not(.ws13on) .lad .lr-up, .rsm-L2 .desk:not(.ws13on) .lad .lr-n { position: static !important; margin: 0 !important; }
.rsm-L2 .desk:not(.ws13on) .lad .lc > div { flex-direction: column-reverse; }
.rsm-L2 .desk:not(.ws13on) .lad .rsm-nx { grid-column: 1 / -1; grid-row: 2; font-size: 40px; line-height: 1; font-weight: 700; display: flex; align-items: baseline; gap: 6px; }
.rsm-L2 .desk:not(.ws13on) .lad .rsm-nx small { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; color: var(--grey); }
.rsm-L2 .desk:not(.ws13on) .lad .lr-left, .rsm-L2 .desk:not(.ws13on) .lad .lr-up { grid-column: 1 / -1; font-size: 12px !important; justify-self: start; }
.rsm-L2 .desk:not(.ws13on) .lad .lr-sp, .rsm-L2 .desk:not(.ws13on) .lad .lr-x:empty { display: none; }
.rsm-L2 .desk:not(.ws13on) .lad .tk15w { grid-column: 1 / -1; }
.rsm-L2 .desk:not(.ws13on) .lad .lr-l { grid-column: 2 !important; grid-row: 1 !important; }
/* L3: one price axis for all fuels (12 columns, ruler on top); a price's units stand as a tower; coal, oil and garbage end at €8, the four columns beyond are hatched */
.rsm-L3 .desk:not(.ws13on) .rsm-ruler { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 2px; padding: 0 3px; flex: 0 0 26px; font: 700 15px/26px var(--f-n, 'IBM Plex Mono', monospace); text-align: center; border-bottom: 3px solid var(--ink); margin-bottom: 8px; }
.rsm-L3 .desk:not(.ws13on) .lad .lr-l { grid-template-columns: repeat(12, minmax(0, 1fr)) !important; }
.rsm-L3 .desk:not(.ws13on) .lad .lr-l::after { content: ''; grid-column: 9 / 13; background: repeating-linear-gradient(-45deg, transparent 0 7px, #3A3A3E 7px 9px); }
.rsm-L3 .desk:not(.ws13on) .lad .lr[data-r="uranium"] .lr-l::after { display: none; }
.rsm-L3 .desk:not(.ws13on) .lad .lc > div { flex-direction: column-reverse; }
.rsm-L3 .desk:not(.ws13on) .lad .lc > span { display: none !important; }
.rsm-L3 .desk:not(.ws13on) .lad .lc i { width: 32px !important; height: 24px !important; }
/* L4: four reservoirs side by side; cheapest price on top, so buying lowers the fill level; the marker is a red line on the surface */
.rsm-L4 .desk:not(.ws13on) .lad { flex: 1 1 0; min-height: 0; display: grid !important; grid-template-columns: repeat(4, minmax(0, 1fr)) !important; grid-template-rows: minmax(0, 1fr) !important; gap: 12px !important; overflow: hidden !important; }
.rsm-L4 .desk:not(.ws13on) .lad .lr-h { align-self: start !important; display: flex !important; flex-wrap: wrap; align-content: flex-start; row-gap: 4px; min-height: 96px !important; }
.rsm-L4 .desk:not(.ws13on) .lad .lr-sp, .rsm-L4 .desk:not(.ws13on) .lad .lr-x:empty { display: none; }
.rsm-L4 .desk:not(.ws13on) .lad .rsm-nx { flex: 1 0 100%; font-size: 34px; line-height: 1; font-weight: 700; display: flex; align-items: baseline; gap: 6px; }
.rsm-L4 .desk:not(.ws13on) .lad .rsm-nx small { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; color: var(--grey); }
.rsm-L4 .desk:not(.ws13on) .lad .lr-left, .rsm-L4 .desk:not(.ws13on) .lad .lr-up { font-size: 12px !important; }
.rsm-L4 .desk:not(.ws13on) .lad .tk15w { display: none !important; } /* DEC-107: who takes what is told by the top banner only; the reservoirs stay calm */
.rsm-L4 .desk:not(.ws13on) .lad .lr-l { grid-template-columns: minmax(0, 1fr) !important; grid-template-rows: repeat(var(--cols), minmax(0, 1fr)) !important; }
.rsm-L4 .desk:not(.ws13on) .lad .lc { flex-direction: row !important; justify-content: space-between !important; padding: 0 10px !important; }
.rsm-L4 .desk:not(.ws13on) .lad .lc > span { order: -1; }
.rsm-L4 .desk:not(.ws13on) .lad .lr-l, .rsm-L4 .desk:not(.ws13on) .lad .lc { min-height: 0 !important; overflow: hidden; }
.rsm-L4 .desk:not(.ws13on) .lad .lr { align-items: stretch !important; align-content: stretch !important; }
.rsm-L4 .desk:not(.ws13on) .lad .lr-l { align-self: stretch !important; height: auto !important; }
.rsm-L4 .desk:not(.ws13on) .lad .lc { padding-top: 0 !important; padding-bottom: 0 !important; }
.rsm-L4 .desk:not(.ws13on) .lad .lr[data-r="uranium"] .lc i { height: 22px !important; }
.rsm-L4 .desk:not(.ws13on) .lad .lr { overflow: hidden; }
.rsm-L4 .desk:not(.ws13on) .lad .pm15 { left: 0; right: 0; top: -2px; bottom: auto; width: auto; height: 4px; margin: 0; border: 0; background: var(--red, #D7301F); z-index: 2; }
.rsm-fx { position: absolute; inset: 0; z-index: 60; pointer-events: none; overflow: hidden; }
.rsm-fx > * { position: absolute; left: 0; top: 0; }
@property --sx { syntax: '<length>'; inherits: false; initial-value: 0px; } @property --sy { syntax: '<length>'; inherits: false; initial-value: 0px; } @property --sr { syntax: '<length>'; inherits: false; initial-value: 0px; }
.rsm-spot { width: 100%; height: 100%; background: radial-gradient(circle at var(--sx) var(--sy), transparent calc(var(--sr) - 2px), rgba(22,22,22,.62) var(--sr)); }
.rsm-tp { display: flex; align-items: center; gap: 10px; padding: 6px 12px 6px 6px; background: ${PAL.white}; box-shadow: inset 0 0 0 3px ${PAL.ink}; font: 700 18px/1.1 var(--f-d, sans-serif); white-space: nowrap; }
/* H8 (DEC-103): three modules: market top left, rivals right, your plant band along the bottom, where it stood while the rivals bought */
.rsm-h8 .r14-main, .rsm-h8 .ws13 { position: static; }
.rsm-h8 .ws13 { display: block; }
.rsm-h8 .ws13-ln, .rsm-h8 .ws13-pc > .cd16 { display: none; }
.rsm-h8 .ws13-col:not(.ws13-pc) { width: 100%; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.rsm-h8 .ws13-col:not(.ws13-pc) > * { margin: 0; }
.rsm-h8 .ws13-pc { position: absolute; left: 22px; top: 536px; width: 1094px; height: 176px; display: grid !important; grid-template-columns: repeat(3, 1fr); gap: 12px; z-index: 2; }
.rsm-h8 .ws13-pc > .ws13-p { margin: 0; min-width: 0; }
.rsm-h8 .rv-strip { max-height: 446px; overflow: hidden; }
/* H4 (DEC-104/105): while the rivals buy, your mat and plants are a minimal 46 px band (mark, cash, plant chips) so up to five rivals and all four fuel rows are in view; tap a plant to see its full card */
.rsm-h4 .desk:not(.ws13on) { grid-template-rows: 64px 62px minmax(0, 1fr) 46px !important; }
/* DEC-106: the banner of the rival who is buying sits right under the phase rail, in place of the "X buys" heading */
.rsm-h4 .desk:not(.ws13on) > .commit { order: 1; } .rsm-h4 .desk:not(.ws13on) > .dec { order: 2; } .rsm-h4 .desk:not(.ws13on) > .you { order: 3; }
.rsm-h4 .desk:not(.ws13on):has(.commit .wait6) .dec .d-h { display: none; }
/* DEC-107: once the rivals are done, "Your turn" leaves the top and sits at the bottom right beside your mat */
.rsm-h4 .desk:not(.ws13on):has(.commit .brief13) { grid-template-rows: 64px minmax(0, 1fr) 46px !important; }
.rsm-h4 .desk:not(.ws13on):has(.commit .brief13) > * { grid-column: 1 / -1; }
.rsm-h4 .desk:not(.ws13on):has(.commit .brief13) > .d-head { grid-row: 1; }
.rsm-h4 .desk:not(.ws13on):has(.commit .brief13) > .dec { grid-row: 2; }
.rsm-h4 .desk:not(.ws13on):has(.commit .brief13) > .you { grid-row: 3; padding-right: 392px; }
.rsm-h4 .desk:not(.ws13on):has(.commit .brief13) > .commit { grid-row: 3; justify-self: end; width: 380px; height: 46px; min-height: 0; padding: 0; z-index: 2; }
.rsm-h4 .desk:not(.ws13on):has(.commit .brief13) > .commit .brief13 { height: 46px; min-height: 0; width: 100%; font-size: 18px; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you { display: flex; align-items: stretch; gap: 8px; overflow: visible; position: relative; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .mat5 { display: flex; align-items: center; gap: 10px; margin: 0; height: 46px; padding: 0 10px 0 0; flex: 0 0 auto; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .mat-sub { display: none !important; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .mat-mk .mark { width: 46px !important; height: 46px !important; font-size: 46px !important; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .mat-cash { display: flex; gap: 6px; padding: 0 10px; height: 46px; align-items: center; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .mine-r { display: flex !important; gap: 8px; height: 46px; flex: 1 1 auto; align-items: stretch; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .po:not(.rsm-pop) { flex: 0 0 auto; height: 46px; min-height: 0; display: flex; align-items: center; gap: 8px; padding: 0 12px 0 0; overflow: hidden; cursor: pointer; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .po:not(.rsm-pop) .po-top { display: contents; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .po:not(.rsm-pop) .po-top > svg, :is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .po:not(.rsm-pop) .po-t, :is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .po:not(.rsm-pop) .po-sl { display: none !important; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .po:not(.rsm-pop) .po-n { position: static; display: grid; place-items: center; width: 46px; height: 46px; background: var(--bg); color: var(--k); font-size: 22px; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .po:not(.rsm-pop) .po-foot { position: static; display: flex; align-items: center; gap: 6px; border: 0; padding: 0; height: auto; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .po:not(.rsm-pop).empty { width: 96px; justify-content: center; font-size: 12px; padding: 0; cursor: default; }
:is(.rsm-h4 .desk:not(.ws13on), .rsm-h4 .rsm-ghost) .you .po.rsm-pop { position: absolute; bottom: 54px; width: 300px; height: 190px; z-index: 30; box-shadow: 0 0 0 3px ${PAL.ink}, 0 10px 0 rgba(0,0,0,.12); cursor: pointer; }
.rsm-tp small { display: block; font: 600 11px var(--f-t, sans-serif); letter-spacing: .08em; text-transform: uppercase; opacity: .7; }`;
function kit(root) { const k = root.getBoundingClientRect().width / root.offsetWidth || 1, R0 = root.getBoundingClientRect();
  const rel = (el) => { const b = el.getBoundingClientRect(); return { x: (b.left - R0.left) / k, y: (b.top - R0.top) / k, w: b.width / k, h: b.height / k }; };
  let fx = root.querySelector('.rsm-fx'); if (!fx) { fx = root.ownerDocument.createElement('div'); fx.className = 'rsm-fx'; root.appendChild(fx); }
  const mk = (tag, css = {}, html = '') => { const e = root.ownerDocument.createElement(tag); Object.assign(e.style, css); e.innerHTML = html; fx.appendChild(e); return e; };
  return { rel, fx, mk }; }
const MECH = 'cubic-bezier(.7,0,.2,1)', OUT = 'cubic-bezier(.16,1,.3,1)', STEP = 'steps(1, end)';
const A0 = (el, kf, ms) => el.animate(kf, { duration: T(ms), easing: 'cubic-bezier(.16,1,.3,1)' });
const An = (el, kf, ms, o = {}) => el ? el.animate(kf, { easing: MECH, fill: 'backwards', ...o, duration: Math.max(1, T(ms)), delay: T(o.delay || 0) }).finished.catch(() => {}) : Promise.resolve();

/* ---- build-up: the market arrives (rows .lr, units .lc i.av, your desk .you, rivals .rs6-c) ---- */
async function enter({ root, dec, you, strip }, b, my) { await until(() => dec.querySelector('.lr[data-r] .lc'), 1500); await new Promise(r => requestAnimationFrame(r)); if (my !== run) return; const { rel, mk } = kit(root);
  const rows = [...dec.querySelectorAll('.lr[data-r]')], units = (r) => [...r.querySelectorAll('.lc i.av, .lc i.buy')], lad = dec.querySelector('.lad');
  An(dec.querySelector('.d-h'), [{ opacity: 0 }, { opacity: 1 }], 200);
  [...strip.querySelectorAll('.rs6-c')].forEach((c, i) => An(c, [{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }], 300, { delay: 200 + i * 90, easing: OUT }));
  if (b === 'E1') { rows.forEach((r, ri) => { An(r, [{ transform: 'scaleY(0)', transformOrigin: '50% 100%' }, { transform: 'scaleY(1)', transformOrigin: '50% 100%' }], 320, { delay: ri * 100 });
      r.querySelectorAll('.lr-h > *').forEach(x => An(x, [{ opacity: 0 }, { opacity: 1 }], 1, { delay: ri * 100 + 320, easing: STEP }));
      units(r).forEach((u, j) => An(u, [{ transform: 'translateY(-10px)', opacity: 0 }, { transform: 'translateY(2px)', opacity: 1, offset: .7 }, { transform: 'none' }], 200, { delay: 420 + ri * 60 + j * 22 })); });
    return An(you, [{ transform: 'translateY(-18px)', opacity: 0, filter: 'drop-shadow(0 18px 0 rgba(0,0,0,.10))' }, { transform: 'none', opacity: 1, filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' }], 400, { delay: 420 + rows.length * 60 + 300 }); }
  if (b === 'E2') { rows.forEach((r, ri) => { const L = r.querySelector('.lr-l') || r, R = rel(L), d0 = ri * 140, len = 700;
      const bar = mk('i', { width: '3px', height: R.h + 'px', top: R.y + 'px', background: PAL.red });
      An(bar, [{ transform: `translateX(${R.x}px)` }, { transform: `translateX(${R.x + R.w}px)` }], len, { delay: d0, easing: 'linear', fill: 'both' }).then(() => bar.remove());
      r.querySelectorAll('.lr-h > *').forEach(x => An(x, [{ opacity: 0 }, { opacity: 1 }], 1, { delay: d0, easing: STEP }));
      r.querySelectorAll('.lc').forEach(c => { const X = rel(c); An(c, [{ opacity: 0 }, { opacity: 1 }], 1, { delay: d0 + len * Math.max(0, (X.x - R.x) / R.w), easing: STEP }); }); });
    return An(you, [{ opacity: 0 }, { opacity: 1 }], 1, { delay: rows.length * 140 + 700, easing: STEP }); }
  if (b === 'E3') { rows.forEach((r, ri) => { const R = rel(r); units(r).reverse().forEach((u, j) => { const X = rel(u);
      An(u, [{ transform: `translateX(${R.x + R.w + 40 - X.x}px)` }, { transform: 'translateX(-3px)', offset: .85 }, { transform: 'none' }], 560, { delay: ri * 90 + j * 30, easing: OUT }); }); });
    return An(you, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 320, { delay: 1100, easing: OUT }); }
  const after = (ms) => rows.forEach((r, ri) => units(r).forEach((u, j) => An(u, [{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 160, { delay: ms + ri * 50 + j * 10 })));
  if (b === 'E4') { const M = rel(lad), S = Math.min(M.h, 300), sx = M.x + (M.w - S) / 2, sy = M.y + Math.min(M.h, 420) / 2 - S / 2;
    rows.forEach(r => An(r, [{ opacity: 0 }, { opacity: 1 }], 1, { delay: 880, easing: STEP })); An(you, [{ opacity: 0 }, { opacity: 1 }], 1, { delay: 880, easing: STEP });
    const sq = mk('i', { left: sx + 'px', top: sy + 'px', width: S + 'px', height: S + 'px', background: PAL.red });
    await An(sq, [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'scale(1.04) rotate(0)', offset: .8 }, { transform: 'none' }], 380, { fill: 'both' });
    await sleep(160); sq.remove(); if (my !== run) return;
    const vis = rows.filter(r => rel(r).y < 760), n = vis.length || 1;
    const bands = vis.map((r, i) => { const R = rel(r), d = mk('i');
      return An(d, [{ left: sx + 'px', top: sy + i * S / n + 'px', width: S + 'px', height: S / n + 'px', background: PAL.red }, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px', background: PAL.red, offset: .7 }, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px', background: 'rgba(255,255,255,0)' }], 460, { delay: i * 40, fill: 'both' }).then(() => d.remove()); });
    after(60); return Promise.all(bands); }
  if (b === 'E5') { rows.forEach((r, ri) => r.querySelectorAll('.lc').forEach((c, j) => An(c, [{ transform: 'perspective(500px) rotateX(-92deg)', transformOrigin: '50% 100%' }, { transform: 'perspective(500px) rotateX(8deg)', transformOrigin: '50% 100%', offset: .75 }, { transform: 'none', transformOrigin: '50% 100%' }], 340, { delay: ri * 110 + j * 55, easing: 'cubic-bezier(.5,0,.4,1)' })));
    return An(you, [{ transform: 'perspective(800px) rotateX(-80deg)', transformOrigin: '50% 100%' }, { transform: 'none', transformOrigin: '50% 100%' }], 420, { delay: 900 }); }
  if (b === 'E6') { An(you, [{ transform: 'translateY(-700px)' }, { transform: 'none' }], 340, { delay: 480, easing: 'cubic-bezier(.55,0,1,.45)' });
    await An(dec.querySelector('.r14-main'), [{ transform: 'translateY(-760px)' }, { transform: 'none' }], 360, { easing: 'cubic-bezier(.55,0,1,.45)' }); if (my !== run) return;
    An(root, [{ transform: 'translateY(5px)' }, { transform: 'translateY(-2px)' }, { transform: 'none' }], 170, { easing: 'ease-out', fill: 'none' });
    await sleep(460); if (my !== run) return; return An(root, [{ transform: 'translateY(3px)' }, { transform: 'none' }], 140, { easing: 'ease-out', fill: 'none' }); }
  if (b === 'E7') { const all = rows.map((r, ri) => { const us = units(r); if (!us.length) return null; const R = rel(r.querySelector('.lr-l') || r), U0 = rel(us[0]);
      const big = mk('div', { width: U0.w + 'px', height: U0.h + 'px', display: 'grid', placeItems: 'center' }, us[0].innerHTML), cx = R.x + R.w / 2 - U0.w / 2, cy = R.y + R.h / 2 - U0.h / 2;
      us.forEach((u, j) => { const X = rel(u); An(u, [{ transform: `translate(${U0.x - X.x}px, 0) scale(.4)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 300, { delay: ri * 160 + 760 + j * 14, easing: OUT }); });
      return An(big, [{ transform: `translate(${cx}px, ${cy}px) scale(0)` }, { transform: `translate(${cx}px, ${cy}px) scale(3.6)`, offset: .3 }, { transform: `translate(${cx}px, ${cy}px) scale(3.6)`, offset: .55 }, { transform: `translate(${U0.x}px, ${U0.y}px) scale(1)` }], 760, { delay: ri * 160, fill: 'both' }).then(() => big.remove()); });
    An(you, [{ opacity: 0 }, { opacity: 1 }], 300, { delay: rows.length * 160 + 900 }); return Promise.all(all); } }

/* ---- hand-over: "What the rivals took" (ladders) becomes your shop (.ws13) when you press Your turn ---- */
function snap({ root, dec, desk }) { const { rel } = kit(root), main = dec.querySelector('.r14-main'), cards = [...root.querySelectorAll('.rs6-c')], card = cards[cards.length - 1];
  const name = card?.querySelector('.rs6-h > b')?.textContent?.trim(), co = Object.keys(CO_BH).find(k => CO_BH[k].name === name) || 'atom';
  const you = desk.querySelector('.you'), cm = desk.querySelector('.commit');
  const field = [[dec, 'dec'], [you, 'you'], [cm, 'commit']].filter(([e]) => e && e.offsetHeight).map(([e]) => { const cs = getComputedStyle(e); return { el: e.cloneNode(true), r: rel(e), disp: cs.display, cols: cs.gridTemplateColumns, rows: cs.gridTemplateRows }; });
  return { field, main: main && { el: main.cloneNode(true), r: rel(main), cls: desk.className, dcls: dec.className }, you: you && { el: you.cloneNode(true), r: rel(you), cls: desk.className, disp: getComputedStyle(you).display }, card: card && rel(card), co }; }
async function hand({ root, dec, desk, strip, commit, snap: S }, h, my, dir = 1) { const { rel, mk } = kit(root); await Promise.resolve(); if (my !== run) return;
  const ws = dec.querySelector('.ws13'), main = dec.querySelector('.r14-main'), pc = dec.querySelector('.ws13-pc'), lever = dec.querySelector('.rf10-row'), go = commit.querySelector('.btn.go'), me = CO_BH.kohle;
  const keys = [...dec.querySelectorAll('.ps13 button, .rf10')].concat(go ? [go] : []);
  const ghost = () => { if (!S.main) return null; const w = mk('section', { width: S.main.r.w + 'px', height: S.main.r.h + 'px', transform: `translate(${S.main.r.x}px, ${S.main.r.y}px)`, display: 'block', overflow: 'hidden', background: PAL.paper });
    w.className = S.main.cls; w.style.position = 'absolute'; const d = root.ownerDocument.createElement('div'); d.className = S.main.dcls; d.style.display = 'block'; d.appendChild(S.main.el); w.appendChild(d); return w; };
  const C = S.card || { x: 900, y: 200, w: 300, h: 100 };
  if (h === 'H1') { const g = ghost(); An(g, [{ opacity: 1 }, { opacity: 0 }], 400, { easing: 'ease-in-out', fill: 'both' }).then(() => g?.remove());
    An(main, [{ opacity: 0 }, { opacity: 1 }], 400, { easing: 'ease-in-out' }); return An(go, [{ background: PAL.paper3, color: PAL.grey }, {}], 400, { delay: 200, easing: 'ease-in-out' }); }
  if (h === 'H2') { const B = go ? rel(go) : { x: 600, y: 760, h: 60 }, x0 = C.x + 12, y0 = C.y + 12, x1 = B.x + 18, y1 = B.y + B.h / 2 - 11, land = 620;
    const t = mk('i', { width: '22px', height: '22px', background: PAL.ink });
    An(t, [{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 120}px)`, offset: .5 }, { transform: `translate(${x1}px, ${y1}px)`, offset: .88 }, { transform: `translate(${x1}px, ${y1 + 3}px)`, offset: .94 }, { transform: `translate(${x1}px, ${y1}px)` }], land, { fill: 'both' }).then(() => setTimeout(() => t.remove(), T(500)));
    keys.forEach(k => An(k, [{ opacity: .2 }, { opacity: 1 }], 1, { delay: land, easing: STEP })); return An(go, [{ background: PAL.paper3, color: PAL.grey }, {}], 1, { delay: land, easing: STEP }); }
  if (h === 'H3') { An(lever, [{ transform: 'translateY(-60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 360, { easing: OUT });
    An(commit, [{ transform: 'translateY(120px)' }, { transform: 'translateY(-4px)', offset: .78 }, { transform: 'none' }], 480, { delay: 60 });
    return An(pc, [{ transform: 'translateY(420px)', filter: 'drop-shadow(0 26px 0 rgba(0,0,0,.10))' }, { transform: 'translateY(-6px)', filter: 'drop-shadow(0 3px 0 rgba(0,0,0,.14))', offset: .78 }, { transform: 'none', filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' }], 520); }
  if (h === 'H4') { /* DEC-104/107: the whole field below the phase rail turns over on its middle axis in one continuous motion (600 ms) */
    const D0 = rel(desk), F = S.field || [], doc = root.ownerDocument;
    if (!F.length) return;
    const top = Math.min(...F.map(f => f.r.y)), bot = Math.max(...F.map(f => f.r.y + f.r.h)), left = Math.min(...F.map(f => f.r.x)), right = Math.max(...F.map(f => f.r.x + f.r.w));
    const box = doc.createElement('div'); box.className = 'rsm-ghost'; Object.assign(box.style, { position: 'absolute', left: left - D0.x + 'px', top: top - D0.y + 'px', width: right - left + 'px', height: bot - top + 'px', zIndex: 6, pointerEvents: 'none', background: PAL.paper });
    F.forEach(f => { Object.assign(f.el.style, { position: 'absolute', left: f.r.x - left + 'px', top: f.r.y - top + 'px', width: f.r.w + 'px', height: f.r.h + 'px', margin: 0, overflow: 'hidden', gridTemplateColumns: f.cols, gridTemplateRows: f.rows }); f.el.style.setProperty('display', f.disp, 'important'); box.appendChild(f.el); });
    desk.appendChild(box);
    const live = [dec, commit, desk.querySelector(':scope > .you')].filter(x => x && x.offsetHeight); /* dir -1: your shop turns back to the rivals' market (DEC-108) */ live.forEach(x => x.style.visibility = 'hidden');
    await An(box, [{ transform: 'perspective(1800px) rotateX(0)' }, { transform: `perspective(1800px) rotateX(${90 * dir}deg)` }], 300, { easing: 'cubic-bezier(.11,0,.5,0)', fill: 'both' }); box.remove();
    live.forEach(x => x.style.visibility = ''); if (my !== run) return;
    const cy = (top + bot) / 2;
    /* quadratic in, then quadratic out of equal length: the speed at 90° is the same on both sides, so it reads as one turn */
    setTimeout(() => my === run && An(desk, [{ transform: 'none' }, { transform: 'translateY(2px)', offset: .3 }, { transform: 'none' }], 200, { easing: 'ease-out', fill: 'none' }), T(300));
    return Promise.all(live.map(x => { const R = rel(x), org = `50% ${cy - R.y}px`;
      return An(x, [{ transform: `perspective(1800px) rotateX(${-90 * dir}deg)`, transformOrigin: org }, { transform: 'none', transformOrigin: org }], 300, { easing: 'cubic-bezier(.5,1,.89,1)' }); })); }
  if (h === 'H8') { /* market and plant band turn over on the seam between them; the rivals stand still */
    /* the old faces are copies placed inside the real desk, so the game's own styles still lay them out */
    const D0 = rel(desk), doc = root.ownerDocument;
    const face = (o, inDec) => { if (!o) return null; const x = o.r.x - D0.x, y = o.r.y - D0.y; let w;
      if (inDec) { w = doc.createElement('div'); w.className = S.main.dcls; Object.assign(w.style, { display: 'block', padding: 0, gridTemplateColumns: 'none' }); Object.assign(o.el.style, { width: '100%', height: '100%', margin: 0 }); w.appendChild(o.el); } else { w = o.el; w.style.setProperty('display', o.disp, 'important'); }
      Object.assign(w.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: o.r.w + 'px', height: o.r.h + 'px', margin: 0, zIndex: 5, background: PAL.paper, overflow: 'hidden', pointerEvents: 'none' });
      desk.appendChild(w); return w; };
    const gm = face(S.main, true), gy = face(S.you, false), mm = main, band = pc;
    const fold = (g, o, org) => g && An(g, [{ transform: 'perspective(1600px) rotateX(0)', transformOrigin: org }, { transform: `perspective(1600px) rotateX(${org.endsWith('100%') ? 90 : -90}deg)`, transformOrigin: org }], 260, { easing: 'cubic-bezier(.6,0,1,1)', fill: 'both' }).then(() => g.remove());
    [mm, band].forEach(x => x && (x.style.visibility = 'hidden'));
    await Promise.all([fold(gm, S.main, '50% 100%'), fold(gy, S.you, '50% 0%')]); if (my !== run) return;
    [mm, band].forEach(x => x && (x.style.visibility = ''));
    const unfold = (x, org, a) => An(x, [{ transform: `perspective(1600px) rotateX(${a}deg)`, transformOrigin: org }, { transform: `perspective(1600px) rotateX(${-a * .06}deg)`, transformOrigin: org, offset: .8 }, { transform: 'none', transformOrigin: org }], 380, { easing: 'cubic-bezier(0,0,.4,1)' });
    return Promise.all([unfold(mm, '50% 100%', 90), unfold(band, '50% 0%', -90)]); }
  if (h === 'H5') { const cash = strip.querySelector('.rf14-cash') || go, K = cash ? rel(cash) : { x: 1000, y: 600, w: 100, h: 60 }, x0 = C.x + 24, y0 = C.y + 24, x1 = K.x + K.w / 2, y1 = K.y + K.h / 2;
    const d = mk('i', { width: '3200px', height: '3200px', margin: '-1600px 0 0 -1600px', borderRadius: '50%', background: me.col });
    An(main, [{ opacity: 0 }, { opacity: 1 }], 1, { delay: 420, easing: STEP });
    await An(d, [{ transform: `translate(${x0}px, ${y0}px) scale(0)` }, { transform: `translate(${x0}px, ${y0}px) scale(1)` }], 420, { fill: 'both' }); if (my !== run) return d.remove();
    await sleep(140); if (my !== run) return d.remove();
    await An(d, [{ transform: `translate(${x0}px, ${y0}px) scale(1)` }, { transform: `translate(${x1}px, ${y1}px) scale(0)` }], 420, { fill: 'both' }); return d.remove(); }
  if (h === 'H6') { const H = rel(dec.querySelector('.d-h') || main), plate = (co, lbl) => `${coMark(co, 40)}<span><small>${lbl}</small>${CO_BH[co].name}</span>`;
    const box = mk('div', { left: H.x + H.w - 290 + 'px', top: H.y + 'px', width: '280px', height: '56px', overflow: 'hidden' });
    const a = root.ownerDocument.createElement('div'), b = root.ownerDocument.createElement('div'); a.className = b.className = 'rsm-tp'; a.style.position = b.style.position = 'absolute'; a.style.inset = b.style.inset = '0';
    a.innerHTML = plate(S.co, 'Bought last'); b.innerHTML = plate('kohle', 'Your turn'); box.append(a, b);
    An(a, [{ transform: 'none' }, { transform: 'translateX(110%)' }], 400, { fill: 'forwards' }); An(b, [{ transform: 'translateX(-110%)' }, { transform: 'none' }], 400, { delay: 80 });
    keys.forEach((k, i) => An(k, [{ opacity: .15 }, { opacity: 1 }], 1, { delay: 620 + i * 90, easing: STEP }));
    await sleep(620 + keys.length * 90 + 900); return box.remove(); }
  if (h === 'H7') { const t = rel(pc || ws || main), sp = mk('i', {}); sp.className = 'rsm-spot';
    const cx = C.x + C.w / 2 + 'px', cy = C.y + C.h / 2 + 'px', tx = t.x + t.w / 2 + 'px', ty = t.y + t.h / 2 + 'px';
    await An(sp, [{ '--sx': cx, '--sy': cy, '--sr': '80px', opacity: 0 }, { '--sx': cx, '--sy': cy, '--sr': '80px', opacity: 1, offset: .2 }, { '--sx': tx, '--sy': ty, '--sr': '160px', opacity: 1, offset: .75 }, { '--sx': tx, '--sy': ty, '--sr': '1400px', opacity: 1 }], 1200, { fill: 'both', easing: 'ease-in-out' });
    await An(sp, [{ opacity: 1 }, { opacity: 0 }], 200, { fill: 'both' }); return sp.remove(); } }
