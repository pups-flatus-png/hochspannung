/* GM2 Bauhaus round 3 — poster mode study: the Auction phase composed as one printed poster.
   No panels, no map: the plant on offer is the headline, the market is a typographic list, the bid is a giant figure.
   Same real game state as the play screen. Tap a plant to make it the headline; − and + change the bid. */
import { createController } from '../../studio/play.js';
import { createAI } from '../../engine/ai2.js';
import { D } from '../../studio/director.js';
import { PAL, RES, RES_BH, PLANT_BH, CO_BH, fuel, coMark, motif } from './tokens.js';

const eur = (v) => `<span class="eur">€</span>${v}`;
const MECH = 'cubic-bezier(.7,0,.2,1)';
export function mountPoster(host, o = {}) {
  const C = createController({ players: 4, humans: [0], seed: o.seed || 2027 }); const AI = createAI(C.E); let g = 0;
  while (!(C.ES.round >= 5 && C.ES.fsm === 'PHASE_2_SELECT_PLANT' && C.ES.auc.chooser === 0) && g++ < 8000) C.ES = C.E.apply(C.ES, AI.decide(C.ES, C.E.actor(C.ES))).state;
  const E = C.E, S = C.ES, V = C.view(), me = V.players[0]; const cur = V.plantMarket.current, fut = V.plantMarket.future;
  let sel = cur.find(n => C.Q.minBid(S, n) <= me.money) ?? cur[0]; let bid = C.Q.minBid(S, sel);
  const root = document.createElement('div'); root.className = 'bh3 poster'; host.appendChild(root);
  const draw = (anim) => { const q = E.PLANTS[sel], t = PLANT_BH[q.type]; const fl = q.type === 'hybrid' ? ['coal', 'oil'] : RES.includes(q.type) ? [q.type] : [];
    root.style.setProperty('--bg', t.bg); root.style.setProperty('--k', t.ink);
    root.innerHTML = `<div class="ps-circle"></div><div class="ps-motif">${motif(q.type)}</div>
      <div class="ps-v">Auction · Round ${V.round}</div>
      <div class="ps-num num">${sel}</div>
      <div class="ps-type"><b>${t.label}</b><span>burns ${q.need ? `<b class="num">${q.need}</b> ${fl.map(r => fuel(r, 30)).join(' or ')}` : '<b>nothing</b>'}</span><span>powers <b class="num">${q.cities}</b> ${q.cities === 1 ? 'city' : 'cities'}</span></div>
      <ol class="ps-list" aria-label="On sale now">${cur.map(n => { const p = E.PLANTS[n]; return `<li><button class="${n === sel ? 'on' : ''}" data-n="${n}" style="--c:${PLANT_BH[p.type].bg}"><b class="num">${n}</b><span>${PLANT_BH[p.type].label}</span><span class="num">${p.need}→${p.cities}</span><span class="num">${eur(C.Q.minBid(S, n))}</span></button></li>`; }).join('')}</ol>
      <div class="ps-fut"><span>Later</span>${fut.map(n => `<b class="num" style="--c:${PLANT_BH[E.PLANTS[n].type].bg}">${n}</b>`).join('')}</div>
      <div class="ps-bid"><span>Your bid</span><b class="num">${eur(bid)}</b><div><button data-d="-1" aria-label="Lower bid">−</button><button data-d="1" aria-label="Raise bid">+</button><button class="ps-go">Open</button></div></div>
      <div class="ps-order">${V.order.map((pid, i) => `<span style="--c:${CO_BH[V.players[pid].co].col}"><small class="num">${i + 1}</small>${coMark(V.players[pid].co, 34)}${pid === 0 ? '<em>You</em>' : ''}</span>`).join('')}</div>
      <div class="ps-cash"><span>Cash</span><b class="num">${eur(me.money)}</b></div>`;
    root.querySelectorAll('.ps-list button').forEach(b => b.onclick = () => { sel = +b.dataset.n; bid = C.Q.minBid(S, sel); draw(true); });
    root.querySelectorAll('.ps-bid [data-d]').forEach(b => b.onclick = () => { bid = Math.max(C.Q.minBid(S, sel), Math.min(me.money, bid + +b.dataset.d)); root.querySelector('.ps-bid > b').innerHTML = eur(bid); });
    if (anim && !D.reduced) { root.querySelector('.ps-num').animate([{ transform: 'translateY(30%)', clipPath: 'inset(0 0 100% 0)' }, { transform: 'none', clipPath: 'inset(0)' }], { duration: 520, easing: MECH });
      root.querySelector('.ps-circle').animate([{ transform: 'translateX(-30%) scale(.8)' }, { transform: 'none' }], { duration: 700, easing: MECH }); } };
  draw(false); return { root, destroy: () => root.remove() };
}
