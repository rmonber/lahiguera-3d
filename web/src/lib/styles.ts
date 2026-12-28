/** Aspecto de cada edificio según el año y el uso del Catastro. El año y el uso son dato; el aspecto que
 *  se les da es una aproximación: lo habitual en cada época, no cómo es esa casa. */
import { BLINDS, DOORS, FRAMES, GATES } from './facades';
import type { Skin } from './textures';
import { Use, type Building } from './town';

export interface Style {
  wall: string; wallSkin: Skin;
  roof: string; roofSkin: Skin; terrace: string;
  plinth: string; plinthSkin: Skin; plinthOdds: number;
  door: string; frame: string; blind: string; gate: string;
  windows: number; // proporción de huecos con ventana
  balcony: number; grille: number; blinds: number; gates: number; // probabilidades en fachadas a calle
  shed: false | 'nave' | 'almacen';
}

/** Ruido determinista: el pueblo sale idéntico en cada carga. */
export const rnd = (i: number, k = 0) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const pick = (a: string[], i: number, k: number) => a[Math.floor(rnd(i, k) * a.length)];

const MIXED = ['#f6f2e8', '#fbf9f3', '#f1eadb', '#f7f4ee', '#ead9b8', '#e3c9a0'];
const LIME = ['#fbf9f3', '#f8f6ef', '#fcfaf6', '#f4f0e6', '#f7f4ee'];
const RENDER = ['#f6f2e8', '#efe4cc', '#ead9b8', '#e3c9a0', '#e8d3bd', '#f7f4ee', '#dcc7a6'];
const PLINTH = ['#8d8378', '#a8694a', '#b9a88c', '#6f7d86'];
const STONE = ['#b7a68c', '#a99a86', '#bcae98', '#9c9184'];
const ROOFS = ['#a9623f', '#b57049', '#99583a', '#b98058'];
const OLD_ROOFS = ['#a06546', '#ab7552', '#8f5a40', '#b08562', '#98694f'];
const NEW_ROOFS = ['#b0603c', '#b96a42', '#a85a38', '#bb7048'];
const TERRACES = ['#b9927a', '#c3ad98', '#a98a76', '#bdb3a6'];
const SHEET = ['#c9ccca', '#bfc4c0', '#d4d2c8', '#a9b3ae'];
const SHEET_ROOF = ['#a39c92', '#9aa09f', '#b0a99c', '#8f9a94'];
const WOOD = ['#5a3823', '#6e4527', '#4b2f1f', '#8a5a33', '#2f4a38'];

/** `area`: superficie del volumen, en m². */
export function styleOf(b: Building, id: number, area: number): Style {
  const s = byAge(b, id, area);
  if (!b.roof) return s;
  // Color real, de la foto aérea. Gris o azulado: chapa o fibrocemento; pardo o rojizo: teja o azotea.
  return { ...s, roof: b.roof, terrace: b.roof, roofSkin: isSheet(b.roof) ? 'chapa' : 'teja' };
}

function isSheet(hex: string) {
  const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const top = Math.max(r, g, bl);
  return bl >= r || (top - Math.min(r, g, bl)) / top < 0.12;
}

function byAge(b: Building, id: number, area: number): Style {
  const big = area > 400;
  const s: Style = {
    wall: pick(MIXED, id, 1), wallSkin: 'cal',
    roof: big ? '#a39c92' : pick(ROOFS, id, 3), roofSkin: big ? 'chapa' : 'teja',
    terrace: big ? '#a39c92' : pick(TERRACES, id, 3),
    plinth: pick(PLINTH, id, 4), plinthSkin: 'cal', plinthOdds: 0.85,
    door: pick(DOORS, id, 11), frame: pick(FRAMES, id, 12), blind: pick(BLINDS, id, 13), gate: pick(GATES, id, 14),
    windows: 0.85, balcony: 0.55, grille: 0.8, blinds: 0.6, gates: 0.3, shed: false,
  };
  if (b.use === Use.Industrial || b.use === Use.Farm) {
    // Muchos «industriales» del Catastro son cocheras y almacenes entre casas, no naves.
    const nave = area > 150;
    Object.assign(s, {
      shed: nave ? 'nave' : 'almacen', balcony: 0, blinds: 0, windows: nave ? 0.45 : 0.3, gates: 1,
      plinthOdds: nave ? 0 : 0.35, wall: pick(LIME, id, 1),
    });
    if (nave) Object.assign(s, { roof: pick(SHEET_ROOF, id, 3), terrace: pick(SHEET_ROOF, id, 3), roofSkin: 'chapa' });
    if (area > 350 && b.year >= 1975) Object.assign(s, { wall: pick(SHEET, id, 1), wallSkin: 'chapa' });
    return s;
  }
  if (b.use === Use.Public || !b.year) return s;
  if (b.year < 1950) {
    // Casa encalada: madera, rejas y pocas persianas.
    Object.assign(s, {
      wall: pick(LIME, id, 1), roof: big ? s.roof : pick(OLD_ROOFS, id, 3), door: pick(WOOD, id, 11),
      frame: pick(['#e6e0d4', '#7a5433', '#6b4a30', '#3e6248'], id, 12),
      windows: 0.72, balcony: 0.4, grille: 0.95, blinds: 0.25, gates: 0.12,
    });
  } else if (b.year >= 1980) {
    // Enfoscado de color, zócalo aplacado, persianas y cochera.
    Object.assign(s, {
      wall: pick(RENDER, id, 1), roof: big ? s.roof : pick(NEW_ROOFS, id, 3),
      frame: pick(['#f2f2ee', '#4a4f55', '#7a5433', '#e6e0d4'], id, 12),
      windows: 0.92, balcony: 0.65, grille: 0.6, blinds: 0.95, gates: 0.55,
    });
    if (rnd(id, 20) < 0.55) Object.assign(s, { plinth: pick(STONE, id, 4), plinthSkin: 'piedra' });
  }
  return s;
}
