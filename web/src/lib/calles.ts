/** Colores y detalles de fachada casa a casa, apuntados a mano mirando las fotos de fachada del Catastro
 *  (Dirección General del Catastro, tomadas en 2015; las fotos no se guardan en el proyecto). De momento, solo la
 *  calle Amargura. Lo modelado con fotos del mantenedor (src/privado, la plaza) manda siempre sobre esto. */
import type { Style } from './styles';
import type { Town } from './town';

export interface House {
  style: Partial<Style>;
  plinthH?: number; // alto del zócalo (m); 0 = sin zócalo
  trim?: string; // color del recerco de puertas y ventanas
}

const WHITE = '#f3f1ea';
const BARE: Partial<Style> = { windows: 0, balcony: 0, grille: 0, blinds: 0, gates: 0 };
const house = (wall: string, plinth: string, door: string, more: Partial<Style> = {}): Partial<Style> =>
  ({ wall, wallSkin: 'cal', plinth, plinthSkin: 'cal', door, frame: '#3a3c40', gates: 0, grille: 1, balcony: 1, ...more });

// Punto del portal según el Catastro, en metros desde (412981, 4203038), EPSG:25830.
const HOUSES: [num: string, e: number, n: number, h: House][] = [
  ['1', -239.6, -44.4, { style: { ...BARE, wall: '#918a7d', door: '#5a3823' }, plinthH: 0 }], // tapia
  ['1D', -254.4, -42.7, { style: { ...BARE, wall: '#a9764f' }, plinthH: 0 }], // muro de ladrillo
  ['3', -260.8, -18.4, { style: house(WHITE, WHITE, '#5a3a26', { balcony: 0 }), plinthH: 0, trim: '#b59a6c' }],
  ['6', -224.5, -71.9, { style: house('#e8e8e2', '#cdc3ad', '#d8c796', { frame: '#e8e4da' }), plinthH: 0.9, trim: '#7e95a6' }],
  ['8', -226.3, -67.8, { style: house(WHITE, '#d9c4a0', '#1f2022', { frame: '#e8e4da' }), plinthH: 0.9 }],
  ['10', -228.6, -62.6, { style: house(WHITE, '#c8996a', '#5a3420', { gate: '#5a3420', gates: 1 }), plinthH: 1.2, trim: '#b9895a' }],
  ['12', -233.9, -50.7, { style: house(WHITE, '#d8c3a2', '#bfa57e'), plinthH: 1.2, trim: '#d99c2c' }],
  ['14', -236.3, -45.6, { style: house(WHITE, '#b27631', '#9a9a96'), plinthH: 1.3, trim: '#8a5a2e' }],
  ['16', -238.9, -41.2, { style: house('#f1ece2', '#ad7338', '#a9a294'), plinthH: 1.3, trim: '#8a5a38' }],
  ['18', -243.6, -34.9, { style: house('#e9d8c4', '#b57c4a', '#5e3a22', { gate: '#5e3a22', gates: 1 }), plinthH: 1.1, trim: '#9a6a5a' }],
  ['20', -249.4, -27.2, { style: house('#ece8de', '#3f2c23', '#4a2616'), plinthH: 1.3 }],
  ['22', -253.4, -21.4, { style: house(WHITE, '#b8b2a5', '#5a3a2a', { blind: '#b97f2e', blinds: 1 }), plinthH: 1, trim: '#e0a22e' }],
  ['24', -257.9, -15.1, { style: house('#efede6', '#efede6', '#4a4f52', { frame: '#2f5a3a', blind: '#2f5a3a', balcony: 0, blinds: 1 }), plinthH: 0 }],
];

/** La casa cuyo portal cae sobre la pared a–c. Si la pared ya tiene números, tiene que ser uno de ellos. */
export function houseAt(t: Town, a: number[], c: number[], nums: string[]): House | undefined {
  const dx = c[0] - a[0], dy = c[1] - a[1], L2 = dx * dx + dy * dy || 1;
  let best = 2.5, found: House | undefined;
  for (const [num, e0, n0, h] of HOUSES) {
    if (nums.length && !nums.includes(num)) continue;
    const e = e0 + 412981 - t.origin[0], n = n0 + 4203038 - t.origin[1];
    const k = ((e - a[0]) * dx + (n - a[1]) * dy) / L2;
    if (k < 0 || k > 1) continue;
    const d = Math.hypot(e - a[0] - dx * k, n - a[1] - dy * k);
    if (d < best) { best = d; found = h; }
  }
  return found;
}
