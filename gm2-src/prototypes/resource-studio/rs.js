/* Resource Market Studio: one live table, four independent questions (layout, buying, cost preview, storage).
   Real data: the engine's German price ladder and plant table, the game's fuel objects, plant posters and company marks.
   The rules are the game's: buy at the cheapest price left, store up to twice a plant's need, never past your cash. */
import { ENGINE as E } from '../../studio/play.js';
import { poster } from '../../bauhaus/r15/screen.js';
import { fuel, coMark, PAL, RES_BH, CO_BH } from '../../bauhaus/r15/tokens.js';

const $ = (s, r = document) => r.querySelector(s);
const RS = ['coal', 'oil', 'garbage', 'uranium'];
const PR = E.PRICES; const LEN = (r) => PR[r].length;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* the table: round 4, three rivals have bought, your turn */
const MKT = { coal: 15, oil: 11, garbage: 5, uranium: 2 };
const CASH = 46;
const MINE = [{ n: 5, have: { oil: 1 } }, { n: 8, have: { coal: 2 } }, { n: 23, have: {} }];
const RIVALS = [{ co: 'atom', got: { uranium: 1 }, paid: 14 }, { co: 'petro', got: { oil: 4 }, paid: 11 }, { co: 'eco', got: {}, paid: 0 }];

const Q = [
  { id: 'layout', t: 'Layout', ask: 'How is the phase laid out?', o: [
    ['A', 'Ladders (today)', 'Four price ladders, one per fuel, across the desk; your plants below; the rivals who bought before you in a column on the right. Reads like a scale; every unit has its own price slot. Refs: DEC-059, DEC-060, P-M24.'],
    ['B', 'Board track', 'The printed market of the board game: one column per price (1 € to 8 €), each holding three coal, three oil and three garbage, uranium on its own row of 12 below. Prices for all fuels line up vertically, so "what does 3 € buy" is one look. Most object-like; densest. Refs: REF-001 (the plate as object), P7.'],
    ['C', 'Plants first', 'Your plants are the hero, big across the top; the market shrinks to one quiet price strip per fuel. The question the player actually has, "what do my plants still need", comes first; the market is only the price list. Refs: P2, P6, DEC-032 (own storage arranged first).'],
    ['D', 'Shop counter', 'One counter row per fuel: the object, how many are left, the next price, a −/+ and the subtotal. Units go into your plants by themselves (cheapest fit). Fewest taps, least to read, least like the board game. In this layout the counter is the buying mechanic (question 2 then only changes the plants).'],
  ] },
  { id: 'buy', t: 'Buying', ask: 'How do you take a unit?', o: [
    ['M1', '−/+ on each plant (today)', 'Each plant card carries a −/+ per fuel it burns, with the next unit\'s price on the +. Precise, all at the hand, but the market is only watched, never touched. Refs: DEC-047, DEC-062, P-I22.'],
    ['M2', 'Tap the market', 'Tap any unit of a fuel in the market: the cheapest one lifts out and flies to the plant that needs it most. Tap a new unit on a plant to send it back. The market becomes the control. Refs: P-I12 (lift from the slot), REF-011, P-I03.'],
    ['M3', 'Fill per plant', 'One key per plant: "Fill for the next power" buys exactly what it needs for one run at today\'s prices (hybrids take the cheaper fuel); − takes a unit back. One tap for the common case. Refs: DEC-032 ("buy fuel for one round" starts each round), P2.'],
    ['M4', 'Drag to a plant', 'Pick a unit up from the market and drop it on a plant; plants that can take it light, the others dim. Most physical; slower for many units, and needs a clear drop target on iPad. Refs: P-I01 (Magnetic Lock), P-I17, REF-011.'],
  ] },
  { id: 'cost', t: 'Cost preview', ask: 'Where do you see what you will pay?', o: [
    ['P1', 'On the key', 'Only the confirm key changes: "Buy for €19". Calm; the breakdown is not on screen. Refs: P6 (show the result).'],
    ['P2', 'Marked in the market', 'The units you are about to take lift out of their slots and wear an ink outline, the row shows "−€10", so the cost is read where it comes from. Refs: P3 (preview before commit), P-I02, P-M24.'],
    ['P3', 'Receipt', 'A small receipt beside the cash plate: one line per fuel with its unit prices, the total, and what is left after. Most explicit, takes a panel. Refs: P6 (breakdown at hand), REF-206.'],
  ] },
  { id: 'store', t: 'Storage', ask: 'How does a plant show its fuel?', o: [
    ['S1', 'Squares (today)', 'A row of square slots under the card, one per unit it can hold; new units have a dashed edge until you confirm. Refs: DEC-032, DEC-047.'],
    ['S2', 'Fuel objects', 'A recessed compartment under the card where the units lie as objects (briquettes, barrels, bales, rods), stacked two high like the game pieces; the burn line marks one run. Refs: P7 (information as relief), REF-011, F3 material fidelity.'],
    ['S3', 'Gauge', 'One bar per plant filling to its capacity, with a notch at one run: "enough for 1 run / 2 runs". Most abstract; reads at a glance, loses the single unit. Refs: LS10 (figure and bar as one value), P-M27.'],
  ] },
  { id: 'build', t: 'Build-up', motion: true, ask: 'How does the market arrive when the phase opens?', o: [
    ['E0', 'Pull open, drop in (today)', 'The desk pulls open sideways over 0.9 s, then every unit drops into its slot with a squash, row by row. Reads as a UI panel being unrolled, and the squash makes ceramic-weight pieces look rubbery. Refs: DEC-059.'],
    ['E1', 'Construction', 'The market is built like an object: each ladder rises from its baseline as a solid plinth and lands with a hard stop, then the units are set into their slots from the cheapest price up, each with a 2 px knock. Your plants come last, already standing. Mechanical, on the 400 ms beat. Refs: P-M02, P-M12, P16, DEC-005.'],
    ['E2', 'Print run', 'A red pointer runs along each ladder and prints the scale as it passes: price numerals and units appear exactly under it, no easing, no fade. Flat, typographic, poster-like, the quickest to read. Refs: P-M24 (the pointer prints its scale), P-M10, REF-032 L05.'],
    ['E3', 'Delivery', 'The market fills the way the rules fill it: units travel in from the supply at the right edge and come to rest from the most expensive slot toward the cheapest; slots already bought stay empty. The motion explains the price rule. Refs: F1 (form follows function), P-M09, P-M21.'],
    ['E4', 'Bold · The square divides', 'The Resources sign itself, a red square, slams into the middle of the desk, holds a beat, then splits into four bands that slide apart and become the four ladders; the units drop in after. The phase sign carries over into the screen. Refs: P-M06 (hero carries over), P-M29 (phase glyph), REF-201 poster, DEC-005.'],
    ['E5', 'Bold · Cascade', 'Every price column is a tile that tips up from flat, one after another from the cheapest to the dearest, row after row, like a run of dominoes standing up. One wave across the whole market. Refs: P-M07 tile verbs, P-M12 overlapping stagger, REF-009.'],
    ['E6', 'Bold · Dead weight', 'The whole market falls in as one solid slab and lands with a single heavy impact: the table gives a 5 px knock, once. Then your plant tray lands the same way, lighter. Nothing else moves. Maximum mass, minimum motion. Refs: P16 weight, DEC-009 (stamp shake kept), P9.'],
    ['E7', 'Bold · From one to many', 'Each fuel enters as one giant object (a briquette, a barrel, a bale, a rod) filling its row; it shrinks into the first free slot and the units spread out from it into every price slot. The market is literally the fuel, counted out. Refs: P-M09 (assemble from the counted things), F2 geometric reduction, REF-012.'],
  ] },
  { id: 'hand', t: 'Hand-over', motion: true, ask: 'How does the turn pass from a rival buying to you?', o: [
    ['H0', 'Wipe and rise (today)', 'A line in your colour wipes along the top of your plants, your controls rise out of a clipped slot and the keys unroll. Masks and wipes read as web UI, not as a game object. Refs: DEC-060.'],
    ['H1', 'Light handed over', 'Nothing moves. The rival\'s row goes back to paper as your desk lights: its ground turns from grey to white, your controls come on in place, the Buy key turns red. One constant amount of light, passed on in 400 ms. Refs: P-M23, P11 (light is the reward), P17.'],
    ['H2', 'Turn token', 'One ink square, the turn token, leaves the rival\'s row, travels in a single arc to your Buy key and lands with a small knock; only then do your controls and the key switch on. Cause before effect, one hero object. Refs: P-M06 (hero carries over), P-M01, P-I23.'],
    ['H3', 'Tray slides in', 'While rivals buy, your plants stand lowered on a solid tray below the market. On your turn the tray slides up with mass, a slight overshoot and a crisp contact shadow; the market never moves. Physical, heavier than a clip mask. Refs: P16, P-M13, P9.'],
    ['H4', 'Bold · The desk turns over', 'Your tray is a two-sided panel. While a rival buys, its face shows their colour, their mark and what they do; on your turn the panel turns over on its axis like a mechanical sign and your side, with your controls, comes round. Refs: P-M26, REF-009 turn verb, F6 mechanical honesty.'],
    ['H5', 'Bold · Iris in your colour', 'A disc in your company colour opens from the rival\'s mark until it covers the table, holds, then closes onto your cash plate; behind it the desk has become yours. One poster-sized geometric gesture per turn. Refs: P-M30 (iris), P-M11, REF-201, REF-017 #7.'],
    ['H6', 'Bold · The marks change seats', 'The desk carries a turn plate with the company at work. The rival\'s mark slides out of it as yours slides in on the 400 ms beat, holds, and then your controls switch on one by one like a row of switches. Refs: P-M07 swap, DEC-015, P-I25, P-I23.'],
    ['H7', 'Bold · The spotlight moves', 'The table dims; a pool of light rests on the rival who buys, then travels across the table to your plants and widens until the desk is lit and the room comes back. Light marks whose turn it is, nothing else. Refs: P10, P11, P-M23, DEC-039 light pool, F5 light as a functional material.'],
  ] },
];
const DEF = { layout: 'A', buy: 'M1', cost: 'P2', store: 'S1', build: 'E1', hand: 'H1' }; /* DEC-101: A, M1, P2, S1 picked */
let cfg = { ...DEF, ...JSON.parse(localStorage.getItem('gm2-rs-view') || '{}') };
let picks = JSON.parse(localStorage.getItem('gm2-rs-picks') || '{}');
let qi = 0;

/* ---- the purchase model ---- */
let cart; const reset = () => { cart = Object.fromEntries(MINE.map(p => [p.n, {}])); };
reset();
const burns = (n) => { const t = E.PLANTS[n].type; return t === 'hybrid' ? ['coal', 'oil'] : RS.includes(t) ? [t] : []; };
const cap = (n) => E.PLANTS[n].store ?? E.PLANTS[n].need * 2;
const held = (p) => RS.reduce((a, r) => a + (p.have[r] || 0) + (cart[p.n][r] || 0), 0);
const taken = (r) => MINE.reduce((a, p) => a + (cart[p.n][r] || 0), 0);
const slot0 = (r) => LEN(r) - MKT[r]; /* index of the cheapest unit left */
const priceOf = (r, k) => PR[r][slot0(r) + k]; /* the k-th unit you take */
const costR = (r) => Array.from({ length: taken(r) }, (_, k) => priceOf(r, k)).reduce((a, b) => a + b, 0);
const total = () => RS.reduce((a, r) => a + costR(r), 0);
const nextPrice = (r) => taken(r) < MKT[r] ? priceOf(r, taken(r)) : null;
function why(n, r) { const p = MINE.find(x => x.n === n);
  if (!burns(n).includes(r)) return `Plant ${n} does not burn ${RES_BH[r].name.toLowerCase()}`;
  if (held(p) >= cap(n)) return `Plant ${n} is full (${cap(n)} units)`;
  if (taken(r) >= MKT[r]) return `No ${RES_BH[r].name.toLowerCase()} left in the market`;
  if (total() + nextPrice(r) > CASH) return `Not enough cash: the next ${RES_BH[r].name.toLowerCase()} costs €${nextPrice(r)}`;
  return ''; }
let last = null; /* the unit that just arrived, for the flight */
function add(n, r, from) { const w = why(n, r); if (w) return refuse(w); cart[n][r] = (cart[n][r] || 0) + 1; last = { n, r, from }; draw(); }
function sub(n, r) { if (!cart[n][r]) return; cart[n][r]--; draw(); }
const neediest = (r) => MINE.filter(p => !why(p.n, r)).sort((a, b) => held(a) / cap(a.n) - held(b) / cap(b.n))[0];
function take(r, from) { const p = neediest(r); if (!p) { const any = MINE.find(x => burns(x.n).includes(r)); return refuse(any ? why(any.n, r) : `None of your plants burns ${RES_BH[r].name.toLowerCase()}`); } add(p.n, r, from); }
function fill(n) { const p = MINE.find(x => x.n === n); let guard = 12;
  while (held(p) < E.PLANTS[n].need && guard--) { const opts = burns(n).filter(r => !why(n, r)).sort((a, b) => nextPrice(a) - nextPrice(b)); if (!opts.length) break; cart[n][opts[0]] = (cart[n][opts[0]] || 0) + 1; }
  if (held(p) < E.PLANTS[n].need) refuse(`Plant ${n}: ${why(n, burns(n)[0]) || 'cannot fill'}`); else draw(); }
const fillCost = (n) => { const p = MINE.find(x => x.n === n); const t = Object.fromEntries(RS.map(r => [r, taken(r)])); let c = 0, k = held(p);
  while (k < E.PLANTS[n].need) { const r = burns(n).filter(r => t[r] < MKT[r]).sort((a, b) => PR[a][slot0(a) + t[a]] - PR[b][slot0(b) + t[b]])[0]; if (!r) return null; c += PR[r][slot0(r) + t[r]]; t[r]++; k++; } return c; };
let msg = '';
function refuse(w) { msg = w; draw(); const m = $('.rs-msg'); m?.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: reduced ? 1 : 180 }); }

/* ---- pieces ---- */
const eur = (v) => `<span class="e5">€</span>${v}`;
function marketUnits(r, size) { /* every slot of the ladder: gone (bought before you), yours (in your cart) or free */
  const s0 = slot0(r), t = taken(r); return PR[r].map((pr, i) => ({ i, pr, st: i < s0 ? 'gone' : i < s0 + t ? 'mine' : 'free' })); }
const unitCell = (r, u, size) => `<i class="u ${u.st}" data-r="${r}" data-i="${u.i}" ${cfg.buy === 'M4' && u.st === 'free' ? 'draggable="false"' : ''}>${u.st === 'gone' ? '' : fuel(r, size)}</i>`;
const markP2 = () => cfg.cost === 'P2';
function ladder(r) { const us = marketUnits(r); const groups = []; us.forEach(u => { const g = groups[groups.length - 1]; if (g && g.pr === u.pr) g.u.push(u); else groups.push({ pr: u.pr, u: [u] }); });
  const c = costR(r);
  return `<div class="ld" data-r="${r}"><div class="ld-k">${fuel(r, 22)}<b>${RES_BH[r].name}</b><span class="ld-n">${MKT[r] - taken(r)} left</span>${markP2() && c ? `<span class="ld-c">−${eur(c)}</span>` : ''}</div>
    <div class="ld-g">${groups.map(g => `<div class="ld-p"><div class="ld-u">${g.u.map(u => unitCell(r, u, 18)).join('')}</div><span class="num">${g.pr}</span></div>`).join('')}</div></div>`; }
function track() { const cols = [1, 2, 3, 4, 5, 6, 7, 8];
  const cell = (r, pr) => marketUnits(r).filter(u => u.pr === pr).map(u => unitCell(r, u, 16)).join('');
  const ur = marketUnits('uranium');
  return `<div class="tk"><div class="tk-g">${cols.map(pr => `<div class="tk-c"><b class="num">${pr}</b>${['coal', 'oil', 'garbage'].map(r => `<div class="tk-s" data-r="${r}">${cell(r, pr)}</div>`).join('')}</div>`).join('')}</div>
    <div class="tk-ur">${ur.map(u => `<div class="tk-uc"><b class="num">${u.pr}</b>${unitCell('uranium', u, 18)}</div>`).join('')}</div>
    ${markP2() ? `<div class="tk-sum">${RS.filter(r => costR(r)).map(r => `<span>${fuel(r, 16)}−${eur(costR(r))}</span>`).join('') || '<span class="q">Nothing taken yet</span>'}</div>` : ''}</div>`; }
function strip(r) { const us = marketUnits(r).filter(u => u.st !== 'gone').slice(0, 9);
  return `<div class="sp" data-r="${r}">${fuel(r, 20)}<b>${RES_BH[r].name}</b><span class="sp-n">${MKT[r] - taken(r)} left</span><span class="sp-p">${us.map(u => `<i class="u ${u.st}" data-r="${r}" data-i="${u.i}">${fuel(r, 14)}<em class="num">${u.pr}</em></i>`).join('')}</span>${markP2() && costR(r) ? `<span class="ld-c">−${eur(costR(r))}</span>` : ''}</div>`; }
function counter(r) { const np = nextPrice(r);
  return `<div class="ct" data-r="${r}">${fuel(r, 40)}<div class="ct-t"><b>${RES_BH[r].name}</b><span>${MKT[r] - taken(r)} left · next ${np == null ? '—' : eur(np)}</span></div>
    <div class="ct-q"><button class="k ct-m" data-r="${r}" aria-label="One ${RES_BH[r].name} less" ${taken(r) ? '' : 'disabled'}>−</button><b class="num">${taken(r)}</b><button class="k ct-p" data-r="${r}" aria-label="One ${RES_BH[r].name} more">+</button></div>
    <span class="ct-s num">${costR(r) ? eur(costR(r)) : ''}</span></div>`; }

function storage(p) { const n = p.n, c = cap(n); const units = [];
  for (const r of RS) { for (let i = 0; i < (p.have[r] || 0); i++) units.push({ r, nw: false }); for (let i = 0; i < (cart[n][r] || 0); i++) units.push({ r, nw: true }); }
  const back = cfg.buy !== 'M1' && cfg.layout !== 'D';
  const u = (x, k, size) => x ? `<i class="on${x.nw ? ' nw' : ''}" data-u="${x.r}" ${x.nw && back ? `data-back="${x.r}" role="button" aria-label="Send ${x.r} back"` : ''} data-k="${k}">${fuel(x.r, size)}</i>` : '<i></i>';
  if (!c) return '<div class="st st-free">Burns nothing</div>';
  if (cfg.store === 'S1') return `<div class="st st1">${Array.from({ length: c }, (_, k) => u(units[k], k, 18)).join('')}</div>`;
  if (cfg.store === 'S2') { const need = E.PLANTS[n].need;
    return `<div class="st st2" style="--need:${need};--cap:${c}">${Array.from({ length: c }, (_, k) => u(units[k], k, 26)).join('')}<span class="st2-l" aria-hidden="true"></span></div>`; }
  const runs = Math.floor(units.length / E.PLANTS[n].need), nn = units.filter(x => x.nw).length;
  return `<div class="st st3"><div class="st3-b" style="--h:${(units.length - nn) / c};--n:${nn / c};--need:${E.PLANTS[n].need / c}"><i></i><i class="nw"></i><span></span></div><span class="st3-t num">${units.length}/${c} · ${runs ? `enough for ${runs} run${runs > 1 ? 's' : ''}` : 'not enough to run'}</span></div>`; }
let turn = 'me', actR = -1;
function controls(p) { const n = p.n; if (turn !== 'me' || cfg.layout === 'D' || !burns(n).length) return '';
  if (cfg.buy === 'M1') return `<div class="pc">${burns(n).map(r => `<span class="pc-f">${fuel(r, 18)}<button class="k pc-m" data-n="${n}" data-r="${r}" aria-label="One ${r} less" ${cart[n][r] ? '' : 'disabled'}>−</button><b class="num">${cart[n][r] || 0}</b><button class="k pc-p" data-n="${n}" data-r="${r}" aria-label="One ${r} more">+${nextPrice(r) != null ? `<small>${eur(nextPrice(r))}</small>` : ''}</button></span>`).join('')}</div>`;
  if (cfg.buy === 'M3') { const fc = fillCost(n), full = held(p) >= E.PLANTS[n].need;
    return `<div class="pc"><button class="k pc-fill" data-n="${n}" ${full ? 'disabled' : ''}>${full ? 'Ready to run' : `Fill for one run${fc != null ? ` · ${eur(fc)}` : ''}`}</button><button class="k pc-x" data-n="${n}" aria-label="Take one back" ${RS.some(r => cart[n][r]) ? '' : 'disabled'}>−</button></div>`; }
  return `<div class="pc pc-h">${cfg.buy === 'M2' ? 'Tap a unit in the market' : 'Drop units here'}</div>`; }
const plate = (co, txt) => `<div class="tp" style="--c:${CO_BH[co].col}">${coMark(co, 56)}<span><span class="lbl">${txt}</span><b>${CO_BH[co].name}</b></span></div>`;
function plant(p, big) { return `<div class="pl17${big ? ' big' : ''}" data-n="${p.n}">${poster(E, p.n, { slots: false, size: big ? 'md' : 'sm' })}${storage(p)}${controls(p)}</div>`; }

function receipt() { const lines = RS.filter(r => taken(r)).map(r => `<li>${fuel(r, 16)}<span>${taken(r)} × ${RES_BH[r].name.toLowerCase()}</span><em class="num">${Array.from({ length: taken(r) }, (_, k) => priceOf(r, k)).join(' + ')}</em><b class="num">${eur(costR(r))}</b></li>`).join('');
  return `<div class="rc"><span class="lbl">Receipt</span><ul>${lines || '<li class="q">Nothing in it yet</li>'}</ul><div class="rc-t"><span>Total</span><b class="num">${eur(total())}</b></div><div class="rc-a"><span>Cash after</span><b class="num">${eur(CASH - total())}</b></div></div>`; }
function rivals() { return `<aside class="rv"><span class="lbl">Bought before you</span>${RIVALS.map((x, i) => `<div class="rv-r${i === actR ? ' act' : ''}" style="--c:${CO_BH[x.co].col}">${coMark(x.co, 30)}<b>${CO_BH[x.co].name}</b><span>${RS.filter(r => x.got[r]).map(r => `${x.got[r]}${fuel(r, 14)}`).join(' ') || 'nothing'}</span><em class="num">${x.paid ? eur(x.paid) : ''}</em></div>`).join('')}</aside>`; }
function desk() { const t = total();
  if (turn !== 'me') { const x = RIVALS[actR]; return `<div class="dk"><div class="dk-cash"><span class="lbl">Cash</span><b class="num">${eur(CASH)}</b></div><p class="rs-msg"></p><div class="dk-k"><button class="k ghost" disabled>Reset</button><button class="k go" disabled>${CO_BH[x.co].name} is buying</button></div></div>`; }
  return `<div class="dk"><div class="dk-cash"><span class="lbl">Cash</span><b class="num">${eur(CASH - (cfg.cost === 'P1' ? 0 : t))}</b>${cfg.cost !== 'P1' && t ? `<small class="num">${eur(CASH)} − ${eur(t)}</small>` : ''}</div>
    ${cfg.cost === 'P3' ? receipt() : ''}<p class="rs-msg" role="status">${msg}</p>
    <div class="dk-k"><button class="k ghost rs-reset" ${t ? '' : 'disabled'}>Reset</button><button class="k go rs-ok">${t ? `Buy for ${eur(t)}` : 'Buy nothing'}</button></div></div>`; }

/* ---- layouts ---- */
const HEAD = `<div class="ph"><span class="ph-r num">04</span><span class="ph-k"><i></i>Resources</span><h2>Fuel for the next power</h2></div>`;
function layout() { const L = cfg.layout;
  const extra = (cfg.hand === 'H6' ? `<div class="tpw">${turn === 'me' ? plate('kohle', 'Your turn') : plate(RIVALS[actR].co, 'Buying now')}</div>` : '')
    + (turn !== 'me' && cfg.hand === 'H4' ? `<div class="rvface" style="--c:${CO_BH[RIVALS[actR].co].col};--k:${CO_BH[RIVALS[actR].co].ink}">${coMark(RIVALS[actR].co, 64)}<b>${CO_BH[RIVALS[actR].co].name} is buying</b><span>Your plants wait on the other side</span></div>` : '');
  const h = layout0(L); return h.slice(0, -'</div>'.length) + extra + '</div>'; }
function layout0(L) {
  if (L === 'A') return `<div class="L LA">${HEAD}<div class="LA-m">${RS.map(ladder).join('')}</div><div class="LA-p">${MINE.map(p => plant(p)).join('')}</div>${rivals()}${desk()}</div>`;
  if (L === 'B') return `<div class="L LB">${HEAD}${track()}<div class="LB-p">${MINE.map(p => plant(p)).join('')}</div>${rivals()}${desk()}</div>`;
  if (L === 'C') return `<div class="L LC">${HEAD}<div class="LC-p">${MINE.map(p => plant(p, true)).join('')}</div><div class="LC-m">${RS.map(strip).join('')}</div>${rivals()}${desk()}</div>`;
  return `<div class="L LD">${HEAD}<div class="LD-m">${RS.map(counter).join('')}</div><div class="LD-p">${MINE.map(p => plant(p)).join('')}</div>${rivals()}${desk()}</div>`; }

/* ---- drawing, flights, wiring ---- */
const stage = $('#stage');
function draw() { const from = last?.from; stage.dataset.buy = cfg.layout === 'D' ? '' : cfg.buy; stage.dataset.cost = cfg.cost; stage.dataset.hand = cfg.hand; stage.classList.toggle('rival', turn !== 'me'); stage.innerHTML = layout(); wire(); fit(); { const f = stage.querySelector('.rvface'), t = stage.querySelector(TRAY); if (f && t) { const R = rel(t); Object.assign(f.style, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: Math.max(R.h, 150) + 'px' }); } }
  if (last && from && !reduced) { const pl = [...stage.querySelectorAll(`.pl17[data-n="${last.n}"] .nw[data-u="${last.r}"]`)].pop() || stage.querySelector(`.pl17[data-n="${last.n}"] .st`);
    if (pl) fly(from, pl, last.r); }
  last = null; }
function fly(from, to, r) { const s = scale(); const a = stage.getBoundingClientRect(), b = to.getBoundingClientRect();
  const g = document.createElement('div'); g.className = 'fly'; g.innerHTML = fuel(r, 22); stage.appendChild(g);
  const x0 = (from.left - a.left) / s, y0 = (from.top - a.top) / s, x1 = (b.left - a.left) / s, y1 = (b.top - a.top) / s;
  to.style.visibility = 'hidden';
  g.animate([{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 60}px) scale(1.15)`, offset: .5 }, { transform: `translate(${x1}px, ${y1}px)` }], { duration: T(420) || 1, easing: 'cubic-bezier(.3,0,.3,1)' })
    .finished.then(() => { g.remove(); to.style.visibility = ''; to.animate([{ transform: 'translateY(-4px)' }, { transform: 'none' }], { duration: T(160) || 1, easing: 'cubic-bezier(.2,.8,.2,1.2)' }); }); }
function wire() { const on = (s, f) => stage.querySelectorAll(s).forEach(b => b.addEventListener('click', (e) => { msg = ''; f(b, e); }));
  on('.pc-p', b => add(+b.dataset.n, b.dataset.r, b.getBoundingClientRect())); on('.pc-m', b => sub(+b.dataset.n, b.dataset.r));
  on('.pc-fill', b => fill(+b.dataset.n)); on('.pc-x', b => { const n = +b.dataset.n; const r = RS.slice().reverse().find(r => cart[n][r]); if (r) sub(n, r); });
  on('.ct-p', b => take(b.dataset.r, b.getBoundingClientRect())); on('.ct-m', b => { const r = b.dataset.r; const p = MINE.slice().reverse().find(p => cart[p.n][r]); if (p) sub(p.n, r); });
  on('[data-back]', b => { const n = +b.closest('.pl17').dataset.n; sub(n, b.dataset.back); });
  on('.rs-reset', () => { reset(); draw(); });
  on('.rs-ok', b => { b.animate([{ boxShadow: '0 0 0 0 var(--ink)' }, { boxShadow: '0 0 0 6px transparent' }], { duration: 380 }); msg = total() ? `Bought for €${total()}. (Studio: Reset to try again.)` : 'You buy nothing this round.'; setTimeout(draw, 400); });
  if (cfg.buy === 'M2' && cfg.layout !== 'D') on('.u.free, .u.mine', b => take(b.dataset.r, b.getBoundingClientRect()));
  if (cfg.buy === 'M4' && cfg.layout !== 'D') stage.querySelectorAll('.u.free').forEach(u => u.addEventListener('pointerdown', (e) => drag(e, u))); }
function drag(e, u) { e.preventDefault(); const r = u.dataset.r, s = scale(), a = stage.getBoundingClientRect(); msg = '';
  const g = document.createElement('div'); g.className = 'fly drag'; g.innerHTML = fuel(r, 26); stage.appendChild(g);
  const pos = (ev) => { g.style.transform = `translate(${(ev.clientX - a.left) / s - 13}px, ${(ev.clientY - a.top) / s - 13}px) scale(1.2)`; }; pos(e);
  stage.querySelectorAll('.pl17').forEach(p => p.classList.toggle(why(+p.dataset.n, r) ? 'no' : 'ok', true));
  const hit = (ev) => document.elementsFromPoint(ev.clientX, ev.clientY).find(x => x.classList?.contains('pl17'));
  const mv = (ev) => { pos(ev); stage.querySelectorAll('.pl17').forEach(p => p.classList.toggle('over', p === hit(ev))); };
  const up = (ev) => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); const p = hit(ev); g.remove();
    stage.querySelectorAll('.pl17').forEach(x => x.classList.remove('ok', 'no', 'over')); if (p) add(+p.dataset.n, r, null); else draw(); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); }

/* ---- studio chrome: questions, notes, picks ---- */
const save = () => { localStorage.setItem('gm2-rs-view', JSON.stringify(cfg)); localStorage.setItem('gm2-rs-picks', JSON.stringify(picks)); };
function chrome() { const q = Q[qi];
  $('#qs').innerHTML = Q.map((x, i) => `<button class="rs-qb" aria-pressed="${i === qi}" data-i="${i}"><span class="num">${i + 1}</span>${x.t}<small>${picks[x.id] ? `Picked ${picks[x.id]}` : 'Not picked'}</small></button>`).join('');
  const cur = q.o.find(o => o[0] === cfg[q.id]);
  $('#note').innerHTML = `<b class="rs-ask">${q.ask}</b><div class="rs-opts" role="radiogroup" aria-label="${q.t}">${q.o.map(o => `<button role="radio" aria-checked="${o[0] === cfg[q.id]}" data-o="${o[0]}"><span class="num">${o[0]}</span>${o[1]}${picks[q.id] === o[0] ? '<i>Picked</i>' : ''}</button>`).join('')}</div>
    <p>${cur[2]}</p><div class="rs-act"><button class="k go rs-pk">${picks[q.id] === cur[0] ? `${cur[0]} is your pick` : `Pick ${cur[0]} · ${cur[1]}`}</button>${q.motion ? '<button class="k ghost rs-rp">Replay</button>' : ''}<span class="rs-dim">${q.id === 'buy' && cfg.layout === 'D' ? 'Layout D uses its own counter; the buying options apply to A, B and C.' : ''}</span></div>`;
  $('#picks').innerHTML = `<span class="lbl">Your picks</span><b>${Q.map(x => `${x.t} ${picks[x.id] || '—'}`).join(' · ')}</b><button class="k ghost rs-copy">Copy picks</button>
    <label class="rs-sp"><span class="lbl">Animation speed</span><input type="range" min="0.1" max="2" step="0.05" value="${(1 / K).toFixed(2)}" aria-label="Animation speed"><b class="num">${(1 / K).toFixed(2)}×</b><button class="k ghost rs-sp1">1×</button></label>`;
  const sp = $('.rs-sp input'), spOut = $('.rs-sp b'); const setK = (v) => { K = 1 / v; localStorage.setItem('gm2-rs-speed', v); spOut.textContent = (+v).toFixed(2) + '×'; };
  sp.oninput = () => setK(+sp.value); $('.rs-sp1').onclick = () => { sp.value = 1; setK(1); };
  $('#qs').querySelectorAll('.rs-qb').forEach(b => b.onclick = () => { qi = +b.dataset.i; chrome(); if (Q[qi].motion) play(Q[qi].id); });
  $('#note').querySelectorAll('[data-o]').forEach(b => b.onclick = () => { cfg[q.id] = b.dataset.o; msg = ''; save(); chrome(); q.motion ? play(q.id) : draw(); });
  $('.rs-rp')?.addEventListener('click', () => play(q.id));
  $('.rs-pk').onclick = () => { picks[q.id] = cfg[q.id]; save(); if (qi < Q.length - 1) qi++; chrome(); };
  $('.rs-copy').onclick = () => { const t = 'Resource market studio picks: ' + Q.map(x => { const o = x.o.find(o => o[0] === picks[x.id]); return `${x.t}: ${o ? `${o[0]} ${o[1]}` : 'not picked'}`; }).join('; ');
    navigator.clipboard?.writeText(t).then(() => { $('.rs-copy').textContent = 'Copied'; }, () => prompt('Copy:', t)); }; }
const scale = () => Math.min(1, ($('#wrap').clientWidth) / 1180);
function fit() { const s = scale(); stage.style.transform = `scale(${s})`; $('#wrap').style.height = 820 * s + 'px'; }
addEventListener('resize', fit);
/* ---- motion: build-up and hand-over, replayable, ×4 slow ---- */
let K = 1 / (+localStorage.getItem('gm2-rs-speed') || 1), run = 0;
const MECH = 'cubic-bezier(.7,0,.2,1)', OUT = 'cubic-bezier(.16,1,.3,1)';
const T = (ms) => reduced ? 0 : ms * K;
const An = (el, kf, ms, o = {}) => el ? el.animate(kf, { easing: MECH, fill: 'backwards', ...o, duration: Math.max(1, T(ms)), delay: T(o.delay || 0) }).finished.catch(() => {}) : Promise.resolve();
const sleep = (ms) => new Promise(r => setTimeout(r, T(ms)));
const rel = (el) => { const s = scale(), a = stage.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: (b.left - a.left) / s, y: (b.top - a.top) / s, w: b.width / s, h: b.height / s }; };
const ROWS = '.ld, .tk-c, .tk-uc, .sp, .ct', MKTC = '.LA-m, .tk, .LC-m, .LD-m', TRAY = '.LA-p, .LB-p, .LC-p, .LD-p';
function flyTo(fromEl, toEl, html, ms) { const a = rel(fromEl), b = rel(toEl); const g = document.createElement('div'); g.className = 'fly'; g.innerHTML = html; stage.appendChild(g);
  const tx = b.x + b.w / 2 - 11, ty = b.y + b.h / 2 - 11;
  return An(g, [{ transform: `translate(${a.x}px, ${a.y}px)` }, { transform: `translate(${(a.x + tx) / 2}px, ${Math.min(a.y, ty) - 70}px)`, offset: .5 }, { transform: `translate(${tx}px, ${ty}px)` }], ms, { easing: 'cubic-bezier(.45,0,.35,1)', fill: 'both' }).then(() => g); }
async function play(id) { const my = ++run; turn = 'me'; actR = -1; reset(); msg = ''; if (id === 'build') return build(my); return hand(my); }
async function build(my) { draw(); const rows = [...stage.querySelectorAll(ROWS)], units = (r) => [...r.querySelectorAll('.u:not(.gone)')];
  const tray = stage.querySelector(TRAY), mk = stage.querySelector(MKTC), b = cfg.build;
  An(stage.querySelector('.ph'), [{ opacity: 0 }, { opacity: 1 }], 200); An(stage.querySelector('.rv'), [{ opacity: 0 }, { opacity: 1 }], 200, { delay: 100 });
  if (b === 'E0') { An(mk, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], 900, { easing: OUT });
    rows.forEach((r, ri) => units(r).forEach((u, j) => An(u, [{ transform: 'translateY(-34px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .62 }, { transform: 'translateY(1px) scale(1.06, .84)', offset: .8 }, { transform: 'none' }], 300, { delay: 900 + ri * 150 + j * 24, easing: 'cubic-bezier(.5,0,.9,.4)' })));
    An(tray, [{ opacity: 0 }, { opacity: 1 }], 300, { delay: 900 }); }
  if (b === 'E1') { rows.forEach((r, ri) => { An(r, [{ transform: 'scaleY(0)', transformOrigin: '50% 100%' }, { transform: 'scaleY(1)', transformOrigin: '50% 100%' }], 320, { delay: ri * 100 });
      r.querySelectorAll('.ld-k, .num, .ld-n').forEach(x => An(x, [{ opacity: 0 }, { opacity: 1 }], 1, { delay: ri * 100 + 320, easing: 'steps(1, end)' }));
      units(r).forEach((u, j) => An(u, [{ transform: 'translateY(-10px)', opacity: 0 }, { transform: 'translateY(2px)', opacity: 1, offset: .7 }, { transform: 'none' }], 200, { delay: 420 + ri * 60 + j * 34 })); });
    An(tray, [{ transform: 'translateY(-18px)', opacity: 0, filter: 'drop-shadow(0 18px 0 rgba(0,0,0,.10))' }, { transform: 'none', opacity: 1, filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' }], 400, { delay: 420 + rows.length * 60 + 400 }); }
  if (b === 'E2') { rows.forEach((r, ri) => { const R = rel(r), d0 = ri * 140, run = 620; r.style.position = 'relative';
      const bar = document.createElement('i'); bar.className = 'pt'; r.appendChild(bar);
      An(bar, [{ left: '0%' }, { left: '100%' }], run, { delay: d0, easing: 'linear', fill: 'both' }).then(() => bar.remove());
      r.querySelectorAll('.u, .num, .ld-k').forEach(x => { const X = rel(x); An(x, [{ opacity: 0 }, { opacity: 1 }], 1, { delay: d0 + run * Math.max(0, (X.x - R.x) / R.w), easing: 'steps(1, end)' }); }); });
    An(tray, [{ opacity: 0 }, { opacity: 1 }], 1, { delay: rows.length * 140 + 620, easing: 'steps(1, end)' }); }
  if (b === 'E3') { rows.forEach((r, ri) => { const R = rel(r); const us = units(r).reverse();
      us.forEach((u, j) => { const X = rel(u); An(u, [{ transform: `translateX(${R.x + R.w + 30 - X.x}px)`, opacity: 1 }, { transform: 'translateX(-3px)', offset: .85 }, { transform: 'none' }], 520, { delay: ri * 90 + j * 40, easing: OUT }); }); });
    An(tray, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 320, { delay: 1200, easing: OUT }); }
  const after = (ms) => rows.forEach((r, ri) => units(r).forEach((u, j) => An(u, [{ transform: 'translateY(-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 160, { delay: ms + ri * 50 + j * 12 })));
  if (b === 'E4') { const M = rel(mk), S = Math.min(M.h, 320), sx = M.x + (M.w - S) / 2, sy = M.y + (M.h - S) / 2;
    rows.forEach(r => An(r, [{ opacity: 0 }, { opacity: 1 }], 1, { delay: 1000, easing: 'steps(1, end)' }));
    const sq = document.createElement('i'); sq.className = 'band'; Object.assign(sq.style, { left: sx + 'px', top: sy + 'px', width: S + 'px', height: S + 'px' }); stage.appendChild(sq);
    await An(sq, [{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'scale(1.04) rotate(0)', offset: .8 }, { transform: 'none' }], 380, { fill: 'both' });
    await sleep(160); sq.remove(); if (my !== run) return;
    const bands = rows.slice(0, 4).map((r, i) => { const R = rel(r), d = document.createElement('i'); d.className = 'band'; stage.appendChild(d);
      return An(d, [{ left: sx + 'px', top: sy + i * S / 4 + 'px', width: S + 'px', height: S / 4 + 'px', background: PAL.red }, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px', background: PAL.red, offset: .7 }, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px', background: PAL.white }], 460, { delay: i * 40, fill: 'both' }).then(() => d.remove()); });
    rows.slice(4).forEach(r => An(r, [{ opacity: 0 }, { opacity: 1 }], 200, { delay: 460 }));
    after(80); An(tray, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], 320, { delay: 400, easing: OUT }); await Promise.all(bands); }
  if (b === 'E5') { const tiles = [...stage.querySelectorAll('.ld-p, .tk-c, .tk-uc, .sp-p .u, .ct')]; const rowOf = (t) => rows.findIndex(r => r.contains(t) || r === t);
    let k = 0; tiles.forEach((t) => { const ri = rowOf(t); An(t, [{ transform: 'perspective(500px) rotateX(-92deg)', transformOrigin: '50% 100%' }, { transform: 'perspective(500px) rotateX(8deg)', transformOrigin: '50% 100%', offset: .75 }, { transform: 'none', transformOrigin: '50% 100%' }], 340, { delay: Math.max(0, ri) * 110 + (k++ % 12) * 45, easing: 'cubic-bezier(.5,0,.4,1)' }); });
    An(tray, [{ transform: 'perspective(800px) rotateX(-80deg)', transformOrigin: '50% 100%' }, { transform: 'none', transformOrigin: '50% 100%' }], 420, { delay: 900 }); }
  if (b === 'E6') { const L = stage.querySelector('.L');
    An(tray, [{ transform: 'translateY(-700px)' }, { transform: 'none' }], 340, { delay: 480, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'backwards' });
    await An(mk, [{ transform: 'translateY(-560px)' }, { transform: 'none' }], 360, { easing: 'cubic-bezier(.55,0,1,.45)', fill: 'backwards' }); if (my !== run) return;
    An(L, [{ transform: 'translateY(5px)' }, { transform: 'translateY(-2px)' }, { transform: 'none' }], 170, { easing: 'ease-out' });
    await sleep(460); if (my !== run) return; An(L, [{ transform: 'translateY(3px)' }, { transform: 'none' }], 140, { easing: 'ease-out' }); }
  if (b === 'E7') { rows.forEach((r, ri) => { const R = rel(r), us = units(r), r0 = r.dataset.r || us[0]?.dataset.r || 'coal'; if (!us.length) return; const U0 = rel(us[0]);
      const big = document.createElement('div'); big.className = 'fly'; big.innerHTML = fuel(r0, 22); stage.appendChild(big); const cx = R.x + R.w / 2 - 11, cy = R.y + R.h / 2 - 11;
      An(big, [{ transform: `translate(${cx}px, ${cy}px) scale(0)` }, { transform: `translate(${cx}px, ${cy}px) scale(4.2)`, offset: .3 }, { transform: `translate(${cx}px, ${cy}px) scale(4.2)`, offset: .55 }, { transform: `translate(${U0.x}px, ${U0.y}px) scale(1)` }], 760, { delay: ri * 160, fill: 'both' }).then(() => big.remove());
      us.forEach((u, j) => { const X = rel(u); An(u, [{ transform: `translate(${U0.x - X.x}px, 0) scale(.4)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 300, { delay: ri * 160 + 760 + j * 14, easing: OUT }); }); });
    An(tray, [{ opacity: 0 }, { opacity: 1 }], 300, { delay: rows.length * 160 + 900 }); } }
const ATOM0 = structuredClone(RIVALS[0]);
async function hand(my) { const keep = structuredClone(ATOM0); RIVALS[0] = { ...keep, got: {}, paid: 0 }; MKT.uranium = 3; turn = 'rival'; actR = 0; draw();
  An(stage.querySelector('.rv-r.act'), [{ opacity: .4 }, { opacity: 1 }], 200);
  await sleep(700); if (my !== run) return;
  const src = [...stage.querySelectorAll('.u.free[data-r="uranium"]')][0], dst = stage.querySelector('.rv-r.act');
  if (src && dst) { src.style.visibility = 'hidden'; const g = await flyTo(src, dst, fuel('uranium', 22), 520); g.remove(); }
  if (my !== run) return; MKT.uranium = 2; RIVALS[0] = keep; draw(); await sleep(500); if (my !== run) return;
  const rv = stage.querySelector('.rv-r'), R0 = rel(rv), face = stage.querySelector('.rvface')?.cloneNode(true), FR = stage.querySelector('.rvface') && rel(stage.querySelector('.rvface')); turn = 'me'; actR = -1; draw();
  const pcs = [...stage.querySelectorAll('.pc')], tray = stage.querySelector(TRAY), keys = stage.querySelector('.dk-k'), ok = stage.querySelector('.rs-ok'), rvNow = stage.querySelector('.rv-r');
  if (cfg.hand === 'H0') { const line = document.createElement('i'); line.className = 'hl'; tray.style.position = 'relative'; tray.appendChild(line);
    An(line, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 420, { delay: 100, easing: OUT, fill: 'both' });
    pcs.forEach(pc => An(pc, [{ clipPath: 'inset(100% 0 0 0)', transform: 'translateY(48px)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }], 320, { delay: 120, easing: OUT }));
    An(keys, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], 220, { delay: 300, easing: OUT }); setTimeout(() => line.remove(), T(1400)); }
  if (cfg.hand === 'H1') { An(rvNow, [{ background: '#fff', boxShadow: `inset 4px 0 0 ${CO_BH[RIVALS[0].co].col}, inset 0 0 0 3px ${PAL.ink}` }, {}], 400, { easing: 'ease-in-out' });
    stage.querySelectorAll('.pl17').forEach(x => An(x, [{ background: PAL.paper2 }, { background: '#fff' }], 400, { easing: 'ease-in-out' }));
    pcs.forEach(pc => An(pc, [{ opacity: 0 }, { opacity: 1 }], 400, { easing: 'ease-in-out' }));
    An(ok, [{ background: PAL.paper3, color: PAL.grey }, {}], 400, { easing: 'ease-in-out' }); }
  if (cfg.hand === 'H2') { const g = document.createElement('i'); g.className = 'tok'; stage.appendChild(g); const B = rel(ok);
    const x0 = R0.x + 8, y0 = R0.y + R0.h / 2 - 11, x1 = B.x + 14, y1 = B.y + B.h / 2 - 11, land = 560;
    An(g, [{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 90}px)`, offset: .5 }, { transform: `translate(${x1}px, ${y1}px)`, offset: .88 }, { transform: `translate(${x1}px, ${y1 + 2}px)`, offset: .94 }, { transform: `translate(${x1}px, ${y1}px)` }], land, { fill: 'both' }).then(() => setTimeout(() => g.remove(), T(500)));
    pcs.forEach(pc => An(pc, [{ opacity: 0 }, { opacity: 1 }], 1, { delay: land, easing: 'steps(1, end)' }));
    An(ok, [{ background: PAL.paper3, color: PAL.grey }, {}], 1, { delay: land, easing: 'steps(1, end)' }); An(keys.firstElementChild, [{ opacity: .3 }, { opacity: 1 }], 1, { delay: land, easing: 'steps(1, end)' }); }
  if (cfg.hand === 'H3') { An(tray, [{ transform: 'translateY(150px)', filter: 'drop-shadow(0 26px 0 rgba(0,0,0,.08))' }, { transform: 'translateY(-5px)', filter: 'drop-shadow(0 3px 0 rgba(0,0,0,.12))', offset: .78 }, { transform: 'none', filter: 'drop-shadow(0 0 0 rgba(0,0,0,0))' }], 480);
    An(keys, [{ transform: 'translateY(90px)' }, { transform: 'translateY(-3px)', offset: .78 }, { transform: 'none' }], 480, { delay: 60 }); }
  if (cfg.hand === 'H4' && face) { Object.assign(face.style, { left: FR.x + 'px', top: FR.y + 'px', width: FR.w + 'px', height: FR.h + 'px' }); stage.appendChild(face);
    await An(face, [{ transform: 'perspective(1200px) rotateX(0)' }, { transform: 'perspective(1200px) rotateX(90deg)' }], 220, { easing: 'cubic-bezier(.6,0,1,1)', fill: 'forwards' }); face.remove(); if (my !== run) return;
    An(tray, [{ transform: 'perspective(1200px) rotateX(-90deg)' }, { transform: 'perspective(1200px) rotateX(6deg)', offset: .8 }, { transform: 'none' }], 320, { easing: 'cubic-bezier(0,0,.4,1)' }); }
  if (cfg.hand === 'H5') { const C = rel(stage.querySelector('.dk-cash')), d = document.createElement('i'); d.className = 'iris'; stage.appendChild(d);
    const x0 = R0.x + 24, y0 = R0.y + R0.h / 2, x1 = C.x + C.w / 2, y1 = C.y + C.h / 2;
    await An(d, [{ transform: `translate(${x0}px, ${y0}px) scale(0)` }, { transform: `translate(${x0}px, ${y0}px) scale(1)` }], 420, { fill: 'both' }); if (my !== run) return d.remove();
    await sleep(140); if (my !== run) return d.remove(); await An(d, [{ transform: `translate(${x0}px, ${y0}px) scale(1)` }, { transform: `translate(${x1}px, ${y1}px) scale(0)` }], 420, { fill: 'both' }); d.remove(); }
  if (cfg.hand === 'H6') { const tp = stage.querySelector('.tpw'), old = document.createElement('div'); old.className = 'tpw'; old.innerHTML = plate(RIVALS[0].co, 'Buying now'); tp.parentElement.appendChild(old);
    An(old.firstElementChild, [{ transform: 'none' }, { transform: 'translateX(110%)' }], 400, { fill: 'forwards' }).then(() => old.remove());
    An(tp.firstElementChild, [{ transform: 'translateX(-110%)' }, { transform: 'none' }], 400, { delay: 80 });
    [...pcs.flatMap(pc => [...pc.querySelectorAll('.pc-f')]), ok].forEach((x, i) => An(x, [{ opacity: .15 }, { opacity: 1 }], 1, { delay: 620 + i * 80, easing: 'steps(1, end)' })); }
  if (cfg.hand === 'H7') { const t = rel(tray), sp = document.createElement('i'); sp.className = 'spot'; stage.appendChild(sp);
    await An(sp, [{ '--sx': R0.x + R0.w / 2 + 'px', '--sy': R0.y + R0.h / 2 + 'px', '--sr': '70px', opacity: 0 }, { '--sx': R0.x + R0.w / 2 + 'px', '--sy': R0.y + R0.h / 2 + 'px', '--sr': '70px', opacity: 1, offset: .2 }, { '--sx': t.x + t.w / 2 + 'px', '--sy': t.y + t.h / 2 + 'px', '--sr': '120px', opacity: 1, offset: .75 }, { '--sx': t.x + t.w / 2 + 'px', '--sy': t.y + t.h / 2 + 'px', '--sr': '900px', opacity: 1 }], 1100, { fill: 'both', easing: 'ease-in-out' });
    await An(sp, [{ opacity: 1 }, { opacity: 0 }], 200, { fill: 'both' }); sp.remove(); } }
chrome(); if (Q[qi].motion) play(Q[qi].id); else draw();
window.rs = { cfg, cart, total, why };
