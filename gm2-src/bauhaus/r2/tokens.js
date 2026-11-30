/* GM2 Bauhaus round 2 — tokens. Paper control desk, dark stage for the world.
   Changes from round 1 (review 2026-11-24): Kohle & Stahl brown, garbage yellow, uranium red,
   fuel drawn as objects (briquettes, barrel, bale, rod), company marks carry initials, Werkbund type. */
export const PAL = {
  paper: '#F2EFE7', paper2: '#E7E2D6', paper3: '#D9D3C5', stone: '#B3AD9F', grey: '#6A665F', ink: '#161616', ink2: '#3A3936',
  stage: '#18181A', stage2: '#232325', stage3: '#3A3A3C',
  red: '#D7301F', yellow: '#F1BE00', blue: '#1E4D9F', green: '#1D7F55', orange: '#E26B12', violet: '#653C93', brown: '#7A4A2A', white: '#FFFFFF',
};
export const RES = ['coal', 'oil', 'garbage', 'uranium'];
export const RES_BH = {
  coal:    { name: 'Coal',    col: PAL.ink,    ink: PAL.white, obj: 'briquettes' },
  oil:     { name: 'Oil',     col: PAL.blue,   ink: PAL.white, obj: 'barrel' },
  garbage: { name: 'Garbage', col: PAL.yellow, ink: PAL.ink,   obj: 'bale' },
  uranium: { name: 'Uranium', col: PAL.red,    ink: PAL.white, obj: 'rod' },
};
/* plant posters: ground colour, ink, and a motif per type */
export const PLANT_BH = {
  coal:    { bg: PAL.ink,    ink: PAL.white, label: 'Coal',        motif: 'stack' },
  oil:     { bg: PAL.blue,   ink: PAL.white, label: 'Oil',         motif: 'rings' },
  hybrid:  { bg: PAL.ink,    ink: PAL.white, label: 'Coal or oil', motif: 'split' },
  garbage: { bg: PAL.yellow, ink: PAL.ink,   label: 'Garbage',     motif: 'tri' },
  uranium: { bg: PAL.red,    ink: PAL.white, label: 'Uranium',     motif: 'rod' },
  eco:     { bg: PAL.green,  ink: PAL.white, label: 'Renewable',   motif: 'sun' },
  fusion:  { bg: PAL.violet, ink: PAL.white, label: 'Fusion',      motif: 'rings' },
};
export const CO_BH = {
  kohle: { name: 'Kohle & Stahl', ini: 'KS', col: PAL.brown,  ink: PAL.white, mark: 'square',   ability: 'Coal and hybrid plants store 3× fuel' },
  eco:   { name: 'EcoStar',       ini: 'ES', col: PAL.green,  ink: PAL.white, mark: 'semi',     ability: 'Renewable plants −3 €' },
  petro: { name: 'Petronord',     ini: 'PN', col: PAL.blue,   ink: PAL.white, mark: 'circle',   ability: 'Oil −1 € per purchase' },
  atom:  { name: 'Atomix',        ini: 'AX', col: PAL.yellow, ink: PAL.ink,   mark: 'diamond',  ability: 'Uranium plants −6 €, uranium −1 € per unit' },
  netz:  { name: 'Netzbau',       ini: 'NB', col: PAL.red,    ink: PAL.white, mark: 'cross',    ability: 'One connection up to 3 € free each round' },
  recy:  { name: 'Recycla',       ini: 'RC', col: PAL.orange, ink: PAL.ink,   mark: 'triangle', ability: 'Garbage plants −2 €' },
};
export const PHASES = [
  { id: 'auction', name: 'Auction', shape: 'circle', rule: 'Buy one power plant. Bid against the others or pass.' },
  { id: 'resources', name: 'Resources', shape: 'square', rule: 'Buy fuel for your plants. Last place buys first.' },
  { id: 'build', name: 'Build', shape: 'triangle', rule: 'Connect new cities to your network. Last place builds first.' },
  { id: 'power', name: 'Power', shape: 'diamond', rule: 'Burn fuel, power your cities, collect your income.' },
];

const SH = {
  square: '<rect x="3" y="3" width="18" height="18"/>', circle: '<circle cx="12" cy="12" r="9.5"/>', triangle: '<path d="M12 2.5 22 21H2z"/>',
  diamond: '<path d="M12 1.5 22.5 12 12 22.5 1.5 12z"/>', semi: '<path d="M2 17a10 10 0 0 1 20 0z"/>', cross: '<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/>',
};
export const shapeSVG = (s, fill, size = 24) => `<svg class="shp" viewBox="0 0 24 24" width="${size}" height="${size}" fill="${fill}" aria-hidden="true">${SH[s]}</svg>`;

/* fuel as Bauhaus objects: built from rectangles and circles only */
export function fuel(r, size = 24, state = 'on') {
  const c = state === 'empty' ? 'none' : RES_BH[r].col, st = state === 'empty' ? `stroke="${PAL.stone}" stroke-width="1.6"` : '', k = state === 'empty' ? PAL.stone : (r === 'garbage' ? PAL.ink : PAL.paper);
  const b = {
    coal: `<rect x="3" y="12" width="8" height="8" fill="${c}" ${st}/><rect x="13" y="12" width="8" height="8" fill="${c}" ${st}/><rect x="8" y="3.5" width="8" height="8" fill="${c}" ${st}/>`,
    oil: `<rect x="5" y="2.5" width="14" height="19" rx="1.5" fill="${c}" ${st}/><rect x="5" y="8" width="14" height="1.6" fill="${k}"/><rect x="5" y="14.4" width="14" height="1.6" fill="${k}"/>`,
    garbage: `<rect x="3" y="4" width="18" height="16" fill="${c}" ${st}/><path d="M3 4 21 20M21 4 3 20" stroke="${k}" stroke-width="1.6"/>`,
    uranium: `<rect x="8" y="5" width="8" height="17" fill="${c}" ${st}/><circle cx="12" cy="5" r="4" fill="${c}" ${st}/><rect x="8" y="12" width="8" height="1.6" fill="${k}"/>`,
  }[r];
  return `<svg class="fuel" viewBox="0 0 24 24" width="${size}" height="${size}" aria-label="${RES_BH[r].name}" role="img">${b}</svg>`;
}
export function coMark(co, size = 40) {
  const d = CO_BH[co];
  return `<span class="mark" style="--c:${d.col};--k:${d.ink};width:${size}px;height:${size}px" aria-label="${d.name}">${shapeSVG(d.mark, 'rgba(255,255,255,.22)', Math.round(size * .86))}<b>${d.ini}</b></span>`;
}
/* the poster motif of a plant type, drawn into a 100×100 box */
export function motif(type) {
  const m = PLANT_BH[type].motif, k = PLANT_BH[type].ink, a = 'opacity=".9"';
  return `<svg class="motif" viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">${{
    stack: `<rect x="52" y="60" width="22" height="22" fill="${k}" opacity=".18"/><rect x="76" y="60" width="22" height="22" fill="${k}" opacity=".3"/><rect x="64" y="36" width="22" height="22" fill="${PAL.red}"/>`,
    rings: `<circle cx="82" cy="78" r="34" fill="none" stroke="${k}" stroke-opacity=".22" stroke-width="7"/><circle cx="82" cy="78" r="17" fill="${PAL.yellow}" ${a}/>`,
    split: `<path d="M100 20 100 100 20 100z" fill="${PAL.blue}"/><rect x="62" y="48" width="18" height="18" fill="${PAL.red}"/>`,
    tri: `<path d="M48 100 74 52 100 100z" fill="${k}" opacity=".85"/><circle cx="84" cy="34" r="10" fill="${PAL.red}"/>`,
    rod: `<rect x="70" y="26" width="14" height="74" fill="${k}" opacity=".9"/><circle cx="77" cy="26" r="7" fill="${k}"/><rect x="40" y="70" width="22" height="22" fill="${PAL.yellow}"/>`,
    sun: `<path d="M44 100a28 28 0 0 1 56 0z" fill="${PAL.yellow}"/><rect x="50" y="40" width="44" height="6" fill="${k}" opacity=".5"/><rect x="62" y="28" width="32" height="6" fill="${k}" opacity=".35"/>`,
  }[m]}</svg>`;
}
