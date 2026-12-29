/** Plaza del 1 de Mayo, modelada a mano sobre la ortofoto PNOA (12 píxeles por metro).
 *  Medido en la foto: el enlosado (cuadros cada 1,68 m, girados 13° al sur y 10° al norte) y dónde están los árboles,
 *  los bancos, las jardineras y la pérgola. Medido con LiDAR: la altura de árboles, arbustos y farola (5 m).
 *  Aproximado: colores y formas, y la altura de la pérgola. Que lo del centro (una cruz de 1,8 m a 5 m del suelo) sea
 *  una farola de cuatro brazos es una deducción. */
import * as THREE from 'three';
import { merge } from './geo';
import { benches, drape } from './places';
import { along, buildFront, rise, STAIR } from './plaza-front';
import type { Town } from './town';

type P = [number, number];
export const NAME = 'Plaza del 1 de Mayo'; // también en MODELLED, en pipeline/config.py
const CELL = 1.68;

// Metros este y norte desde (412981, 4203038), EPSG:25830.
const PAVING: { turn: number; ring: P[] }[] = [
  { turn: 13.1, ring: [[69.6, 9.3], [64.9, 8.4], [66.9, -9.8], [69.7, -17.3], along(-0.5, STAIR), along(22.5, STAIR), [97.6, -9.9], [94.7, 10], [86, 8.8]] },
  { turn: 9.8, ring: [[66.6, 30.4], [67.3, 16.8], [68.2, 10.2], [69.6, 9.3], [86, 8.8], [85.1, 9.5], [83.7, 16.8], [81.3, 32.2]] },
];
const TREES: [e: number, n: number, crown: number][] = [ // radio de la copa
  [67.9, 29.5, 1.4], [69.3, 24.3, 1.3], [69.8, 20, 1.3], [70.5, 16.3, 0.8], [71.1, 3.9, 0.7], [73.8, -8.9, 1.2],
  [75.3, -15.4, 1.8], [76.8, -21.9, 1.5], [78.3, -28.6, 1.5], [79.6, 25.8, 1.5], [80.5, 21.6, 0.7], [80.9, 14.2, 0.8],
  [89.2, 0.6, 1.1], [90.8, -5.8, 0.9], [92.1, -11.7, 1.3], [93.2, -18.2, 1], [94.7, -24.8, 1], [95.8, -30, 0.9],
];
const BENCHES: P[] = [
  [71.3, 12.9], [71.8, -0.3], [73.3, -6.9], [74.8, -12.9], [76.2, -19.2], [77.7, -25.8], [79.1, -31.7],
  [80.4, 18.5], [81, 15.7], [88.3, 3.5], [89.8, -3.1], [90.9, -8.3], [94.1, -21.8], [95.5, -27.9],
];
const PLANTERS: [e: number, n: number, long: number, wide: number, turn: number][] = [
  [68, 29.4, 3.8, 1.8, 8], [79, 30.3, 3.8, 1.8, 6], [71, 7.8, 4.2, 2.2, 8], [82.3, 9.6, 3.8, 1.8, 8],
];
const PERGOLA = { inner: [[97.4, -15.4], [100.4, -32.1]] as P[], outer: [[94.2, -15.7], [97.1, -32.6]] as P[], up: 2.8 };
const LAMP: P = [83.3, -12.3];

/** Sube el suelo de la plaza. Hay que llamarlo antes de construir nada: edificios, bancos y paseante usan esa altura. */
export function raisePlaza(t: Town) {
  if (!t.places.some((p) => p.k === 'square' && p.n === NAME)) return;
  const rings = PAVING.map((p) => p.ring);
  t.lift = (e, n) => rise(rings, e + t.origin[0] - 412981, n + t.origin[1] - 4203038);
}

export function buildPlaza(t: Town) {
  const group = new THREE.Group(), heads: P[] = [];
  if (!t.places.some((p) => p.k === 'square' && p.n === NAME)) return { group, heads };
  const at = ([e, n]: P): P => [e + 412981 - t.origin[0], n + 4203038 - t.origin[1]];

  const pos: number[] = [], col: number[] = [], uv: number[] = [], white = new THREE.Color('#fff');
  for (const { turn, ring } of PAVING) {
    const r = ring.map(at), c = Math.cos(turn * Math.PI / 180) / CELL, s = Math.sin(turn * Math.PI / 180) / CELL, from = pos.length;
    for (const f of THREE.ShapeUtils.triangulateShape(r.map(([x, y]) => new THREE.Vector2(x, y)), []))
      drape(t, pos, col, f.map((i) => r[i]), white, 0.05);
    for (let i = from; i < pos.length; i += 3) uv.push(pos[i] * c - pos[i + 2] * s, -pos[i + 2] * c - pos[i] * s);
  }
  const floor = new THREE.BufferGeometry();
  floor.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  floor.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  floor.computeVertexNormals();
  const paving = new THREE.Mesh(floor, new THREE.MeshLambertMaterial({ map: slabs(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  paving.receiveShadow = true;
  group.add(paving);

  // Sólidos: rectángulo centrado en (e, n), girado `a` radianes.
  const block = ([e, n]: P, long: number, wide: number, a: number) => {
    const x = Math.cos(a), y = Math.sin(a);
    t.addSolid(new Float32Array([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([u, v]) =>
      [e + (u * long * x - v * wide * y) / 2, n + (u * long * y + v * wide * x) / 2])));
  };

  const leaves: [e: number, y: number, n: number, r: number, h: number][] = []; // copas y arbustos
  const g = merge(), iron = '#23272b', stone = '#d9d3c6';
  for (const [e0, n0, long, wide, turn] of PLANTERS) {
    const [e, n] = at([e0, n0]), y = t.height(e, n), a = turn * Math.PI / 180;
    g.box(stone, [long, 0.7, wide], [e, y + 0.25, -n], [0, a, 0]);
    g.box('#4d6a37', [long - 0.35, 0.3, wide - 0.35], [e, y + 0.7, -n], [0, a, 0]);
    for (const k of [-1, 0, 1]) {
      const d = (k * long) / 3.4;
      leaves.push([e + Math.cos(a) * d, y + 1.65 + (k ? 0 : 0.2), n + Math.sin(a) * d, wide * 0.44, 0.95]);
    }
    block([e, n], long, wide, a);
  }

  const trunks = merge();
  TREES.forEach(([e0, n0, r]) => {
    const [e, n] = at([e0, n0]), y = t.height(e, n), top = 2.2 + r * 0.6, h = Math.min(r * 0.85, 1.1);
    trunks.rod('#6b4f38', [e, y - 0.1, -n], [e, y + top - h, -n], 0.05 + r * 0.03, 6);
    leaves.push([e, y + top - h, n, r, h]);
    block([e, n], 0.2, 0.2, 0);
  });
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#4c7038', flatShading: true }), leaves.length);
  const o = new THREE.Object3D();
  leaves.forEach(([e, y, n, r, h], i) => {
    o.position.set(e, y, -n);
    o.scale.set(r, h, r);
    o.rotation.y = i * 1.7;
    o.updateMatrix();
    crowns.setMatrixAt(i, o.matrix);
  });
  crowns.castShadow = true;
  crowns.computeBoundingSphere();
  group.add(crowns, solid(trunks.done()));
  // Alineados con las filas de árboles y mirando hacia dentro.
  group.add(benches(t, BENCHES.map(at), ([e, n]) => {
    const inward = e < at([84, 0])[0] && !(n > at([0, 14])[1] && e > at([76, 0])[0]) ? 1 : -1;
    return [e + inward * Math.cos(0.23), n + inward * Math.sin(0.23)];
  }));

  // Pérgola blanca de lamas pegada a las casas del este.
  const mix = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const [i0, i1] = PERGOLA.inner.map(at), [o0, o1] = PERGOLA.outer.map(at);
  const top = Math.max(...[i0, i1, o0, o1].map(([e, n]) => t.height(e, n))) + PERGOLA.up;
  const v = ([e, n]: P, h: number): [number, number, number] => [e, h, -n];
  for (const [a, b] of [[i0, i1], [o0, o1]]) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = mix(a, b, 0.5);
    g.box('#eeece6', [L, 0.16, 0.1], v(m, top), [0, Math.atan2(b[1] - a[1], b[0] - a[0]), 0]);
    for (let k = 0; k <= 5; k++) {
      const p = mix(a, b, 0.01 + k * 0.196), y = t.height(...p);
      g.box('#eeece6', [0.1, top - y, 0.1], v(p, (top + y) / 2));
      block(p, 0.14, 0.14, 0);
    }
  }
  for (let k = 0; k <= 44; k++) {
    const a = mix(i0, i1, k / 44), b = mix(o0, o1, k / 44);
    g.box('#f6f4ee', [Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.3, 0.05, 0.16], v(mix(a, b, 0.5), top + 0.1), [0, Math.atan2(b[1] - a[1], b[0] - a[0]), 0]);
  }

  // Farola central.
  const [e, n] = at(LAMP), y = t.height(e, n);
  g.box(stone, [1, 0.45, 1], [e, y + 0.2, -n], [0, 0.23, 0]);
  g.rod(iron, [e, y + 0.4, -n], [e, y + 1.2, -n], 0.11, 8);
  g.rod(iron, [e, y + 1.2, -n], [e, y + 4.7, -n], 0.06, 8);
  const bulbs = merge();
  for (let k = 0; k < 4; k++) {
    const a = 0.23 + (k * Math.PI) / 2, x = e + Math.cos(a) * 0.85, z = -n + Math.sin(a) * 0.85;
    g.rod(iron, [e, y + 4.15, -n], [x, y + 4.4, z], 0.03);
    g.box(iron, [0.3, 0.07, 0.3], [x, y + 4.87, z]);
    bulbs.box('#fff', [0.24, 0.42, 0.24], [x, y + 4.63, z]);
    heads.push([x, -z]);
  }
  block([e, n], 1, 1, 0.23);
  group.add(solid(g.done()));
  const front = buildFront(t, at);
  group.add(front.group);
  heads.push(...front.heads);
  const glass = new THREE.MeshLambertMaterial({ color: '#d9d4c6', emissive: '#ffc778', emissiveIntensity: 0 });
  group.add(new THREE.Mesh(bulbs.done(), glass));
  return { group, heads, night: (k: number) => { glass.emissiveIntensity = k * 1.8; front.night(k); } };
}

function solid(g: THREE.BufferGeometry) {
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Un cuadro del enlosado: losa clara de 1,26 m (nueve piezas) y banda rosada de piezas pequeñas alrededor. */
function slabs() {
  const S = 256, cv = document.createElement('canvas'), c = cv.getContext('2d')!;
  cv.width = cv.height = S;
  c.fillStyle = '#8f8079';
  c.fillRect(0, 0, S, S);
  const band = S * 0.25, piece = band / 2;
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const v = ((i * 37 + j * 91) % 17) - 8;
      c.fillStyle = `rgb(${172 + v},${150 + v},${140 + v})`;
      c.fillRect(i * piece + 1, j * piece + 1, piece - 2, piece - 2);
    }
  const x0 = band / 2, w = S - band;
  c.fillStyle = '#a49d94';
  c.fillRect(x0, x0, w, w);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const v = ((i * 5 + j * 7) % 4) * 3;
      c.fillStyle = `rgb(${205 + v},${201 + v},${193 + v})`;
      c.fillRect(x0 + (i * w) / 3 + 1, x0 + (j * w) / 3 + 1, w / 3 - 2, w / 3 - 2);
    }
  const map = new THREE.CanvasTexture(cv);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
