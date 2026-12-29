/** Frente de la Plaza del 1 de Mayo a la calle Ramón y Cajal: escalinatas, pilares, reja, arcos y barandillas.
 *  Medido en la ortofoto: la línea del muro y dónde van los nueve pilares (el décimo, que cierra por el lado de la pérgola, es supuesto). A partir de Street View (solo como
 *  referencia, sin copiar imágenes): el aspecto, cuáles son los huecos y las alturas, que son a ojo.
 *  El terreno (MDT de 5 m) no recoge el desnivel, así que aquí se sube el suelo de la plaza por ese lado. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { merge, type V } from './geo';
import type { Town } from './town';

type P = [number, number];
export const RISE = 0.75, STAIR = 1.5; // cinco peldaños de 15 × 30 cm
const FULL = 4, END = 16; // hasta FULL el suelo está subido del todo; en END vuelve a la altura del terreno
// Extremos del muro, en metros desde (412981, 4203038).
const A: P = [78.1, -39.4], B: P = [97.1, -33.4];
const LENGTH = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P = [(B[0] - A[0]) / LENGTH, (B[1] - A[1]) / LENGTH], W: P = [-U[1], U[0]]; // a lo largo y hacia la plaza
const PILLARS = [0, 2.07, 4.96, 7.21, 9.61, 13.09, 14.96, 17.44, LENGTH, 22.55];
const END_S = PILLARS[PILLARS.length - 1]; // el último tramo cierra hasta la pérgola
const OPENINGS = [1, 4, 7]; // tramos con escalinata y arco (índice del pilar izquierdo)
const LAMPS = [3, 6]; // pilares con farol

/** Punto a `s` metros por el muro y `d` hacia dentro, en las coordenadas de la plaza. */
export const along = (s: number, d: number): P => [A[0] + U[0] * s + W[0] * d, A[1] + U[1] * s + W[1] * d];

/** Cuánto sube el suelo en (e, n). `rings`: el enlosado, también en metros desde el punto de referencia. */
export function rise(rings: P[][], e: number, n: number) {
  const s = (e - A[0]) * U[0] + (n - A[1]) * U[1], d = (e - A[0]) * W[0] + (n - A[1]) * W[1];
  if (d < 0 || d >= END) return 0;
  if (d < STAIR && s >= -0.3 && s <= END_S + 0.3) {
    const open = OPENINGS.some((i) => s > PILLARS[i] && s < PILLARS[i + 1]);
    return open ? Math.min(5, Math.floor(d / 0.3) + 1) * (RISE / 5) : RISE;
  }
  if (!rings.some((r) => near(r, e, n, 1.2))) return 0;
  return RISE * Math.min(1, (END - d) / (END - FULL));
}

/** Dentro del anillo o a menos de `m` metros de su borde. */
function near(r: P[], e: number, n: number, m: number) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[j], [bx, by] = r[i];
    if (by > n !== ay > n && e < ((ax - bx) * (n - by)) / (ay - by) + bx) inside = !inside;
    const dx = bx - ax, dy = by - ay, k = Math.min(1, Math.max(0, ((e - ax) * dx + (n - ay) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(e - ax - dx * k, n - ay - dy * k) < m) return true;
  }
  return inside;
}

export function buildFront(t: Town, at: (p: P) => P) {
  const group = new THREE.Group(), heads: P[] = [];
  const g = merge(), bulbs = merge(), bricks: THREE.BufferGeometry[] = [], panels: THREE.BufferGeometry[] = [];
  const turn = Math.atan2(U[1], U[0]), iron = '#2c3238', arch = '#5d676d', railing = '#1f3a2e';
  const pos = (s: number, d: number, y: number): V => { const [e, n] = at(along(s, d)); return [e, y, -n]; };
  const street = (s: number) => t.ground(...at(along(s, 0)));
  /** Ladrillo: caja de `long` (a lo largo del muro) × `high` × `deep`, con la textura a escala. */
  const brick = (long: number, high: number, deep: number, s: number, d: number, y: number) => {
    const b = new THREE.BoxGeometry(long, high, deep), uv = b.getAttribute('uv');
    const size = [[deep, high], [deep, high], [long, deep], [long, deep], [long, high], [long, high]];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * size[i >> 2][0], uv.getY(i) * size[i >> 2][1]);
    bricks.push(b.rotateY(turn).translate(...pos(s, d, y)));
  };
  const solid = (s: number, d: number, long: number, deep: number) =>
    t.addSolid(new Float32Array([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([u, v]) =>
      at(along(s + (u * long) / 2, d + (v * deep) / 2)))));

  PILLARS.forEach((s, i) => {
    const y = street(s);
    brick(0.55, 2.55, 0.55, s, 0, y + 0.975);
    brick(0.68, 0.1, 0.68, s, 0, y + 2.3);
    brick(0.46, 0.1, 0.46, s, 0, y + 2.4);
    brick(0.24, 0.12, 0.24, s, 0, y + 2.51);
    solid(s, 0, 0.55, 0.55);
    if (!LAMPS.includes(i)) return;
    g.rod(iron, pos(s, 0, y + 2.55), pos(s, 0, y + 3.15), 0.035, 6);
    bulbs.box('#fff', [0.24, 0.36, 0.24], pos(s, 0, y + 3.35), [0, turn, 0]);
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
      g.rod(iron, pos(s + u * 0.11, v * 0.11, y + 3.16), pos(s + u * 0.15, v * 0.15, y + 3.55), 0.014, 4);
    g.box(iron, [0.4, 0.06, 0.4], pos(s, 0, y + 3.57), [0, turn, 0]);
    g.rod(iron, pos(s, 0, y + 3.6), pos(s, 0, y + 3.78), 0.05, 6);
    heads.push(at(along(s, 0)));
  });

  for (let i = 0; i + 1 < PILLARS.length; i++) {
    const s0 = PILLARS[i], s1 = PILLARS[i + 1], mid = (s0 + s1) / 2, gap = s1 - s0 - 0.55, y = street(mid);
    const top = t.ground(...at(along(mid, STAIR))) + RISE; // nivel de la plaza
    if (OPENINGS.includes(i)) {
      for (let k = 0; k < 5; k++) {
        const high = k === 4 ? top - y + 0.3 : (k + 1) * (RISE / 5) + 0.3;
        brick(s1 - s0 - 0.5, high, STAIR - k * 0.3, mid, (k * 0.3 + STAIR) / 2, y - 0.3 + high / 2);
      }
      drawArch(mid, (s1 - s0) / 2, street(mid) + 2.55);
      // Barandilla de la acera, delante de la escalinata: barrotes, aspa y aro.
      const h = gap / 2 - 0.1, d = -1.5, low = t.ground(...at(along(mid, d)));
      for (const k of [-1, -0.7, -0.4, 0.4, 0.7, 1]) g.rod(railing, pos(mid + k * h, d, low), pos(mid + k * h, d, low + 1), Math.abs(k) === 1 ? 0.035 : 0.016, 5);
      for (const up of [0.12, 1]) g.rod(railing, pos(mid - h, d, low + up), pos(mid + h, d, low + up), 0.028, 5);
      for (const k of [-1, 1]) g.rod(railing, pos(mid - h * 0.7, d, low + 0.56 - k * 0.44), pos(mid + h * 0.7, d, low + 0.56 + k * 0.44), 0.018, 4);
      g.add(new THREE.TorusGeometry(0.17, 0.018, 4, 16), railing, pos(mid, d, low + 0.56), [0, turn, 0]);
      solid(mid, d, 2 * h + 0.1, 0.12);
      continue;
    }
    // Muro bajo con la plaza rellena detrás, y reja encima.
    const wall = top + 0.35;
    brick(gap, wall - y + 0.3, 0.32, mid, 0, (wall + y - 0.3) / 2);
    brick(gap, 0.09, 0.4, mid, 0, wall + 0.04);
    g.box('#b9aa9e', [s1 - s0, top - y + 0.3, STAIR - 0.1], pos(mid, STAIR / 2 + 0.05, (top + y - 0.3) / 2), [0, turn, 0]);
    const panel = new THREE.PlaneGeometry(gap - 0.15, 0.66).rotateY(turn).translate(...pos(mid, -0.17, y + 0.64));
    panels.push(panel);
    const bars = Math.round(gap / 0.14), iy = wall + 0.08;
    for (let k = 1; k < bars; k++) {
      const s = s0 + 0.28 + (gap * k) / bars, high = k % 2 ? 0.82 : 0.94;
      g.rod(iron, pos(s, 0, iy), pos(s, 0, iy + high), 0.011, 4);
      g.add(new THREE.ConeGeometry(0.028, 0.11, 4), iron, pos(s, 0, iy + high + 0.05));
    }
    for (const up of [0.1, 0.68]) g.rod(iron, pos(s0 + 0.28, 0, iy + up), pos(s1 - 0.28, 0, iy + up), 0.02, 4);
    solid(mid, 0, s1 - s0, 0.32);
  }

  /** Arco de forja: dos medios aros con rizos entre ellos, puntas por fuera y remate en lo alto. */
  function drawArch(mid: number, R: number, y: number) {
    const p = (a: number, r: number) => pos(mid - Math.cos(a) * r, 0, y + Math.sin(a) * r);
    const N = 20;
    for (let k = 0; k < N; k++) {
      const a = (k * Math.PI) / N, b = ((k + 1) * Math.PI) / N, c = (a + b) / 2;
      g.rod(arch, p(a, R), p(b, R), 0.025, 5);
      g.rod(arch, p(a, R - 0.26), p(b, R - 0.26), 0.018, 4);
      g.add(new THREE.TorusGeometry(0.085, 0.011, 3, 10), arch, p(c, R - 0.13), [0, turn, 0]);
      g.rod(arch, p(c, R), p(c, R + 0.16), 0.011, 4);
    }
    g.rod(arch, p(Math.PI / 2, R), p(Math.PI / 2, R + 0.55), 0.022, 5);
    g.add(new THREE.ConeGeometry(0.06, 0.2, 5), arch, p(Math.PI / 2, R + 0.6));
    g.rod(arch, pos(mid - 0.18, 0, y + R + 0.32), pos(mid + 0.18, 0, y + R + 0.32), 0.015, 4);
  }

  const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, shadow = true) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = shadow;
    o.receiveShadow = true;
    group.add(o);
  };
  mesh(mergeGeometries(bricks)!, new THREE.MeshLambertMaterial({ map: brickMap() }));
  mesh(mergeGeometries(panels)!, new THREE.MeshLambertMaterial({ map: panelMap() }), false);
  mesh(g.done(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const glass = new THREE.MeshLambertMaterial({ color: '#d9d4c6', emissive: '#ffc778', emissiveIntensity: 0 });
  mesh(bulbs.done(), glass, false);
  return { group, heads, night: (k: number) => { glass.emissiveIntensity = k * 1.8; } };
}

function canvas(w: number, h: number) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return { cv, c: cv.getContext('2d')! };
}
function texture(cv: HTMLCanvasElement) {
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** Un metro cuadrado de ladrillo visto: 16 hiladas. */
function brickMap() {
  const S = 256, { cv, c } = canvas(S, S), row = S / 16, long = S / 4;
  c.fillStyle = '#cbbdaa';
  c.fillRect(0, 0, S, S);
  for (let j = 0; j < 16; j++)
    for (let i = -1; i < 4; i++) {
      const v = (((i + 4) % 4) * 37 + j * 53) % 29 - 14;
      c.fillStyle = `rgb(${184 + v},${118 + v},${84 + v})`;
      c.fillRect(i * long + (j % 2 ? long / 2 : 0) + 1.5, j * row + 1.5, long - 3, row - 3);
    }
  const map = texture(cv);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

/** Paño de azulejo blanco con un escudo en el centro y renglones de texto ilegibles a los lados. */
function panelMap() {
  const { cv, c } = canvas(512, 160);
  c.fillStyle = '#eeebe2';
  c.fillRect(0, 0, 512, 160);
  c.strokeStyle = '#8d8a80';
  c.lineWidth = 6;
  c.strokeRect(3, 3, 506, 154);
  c.fillStyle = '#8a8880';
  for (const x of [34, 318])
    for (let j = 0; j < 9; j++) c.fillRect(x + ((j * 13) % 20), 26 + j * 13, 150 - ((j * 29) % 40), 3);
  c.fillStyle = '#a5362c';
  c.beginPath();
  c.moveTo(232, 62); c.lineTo(280, 62); c.lineTo(280, 100); c.quadraticCurveTo(256, 132, 232, 100);
  c.fill();
  c.fillStyle = '#b8964a';
  for (const [x, y, w, h] of [[232, 48, 48, 9], [236, 36, 8, 14], [252, 32, 8, 18], [268, 36, 8, 14]]) c.fillRect(x, y, w, h);
  return texture(cv);
}
