/* Endgame Studio: the shared kit. One 2D canvas, every frame a pure function of t, so play, pause, scrub, speed, skip and
   Cancel (the notice run backwards) are the same call. No WebGL, no ctx.filter (Safari has none), no per-frame blur. */
import { OUTCOMES } from './data.js'; import { GEO } from './media/geo.js';

export const W = 1180, H = 820;
export const C = { paper: '#EEEDE8', paper2: '#E3E0D7', paper3: '#D5D1C6', stone: '#B3AD9F', grey: '#6A665F', ink: '#161616', ink2: '#3A3936', red: '#D7301F', yellow: '#F1BE00', blue: '#1E4D9F', white: '#FFFFFF' };
export const CO = { kohle: ['Brown', '#7A4A2A', '#FFFFFF'], eco: ['Green', '#1D7F55', '#FFFFFF'], petro: ['Blue', '#1E4D9F', '#FFFFFF'], atom: ['Yellow', '#F1BE00', '#161616'], netz: ['Red', '#D7301F', '#FFFFFF'], recy: ['Orange', '#E26B12', '#161616'] };
export const FD = "Futura, 'Futura PT', 'Century Gothic', 'Avenir Next', sans-serif", FT = "Barlow, 'Avenir Next', sans-serif", FN = "'IBM Plex Mono', 'SF Mono', ui-monospace, monospace";

/* ---------- time ---------- */
export const clamp = (k, a = 0, b = 1) => k < a ? a : k > b ? b : k, lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
export const bez = (x1, y1, x2, y2) => (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let a = 0, b = 1, u = x; const f = (p, q, s) => 3 * (1 - s) ** 2 * s * p + 3 * (1 - s) * s * s * q + s ** 3;
  for (let i = 0; i < 22; i++) { u = (a + b) / 2; if (f(x1, x2, u) < x) a = u; else b = u; } return f(y1, y2, u); };
/* MECH: the approved direction for GM2 motion (DEC-118). DRAW: the opening's pen. DROP: free fall. */
export const MECH = bez(.7, 0, .2, 1), DRAW = bez(.16, 1, .3, 1), OUT = (k) => 1 - (1 - clamp(k)) ** 3, IN = (k) => clamp(k) ** 3, IO = (k) => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2, DROP = (k) => clamp(k) ** 2;
/* eased segment: E(t, from, to, ease) runs 0 → 1 */
export const E = (t, a, b, e = MECH) => e(seg(t, a, b));
/* step response of a damped spring: 0 at s = 0, settles on 1. f in Hz, z = damping (1 = no overshoot) */
export const spring = (s, f = 2.2, z = .45) => { if (s <= 0) return 0; const w = 2 * Math.PI * f; if (z >= 1) return 1 - Math.exp(-w * s) * (1 + w * s); const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * s) * (Math.cos(d * s) + z * w / d * Math.sin(d * s)); };
/* a knock: a short decaying push after something heavy lands (px) */
export const knock = (s, px = 4, f = 9) => s <= 0 || s > .5 ? 0 : px * Math.exp(-s * 11) * Math.sin(2 * Math.PI * f * s);

/* ---------- colour ---------- */
const hx = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(k))).toString(16).padStart(2, '0')).join(''); };
export const alpha = (h, a) => { const [r, g, b] = hx(h); return `rgba(${r},${g},${b},${clamp(a)})`; };

/* ---------- plan → photo: a plane seen in perspective is a homography, fitted through the cities ---------- */
function homography(src, dst) { const n = 8, A = Array.from({ length: n }, () => Array(n + 1).fill(0)); const S = 1 / 1000;
  src.forEach(([x0, y0], i) => { const x = x0 * S, y = y0 * S, [u, v] = dst[i]; for (const [row, r] of [[[x, y, 1, 0, 0, 0, -u * x, -u * y], u], [[0, 0, 0, x, y, 1, -v * x, -v * y], v]]) for (let a = 0; a < n; a++) { for (let b = 0; b < n; b++) A[a][b] += row[a] * row[b]; A[a][n] += row[a] * r; } });
  for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c]; } }
  const h = A.map((r, i) => r[n] / r[i]); return (x, y) => { x *= S; y *= S; const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; }; }
/* the 3D board moves cities a little to make room for its pieces: the leftover error at the cities is spread over the plane, so coast and cities lie on the photo */
function warped(src, dst) { const h = homography(src, dst), R = src.map(([x, y], i) => { const q = h(x, y); return [x, y, dst[i][0] - q[0], dst[i][1] - q[1]]; }), memo = new Map();
  return (x, y) => { const key = x * 8192 + y; let v = memo.get(key); if (v) return v; const q = h(x, y); let w = 0, a = 0, b = 0; for (const [u, t, du, dv] of R) { const d = (u - x) ** 2 + (t - y) ** 2 + .01, k = 1 / (d * d); w += k; a += k * du; b += k * dv; } v = [q[0] + a / w, q[1] + b / w]; if (memo.size < 20000) memo.set(key, v); return v; }; }
/* fewer points for drawings that repeat the coast many times */
const thin = (p, d) => { const o = [p[0]]; for (const q of p) { const l = o[o.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > d) o.push(q); } return o; };

/* ---------- the model every concept reads ---------- */
export const OUTCOME_IDS = Object.keys(OUTCOMES);
export function model(id) { const O = OUTCOMES[id], ct = Object.fromEntries(O.board.cities.map(c => [c[0], { id: c[0], name: c[1], x: c[2], y: c[3], reg: c[4], inPlay: !!c[5] }]));
  const players = O.players.map((p, i) => { const [cn, col, ink] = CO[p.co]; return { i, co: p.co, you: i === 0, name: i === 0 ? 'You' : cn, colour: cn, col, ink, rank: O.ranking.indexOf(i) + 1, powered: p.powered, built: p.cities.length, money: p.money, hist: p.hist, earned: p.earned, fuel: p.fuel, links: p.links, plants: p.plants,
    /* the engine counts how many cities are powered, not which: the first ones connected are drawn as the powered ones */
    cities: p.cities.map(([c, r], k) => ({ ...ct[c], round: r, k, powered: k < p.powered })) }; });
  const ranking = O.ranking.map(i => players[i]), winner = ranking[0], level = ranking.filter(p => p.powered === winner.powered);
  const land = O.board.land.slice().sort((a, b) => b.length - a.length), xs = land.flat().map(p => p[0]), ys = land.flat().map(p => p[1]);
  const inPlay = Object.values(ct).filter(c => c.inPlay);
  const geo = GEO[id], gid = Object.keys(geo);
  const M = { id, title: O.title, note: O.note, map: O.map, mapName: O.mapName, n: players.length, round: O.rounds, end: O.end, players, ranking, winner, you: players[0], trig: { ...O.trigger, by: players[O.trigger.pid], cityName: ct[O.trigger.city]?.name || null, after: O.trigger.after.map(i => players[i]) },
    /* the strip over the board, left to right, as it stands in the last capture */
    strip: O.seq.filter(i => i !== 0).concat(0).map(i => players[i]), stripX: (k) => { const w = (1125 - 488) / players.length; return [488 + k * w, w - 6]; },
    /* companies level on cities powered at the top: cash decides between them (null when the win is clear) */
    tie: level.length > 1 ? { level: winner.powered, players: level } : null, margin: winner.powered - (ranking[1]?.powered ?? 0),
    headline: winner.you ? ['You', 'win'] : [winner.colour, 'wins'],
    cities: ct, inPlay, edges: O.board.edges.filter(([a, b]) => ct[a]?.inPlay && ct[b]?.inPlay), allEdges: O.board.edges, land, landLo: land.filter(p => p.length > 8).map(p => thin(p, 16)),
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], owners: (c) => players.filter(p => p.cities.some(x => x.id === c)), geo: (c) => geo[c], H: warped(gid.map(c => [ct[c].x, ct[c].y]), gid.map(c => geo[c])), photo: null, photoBefore: null };
  return M; }
const img = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => (i.decode?.() || Promise.resolve()).then(() => res(i), () => res(i)); i.onerror = rej; i.src = src; });
export async function loadModel(id) { const M = model(id), u = (k) => new URL(`./media/${id}-${k}.webp`, import.meta.url).href; [M.photo, M.photoBefore] = await Promise.all([img(u('final')), img(u('before'))]); return M; }
/* map plan coordinates into a rectangle, aspect kept, centred */
export function fit(M, [bx, by, bw, bh]) { const [x0, y0, x1, y1] = M.box, s = Math.min(bw / (x1 - x0), bh / (y1 - y0)), ox = bx + (bw - (x1 - x0) * s) / 2, oy = by + (bh - (y1 - y0) * s) / 2; const f = (x, y) => [ox + (x - x0) * s, oy + (y - y0) * s]; f.s = s; return f; }
/* the opening's own map box: use it when a frame should sit exactly where the opening drew it */
export const OPENING_BOX = [560, 110, 540, 610];

/* ---------- camera: orthographic. World = plan units, x east, y south, z up. pitch 90° = plan, 0° = elevation ---------- */
export function camera({ yaw = 0, pitch = 90, s = 1, cx = 0, cy = 0, cz = 0, x = W / 2, y = H / 2 }) { const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), sp = Math.sin(b), cp = Math.cos(b);
  const P = (X, Y, Z = 0) => { const u = X - cx, v = Y - cy, xr = u * ca - v * sa, yr = u * sa + v * ca; return [x + s * xr, y + s * (yr * sp - (Z - cz) * cp)]; };
  P.depth = (X, Y, Z = 0) => { const u = X - cx, v = Y - cy; return (u * sa + v * ca) * cp + (Z - cz) * sp; }; /* larger = nearer: sort ascending, then draw */
  P.yaw = yaw; P.pitch = pitch; P.s = s; P.cp = cp; P.sp = sp; return P; }
export const lerpCam = (a, b, k) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(q => [q, lerp(a[q] ?? b[q], b[q] ?? a[q], k)]));

/* ---------- drawing ---------- */
export const poly = (g, pts, close = true) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (close) g.closePath(); };
export const landPath = (g, P, land) => { g.beginPath(); for (const pl of land) { pl.forEach(([x, y], i) => { const q = P(x, y); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); } };
/* a line drawn up to k of its length; pts is a polyline */
export function trace(g, pts, k) { if (k <= 0 || pts.length < 2) return; const L = []; let sum = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); sum += d; }
  let left = sum * clamp(k); g.beginPath(); g.moveTo(...pts[0]); for (let i = 0; i < L.length && left > 0; i++) { const q = Math.min(1, left / (L[i] || 1)); g.lineTo(lerp(pts[i][0], pts[i + 1][0], q), lerp(pts[i][1], pts[i + 1][1], q)); left -= L[i]; } g.stroke(); }
/* text. o: size, font (FD|FT|FN), weight, col, align, base, track (px), up (capitals), stroke (outline width instead of a fill), a (opacity) */
export function text(g, s, x, y, o = {}) { const { size = 16, font = FD, weight = 700, col = C.ink, align = 'left', base = 'alphabetic', track = 0, up = false, stroke = 0, a = 1 } = o; if (a <= 0) return 0; s = String(s); if (up) s = s.toUpperCase();
  g.save(); g.globalAlpha *= a; g.font = `${weight} ${size}px ${font}`; g.textBaseline = base; g.textAlign = 'left'; const ch = track ? [...s] : [s], ws = ch.map(c => g.measureText(c).width + track), w = ws.reduce((p, q) => p + q, 0) - track;
  let px = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; if (stroke) { g.strokeStyle = col; g.lineWidth = stroke; g.lineJoin = 'miter'; g.miterLimit = 3; } else g.fillStyle = col;
  ch.forEach((c, i) => { stroke ? g.strokeText(c, px, y) : g.fillText(c, px, y); px += ws[i]; }); g.restore(); return w; }
export function textW(g, s, { size = 16, font = FD, weight = 700, track = 0, up = false } = {}) { g.save(); g.font = `${weight} ${size}px ${font}`; s = String(s); if (up) s = s.toUpperCase(); const w = g.measureText(s).width + track * ([...s].length - 1); g.restore(); return w; }
/* the largest size at which s fits into w (and at most max) */
export const fitSize = (g, s, w, max, o = {}) => Math.min(max, 100 * w / textW(g, s, { ...o, size: 100 }));
/* clip to a rectangle while fn draws: the mask for wipes and letters rising out of a line */
export const clip = (g, x, y, w, h, fn) => { if (w <= 0 || h <= 0) return; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
/* letters rise one after another out of their own line (P-M17). k 0 → 1 over the whole word */
export function rise(g, s, x, y, k, o = {}) { const ch = [...(o.up ? String(s).toUpperCase() : String(s))], n = ch.length, size = o.size || 16; let px = x; const ws = ch.map(c => textW(g, c, { ...o, up: false }) + (o.track || 0)); if (o.align === 'right') px -= ws.reduce((a, b) => a + b, 0) - (o.track || 0); if (o.align === 'center') px -= (ws.reduce((a, b) => a + b, 0) - (o.track || 0)) / 2;
  ch.forEach((c, i) => { const q = MECH(clamp(k * (1 + .12 * (n - 1)) - .12 * i)); if (q > 0) clip(g, px - size * .06, y - size * .86, ws[i] + size * .12, size * 1.12, () => text(g, c, px, y + (1 - q) * size * 1.1, { ...o, up: false, align: 'left', track: 0 })); px += ws[i]; }); return px - x; }
/* the opening's dimension line, with its end marks and figure (horizontal, or vertical when vert) */
export function dim(g, x, y, len, label, k = 1, { vert = false, col = C.ink, size = 12, side = -1 } = {}) { if (k <= 0) return; g.save(); g.strokeStyle = col; g.lineWidth = 1.5; const l = len * k; g.beginPath();
  if (vert) { g.moveTo(x, y); g.lineTo(x, y - l); g.moveTo(x - 8, y); g.lineTo(x + 8, y); if (k >= 1) { g.moveTo(x - 8, y - l); g.lineTo(x + 8, y - l); } } else { g.moveTo(x, y); g.lineTo(x + l, y); g.moveTo(x, y - 8); g.lineTo(x, y + 8); if (k >= 1) { g.moveTo(x + l, y - 8); g.lineTo(x + l, y + 8); } }
  g.stroke(); g.restore(); if (label != null) vert ? text(g, label, x + 12 * side, y - len / 2, { size, font: FN, weight: 500, col, align: side < 0 ? 'right' : 'left', base: 'middle', a: seg(k, .5, 1) }) : text(g, label, x + len / 2, y - 10, { size, font: FN, weight: 500, col, align: 'center', a: seg(k, .5, 1) }); }
/* a ceramic block in any camera: top lit, one side in colour, one in shade, a fine light edge. edge: outline only (built, not powered) */
export function block(g, P, x, y, z, w, d, h, col, { hollow = false, a = 1, line = C.ink } = {}) { if (a <= 0) return; const p = (X, Y, Z) => P(X, Y, Z), yaw = ((P.yaw % 360) + 360) % 360, r = yaw < 180; /* r: the east wall faces us, else the west wall */
  const T = [p(x, y, z + h), p(x + w, y, z + h), p(x + w, y + d, z + h), p(x, y + d, z + h)], S = [p(x, y + d, z + h), p(x + w, y + d, z + h), p(x + w, y + d, z), p(x, y + d, z)], X = r ? x + w : x, Q = [p(X, y, z + h), p(X, y + d, z + h), p(X, y + d, z), p(X, y, z)];
  g.save(); g.globalAlpha *= a; g.lineJoin = 'miter';
  if (hollow) { g.strokeStyle = line; g.lineWidth = 1.2; for (const f of [T, S, Q]) { poly(g, f); g.stroke(); } }
  else { const face = (f, c) => { poly(g, f); g.fillStyle = c; g.fill(); g.strokeStyle = c; g.lineWidth = .6; g.stroke(); }; if (P.cp > .01) { if (yaw % 180 > .5) face(Q, mix(col, '#000000', r ? .34 : .28)); face(S, mix(col, '#000000', .1)); } if (P.sp > .01) face(T, mix(col, '#FFFFFF', .14)); if (P.cp > .01) { g.strokeStyle = alpha('#FFFFFF', .34); g.lineWidth = 1; g.beginPath(); g.moveTo(...S[0]); g.lineTo(...S[1]); g.stroke(); } }
  g.restore(); }
/* a soft contact shadow, one blurred sprite made once and stretched: cheap at any size */
let SOFT; export function soft(g, x, y, w, h, a = .3) { if (a <= 0 || w <= 0 || h <= 0) return; if (!SOFT) { SOFT = document.createElement('canvas'); SOFT.width = SOFT.height = 128; const s = SOFT.getContext('2d'); s.shadowColor = '#000'; s.shadowBlur = 26; s.shadowOffsetX = 400; s.fillStyle = '#000'; s.fillRect(28 - 400, 28, 72, 72); }
  g.save(); g.globalAlpha *= a; g.drawImage(SOFT, x - w * .39, y - h * .39, w * 1.78, h * 1.78); g.restore(); }
/* flat side view of a piece with the same material: face, light top edge, shaded foot */
export function slab(g, x, y, w, h, col, { r = 0 } = {}) { if (w <= 0 || h <= 0) return; g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = alpha('#FFFFFF', .28); g.fillRect(x, y, w, Math.min(2, h / 3)); g.fillStyle = alpha('#000000', .16); g.fillRect(x, y + h - Math.min(3, h / 3), w, Math.min(3, h / 3)); }
export const paper = (g, col = C.paper) => { g.fillStyle = col; g.fillRect(0, 0, W, H); };
export const photo = (g, im, a = 1) => { if (a <= 0 || !im) return; g.save(); g.globalAlpha *= a; g.drawImage(im, 0, 0, W, H); g.restore(); };
/* the two marks for figures, as in the game: a house is a city, a bolt is power */
export function icon(g, kind, x, y, s, col = C.ink) { g.save(); g.translate(x, y); g.scale(s / 24, s / 24); g.fillStyle = col; g.beginPath(); if (kind === 'city') { g.moveTo(3, 21); g.lineTo(3, 10); g.lineTo(12, 3); g.lineTo(21, 10); g.lineTo(21, 21); } else { g.moveTo(14, 1); g.lineTo(4, 14); g.lineTo(11, 14); g.lineTo(9, 23); g.lineTo(20, 9); g.lineTo(13, 9); } g.closePath(); g.fill(); g.restore(); }
export const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
export const plural = (n, a, b = a === 'city' ? 'cities' : a + 's') => `${n} ${n === 1 ? a : b}`;
