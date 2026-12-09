// Luce studies: 28 behaviours from REF-032/033/034, each as a neutral reference recreation and a GM2 adaptation.
// Every builder draws into a 300x200 stage and starts its own animations. c = per-pane context (see index.html).
const E = { mech: 'cubic-bezier(.7,0,.2,1)', out: 'cubic-bezier(.16,1,.3,1)', in: 'cubic-bezier(.5,0,.9,.4)', io: 'cubic-bezier(.65,0,.35,1)', lin: 'linear' };
const EF = { out: t => 1 - (1 - t) ** 3, in: t => t * t * t, quad: t => t * t, io: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, lin: t => t };
const C = { paper: '#F2EFE7', ink: '#161616', red: '#D7301F', yel: '#F1BE00', blue: '#1E4D9F', mute: '#6b675d', line: '#d3ccbd',
  ln: '#6f6d68', lit: '#f4f1e8', dim: '#3d3c39', amb: '#e9a53a', grn: '#5cc48a', rd: '#e0483a', yl: '#f1cf3a', bl: '#5aa0e6' };

const $ = (s, q) => s.querySelector(q), $$ = (s, q) => [...s.querySelectorAll(q)];
const pt = (cx, cy, r, a) => { const t = (a - 90) * Math.PI / 180; return [+(cx + r * Math.cos(t)).toFixed(2), +(cy + r * Math.sin(t)).toFixed(2)]; };
const arc = (cx, cy, r, a0, a1) => { const [x0, y0] = pt(cx, cy, r, a0), [x1, y1] = pt(cx, cy, r, a1); return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
const ticks = (cx, cy, r1, r2, a0, a1, n, attr = '') => { let s = ''; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, [x0, y0] = pt(cx, cy, r1, a), [x1, y1] = pt(cx, cy, r2, a); s += `<line ${attr} x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/>`; } return s; };
const SVG = inner => `<svg viewBox="0 0 300 200" width="300" height="200" class="abs" style="left:0;top:0;overflow:visible">${inner}</svg>`;
const org = (x, y, t = '') => `style="transform-origin:${x}px ${y}px;${t ? 'transform:' + t : ''}"`;
const inv = (f, p) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; f(m) < p ? a = m : b = m; } return (a + b) / 2; };
const one = x => Math.min(1, Math.max(0, x));
// Draw an SVG stroke from fraction f0 to f1 of its length.
function draw(c, p, f0, f1, d, dl, e) {
  const L = p.getTotalLength();
  p.style.strokeDasharray = `${L}px ${L}px`; p.style.strokeDashoffset = `${L * (1 - f0)}px`;
  return c.A(p, [{ strokeDashoffset: `${L * (1 - f0)}px` }, { strokeDashoffset: `${L * (1 - f1)}px` }], d, dl, e, { fill: 'forwards' });
}
// Turn a pointer position into an angle (0 = up, clockwise) around a stage point.
function angleAt(s, e, cx, cy) { const r = s.getBoundingClientRect(), k = r.width / 300; return Math.atan2(e.clientX - (r.left + cx * k), -(e.clientY - (r.top + cy * k))) * 180 / Math.PI; }
const key = (x, y, w, h, t, bg = C.ink, fg = C.paper) => `<div class="abs key" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};color:${fg}">${t}</div>`;
const press = (c, n, dl = 0, depth = 4) => c.A(n, [{ transform: 'none', boxShadow: `0 ${depth}px 0 #0000004d` }, { transform: `translateY(${depth}px)`, boxShadow: '0 0 0 #0000004d', offset: .33 }, { transform: 'none', boxShadow: `0 ${depth}px 0 #0000004d` }], 270, dl, E.out);

const AREAS = ['Buttons and toggles', 'Rotary controls and detents', 'Instrument transformations', 'Display transitions in a housing',
  'Numbers and synchronised feedback', 'State-dependent illumination', 'Sequential activation and energy', 'Material feedback',
  'Object permanence and continuity', 'Control → display causality'];

const STUDIES = [
// ── 1 Buttons and toggles ─────────────────────────────────────────────
{ area: 0, title: 'Lever with resistance', ref: 'REF-033 · 248–262 s (hands on toggles); travel not measurable', kind: 'I', ctx: 'modal', where: 'Settings · switch',
  obs: 'A row of metal toggles is worked by hand under the rear display. At this framing the lever travel is a few pixels: speed and resistance cannot be measured.',
  chor: 'Interpretation: lever moves slowly over the first 60% (resistance), snaps through centre in ~80 ms, overshoots 4°, settles. 380 ms total.',
  app: 'Settings switches (Reduce motion, Fast rivals): a Braun-style lever in a slot instead of an iOS switch; the slot fills yellow when on.',
  impl: 'One rotate() keyframe track with offsets (0, .6, .8, 1); colour of the slot switches at the snap frame. No layout, no filters.',
  ref_(s, c) {
    s.innerHTML = SVG(`<rect x="120" y="60" width="60" height="80" rx="10" fill="#2c2c2b" stroke="${C.ln}"/><g class="lv" ${org(150, 100, 'rotate(28deg)')}><rect x="146" y="44" width="8" height="56" rx="4" fill="#cfccc4"/><circle cx="150" cy="44" r="8" fill="#e8e6e0"/></g><circle cx="150" cy="100" r="9" fill="#555"/>`);
    const k = c.k; c.A($(s, '.lv'), [{ transform: 'rotate(28deg)' }, { transform: `rotate(${28 - 10 * k}deg)`, offset: .6 }, { transform: `rotate(${-28 - 4 * k}deg)`, offset: .8 }, { transform: 'rotate(-28deg)' }], 380, 400, E.lin, { fill: 'forwards' });
  },
  gm(s, c) {
    s.innerHTML = `<div class="lab" style="left:60px;top:58px">Reduce motion</div><div class="abs slot0" style="left:60px;top:80px;width:180px;height:44px;border:2px solid ${C.ink}"><div class="fl abs" style="left:0;top:0;bottom:0;width:100%;background:${C.yel};transform-origin:0 0;transform:scaleX(0)"></div><div class="lv abs" style="left:4px;top:4px;width:32px;height:32px;background:${C.ink}"></div></div><div class="lab st" style="left:60px;top:134px">Off</div>`;
    const lv = $(s, '.lv'), fl = $(s, '.fl'), st = $(s, '.st'); let on = false, k = c.k;
    const flip = () => { on = !on; const a = on ? 0 : 136, b = on ? 136 : 0;
      lv.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${a + (b - a) * .25 * (1 - .5 * k)}px)`, offset: .55 }, { transform: `translateX(${b + Math.sign(b - a) * 3 * k}px)`, offset: .85 }, { transform: `translateX(${b}px)` }], { duration: 300 / c.sp, fill: 'forwards' });
      c.later(() => { fl.style.transform = `scaleX(${on ? 1 : 0})`; st.textContent = on ? 'On' : 'Off'; }, 200); };
    s.onclick = flip; c.later(flip, 500); c.later(flip, 1900);
  } },
{ area: 0, title: 'Press, then the light', ref: 'REF-032 · 67.9–68.6 s (button above the dial); REF-033 · 466–470 s', kind: 'O', ctx: 'rail', where: 'Action rail · key',
  obs: 'The small button above the multigraph is pressed; only after it has been pressed does the face below start to change.',
  chor: 'Press 90 ms (ease-in), release 180 ms (ease-out); the effect starts after the press bottoms, ~60 ms later. Cause before effect, never together.',
  app: 'Every GM2 key (P-I03): the key sinks a constant 4 px and its hard shadow closes; the result (a lamp, a panel) lights only after the bottom of travel.',
  impl: 'translateY + box-shadow keyframes on pointerdown; the effect is scheduled from the animation’s finish, not from the click.',
  ref_(s, c) {
    s.innerHTML = `<div class="abs" style="left:110px;top:70px;width:80px;height:80px;border-radius:50%;background:#2c2c2b"></div><div class="abs bt" style="left:125px;top:85px;width:50px;height:50px;border-radius:50%;background:${C.rd}"></div><div class="abs led" style="left:210px;top:104px;width:12px;height:12px;border-radius:50%;background:${C.yl};opacity:.12"></div>`;
    c.A($(s, '.bt'), [{ transform: 'none' }, { transform: `scale(${1 - .06 * c.k}) translateY(2px)`, offset: .33 }, { transform: 'none' }], 270, 500, E.out);
    c.A($(s, '.led'), [{ opacity: .12 }, { opacity: 1 }], 160, 650, E.out);
  },
  gm(s, c) {
    s.innerHTML = key(80, 80, 110, 44, 'BUILD') + `<div class="abs lamp" style="left:210px;top:86px;width:32px;height:32px;border:2px solid ${C.ink}"><i class="abs fill" style="inset:4px;background:${C.yel};transform:scale(0)"></i></div>`;
    const k = $(s, '.key'), f = $(s, '.fill'); k.style.boxShadow = `0 4px 0 #0000004d`;
    const go = dl => { press(c, k, dl, 4 * Math.max(.25, c.k)); c.A(f, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 180, dl + 150, E.out, { fill: 'forwards' }); };
    k.onpointerdown = () => { f.getAnimations().forEach(a => a.cancel()); go(0); };
    go(500);
  } },
{ area: 0, title: 'Arm, then commit', ref: 'REF-032 · 102.8–103.3 s (overhead lever collar)', kind: 'O', ctx: 'rail', where: 'Auction · Pass',
  obs: 'Before launch the lever’s collar lights red for about a frame, then turns amber and brightens. The powerful action has a visible armed state.',
  chor: 'Red on in ~100 ms, crossfade to amber over ~300 ms, brightness rising. Two stages, no motion of the part itself.',
  app: 'Irreversible taps (Pass in an auction, discard a plant): first tap arms (red rim, label changes), second tap within 2.5 s commits; otherwise it disarms.',
  impl: 'Two CSS states on one key (border-color, background); a timeout disarms. No modal, no confirm dialog.',
  ref_(s, c) {
    s.innerHTML = SVG(`<rect x="130" y="40" width="40" height="70" rx="20" fill="#cfccc4"/><ellipse class="cl" cx="150" cy="120" rx="44" ry="14" fill="none" stroke="${C.rd}" stroke-width="10" opacity="0"/><ellipse cx="150" cy="140" rx="54" ry="18" fill="#2c2c2b"/>`);
    const cl = $(s, '.cl'); c.A(cl, [{ opacity: 0 }, { opacity: 1 }], 100, 500, E.lin, { fill: 'forwards' });
    c.later(() => { cl.setAttribute('stroke', C.amb); c.A(cl, [{ opacity: .55 }, { opacity: one(.6 + .4 * c.k) }], 300, 0, E.out, { fill: 'forwards' }); }, 650);
  },
  gm(s, c) {
    s.innerHTML = key(80, 78, 140, 48, 'PASS', C.paper, C.ink) + `<div class="lab hint" style="left:80px;top:136px">Tap to arm</div>`;
    const k = $(s, '.key'), h = $(s, '.hint'); k.style.border = `2px solid ${C.ink}`; let armed = false, t;
    const tap = () => {
      clearTimeout(t);
      if (!armed) { armed = true; k.style.borderColor = C.red; k.style.boxShadow = `inset 0 0 0 ${2 + 2 * c.k}px ${C.red}`; h.textContent = 'Tap again to pass'; h.style.color = C.red; t = setTimeout(reset, 2500 / c.sp); }
      else { armed = false; k.style.boxShadow = ''; c.A(k, [{ background: C.paper, color: C.ink }, { background: C.ink, color: C.paper }], 180, 0, E.out, { fill: 'forwards' }); h.textContent = 'Passed'; h.style.color = C.ink; }
    };
    const reset = () => { armed = false; k.style.borderColor = C.ink; k.style.boxShadow = ''; h.textContent = 'Tap to arm'; h.style.color = ''; };
    k.onclick = tap; c.later(tap, 500); c.later(tap, 1700);
  } },
// ── 2 Rotary controls and detents ─────────────────────────────────────
{ area: 1, title: 'Detents that click', ref: 'REF-032 · 34.0–35.9 s (drive-mode rotary)', kind: 'O', ctx: 'modal', where: 'Auction · bid dial (P-I05)',
  obs: 'The knob steps through three positions; the label of each position lights instantly at its detent, with no fade between labels.',
  chor: '~0.8–0.9 s between detents on film. Each step: quick rotation (~200 ms), a small overshoot, label switches on the detent frame.',
  app: 'The bid dial: drag to turn; every 30° is one Elektro; the figure changes on the detent, the dial overshoots 5° and settles. Try it: drag the GM2 dial.',
  impl: 'Pointer angle → nearest detent; rotate() with a 3-key overshoot (180 ms); the number is set with the detent, not tweened.',
  ref_(s, c) {
    const L = ['RANGE', 'TOUR', 'PERFO'], A = [-40, 0, 40];
    s.innerHTML = SVG(`<circle cx="150" cy="120" r="40" fill="#3a3a38"/><g class="kn" ${org(150, 120, 'rotate(-40deg)')}><circle cx="150" cy="120" r="33" fill="#e8e6e0"/><rect x="148" y="90" width="4" height="12" rx="2" fill="#444"/></g>${L.map((t, i) => { const [x, y] = pt(150, 120, 60, A[i]); return `<text class="lb" x="${x}" y="${y}" text-anchor="middle" style="font:600 10px var(--f-t)" fill="${i ? C.ln : C.amb}">${t}</text>`; }).join('')}`);
    const kn = $(s, '.kn'), lb = $$(s, '.lb'), o = 6 * c.k;
    for (let i = 1; i < 3; i++) { const t = 300 + (i - 1) * 850; c.A(kn, [{ transform: `rotate(${A[i - 1]}deg)` }, { transform: `rotate(${A[i] + o}deg)`, offset: .7 }, { transform: `rotate(${A[i]}deg)` }], 220, t, E.out, { fill: 'forwards' }); c.later(() => lb.forEach((l, m) => l.setAttribute('fill', m === i ? C.amb : C.ln)), t + 150); }
  },
  gm(s, c) {
    s.innerHTML = SVG(`<g stroke="${C.ink}" stroke-width="2">${ticks(110, 105, 62, 70, -150, 150, 10)}</g><g class="kn" ${org(110, 105, 'rotate(-150deg)')}><circle cx="110" cy="105" r="52" fill="${C.ink}"/><rect x="107" y="58" width="6" height="16" fill="${C.yel}"/></g>`) + `<div class="lab" style="left:204px;top:62px">Bid</div><div class="mono abs bv" style="left:204px;top:76px;font-size:44px;color:${C.ink}">12</div><div class="lab" style="left:204px;top:134px;color:${C.mute}">Drag the dial</div>`;
    const kn = $(s, '.kn'), bv = $(s, '.bv'); let v = 0, an;
    const set = nv => { nv = Math.max(0, Math.min(10, nv)); if (nv === v) return; const a0 = -150 + v * 30, a1 = -150 + nv * 30, o = Math.sign(a1 - a0) * 5 * c.k; v = nv; bv.textContent = 12 + v;
      an && an.cancel(); kn.style.transform = `rotate(${a1}deg)`; an = c.A(kn, [{ transform: `rotate(${a0}deg)` }, { transform: `rotate(${a1 + o}deg)`, offset: .7 }, { transform: `rotate(${a1}deg)` }], 180, 0, E.out, { fill: 'none' }); };
    let drag = false; s.style.touchAction = 'none';
    s.onpointerdown = e => { drag = true; s.setPointerCapture(e.pointerId); set(Math.round((angleAt(s, e, 110, 105) + 150) / 30)); };
    s.onpointermove = e => drag && set(Math.round((angleAt(s, e, 110, 105) + 150) / 30));
    s.onpointerup = () => drag = false;
    [1, 2, 3].forEach((n, i) => c.later(() => set(n), 400 + i * 600));
  } },
{ area: 1, title: 'Stepped selector with an index', ref: 'REF-032 · 38.7–40.5 s (wiper rotary)', kind: 'O', ctx: 'modal', where: 'Settings · game speed',
  obs: 'A small rotary steps 1 → A → 0; a lit index dot on the knob shows the current position against fixed labels.',
  chor: '~0.3 s per step, ~0.7 s apart; each step lands with a slight settle; the index stays lit throughout.',
  app: 'Settings selectors with 2–3 positions (game speed 1× · 1.5× · 2× as a study). Tap advances one detent; the active label turns ink, the others stay grey.',
  impl: 'rotate() on the knob group with a 2-key settle; labels switch colour on the detent frame.',
  ref_(s, c) {
    const L = ['2', '1', 'A', '0'], A = [-60, -20, 20, 60];
    s.innerHTML = SVG(`${L.map((t, i) => { const [x, y] = pt(150, 115, 52, A[i]); return `<text class="lb" x="${x}" y="${y + 4}" text-anchor="middle" style="font:600 12px var(--f-n)" fill="${i === 1 ? C.lit : C.ln}">${t}</text>`; }).join('')}<g class="kn" ${org(150, 115, 'rotate(-20deg)')}><circle cx="150" cy="115" r="30" fill="#2f2f2e" stroke="#555"/><circle cx="150" cy="92" r="4" fill="${C.lit}"/></g>`);
    const kn = $(s, '.kn'), lb = $$(s, '.lb');
    [2, 3].forEach((i, n) => { const t = 400 + n * 700; c.A(kn, [{ transform: `rotate(${A[i - 1]}deg)` }, { transform: `rotate(${A[i] + 4 * c.k}deg)`, offset: .75 }, { transform: `rotate(${A[i]}deg)` }], 300, t, E.out, { fill: 'forwards' }); c.later(() => lb.forEach((l, m) => l.setAttribute('fill', m === i ? C.lit : C.ln)), t + 220); });
  },
  gm(s, c) {
    const L = ['1×', '1.5×', '2×'], A = [-45, 0, 45];
    s.innerHTML = `<div class="lab" style="left:20px;top:20px">Game speed</div>` + SVG(`${L.map((t, i) => { const [x, y] = pt(150, 118, 60, A[i]); return `<text class="lb" x="${x}" y="${y + 4}" text-anchor="middle" style="font:700 14px var(--f-n)" fill="${i ? C.mute : C.ink}">${t}</text>`; }).join('')}<g class="kn" ${org(150, 118, 'rotate(-45deg)')}><circle cx="150" cy="118" r="36" fill="${C.paper}" stroke="${C.ink}" stroke-width="2.5"/><rect x="147" y="84" width="6" height="18" fill="${C.ink}"/></g>`);
    const kn = $(s, '.kn'), lb = $$(s, '.lb'); let v = 0;
    const step = () => { const a0 = A[v]; v = (v + 1) % 3; const a1 = A[v], o = Math.sign(a1 - a0) * 4 * c.k; kn.style.transform = `rotate(${a1}deg)`;
      c.A(kn, [{ transform: `rotate(${a0}deg)` }, { transform: `rotate(${a1 + o}deg)`, offset: .75 }, { transform: `rotate(${a1}deg)` }], 220, 0, E.out, { fill: 'none' });
      c.later(() => lb.forEach((l, m) => l.setAttribute('fill', m === v ? C.ink : C.mute)), 150); };
    $(s, '.kn').onclick = step; c.later(step, 500); c.later(step, 1300);
  } },
// ── 3 Instrument transformations ──────────────────────────────────────
{ area: 2, title: 'One instrument, three characters', ref: 'REF-032 · 36.9–38.6 s (gauge per drive mode)', kind: 'O', ctx: 'board', where: 'Board · city socket (Step 1–3)',
  obs: 'The same gauge re-scales per mode (top value 50 → 70 → 100); its tick arc fills white, then pale yellow, then full yellow. The needle does not move.',
  chor: 'Label slides ~200 ms; arc fills clockwise ~600 ms per mode; ~1.3 s between modes.',
  app: 'A city socket shows its three build slots; each Step opens the next slot (arc segment fills) and the prices re-print 10 → 15 → 20. The socket never changes shape.',
  impl: 'Three stroked SVG arcs drawn by stroke-dashoffset; numerals crossfade with a 6 px vertical roll.',
  ref_(s, c) {
    const M = [50, 70, 100], COL = ['#cfcac0', '#e9d98a', C.yl], LB = ['RANGE', 'TOUR', 'PERFO'];
    const nums = k => [0, 1, 2, 3, 4, 5].map(i => { const [x, y] = pt(150, 105, 48, -135 + i * 54); return `<text x="${x}" y="${y + 4}" text-anchor="middle" style="font:600 10px var(--f-n)" fill="${C.lit}">${Math.round(M[k] * i / 5)}</text>`; }).join('');
    s.innerHTML = SVG(`<circle cx="150" cy="105" r="72" fill="none" stroke="${C.dim}" stroke-width="2"/>${M.map((m, k) => `<g class="ns" style="opacity:${k ? 0 : 1}">${nums(k)}</g>`).join('')}${COL.map(col => `<path class="ar" d="${arc(150, 105, 64, -135, 135)}" fill="none" stroke="${col}" stroke-width="5"/>`).join('')}<line x1="150" y1="105" x2="150" y2="52" stroke="${C.amb}" stroke-width="3" stroke-linecap="round" ${org(150, 105, 'rotate(-135deg)')}/>`) + `<div class="abs lbx mono" style="left:120px;top:168px;width:60px;text-align:center;font-size:11px;color:${C.amb};border:1.5px solid ${C.amb}">RANGE</div>`;
    const ar = $$(s, '.ar'), ns = $$(s, '.ns'), lbx = $(s, '.lbx');
    ar.forEach((p, k) => { const t = 300 + k * 1300; draw(c, p, 0, 1, 600, t, E.out);
      if (k) { c.A(ns[k - 1], [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-6 * c.k}px)` }], 200, t, E.in, { fill: 'forwards' }); c.A(ns[k], [{ opacity: 0, transform: `translateY(${6 * c.k}px)` }, { opacity: 1, transform: 'none' }], 200, t + 120, E.out, { fill: 'forwards' }); c.later(() => lbx.textContent = LB[k], t); } });
  },
  gm(s, c) {
    s.innerHTML = SVG(`<circle cx="120" cy="100" r="22" fill="${C.paper}" stroke="${C.ink}" stroke-width="2"/>${[0, 1, 2].map(i => `<path d="${arc(120, 100, 40, -170 + i * 120 + 8, -170 + (i + 1) * 120 - 8)}" fill="none" stroke="${C.line}" stroke-width="10"/><path class="sg" d="${arc(120, 100, 40, -170 + i * 120 + 8, -170 + (i + 1) * 120 - 8)}" fill="none" stroke="${C.ink}" stroke-width="10"/>`).join('')}`) +
      `<div class="lab" style="left:196px;top:56px">City slot price</div><div class="abs" style="left:196px;top:72px;width:80px;height:40px;overflow:hidden">${[10, 15, 20].map((p, i) => `<div class="pr mono abs" style="left:0;top:0;font-size:34px;color:${C.ink};opacity:${i ? 0 : 1}">${p}</div>`).join('')}</div><div class="lab stp" style="left:196px;top:122px">Step 1</div>`;
    const sg = $$(s, '.sg'), pr = $$(s, '.pr'), stp = $(s, '.stp');
    sg.forEach((p, k) => { const t = 300 + k * 1300; draw(c, p, 0, 1, 500, t, E.mech);
      if (k) { c.A(pr[k - 1], [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-14 * c.k}px)` }], 200, t, E.in, { fill: 'forwards' }); c.A(pr[k], [{ opacity: 0, transform: `translateY(${14 * c.k}px)` }, { opacity: 1, transform: 'none' }], 240, t + 100, E.out, { fill: 'forwards' }); c.later(() => stp.textContent = 'Step ' + (k + 1), t); } });
  } },
{ area: 2, title: 'A shared dial taken over', ref: 'REF-032 · 103.4–104.6 s (clock becomes launch timer)', kind: 'O', ctx: 'rail', where: 'Desk · cash plate in Bureaucracy',
  obs: 'In launch mode the clock is taken over: its face turns orange, the hands sweep to zero and “0.00” appears beside it.',
  chor: 'Face colour ~300 ms; hands sweep ~800 ms ease-in-out; figure appears ~900 ms in. ~1.2 s in total.',
  app: 'In Bureaucracy the cash plate becomes the income plate: ground turns yellow, label reads Income, figure counts the payout; then it returns to cash with the payout added.',
  impl: 'background-color on the plate (one element), text swap at the colour midpoint, count-up via rAF on a tabular figure.',
  ref_(s, c) {
    s.innerHTML = SVG(`<circle class="fc" cx="150" cy="100" r="60" fill="#e9e6de"/><g stroke="#333" stroke-width="2">${ticks(150, 100, 50, 56, 0, 330, 11)}</g><line class="hh" x1="150" y1="100" x2="150" y2="68" stroke="#222" stroke-width="5" stroke-linecap="round" ${org(150, 100, 'rotate(-60deg)')}/><line class="mh" x1="150" y1="100" x2="150" y2="52" stroke="#222" stroke-width="3" stroke-linecap="round" ${org(150, 100, 'rotate(60deg)')}/>`) + `<div class="abs mono t0" style="left:226px;top:88px;font-size:20px;color:${C.amb};opacity:0">0.00</div>`;
    c.A($(s, '.fc'), [{ fill: '#e9e6de' }, { fill: C.amb }], 300, 400, E.io, { fill: 'forwards' });
    c.A($(s, '.hh'), [{ transform: 'rotate(-60deg)' }, { transform: 'rotate(0deg)' }], 800, 500, E.io, { fill: 'forwards' });
    c.A($(s, '.mh'), [{ transform: 'rotate(60deg)' }, { transform: 'rotate(360deg)' }], 800 * (1 + .3 * c.k), 500, E.io, { fill: 'forwards' });
    c.A($(s, '.t0'), [{ opacity: 0 }, { opacity: 1 }], 200, 1300, E.out);
  },
  gm(s, c) {
    s.innerHTML = `<div class="abs pl" style="left:60px;top:40px;width:180px;height:120px;background:${C.ink};color:${C.paper}"><div class="lab lb" style="left:14px;top:14px;color:${C.mute}">Elektro</div><div class="mono abs fg" style="left:14px;bottom:8px;font-size:56px">67</div></div>`;
    const pl = $(s, '.pl'), lb = $(s, '.lb'), fg = $(s, '.fg');
    c.A(pl, [{ background: C.ink, color: C.paper }, { background: C.yel, color: C.ink }], 300, 400, E.io, { fill: 'forwards' });
    c.later(() => { lb.textContent = 'Income'; lb.style.color = C.ink; c.count(fg, 0, 22, 700, 0, EF.out, v => '+' + Math.round(v)); }, 550);
    c.later(() => { c.A(pl, [{ background: C.yel, color: C.ink }, { background: C.ink, color: C.paper }], 300, 0, E.io, { fill: 'forwards' }); lb.textContent = 'Elektro'; lb.style.color = C.mute; c.count(fg, 67, 89, 500 * c.k + 200, 100, EF.out); }, 2000);
  } },
// ── 4 Display transitions in a housing ────────────────────────────────
{ area: 3, title: 'A face rises inside the bezel', ref: 'REF-032 · 67.9–69.6 s (multigraph to chronograph)', kind: 'O', ctx: 'modal', where: 'Auction · plant card detail',
  obs: 'After the button press, a yellow face rises from the bottom of the same round bezel, like a disc coming up from inside. The bezel never moves.',
  chor: '~400 ms, strong ease-out; the new face is clipped by the bezel throughout.',
  app: 'Tap a plant in the market: its detail (resources it burns, cities it powers) rises from the bottom inside the same card frame. The frame, number and position stay.',
  impl: 'overflow:hidden on the frame; translateY(100%) → 0 on the inner face. Tap the GM2 card to toggle.',
  ref_(s, c) {
    s.innerHTML = `<div class="abs" style="left:96px;top:38px;width:124px;height:124px;border-radius:50%;background:#2c2c2b;padding:8px;box-sizing:border-box"><div class="abs" style="inset:8px;border-radius:50%;overflow:hidden;background:#e9e6de"><div class="yf abs" style="inset:0;background:${C.yl};transform:translateY(100%)"></div></div></div><div class="abs bt" style="left:226px;top:30px;width:16px;height:16px;border-radius:50%;background:${C.rd}"></div>`;
    c.A($(s, '.bt'), [{ transform: 'none' }, { transform: 'translateY(2px) scale(.9)', offset: .33 }, { transform: 'none' }], 270, 400, E.out);
    c.A($(s, '.yf'), [{ transform: 'translateY(100%)' }, { transform: 'none' }], 400 + 200 * (1 - c.k), 560, E.out, { fill: 'forwards' });
  },
  gm(s, c) {
    s.innerHTML = `<div class="abs cd" style="left:90px;top:26px;width:120px;height:150px;border:2.5px solid ${C.ink};background:${C.paper};overflow:hidden"><div class="fut abs" style="left:10px;top:6px;font-size:40px;color:${C.ink}">13</div><div class="abs" style="left:10px;top:64px;width:28px;height:28px;background:${C.ink}"></div><div class="dt abs" style="left:0;right:0;bottom:0;height:72px;background:${C.ink};color:${C.paper};transform:translateY(100%)"><div class="lab" style="left:10px;top:10px;color:${C.mute}">Burns</div><div class="abs" style="left:10px;top:28px;display:flex;gap:4px"><i style="width:14px;height:14px;background:${C.paper}"></i><i style="width:14px;height:14px;background:${C.paper}"></i></div><div class="lab" style="left:66px;top:10px;color:${C.mute}">Powers</div><div class="mono abs" style="left:66px;top:24px;font-size:28px">2</div></div></div>`;
    const dt = $(s, '.dt'); let up = false;
    const tog = () => { const a = up ? 'none' : 'translateY(100%)', b = up ? 'translateY(100%)' : 'none'; up = !up; c.A(dt, [{ transform: a }, { transform: b }], up ? 320 : 220, 0, up ? E.out : E.in, { fill: 'forwards' }); };
    $(s, '.cd').onclick = tog; c.later(tog, 500);
  } },
{ area: 3, title: 'Ground changes, figures stay', ref: 'REF-032 · 71.0–71.8 s (chronograph to compass)', kind: 'O', ctx: 'rail', where: 'Desk · rival card on their turn',
  obs: 'The dial face crossfades yellow → cream → white as the function changes to compass; the hand and bezel stay where they are.',
  chor: '~600 ms crossfade, ease-in-out; markings swap with the ground, the hand is untouched.',
  app: 'A rival card’s ground takes the player’s colour while it is their turn and returns to paper afterwards; name and figures stay put, only their ink inverts for contrast.',
  impl: 'background-color and color on one element, 600 ms; no re-render of the card content.',
  ref_(s, c) {
    s.innerHTML = SVG(`<circle class="fc" cx="150" cy="100" r="62" fill="${C.yl}"/><circle cx="150" cy="100" r="62" fill="none" stroke="#2c2c2b" stroke-width="10"/><line x1="150" y1="100" x2="150" y2="52" stroke="${C.rd}" stroke-width="3"/><circle cx="150" cy="100" r="6" fill="#222"/>`) + `<div class="abs mono nn" style="left:222px;top:90px;font-size:20px;color:${C.lit};opacity:0">330</div>`;
    const fc = $(s, '.fc'); c.A(fc, [{ fill: C.yl }, { fill: '#f1ead2', offset: .5 }, { fill: '#f7f6f2' }], 600 / Math.max(.4, c.k), 500, E.io, { fill: 'forwards' });
    c.A($(s, '.nn'), [{ opacity: 0 }, { opacity: 1 }], 300, 800, E.out);
  },
  gm(s, c) {
    s.innerHTML = `<div class="abs cd" style="left:50px;top:60px;width:200px;height:80px;border:2px solid ${C.ink};background:${C.paper};color:${C.ink}"><div class="fut abs" style="left:14px;top:12px;font-size:18px">VOLTA</div><div class="mono abs" style="left:14px;top:44px;font-size:20px">38</div><div class="lab" style="left:60px;top:50px;color:inherit;opacity:.6">Elektro</div><div class="mono abs" style="right:14px;top:14px;font-size:30px">7</div></div>`;
    const cd = $(s, '.cd'), d = 600 / Math.max(.4, c.k);
    c.A(cd, [{ background: C.paper, color: C.ink }, { background: C.blue, color: C.paper }], d, 400, E.io, { fill: 'forwards' });
    c.later(() => c.A(cd, [{ background: C.blue, color: C.paper }, { background: C.paper, color: C.ink }], d, 0, E.io, { fill: 'forwards' }), 400 + d + 1400);
  } },
// ── 5 Numbers and synchronised feedback ───────────────────────────────
{ area: 4, title: 'Number and pointer are one value', ref: 'REF-032 · 43.0–44.9 s, 46.7–49.0 s (speed count)', kind: 'O', ctx: 'rail', where: 'Desk · cash plate',
  obs: 'The digits count 73 → 99 together with the needle; ticks are lit up to the needle. Tabular digits: the figure never shifts sideways.',
  chor: '~13 values per second, linear; digits and needle share one clock. ~1.9 s for 26 values.',
  app: 'Every cash change: the figure counts and the bar under it fills on the same curve (ease-out for ordinary updates). One value, two readings, never out of step.',
  impl: 'A single rAF loop sets textContent and a transform: scaleX on the bar from the same eased t. IBM Plex Mono, tabular-nums.',
  ref_(s, c) {
    const v2a = v => -135 + v / 160 * 270;
    s.innerHTML = SVG(`<g stroke-width="3">${[...Array(17)].map((_, i) => { const a = v2a(i * 10), [x0, y0] = pt(150, 110, 70, a), [x1, y1] = pt(150, 110, 80, a); return `<line class="tk" data-v="${i * 10}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${i * 10 <= 73 ? C.yl : C.dim}"/>`; }).join('')}</g><line class="nd" x1="150" y1="110" x2="150" y2="46" stroke="${C.amb}" stroke-width="3" stroke-linecap="round" ${org(150, 110, `rotate(${v2a(73)}deg)`)}/>`) + `<div class="abs mono fg" style="left:110px;top:94px;width:80px;text-align:center;font-size:30px;color:${C.lit}">73</div>`;
    const D = 1900 / Math.max(.4, c.k), t0 = 300;
    c.A($(s, '.nd'), [{ transform: `rotate(${v2a(73)}deg)` }, { transform: `rotate(${v2a(99)}deg)` }], D, t0, E.lin, { fill: 'forwards' });
    c.count($(s, '.fg'), 73, 99, D, t0, EF.lin);
    $$(s, '.tk').forEach(t => { const v = +t.dataset.v; if (v > 73 && v <= 99) c.later(() => t.setAttribute('stroke', C.yl), t0 + D * (v - 73) / 26); });
  },
  gm(s, c) {
    s.innerHTML = `<div class="abs" style="left:60px;top:44px;width:180px;height:112px;background:${C.ink};color:${C.paper}"><div class="lab" style="left:14px;top:12px;color:${C.mute}">Elektro</div><div class="mono abs fg" style="left:14px;top:30px;font-size:52px">42</div><div class="abs" style="left:14px;right:14px;bottom:14px;height:6px;background:#3a3936"><i class="br abs" style="inset:0;background:${C.yel};transform-origin:0 0;transform:scaleX(.42)"></i></div></div>`;
    const fg = $(s, '.fg'), br = $(s, '.br'), D = 700 / Math.max(.4, c.k);
    c.count(fg, 42, 67, D, 400, EF.out);
    c.A(br, [{ transform: 'scaleX(.42)' }, { transform: 'scaleX(.67)' }], D, 400, 'cubic-bezier(.33,1,.68,1)', { fill: 'forwards' });
  } },
{ area: 4, title: 'Payoff accelerates', ref: 'REF-032 · 110.8–112.6 s (launch count 1 → 91)', kind: 'O', ctx: 'rail', where: 'Bureaucracy · income payout',
  obs: 'After the brake is released the digits run 1 → 91 with the needle, slowly at first and then faster, until the film blurs.',
  chor: '~1.9 s, accelerating (ease-in); numbers and pointer synchronised; the end is a cut, not a settle.',
  app: 'The income payout counts with an accelerating curve and stops hard; the plate then dips 3 px once as the money lands on cash. Ordinary updates keep decelerating (previous study).',
  impl: 'rAF count with t² easing; a single press keyframe on the plate at the end. No blur (the film’s motion blur is camera, not UI).',
  ref_(s, c) {
    const v2a = v => -135 + v / 100 * 270;
    s.innerHTML = SVG(`<path d="${arc(150, 110, 74, -135, 135)}" fill="none" stroke="${C.dim}" stroke-width="6"/><path class="ar" d="${arc(150, 110, 74, -135, 135)}" fill="none" stroke="${C.amb}" stroke-width="6"/><line class="nd" x1="150" y1="110" x2="150" y2="44" stroke="${C.amb}" stroke-width="3" ${org(150, 110, 'rotate(-135deg)')}/>`) + `<div class="abs mono fg" style="left:110px;top:94px;width:80px;text-align:center;font-size:30px;color:${C.lit}">1</div>`;
    const D = 1900 / Math.max(.4, c.k);
    draw(c, $(s, '.ar'), 0, .91, D, 300, 'cubic-bezier(.55,0,1,.45)');
    c.A($(s, '.nd'), [{ transform: 'rotate(-135deg)' }, { transform: `rotate(${v2a(91)}deg)` }], D, 300, 'cubic-bezier(.55,0,1,.45)', { fill: 'forwards' });
    c.count($(s, '.fg'), 1, 91, D, 300, EF.quad);
  },
  gm(s, c) {
    s.innerHTML = `<div class="abs pl" style="left:60px;top:30px;width:180px;height:70px;background:${C.yel};color:${C.ink}"><div class="lab" style="left:12px;top:10px;color:${C.ink}">Income</div><div class="mono abs fg" style="left:12px;bottom:4px;font-size:36px">+0</div></div><div class="abs cs" style="left:60px;top:110px;width:180px;height:60px;background:${C.ink};color:${C.paper}"><div class="lab" style="left:12px;top:10px;color:${C.mute}">Elektro</div><div class="mono abs cf" style="left:12px;bottom:4px;font-size:30px">67</div></div>`;
    const D = 1400 / Math.max(.4, c.k);
    c.count($(s, '.fg'), 0, 44, D, 300, EF.quad, v => '+' + Math.round(v));
    c.later(() => { c.A($(s, '.cs'), [{ transform: 'none' }, { transform: `translateY(${3 * c.k}px)`, offset: .3 }, { transform: 'none' }], 260, 0, E.out); $(s, '.cf').textContent = '111'; }, 300 + D + 80);
  } },
{ area: 4, title: 'The pointer prints its scale', ref: 'REF-032 · 25.5–27.0 s (binnacle wake)', kind: 'O', ctx: 'board', where: 'Resources · price ladder',
  obs: 'On wake the needle sweeps up from rest and the scale ticks appear behind it as it passes; the zero appears with the start of the sweep.',
  chor: '~1.5 s sweep, ease-in-out; each tick appears the moment the needle reaches it, so the ticks also ease in and out.',
  app: 'When the Resources phase opens, a marker runs along the fuel price ladder and prints each price as it passes, then rests on the current price.',
  impl: 'Each tick’s delay = duration × inverse-easing(tick position), so ticks match the pointer exactly. Opacity + 4 px rise per tick.',
  ref_(s, c) {
    const n = 18;
    s.innerHTML = SVG(`<g stroke="${C.lit}" stroke-width="2">${ticks(150, 115, 66, 76, -135, 135, n, 'class="tk" style="opacity:0"')}</g><text class="z" x="150" y="152" text-anchor="middle" fill="${C.lit}" style="font:600 16px var(--f-n);opacity:0">0</text><line class="nd" x1="150" y1="115" x2="150" y2="54" stroke="${C.amb}" stroke-width="3" stroke-linecap="round" ${org(150, 115, 'rotate(-135deg)')}/><circle cx="150" cy="115" r="5" fill="${C.amb}"/>`);
    const D = 1500 / Math.max(.4, c.k), dl = 300;
    c.A($(s, '.nd'), [{ transform: 'rotate(-135deg)' }, { transform: 'rotate(135deg)' }], D, dl, E.io, { fill: 'forwards' });
    $$(s, '.tk').forEach((t, i) => c.A(t, [{ opacity: 0 }, { opacity: 1 }], 100, dl + D * inv(EF.io, i / n), E.lin));
    c.A($(s, '.z'), [{ opacity: 0 }, { opacity: 1 }], 200, dl, E.lin);
  },
  gm(s, c) {
    const n = 8, x0 = 38, w = 28;
    s.innerHTML = `<div class="lab" style="left:${x0}px;top:44px">Coal · price per unit</div>` + [...Array(n)].map((_, i) => `<div class="abs nm mono" style="left:${x0 + i * w}px;top:94px;width:${w}px;text-align:center;font-size:16px;color:${C.ink};opacity:0">${i + 1}</div><div class="abs" style="left:${x0 + i * w + 4}px;top:118px;width:${w - 8}px;height:${w - 8}px;border:1.5px solid ${C.line};${i > 3 ? 'background:' + C.ink : ''}"></div>`).join('') +
      `<div class="mk abs" style="left:${x0}px;top:72px;width:${w}px;height:14px"><div style="margin:0 auto;width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-top:12px solid ${C.red}"></div></div>`;
    const D = 1300 / Math.max(.4, c.k), dl = 300, end = (n - 1) * w;
    c.A($(s, '.mk'), [{ transform: 'none' }, { transform: `translateX(${end}px)`, offset: .8 }, { transform: `translateX(${4 * w}px)` }], D * 1.35, dl, E.io, { fill: 'forwards' });
    $$(s, '.nm').forEach((t, i) => c.A(t, [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], 160, dl + D * 1.35 * .8 * inv(EF.io, i / (n - 1)), E.out));
  } },
// ── 6 State-dependent illumination ───────────────────────────────────
{ area: 5, title: 'An empty place breathes', ref: 'REF-032 · 12.0–16.4 s (key recess before docking)', kind: 'O', ctx: 'board', where: 'Build · affordable empty socket',
  obs: 'While the recess is empty its emblem slowly brightens and dims; once the key covers it, the breathing stops.',
  chor: '~2 s per breath, symmetric ease-in-out; ends the moment the place is filled.',
  app: 'In Build, only empty sockets you can afford breathe (a thin ink ring, 1.6 s). Placing a city stops it at once. Never more than the affordable set.',
  impl: 'One looping opacity/scale animation per socket, cancelled on placement. Max ~12 sockets at once is cheap on iPad.',
  ref_(s, c) {
    s.innerHTML = SVG(`<rect x="100" y="50" width="100" height="100" rx="18" fill="#141414" stroke="${C.ln}"/><g class="em"><circle cx="150" cy="100" r="18" fill="none" stroke="${C.lit}" stroke-width="2"/><path d="M142 108l8-16 8 16" fill="none" stroke="${C.lit}" stroke-width="2"/></g>`);
    c.A($(s, '.em'), [{ opacity: .12 }, { opacity: one(.2 + .7 * c.k) }, { opacity: .12 }], 2000, 0, E.io, { iterations: 3 });
  },
  gm(s, c) {
    s.innerHTML = SVG(`<path d="M60 140L150 64L240 132" stroke="${C.line}" stroke-width="6" fill="none"/><circle cx="60" cy="140" r="14" fill="${C.blue}"/><circle cx="240" cy="132" r="14" fill="${C.yel}"/><circle cx="150" cy="64" r="14" fill="${C.paper}" stroke="${C.ink}" stroke-width="2"/><circle class="br" cx="150" cy="64" r="21" fill="none" stroke="${C.ink}" stroke-width="2" ${org(150, 64)}/><rect class="pc" x="139" y="53" width="22" height="22" fill="${C.red}" style="opacity:0"/>`);
    const br = c.A($(s, '.br'), [{ opacity: 0, transform: 'scale(.92)' }, { opacity: one(.25 + .6 * c.k), transform: `scale(${1 + .08 * c.k})` }, { opacity: 0, transform: 'scale(.92)' }], 1600, 0, E.io, { iterations: Infinity, fill: 'none' });
    const place = () => { br.cancel(); $(s, '.br').style.opacity = 0; c.A($(s, '.pc'), [{ opacity: 0, transform: 'translateY(-34px)' }, { opacity: 1, transform: 'none' }], 420, 0, E.mech, { fill: 'forwards' }); };
    s.onclick = place; c.later(place, 4800);
  } },
{ area: 5, title: 'Lit from within', ref: 'REF-032 · 23.0–25.4 s (wordmark lights)', kind: 'O', ctx: 'modal', where: 'Start · wordmark',
  obs: 'The wordmark lights from inside: outlines first, then the full letterforms.',
  chor: '~0.8 s: outline ~0.3 s, fill ~0.5 s, ease-in-out; then holds.',
  app: 'Start screen: GRID MASTER draws as ink outlines, then fills left to right through a mask (P-M17). Lit means filled with ink on paper, not glowing.',
  impl: 'Two stacked copies: -webkit-text-stroke outline, then a filled copy revealed by clip-path inset. One clip-path animation.',
  ref_(s, c) {
    s.innerHTML = `<div class="abs wm o" style="color:transparent;-webkit-text-stroke:1.2px ${C.yl};font:700 52px var(--f-t);opacity:0">WAKE</div><div class="abs wm f" style="color:${C.yl};font:700 52px var(--f-t);opacity:0">WAKE</div>`;
    c.A($(s, '.o'), [{ opacity: 0 }, { opacity: 1 }], 300, 300, E.io);
    c.A($(s, '.f'), [{ opacity: 0 }, { opacity: one(c.k) }], 500, 600, E.io);
  },
  gm(s, c) {
    s.innerHTML = `<div class="abs wm o" style="color:transparent;-webkit-text-stroke:1.2px ${C.ink};font:700 34px var(--f-d);letter-spacing:.06em;opacity:0">GRID MASTER</div><div class="abs wm f" style="color:${C.ink};font:700 34px var(--f-d);letter-spacing:.06em;clip-path:inset(0 100% 0 0)">GRID MASTER</div><div class="abs sq" style="left:142px;top:126px;width:16px;height:16px;background:${C.red};transform:scale(0)"></div>`;
    c.A($(s, '.o'), [{ opacity: 0 }, { opacity: 1 }], 300, 300, E.io);
    c.A($(s, '.f'), [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], 700 / Math.max(.4, c.k), 600, E.io, { fill: 'forwards' });
    c.A($(s, '.sq'), [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 220, 1400, E.mech, { fill: 'forwards' });
  } },
{ area: 5, title: 'One lit choice', ref: 'REF-032 · 40.7–41.9 s, 100.0–101.1 s (gear selector)', kind: 'O', ctx: 'modal', where: 'Setup · player count',
  obs: 'The current gear letter is lit from inside and the selector top glows white; the other letters are unlit. Switching moves the light, it does not add one.',
  chor: 'Instant switch; one lit letter at any time.',
  app: 'Setup choices (player count, map): the chosen square fills yellow from its centre while the old fill shrinks away in the same 180 ms. One light, moved. Tap to choose.',
  impl: 'transform: scale on an inner fill element in each option; no border changes, no reflow.',
  ref_(s, c) {
    const L = ['R', 'N', 'D'];
    s.innerHTML = L.map((t, i) => `<div class="abs mono lt" style="left:120px;top:${48 + i * 36}px;font-size:22px;color:${i === 1 ? C.lit : C.dim}">${t}</div>`).join('') + `<div class="abs kt" style="left:168px;top:70px;width:56px;height:56px;border-radius:50%;background:#2c2c2b;box-shadow:inset 0 0 0 3px #444"></div>`;
    const lt = $$(s, '.lt'), kt = $(s, '.kt');
    c.later(() => { lt.forEach((l, i) => l.style.color = i === 2 ? C.lit : C.dim); c.A(kt, [{ background: '#2c2c2b' }, { background: `rgb(${200 + 40 * one(c.k)},${200 + 40 * one(c.k)},${195 + 40 * one(c.k)})` }], 120, 0, E.out, { fill: 'forwards' }); }, 700);
  },
  gm(s, c) {
    s.innerHTML = `<div class="lab" style="left:42px;top:50px">Players</div>` + [3, 4, 5, 6].map((n, i) => `<div class="abs op" data-i="${i}" style="left:${42 + i * 56}px;top:70px;width:48px;height:48px;border:2px solid ${C.ink}"><i class="abs fl" style="inset:0;background:${C.yel};transform:scale(${i ? 0 : 1})"></i><b class="mono abs" style="inset:0;display:grid;place-items:center;font-size:20px;color:${C.ink}">${n}</b></div>`).join('');
    const fl = $$(s, '.fl'); let cur = 0;
    const pick = i => { if (i === cur) return; const d = 180 / Math.max(.5, c.k); c.A(fl[cur], [{ transform: 'scale(1)' }, { transform: 'scale(0)' }], d, 0, E.in, { fill: 'forwards' }); c.A(fl[i], [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], d, 0, E.out, { fill: 'forwards' }); cur = i; };
    $$(s, '.op').forEach(o => o.onclick = () => pick(+o.dataset.i));
    c.later(() => pick(1), 500); c.later(() => pick(2), 1300);
  } },
{ area: 5, title: 'Thresholds change the colour, not the shape', ref: 'REF-032 · 44.5–44.9 s (top arc)', kind: 'O', ctx: 'modal', where: 'Auction · bid against cash',
  obs: 'The arc over the speedometer switches blue → yellow → red as the value nears a limit; near 94–99 it flickers between red and yellow.',
  chor: 'Colour switches are instant (no fade); the flicker is a few frames at the boundary.',
  app: 'The bid bar fills; when the bid passes your cash it turns red at once and the cash line stays visible. No flicker in GM2 (a single hard switch reads better on paper).',
  impl: 'Width as transform: scaleX; background-color set on the frame the threshold is crossed (instant, no transition).',
  ref_(s, c) {
    s.innerHTML = SVG(`<path d="${arc(150, 115, 72, -120, 120)}" fill="none" stroke="${C.dim}" stroke-width="8"/><path class="ar" d="${arc(150, 115, 72, -120, 120)}" fill="none" stroke="${C.bl}" stroke-width="8"/>`);
    const ar = $(s, '.ar'), D = 2000;
    draw(c, ar, .15, .97, D, 300, E.lin);
    c.later(() => ar.setAttribute('stroke', C.yl), 300 + D * .5);
    c.later(() => ar.setAttribute('stroke', C.rd), 300 + D * .8);
    if (c.k > .3) [0, 1, 2].forEach(i => { c.later(() => ar.setAttribute('stroke', C.yl), 300 + D * .86 + i * 120); c.later(() => ar.setAttribute('stroke', C.rd), 300 + D * .86 + i * 120 + 60); });
  },
  gm(s, c) {
    s.innerHTML = `<div class="lab" style="left:30px;top:62px">Bid</div><div class="abs" style="left:30px;top:80px;width:240px;height:28px;border:2px solid ${C.ink}"><i class="br abs" style="left:0;top:0;bottom:0;width:100%;background:${C.ink};transform-origin:0 0;transform:scaleX(.3)"></i></div><div class="abs" style="left:${30 + 240 * .66}px;top:72px;width:2px;height:44px;background:${C.red}"></div><div class="lab" style="left:${30 + 240 * .66 - 14}px;top:122px;color:${C.red}">Cash 24</div><div class="mono abs bv" style="left:30px;top:122px;font-size:20px;color:${C.ink}">11</div>`;
    const br = $(s, '.br'), bv = $(s, '.bv'), D = 1800;
    c.A(br, [{ transform: 'scaleX(.3)' }, { transform: 'scaleX(.8)' }], D, 300, E.lin, { fill: 'forwards' });
    c.count(bv, 11, 29, D, 300, EF.lin);
    c.later(() => { br.style.background = C.red; bv.style.color = C.red; }, 300 + D * (.66 - .3) / .5);
  } },
{ area: 5, title: 'Only the next action blinks', ref: 'REF-032 · 109.3–109.9 s (“Release brake”)', kind: 'O', ctx: 'rail', where: 'Action rail · Continue',
  obs: 'The single instruction blinks hard on and off; nothing else on the display moves.',
  chor: '~0.4 s period, hard on/off (step, not fade).',
  app: 'When the game waits on you, only Continue blinks its outline twice, then holds solid (frequency damping, P-M20). Never a permanent blink.',
  impl: 'steps() easing on opacity of an outline element, iterations: 2. Everything else static.',
  ref_(s, c) {
    s.innerHTML = `<div class="abs bx" style="left:70px;top:80px;width:160px;height:40px;border:2px solid ${C.amb};border-radius:8px;display:grid;place-items:center;color:${C.amb};font:600 13px var(--f-t);letter-spacing:.08em">RELEASE</div>`;
    c.A($(s, '.bx'), [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: one(1 - c.k), offset: .5 }, { opacity: one(1 - c.k) }], 400, 300, E.lin, { iterations: 4, fill: 'none' });
  },
  gm(s, c) {
    s.innerHTML = `<div class="abs" style="left:40px;top:40px;width:220px;height:30px;border:1.5px solid ${C.line}"></div><div class="abs" style="left:40px;top:76px;width:220px;height:30px;border:1.5px solid ${C.line}"></div>` + key(40, 122, 220, 44, 'CONTINUE') + `<div class="abs ol" style="left:34px;top:116px;width:228px;height:52px;border:2px solid ${C.ink}"></div>`;
    c.A($(s, '.ol'), [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: one(1 - c.k), offset: .5 }, { opacity: one(1 - c.k) }], 400, 300, E.lin, { iterations: 2, fill: 'none' });
  } },
// ── 7 Sequential activation and energy ────────────────────────────────
{ area: 6, title: 'Wake in order of importance', ref: 'REF-032 · 25.5–28.9 s (binnacle wake)', kind: 'O', ctx: 'top', where: 'Game start · desk',
  obs: 'Instruments wake one after another: centre needle first, then the left needle (~27.7 s), the right display builds cell by cell (~27.8 s), then the left scale fills (~28.0 s).',
  chor: 'Staggers of ~0.1–0.3 s between parts; ~2.5 s in all; the most important instrument first.',
  app: 'At game start the desk wakes in reading order: cash plate, turn order, then rival cards, each mask-revealed from below. Stagger 140 ms (intensity scales it).',
  impl: 'clip-path inset + translateY per plate, delays i × 140 ms. Total under 700 ms in GM2 (the film’s 2.5 s is ceremony).',
  ref_(s, c) {
    const st = Math.max(.2, c.k);
    s.innerHTML = SVG(`<circle cx="150" cy="96" r="54" fill="none" stroke="${C.dim}" stroke-width="2"/><circle cx="58" cy="110" r="36" fill="none" stroke="${C.dim}" stroke-width="2"/><circle cx="242" cy="110" r="36" fill="none" stroke="${C.dim}" stroke-width="2"/><line class="n1" x1="150" y1="96" x2="150" y2="52" stroke="${C.amb}" stroke-width="3" stroke-linecap="round" ${org(150, 96, 'rotate(-150deg)')}/><line class="n2" x1="58" y1="110" x2="58" y2="82" stroke="${C.lit}" stroke-width="2.5" stroke-linecap="round" ${org(58, 110, 'rotate(-150deg)')} opacity="0"/><path class="a2" d="${arc(58, 110, 36, -120, 60)}" fill="none" stroke="${C.grn}" stroke-width="4"/>${[[242, 92], [224, 110], [242, 110], [260, 110], [242, 128]].map(p => `<rect class="g" x="${p[0] - 6}" y="${p[1] - 6}" width="12" height="12" fill="none" stroke="${C.yl}" stroke-width="2" style="opacity:0"/>`).join('')}`);
    c.A($(s, '.n1'), [{ transform: 'rotate(-150deg)', opacity: 0 }, { opacity: 1, offset: .1 }, { transform: 'rotate(-20deg)', opacity: 1 }], 1300, 200, E.io, { fill: 'forwards' });
    c.A($(s, '.n2'), [{ transform: 'rotate(-150deg)', opacity: 0 }, { transform: 'rotate(-60deg)', opacity: 1 }], 600, 200 + 1200 * st, E.out, { fill: 'forwards' });
    $$(s, '.g').forEach((g, i) => c.A(g, [{ opacity: 0 }, { opacity: 1 }], 60, 200 + 1700 * st + i * 90 * st, E.lin));
    draw(c, $(s, '.a2'), 0, .7, 700, 200 + 2000 * st, E.out);
  },
  gm(s, c) {
    s.innerHTML = `<div class="abs pz" style="left:20px;top:40px;width:120px;height:120px;background:${C.ink};color:${C.paper}"><div class="lab" style="left:12px;top:12px;color:${C.mute}">Elektro</div><div class="mono abs" style="left:12px;bottom:8px;font-size:40px">50</div></div><div class="abs pz" style="left:160px;top:40px;width:120px;height:36px;display:flex;gap:4px">${[C.red, C.blue, C.yel, C.ink].map(x => `<i style="flex:1;background:${x}"></i>`).join('')}</div><div class="abs pz" style="left:160px;top:88px;width:120px;height:32px;border:2px solid ${C.ink}"></div><div class="abs pz" style="left:160px;top:128px;width:120px;height:32px;border:2px solid ${C.ink}"></div>`;
    $$(s, '.pz').forEach((p, i) => c.A(p, [{ clipPath: 'inset(100% 0 0 0)', transform: 'translateY(8px)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }], 360, 300 + i * 140 * Math.max(.2, c.k), E.out));
  } },
{ area: 6, title: 'Energy runs along the network', ref: 'REF-032 · 21.3–31 s (key → selector → wordmark → instruments)', kind: 'O', ctx: 'board', where: 'Power phase · plant → rails → cities',
  obs: 'Light hands over from part to part: key goes dark as the selector lights, then the wordmark, then the instruments. One active place at a time.',
  chor: 'Each hand-over ~0.4 s crossfade; ~1–2 s between links (film editing). In the reference the light moves; it does not accumulate.',
  app: 'Power phase: the plant lights, light runs along each rail in turn, cities light ring by ring from the plant (compatible with DEC-010). Here the light accumulates: what is powered stays lit.',
  impl: 'Rails as SVG strokes drawn by dashoffset (300 ms each), city fills by opacity; delays from graph distance. No canvas.',
  ref_(s, c) {
    const X = [50, 117, 184, 251];
    s.innerHTML = SVG(`<path d="M50 100H251" stroke="${C.dim}" stroke-width="2"/>${X.map(x => `<circle cx="${x}" cy="100" r="18" fill="#2c2c2b"/><circle class="nd" cx="${x}" cy="100" r="18" fill="${C.yl}" style="opacity:0"/>`).join('')}`);
    const nd = $$(s, '.nd'), gap = 700 / Math.max(.4, c.k);
    nd.forEach((n, i) => { c.A(n, [{ opacity: 0 }, { opacity: 1 }], 400, 300 + i * gap, E.io, { fill: 'forwards' }); if (i < 3) c.later(() => c.A(n, [{ opacity: 1 }, { opacity: 0 }], 400, 0, E.io, { fill: 'forwards' }), 300 + (i + 1) * gap); });
  },
  gm(s, c) {
    const P = { p: [60, 100], a: [140, 60], b: [140, 140], d: [230, 60] };
    const R = [['p', 'a'], ['p', 'b'], ['a', 'd']];
    s.innerHTML = SVG(`${R.map(([u, v]) => `<path d="M${P[u]} L${P[v]}" stroke="${C.line}" stroke-width="6"/><path class="rl" d="M${P[u]} L${P[v]}" stroke="${C.yel}" stroke-width="6"/>`).join('')}<rect x="44" y="84" width="32" height="32" fill="${C.ink}"/><rect class="pl" x="50" y="90" width="20" height="20" fill="${C.yel}" style="opacity:0"/>${['a', 'b', 'd'].map(k => `<circle cx="${P[k][0]}" cy="${P[k][1]}" r="14" fill="${C.paper}" stroke="${C.ink}" stroke-width="2"/><circle class="ct" cx="${P[k][0]}" cy="${P[k][1]}" r="14" fill="${C.red}" style="opacity:0"/>`).join('')}`);
    const g = 340 / Math.max(.4, c.k), rl = $$(s, '.rl'), ct = $$(s, '.ct');
    c.A($(s, '.pl'), [{ opacity: 0 }, { opacity: 1 }], 200, 300, E.out, { fill: 'forwards' });
    rl.forEach(p => { p.style.strokeDashoffset = '999px'; });
    draw(c, rl[0], 0, 1, g, 500, E.in); draw(c, rl[1], 0, 1, g, 500, E.in); draw(c, rl[2], 0, 1, g, 500 + g + 120, E.in);
    [[0, 500 + g], [1, 500 + g], [2, 500 + 2 * g + 120]].forEach(([i, t]) => c.A(ct[i], [{ opacity: 0 }, { opacity: 1 }], 160, t, E.out, { fill: 'forwards' }));
  } },
{ area: 6, title: 'Energy builds, then releases', ref: 'REF-032 · 108.3–109.4 s (power-potential sector)', kind: 'O', ctx: 'board', where: 'Power phase · plant capacity',
  obs: 'A sector on the gauge fills clockwise from zero to the top, getting faster as it goes; then the launch instruction appears.',
  chor: '~1.1 s, ease-in (accelerating); the fill reaches the top before anything else happens.',
  app: 'A plant fires: the capacity wedge on its card fills, accelerating, and only when it is full do the cities it powers light (one by one, 90 ms apart).',
  impl: 'A circle with stroke-width = radius drawn by dashoffset gives a pie; ease-in; the city squares then fade in on staggered delays.',
  ref_(s, c) {
    s.innerHTML = SVG(`<circle cx="150" cy="100" r="62" fill="#2c2c2b"/><circle class="pie" cx="150" cy="100" r="31" fill="none" stroke="${C.amb}" stroke-width="62" transform="rotate(-90 150 100)"/>`);
    draw(c, $(s, '.pie'), 0, one(.4 + .6 * c.k), 1100, 400, 'cubic-bezier(.55,0,1,.45)');
  },
  gm(s, c) {
    s.innerHTML = `<div class="abs" style="left:40px;top:36px;width:110px;height:130px;border:2.5px solid ${C.ink};background:${C.paper}"><div class="fut abs" style="left:10px;top:6px;font-size:34px;color:${C.ink}">21</div></div>` + SVG(`<circle cx="95" cy="128" r="24" fill="none" stroke="${C.line}" stroke-width="2"/><circle class="pie" cx="95" cy="128" r="12" fill="none" stroke="${C.yel}" stroke-width="24" transform="rotate(-90 95 128)"/>`) + [0, 1, 2].map(i => `<div class="abs ct" style="left:${180 + i * 30}px;top:110px;width:22px;height:22px;background:${C.red};opacity:.12"></div>`).join('') + `<div class="lab" style="left:180px;top:90px">Powers 3</div>`;
    const D = 900 / Math.max(.4, c.k);
    draw(c, $(s, '.pie'), 0, 1, D, 300, 'cubic-bezier(.55,0,1,.45)');
    $$(s, '.ct').forEach((n, i) => c.A(n, [{ opacity: .12 }, { opacity: 1 }], 120, 300 + D + 60 + i * 90, E.out, { fill: 'forwards' }));
  } },
{ area: 6, title: 'Conditions, not a progress bar', ref: 'REF-032 · 105.8–107.0 s (“Hold brake / Hold accelerator”)', kind: 'O', ctx: 'rail', where: 'Action rail · before Continue',
  obs: 'A checklist appears line by line; each line’s dot fills as its condition is met. Then the next instruction appears.',
  chor: 'Lines ~0.2 s apart; dots fill instantly; the following state only after every dot is filled.',
  app: 'Before ending a turn: “Plants fuelled”, “Network built” as two lines with squares; each square fills when true; Continue turns from outline to ink only when both are filled.',
  impl: 'Two class toggles plus one background swap on the key; lines enter with a 6 px rise, 200 ms apart.',
  ref_(s, c) {
    s.innerHTML = ['HOLD BRAKE', 'HOLD ACCELERATOR'].map((t, i) => `<div class="abs ln" style="left:70px;top:${70 + i * 34}px;display:flex;gap:10px;align-items:center;color:${C.amb};font:600 12px var(--f-t);opacity:0"><i class="dt" style="width:12px;height:12px;border-radius:50%;border:2px solid ${C.amb};display:block"></i>${t}</div>`).join('');
    const ln = $$(s, '.ln'), dt = $$(s, '.dt');
    ln.forEach((l, i) => c.A(l, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 200, 300 + i * 200, E.out));
    [0, 1].forEach(i => c.later(() => dt[i].style.background = C.amb, 1000 + i * 700 / Math.max(.4, c.k)));
  },
  gm(s, c) {
    s.innerHTML = ['Plants fuelled', 'Network built'].map((t, i) => `<div class="abs ln" style="left:50px;top:${44 + i * 34}px;display:flex;gap:10px;align-items:center;color:${C.ink};font:600 14px var(--f-t);opacity:0"><i class="sq" style="width:16px;height:16px;border:2px solid ${C.ink};display:block"></i>${t}</div>`).join('') + key(50, 124, 200, 42, 'CONTINUE', C.paper, C.mute);
    const ln = $$(s, '.ln'), sq = $$(s, '.sq'), k = $(s, '.key'); k.style.border = `2px solid ${C.line}`;
    ln.forEach((l, i) => c.A(l, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 200, 300 + i * 200, E.out));
    [0, 1].forEach(i => c.later(() => sq[i].style.background = C.ink, 1000 + i * 700 / Math.max(.4, c.k)));
    c.later(() => c.A(k, [{ background: C.paper, color: C.mute, borderColor: C.line }, { background: C.ink, color: C.paper, borderColor: C.ink }], 180, 0, E.out, { fill: 'forwards' }), 1000 + 700 / Math.max(.4, c.k) + 150);
  } },
// ── 8 Material feedback ───────────────────────────────────────────────
{ area: 7, title: 'Heavy things seat without bounce', ref: 'REF-032 · 16.5–19.0 s (key docks)', kind: 'O', ctx: 'modal', where: 'Setup · company seat',
  obs: 'The key slides diagonally into its recess, decelerates and seats. No bounce, no overshoot.',
  chor: '~1.3 s on film, strong ease-out; the last third is very slow (the weight).',
  app: 'Choosing a company: its card slides into the seat on the desk and stops dead; the contact shadow tightens as it lands. 600 ms, MECH curve.',
  impl: 'transform on the card and on a separate shadow element (no box-shadow animation, no blur filter).',
  ref_(s, c) {
    s.innerHTML = `<div class="abs" style="left:95px;top:55px;width:110px;height:90px;border-radius:20px;background:#121212;box-shadow:inset 0 0 0 1px ${C.ln}"></div><div class="ky abs" style="left:110px;top:65px;width:80px;height:70px;border-radius:14px;background:${C.yl}"></div>`;
    c.A($(s, '.ky'), [{ transform: `translate(${-120 * c.k}px,${-80 * c.k}px) rotate(${-8 * c.k}deg)` }, { transform: 'none' }], 1300, 300, E.out);
  },
  gm(s, c) {
    s.innerHTML = `<div class="abs" style="left:100px;top:50px;width:100px;height:100px;border:2px dashed ${C.line};box-sizing:border-box"></div><div class="sh abs" style="left:104px;top:55px;width:100px;height:100px;background:#16161626"></div><div class="cd abs" style="left:100px;top:50px;width:100px;height:100px;background:${C.blue};display:grid;place-items:center;color:${C.paper};font:700 15px var(--f-d);letter-spacing:.08em">NORD</div>`;
    const dx = -130 * c.k, dy = -70 * c.k;
    c.A($(s, '.cd'), [{ transform: `translate(${dx}px,${dy}px) scale(1.05)` }, { transform: 'none' }], 600, 300, E.mech);
    c.A($(s, '.sh'), [{ transform: `translate(${dx + 12}px,${dy + 16}px) scale(1.1)`, opacity: .4 }, { transform: 'none', opacity: 1 }], 600, 300, E.mech);
  } },
{ area: 7, title: 'Every part is an object', ref: 'REF-034 · exhibition b-roll (exploded components)', kind: 'I', ctx: 'modal', where: 'How to play · city piece',
  obs: 'Components are shown apart on white plates: bezels, lenses, rings and knobs as finished objects, graded by material. No motion is shown.',
  chor: 'Interpretation: parts held apart, then assembled bottom-up, 120 ms stagger, 500 ms each, MECH, no overshoot (rigid parts).',
  app: 'How to play: a city piece takes itself apart into plate, ceramic body and pigment ring, then assembles. Explains what the board pieces are made of.',
  impl: 'Three layers with translateY; stagger by layer order. Pure transforms.',
  ref_(s, c) {
    const L = [['#555', 110, 20], ['#9a978f', 90, 14], ['#d9d6ce', 70, 24], ['#e8e6e0', 46, 10]];
    s.innerHTML = L.map((l, i) => `<div class="abs pt" style="left:${150 - l[1] / 2}px;top:${150 - L.slice(0, i + 1).reduce((a, b) => a + b[2], 0)}px;width:${l[1]}px;height:${l[2]}px;background:${l[0]};border-radius:6px"></div>`).join('');
    $$(s, '.pt').forEach((p, i) => c.A(p, [{ transform: `translateY(${-i * 22 * c.k}px)` }, { transform: `translateY(${-i * 22 * c.k}px)`, offset: .3 }, { transform: 'none' }], 1300, 200 + (3 - i) * 0, E.mech));
  },
  gm(s, c) {
    s.innerHTML = `<div class="abs pt" style="left:90px;top:138px;width:120px;height:14px;background:#e4ddcc;border:1.5px solid ${C.ink}"></div><div class="abs pt" style="left:120px;top:96px;width:60px;height:42px;background:${C.red}"></div><div class="abs pt" style="left:132px;top:84px;width:36px;height:12px;background:${C.ink}"></div>` + ['Plate', 'Ceramic body', 'Pigment ring'].map((t, i) => `<div class="lab tg" style="left:224px;top:${140 - i * 30}px;opacity:0">${t}</div>`).join('');
    const pt = $$(s, '.pt'), tg = $$(s, '.tg'), k = c.k;
    pt.forEach((p, i) => { c.A(p, [{ transform: 'none' }, { transform: `translateY(${-i * 26 * k}px)` }], 500, 300 + i * 100, E.mech, { fill: 'forwards' }); c.A(p, [{ transform: `translateY(${-i * 26 * k}px)` }, { transform: 'none' }], 500, 2000 + (2 - i) * 120, E.mech, { fill: 'forwards' }); });
    tg.forEach((t, i) => { c.A(t, [{ opacity: 0 }, { opacity: 1 }], 200, 900 + i * 100, E.out, { fill: 'forwards' }); c.A(t, [{ opacity: 1 }, { opacity: 0 }], 150, 1900, E.in, { fill: 'forwards' }); });
  } },
// ── 9 Object permanence and spatial continuity ────────────────────────
{ area: 8, title: 'The display turns to you', ref: 'REF-032 · 60.2–62.0 s; REF-033 · 457–459 s (display on its pivot)', kind: 'O', ctx: 'rail', where: 'Desk · hold a rival card (P-I18)',
  obs: 'The central display swivels on its ball joint toward the viewer; in the hands-on film it is moved by its handle. It turns; it never jumps.',
  chor: '~1.8 s on film, ease-in-out; a rotation about a fixed pivot.',
  app: 'Hold a rival card: it turns on its left edge toward you and grows from its slot; release turns it back. The card keeps its identity throughout. Hold the GM2 card.',
  impl: 'perspective on the parent, rotateY + scale on the card (transform-origin at the pivot edge). Pointer down/up.',
  ref_(s, c) {
    s.style.perspective = '600px';
    s.innerHTML = `<div class="abs" style="left:146px;top:150px;width:8px;height:40px;background:#555"></div><div class="dp abs" style="left:80px;top:40px;width:140px;height:110px;border-radius:14px;background:#2c2c2b;box-shadow:inset 0 0 0 3px #3e3e3c;transform-origin:50% 100%;transform:rotateY(${-32 * c.k}deg)"><div class="abs" style="inset:14px;border-radius:6px;background:#1a1a19"></div></div>`;
    c.A($(s, '.dp'), [{ transform: `rotateY(${-32 * c.k}deg)` }, { transform: 'rotateY(0deg)' }], 1800, 300, E.io, { fill: 'forwards' });
  },
  gm(s, c) {
    s.style.perspective = '700px';
    s.innerHTML = `<div class="abs" style="left:190px;top:30px;width:90px;height:44px;border:1.5px dashed ${C.line}"></div><div class="cd abs" style="left:190px;top:30px;width:90px;height:44px;border:2px solid ${C.ink};background:${C.paper};transform-origin:0 0"><div class="fut abs" style="left:8px;top:6px;font-size:12px;color:${C.ink}">VOLTA</div><div class="mono abs" style="left:8px;top:22px;font-size:13px;color:${C.ink}">38 · 7</div></div><div class="lab" style="left:190px;top:84px;color:${C.mute}">Hold</div>`;
    const cd = $(s, '.cd'), k = c.k, open = `translate(${-170 * k}px,${10 * k}px) scale(${1 + 1.2 * k})`; let an;
    const go = on => { an && an.cancel(); an = c.A(cd, on ? [{ transform: 'none' }, { transform: `${open} rotateY(-40deg)`, offset: .4 }, { transform: open }] : [{ transform: open }, { transform: `translate(${-60 * k}px,4px) scale(1.2) rotateY(-30deg)`, offset: .6 }, { transform: 'none' }], on ? 420 : 320, 0, on ? E.out : E.io, { fill: 'forwards' }); };
    cd.onpointerdown = () => go(true); cd.onpointerup = cd.onpointerleave = () => an && go(false);
    c.later(() => go(true), 400); c.later(() => go(false), 2000);
  } },
{ area: 8, title: 'The hands survive the change', ref: 'REF-032 · 69.7–71.0 s (multigraph hands)', kind: 'O', ctx: 'top', where: 'Desk · round and phase dial',
  obs: 'When the dial changes function, the same physical hands rotate to their new positions (to 12 o’clock). They never disappear and reappear.',
  chor: '~0.8 s, ease-in-out; markings beneath change around the moving hand.',
  app: 'One dial on the desk: its ink hand points at the round; when a phase begins, the ring’s markings change to the five phases and the same hand turns to the current phase.',
  impl: 'Hand = one SVG line rotated; the two marking sets crossfade (200 ms) while the hand rotates (600 ms). No hand duplication.',
  ref_(s, c) {
    s.innerHTML = SVG(`<circle cx="150" cy="100" r="64" fill="#e9e6de"/><g class="m1" stroke="#333" stroke-width="2">${ticks(150, 100, 54, 60, 0, 330, 11)}</g><g class="m2" style="opacity:0" stroke="#333" stroke-width="2">${ticks(150, 100, 48, 60, 0, 300, 6)}</g><line class="hh" x1="150" y1="100" x2="150" y2="70" stroke="#222" stroke-width="5" stroke-linecap="round" ${org(150, 100, 'rotate(-60deg)')}/><line class="mh" x1="150" y1="100" x2="150" y2="50" stroke="${C.rd}" stroke-width="3" stroke-linecap="round" ${org(150, 100, 'rotate(60deg)')}/>`);
    c.A($(s, '.hh'), [{ transform: 'rotate(-60deg)' }, { transform: 'rotate(0deg)' }], 800, 400, E.io, { fill: 'forwards' });
    c.A($(s, '.mh'), [{ transform: 'rotate(60deg)' }, { transform: `rotate(${360 * one(c.k) || 0.01}deg)` }], 800, 400, E.io, { fill: 'forwards' });
    c.A($(s, '.m1'), [{ opacity: 1 }, { opacity: 0 }], 300, 600, E.io, { fill: 'forwards' });
    c.A($(s, '.m2'), [{ opacity: 0 }, { opacity: 1 }], 300, 700, E.io, { fill: 'forwards' });
  },
  gm(s, c) {
    const PH = ['AUC', 'RES', 'BLD', 'PWR', 'BUR'];
    s.innerHTML = SVG(`<circle cx="110" cy="100" r="70" fill="none" stroke="${C.ink}" stroke-width="2"/><g class="m1">${[...Array(8)].map((_, i) => { const [x, y] = pt(110, 100, 56, i * 45); return `<text x="${x}" y="${y + 4}" text-anchor="middle" style="font:600 12px var(--f-n)" fill="${C.ink}">${i + 1}</text>`; }).join('')}</g><g class="m2" style="opacity:0">${PH.map((t, i) => { const [x, y] = pt(110, 100, 54, i * 72); return `<text x="${x}" y="${y + 4}" text-anchor="middle" style="font:700 10px var(--f-t)" fill="${C.ink}">${t}</text>`; }).join('')}</g><line class="hd" x1="110" y1="100" x2="110" y2="58" stroke="${C.red}" stroke-width="4" ${org(110, 100, 'rotate(135deg)')}/><circle cx="110" cy="100" r="6" fill="${C.ink}"/>`) + `<div class="lab lb" style="left:200px;top:90px">Round 4</div>`;
    c.A($(s, '.hd'), [{ transform: 'rotate(135deg)' }, { transform: `rotate(${360 + 0}deg)` }], 600 + 300 * (1 - one(c.k)), 600, E.io, { fill: 'forwards' });
    c.A($(s, '.m1'), [{ opacity: 1 }, { opacity: 0 }], 200, 650, E.io, { fill: 'forwards' });
    c.A($(s, '.m2'), [{ opacity: 0 }, { opacity: 1 }], 200, 800, E.io, { fill: 'forwards' });
    c.later(() => $(s, '.lb').textContent = 'Phase 1 · Auction', 800);
  } },
// ── 10 Control → display causality ────────────────────────────────────
{ area: 9, title: 'One light, handed over', ref: 'REF-032 · 21.3–21.7 s (key goes dark, selector lights)', kind: 'O', ctx: 'top', where: 'Desk · turn order hand-over',
  obs: 'The key’s yellow face goes dark in the same frames as the selector’s light comes on and “P” appears: the energy moves from one part to the next.',
  chor: '~0.4 s crossfade, simultaneous; the sum of light stays constant.',
  app: 'Turn hand-over: the light bar under the active player’s tile goes out while the next player’s lights, 400 ms, never both, never neither.',
  impl: 'Two opacity animations with identical timing; one element per tile.',
  ref_(s, c) {
    s.innerHTML = `<div class="abs" style="left:50px;top:60px;width:80px;height:80px;border-radius:14px;background:#2e2e2e"><div class="kf abs" style="inset:0;border-radius:14px;background:${C.yl}"></div></div><div class="abs" style="left:190px;top:60px;width:60px;height:80px;border-radius:30px;background:#2e2e2e"><div class="sd abs" style="left:24px;top:14px;width:12px;height:12px;border-radius:50%;background:${C.yl};opacity:0"></div><div class="pl abs mono" style="left:0;right:0;top:44px;text-align:center;color:${C.lit};font-size:18px;opacity:0">P</div></div>`;
    const d = 400 / Math.max(.4, c.k);
    c.A($(s, '.kf'), [{ opacity: 1 }, { opacity: 0 }], d, 600, E.io, { fill: 'forwards' });
    c.A($(s, '.sd'), [{ opacity: 0 }, { opacity: 1 }], d, 600, E.io, { fill: 'forwards' });
    c.A($(s, '.pl'), [{ opacity: 0 }, { opacity: 1 }], d, 600, E.io, { fill: 'forwards' });
  },
  gm(s, c) {
    const cols = [C.red, C.blue, C.yel, C.ink];
    s.innerHTML = cols.map((col, i) => `<div class="abs" style="left:${45 + i * 55}px;top:70px;width:44px;height:44px;background:${col}"></div><div class="lt abs" style="left:${45 + i * 55}px;top:122px;width:44px;height:6px;background:${C.ink};opacity:${i ? 0 : 1}"></div>`).join('');
    const L = $$(s, '.lt'), d = 400 / Math.max(.4, c.k);
    for (let i = 0; i < 3; i++) { c.A(L[i], [{ opacity: 1 }, { opacity: 0 }], d, 600 + i * 1100, E.io, { fill: 'forwards' }); c.A(L[i + 1], [{ opacity: 0 }, { opacity: 1 }], d, 600 + i * 1100, E.io, { fill: 'forwards' }); }
  } },
{ area: 9, title: 'Turn the control, the display answers', ref: 'REF-032 · 31.1–32.9 s (rotary on the wheel → mode display)', kind: 'O', ctx: 'top', where: 'Desk · phase plate',
  obs: 'The rotary turns from one position to the next; then, inside the display, the old label slides out sideways, the new one slides in, the box outline changes colour and the bars beside it stay.',
  chor: 'Control first (~0.6 s), display ~0.2–0.3 s after it, horizontal slide inside a persistent box; outline colour switches at the swap.',
  app: 'Continue is pressed (4 px travel), then the phase plate swaps its label inside the same frame and the phase pip moves one step. Never the display before the control.',
  impl: 'press() keyframes on the key; label pair with translateX/opacity in a clipped frame, delayed until the press has bottomed.',
  ref_(s, c) {
    const A = [-50, 0, 50], L = ['WET', 'DRY', 'SPORT'];
    s.innerHTML = SVG(`<g class="kn" ${org(80, 105, 'rotate(0deg)')}><circle cx="80" cy="105" r="26" fill="${C.rd}"/><rect x="77" y="78" width="6" height="18" fill="#fff" opacity=".85"/></g>${L.map((t, i) => { const [x, y] = pt(80, 105, 44, A[i]); return `<text class="lb" x="${x}" y="${y + 4}" text-anchor="middle" style="font:600 10px var(--f-t)" fill="${i === 1 ? C.grn : C.ln}">${t}</text>`; }).join('')}`) +
      `<div class="abs bx" style="left:150px;top:84px;width:96px;height:34px;border:2px solid ${C.grn};border-radius:6px;overflow:hidden"><div class="l1 abs" style="inset:0;display:grid;place-items:center;color:${C.grn};font:700 14px var(--f-t)">DRY</div><div class="l2 abs" style="inset:0;display:grid;place-items:center;color:${C.amb};font:700 14px var(--f-t);opacity:0">SPORT</div></div><div class="abs" style="left:254px;top:92px;display:flex;gap:3px"><i style="width:6px;height:18px;background:#ddd"></i><i style="width:6px;height:18px;background:#ddd"></i><i style="width:6px;height:18px;background:#555"></i></div>`;
    const d = 50 * c.k;
    c.A($(s, '.kn'), [{ transform: 'rotate(0deg)' }, { transform: 'rotate(50deg)' }], 600, 300, E.io, { fill: 'forwards' });
    c.later(() => { const lb = $$(s, '.lb'); lb[1].setAttribute('fill', C.ln); lb[2].setAttribute('fill', C.amb); }, 900);
    c.A($(s, '.l1'), [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-d}px)`, opacity: 0 }], 250, 1100, E.in, { fill: 'forwards' });
    c.A($(s, '.l2'), [{ transform: `translateX(${d}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 250, 1250, E.out, { fill: 'forwards' });
    c.later(() => $(s, '.bx').style.borderColor = C.amb, 1250);
  },
  gm(s, c) {
    s.innerHTML = key(24, 118, 100, 38, 'CONTINUE') + `<div class="abs" style="left:140px;top:60px;width:140px;height:44px;border:2px solid ${C.ink};overflow:hidden"><div class="l1 abs ph">AUCTION</div><div class="l2 abs ph" style="opacity:0">RESOURCES</div></div><div class="abs" style="left:140px;top:116px;display:flex;gap:6px">${[0, 1, 2, 3, 4].map(i => `<i class="pp" style="display:block;width:20px;height:8px;border:1.5px solid ${C.ink};background:${i ? 'transparent' : C.ink}"></i>`).join('')}</div>`;
    const k = $(s, '.key'), d = 60 * c.k; k.style.boxShadow = '0 4px 0 #0000004d';
    press(c, k, 400);
    c.A($(s, '.l1'), [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-d}px)`, opacity: 0 }], 200, 600, E.in, { fill: 'forwards' });
    c.A($(s, '.l2'), [{ transform: `translateX(${d}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 260, 680, E.out, { fill: 'forwards' });
    c.later(() => { const pp = $$(s, '.pp'); pp[0].style.background = 'transparent'; pp[1].style.background = C.ink; }, 680);
  } },
{ area: 9, title: 'Feedback appears at the hand', ref: 'REF-032 · 74.5–76.9 s (climate toggle and value pill)', kind: 'O', ctx: 'modal', where: 'Auction · bid toggle',
  obs: 'A toggle is used and a value pill appears in a vertical track right above it: white “20°”, then red “21°” when raised, later “22°”.',
  chor: 'Pill rises ~0.3 s; each step moves the pill and changes the figure; colour switches instantly with direction/limit.',
  app: 'A bid rocker: flick up or down; the bid pill rides in a short track directly above the rocker, not in a far-away panel, and turns red when the bid passes your cash. Tap the upper or lower half.',
  impl: 'translateY of the pill mapped from the value; text and background set per step. Tap targets ≥ 44 pt.',
  ref_(s, c) {
    s.innerHTML = `<div class="abs" style="left:140px;top:30px;width:20px;height:90px;border-radius:10px;background:#2c2c2b"></div><div class="pl abs mono" style="left:130px;top:96px;width:40px;height:24px;border-radius:12px;background:#e9e6de;color:#222;display:grid;place-items:center;font-size:12px;opacity:0">20°</div><div class="tg abs" style="left:142px;top:140px;width:16px;height:36px;border-radius:8px;background:#cfccc4;transform-origin:50% 100%"></div>`;
    const pl = $(s, '.pl'), tg = $(s, '.tg'), st = 22 * c.k;
    c.A(pl, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 300, 300, E.out, { fill: 'forwards' });
    [1, 2].forEach(i => { const t = 900 + (i - 1) * 900; c.A(tg, [{ transform: 'none' }, { transform: 'rotate(-18deg)', offset: .4 }, { transform: 'none' }], 300, t, E.out);
      c.later(() => { pl.textContent = (20 + i) + '°'; pl.style.background = C.rd; pl.style.color = '#fff'; c.A(pl, [{ transform: `translateY(${-(i - 1) * st}px)` }, { transform: `translateY(${-i * st}px)` }], 200, 0, E.out, { fill: 'forwards' }); }, t + 120); });
  },
  gm(s, c) {
    s.innerHTML = `<div class="abs" style="left:136px;top:18px;width:28px;height:96px;border:1.5px solid ${C.line}"></div><div class="pl abs mono" style="left:120px;top:90px;width:60px;height:26px;background:${C.ink};color:${C.paper};display:grid;place-items:center;font-size:15px">22</div><div class="abs rk" style="left:126px;top:126px;width:48px;height:64px;border:2px solid ${C.ink};display:grid;grid-template-rows:1fr 1fr"><b class="up" style="display:grid;place-items:center;font:700 14px var(--f-t)">+</b><b class="dn" style="display:grid;place-items:center;font:700 14px var(--f-t);border-top:1.5px solid ${C.ink}">−</b></div><div class="lab" style="left:190px;top:96px;color:${C.mute}">Cash 24</div>`;
    const pl = $(s, '.pl'), rk = $(s, '.rk'); let v = 22;
    const set = d => { const nv = Math.max(12, Math.min(28, v + d)); if (nv === v) return; const y0 = -(v - 22) * 9, y1 = -(nv - 22) * 9; v = nv;
      c.A(rk, [{ transform: 'none' }, { transform: `rotateX(${d > 0 ? 14 : -14}deg)`, offset: .35 }, { transform: 'none' }], 240, 0, E.out);
      pl.textContent = v; pl.style.background = v > 24 ? C.red : C.ink; c.A(pl, [{ transform: `translateY(${y0 * c.k}px)` }, { transform: `translateY(${y1 * c.k}px)` }], 200, 0, E.out, { fill: 'forwards' }); };
    $(s, '.up').onclick = () => set(1); $(s, '.dn').onclick = () => set(-1);
    [0, 1, 2].forEach(i => c.later(() => set(1), 500 + i * 650));
  } },
];
