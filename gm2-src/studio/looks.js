/* GM2 studio — art directions rendered in code. Three directions, two variants each.
   All share one light direction (upper left, ~35°), per PRINCIPLES.md §2. */
import { hex } from './gl.js';
const H = (h) => hex(h).slice(0, 3);

/* light travels from the upper left of the screen (north-west of the board) down to the south-east, elevation 35° */
const LDIR = (() => { const e = 35 * Math.PI / 180, h = Math.cos(e) / Math.SQRT2; return [h, -Math.sin(e), h]; })();

const base = {
  ldir: LDIR, wrap: .35, shadows: true, fogD: 18, sat: 1, expo: 1,
  /* region tints (6 regions) */
  regionOrder: ['N', 'O', 'M', 'W', 'SW', 'SO'],
};

export const LOOKS = {
  /* A — Painted Diorama: Islanders/Dorfromantik-like miniature in warm daylight */
  'A-day': { ...base, id: 'A-day', dir: 'A', title: 'Painted Diorama', variant: 'Day',
    bg: H('#E3D8C2'), fog: H('#E3D8C2'), key: H('#FFE2B0').map(v => v * .95), sky: H('#B6C7DA'), ground: H('#6E604C'), amb: .4, rim: H('#FFF0D0'), emit: H('#FFC870'), shadowK: .22,
    windowEmit: .05, net: 'pylon', ink: [.30, .24, .17], inkA: .42, bloom: .22, bloomTh: .9, vig: .2,
    terr: ['#8EA358', '#B39752', '#7E9C55', '#A6A35E', '#A88B50', '#8FA662'], field: ['#7F9E4A', '#C9A350', '#5F8A44', '#5E5C40'],
    table: '#E3D7C1', tableMode: 2,
    c: { water: '#6E9DB0', hillTop: '#6F8A48', land: '#9FA562', landSide: '#8A6F52', concrete: '#D9D2C3', light: '#ECE6D8', brick: '#A9634A', roof: '#5B4E45', steel: '#6E747A', coal: '#2F2C2A', solar: '#3C5671',
      house1: '#EFE7D6', house2: '#E2CFB3', roofTop: '#C9B79A', window: '#4A4F57', plinth: '#D7CBB4', socket: '#BBAE96', trunk: '#5E4734', tree1: '#3F6838', tree2: '#5C7D3C', coin: '#D4A73A',
      coalFig: '#2B2A2A', oilFig: '#3E4752', bagFig: '#7D6E4E', uraniumFig: '#C9CCC2', uraniumBand: '#D9B23A', locked: '#A89C86' } },
  'A-dusk': { ...base, id: 'A-dusk', dir: 'A', title: 'Painted Diorama', variant: 'Dusk (powering)',
    bg: H('#26324A'), fog: H('#26324A'), key: H('#FFB07A').map(v => v * .5), sky: H('#5B6F96'), ground: H('#262833'), amb: .78, rim: H('#9FB6E0'), emit: H('#FFC266'),
    windowEmit: 1, net: 'pylon', expo: 1.05, ink: [.08, .09, .13], inkA: .4, bloom: .75, bloomTh: .55, vig: .3,
    terr: ['#7C8064', '#83775F', '#768066', '#828368', '#7E765E', '#79806A'], field: ['#727A58', '#857C5C', '#6C7656', '#4B4A44'],
    table: '#2C3850', tableMode: 2,
    c: { water: '#33506E', hillTop: '#5C6450', land: '#7A7E5E', landSide: '#4D3E33', concrete: '#9C978E', light: '#B3AEA4', brick: '#7A4A3C', roof: '#3A3330', steel: '#4E535A', coal: '#1D1B1A', solar: '#2A3A4E',
      house1: '#A9A293', house2: '#9D8E79', roofTop: '#7F7364', window: '#FFC266', plinth: '#8C8376', socket: '#776E62', trunk: '#4A3C30', tree1: '#3E5233', tree2: '#4F5F38', coin: '#E0B54A',
      coalFig: '#2B2A2A', oilFig: '#3E4752', bagFig: '#7D6E4E', uraniumFig: '#C9CCC2', uraniumBand: '#D9B23A', locked: '#6A6258' } },

  /* B — Plan Table: architectural maquette on planning paper (blueprint-to-reality) */
  'B-paper': { ...base, id: 'B-paper', dir: 'B', title: 'Plan Table (Maquette)', variant: 'Paper',
    bg: H('#EEEAE1'), fog: H('#EEEAE1'), key: H('#FFFFFF'), sky: H('#E4E8EE'), ground: H('#B9B2A4'), amb: .7, rim: H('#FFFFFF'), emit: H('#FFB55E'),
    windowEmit: 0, net: 'ribbon', sat: .9, wrap: .5,
    terr: ['#E9E3D5', '#E6DFD0', '#EBE5D8', '#E7E1D3', '#E5DED0', '#E8E2D4'], field: ['#E4DDCD', '#EAE4D6', '#E0D9C8', '#9A9384'],
    table: '#F3F0E9', tableMode: 2,
    c: { water: '#D4DDE2', hillTop: '#E2DCCD', land: '#E8E2D3', landSide: '#C9C0AE', concrete: '#F4F1EA', light: '#FAF8F3', brick: '#E9E4DA', roof: '#D8D1C3', steel: '#8F949A', coal: '#3A3836', solar: '#9AA6B2',
      house1: '#F7F4EE', house2: '#ECE7DD', roofTop: '#DCD5C7', window: '#C9C3B6', plinth: '#E2DBCB', socket: '#CFC7B6', trunk: '#BDB4A2', tree1: '#C3C8B0', tree2: '#B6BDA3', coin: '#C9A23B',
      coalFig: '#2B2A2A', oilFig: '#3E4752', bagFig: '#7D6E4E', uraniumFig: '#C9CCC2', uraniumBand: '#D9B23A', locked: '#D6CFC0' } },
  'B-blueprint': { ...base, id: 'B-blueprint', dir: 'B', title: 'Plan Table (Maquette)', variant: 'Blueprint',
    bg: H('#1E3550'), fog: H('#1E3550'), key: H('#D8E6F5').map(v => v * .8), sky: H('#4A6E95'), ground: H('#14243A'), amb: .65, rim: H('#BFD8F2'), emit: H('#FFC266'),
    windowEmit: .7, net: 'ribbon', sat: .85, wrap: .5,
    terr: ['#2D4B6E', '#2B4869', '#2F4E72', '#2C4A6C', '#2A4767', '#2E4C70'], field: ['#2B486A', '#30507A', '#294566', '#8FB0D3'],
    table: '#213B59', tableMode: 2,
    c: { water: '#284A6E', hillTop: '#33557A', land: '#2C4A6C', landSide: '#172A40', concrete: '#C9D9EA', light: '#DCE7F2', brick: '#B8CBE0', roof: '#9EB5CE', steel: '#9FB6CF', coal: '#1B2736', solar: '#5E7FA3',
      house1: '#D6E3F0', house2: '#C3D4E6', roofTop: '#A9BED5', window: '#FFC266', plinth: '#3A5B80', socket: '#4C6E94', trunk: '#3A5B80', tree1: '#3F6188', tree2: '#46698F', coin: '#E0B54A',
      coalFig: '#2B2A2A', oilFig: '#3E4752', bagFig: '#7D6E4E', uraniumFig: '#C9CCC2', uraniumBand: '#D9B23A', locked: '#33506F' } },

  /* C — Night Grid: industrial dusk, the network and cities are the light sources (Becher at night) */
  'C-dusk': { ...base, id: 'C-dusk', dir: 'C', title: 'Industrial Night Grid', variant: 'Blue hour',
    bg: H('#262A33'), fog: H('#262A33'), key: H('#9FB4D6').map(v => v * .55), sky: H('#5A6A88'), ground: H('#2A272A'), amb: .85, rim: H('#7FA0D0'), emit: H('#FFB35C'),
    windowEmit: 1, net: 'glow', expo: 1.1, sat: .9,
    terr: ['#3B4040', '#3E3D3A', '#394040', '#3D3F3C', '#3C3C39', '#3A3F3E'], field: ['#383D3B', '#41403B', '#353A38', '#55595F'],
    table: '#24272E', tableMode: 2,
    c: { water: '#2B3947', hillTop: '#434843', land: '#3B3F3D', landSide: '#1D1C1C', concrete: '#6E6B66', light: '#7E7B75', brick: '#5A4038', roof: '#2A2828', steel: '#4A4F57', coal: '#151414', solar: '#24324A',
      house1: '#6D6862', house2: '#635C53', roofTop: '#4C4741', window: '#FFB35C', plinth: '#4A4844', socket: '#56534D', trunk: '#2E2A26', tree1: '#2B3529', tree2: '#323C2C', coin: '#E0B54A',
      coalFig: '#2B2A2A', oilFig: '#3E4752', bagFig: '#7D6E4E', uraniumFig: '#C9CCC2', uraniumBand: '#D9B23A', locked: '#3A3936' } },
  'C-night': { ...base, id: 'C-night', dir: 'C', title: 'Industrial Night Grid', variant: 'Night',
    bg: H('#121419'), fog: H('#121419'), key: H('#6C7FA6').map(v => v * .35), sky: H('#3A4766'), ground: H('#17161A'), amb: .8, rim: H('#5D7CB0'), emit: H('#FFB35C'),
    windowEmit: 1.3, net: 'glow', expo: 1.15, sat: .85,
    terr: ['#22262A', '#252526', '#212528', '#242628', '#232425', '#222628'], field: ['#202427', '#272728', '#1E2225', '#3D4249'],
    table: '#15171C', tableMode: 2,
    c: { water: '#1A2430', hillTop: '#2A2D2E', land: '#232628', landSide: '#101011', concrete: '#4A4946', light: '#585652', brick: '#3E2E29', roof: '#1C1B1B', steel: '#373B42', coal: '#111010', solar: '#1A2436',
      house1: '#4B4744', house2: '#45403A', roofTop: '#34312E', window: '#FFB35C', plinth: '#33322F', socket: '#3E3C38', trunk: '#211E1B', tree1: '#1D241C', tree2: '#232A1F', coin: '#E0B54A',
      coalFig: '#2B2A2A', oilFig: '#3E4752', bagFig: '#7D6E4E', uraniumFig: '#C9CCC2', uraniumBand: '#D9B23A', locked: '#2A2927' } },
};
export const LOOK_IDS = Object.keys(LOOKS);
export const DIRECTIONS = { A: ['A-day', 'A-dusk'], B: ['B-paper', 'B-blueprint'], C: ['C-dusk', 'C-night'] };
