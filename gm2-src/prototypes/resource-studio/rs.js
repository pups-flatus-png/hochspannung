/* Resource Market Studio: one live table, four independent questions (layout, buying, cost preview, storage).
   Real data: the engine's German price ladder and plant table, the game's fuel objects, plant posters and company marks.
   The rules are the game's: buy at the cheapest price left, store up to twice a plant's need, never past your cash. */
import { ENGINE as E } from '../../studio/play.js';
import { poster } from '../../bauhaus/r15/screen.js';
import { fuel, coMark, PAL, RES_BH, CO_BH } from '../../bauhaus/r15/tokens.js';
import { play, stop, speed, setSpeed } from './rsm.js?v=108'; /* the motion questions run on the real game */

const $ = (s, r = document) => r.querySelector(s);
const RS = ['coal', 'oil', 'garbage', 'uranium'];
const PR = E.PRICES; const LEN = (r) => PR[r].length;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* the table: round 4, three rivals have bought, your turn */
const MKT = { coal: 15, oil: 11, garbage: 5, uranium: 2 };
const CASH = 46;
const MINE = [{ n: 5, have: { oil: 1 } }, { n: 8, have: { coal: 2 } }, { n: 23, have: {} }];
const RIVALS = [{ co: 'atom', got: { uranium: 1 }, paid: 14 }, { co: 'petro', got: { oil: 4 }, paid: 17 }, { co: 'eco', got: {}, paid: 0 }];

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
  { id: 'build', t: 'Build-up', motion: true, ask: 'How does the market arrive when the phase opens? (Plays the real game: round 2, the rivals then buy.)', o: [
    ['E0', 'Pull open, drop in (today)', 'The real game today: the desk pulls open sideways over 0.9 s, then every unit drops into its slot with a squash, row by row. Reads as a UI panel being unrolled; the squash makes ceramic-weight pieces look rubbery. Refs: DEC-059.'],
    ['E1', 'Construction', 'Each ladder rises from its baseline as a solid plinth and lands with a hard stop, then the units are set into their slots with a 2 px knock; your desk at the bottom lands last with its shadow tightening. Mechanical, on the 400 ms beat. Refs: P-M02, P-M12, P16, DEC-005.'],
    ['E2', 'Print run', 'A red pointer runs along each ladder and prints the scale as it passes: price cells and units appear exactly under it, no easing, no fade. Flat, typographic, poster-like, the quickest to read. Refs: P-M24, P-M10, REF-032 L05.'],
    ['E3', 'Delivery', 'The market fills the way the rules fill it: units travel in from the right edge and come to rest from the most expensive slot toward the cheapest; empty slots stay empty. The motion explains the price rule. Refs: F1, P-M09, P-M21.'],
    ['E4', 'Bold · The square divides', 'The Resources sign itself, a red square, slams into the middle of the desk, holds a beat, then splits into bands that slide apart and become the ladders; the units drop in after. The phase sign carries over into the screen. Refs: P-M06, P-M29, REF-201, DEC-005.'],
    ['E5', 'Bold · Cascade', 'Every price cell is a tile that tips up from flat, one after another from the cheapest to the dearest, row after row, like dominoes standing up. One wave across the whole market. Refs: P-M07, P-M12, REF-009.'],
    ['E6', 'Bold · Dead weight', 'The whole market falls in as one solid slab and lands with a single heavy impact: the screen gives a 5 px knock, once. Then your desk lands the same way, lighter. Maximum mass, minimum motion. Refs: P16, DEC-009, P9.'],
    ['E7', 'Bold · From one to many', 'Each fuel enters as one giant unit in the middle of its row; it shrinks into the first slot and the units spread out from it into every price slot. The market is the fuel, counted out. Refs: P-M09, F2, REF-012.'],
  ] },
  { id: 'hand', t: 'Hand-over', motion: true, ask: 'How does the turn pass from the rivals to you? (Plays the real game: the three rivals buy, then Your turn is pressed.)', o: [
    ['H0', 'Wipe and rise (today)', 'The real game today, after you press Your turn: a line in your colour runs along the top, your plants rise out of a clipped slot and the lever unrolls. Masks and wipes read as web UI, not as a game object. Refs: DEC-060.'],
    ['H1', 'Light handed over', 'Nothing moves: the rivals\' market fades out as your shop fades in, in place, and the Confirm key turns on last. One constant amount of light, passed on in 400 ms. Refs: P-M23, P11, P17.'],
    ['H2', 'Turn token', 'One ink square, the turn token, leaves the card of the rival who bought last, travels in a single arc to your Confirm key and lands with a small knock; only then do the keys switch on. Cause before effect, one hero object. Refs: P-M06, P-M01, P-I23.'],
    ['H3', 'Tray slides in', 'The market stays; your plants column slides up from below as a solid tray with mass, a slight overshoot and a crisp contact shadow, the lever drops in above and the keys rise below. Refs: P16, P-M13, P9.'],
    ['H4', 'Bold · The desk turns over', 'DEC-104/107: the whole field below the phase rail (market, rivals and your band) turns over on its middle axis in one smooth 600 ms motion and comes round as your shop, landing with a 2 px knock. While the rivals buy, the buying rival\'s banner sits under the phase rail and your mat is a minimal band at the bottom (tap a plant for its card); when they are done, Your turn sits at the bottom right beside your mat. Refs: P-M01, P-M13, P16, REF-201.'],
    ['H5', 'Bold · Iris in your colour', 'A disc in your company colour opens from the card of the rival who bought last until it covers the screen, holds, then closes onto your cash; behind it the desk has become yours. Refs: P-M30, P-M11, REF-201, REF-017 #7.'],
    ['H6', 'Bold · The marks change seats', 'A turn plate at the heading: the last rival\'s mark slides out as yours slides in on the 400 ms beat, then your keys switch on one by one like a row of switches. Refs: P-M07, DEC-015, P-I25, P-I23.'],
    ['H7', 'Bold · The spotlight moves', 'The screen dims; a pool of light rests on the rival who bought last, travels to your plants and widens until the desk is lit. Light marks whose turn it is, nothing else. Refs: P10, P11, P-M23, DEC-039, F5.'],
    ['H8', 'Two modules turn over (DEC-103)', 'The desk is three modules: the fuel market top left, the rivals on the right, your plant band along the bottom. On your turn only the market and your band turn over, hinged on the seam between them, and your plants come round facing the market they buy from; the rivals stand still. The plants stay in the band where they stood while the rivals bought. Refs: DEC-103, P-M26, F1, F6.'],
  ] },
  { id: 'ladder', t: 'Ladders', motion: true, ask: 'How do the four price ladders fill the left side while the rivals buy? (Plays the real game with your hand-over pick.)', o: [
    ['L0', 'Today', 'The real game today: each ladder is as tall as its content, so uranium (one unit per price) is shorter than the others and the column ends with empty space below. Price labels are 12 px grey under every cell.'],
    ['L1', 'Equal bands', 'Four bands of exactly equal height share the whole column. Each band: one line of facts, then the price rail filling the rest; units grow to fill their cell and every price reads in 15 px ink. Uranium keeps its 12 cells in the same width. Refs: P9 (proportion), F2.'],
    ['L2', 'Name column', 'Equal bands with the facts moved into a fixed column on the left: fuel, name, and the next price as one large figure (what the next unit costs), with stock and refill beneath. The rails start on one shared edge. Refs: F1, F4, LS10 (figure and pointer as one value).'],
    ['L3', 'Price grid', 'All four ladders share one price axis: €1 to €8 line up in the same columns for every fuel, so you compare fuels straight down a column; the 3 units of a price stand as a little tower. Uranium also uses the four columns on the right (€10 to €16); for the other fuels that space holds their stock and refill. One price ruler on top, no repeated labels. Refs: F2, P9, REF-032 L10.'],
    ['L4', 'Bold · Reservoirs', 'Four equal towers side by side, one per fuel. The market is a fill level: the dearest units sit at the bottom, the cheapest on top, so buying takes from the surface and the level visibly drops; the red marker rides on the surface and the price beside it is what the next unit costs. Refs: F3, F6 (cause and effect), REF-032 L05.'],
  ] },
  { id: 'marker', t: 'Price marker', motion: true, ask: 'How does the red price marker move when units leave the market? (Plays the real game: rivals buy, then press + and − in your shop.)', o: [
    ['K0', 'Arc hop (today)', 'The real game today: the marker jumps to the next price in a 400 ms arc and lands without a stop.'],
    ['K1', 'Detent', 'From the Luce drive-mode rotary: the marker slides to the next price in about 200 ms, runs a little past it and clicks back into place, like a knob finding its detent. Quick, mechanical, exact. Refs: REF-032 L09, Luce study "Detents that click".'],
    ['K2', 'Drop and bounce', 'The marker lifts, travels and lands on the new price with two small, quickly dying bounces and a squash on contact. Weighty and playful. Refs: P-M13, P16.'],
    ['K3', 'Needle', 'The marker becomes a red needle across the whole cell; it swings to the next price on a spring (one overshoot, one smaller one) and the new price lights as it arrives. Reads like an instrument pointer. Refs: REF-032 L05, L13, P-M27.'],
  ] },
];
const DEF = { layout: 'A', buy: 'M1', cost: 'P3', store: 'S1', build: 'E3', hand: 'H4', ladder: 'L4', marker: 'K0' }; /* DEC-107 picks */
/* a browser that opened the studio before (the iPad) kept its old view; a view from an older pick round is dropped so the current picks show */
const VIEW = 108, saved = JSON.parse(localStorage.getItem('gm2-rs-view') || '{}'), fresh = saved.v !== VIEW;
let cfg = fresh ? { ...DEF, v: VIEW } : { ...DEF, ...saved };
let picks = fresh ? { ...DEF } : JSON.parse(localStorage.getItem('gm2-rs-picks') || '{}');
if (fresh) localStorage.setItem('gm2-rs-view', JSON.stringify(cfg)), localStorage.setItem('gm2-rs-picks', JSON.stringify(picks));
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
function controls(p) { const n = p.n; if (cfg.layout === 'D' || !burns(n).length) return '';
  if (cfg.buy === 'M1') return `<div class="pc">${burns(n).map(r => `<span class="pc-f">${fuel(r, 18)}<button class="k pc-m" data-n="${n}" data-r="${r}" aria-label="One ${r} less" ${cart[n][r] ? '' : 'disabled'}>−</button><b class="num">${cart[n][r] || 0}</b><button class="k pc-p" data-n="${n}" data-r="${r}" aria-label="One ${r} more">+${nextPrice(r) != null ? `<small>${eur(nextPrice(r))}</small>` : ''}</button></span>`).join('')}</div>`;
  if (cfg.buy === 'M3') { const fc = fillCost(n), full = held(p) >= E.PLANTS[n].need;
    return `<div class="pc"><button class="k pc-fill" data-n="${n}" ${full ? 'disabled' : ''}>${full ? 'Ready to run' : `Fill for one run${fc != null ? ` · ${eur(fc)}` : ''}`}</button><button class="k pc-x" data-n="${n}" aria-label="Take one back" ${RS.some(r => cart[n][r]) ? '' : 'disabled'}>−</button></div>`; }
  return `<div class="pc pc-h">${cfg.buy === 'M2' ? 'Tap a unit in the market' : 'Drop units here'}</div>`; }
function plant(p, big) { return `<div class="pl17${big ? ' big' : ''}" data-n="${p.n}">${poster(E, p.n, { slots: false, size: big ? 'md' : 'sm' })}${storage(p)}${controls(p)}</div>`; }

function receipt() { const lines = RS.filter(r => taken(r)).map(r => `<li>${fuel(r, 16)}<span>${taken(r)} × ${RES_BH[r].name.toLowerCase()}</span><em class="num">${Array.from({ length: taken(r) }, (_, k) => priceOf(r, k)).join(' + ')}</em><b class="num">${eur(costR(r))}</b></li>`).join('');
  return `<div class="rc"><span class="lbl">Receipt</span><ul>${lines || '<li class="q">Nothing in it yet</li>'}</ul><div class="rc-t"><span>Total</span><b class="num">${eur(total())}</b></div><div class="rc-a"><span>Cash after</span><b class="num">${eur(CASH - total())}</b></div></div>`; }
function rivals() { return `<aside class="rv"><span class="lbl">Bought before you</span>${RIVALS.map(x => `<div class="rv-r" style="--c:${CO_BH[x.co].col}">${coMark(x.co, 30)}<b>${CO_BH[x.co].name}</b><span>${RS.filter(r => x.got[r]).map(r => `${x.got[r]}${fuel(r, 14)}`).join(' ') || 'nothing'}</span><em class="num">${x.paid ? eur(x.paid) : ''}</em></div>`).join('')}</aside>`; }
function desk() { const t = total();
  return `<div class="dk"><div class="dk-cash"><span class="lbl">Cash</span><b class="num">${eur(CASH - (cfg.cost === 'P1' ? 0 : t))}</b>${cfg.cost !== 'P1' && t ? `<small class="num">${eur(CASH)} − ${eur(t)}</small>` : ''}</div>
    ${cfg.cost === 'P3' ? receipt() : ''}<p class="rs-msg" role="status">${msg}</p>
    <div class="dk-k"><button class="k ghost rs-reset" ${t ? '' : 'disabled'}>Reset</button><button class="k go rs-ok">${t ? `Buy for ${eur(t)}` : 'Buy nothing'}</button></div></div>`; }

/* ---- layouts ---- */
const HEAD = `<div class="ph"><span class="ph-r num">04</span><span class="ph-k"><i></i>Resources</span><h2>Fuel for the next power</h2></div>`;
function layout() { const L = cfg.layout;
  return layout0(L); }
function layout0(L) {
  if (L === 'A') return `<div class="L LA">${HEAD}<div class="LA-m">${RS.map(ladder).join('')}</div><div class="LA-p">${MINE.map(p => plant(p)).join('')}</div>${rivals()}${desk()}</div>`;
  if (L === 'B') return `<div class="L LB">${HEAD}${track()}<div class="LB-p">${MINE.map(p => plant(p)).join('')}</div>${rivals()}${desk()}</div>`;
  if (L === 'C') return `<div class="L LC">${HEAD}<div class="LC-p">${MINE.map(p => plant(p, true)).join('')}</div><div class="LC-m">${RS.map(strip).join('')}</div>${rivals()}${desk()}</div>`;
  return `<div class="L LD">${HEAD}<div class="LD-m">${RS.map(counter).join('')}</div><div class="LD-p">${MINE.map(p => plant(p)).join('')}</div>${rivals()}${desk()}</div>`; }

/* ---- drawing, flights, wiring ---- */
const stage = $('#stage');
function draw() { const from = last?.from; stage.dataset.buy = cfg.layout === 'D' ? '' : cfg.buy; stage.dataset.cost = cfg.cost; stage.innerHTML = layout(); wire(); fit();
  if (last && from && !reduced) { const pl = [...stage.querySelectorAll(`.pl17[data-n="${last.n}"] .nw[data-u="${last.r}"]`)].pop() || stage.querySelector(`.pl17[data-n="${last.n}"] .st`);
    if (pl) fly(from, pl, last.r); }
  last = null; }
function fly(from, to, r) { const s = scale(); const a = stage.getBoundingClientRect(), b = to.getBoundingClientRect();
  const g = document.createElement('div'); g.className = 'fly'; g.innerHTML = fuel(r, 22); stage.appendChild(g);
  const x0 = (from.left - a.left) / s, y0 = (from.top - a.top) / s, x1 = (b.left - a.left) / s, y1 = (b.top - a.top) / s;
  to.style.visibility = 'hidden';
  g.animate([{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 60}px) scale(1.15)`, offset: .5 }, { transform: `translate(${x1}px, ${y1}px)` }], { duration: 420, easing: 'cubic-bezier(.3,0,.3,1)' })
    .finished.then(() => { g.remove(); to.style.visibility = ''; to.animate([{ transform: 'translateY(-4px)' }, { transform: 'none' }], { duration: 160, easing: 'cubic-bezier(.2,.8,.2,1.2)' }); }); }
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
    <p>${cur[2]}</p><div class="rs-act"><button class="k go rs-pk">${picks[q.id] === cur[0] ? `${cur[0]} is your pick` : `Pick ${cur[0]} · ${cur[1]}`}</button>${q.motion ? '<button class="k ghost rs-rp">Replay</button>' : ''}${q.id === 'hand' ? `<button class="k ghost rs-sc" aria-pressed="${cfg.scene === 'mid'}">${cfg.scene === 'mid' ? 'Scene: a rival buys after you (round 3) · buy, then watch the desk turn back' : 'Scene: you buy last (round 2)'}</button>` : ''}<span class="rs-dim">${q.id === 'buy' && cfg.layout === 'D' ? 'Layout D uses its own counter; the buying options apply to A, B and C.' : ''}</span></div>`;
  $('#picks').innerHTML = `<span class="lbl">Your picks</span><b>${Q.map(x => `${x.t} ${picks[x.id] || '—'}`).join(' · ')}</b><button class="k ghost rs-copy">Copy picks</button>
    <label class="rs-sp"><span class="lbl">Animation speed</span><input type="range" min="0.25" max="2" step="0.05" value="${speed().toFixed(2)}" aria-label="Animation speed"><b class="num">${speed().toFixed(2)}×</b><button class="k ghost rs-sp1">1×</button></label>`;
  const sp = $('.rs-sp input'), spOut = $('.rs-sp b'); const setK = (v) => { setSpeed(v); spOut.textContent = (+v).toFixed(2) + '×'; };
  sp.oninput = () => setK(+sp.value); $('.rs-sp1').onclick = () => { sp.value = 1; setK(1); };
  $('#qs').querySelectorAll('.rs-qb').forEach(b => b.onclick = () => { qi = +b.dataset.i; chrome(); if (Q[qi].motion) play(Q[qi].id, cfg); else stop(); });
  $('#note').querySelectorAll('[data-o]').forEach(b => b.onclick = () => { cfg[q.id] = b.dataset.o; msg = ''; save(); chrome(); q.motion ? play(q.id, cfg) : (stop(), draw()); });
  $('.rs-rp')?.addEventListener('click', () => play(q.id, cfg));
  $('.rs-sc')?.addEventListener('click', () => { cfg.scene = cfg.scene === 'mid' ? 'last' : 'mid'; save(); chrome(); play(q.id, cfg); });
  $('.rs-pk').onclick = () => { picks[q.id] = cfg[q.id]; save(); if (qi < Q.length - 1) qi++; chrome(); };
  $('.rs-copy').onclick = () => { const t = 'Resource market studio picks: ' + Q.map(x => { const o = x.o.find(o => o[0] === picks[x.id]); return `${x.t}: ${o ? `${o[0]} ${o[1]}` : 'not picked'}`; }).join('; ');
    navigator.clipboard?.writeText(t).then(() => { $('.rs-copy').textContent = 'Copied'; }, () => prompt('Copy:', t)); }; }
const scale = () => Math.min(1, ($('#wrap').clientWidth) / 1180);
function fit() { const s = scale(); stage.style.transform = `scale(${s})`; $('#wrap').style.height = 820 * s + 'px'; }
addEventListener('resize', fit);
chrome(); draw(); if (Q[qi].motion) play(Q[qi].id, cfg);
window.rs = { cfg, cart, total, why };
