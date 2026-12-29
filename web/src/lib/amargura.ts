/** Calle Amargura, modelada a mano casa a casa mirando las fotos de fachada del Catastro (Dirección General del
 *  Catastro, 2015; las fotos no se guardan en el proyecto). Los huecos están donde en las fotos; las medidas son a ojo.
 *  Lo modelado con fotos del mantenedor (src/privado) manda sobre esto. Metros locales, origen EPSG:25830 412981, 4203038. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { merge, type V } from './geo';
import type { Fachada } from './locales';
import { brickMap } from './plaza-floor';
import type { Building, Town } from './town';

type P = [number, number];
export const CALLE = 'Calle Amargura';

// ---------- fachadas: qué hay y dónde. `u` va de 0 (izquierda, cuesta arriba) a 1.
type Reja = 'recta' | 'aros' | 'arcos';
interface Hueco {
  k: 'puerta' | 'porton' | 'ventana' | 'balcon' | 'alta'; // balcon: puerta de balcón; alta: ventana de arriba
  u: number; w: number; h: number; y?: number; // y: sobre el suelo de la casa (planta baja) o del piso
  c?: string; reja?: Reja; cortina?: boolean; jardinera?: boolean;
}
interface Vuelo { u0: number; u1: number; losa: string; hierro?: string; reja?: Reja } // losa de balcón con su barandilla
type Zocalo = 'liso' | 'ocre' | 'rombo' | 'marmol' | 'terrazo' | 'espiga' | 'pizarra';
interface Casa {
  num: string; a: P; c: P; alto: number; // alto: del suelo de la puerta al alero
  pared: string; azulejo?: boolean; desconchada?: boolean;
  zocalo?: [Zocalo, string, number]; recerco?: [string, number]; // color y ancho
  huecos: Hueco[]; vuelos?: Vuelo[];
  bandas?: [y: number, h: number, color: string][]; esquinas?: [u: number, color: string][];
  alero?: [vuelo: number, color: string]; farol?: number;
}
const puerta = (u: number, c: string, o: Partial<Hueco> = {}): Hueco => ({ k: 'puerta', u, w: 1, h: 2.15, c, ...o });
const porton = (u: number, w: number, c: string): Hueco => ({ k: 'porton', u, w, h: 2.6, c });
const ventana = (u: number, w: number, h: number, c: string, o: Partial<Hueco> = {}): Hueco => ({ k: 'ventana', u, w, h, y: 0.95, c, reja: 'recta', ...o });
const balcon = (u: number, c: string, o: Partial<Hueco> = {}): Hueco => ({ k: 'balcon', u, w: 0.95, h: 2.05, y: 0, c, ...o });
const alta = (u: number, c: string, o: Partial<Hueco> = {}): Hueco => ({ k: 'alta', u, w: 0.9, h: 1.15, y: 0.85, c, ...o });
const vuelo = (u: number, half: number, losa: string, o: Partial<Vuelo> = {}): Vuelo => ({ u0: u - half, u1: u + half, losa, ...o });
const PISO = 2.95; // del suelo de abajo al de arriba

const CASAS: Casa[] = [
  { num: '24', a: [-258.15, -13.25], c: [-253.6, -19.45], alto: 4.3, pared: '#e6e2d8', farol: 0.97, alero: [0.25, '#8d7a66'],
    huecos: [ventana(0.17, 0.75, 1.3, '#2f5a3a'), puerta(0.42, '#4a4f52'), ventana(0.76, 1.05, 1.5, '#2f5a3a'),
      { k: 'ventana', u: 0.38, w: 0.7, h: 0.85, y: 2.75, c: '#2f5a3a', reja: 'recta' }] },
  { num: '22', a: [-253.6, -19.45], c: [-249.1, -25.5], alto: 5.8, pared: '#eeece8', zocalo: ['terrazo', '#b9b2a4', 0.95], recerco: ['#dea02e', 0.12],
    alero: [0.3, '#dea02e'], bandas: [[2.78, 0.16, '#dea02e']],
    huecos: [ventana(0.18, 0.95, 1.35, '#b97f2e', { reja: 'arcos' }), puerta(0.45, '#5a3a2a', { w: 1.1 }), ventana(0.78, 1.25, 1.45, '#b97f2e', { reja: 'arcos' }),
      balcon(0.22, '#b97f2e'), balcon(0.72, '#b97f2e')],
    vuelos: [{ u0: 0.04, u1: 0.88, losa: '#dea02e', reja: 'arcos' }] },
  { num: '20', a: [-249.1, -25.5], c: [-244.65, -31.5], alto: 5.8, pared: '#e4e0d8', zocalo: ['marmol', '#3a2a22', 1.05], alero: [0.3, '#8d7a66'], farol: 0.97,
    huecos: [ventana(0.16, 0.95, 1.5, '#4a2c1c', { reja: 'arcos' }), puerta(0.44, '#4a2616'), ventana(0.76, 1.2, 1.5, '#4a2c1c', { reja: 'arcos' }),
      balcon(0.17, '#4a2c1c'), balcon(0.68, '#4a2c1c')],
    vuelos: [vuelo(0.17, 0.11, '#2a2624'), vuelo(0.68, 0.15, '#2a2624')] },
  { num: '18', a: [-244.65, -31.5], c: [-238.85, -40.5], alto: 6, pared: '#ecdfcd', zocalo: ['rombo', '#b8803f', 1.05], recerco: ['#a0705f', 0.17],
    alero: [0.6, '#8a5f4c'], bandas: [[2.74, 0.17, '#a0705f']],
    huecos: [puerta(0.09, '#6b4028'), puerta(0.24, '#5e3a22'), ventana(0.45, 1.15, 1.45, '#7a5636', { reja: 'arcos' }), porton(0.77, 3, '#5a3a24'),
      balcon(0.16, '#c98f3c'), balcon(0.43, '#c98f3c'), balcon(0.78, '#c98f3c')],
    vuelos: [vuelo(0.16, 0.075, '#a0705f'), vuelo(0.43, 0.075, '#a0705f'), vuelo(0.78, 0.09, '#a0705f')] },
  { num: '16', a: [-238.85, -40.5], c: [-236.25, -45.2], alto: 5.7, pared: '#f1ece2', zocalo: ['ocre', '#a8793a', 1.05], recerco: ['#8a5a38', 0.13],
    esquinas: [[0.975, '#8a5a38']], alero: [0.3, '#6e625a'],
    huecos: [puerta(0.24, '#a9a294', { cortina: true }), ventana(0.68, 1.15, 1.5, '#b9a98c', { reja: 'arcos' }), balcon(0.24, '#c9b78e'), balcon(0.68, '#c9b78e')],
    vuelos: [vuelo(0.24, 0.16, '#8a5a38', { hierro: '#a8946a' }), vuelo(0.68, 0.17, '#8a5a38', { hierro: '#a8946a' })] },
  { num: '14', a: [-236.25, -45.2], c: [-233.8, -50.25], alto: 5.1, pared: '#f3f1ea', zocalo: ['ocre', '#a8793a', 1.05], recerco: ['#8a5a2e', 0.16],
    esquinas: [[0.97, '#8a5a2e']], alero: [0.3, '#8d7a66'],
    huecos: [puerta(0.26, '#9a9a96', { cortina: true }), ventana(0.7, 1.1, 1.4, '#6f7a70'), alta(0.28, '#5f6f64', { w: 1.05, h: 1.4, y: 0.45, reja: 'recta' })] },
  { num: '12', a: [-233.8, -50.25], c: [-230.35, -57.2], alto: 5.8, pared: '#f5f3ee', zocalo: ['marmol', '#d5c3a8', 1], recerco: ['#dca043', 0.13],
    alero: [0.3, '#d8d3c8'], farol: 0.02,
    huecos: [ventana(0.13, 0.8, 1.45, '#6a6660'), puerta(0.38, '#a89272', { cortina: true, w: 1.1 }), ventana(0.7, 1.25, 1.45, '#6a6660'),
      balcon(0.14, '#b9b2a4'), balcon(0.66, '#b9b2a4')],
    vuelos: [vuelo(0.14, 0.12, '#ece8df'), vuelo(0.66, 0.15, '#ece8df')] },
  { num: '10', a: [-230.35, -57.2], c: [-225.65, -66.85], alto: 5.9, pared: '#f5f3ee', zocalo: ['espiga', '#cfa074', 1], recerco: ['#b98a5c', 0.2],
    alero: [0.3, '#cfc8ba'], farol: 0.975,
    huecos: [ventana(0.09, 1, 1.45, '#4a2a1c'), puerta(0.26, '#5a3420'), ventana(0.46, 1.1, 1.5, '#4a2a1c'), porton(0.77, 2.8, '#5a3420'),
      balcon(0.1, '#4a2a1c'), balcon(0.28, '#4a2a1c'), balcon(0.62, '#4a2a1c')],
    vuelos: [vuelo(0.1, 0.075, '#c2905f'), vuelo(0.28, 0.075, '#c2905f'), vuelo(0.62, 0.085, '#c2905f')] },
  { num: '8', a: [-225.65, -66.85], c: [-223.6, -71.15], alto: 5.4, pared: '#f3f1ec', zocalo: ['liso', '#d8c3a0', 0.95], alero: [0.3, '#8d7a66'],
    bandas: [[2.72, 0.1, '#e9e6de']],
    huecos: [ventana(0.3, 1, 1.45, '#8c8a84'), puerta(0.77, '#1d1f21', { h: 2.3 }), alta(0.27, '#cfc9b8', { jardinera: true }), alta(0.74, '#cfc9b8', { jardinera: true })] },
  { num: '6', a: [-223.6, -71.15], c: [-221.75, -74.95], alto: 5.6, pared: '#e9e7e0', azulejo: true, zocalo: ['liso', '#cfc5b0', 0.75], recerco: ['#7c98aa', 0.15],
    alero: [0.55, '#d8d4ca'], bandas: [[0.75, 0.17, '#7c98aa'], [2.78, 0.2, '#7c98aa']], esquinas: [[0.02, '#7c98aa'], [0.975, '#7c98aa']],
    huecos: [puerta(0.2, '#d9c891', { h: 2.25 }), ventana(0.66, 1.15, 1.45, '#d3bf8c', { reja: 'aros' }), balcon(0.45, '#dccfa6', { w: 2.3 })],
    vuelos: [{ u0: 0.06, u1: 0.84, losa: '#8aa3b2', reja: 'aros' }] },
  { num: '2', a: [-218.4, -81.6], c: [-215.55, -87.15], alto: 3.3, pared: '#dcd6c6', desconchada: true, alero: [0.35, '#b9bcbc'],
    huecos: [puerta(0.44, '#3a2a20'), ventana(0.76, 0.6, 1, '#3a342c'), { k: 'ventana', u: 0.44, w: 0.4, h: 0.45, y: 2.5, c: '#3a342c' }] },
  { num: '', a: [-215.55, -87.15], c: [-212.95, -92.15], alto: 4.7, pared: '#8f8578', alero: [0.25, '#b0604a'],
    huecos: [puerta(0.15, '#4a3a2c')] },
  // Acera de enfrente, abajo: casa blanca con zócalo de pizarra.
  { num: '', a: [-221.05, -84.75], c: [-226.3, -75.55], alto: 6, pared: '#eff1f2', zocalo: ['pizarra', '#7d7466', 1], alero: [0.3, '#8d7a66'], bandas: [[1, 0.06, '#c9966c']],
    huecos: [ventana(0.2, 1.1, 1.4, '#c9ccc9', { y: 1.1 }), ventana(0.52, 1.1, 1.4, '#c9ccc9', { y: 1.1 }), ventana(0.83, 1.1, 1.4, '#c9ccc9', { y: 1.1 }),
      alta(0.2, '#c9ccc9'), alta(0.52, '#c9ccc9'), alta(0.83, '#c9ccc9')] },
];

/** Tapias que no están en el Catastro como edificio. */
const TAPIAS: { pts: P[]; alto: number; ladrillo: boolean; puerta?: number }[] = [
  { pts: [[-262.6, -16.1], [-254.6, -26.1], [-246.6, -36]], alto: 2, ladrillo: true }, // 1D
  { pts: [[-246.6, -36], [-239.3, -50]], alto: 2.2, ladrillo: false, puerta: 0.3 }, // 1
  { pts: [[-221.75, -74.95], [-218.4, -81.6]], alto: 2.3, ladrillo: true }, // solar del 4
];

// ---------- la calle
const ESTE: P[] = [[-258.15, -13.25], [-253.6, -19.45], [-249.1, -25.5], [-244.65, -31.5], [-238.85, -40.5], [-236.25, -45.2],
  [-233.8, -50.25], [-230.35, -57.2], [-225.65, -66.85], [-223.6, -71.15], [-221.75, -74.95], [-218.4, -81.6], [-215.55, -87.15], [-212.95, -92.15]];
const OESTE: P[] = [[-262.6, -16.1], [-246.6, -36], [-239.3, -50], [-237.3, -54.25], [-232.1, -65.1], [-226.3, -75.55],
  [-221.05, -84.75], [-218.5, -89.4], [-217, -93.35]];
const ANCHO = 1.5, HUELLA = 0.65; // franja escalonada pegada a las casas del este
const largo = (l: P[]) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
const DESDE = largo(ESTE.slice(0, 9)) - 0.6, HASTA = largo(ESTE.slice(0, 13)) + 1; // metros por la línea de casas

/** Punto a `s` metros por la línea y `d` hacia la calle (oeste), con su dirección. */
function sobre(l: P[], s: number, d = 0) {
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= L || i === l.length - 1) {
      const u: P = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      return { p: [a[0] + u[0] * s + u[1] * d, a[1] + u[1] * s - u[0] * d] as P, u };
    }
    s -= L;
  }
  throw new Error('línea vacía');
}
/** Al revés: metros por la línea de casas del este y distancia hacia la calle. */
function medir(e: number, n: number) {
  let best = { s: 0, d: 99 }, run = 0;
  for (let i = 1; i < ESTE.length; i++) {
    const [a, b] = [ESTE[i - 1], ESTE[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    const k = Math.min(L, Math.max(0, (e - a[0]) * ux + (n - a[1]) * uy)), dx = e - a[0] - ux * k, dy = n - a[1] - uy * k;
    const d = Math.hypot(dx, dy) * Math.sign(dx * uy - dy * ux || 1);
    if (Math.abs(d) < Math.abs(best.d)) best = { s: run + k, d };
    run += L;
  }
  return best;
}
/** ¿Está el punto en la calle? Ahí no se ponen coches, farolas ni aceras inventadas. */
export const enAmargura = (e: number, n: number) => e > -268 && e < -208 && n > -95 && n < -12 && Math.abs(medir(e, n).d) < 6;

let peldanos: number[] = [];

/** Antes de construir nada: escalones, la casa 8 (el Catastro no trae su cuerpo principal) y un árbol que no existe. */
export function prepararAmargura(t: Town) {
  if (!t.roads.some((r) => r.name === CALLE)) return;
  t.addBuilding({ rings: [Float32Array.of(-225.65, -66.85, -223.6, -71.15, -216.51, -67.65, -218.56, -63.35)], floors: 2, eave: 5.4, rise: 1.2,
    year: 1960, use: 1, roof: '#a89a86', door: -1, neigh: Uint8Array.of(0, 2, 2, 2) } as Building);
  for (let i = 0; i < t.trees.length; i += 2)
    if (Math.hypot(t.trees[i] + 229.5, t.trees[i + 1] + 72.5) < 1) t.trees[i] = t.trees[i + 1] = -t.half + 1;
  const n = Math.ceil((HASTA - DESDE) / HUELLA);
  peldanos = Array.from({ length: n }, (_, k) => {
    const at = (d: number) => t.ground(...sobre(ESTE, DESDE + k * HUELLA, d).p);
    return Math.max(at(0.1), at(ANCHO)) + 0.02;
  });
  const antes = t.floor;
  t.floor = (e, m) => {
    const f = antes?.(e, m);
    if (f !== undefined || e < -230 || e > -211 || m > -64 || m < -92) return f;
    const { s, d } = medir(e, m);
    if (s < DESDE || s >= DESDE + n * HUELLA || d < -0.3 || d > ANCHO) return undefined;
    return peldanos[Math.floor((s - DESDE) / HUELLA)];
  };
}

// ---------- piezas
type Caras = { pos: number[]; uv: number[] };
const texturas = new Map<string, Caras>(); // por tipo de zócalo
let g = merge(), lisos = new Map<string, number[]>();
function limpiar() { texturas.clear(); lisos = new Map(); g = merge(); }

/** Metros por la pared, altura y salida hacia la calle. */
function plano(a: P, c: P) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / L, uy = (c[1] - a[1]) / L;
  const at = (u: number, y: number, d: number): V => [a[0] + ux * u + uy * d, y, -(a[1] + uy * u - ux * d)];
  const cara = (color: string, v: V[]) => {
    const l = lisos.get(color) ?? lisos.set(color, []).get(color)!;
    for (const i of [0, 1, 2, 0, 2, 3]) l.push(...v[i]);
  };
  const frente = (color: string, u0: number, u1: number, y0: number, y1: number, d: number) => {
    if (u1 > u0 && y1 > y0) cara(color, [at(u0, y0, d), at(u1, y0, d), at(u1, y1, d), at(u0, y1, d)]);
  };
  const conTextura = (tipo: string, u0: number, u1: number, y0: number, y1: number, d: number) => {
    if (u1 <= u0 || y1 <= y0) return;
    const t = texturas.get(tipo) ?? texturas.set(tipo, { pos: [], uv: [] }).get(tipo)!;
    const v = [at(u0, y0, d), at(u1, y0, d), at(u1, y1, d), at(u0, y1, d)], w = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { t.pos.push(...v[i]); t.uv.push(...w[i]); }
  };
  const caja = (color: string, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number) =>
    g.box(color, [u1 - u0, y1 - y0, d1 - d0], at((u0 + u1) / 2, (y0 + y1) / 2, (d0 + d1) / 2), [0, Math.atan2(uy, ux), 0]);
  return { L, at, cara, frente, conTextura, caja, giro: Math.atan2(uy, ux) };
}
type Plano = ReturnType<typeof plano>;
const oscuro = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const HIERRO = '#1f2124';

/** Barrotes de u0 a u1, entre y0 e y1, a `d` de la pared. */
function rejas(w: Plano, tipo: Reja, u0: number, u1: number, y0: number, y1: number, d: number, color = HIERRO) {
  const n = Math.max(3, Math.round((u1 - u0) / 0.13)), r = 0.009;
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n;
    g.rod(color, w.at(u, y0, d), w.at(u, y1, d), i % n ? r : 0.014, 4);
  }
  for (const y of [y0, y1]) g.rod(color, w.at(u0, y, d), w.at(u1, y, d), 0.016, 4);
  if (tipo === 'aros') {
    const R = (u1 - u0) / n / 2;
    for (const y of [y0 + R + 0.02, y1 - R - 0.02, ...(y1 - y0 > 1.1 ? [(y0 + y1) / 2] : [])])
      for (let i = 0; i < n; i++) g.add(new THREE.TorusGeometry(R * 0.92, 0.009, 3, 9), color, w.at(u0 + R * (2 * i + 1), y, d), [0, w.giro, 0]);
  }
  if (tipo === 'arcos') {
    const m = (y0 + y1) / 2, H = (y1 - y0) * 0.3;
    for (let k = 1; k < 4; k++) {
      const u = u0 + ((u1 - u0) * k) / 4;
      for (const s of [-1, 1]) {
        g.rod(color, w.at(u + s * 0.11, m - H, d + 0.01), w.at(u + s * 0.03, m, d + 0.01), 0.01, 4);
        g.rod(color, w.at(u + s * 0.03, m, d + 0.01), w.at(u + s * 0.11, m + H, d + 0.01), 0.01, 4);
      }
    }
  }
}

function construir(casa: Casa, t: { a: P; c: P; bot: number; top: number; height: Town['height'] }, faroles: P[]) {
  const w = plano(t.a, t.c), { L } = w, top = t.top;
  const suelo = (u: number) => { const [e, , z] = w.at(u, 0, 0.3); return t.height(e, -z); };
  const base = sueloDe(casa, t.height);
  const huecos = casa.huecos.map((h) => {
    const u0 = Math.max(0.12, h.u * L - h.w / 2), u1 = Math.min(L - 0.12, u0 + h.w), alto = h.k === 'balcon' || h.k === 'alta';
    const pie = h.k === 'puerta' || h.k === 'porton';
    // Puertas: desde el punto más bajo de su umbral. Portón: tan alto como quepa bajo el piso.
    const y0 = pie ? Math.min(suelo(u0), suelo(u1)) : base + (alto ? PISO : 0) + (h.y ?? 0);
    const y1 = pie ? Math.max(suelo(u0), suelo(u1)) + h.h - (h.k === 'porton' ? 0 : 0.05) : y0 + h.h;
    return { ...h, u0, u1, y0, y1: Math.min(y1, top - 0.12) };
  });
  // Pared con los huecos recortados.
  const us = [0, L, ...huecos.flatMap((h) => [h.u0, h.u1])].sort((x, y) => x - y);
  const ys = [t.bot, top, ...huecos.flatMap((h) => [h.y0, h.y1])].sort((x, y) => x - y);
  const libre = (u: number, y: number) => !huecos.some((h) => u > h.u0 && u < h.u1 && y > h.y0 && y < h.y1);
  for (let i = 1; i < us.length; i++)
    for (let j = 1; j < ys.length; j++)
      if (libre((us[i] + us[i - 1]) / 2, (ys[j] + ys[j - 1]) / 2)) {
        if (casa.azulejo) w.conTextura('azulejo', us[i - 1], us[i], ys[j - 1], ys[j], 0);
        else if (casa.desconchada) w.conTextura('desconchada', us[i - 1], us[i], ys[j - 1], ys[j], 0);
        else w.frente(casa.pared, us[i - 1], us[i], ys[j - 1], ys[j], 0);
      }
  // Zócalo de remate horizontal, cortado por las puertas.
  const pies = huecos.filter((h) => h.k === 'puerta' || h.k === 'porton').sort((x, y) => x.u0 - y.u0);
  const tramos = (y0: number, y1: number, pinta: (u0: number, u1: number) => void) => {
    let u = 0;
    for (const h of [...huecos.filter((x) => x.y0 < y1 - 0.01 && x.y1 > y0 + 0.01)].sort((x, y) => x.u0 - y.u0)) { if (h.u0 > u) pinta(u, h.u0); u = Math.max(u, h.u1); }
    pinta(u, L);
  };
  if (casa.zocalo) {
    const [tipo, color, alto] = casa.zocalo;
    tramos(t.bot, base + alto, (u0, u1) => {
      if (tipo === 'liso') w.frente(color, u0, u1, t.bot, base + alto, 0.025);
      else w.conTextura(`${tipo}|${color}`, u0, u1, t.bot, base + alto, 0.025);
      w.caja(oscuro(color, 0.92), u0, u1, base + alto - 0.02, base + alto + 0.025, 0, 0.045);
    });
    // Bajo las ventanas que se meten en el zócalo.
    for (const h of huecos) if (h.k === 'ventana' && h.y0 < base + alto - 0.01)
      tipo === 'liso' ? w.frente(color, h.u0, h.u1, t.bot, h.y0, 0.025) : w.conTextura(`${tipo}|${color}`, h.u0, h.u1, t.bot, h.y0, 0.025);
  }
  for (const [y, h, color] of casa.bandas ?? []) tramos(base + y, base + y + h, (u0, u1) => w.caja(color, u0, u1, base + y, base + y + h, 0, 0.035));
  for (const [u, color] of casa.esquinas ?? []) w.caja(color, u * L - 0.1, u * L + 0.1, t.bot, top, 0, 0.04);

  for (const h of huecos) {
    const { u0, u1, y0, y1 } = h, c = h.c ?? '#777', dentro = -0.16, m = (u0 + u1) / 2, pie = pies.includes(h);
    // Mochetas.
    const canto = casa.recerco && casa.num === '6' ? casa.recerco[0] : oscuro(casa.pared, 0.86);
    for (const u of [u0, u1]) w.cara(canto, [w.at(u, y0, dentro), w.at(u, y0, 0), w.at(u, y1, 0), w.at(u, y1, dentro)]);
    w.cara(oscuro(canto, 0.8), [w.at(u0, y1, dentro), w.at(u1, y1, dentro), w.at(u1, y1, 0), w.at(u0, y1, 0)]);
    if (casa.recerco) {
      const [color, a] = casa.recerco, d = 0.04;
      w.caja(color, u0 - a, u0, y0, y1 + a, 0, d); w.caja(color, u1, u1 + a, y0, y1 + a, 0, d); w.caja(color, u0, u1, y1, y1 + a, 0, d);
      if (!pie && h.k !== 'balcon') w.caja(color, u0 - a, u1 + a, y0 - a, y0, 0, d + 0.02);
    } else if (!pie && h.k !== 'balcon') w.caja('#d5cfc2', u0 - 0.06, u1 + 0.06, y0 - 0.06, y0, dentro, 0.05);
    w.frente(c, u0, u1, y0, y1, dentro);
    if (pie) w.caja('#cbbfa8', u0, u1, y0 - 0.3, Math.max(suelo(u0), suelo(u1)) + 0.02, dentro, 0.03); // umbral
    if (h.cortina) for (let u = u0 + 0.06; u < u1; u += 0.11) w.frente(oscuro(c, 0.72), u, u + 0.045, y0, y1, dentro + 0.01);
    else if (h.k === 'puerta') {
      for (const [k0, k1] of [[0.08, 0.45], [0.55, 0.92]]) for (const [j0, j1] of [[0.07, 0.4], [0.47, 0.72], [0.79, 0.94]]) {
        const [p0, p1, q0, q1] = [u0 + (u1 - u0) * k0, u0 + (u1 - u0) * k1, y0 + (y1 - y0) * j0, y0 + (y1 - y0) * j1];
        w.frente(oscuro(c, 0.62), p0, p1, q0, q1, dentro + 0.008); w.frente(oscuro(c, 1.12), p0 + 0.04, p1 - 0.04, q0 + 0.04, q1 - 0.04, dentro + 0.014);
      }
      w.frente(oscuro(c, 0.4), m - 0.008, m + 0.008, y0, y1, dentro + 0.016);
      w.caja('#c9a95a', m + 0.05, m + 0.09, y0 + 1.02, y0 + 1.1, dentro, dentro + 0.05);
    } else if (h.k === 'porton') {
      for (let u = u0 + 0.14; u < u1; u += 0.14) w.frente(oscuro(c, 0.55), u, u + 0.014, y0, y1, dentro + 0.008);
      const p = m - 0.1; // puerta de paso en la hoja
      for (const [a, b, e, f] of [[p, p + 0.02, y0, y0 + 1.95], [p + 0.8, p + 0.82, y0, y0 + 1.95], [p, p + 0.82, y0 + 1.95, y0 + 1.97]]) w.frente(oscuro(c, 0.3), a, b, e, f, dentro + 0.014);
      w.frente('#23262a', u0 + 0.1, u1 - 0.1, y1 - 0.42, y1 - 0.1, dentro + 0.012);
      for (let u = u0 + 0.6; u < u1 - 0.2; u += 0.55) w.frente(c, u, u + 0.06, y1 - 0.42, y1 - 0.1, dentro + 0.016);
    } else {
      // Persiana bajada, con sus lamas; las puertas de balcón anchas, en tres hojas.
      for (let y = y0 + 0.09; y < y1; y += 0.09) w.frente(oscuro(c, 0.78), u0, u1, y, y + 0.016, dentro + 0.008);
      if (h.w > 2) for (const k of [0.36, 0.64]) w.frente('#7c98aa', u0 + h.w * k - 0.14, u0 + h.w * k + 0.14, y0, y1, dentro + 0.014);
    }
    if (h.reja) rejas(w, h.reja, u0 - 0.06, u1 + 0.06, y0 - 0.05, y1 + 0.05, 0.12);
    if (h.jardinera) {
      for (const y of [y0 - 0.02, y0 + 0.2]) { g.rod(HIERRO, w.at(u0 - 0.12, y, 0.25), w.at(u1 + 0.12, y, 0.25), 0.012, 4); for (const u of [u0 - 0.12, u1 + 0.12]) g.rod(HIERRO, w.at(u, y, 0), w.at(u, y, 0.25), 0.012, 4); }
      for (let u = u0 - 0.12; u <= u1 + 0.13; u += (h.w + 0.24) / 4) g.rod(HIERRO, w.at(u, y0 - 0.02, 0.25), w.at(u, y0 + 0.2, 0.25), 0.01, 4);
    }
  }
  for (const b of casa.vuelos ?? []) {
    const u0 = b.u0 * L, u1 = b.u1 * L, y = base + PISO, D = 0.55, hierro = b.hierro ?? HIERRO;
    w.caja(b.losa, u0, u1, y - 0.16, y, 0, D);
    rejas(w, b.reja ?? 'recta', u0 + 0.03, u1 - 0.03, y + 0.08, y + 0.95, D - 0.04, hierro);
    for (const u of [u0 + 0.03, u1 - 0.03]) {
      for (const q of [y + 0.08, y + 0.95]) g.rod(hierro, w.at(u, q, 0), w.at(u, q, D - 0.04), 0.014, 4);
      for (const d of [0.12, 0.25, 0.38]) g.rod(hierro, w.at(u, y + 0.08, d), w.at(u, y + 0.95, d), 0.009, 4);
    }
  }
  if (casa.alero) { const [d, color] = casa.alero; w.caja(oscuro(color, 0.95), 0, L, top - 0.12, top + 0.03, 0, d); }
  if (casa.farol !== undefined) {
    const u = casa.farol * L, y = base + 3.05 - (casa.farol - 0.4) * 0.5;
    g.rod(HIERRO, w.at(u, y, 0), w.at(u, y, 0.62), 0.016, 5); g.rod(HIERRO, w.at(u, y - 0.4, 0), w.at(u, y, 0.45), 0.012, 4);
    luces.push(w.at(u, y + 0.24, 0.62));
    const [e, , z] = w.at(u, 0, 0.62);
    faroles.push([e, -z]);
  }
  if (casa.num) {
    const p = pies[casa.num === '18' ? 1 : 0], s = Math.min(L - 0.3, p.u1 + 0.38);
    placas.push({ num: casa.num, v: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => w.at(s + i * 0.11, p.y1 - 0.12 + j * 0.09, 0.05)) });
  }
}
/** Cota del suelo interior: la de la puerta de la casa (la segunda en el 18, que tiene dos). */
function sueloDe(casa: Casa, height: Town['height']) {
  const w = plano(casa.a, casa.c), p = casa.huecos.filter((h) => h.k === 'puerta'), h = p[casa.num === '18' ? 1 : 0];
  const [e, , z] = w.at((h?.u ?? 0.5) * w.L, 0, 0.3);
  return height(e, -z);
}

const luces: V[] = [], faroles: P[] = [], placas: { num: string; v: V[] }[] = [];
export const FACHADAS: Fachada[] = CASAS.map((casa) => ({
  at: [(casa.a[0] + casa.c[0]) / 2, (casa.a[1] + casa.c[1]) / 2],
  top: (height) => sueloDe(casa, height) + casa.alto,
  // Todas las casas van a las mismas mallas, que se crean en buildAmargura().
  build(t) { construir(casa, t, faroles); return new THREE.Group(); },
}));

// ---------- texturas (un metro de lado, salvo que se diga)
function lienzo(S: number, pinta: (c: CanvasRenderingContext2D, S: number) => void, metros = 1) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  pinta(cv.getContext('2d')!, S);
  const m = new THREE.CanvasTexture(cv);
  m.colorSpace = THREE.SRGBColorSpace;
  m.wrapS = m.wrapT = THREE.RepeatWrapping;
  m.repeat.set(1 / metros, 1 / metros);
  m.anisotropy = 8;
  return m;
}
const azar = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
function manchas(c: CanvasRenderingContext2D, S: number, n: number, colores: string[], r: number, de = 0) {
  for (let i = de; i < de + n; i++) { c.fillStyle = colores[i % colores.length]; c.beginPath(); c.ellipse(azar(i) * S, azar(i + 999) * S, r * (0.4 + azar(i + 50)), r * (0.4 + azar(i + 77)), azar(i + 5) * 3, 0, 7); c.fill(); }
}
function textura(clave: string) {
  const [tipo, color] = clave.split('|');
  if (tipo === 'azulejo') return lienzo(256, (c, S) => {
    c.fillStyle = '#c4c0b8'; c.fillRect(0, 0, S, S);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { c.fillStyle = `hsl(42 12% ${88 + azar(i + j * 7) * 4}%)`; c.fillRect(i * 64 + (j % 2) * 32 + 1, j * 32 + 1, 62, 30); }
  });
  if (tipo === 'desconchada') return lienzo(512, (c, S) => {
    c.fillStyle = '#dcd6c8'; c.fillRect(0, 0, S, S);
    // Enfoscado a la vista: racimos de manchas pequeñas, no círculos sueltos.
    for (let k = 0; k < 9; k++) {
      const x = azar(k + 300) * S, y = azar(k + 400) * S;
      for (let i = 0; i < 70; i++) {
        c.fillStyle = ['#c8a673', '#bf9c68', '#cdb084'][i % 3];
        c.beginPath(); c.ellipse(x + (azar(k * 70 + i) - azar(k * 91 + i + 7)) * 62, y + (azar(k * 53 + i + 3) - azar(k * 37 + i + 9)) * 95, 5 + azar(i) * 9, 4 + azar(i + 8) * 8, i, 0, 7); c.fill();
      }
    }
    manchas(c, S, 260, ['#e6e1d5', '#d0c8b6', '#cfc0a0'], 4, 2000);
  }, 3);
  const base = new THREE.Color(color), tono = (k: number) => '#' + base.clone().multiplyScalar(k).getHexString();
  return lienzo(256, (c, S) => {
    c.fillStyle = tono(1); c.fillRect(0, 0, S, S);
    c.strokeStyle = tono(0.55); c.lineWidth = 3;
    if (tipo === 'ocre') { // baldosa de 33 cm con el centro más claro
      const q = S / 3;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const r = c.createRadialGradient((i + 0.5) * q, (j + 0.5) * q, 4, (i + 0.5) * q, (j + 0.5) * q, q * 0.7);
        r.addColorStop(0, tono(1.35)); r.addColorStop(1, tono(0.75)); c.fillStyle = r; c.fillRect(i * q, j * q, q, q); c.strokeRect(i * q, j * q, q, q);
      }
    } else if (tipo === 'rombo') {
      for (let k = -4; k <= 8; k++) { c.beginPath(); c.moveTo(k * 64, 0); c.lineTo(k * 64 + S, S); c.moveTo(k * 64, 0); c.lineTo(k * 64 - S, S); c.stroke(); }
    } else if (tipo === 'espiga') {
      for (let x = 0; x < 4; x++) for (let y = -1; y < 9; y++) { c.fillStyle = tono(0.82 + azar(x * 9 + y) * 0.35); const s = x % 2 ? 1 : -1; c.beginPath(); c.moveTo(x * 64, y * 32); c.lineTo(x * 64 + 64, y * 32 + s * 32); c.lineTo(x * 64 + 64, y * 32 + s * 32 + 29); c.lineTo(x * 64, y * 32 + 29); c.fill(); }
    } else if (tipo === 'terrazo') manchas(c, S, 900, [tono(1.3), tono(0.6), '#8f6f55', '#e4ded2', '#6f675c'], 6);
    else if (tipo === 'pizarra') { manchas(c, S, 120, [tono(1.2), tono(0.75), '#8c7a60', '#6d6f70'], 26); c.strokeRect(0, 0, S / 2, S); c.strokeRect(S / 2, 0, S / 2, S); }
    else { manchas(c, S, 500, [tono(1.06), tono(0.95)], 5); c.lineWidth = 1.5; c.strokeStyle = tono(0.75); c.strokeRect(0, 0, S, S); } // marmol
  });
}
function mallaTextura({ pos, uv }: Caras, map: THREE.Texture) {
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  b.computeVertexNormals();
  return new THREE.Mesh(b, new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }));
}

/** Suelo, escalones, tapias y barandillas; y las mallas de las fachadas. Después de buildTown(). */
export function buildAmargura(t: Town) {
  const group = new THREE.Group();
  if (!peldanos.length) return { group, heads: [] as P[], night: () => {} };
  const suelo: Record<'adoquin' | 'acera', Caras> = { adoquin: { pos: [], uv: [] }, acera: { pos: [], uv: [] } };

  // Calzada y aceras: secciones perpendiculares a la línea de casas, cada medio metro.
  const total = largo(ESTE), medido = (s: number) => {
    const { p, u } = sobre(ESTE, s), nx = u[1], ny = -u[0];
    let best = 4.2;
    for (let i = 1; i < OESTE.length; i++) {
      const [a, b] = [OESTE[i - 1], OESTE[i]], dx = b[0] - a[0], dy = b[1] - a[1], det = nx * dy - ny * dx;
      const d = ((a[0] - p[0]) * dy - (a[1] - p[1]) * dx) / det, k = ((a[0] - p[0]) * ny - (a[1] - p[1]) * nx) / det;
      if (k >= -0.05 && k <= 1.05 && d > 1.5 && d < 7) { best = d; break; }
    }
    return best;
  };
  // Media de 3 m, para que el borde no haga quiebros donde cambia la línea de fachadas.
  const ancho = (s: number) => [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].reduce((q, x) => q + medido(Math.min(total, Math.max(0, s + x))), 0) / 7;
  const cortes: { v: V[]; s: number; d: number[] }[] = [];
  for (let s = 0.05; s <= total; s += 0.5) {
    const A = ancho(s), esc = s > DESDE && s < DESDE + peldanos.length * HUELLA, e0 = esc ? ANCHO : 0.85, w0 = 0.6;
    const d = [0, e0, e0 + (A - e0 - w0) * 0.33, e0 + (A - e0 - w0) * 0.67, A - w0, A];
    cortes.push({ s, d, v: d.map((x) => { const { p } = sobre(ESTE, s, x); return [p[0], t.ground(...p) + 0.06, -p[1]]; }) });
  }
  for (let i = 1; i < cortes.length; i++) {
    const [a, b] = [cortes[i - 1], cortes[i]];
    for (let k = 0; k < 5; k++) {
      const l = suelo[k === 0 || k === 4 ? 'acera' : 'adoquin'];
      for (const [c, j] of [[a, k], [a, k + 1], [b, k + 1], [a, k], [b, k + 1], [b, k]] as const) { l.pos.push(...c.v[j]); l.uv.push(c.d[j], c.s); }
    }
  }
  const adoquin = lienzo(512, (c, S) => { // 5 m: adoquín gris y una cinta amarillenta cruzada
    c.fillStyle = '#96948a'; c.fillRect(0, 0, S, S);
    const f = S / 40, l = S / 20;
    for (let j = 0; j < 40; j++) for (let i = -1; i < 20; i++) {
      const v = azar(i * 41 + j) * 9;
      c.fillStyle = j < 3 ? `hsl(44 45% ${70 + v}%)` : `hsl(70 7% ${67 + v}%)`;
      c.fillRect(i * l + (j % 2) * l / 2 + 1, j * f + 1, l - 2, f - 2);
    }
  }, 5);
  const losa = lienzo(256, (c, S) => {
    c.fillStyle = '#a9906a'; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { c.fillStyle = `hsl(36 42% ${70 + azar(i + j * 3) * 7}%)`; c.fillRect((i * S) / 3 + 1.5, (j * S) / 3 + 1.5, S / 3 - 3, S / 3 - 3); }
  });
  for (const [l, m] of [[suelo.adoquin, adoquin], [suelo.acera, losa]] as const) group.add(mallaTextura(l, m));

  // Escalones: huella de losa clara con el canto oscuro.
  peldanos.forEach((y, k) => {
    const s = DESDE + k * HUELLA, { u } = sobre(ESTE, s + HUELLA / 2), q = [sobre(ESTE, s, 0).p, sobre(ESTE, s, ANCHO).p, sobre(ESTE, s + HUELLA, ANCHO).p, sobre(ESTE, s + HUELLA, 0).p];
    const pie = Math.min(...q.map((p) => t.ground(...p))) - 0.2, alto = (p: P, h: number): V => [p[0], h, -p[1]];
    huellas.pos.push(...[0, 1, 2, 0, 2, 3].flatMap((i) => alto(q[i], y)));
    huellas.uv.push(...[0, 1, 2, 0, 2, 3].flatMap((i) => [[0, s], [ANCHO, s], [ANCHO, s + HUELLA], [0, s + HUELLA]][i]));
    const w = plano(q[0], q[1]);
    for (const [a, b] of [[q[2], q[3]], [q[1], q[2]], [q[0], q[1]]]) w.cara('#a3937a', [alto(a, pie), alto(b, pie), alto(b, y), alto(a, y)]);
    const c = sobre(ESTE, s + HUELLA - 0.03, ANCHO / 2).p;
    g.box('#7a6a55', [0.06, 0.02, ANCHO], [c[0], y + 0.004, -c[1]], [0, Math.atan2(u[1], u[0]), 0]);
  });
  group.add(mallaTextura(huellas, losa));

  // Barandillas entre los escalones y la rampa: dos tramos con óvalo y un arco de barrotes en medio.
  const hierro = '#3a3d3e';
  for (let s = DESDE + 0.4; s + 2.5 < DESDE + peldanos.length * HUELLA; s += 3.1) {
    const at = (x: number, h: number): V => { const { p } = sobre(ESTE, s + x, ANCHO + 0.06); return [p[0], base(x) + h, -p[1]]; };
    const y0 = t.ground(...sobre(ESTE, s, ANCHO + 0.3).p), y1 = t.ground(...sobre(ESTE, s + 2.5, ANCHO + 0.3).p);
    const base = (x: number) => y0 + ((y1 - y0) * x) / 2.5 + 0.06, giro = Math.atan2(sobre(ESTE, s + 1.2).u[1], sobre(ESTE, s + 1.2).u[0]);
    for (const x of [0, 2.5]) { g.rod(hierro, at(x, -0.1), at(x, 1.02), 0.04, 6); g.add(new THREE.SphereGeometry(0.06, 8, 6), hierro, at(x, 1.08)); }
    for (const [a, b] of [[0, 0.85], [1.65, 2.5]]) {
      const m = (a + b) / 2;
      for (const h of [0.12, 0.88]) g.rod(hierro, at(a, h), at(b, h), 0.022, 5);
      const o = new THREE.TorusGeometry(0.16, 0.014, 4, 12).scale(0.7, 1.2, 1);
      g.add(o, hierro, at(m, 0.5), [0, giro, 0]);
      for (const x of [a, b]) for (const h of [0.14, 0.86]) g.rod(hierro, at(x, h), at(m + (x < m ? -0.09 : 0.09), 0.5 + (h < 0.5 ? -0.12 : 0.12)), 0.012, 4);
    }
    for (let i = 0; i <= 6; i++) {
      const x = 0.85 + (0.8 * i) / 6, arco = (z: number) => 0.88 + 0.36 * Math.sqrt(Math.max(0, 1 - ((z - 1.25) / 0.4) ** 2));
      g.rod(hierro, at(x, 0.05), at(x, arco(x)), 0.012, 4);
      if (i) g.rod(hierro, at(x - 0.8 / 6, arco(x - 0.8 / 6)), at(x, arco(x)), 0.022, 5);
    }
    t.addSolid(new Float32Array([[0, 0], [2.5, 0], [2.5, 0.1], [0, 0.1]].flatMap(([x, d]) => sobre(ESTE, s + x, ANCHO + d).p)));
  }

  // Tapias.
  const ladrillos: Caras = { pos: [], uv: [] };
  for (const { pts, alto, ladrillo, puerta: hueco } of TAPIAS) {
    const T = largo(pts);
    for (let s = 0; s < T - 0.01; s += 1) {
      const s1 = Math.min(T, s + 1), a = sobre(pts, s).p, b = sobre(pts, s1 - 0.001).p, w = plano(a, b), G = 0.2;
      const [ga, gb] = [t.ground(...a), t.ground(...b)], [ya, yb] = [ga + alto, gb + alto];
      for (const k of [-G, G]) {
        const v = [w.at(0, Math.min(ga, gb) - 0.4, k), w.at(w.L, Math.min(ga, gb) - 0.4, k), w.at(w.L, yb, k), w.at(0, ya, k)];
        if (ladrillo) { const q = [[s, 0], [s1, 0], [s1, yb], [s, ya]]; for (const i of [0, 1, 2, 0, 2, 3]) { ladrillos.pos.push(...v[i]); ladrillos.uv.push(q[i][0], q[i][1] || Math.min(ga, gb) - 0.4); } }
        else w.cara('#948c7f', v);
      }
      // Remate: teja en la tapia enfoscada, ladrillo a sardinel en las otras.
      w.cara(ladrillo ? '#8f5f42' : '#c09a72', [w.at(0, ya + 0.03, -G - 0.06), w.at(w.L, yb + 0.03, -G - 0.06), w.at(w.L, yb + 0.03, G + 0.06), w.at(0, ya + 0.03, G + 0.06)]);
      if (ladrillo && s % 4 === 0) for (const d of [G + 0.02, -G - 0.02]) w.caja('#a89f90', 0, 0.16, ga - 0.4, ya, d - 0.02, d + 0.02);
      const [n0, n1] = [w.at(0, 0, -G), w.at(w.L, 0, -G)], [m0, m1] = [w.at(0, 0, G), w.at(w.L, 0, G)];
      t.addSolid(new Float32Array([n0[0], -n0[2], n1[0], -n1[2], m1[0], -m1[2], m0[0], -m0[2]]));
    }
    if (hueco !== undefined) {
      const a = sobre(pts, T * hueco - 0.5).p, b = sobre(pts, T * hueco + 0.5).p, w = plano(a, b), y = Math.min(t.ground(...a), t.ground(...b));
      for (const d of [0.23, -0.23]) w.caja('#4a2f22', 0, w.L, y, y + 2.05, d - 0.02, d + 0.02);
    }
  }
  group.add(mallaTextura(ladrillos, brickMap()));

  // Fachadas acumuladas por construir().
  for (const [clave, c] of texturas) group.add(mallaTextura(c, textura(clave)));
  const sueltas = [...lisos].map(([color, pos]) => {
    const b = new THREE.BufferGeometry(), c = new THREE.Color(color), col = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) col.set([c.r, c.g, c.b], i);
    b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    b.setAttribute('color', new THREE.BufferAttribute(col, 3));
    b.computeVertexNormals();
    return b;
  });
  const color = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  group.add(new THREE.Mesh(mergeGeometries(sueltas)!, color));

  const cristal = merge();
  for (const [x, y, z] of luces) {
    cristal.add(new THREE.CylinderGeometry(0.15, 0.09, 0.34, 4), '#fff', [x, y, z]);
    g.add(new THREE.ConeGeometry(0.2, 0.16, 4), HIERRO, [x, y + 0.25, z]);
  }
  group.add(new THREE.Mesh(g.done(), color));
  const vidrio = new THREE.MeshLambertMaterial({ color: '#d9d4c6', emissive: '#ffc778', emissiveIntensity: 0 });
  group.add(new THREE.Mesh(cristal.done(), vidrio));
  if (placas.length) group.add(numeros());
  group.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; });
  limpiar();
  return { group, heads: faroles, night: (k: number) => { vidrio.emissiveIntensity = k * 1.8; } };
}
const huellas: Caras = { pos: [], uv: [] };

/** Azulejos con el número, todos en una textura. */
function numeros() {
  const N = placas.length, cv = document.createElement('canvas'), c = cv.getContext('2d')!;
  cv.width = 128 * N; cv.height = 104;
  c.font = 'bold 72px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const l: Caras = { pos: [], uv: [] };
  placas.forEach(({ num, v }, k) => {
    c.fillStyle = '#f2f0ea'; c.fillRect(k * 128, 0, 128, 104);
    c.strokeStyle = '#2c4a7c'; c.lineWidth = 6; c.strokeRect(k * 128 + 6, 6, 116, 92);
    c.fillStyle = '#22262c'; c.fillText(num, k * 128 + 64, 55);
    const q = [[k / N, 0], [(k + 1) / N, 0], [(k + 1) / N, 1], [k / N, 1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { l.pos.push(...v[i]); l.uv.push(...q[i]); }
  });
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return mallaTextura(l, map);
}
