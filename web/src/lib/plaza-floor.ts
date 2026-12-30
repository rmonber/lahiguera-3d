/** Suelo de la Plaza del 1 de Mayo: dos niveles llanos y sus tres tandas de escaleras.
 *  Plaza grande (al sur, a Ramón y Cajal), cinco peldaños de ladrillo hacia la pequeña, y de esta, escaleras de piedra
 *  a la calle de atrás. Los contornos llegan hasta las fachadas (medido sobre la ortofoto y el Catastro); las cotas
 *  salen de la altura de la calle y son aproximadas. Todo en metros desde (412981, 4203038), EPSG:25830. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { reshape } from './rasante';
import type { Town } from './town';

export type P = [number, number];
const TREAD = 0.3;
const STEP = 0.75; // desnivel entre las dos plazas: cinco peldaños

// Muro de Ramón y Cajal: s metros a lo largo y d hacia dentro de la plaza.
const A: P = [78.1, -39.4], B: P = [97.1, -33.4];
export const LENGTH = Math.hypot(B[0] - A[0], B[1] - A[1]);
export const U: P = [(B[0] - A[0]) / LENGTH, (B[1] - A[1]) / LENGTH];
const W: P = [-U[1], U[0]];
export const along = (s: number, d: number): P => [A[0] + U[0] * s + W[0] * d, A[1] + U[1] * s + W[1] * d];
/** Pilares del muro; los dos de cada extremo cierran hasta las casas (supuestos). */
export const PILLARS = [-1.75, 0, 2.07, 4.96, 7.21, 9.61, 13.09, 14.96, 17.44, LENGTH, 22.3, 24.35];
export const OPENINGS = [2, 5, 8]; // tramos con escalinata y arco (índice del pilar izquierdo)

const BACK: P = [0.973, 0.229]; // dirección del borde entre las dos plazas
const back = (e: number) => 7.9 + (e - 73.3) * 0.235; // norte de ese borde
const top = (e: number) => 28.9 + (e - 70.2) * 0.1; // norte del borde que da a la calle de atrás

export interface Flight { from: P; u: P; v: P; width: number; steps: number; top: number; riser: number; tread?: number; stone?: boolean }
export interface Level { ring: P[]; y: number; turn: number } // turn: giro del enlosado (grados)
export interface Plaza { levels: Level[]; flights: Flight[]; boca: number } // boca: cota de la calle en el túnel

// Al oeste de la jardinera, el nivel alto llega hasta las casas (ortofoto).
const NORTE: P = [67.8, 10.45], ESQUINA: P = [69, back(69)];

/** Túnel del estanco, de la Travesía a la plaza, bajo la casa del oeste. `S`: su esquina sur en la calle; `u`, hacia la plaza.
 *  Largo y sitio, del Catastro; ancho y alturas, de las fotos. La calle queda 1 m más alta que la plaza (LiDAR): se baja un poco
 *  dentro y el resto en una rampa ya fuera. */
export const TUNEL = { S: [59.35, 3.45] as P, u: [0.9664, 0.2569] as P, ancho: 2.05, largo: 4.9, baja: 0.3, rampa: 8 };
const enTunel = (e: number, n: number): P => {
  const { S, u } = TUNEL, x = e - S[0], y = n - S[1];
  return [x * u[0] + y * u[1], y * u[0] - x * u[1]];
};
const suave = (k: number) => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q); };
/** Lo que sube el suelo de la plaza por delante del túnel. */
export function repecho(p: Plaza, e: number, n: number) {
  const [d, l] = enTunel(e, n);
  return (p.boca - TUNEL.baja - p.levels[0].y) * suave(1 - (Math.max(d, TUNEL.largo) - TUNEL.largo) / TUNEL.rampa) * (l < 0 ? suave(1 + (l + 0.8) / 7) : suave(1 - (l - 2.5) / 2.3));
}
/** Suelo del túnel, o undefined fuera de él. */
export function floorTunel(t: Town, p: Plaza, e: number, n: number) {
  const [d, l] = enTunel(e, n);
  if (l < -0.05 || l > TUNEL.ancho + 0.05 || d < 0.05 * l || d > TUNEL.largo + 0.05) return undefined;
  // Llano hasta la mitad, donde aún manda el terreno, y luego la bajada.
  return Math.max(p.boca - TUNEL.baja * suave((d - 1.8) / (TUNEL.largo - 1.8)), d < 2.3 ? t.ground(e, n) + 0.03 : -Infinity);
}

/** `ground`: altura del terreno en un punto de referencia. */
export function layout(ground: (p: P) => number): Plaza {
  const upper = ground(along((PILLARS[5] + PILLARS[6]) / 2, 0)) + STEP, lower = upper - STEP;
  const flights: Flight[] = [], notches: P[] = [];
  for (const i of OPENINGS) {
    const s0 = PILLARS[i], s1 = PILLARS[i + 1], drop = upper - ground(along((s0 + s1) / 2, 0));
    const n = Math.max(2, Math.round(drop / 0.15)), D = (n - 1) * TREAD;
    notches.push(along(s0, 0), along(s0, D), along(s1, D), along(s1, 0));
    flights.push({ from: along(s0, D), u: U, v: [-W[0], -W[1]], width: s1 - s0, steps: n - 1, top: upper, riser: drop / n });
  }
  // Ladrillo entre las dos plazas, y piedra hasta la calle de atrás.
  flights.push({ from: [73.3, back(73.3)], u: BACK, v: [-BACK[1], BACK[0]], width: 7, steps: 4, top: upper, riser: STEP / 5 });
  const drop = lower - ground([73.5, 32.8]), n = Math.max(2, Math.round(drop / 0.17));
  flights.push({ from: [70.2, top(70.2)], u: [0.995, 0.0995], v: [-0.0995, 0.995], width: 6.8, steps: n - 1, top: lower, riser: drop / n, tread: 0.27, stone: true }); // acaba antes de la acera
  const levels: Level[] = [
    { y: upper, turn: 13.1, ring: [[63, 9.8], [67.2, -15], [68.6, -17], [76, -39.9], along(PILLARS[0], 0),
      ...notches, along(PILLARS[PILLARS.length - 1], 0), [102.3, -32.6], [99, -10], [96.3, 0], [94.3, 9.3], [84.9, 9.4],
      [80.4, back(80.4)], [73.3, back(73.3)], ESQUINA, NORTE] },
    { y: lower, turn: 9.8, ring: [NORTE, ESQUINA, [73.3, back(73.3)], [80.4, back(80.4)], [84.9, 9.4], [83.75, 16.7],
      [83.1, 20.3], [81.6, top(81.6)], [77, top(77)], [70.2, top(70.2)], [65.3, top(65.3)]] },
  ];
  return { levels, flights, boca: ground([59.7, 4.6]) + 0.02 };
}

export function inside(r: P[], e: number, n: number) {
  let odd = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[j], [bx, by] = r[i];
    if (by > n !== ay > n && e < ((ax - bx) * (n - by)) / (ay - by) + bx) odd = !odd;
  }
  return odd;
}

/** Altura de lo que se pisa dentro de la plaza, o undefined fuera. */
export function floorAt(p: Plaza, e: number, n: number) {
  if (e < 60 || e > 106 || n < -46 || n > 37) return undefined;
  for (const f of p.flights) {
    const de = e - f.from[0], dn = n - f.from[1], s = de * f.u[0] + dn * f.u[1], d = de * f.v[0] + dn * f.v[1];
    if (s >= 0 && s <= f.width && d >= 0 && d < f.steps * (f.tread ?? TREAD)) return f.top - f.riser * (Math.floor(d / (f.tread ?? TREAD)) + 1);
  }
  const l = p.levels.find((l) => inside(l.ring, e, n));
  return l && l.y + (l === p.levels[0] ? Math.max(0, repecho(p, e, n)) : 0);
}

/** Aplana el terreno que asomaría por encima del suelo (malla de 1,25 m: margen de una celda y media). */
export function flatten(t: Town, p: Plaza, at: (p: P) => P) {
  const rings = p.levels.map((l) => ({ y: l.y, r: l.ring.map(at) }));
  const all = rings.flatMap(({ r }) => r), lim = (k: 0 | 1, s: number) => Math[s > 0 ? 'max' : 'min'](...all.map((q) => q[k])) + 8 * s;
  const [e0, e1, n0, n1] = [lim(0, -1), lim(0, 1), lim(1, -1), lim(1, 1)];
  reshape(t, [e0, n0], [e1, n1], (e, n, h) => {
    for (const { r, y } of rings) {
      const close = inside(r, e, n) || r.some(([a, b], x) => {
        const [c, d] = r[(x + 1) % r.length], dx = c - a, dy = d - b, k = Math.min(1, Math.max(0, ((e - a) * dx + (n - b) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(e - a - dx * k, n - b - dy * k) < 1.8;
      });
      if (close) h = Math.min(h, y - 0.15);
    }
    return h;
  });
}

/** Caja de ladrillo de `long` (según `turn`) × `high` × `deep`, con la textura a escala de metros. */
export function brickBox(long: number, high: number, deep: number, turn: number, pos: [number, number, number]) {
  const b = new THREE.BoxGeometry(long, high, deep), uv = b.getAttribute('uv');
  const size = [[deep, high], [deep, high], [long, deep], [long, deep], [long, high], [long, high]];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * size[i >> 2][0], uv.getY(i) * size[i >> 2][1]);
  return b.rotateY(turn).translate(...pos);
}

/** Un metro cuadrado de ladrillo visto: 16 hiladas. */
export function brickMap() {
  const S = 256, cv = document.createElement('canvas'), c = cv.getContext('2d')!, row = S / 16, long = S / 4;
  cv.width = cv.height = S;
  c.fillStyle = '#cbbdaa';
  c.fillRect(0, 0, S, S);
  for (let j = 0; j < 16; j++)
    for (let i = -1; i < 4; i++) {
      const v = (((i + 4) % 4) * 37 + j * 53) % 29 - 14;
      c.fillStyle = `rgb(${184 + v},${118 + v},${84 + v})`;
      c.fillRect(i * long + (j % 2 ? long / 2 : 0) + 1.5, j * row + 1.5, long - 3, row - 3);
    }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.userData.relieve = -0.03; // la junta, clara, queda hundida
  return map;
}

/** Enlosado, frentes de ladrillo de todos los bordes, escaleras y pretiles donde se podría caer. */
export function buildFloor(t: Town, p: Plaza, at: (p: P) => P, slabs: THREE.Texture, cell: number) {
  const group = new THREE.Group(), bricks: THREE.BufferGeometry[] = [], stones: THREE.BufferGeometry[] = [];
  const pos: number[] = [], uv: number[] = [];
  for (const { ring, y, turn } of p.levels) {
    const r = ring.map(at), c = Math.cos(turn * Math.PI / 180) / cell, s = Math.sin(turn * Math.PI / 180) / cell;
    for (const f of THREE.ShapeUtils.triangulateShape(r.map(([x, z]) => new THREE.Vector2(x, z)), [])) {
      const [a, b, d] = f.map((i) => r[i]);
      const ccw = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0;
      for (const [e, n] of ccw ? [a, b, d] : [a, d, b]) {
        pos.push(e, y, -n);
        uv.push(e * c + n * s, n * c - e * s);
      }
    }
    // Frente de cada borde, hasta por debajo del terreno.
    r.forEach((a, i) => {
      const b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 0.05) return;
      let low = y;
      for (let k = 0; k <= 1; k += 0.25) low = Math.min(low, t.ground(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k));
      const high = y - low + 0.4;
      bricks.push(brickBox(L, high, 0.04, Math.atan2(b[1] - a[1], b[0] - a[0]), [(a[0] + b[0]) / 2, y - high / 2 - 0.01, -(a[1] + b[1]) / 2]));
    });
  }
  const floor = new THREE.BufferGeometry();
  floor.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  floor.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  floor.computeVertexNormals();

  for (const f of p.flights) {
    const turn = Math.atan2(f.u[1], f.u[0]);
    for (let k = 0; k < f.steps; k++) {
      const y = f.top - f.riser * (k + 1), tread = f.tread ?? TREAD, d = (k + 0.5) * tread, high = f.riser * (f.steps - k) + 0.5;
      const [e, n] = at([f.from[0] + f.u[0] * f.width / 2 + f.v[0] * d, f.from[1] + f.u[1] * f.width / 2 + f.v[1] * d]);
      (f.stone ? stones : bricks).push(brickBox(f.width, high, tread, turn, [e, y - high / 2, -n]));
    }
  }

  /** Pretil bajo, que además no se puede atravesar. */
  const parapet = (a: P, b: P, y: number) => {
    const [a0, b0] = [at(a), at(b)], L = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), turn = Math.atan2(b0[1] - a0[1], b0[0] - a0[0]);
    bricks.push(brickBox(L, 0.45, 0.24, turn, [(a0[0] + b0[0]) / 2, y + 0.22, -(a0[1] + b0[1]) / 2]));
    const nx = -(b0[1] - a0[1]) / L * 0.12, ny = (b0[0] - a0[0]) / L * 0.12;
    t.addSolid(new Float32Array([a0[0] + nx, a0[1] + ny, b0[0] + nx, b0[1] + ny, b0[0] - nx, b0[1] - ny, a0[0] - nx, a0[1] - ny]));
  };
  const [upper, lower] = [p.levels[0].y, p.levels[1].y];
  parapet(ESQUINA, [73.3, back(73.3)], upper);
  parapet([67.95, 10], ESQUINA, upper);
  parapet([80.11, back(80.11)], [84.9, back(84.9)], upper);
  parapet([65.6, top(65.6)], [70.2, top(70.2)], lower);
  parapet([77, top(77)], [81.6, top(81.6)], lower);
  parapet([81.6, top(81.6)], [83.1, 20.3], lower);

  // Rampa del túnel: el mismo enlosado, sobre el llano, en cuadros de medio metro.
  const cuesta: number[] = [], cuv: number[] = [], [ref] = p.levels, giro = ref.turn * Math.PI / 180, gc = Math.cos(giro) / cell, gs = Math.sin(giro) / cell;
  for (let e = 62.5; e < 73; e += 0.5)
    for (let n = -5; n < 10.5; n += 0.5) {
      const q = ([[e, n], [e + 0.5, n], [e + 0.5, n + 0.5], [e, n + 0.5]] as P[]);
      if (!inside(ref.ring, e + 0.25, n + 0.25) || q.every(([a, b]) => repecho(p, a, b) < 0.004)) continue;
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const [a, b] = at(q[i]);
        cuesta.push(a, ref.y + 0.006 + Math.max(0, repecho(p, ...q[i])), -b);
        cuv.push(a * gc + b * gs, b * gc - a * gs);
      }
    }
  const ramp = new THREE.BufferGeometry();
  ramp.setAttribute('position', new THREE.Float32BufferAttribute(cuesta, 3));
  ramp.setAttribute('uv', new THREE.Float32BufferAttribute(cuv, 2));
  ramp.computeVertexNormals();

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = shadow;
    o.receiveShadow = true;
    group.add(o);
  };
  const losa = Object.assign(new THREE.MeshLambertMaterial({ map: slabs }), { userData: { luz: 'suelo' } });
  mesh(floor, losa, false);
  mesh(ramp, losa, false);
  mesh(mergeGeometries(bricks)!, new THREE.MeshLambertMaterial({ map: brickMap() }));
  mesh(mergeGeometries(stones)!, new THREE.MeshLambertMaterial({ color: '#b3aa98' }));
  return group;
}
